import { Controller, Headers, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  type AuthResponseDto,
  type AuthTokensDto,
  changePasswordSchema,
  type ChangePasswordInput,
  type LoginInput,
  loginSchema,
  type RegisterData,
  registerSchema,
  refreshSchema,
} from '@hamyon/shared';
import { type AuthUser, CurrentUser, Public } from '../../common/auth.decorators.js';
import { AuthThrottle } from '../../common/throttle.js';
import { ZodBody } from '../../common/zod-validation.pipe.js';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @AuthThrottle()
  @Post('register')
  register(
    @ZodBody(registerSchema) body: RegisterData,
    @Headers('user-agent') ua?: string,
  ): Promise<AuthResponseDto> {
    return this.auth.register(body, ua);
  }

  @Public()
  @AuthThrottle()
  @HttpCode(HttpStatus.OK)
  @Post('login')
  login(@ZodBody(loginSchema) body: LoginInput, @Headers('user-agent') ua?: string): Promise<AuthResponseDto> {
    return this.auth.login(body, ua);
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  async refresh(
    @ZodBody(refreshSchema) body: { refreshToken: string },
    @Headers('user-agent') ua?: string,
  ): Promise<AuthTokensDto> {
    return (await this.auth.refresh(body.refreshToken, ua)).tokens;
  }

  @Public()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('logout')
  logout(@ZodBody(refreshSchema) body: { refreshToken: string }): Promise<void> {
    return this.auth.logout(body.refreshToken);
  }

  @HttpCode(HttpStatus.OK)
  @Post('change-password')
  changePassword(
    @CurrentUser() user: AuthUser,
    @ZodBody(changePasswordSchema) body: ChangePasswordInput,
    @Headers('user-agent') ua?: string,
  ): Promise<AuthTokensDto> {
    return this.auth.changePassword(user.id, body, ua);
  }
}
