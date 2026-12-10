import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard';

type Req = { headers: Record<string, string | undefined>; user?: unknown };

const context = (request: Req) =>
  ({
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => request }),
  }) as unknown as ExecutionContext;

const setup = (isPublic: boolean, verify: jest.Mock = jest.fn()) => {
  const reflector = {
    getAllAndOverride: jest.fn().mockReturnValue(isPublic),
  } as unknown as Reflector;
  return new JwtAuthGuard({ verifyAsync: verify } as never, reflector);
};

describe('JwtAuthGuard', () => {
  it('lets a public route through without a token', async () => {
    await expect(
      setup(true).canActivate(context({ headers: {} })),
    ).resolves.toBe(true);
  });

  it('rejects a request without a token', async () => {
    await expect(
      setup(false).canActivate(context({ headers: {} })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a header that is not a Bearer token', async () => {
    const request = { headers: { authorization: 'Basic abc' } };
    await expect(
      setup(false).canActivate(context(request)),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a token that fails verification', async () => {
    const verify = jest.fn().mockRejectedValue(new Error('expired'));
    const request = { headers: { authorization: 'Bearer abc' } };
    await expect(
      setup(false, verify).canActivate(context(request)),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a token with an unknown role', async () => {
    const verify = jest.fn().mockResolvedValue({ sub: 'u1', role: 'owner' });
    const request = { headers: { authorization: 'Bearer abc' } };
    await expect(
      setup(false, verify).canActivate(context(request)),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('accepts a valid token and sets the user on the request', async () => {
    const verify = jest.fn().mockResolvedValue({ sub: 'u1', role: 'admin' });
    const request: Req = { headers: { authorization: 'Bearer abc' } };
    await expect(
      setup(false, verify).canActivate(context(request)),
    ).resolves.toBe(true);
    expect(request.user).toEqual({ id: 'u1', role: 'admin' });
  });
});
