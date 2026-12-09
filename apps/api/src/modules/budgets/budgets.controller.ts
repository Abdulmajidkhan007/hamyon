import { Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Put } from '@nestjs/common';
import { type BudgetDto, monthQuerySchema, type UpsertBudgetInput, upsertBudgetSchema } from '@hamyon/shared';
import { type AuthUser, CurrentUser } from '../../common/auth.decorators.js';
import { ZodBody, ZodQuery } from '../../common/zod-validation.pipe.js';
import { BudgetsService } from './budgets.service.js';

@Controller('budgets')
export class BudgetsController {
  constructor(private readonly budgets: BudgetsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @ZodQuery(monthQuerySchema) q: { month: string }): Promise<BudgetDto[]> {
    return this.budgets.list(user.id, q.month);
  }

  @Put()
  upsert(@CurrentUser() user: AuthUser, @ZodBody(upsertBudgetSchema) body: UpsertBudgetInput): Promise<BudgetDto> {
    return this.budgets.upsert(user.id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.budgets.remove(user.id, id);
  }
}
