import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AccessAuthenticator } from './access-authenticator.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { PasswordService } from './password.service.js';
import { TokenService } from './token.service.js';

@Module({
  // Kalit va muddat TokenService'da har chaqiruvda beriladi.
  imports: [JwtModule.register({})],
  controllers: [AuthController],
  providers: [AuthService, PasswordService, TokenService, AccessAuthenticator],
  exports: [AccessAuthenticator],
})
export class AuthModule {}
