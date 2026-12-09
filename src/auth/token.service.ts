import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private get accessTtl(): number {
    return Number(this.config.get('JWT_ACCESS_TTL_SECONDS') ?? 900);
  }

  private get refreshTtlMs(): number {
    return (
      Number(this.config.get('JWT_REFRESH_TTL_DAYS') ?? 7) * 24 * 60 * 60 * 1000
    );
  }

  /** Refresh tokens are long random values, so a fast hash is enough to store them safely. */
  hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async issue(user: { id: string; role: string }) {
    const access_token = await this.jwt.signAsync(
      { sub: user.id, role: user.role },
      { expiresIn: this.accessTtl },
    );
    const refresh_token = randomBytes(48).toString('base64url');
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: this.hash(refresh_token),
        expiresAt: new Date(Date.now() + this.refreshTtlMs),
      },
    });
    return {
      access_token,
      refresh_token,
      token_type: 'Bearer' as const,
      expires_in: this.accessTtl,
    };
  }
}
