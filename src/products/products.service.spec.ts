import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { ProductsService } from './products.service';

const row = (over: Record<string, unknown> = {}) => ({
  id: 'p1',
  category: { id: 'c1', nameEn: 'Grains', nameSi: 'ධාන්‍ය' },
  nameEn: 'Basmati rice',
  nameSi: 'බාස්මති සහල්',
  descriptionEn: null,
  descriptionSi: null,
  imageUrl: null,
  saleType: 'weight',
  price: { toFixed: () => '325.00' },
  stockQty: 48500,
  maxOrderQty: 5000,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...over,
});

const setup = (
  opts: { found?: unknown; category?: unknown; used?: number } = {},
) => {
  const prisma = {
    product: {
      findUnique: jest
        .fn()
        .mockResolvedValue(opts.found === undefined ? row() : opts.found),
      findMany: jest.fn().mockResolvedValue([row()]),
      count: jest.fn().mockResolvedValue(1),
      create: jest.fn().mockResolvedValue(row()),
      update: jest.fn().mockResolvedValue(row()),
    },
    category: {
      findUnique: jest
        .fn()
        .mockResolvedValue(
          opts.category === undefined ? { id: 'c1' } : opts.category,
        ),
    },
    orderItem: { count: jest.fn().mockResolvedValue(opts.used ?? 0) },
    cartItem: { count: jest.fn().mockResolvedValue(0) },
    $transaction: jest.fn((queries: Promise<unknown>[]) =>
      Promise.all(queries),
    ),
  };
  return { service: new ProductsService(prisma as never), prisma };
};

const dto = {
  category_id: 'c1',
  name_en: 'Basmati rice',
  name_si: 'බාස්මති සහල්',
  sale_type: 'weight' as const,
  price: '325.00',
  stock_qty: 48500,
  max_order_qty: 5000,
};

describe('ProductsService', () => {
  it('creates a product and returns the price as a string', async () => {
    const { service, prisma } = setup();
    const result = await service.create(dto);
    expect(result.price).toBe('325.00');
    expect(prisma.product.create).toHaveBeenCalledTimes(1);
  });

  it('rejects a weight item whose maximum is not a multiple of 25 g', async () => {
    const { service, prisma } = setup();
    await expect(
      service.create({ ...dto, max_order_qty: 5010 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.product.create).not.toHaveBeenCalled();
  });

  it('accepts any maximum for a unit item', async () => {
    const { service } = setup();
    await expect(
      service.create({ ...dto, sale_type: 'unit', max_order_qty: 7 }),
    ).resolves.toBeDefined();
  });

  it('rejects an unknown category', async () => {
    const { service, prisma } = setup({ category: null });
    await expect(service.create(dto)).rejects.toMatchObject({
      response: { code: 'CATEGORY_NOT_FOUND' },
    });
    expect(prisma.product.create).not.toHaveBeenCalled();
  });

  it('returns 404 for an unknown product', async () => {
    const { service } = setup({ found: null });
    await expect(service.get('p9')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('refuses to change unit/weight once the item is in an order', async () => {
    const { service, prisma } = setup({ used: 2 });
    await expect(
      service.update('p1', { sale_type: 'unit' }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.product.update).not.toHaveBeenCalled();
  });

  it('checks the weight step against the existing sale type on a partial edit', async () => {
    const { service } = setup(); // the stored item is a weight item
    await expect(
      service.update('p1', { max_order_qty: 5010 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('hides a product instead of deleting it', async () => {
    const { service, prisma } = setup();
    await service.hide('p1');
    expect(prisma.product.update).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { isActive: false },
    });
  });

  it('sets the price and the stock', async () => {
    const { service, prisma } = setup();
    await service.setPrice('p1', '350.00');
    await service.setStock('p1', 100);
    expect(prisma.product.update).toHaveBeenCalledTimes(2);
  });
});
