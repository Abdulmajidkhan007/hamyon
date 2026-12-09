import { Controller, Get } from '@nestjs/common';
import { type SummaryDto, summaryQuerySchema } from '@hamyon/shared';
import { type AuthUser, CurrentUser } from '../../common/auth.decorators.js';
import { ZodQuery } from '../../common/zod-validation.pipe.js';
import { AnalyticsService } from './analytics.service.js';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('summary')
  summary(@CurrentUser() user: AuthUser, @ZodQuery(summaryQuerySchema) q: { from: string; to: string }): Promise<SummaryDto> {
    return this.analytics.summary(user.id, q.from, q.to);
  }
}
