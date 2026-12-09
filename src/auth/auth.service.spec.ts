import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';

const PASSWORD = 'Passw0rd!x';
const HASH = bcrypt.hashSync(PASSWORD, 4); // low cost, test data only

const makeUser = (over: Record<string, unknown> = {}) => ({
  id: 'u1',
  fullName: 'Nimal Perera',
  email: 'nimal@example.com',
  phone: '0771234501',
  passwordHash: HASH,
  role: 'customer',
  language: 'en',
  isActive: true,
  createdAt: new Date(),
  ...over,
});

const setup = (user: unknown = null, stored: unknown = null) => {
  const prisma = {
    user: {
      findUnique: jest.fn().mockResolvedValue(user),
      create: jest.fn().mockResolvedValue(makeUser()),
    },
    refreshToken: {
      findUnique: jest.fn().mockResolvedValue(stored),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const tokens = {
    hash: jest.fn((t: string) => `hash:${t}`),
    issue: jest.fn().mockResolvedValue({
      access_token: 'access',
      refresh_token: 'refresh',
      token_type: 'Bearer',
      expires_in: 900,
    }),
  };
  const service = new AuthService(prisma as never, tokens as never);
  return { service, prisma, tokens };
};

const login = {
  email: 'nimal@example.com',
  password: PASSWORD,
  client: 'customer' as const,
};
const token = { refresh_token: 'x'.repeat(40) };

describe('AuthService.register', () => {
  const dto = {
    full_name: 'Nimal Perera',
    email: 'nimal@example.com',
    phone: '0771234501',
    password: PASSWORD,
  };

  it('creates a customer and never returns the password hash', async () => {
    const { service, prisma } = setup(null);
    const result = await service.register(dto);
    expect(result.role).toBe('customer');
    expect(result).not.toHaveProperty('passwordHash');
    expect(prisma.user.create).toHaveBeenCalledTimes(1);
  });

  it('rejects an email that is already registered', async () => {
    const { service, prisma } = setup(makeUser());
    await expect(service.register(dto)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.user.create).not.toHaveBeenCalled();
  });
});

describe('AuthService.login', () => {
  it('returns tokens and the user for correct details', async () => {
    const { service } = setup(makeUser());
    const result = await service.login(login);
    expect(result.access_token).toBe('access');
    expect(result.user.email).toBe('nimal@example.com');
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it.each([
    ['a wrong password', makeUser(), { ...login, password: 'wrong-password' }],
    ['an unknown email', null, login],
    ['a deactivated account', makeUser({ isActive: false }), login],
    [
      'the wrong app (customer account, delivery app)',
      makeUser(),
      { ...login, client: 'delivery' as const },
    ],
  ])('gives the same generic error for %s', async (_name, user, dto) => {
    const { service, tokens } = setup(user);
    await expect(service.login(dto)).rejects.toMatchObject({
      response: {
        code: 'UNAUTHENTICATED',
        message: 'Invalid email or password.',
      },
    });
    expect(tokens.issue).not.toHaveBeenCalled();
  });
});

describe('AuthService.refresh', () => {
  const future = new Date(Date.now() + 60_000);
  const valid = {
    id: 't1',
    userId: 'u1',
    revokedAt: null,
    expiresAt: future,
    user: makeUser(),
  };

  it('issues new tokens and revokes the old one', async () => {
    const { service, prisma, tokens } = setup(null, valid);
    const result = await service.refresh(token);
    expect(result.access_token).toBe('access');
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledTimes(1);
    expect(tokens.issue).toHaveBeenCalledTimes(1);
  });

  it('rejects an unknown token', async () => {
    const { service } = setup(null, null);
    await expect(service.refresh(token)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects an expired token', async () => {
    const { service, tokens } = setup(null, {
      ...valid,
      expiresAt: new Date(Date.now() - 1000),
    });
    await expect(service.refresh(token)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(tokens.issue).not.toHaveBeenCalled();
  });

  it('ends all sessions when a used token comes back', async () => {
    const { service, prisma, tokens } = setup(null, {
      ...valid,
      revokedAt: new Date(),
    });
    await expect(service.refresh(token)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 'u1', revokedAt: null },
      data: { revokedAt: expect.any(Date) as Date },
    });
    expect(tokens.issue).not.toHaveBeenCalled();
  });
});

describe('AuthService.logout', () => {
  it('revokes the token and does not complain about an unknown one', async () => {
    const { service, prisma } = setup();
    await expect(service.logout(token)).resolves.toBeUndefined();
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledTimes(1);
  });
});
