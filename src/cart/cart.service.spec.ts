import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { CartService } from './cart.service';

const product = (over: Record<string, unknown> = {}) => ({
  id: 'p1',
  nameEn: 'Basmati rice',
  nameSi: 'බාස්මති සහල්',
  imageUrl: null,
  saleType: 'weight',
  price: new Prisma.Decimal('325.00'),
  stockQty: 48500,
  maxOrderQty: 5000,
  isActive: true,
  category: { isActive: true },
  ...over,
});

const line = (over: Record<string, unknown> = {}) => ({
  id: 'i1',
  quantity: 500,
  product: product(),
  ...over,
});

const setup = (
  opts: {
    product?: unknown;
    existing?: unknown;
    items?: unknown[];
    item?: unknown;
    deleted?: number;
  } = {},
) => {
  const prisma = {
    cart: {
      upsert: jest.fn().mockResolvedValue({ id: 'c1' }),
      findUnique: jest.fn().mockResolvedValue({ items: opts.items ?? [] }),
    },
    product: {
      findFirst: jest
        .fn()
        .mockResolvedValue(
          opts.product === undefined ? product() : opts.product,
        ),
    },
    cartItem: {
      findUnique: jest.fn().mockResolvedValue(opts.existing ?? null),
      findFirst: jest.fn().mockResolvedValue(opts.item ?? null),
      upsert: jest.fn().mockResolvedValue({}),
      update: jest.fn().mockResolvedValue({}),
      deleteMany: jest.fn().mockResolvedValue({ count: opts.deleted ?? 1 }),
    },
  };
  return { service: new CartService(prisma as never), prisma };
};

const add = (quantity: number, product_id = 'p1') => ({ product_id, quantity });

describe('CartService.get', () => {
  it('returns an empty cart', async () => {
    const { service } = setup();
    expect(await service.get('u1')).toEqual({
      items: [],
      subtotal: '0.00',
      item_count: 0,
      has_issues: false,
    });
  });

  it('calculates line totals and the subtotal', async () => {
    const { service } = setup({
      items: [
        line(),
        line({
          id: 'i2',
          quantity: 2,
          product: product({
            id: 'p2',
            saleType: 'unit',
            price: new Prisma.Decimal('280.00'),
            stockQty: 24,
            maxOrderQty: 10,
          }),
        }),
      ],
    });
    const cart = await service.get('u1');
    expect(cart.items.map((i) => i.line_total)).toEqual(['162.50', '560.00']);
    expect(cart.subtotal).toBe('722.50');
    expect(cart.has_issues).toBe(false);
  });

  it('flags problem lines and leaves them out of the subtotal', async () => {
    const { service } = setup({
      items: [
        line({ id: 'i1', product: product({ isActive: false }) }),
        line({ id: 'i2', product: product({ stockQty: 0 }) }),
        line({ id: 'i3', quantity: 1000, product: product({ stockQty: 100 }) }),
        line({ id: 'i4' }),
      ],
    });
    const cart = await service.get('u1');
    expect(cart.items.map((i) => i.issue)).toEqual([
      'unavailable',
      'out_of_stock',
      'exceeds_available',
      null,
    ]);
    expect(cart.subtotal).toBe('162.50');
    expect(cart.has_issues).toBe(true);
  });
});

describe('CartService.add', () => {
  it('adds a new line', async () => {
    const { service, prisma } = setup();
    await service.add('u1', add(500));
    expect(prisma.cartItem.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: { cartId: 'c1', productId: 'p1', quantity: 500 },
      }) as unknown,
    );
  });

  it('adds to the quantity of an existing line', async () => {
    const { service, prisma } = setup({ existing: { quantity: 500 } });
    await service.add('u1', add(500));
    expect(prisma.cartItem.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ update: { quantity: 1000 } }) as unknown,
    );
  });

  it('refuses a weight that is not a multiple of 25 g', async () => {
    const { service, prisma } = setup();
    await expect(service.add('u1', add(510))).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.cartItem.upsert).not.toHaveBeenCalled();
  });

  it('refuses more than the maximum and says how much is allowed', async () => {
    const { service } = setup({ existing: { quantity: 4800 } });
    await expect(service.add('u1', add(500))).rejects.toMatchObject({
      response: {
        code: 'QUANTITY_NOT_AVAILABLE',
        details: [{ product_id: 'p1', max_quantity: 5000 }],
      },
    });
  });

  it('refuses an item with no stock', async () => {
    const { service } = setup({ product: product({ stockQty: 0 }) });
    await expect(service.add('u1', add(25))).rejects.toMatchObject({
      response: { code: 'OUT_OF_STOCK' },
    });
  });

  it('returns 404 for a hidden or unknown item', async () => {
    const { service } = setup({ product: null });
    await expect(service.add('u1', add(25))).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

describe('CartService.setQuantity', () => {
  it('changes the quantity of the customer’s own line', async () => {
    const { service, prisma } = setup({ item: line() });
    await service.setQuantity('u1', 'i1', 750);
    expect(prisma.cartItem.update).toHaveBeenCalledWith({
      where: { id: 'i1' },
      data: { quantity: 750 },
    });
  });

  it('returns 404 for a line that is not theirs', async () => {
    const { service, prisma } = setup({ item: null });
    await expect(service.setQuantity('u1', 'i9', 100)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.cartItem.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'i9', cart: { userId: 'u1' } },
      }) as unknown,
    );
  });

  it('refuses a quantity above the maximum', async () => {
    const { service } = setup({ item: line() });
    await expect(service.setQuantity('u1', 'i1', 5025)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });
});

describe('CartService.remove', () => {
  it('only removes the customer’s own line', async () => {
    const { service, prisma } = setup();
    await service.remove('u1', 'i1');
    expect(prisma.cartItem.deleteMany).toHaveBeenCalledWith({
      where: { id: 'i1', cart: { userId: 'u1' } },
    });
  });

  it('returns 404 when nothing was removed', async () => {
    const { service } = setup({ deleted: 0 });
    await expect(service.remove('u1', 'i9')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

describe('CartService.merge', () => {
  it('caps quantities, rounds weights down, and skips unavailable items', async () => {
    const { service, prisma } = setup({ existing: { quantity: 4800 } });
    prisma.product.findFirst
      .mockResolvedValueOnce(product()) // rice: 4800 + 500 is capped at 5000
      .mockResolvedValueOnce(null); // an item that no longer exists
    await service.merge('u1', { items: [add(510), add(2, 'gone')] });
    expect(prisma.cartItem.upsert).toHaveBeenCalledTimes(1);
    expect(prisma.cartItem.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ update: { quantity: 5000 } }) as unknown,
    );
  });

  it('skips an item that is out of stock', async () => {
    const { service, prisma } = setup({ product: product({ stockQty: 0 }) });
    await service.merge('u1', { items: [add(500)] });
    expect(prisma.cartItem.upsert).not.toHaveBeenCalled();
  });
});
