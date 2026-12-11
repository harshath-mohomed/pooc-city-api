/** True when a Prisma error has this code (P2002 = unique value exists, P2003 = still referenced). */
export const isPrismaCode = (e: unknown, code: string): boolean =>
  typeof e === 'object' &&
  e !== null &&
  (e as { code?: unknown }).code === code;
