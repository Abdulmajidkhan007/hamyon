import { type UserDto } from '@hamyon/shared';
import { type User } from '../../generated/prisma/client.js';

export const toUserDto = (u: User): UserDto => ({
  id: u.id,
  email: u.email,
  name: u.name,
  currency: u.currency,
  createdAt: u.createdAt.toISOString(),
});
