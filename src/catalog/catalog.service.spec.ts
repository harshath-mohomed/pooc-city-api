import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { CatalogQuery } from './dto/catalog-query.dto';

const row = (over: Record<string, unknown> = {}) => ({
  id: 'p1',
  category: { id: 'c1', nameEn: 'Grains', nameSi: 'ධාන්‍ය' },
  nameEn: 'Basmati rice',
  nameSi: 'බාස්මති සහල්',
  descriptionEn: null,
  descriptionSi: null,
  imageUrl: '/uploads/products/a.png',
  saleType: 'weight',
  price: { toFixed: () => '325.00' },
  stockQty: 48500,
  maxOrderQty: 5000,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...over,
});

const setup = (rows: unknown[] = [row()], found: unknown = row()) => {
  const prisma = {
    product: {
      findMany: jest.fn().mockResolvedValue(rows),
      count: jest.fn().mockResolvedValue(rows.length),
      findFirst: jest.fn().mockResolvedValue(found),
    },
    $transaction: jest.fn((queries: Promise<unknown>[]) =>
      Promise.all(queries),
    ),
  };
  return { service: new CatalogService(prisma as never), prisma };
};

const query = (over: Partial<CatalogQuery> = {}) =>
  Object.assign(new CatalogQuery(), over);

describe('CatalogService.list', () => {
  it('asks only for active items in active categories', async () => {
    const { service, prisma } = setup();
    await service.list(query());
    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          isActive: true,
          category: { isActive: true },
        }) as unknown,
      }),
    );
  });

  it('does not reveal the exact stock', async () => {
    const { service } = setup();
    const result = await service.list(query());
    expect(result.data[0]).not.toHaveProperty('stock_qty');
    expect(result.data[0].stock_status).toBe('in_stock');
    expect(result.data[0].max_quantity).toBe(5000);
    expect(result.data[0].quantity_step).toBe(25);
  });

  it('flags a unit item with no stock as out of stock', async () => {
    const { service } = setup([
      row({ saleType: 'unit', stockQty: 0, maxOrderQty: 10 }),
    ]);
    const result = await service.list(query());
    expect(result.data[0].stock_status).toBe('out_of_stock');
    expect(result.data[0].max_quantity).toBe(0);
  });

  it('flags a weight item below one step as out of stock', async () => {
    const { service } = setup([row({ stockQty: 10 })]);
    const result = await service.list(query());
    expect(result.data[0].stock_status).toBe('out_of_stock');
  });

  it('passes the price range to the database', async () => {
    const { service, prisma } = setup();
    await service.list(query({ min_price: '100', max_price: '500' }));
    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          price: { gte: '100', lte: '500' },
        }) as unknown,
      }),
    );
  });

  it('rejects a price range where the minimum is above the maximum', async () => {
    const { service } = setup();
    await expect(
      service.list(query({ min_price: '500', max_price: '100' })),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('pages the results', async () => {
    const { service, prisma } = setup();
    const result = await service.list(query({ page: 3, limit: 10 }));
    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 20, take: 10 }),
    );
    expect(result.meta).toEqual({ page: 3, limit: 10, total: 1 });
  });
});

describe('CatalogService.get', () => {
  it('returns an active item', async () => {
    const { service } = setup();
    expect((await service.get('p1')).id).toBe('p1');
  });

  it('returns 404 for a hidden or unknown item', async () => {
    const { service } = setup([], null);
    await expect(service.get('p9')).rejects.toBeInstanceOf(NotFoundException);
  });
});
