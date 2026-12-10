import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateMeDto } from './dto/update-me.dto';
import { publicUser } from './public-user';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /** The account must still exist and be active, even if the token is still valid. */
  private async activeUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user || !user.isActive) {
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Please log in.',
      });
    }
    return user;
  }

  async getMe(id: string) {
    return publicUser(await this.activeUser(id));
  }

  async updateMe(id: string, dto: UpdateMeDto) {
    await this.activeUser(id);
    const user = await this.prisma.user.update({
      where: { id },
      data: {
        fullName: dto.full_name,
        phone: dto.phone,
        language: dto.language,
      },
    });
    return publicUser(user);
  }
}
