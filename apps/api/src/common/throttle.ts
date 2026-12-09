import { type ExecutionContext, SetMetadata } from '@nestjs/common';
import { type ThrottlerModuleOptions } from '@nestjs/throttler';
import { type Env } from '../config/env.js';

const THROTTLE_GROUP = 'throttleGroup';

/** Kirish/ro'yxatdan o'tish uchun qattiqroq chegara: daqiqasiga THROTTLE_AUTH_LIMIT ta (IP bo'yicha). */
export const AuthThrottle = (): MethodDecorator => SetMetadata(THROTTLE_GROUP, 'auth');

const notAuth = (ctx: ExecutionContext): boolean => Reflect.getMetadata(THROTTLE_GROUP, ctx.getHandler()) !== 'auth';

export function throttlerOptions(env: Env): ThrottlerModuleOptions {
  return {
    throttlers: [
      { name: 'default', ttl: 60_000, limit: env.THROTTLE_DEFAULT_LIMIT },
      { name: 'auth', ttl: 60_000, limit: env.THROTTLE_AUTH_LIMIT, skipIf: notAuth },
    ],
  };
}
