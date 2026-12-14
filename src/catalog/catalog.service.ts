import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { pageArgs, pageResult } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { maxQuantity, quantityStep, WEIGHT_STEP } from './availability';
import { CatalogQuery, type Sort } from './dto/catalog-query.dto';

type ProductRow = Prisma.ProductGetPayload<{ include: { category: true } }>;

const toPublic = (p: ProductRow) => {
  const max = maxQuantity(p.saleType, p.stockQty, p.maxOrderQty);
  return {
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
    stock_status: max >= quantityStep(p.saleType) ? 'in_stock' : 'out_of_stock',
    max_quantity: max,
    quantity_step: quantityStep(p.saleType),
  } as const;
};

const ORDER: Record<Sort, Prisma.ProductOrderByWithRelationInput[]> = {
  name: [{ nameEn: 'asc' }],
  price_asc: [{ price: 'asc' }, { nameEn: 'asc' }],
  price_desc: [{ price: 'desc' }, { nameEn: 'asc' }],
  newest: [{ createdAt: 'desc' }, { nameEn: 'asc' }],
};

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: CatalogQuery) {
    if (
      q.min_price &&
      q.max_price &&
      Number(q.min_price) > Number(q.max_price)
    ) {
      throw new BadRequestException({
        code: 'VALIDATION_FAILED',
        message: 'Validation failed.',
        details: ['min_price cannot be higher than max_price'],
      });
    }

    const and: Prisma.ProductWhereInput[] = [];
    if (q.q) {
      and.push({
        OR: [
          { nameEn: { contains: q.q, mode: 'insensitive' } },
          { nameSi: { contains: q.q, mode: 'insensitive' } },
        ],
      });
    }
    if (q.in_stock) {
      // an item counts as in stock only if one full step can be ordered
      and.push({
        OR: [
          { saleType: 'unit', stockQty: { gt: 0 } },
          { saleType: 'weight', stockQty: { gte: WEIGHT_STEP } },
        ],
      });
    }

    const price = {
      ...(q.min_price ? { gte: q.min_price } : {}),
      ...(q.max_price ? { lte: q.max_price } : {}),
    };
    const where: Prisma.ProductWhereInput = {
      isActive: true,
      category: { isActive: true },
      ...(q.category_id ? { categoryId: q.category_id } : {}),
      ...(Object.keys(price).length > 0 ? { price } : {}),
      ...(and.length > 0 ? { AND: and } : {}),
    };

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        include: { category: true },
        orderBy: ORDER[q.sort ?? 'name'],
        ...pageArgs(q),
      }),
      this.prisma.product.count({ where }),
    ]);
    return pageResult(rows.map(toPublic), q, total);
  }

  async get(id: string) {
    const row = await this.prisma.product.findFirst({
      where: { id, isActive: true, category: { isActive: true } },
      include: { category: true },
    });
    if (!row) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'This item is not available.',
      });
    }
    return toPublic(row);
  }
}
