import { ConflictException, NotFoundException } from '@nestjs/common';
import { CategoriesService } from './categories.service';

const row = (over: Record<string, unknown> = {}) => ({
  id: 'c1',
  nameEn: 'Dairy',
  nameSi: 'කිරි නිෂ්පාදන',
  isActive: true,
  ...over,
});

const setup = (
  opts: { found?: unknown; clash?: unknown; products?: number } = {},
) => {
  const prisma = {
    category: {
      findMany: jest.fn().mockResolvedValue([row()]),
      findFirst: jest.fn().mockResolvedValue(opts.clash ?? null),
      findUnique: jest
        .fn()
        .mockResolvedValue(opts.found === undefined ? row() : opts.found),
      create: jest.fn().mockResolvedValue(row()),
      update: jest.fn().mockResolvedValue(row({ nameEn: 'Milk' })),
      delete: jest.fn().mockResolvedValue(row()),
    },
    product: { count: jest.fn().mockResolvedValue(opts.products ?? 0) },
  };
  return { service: new CategoriesService(prisma as never), prisma };
};

describe('CategoriesService', () => {
  it('lists only active categories for the public', async () => {
    const { service, prisma } = setup();
    await service.listActive();
    expect(prisma.category.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isActive: true } }),
    );
  });

  it('rejects a name that already exists, ignoring case', async () => {
    const { service, prisma } = setup({ clash: row() });
    await expect(
      service.create({ name_en: 'dairy', name_si: 'x' }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.category.create).not.toHaveBeenCalled();
  });

  it('returns 404 when updating an unknown category', async () => {
    const { service } = setup({ found: null });
    await expect(
      service.update('c9', { name_en: 'Milk' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('refuses to delete a category that still has products', async () => {
    const { service, prisma } = setup({ products: 3 });
    await expect(service.remove('c1')).rejects.toMatchObject({
      response: { code: 'CATEGORY_NOT_EMPTY' },
    });
    expect(prisma.category.delete).not.toHaveBeenCalled();
  });

  it('deletes an empty category', async () => {
    const { service, prisma } = setup({ products: 0 });
    await service.remove('c1');
    expect(prisma.category.delete).toHaveBeenCalledWith({
      where: { id: 'c1' },
    });
  });
});
