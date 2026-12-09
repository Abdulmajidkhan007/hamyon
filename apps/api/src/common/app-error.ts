import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Xato javobi (`ApiErrorDto`, @hamyon/shared):
 * `{ code, message, fieldErrors? }`.
 */
export type ApiErrorBody = {
  code: string;
  message: string;
  fieldErrors?: Record<string, string[]>;
};

export class AppError extends HttpException {
  constructor(status: HttpStatus, code: string, message: string, fieldErrors?: Record<string, string[]>) {
    const body: ApiErrorBody = fieldErrors ? { code, message, fieldErrors } : { code, message };
    super(body, status);
  }
}

export const unauthorized = (code = 'unauthorized', message = 'Authentication required'): AppError =>
  new AppError(HttpStatus.UNAUTHORIZED, code, message);

export const conflict = (code: string, message: string): AppError => new AppError(HttpStatus.CONFLICT, code, message);

export const badRequest = (code: string, message: string): AppError =>
  new AppError(HttpStatus.BAD_REQUEST, code, message);

export const forbidden = (code = 'forbidden', message = 'Not allowed'): AppError =>
  new AppError(HttpStatus.FORBIDDEN, code, message);

export const notFound = (code = 'not_found', message = 'Not found'): AppError =>
  new AppError(HttpStatus.NOT_FOUND, code, message);

