import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Category } from '../generated/prisma/client';
import { isPrismaCode } from '../common/prisma-errors';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

const publicCategory = (c: Category) => ({
  id: c.id,
  name_en: c.nameEn,
  name_si: c.nameSi,
});
const adminCategory = (c: Category) => ({
  ...publicCategory(c),
  is_active: c.isActive,
});

const exists = () =>
  new ConflictException({
    code: 'CATEGORY_EXISTS',
    message: 'A category with this name already exists.',
  });
const notEmpty = () =>
  new ConflictException({
    code: 'CATEGORY_NOT_EMPTY',
    message:
      'This category still has items. Move or remove them first, or hide the category instead.',
  });

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async listActive() {
    const rows = await this.prisma.category.findMany({
      where: { isActive: true },
      orderBy: { nameEn: 'asc' },
    });
    return rows.map(publicCategory);
  }

  async listAll() {
    const rows = await this.prisma.category.findMany({
      orderBy: { nameEn: 'asc' },
      include: { _count: { select: { products: true } } },
    });
    return rows.map((r) => ({
      ...adminCategory(r),
      product_count: r._count.products,
    }));
  }

  private async assertNameFree(name: string, exceptId?: string) {
    const clash = await this.prisma.category.findFirst({
      where: {
        nameEn: { equals: name, mode: 'insensitive' },
        ...(exceptId ? { NOT: { id: exceptId } } : {}),
      },
    });
    if (clash) throw exists();
  }

  private async get(id: string) {
    const row = await this.prisma.category.findUnique({ where: { id } });
    if (!row) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Category not found.',
      });
    }
    return row;
  }

  async create(dto: CreateCategoryDto) {
    await this.assertNameFree(dto.name_en);
    try {
      const row = await this.prisma.category.create({
        data: {
          nameEn: dto.name_en,
          nameSi: dto.name_si,
          isActive: dto.is_active ?? true,
        },
      });
      return adminCategory(row);
    } catch (e) {
      if (isPrismaCode(e, 'P2002')) throw exists();
      throw e;
    }
  }

  async update(id: string, dto: UpdateCategoryDto) {
    await this.get(id);
    if (dto.name_en !== undefined) await this.assertNameFree(dto.name_en, id);
    try {
      const row = await this.prisma.category.update({
        where: { id },
        data: {
          nameEn: dto.name_en,
          nameSi: dto.name_si,
          isActive: dto.is_active,
        },
      });
      return adminCategory(row);
    } catch (e) {
      if (isPrismaCode(e, 'P2002')) throw exists();
      throw e;
    }
  }

  async remove(id: string): Promise<void> {
    await this.get(id);
    // Counts hidden products too: they still point at the category.
    if ((await this.prisma.product.count({ where: { categoryId: id } })) > 0) {
      throw notEmpty();
    }
    try {
      await this.prisma.category.delete({ where: { id } });
    } catch (e) {
      if (isPrismaCode(e, 'P2003')) throw notEmpty(); // something else still uses it
      throw e;
    }
  }
}
