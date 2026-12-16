import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import {
  maxQuantity,
  quantityStep,
  WEIGHT_STEP,
} from '../catalog/availability';
import { lineTotal, sumMoney } from '../common/money';
import { PrismaService } from '../prisma/prisma.service';
import type { CartIssue } from './dto/cart-response.dto';
import type { AddCartItemDto, MergeCartDto } from './dto/cart.dto';

type ProductRow = Prisma.ProductGetPayload<{ include: { category: true } }>;
type ItemRow = Prisma.CartItemGetPayload<{
  include: { product: { include: { category: true } } };
}>;

const withProduct = { product: { include: { category: true } } } as const;

const notFound = (message: string) =>
  new NotFoundException({ code: 'NOT_FOUND', message });

const issueOf = (p: ProductRow, quantity: number): CartIssue | null => {
  if (!p.isActive || !p.category.isActive) return 'unavailable';
  const max = maxQuantity(p.saleType, p.stockQty, p.maxOrderQty);
  if (max < quantityStep(p.saleType)) return 'out_of_stock';
  if (quantity > max) return 'exceeds_available';
  return null;
};

const toCart = (rows: ItemRow[]) => {
  const items = rows.map((r) => {
    const p = r.product;
    return {
      id: r.id,
      product: {
        id: p.id,
        name_en: p.nameEn,
        name_si: p.nameSi,
        image_url: p.imageUrl,
        sale_type: p.saleType,
        quantity_step: quantityStep(p.saleType),
      },
      quantity: r.quantity,
      unit_price: p.price.toFixed(2),
      total: lineTotal(p.price, p.saleType, r.quantity),
      max_quantity: maxQuantity(p.saleType, p.stockQty, p.maxOrderQty),
      issue: issueOf(p, r.quantity),
    };
  });
  const payable = items.filter((i) => i.issue === null);
  return {
    items: items.map(({ total, ...rest }) => ({
      ...rest,
      line_total: total.toFixed(2),
    })),
    subtotal: sumMoney(payable.map((i) => i.total)).toFixed(2),
    item_count: items.length,
    has_issues: payable.length !== items.length,
  };
};

const assertStep = (p: ProductRow, quantity: number) => {
  if (p.saleType === 'weight' && quantity % WEIGHT_STEP !== 0) {
    throw new BadRequestException({
      code: 'VALIDATION_FAILED',
      message: 'Validation failed.',
      details: [
        `quantity must be a multiple of ${WEIGHT_STEP} g for weight items`,
      ],
    });
  }
};

const assertAvailable = (p: ProductRow, quantity: number) => {
  const max = maxQuantity(p.saleType, p.stockQty, p.maxOrderQty);
  if (max < quantityStep(p.saleType)) {
    throw new ConflictException({
      code: 'OUT_OF_STOCK',
      message: 'This item is out of stock.',
      details: [{ product_id: p.id, max_quantity: 0 }],
    });
  }
  if (quantity > max) {
    throw new ConflictException({
      code: 'QUANTITY_NOT_AVAILABLE',
      message: 'That quantity is not available.',
      details: [{ product_id: p.id, max_quantity: max }],
    });
  }
};

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  private async cartId(userId: string): Promise<string> {
    const cart = await this.prisma.cart.upsert({
      where: { userId },
      update: {},
      create: { userId },
      select: { id: true },
    });
    return cart.id;
  }

  private findAvailable(id: string) {
    return this.prisma.product.findFirst({
      where: { id, isActive: true, category: { isActive: true } },
      include: { category: true },
    });
  }

  async get(userId: string) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: { include: withProduct, orderBy: { createdAt: 'asc' } },
      },
    });
    return toCart(cart?.items ?? []);
  }

  async add(userId: string, dto: AddCartItemDto) {
    const product = await this.findAvailable(dto.product_id);
    if (!product) throw notFound('This item is not available.');
    assertStep(product, dto.quantity);

    const cartId = await this.cartId(userId);
    const key = { cartId_productId: { cartId, productId: product.id } };
    const existing = await this.prisma.cartItem.findUnique({ where: key });
    const quantity = (existing?.quantity ?? 0) + dto.quantity;
    assertAvailable(product, quantity);

    await this.prisma.cartItem.upsert({
      where: key,
      update: { quantity },
      create: { cartId, productId: product.id, quantity },
    });
    return this.get(userId);
  }

  async setQuantity(userId: string, itemId: string, quantity: number) {
    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cart: { userId } }, // only the customer's own lines
      include: withProduct,
    });
    if (!item) throw notFound('Cart item not found.');
    if (!item.product.isActive || !item.product.category.isActive) {
      throw new ConflictException({
        code: 'PRODUCT_UNAVAILABLE',
        message: 'This item is no longer available. Please remove it.',
      });
    }
    assertStep(item.product, quantity);
    assertAvailable(item.product, quantity);
    await this.prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity },
    });
    return this.get(userId);
  }

  async remove(userId: string, itemId: string) {
    const { count } = await this.prisma.cartItem.deleteMany({
      where: { id: itemId, cart: { userId } },
    });
    if (count === 0) throw notFound('Cart item not found.');
    return this.get(userId);
  }

  async clear(userId: string) {
    await this.prisma.cartItem.deleteMany({ where: { cart: { userId } } });
    return this.get(userId);
  }

  /**
   * Adds the lines of a guest cart. Unlike add(), it never fails: unavailable items are
   * skipped, and quantities are rounded down to a whole step and capped at what is available.
   */
  async merge(userId: string, dto: MergeCartDto) {
    const cartId = await this.cartId(userId);
    for (const line of dto.items) {
      const product = await this.findAvailable(line.product_id);
      if (!product) continue;
      const step = quantityStep(product.saleType);
      const max = maxQuantity(
        product.saleType,
        product.stockQty,
        product.maxOrderQty,
      );
      const wanted = Math.floor(line.quantity / step) * step;
      if (max < step || wanted < step) continue;

      const key = { cartId_productId: { cartId, productId: product.id } };
      const existing = await this.prisma.cartItem.findUnique({ where: key });
      const quantity = Math.min((existing?.quantity ?? 0) + wanted, max);
      await this.prisma.cartItem.upsert({
        where: key,
        update: { quantity },
        create: { cartId, productId: product.id, quantity },
      });
    }
    return this.get(userId);
  }
}
