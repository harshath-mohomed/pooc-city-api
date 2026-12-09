import { ConflictException } from '@nestjs/common';
import { AuthService } from './auth.service';

describe('AuthService.register', () => {
  const dto = { full_name: 'Nimal Perera', email: 'nimal@example.com', phone: '0771234501', password: 'Passw0rd!x' };

  const makeService = (existing: unknown) => {
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue(existing),
        create: jest.fn().mockImplementation(({ data }) =>
          Promise.resolve({ id: 'u1', createdAt: new Date(), ...data }),
        ),
      },
    };
    return { service: new AuthService(prisma as never), prisma };
  };

  it('creates a customer and never returns the password hash', async () => {
    const { service, prisma } = makeService(null);
    const result = await service.register(dto);
    expect(result.role).toBe('customer');
    expect(result).not.toHaveProperty('passwordHash');
    const saved = prisma.user.create.mock.calls[0][0].data;
    expect(saved.passwordHash).not.toBe(dto.password);
  });

  it('rejects an email that is already registered', async () => {
    const { service, prisma } = makeService({ id: 'u0' });
    await expect(service.register(dto)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.user.create).not.toHaveBeenCalled();
  });
});