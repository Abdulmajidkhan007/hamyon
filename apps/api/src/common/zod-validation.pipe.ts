import { Body, HttpStatus, type PipeTransform, Query } from '@nestjs/common';
import { type z } from 'zod';
import { AppError } from './app-error.js';

/** So'rov tanasi/query'ni Zod sxemasi bilan tekshiradi (sxemalar @hamyon/shared da — veb bilan umumiy). */
export class ZodValidationPipe<S extends z.ZodType> implements PipeTransform<unknown, z.output<S>> {
  constructor(private readonly schema: S) {}

  transform(value: unknown): z.output<S> {
    const result = this.schema.safeParse(value);
    if (result.success) return result.data;

    const fieldErrors: Record<string, string[]> = {};
    for (const issue of result.error.issues) {
      const key = issue.path.length > 0 ? issue.path.join('.') : '_';
      (fieldErrors[key] ??= []).push(issue.message);
    }
    throw new AppError(HttpStatus.BAD_REQUEST, 'validation_failed', 'Request validation failed', fieldErrors);
  }
}

/** `@ZodBody(schema) body: z.output<typeof schema>` */
export const ZodBody = (schema: z.ZodType): ParameterDecorator => Body(new ZodValidationPipe(schema));

/** `@ZodQuery(schema) query: z.output<typeof schema>` */
export const ZodQuery = (schema: z.ZodType): ParameterDecorator => Query(new ZodValidationPipe(schema));
