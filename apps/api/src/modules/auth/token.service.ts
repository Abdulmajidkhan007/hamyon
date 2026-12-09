import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { type Env } from '../../config/env.js';
import { InjectEnv } from '../../config/config.module.js';
import { unauthorized } from '../../common/app-error.js';
import { PrismaService } from '../../prisma/prisma.service.js';

export type TokenPair = {
  accessToken: string;
  refreshToken: string;
  /** Seconds until the access token expires. */
  expiresIn: number;
};

export type AccessClaims = { sub: string; ver: number };

/**
 * Two refreshes racing with the same token (two browser tabs refreshing at
 * once) must not look like token theft. Within this window a rotated
 * token is answered with 401 `refresh_race` instead of revoking the family.
 */
const ROTATION_GRACE_MS = 10_000;

@Injectable()
export class TokenService {
  private readonly logger = new Logger(TokenService.name);

  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    @InjectEnv() private readonly env: Env,
  ) {}

  /** HMAC-SHA256 of a high-entropy opaque token (refresh, email links). */
  hashOpaqueToken(token: string): string {
    return createHmac('sha256', this.env.JWT_REFRESH_SECRET).update(token).digest('hex');
  }

  async verifyAccessToken(token: string): Promise<AccessClaims> {
    try {
      const claims = await this.jwt.verifyAsync<Partial<AccessClaims>>(token, {
        secret: this.env.JWT_ACCESS_SECRET,
        algorithms: ['HS256'],
      });
      if (typeof claims.sub !== 'string' || typeof claims.ver !== 'number') throw new Error('malformed claims');
      return { sub: claims.sub, ver: claims.ver };
    } catch {
      throw unauthorized('invalid_token', 'Access token is invalid or expired');
    }
  }

  /** Starts a new refresh-token family (login / register). */
  issue(userId: string, tokenVersion: number, userAgent?: string): Promise<TokenPair> {
    return this.mint(userId, tokenVersion, randomUUID(), userAgent);
  }

  /** Rotates a refresh token. Reuse of an already-rotated token revokes its whole family. */
  async rotate(refreshToken: string, userAgent?: string): Promise<{ userId: string; tokens: TokenPair }> {
    const tokenHash = this.hashOpaqueToken(refreshToken);
    const now = new Date();

    const result = await this.prisma.$transaction(async (tx) => {
      const current = await tx.refreshToken.findUnique({
        where: { tokenHash },
        include: { user: { select: { tokenVersion: true } } },
      });
      if (!current) return { kind: 'invalid' as const };

      if (current.revokedAt) {
        if (current.replacedById && now.getTime() - current.revokedAt.getTime() < ROTATION_GRACE_MS) {
          return { kind: 'race' as const };
        }
        if (current.replacedById) {
          await tx.refreshToken.updateMany({
            where: { familyId: current.familyId, revokedAt: null },
            data: { revokedAt: now },
          });
          return { kind: 'reuse' as const };
        }
        return { kind: 'invalid' as const };
      }

      if (current.expiresAt <= now) return { kind: 'invalid' as const };

      // Claim the token atomically so two concurrent rotations cannot both succeed.
      const claimed = await tx.refreshToken.updateMany({
        where: { id: current.id, revokedAt: null },
        data: { revokedAt: now },
      });
      if (claimed.count !== 1) return { kind: 'race' as const };

      const tokenVersion = current.user.tokenVersion;
      const next = await this.createRefreshRow(tx, current.userId, current.familyId, userAgent);
      await tx.refreshToken.update({ where: { id: current.id }, data: { replacedById: next.id } });
      return { kind: 'ok' as const, userId: current.userId, tokenVersion, refreshToken: next.token };
    });

    switch (result.kind) {
      case 'invalid':
        throw unauthorized('invalid_refresh_token', 'Refresh token is invalid or expired');
      case 'race':
        throw unauthorized('refresh_race', 'Refresh token was just rotated by another request');
      case 'reuse':
        this.logger.warn('Refresh token reuse detected; family revoked');
        throw unauthorized('refresh_token_reused', 'Session revoked, please sign in again');
      case 'ok':
        return {
          userId: result.userId,
          tokens: {
            accessToken: await this.signAccess(result.userId, result.tokenVersion),
            refreshToken: result.refreshToken,
            expiresIn: this.env.ACCESS_TOKEN_TTL_SECONDS,
          },
        };
    }
  }

  /** Revokes the family of the given refresh token (logout on this device). */
  async revokeFamily(refreshToken: string): Promise<void> {
    const row = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.hashOpaqueToken(refreshToken) },
      select: { familyId: true },
    });
    if (!row) return;
    await this.prisma.refreshToken.updateMany({
      where: { familyId: row.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  private async mint(userId: string, tokenVersion: number, familyId: string, userAgent?: string): Promise<TokenPair> {
    const row = await this.createRefreshRow(this.prisma, userId, familyId, userAgent);
    return {
      accessToken: await this.signAccess(userId, tokenVersion),
      refreshToken: row.token,
      expiresIn: this.env.ACCESS_TOKEN_TTL_SECONDS,
    };
  }

  private signAccess(userId: string, tokenVersion: number): Promise<string> {
    const claims: AccessClaims = { sub: userId, ver: tokenVersion };
    return this.jwt.signAsync(claims, {
      secret: this.env.JWT_ACCESS_SECRET,
      algorithm: 'HS256',
      expiresIn: this.env.ACCESS_TOKEN_TTL_SECONDS,
    });
  }

  private async createRefreshRow(
    db: Pick<PrismaService, 'refreshToken'>,
    userId: string,
    familyId: string,
    userAgent?: string,
  ): Promise<{ id: string; token: string }> {
    const token = randomBytes(32).toString('base64url');
    const row = await db.refreshToken.create({
      data: {
        userId,
        familyId,
        tokenHash: this.hashOpaqueToken(token),
        expiresAt: new Date(Date.now() + this.env.REFRESH_TOKEN_TTL_DAYS * 86_400_000),
        userAgent: userAgent?.slice(0, 200) ?? null,
      },
      select: { id: true },
    });
    return { id: row.id, token };
  }
}
