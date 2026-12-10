import type { User } from '../generated/prisma/client';

// never return the password hash
export const publicUser = (u: User) => ({
  id: u.id,
  full_name: u.fullName,
  email: u.email,
  phone: u.phone,
  role: u.role,
  language: u.language,
  created_at: u.createdAt,
});

export const adminUser = (u: User) => ({
  ...publicUser(u),
  is_active: u.isActive,
});
