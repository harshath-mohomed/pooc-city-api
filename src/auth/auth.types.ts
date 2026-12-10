import type { Request } from 'express';

export type Role = 'customer' | 'admin' | 'delivery';
export const ROLE_VALUES: readonly string[] = ['customer', 'admin', 'delivery'];

export interface AuthUser {
  id: string;
  role: Role;
}

export type AuthenticatedRequest = Request & { user: AuthUser };
