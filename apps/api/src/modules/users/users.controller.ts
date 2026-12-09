import { Controller, Delete, Get, HttpCode, HttpStatus, Patch } from '@nestjs/common';
import { type UpdateProfileInput, updateProfileSchema, type UserDto } from '@hamyon/shared';
import { type AuthUser, CurrentUser } from '../../common/auth.decorators.js';
import { ZodBody } from '../../common/zod-validation.pipe.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { toUserDto } from '../auth/user.mapper.js';

@Controller('me')
export class UsersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async me(@CurrentUser() user: AuthUser): Promise<UserDto> {
    return toUserDto(await this.prisma.user.findUniqueOrThrow({ where: { id: user.id } }));
  }

  @Patch()
  async update(
    @CurrentUser() user: AuthUser,
    @ZodBody(updateProfileSchema) body: UpdateProfileInput,
  ): Promise<UserDto> {
    return toUserDto(await this.prisma.user.update({ where: { id: user.id }, data: body }));
  }

  /** Akkaunt va barcha ma'lumot (cascade) o'chiriladi. */
  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@CurrentUser() user: AuthUser): Promise<void> {
    await this.prisma.user.delete({ where: { id: user.id } });
  }
}
