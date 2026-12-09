import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';

/** OWASP minimal tavsiyasi argon2id uchun: m = 19 MiB, t = 2, p = 1. */
const ARGON2_OPTIONS = { type: argon2.argon2id, memoryCost: 19 * 1024, timeCost: 2, parallelism: 1 } as const;

// Foydalanuvchi topilmaganda ham javob vaqti bir xil bo'lsin (email borligini vaqtdan bilib bo'lmasin).
const DUMMY_HASH_PROMISE = argon2.hash('hamyon-timing-equaliser', ARGON2_OPTIONS);

@Injectable()
export class PasswordService {
  hash(password: string): Promise<string> {
    return argon2.hash(password, ARGON2_OPTIONS);
  }

  async verify(password: string, hash: string | null): Promise<boolean> {
    if (!hash) {
      await argon2.verify(await DUMMY_HASH_PROMISE, password);
      return false;
    }
    return argon2.verify(hash, password);
  }
}
