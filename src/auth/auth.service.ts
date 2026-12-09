import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import type { User } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { RegisterDto } from './dto/register.dto';
import { TokenService } from './token.service';

const BCRYPT_COST = 12;

// never return the password hash
const publicUser = (u: User) => ({
  id: u.id,
  full_name: u.fullName,
  email: u.email,
  phone: u.phone,
  role: u.role,
  language: u.language,
  created_at: u.createdAt,
});

@Injectable()
export class AuthService {
  // Compared against when the email is unknown, so a missing account takes as long as a wrong password.
  private readonly dummyHash = bcrypt.hashSync(
    'not-a-real-password',
    BCRYPT_COST,
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
  ) {}

  private invalidLogin() {
    return new UnauthorizedException({
      code: 'UNAUTHENTICATED',
      message: 'Invalid email or password.',
    });
  }

  private invalidToken() {
    return new UnauthorizedException({
      code: 'UNAUTHENTICATED',
      message: 'Your session has expired. Please log in again.',
    });
  }

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException({
        code: 'EMAIL_TAKEN',
        message: 'This email is already registered.',
      });
    }
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_COST);
    const user = await this.prisma.user.create({
      data: {
        fullName: dto.full_name,
        email: dto.email,
        phone: dto.phone,
        passwordHash,
        role: 'customer', // new sign-ups are always customers (FR-02)
        language: dto.language ?? 'en',
      },
    });
    return publicUser(user);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    const passwordOk = await bcrypt.compare(
      dto.password,
      user?.passwordHash ?? this.dummyHash,
    );
    // One generic error for every reason, so nothing is revealed about accounts or apps.
    if (!user || !passwordOk || !user.isActive || user.role !== dto.client) {
      throw this.invalidLogin();
    }
    const tokens = await this.tokens.issue(user);
    return { ...tokens, user: publicUser(user) };
  }

  async refresh(dto: RefreshDto) {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.tokens.hash(dto.refresh_token) },
      include: { user: true },
    });
    if (!stored) throw this.invalidToken();

    if (stored.revokedAt) {
      // A token that was already used came back: it may be stolen, so end every session.
      await this.prisma.refreshToken.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw this.invalidToken();
    }
    if (stored.expiresAt <= new Date() || !stored.user.isActive) {
      throw this.invalidToken();
    }

    // The old token works only once. If two requests race, only one gets count 1.
    const claimed = await this.prisma.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (claimed.count !== 1) throw this.invalidToken();

    const tokens = await this.tokens.issue(stored.user);
    return { ...tokens, user: publicUser(stored.user) };
  }

  async logout(dto: RefreshDto): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: {
        tokenHash: this.tokens.hash(dto.refresh_token),
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }
}
