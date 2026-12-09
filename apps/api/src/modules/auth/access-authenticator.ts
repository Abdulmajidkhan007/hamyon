import { Injectable } from '@nestjs/common';
import { unauthorized } from '../../common/app-error.js';
import { type AuthUser } from '../../common/auth.decorators.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { TokenService } from './token.service.js';

/**
 * Access token → foydalanuvchi. Token ichidagi `ver` User.tokenVersion bilan
 * mos bo'lishi shart: parol almashsa eski access tokenlar darhol yaroqsiz.
 */
@Injectable()
export class AccessAuthenticator {
  constructor(
    private readonly tokens: TokenService,
    private readonly prisma: PrismaService,
  ) {}

  async authenticate(accessToken: string): Promise<AuthUser> {
    const claims = await this.tokens.verifyAccessToken(accessToken);
    const user = await this.prisma.user.findUnique({ where: { id: claims.sub }, select: { id: true, tokenVersion: true } });
    if (!user || user.tokenVersion !== claims.ver) throw unauthorized('invalid_token', 'Access token is invalid or expired');
    return { id: user.id };
  }
}
