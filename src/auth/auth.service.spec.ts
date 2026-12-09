import { ConflictException } from '@nestjs/common';
import { AuthService } from './auth.service';

type CreateArgs = { data: { passwordHash: string; role: string } };

describe('AuthService.register', () => {
  const dto = {
    full_name: 'Nimal Perera',
    email: 'nimal@example.com',
    phone: '0771234501',
    password: 'Passw0rd!x',
  };

  const makeService = (existing: unknown) => {
    const create = jest.fn((args: CreateArgs) =>
      Promise.resolve({ id: 'u1', createdAt: new Date(), ...args.data }),
    );
    const prisma = {
      user: { findUnique: jest.fn().mockResolvedValue(existing), create },
    };
    return { service: new AuthService(prisma as never), create };
  };

  it('creates a customer and never returns the password hash', async () => {
    const { service, create } = makeService(null);
    const result = await service.register(dto);
    expect(result.role).toBe('customer');
    expect(result).not.toHaveProperty('passwordHash');
    expect(create.mock.calls[0][0].data.passwordHash).not.toBe(dto.password);
  });

  it('rejects an email that is already registered', async () => {
    const { service, create } = makeService({ id: 'u0' });
    await expect(service.register(dto)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(create).not.toHaveBeenCalled();
  });
});
