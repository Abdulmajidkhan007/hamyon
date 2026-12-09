import { Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import {
  type CreateTransactionData,
  createTransactionSchema,
  type ListTransactionsQuery,
  listTransactionsQuerySchema,
  type Page,
  type QuickEntryInput,
  quickEntrySchema,
  type TransactionDto,
  type UpdateTransactionInput,
  updateTransactionSchema,
} from '@hamyon/shared';
import { type AuthUser, CurrentUser } from '../../common/auth.decorators.js';
import { ZodBody, ZodQuery } from '../../common/zod-validation.pipe.js';
import { TransactionsService } from './transactions.service.js';

@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactions: TransactionsService) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @ZodQuery(listTransactionsQuerySchema) q: ListTransactionsQuery,
  ): Promise<Page<TransactionDto>> {
    return this.transactions.list(user.id, q);
  }

  @Get('export.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="hamyon.csv"')
  export(@CurrentUser() user: AuthUser, @ZodQuery(listTransactionsQuerySchema) q: ListTransactionsQuery): Promise<string> {
    return this.transactions.exportCsv(user.id, q);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @ZodBody(createTransactionSchema) body: CreateTransactionData,
  ): Promise<TransactionDto> {
    return this.transactions.create(user.id, body);
  }

  @Post('quick')
  quick(@CurrentUser() user: AuthUser, @ZodBody(quickEntrySchema) body: QuickEntryInput): Promise<TransactionDto[]> {
    return this.transactions.quickEntry(user.id, body);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @ZodBody(updateTransactionSchema) body: UpdateTransactionInput,
  ): Promise<TransactionDto> {
    return this.transactions.update(user.id, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.transactions.remove(user.id, id);
  }
}
