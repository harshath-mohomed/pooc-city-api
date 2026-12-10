import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import type { AuthUser } from '../../auth/auth.types';
import { BCRYPT_COST } from '../../auth/password';
import { pageArgs, pageResult } from '../../common/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import { adminUser } from '../../users/public-user';
import { CreateUserDto } from './dto/create-user.dto';
import { ListUsersQuery } from './dto/list-users.query';
import { UpdateUserDto } from './dto/update-user.dto';

const emailTaken = () =>
  new ConflictException({
    code: 'EMAIL_TAKEN',
    message: 'This email is already registered.',
  });

// Prisma's error code for "unique value already exists".
const isUniqueViolation = (e: unknown) =>
  typeof e === 'object' &&
  e !== null &&
  (e as { code?: unknown }).code === 'P2002';

@Injectable()
export class AdminUsersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListUsersQuery) {
    const where = {
      ...(query.role ? { role: query.role } : {}),
      ...(query.is_active !== undefined ? { isActive: query.is_active } : {}),
      ...(query.q
        ? {
            OR: [
              { fullName: { contains: query.q, mode: 'insensitive' as const } },
              { email: { contains: query.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        ...pageArgs(query),
      }),
      this.prisma.user.count({ where }),
    ]);
    return pageResult(rows.map(adminUser), query, total);
  }

  async create(dto: CreateUserDto) {
    const exists = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (exists) throw emailTaken();
    try {
      const user = await this.prisma.user.create({
        data: {
          fullName: dto.full_name,
          email: dto.email,
          phone: dto.phone,
          passwordHash: await bcrypt.hash(dto.password, BCRYPT_COST),
          role: dto.role,
          language: dto.language ?? 'en',
        },
      });
      return adminUser(user);
    } catch (e) {
      if (isUniqueViolation(e)) throw emailTaken();
      throw e;
    }
  }

  async update(actor: AuthUser, id: string, dto: UpdateUserDto) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'User not found.',
      });
    }
    if (dto.is_active === false && id === actor.id) {
      throw new ConflictException({
        code: 'CANNOT_DEACTIVATE_SELF',
        message: 'You cannot deactivate your own account.',
      });
    }

    const deactivating = dto.is_active === false && user.isActive;
    const updated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.user.update({
        where: { id },
        data: {
          fullName: dto.full_name,
          phone: dto.phone,
          language: dto.language,
          isActive: dto.is_active,
        },
      });
      if (deactivating) {
        // no new tokens for a deactivated account
        await tx.refreshToken.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      return row;
    });
    return adminUser(updated);
  }
}
