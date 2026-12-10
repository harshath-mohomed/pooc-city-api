import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

const context = (user: unknown) =>
  ({
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  }) as unknown as ExecutionContext;

const setup = (required: string[] | undefined) =>
  new RolesGuard({
    getAllAndOverride: jest.fn().mockReturnValue(required),
  } as unknown as Reflector);

describe('RolesGuard', () => {
  it('allows a route that has no role requirement', () => {
    expect(
      setup(undefined).canActivate(context({ id: 'u1', role: 'customer' })),
    ).toBe(true);
  });

  it('allows a user whose role is in the list', () => {
    expect(
      setup(['admin']).canActivate(context({ id: 'u1', role: 'admin' })),
    ).toBe(true);
  });

  it('refuses a user whose role is not in the list', () => {
    expect(() =>
      setup(['admin']).canActivate(context({ id: 'u1', role: 'customer' })),
    ).toThrow(ForbiddenException);
  });
});
