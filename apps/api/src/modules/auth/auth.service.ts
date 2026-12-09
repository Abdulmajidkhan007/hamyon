import { Injectable } from '@nestjs/common';
import {
  type AuthResponseDto,
  type ChangePasswordInput,
  DEFAULT_CATEGORIES,
  type LoginInput,
  type RegisterData,
} from '@hamyon/shared';
import { badRequest, conflict, unauthorized } from '../../common/app-error.js';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { PasswordService } from './password.service.js';
import { type TokenPair, TokenService } from './token.service.js';
import { toUserDto } from './user.mapper.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly tokens: TokenService,
  ) {}

  /** Ro'yxatdan o'tish: foydalanuvchi + standart kategoriyalar + "Naqd" hamyoni bitta tranzaksiyada. */
  async register(input: RegisterData, userAgent?: string): Promise<AuthResponseDto> {
    const passwordHash = await this.passwords.hash(input.password);
    try {
      const user = await this.prisma.user.create({
        data: {
          email: input.email,
          name: input.name,
          passwordHash,
          currency: input.currency,
          categories: { createMany: { data: DEFAULT_CATEGORIES.map((c) => ({ ...c })) } },
          accounts: { create: { name: 'Naqd', type: 'cash', currency: input.currency, color: '#10b981' } },
        },
      });
      return { user: toUserDto(user), ...(await this.tokens.issue(user.id, user.tokenVersion, userAgent)) };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw conflict('email_taken', 'This email is already registered');
      }
      throw e;
    }
  }

  async login(input: LoginInput, userAgent?: string): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findUnique({ where: { email: input.email } });
    const ok = await this.passwords.verify(input.password, user?.passwordHash ?? null);
    if (!user || !ok) throw unauthorized('invalid_credentials', 'Email or password is incorrect');
    return { user: toUserDto(user), ...(await this.tokens.issue(user.id, user.tokenVersion, userAgent)) };
  }

  refresh(refreshToken: string, userAgent?: string): Promise<{ userId: string; tokens: TokenPair }> {
    return this.tokens.rotate(refreshToken, userAgent);
  }

  logout(refreshToken: string): Promise<void> {
    return this.tokens.revokeFamily(refreshToken);
  }

  /** Parol almashsa barcha sessiyalar yopiladi; joriy qurilmaga yangi juftlik beriladi. */
  async changePassword(userId: string, input: ChangePasswordInput, userAgent?: string): Promise<TokenPair> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!(await this.passwords.verify(input.currentPassword, user.passwordHash))) {
      throw badRequest('wrong_password', 'Current password is incorrect');
    }
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await this.passwords.hash(input.newPassword), tokenVersion: { increment: 1 } },
    });
    await this.tokens.revokeAllForUser(userId);
    return this.tokens.issue(userId, updated.tokenVersion, userAgent);
  }
}
