import { Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import {
  type AccountDto,
  type CreateAccountData,
  createAccountSchema,
  type UpdateAccountInput,
  updateAccountSchema,
} from '@hamyon/shared';
import { type AuthUser, CurrentUser } from '../../common/auth.decorators.js';
import { ZodBody } from '../../common/zod-validation.pipe.js';
import { AccountsService } from './accounts.service.js';

@Controller('accounts')
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser): Promise<AccountDto[]> {
    return this.accounts.list(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @ZodBody(createAccountSchema) body: CreateAccountData,
  ): Promise<AccountDto> {
    return this.accounts.create(user.id, body);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @ZodBody(updateAccountSchema) body: UpdateAccountInput,
  ): Promise<AccountDto> {
    return this.accounts.update(user.id, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.accounts.remove(user.id, id);
  }
}
