import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { pageArgs, pageResult } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { detectImageType } from '../storage/image-type';
import { StorageService } from '../storage/storage.service';
import { ListProductsQuery } from './dto/list-products.query';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';

type ProductRow = Prisma.ProductGetPayload<{ include: { category: true } }>;

const WEIGHT_STEP = 25; // grams (BR-13)

const toProduct = (p: ProductRow) => ({
  id: p.id,
  category: {
    id: p.category.id,
    name_en: p.category.nameEn,
    name_si: p.category.nameSi,
  },
  name_en: p.nameEn,
  name_si: p.nameSi,
  description_en: p.descriptionEn,
  description_si: p.descriptionSi,
  image_url: p.imageUrl,
  sale_type: p.saleType,
  price: p.price.toFixed(2),
  stock_qty: p.stockQty,
  max_order_qty: p.maxOrderQty,
  is_active: p.isActive,
  created_at: p.createdAt,
  updated_at: p.updatedAt,
});

const emptyToNull = (v?: string) =>
  v === undefined ? undefined : v === '' ? null : v;

const notFound = () =>
  new NotFoundException({ code: 'NOT_FOUND', message: 'Product not found.' });

const invalid = (detail: string) =>
  new BadRequestException({
    code: 'VALIDATION_FAILED',
    message: 'Validation failed.',
    details: [detail],
  });

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  private assertQuantities(saleType: string, maxOrderQty: number) {
    if (saleType === 'weight' && maxOrderQty % WEIGHT_STEP !== 0) {
      throw invalid(
        `max_order_qty must be a multiple of ${WEIGHT_STEP} g for weight items`,
      );
    }
  }

  private async assertCategory(id: string) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) {
      throw new BadRequestException({
        code: 'CATEGORY_NOT_FOUND',
        message: 'That category does not exist.',
      });
    }
  }

  private async assertSaleTypeFree(id: string) {
    const [inOrders, inCarts] = await Promise.all([
      this.prisma.orderItem.count({ where: { productId: id } }),
      this.prisma.cartItem.count({ where: { productId: id } }),
    ]);
    if (inOrders + inCarts > 0) {
      throw new ConflictException({
        code: 'SALE_TYPE_LOCKED',
        message:
          'This item is already in carts or orders, so it cannot change between unit and weight.',
      });
    }
  }

  private async getRow(id: string) {
    const row = await this.prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!row) throw notFound();
    return row;
  }

  async list(q: ListProductsQuery) {
    const where: Prisma.ProductWhereInput = {
      ...(q.category_id ? { categoryId: q.category_id } : {}),
      ...(q.sale_type ? { saleType: q.sale_type } : {}),
      ...(q.is_active !== undefined ? { isActive: q.is_active } : {}),
      ...(q.q
        ? {
            OR: [
              { nameEn: { contains: q.q, mode: 'insensitive' } },
              { nameSi: { contains: q.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        include: { category: true },
        orderBy: { nameEn: 'asc' },
        ...pageArgs(q),
      }),
      this.prisma.product.count({ where }),
    ]);
    return pageResult(rows.map(toProduct), q, total);
  }

  async get(id: string) {
    return toProduct(await this.getRow(id));
  }

  async create(dto: CreateProductDto) {
    this.assertQuantities(dto.sale_type, dto.max_order_qty);
    await this.assertCategory(dto.category_id);
    const row = await this.prisma.product.create({
      data: {
        categoryId: dto.category_id,
        nameEn: dto.name_en,
        nameSi: dto.name_si,
        descriptionEn: emptyToNull(dto.description_en),
        descriptionSi: emptyToNull(dto.description_si),
        saleType: dto.sale_type,
        price: dto.price,
        stockQty: dto.stock_qty,
        maxOrderQty: dto.max_order_qty,
        isActive: dto.is_active ?? true,
      },
      include: { category: true },
    });
    return toProduct(row);
  }

  async update(id: string, dto: UpdateProductDto) {
    const current = await this.getRow(id);
    this.assertQuantities(
      dto.sale_type ?? current.saleType,
      dto.max_order_qty ?? current.maxOrderQty,
    );
    if (dto.category_id) await this.assertCategory(dto.category_id);
    if (dto.sale_type && dto.sale_type !== current.saleType) {
      await this.assertSaleTypeFree(id);
    }
    const row = await this.prisma.product.update({
      where: { id },
      data: {
        categoryId: dto.category_id,
        nameEn: dto.name_en,
        nameSi: dto.name_si,
        descriptionEn: emptyToNull(dto.description_en),
        descriptionSi: emptyToNull(dto.description_si),
        saleType: dto.sale_type,
        price: dto.price,
        stockQty: dto.stock_qty,
        maxOrderQty: dto.max_order_qty,
        isActive: dto.is_active,
      },
      include: { category: true },
    });
    return toProduct(row);
  }

  async setPrice(id: string, price: string) {
    await this.getRow(id);
    const row = await this.prisma.product.update({
      where: { id },
      data: { price },
      include: { category: true },
    });
    return toProduct(row);
  }

  async setStock(id: string, stockQty: number) {
    await this.getRow(id);
    const row = await this.prisma.product.update({
      where: { id },
      data: { stockQty },
      include: { category: true },
    });
    return toProduct(row);
  }

  /** Hides the item. The row stays, so past orders still show it (BR-12). */
  async hide(id: string): Promise<void> {
    await this.getRow(id);
    await this.prisma.product.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async setImage(id: string, data: Buffer) {
    const current = await this.getRow(id);
    const type = detectImageType(data);
    if (!type) {
      throw new BadRequestException({
        code: 'INVALID_IMAGE',
        message: 'Upload a JPG or PNG image.',
      });
    }
    const path = await this.storage.save('products', data, type);
    let row: ProductRow;
    try {
      row = await this.prisma.product.update({
        where: { id },
        data: { imageUrl: path },
        include: { category: true },
      });
    } catch (e) {
      await this.storage.remove(path); // do not leave an orphan file behind
      throw e;
    }
    if (current.imageUrl) await this.storage.remove(current.imageUrl);
    return toProduct(row);
  }

  async removeImage(id: string): Promise<void> {
    const current = await this.getRow(id);
    await this.prisma.product.update({
      where: { id },
      data: { imageUrl: null },
    });
    if (current.imageUrl) await this.storage.remove(current.imageUrl);
  }
}
