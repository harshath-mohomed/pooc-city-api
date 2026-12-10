import { ConflictException, NotFoundException } from '@nestjs/common';
import { AdminUsersService } from './admin-users.service';
import { ListUsersQuery } from './dto/list-users.query';

const makeUser = (over: Record<string, unknown> = {}) => ({
  id: 'u2',
  fullName: 'Saman Fernando',
  email: 'saman@poocity.lk',
  phone: '0701110201',
  passwordHash: 'secret-hash',
  role: 'delivery',
  language: 'en',
  isActive: true,
  createdAt: new Date(),
  ...over,
});

const admin = { id: 'a1', role: 'admin' as const };

const setup = (found: unknown = makeUser()) => {
  const tx = {
    user: {
      update: jest.fn().mockResolvedValue(makeUser({ isActive: false })),
    },
    refreshToken: { updateMany: jest.fn().mockResolvedValue({ count: 2 }) },
  };
  const prisma = {
    user: {
      findUnique: jest.fn().mockResolvedValue(found),
      findMany: jest.fn().mockResolvedValue([makeUser()]),
      count: jest.fn().mockResolvedValue(1),
      create: jest.fn().mockResolvedValue(makeUser()),
    },
    $transaction: jest.fn((arg: unknown) =>
      typeof arg === 'function'
        ? (arg as (t: typeof tx) => unknown)(tx)
        : Promise.all(arg as Promise<unknown>[]),
    ),
  };
  return { service: new AdminUsersService(prisma as never), prisma, tx };
};

describe('AdminUsersService.list', () => {
  it('pages the results and never returns the password hash', async () => {
    const { service, prisma } = setup();
    const query = Object.assign(new ListUsersQuery(), {
      role: 'delivery' as const,
      page: 3,
      limit: 10,
    });
    const result = await service.list(query);
    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 20, take: 10 }),
    );
    expect(result.meta).toEqual({ page: 3, limit: 10, total: 1 });
    expect(result.data[0]).not.toHaveProperty('passwordHash');
  });
});

describe('AdminUsersService.create', () => {
  const dto = {
    full_name: 'Saman Fernando',
    email: 'saman@poocity.lk',
    phone: '0701110201',
    password: 'Welcome#2026',
    role: 'delivery' as const,
  };

  it('creates a delivery account', async () => {
    const { service, prisma } = setup(null);
    const result = await service.create(dto);
    expect(result.role).toBe('delivery');
    expect(prisma.user.create).toHaveBeenCalledTimes(1);
  });

  it('rejects an email that is already registered', async () => {
    const { service, prisma } = setup(makeUser());
    await expect(service.create(dto)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.user.create).not.toHaveBeenCalled();
  });
});

describe('AdminUsersService.update', () => {
  it('returns 404 for an unknown user', async () => {
    const { service } = setup(null);
    await expect(
      service.update(admin, 'u2', { full_name: 'X Y' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('does not let an admin deactivate their own account', async () => {
    const { service, tx } = setup(makeUser({ id: 'a1', role: 'admin' }));
    await expect(
      service.update(admin, 'a1', { is_active: false }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(tx.user.update).not.toHaveBeenCalled();
  });

  it('revokes refresh tokens when it deactivates a user', async () => {
    const { service, tx } = setup(makeUser());
    await service.update(admin, 'u2', { is_active: false });
    expect(tx.refreshToken.updateMany).toHaveBeenCalledTimes(1);
  });

  it('keeps refresh tokens when only the name changes', async () => {
    const { service, tx } = setup(makeUser());
    await service.update(admin, 'u2', { full_name: 'Saman F.' });
    expect(tx.refreshToken.updateMany).not.toHaveBeenCalled();
  });
});
