import { HttpException, HttpStatus } from '@nestjs/common';

/** Stable machine-readable error codes; the web app maps them to EN/AR messages. */
export class AppError extends HttpException {
  constructor(public code: string, status: HttpStatus = HttpStatus.BAD_REQUEST, extra: Record<string, unknown> = {}) {
    super({ error: code, ...extra }, status);
    this.message = code;
  }
}
export const notFound = (what = 'not_found') => new AppError(what, HttpStatus.NOT_FOUND);
export const forbidden = (why = 'forbidden') => new AppError(why, HttpStatus.FORBIDDEN);
export const conflict = (why: string) => new AppError(why, HttpStatus.CONFLICT);
export const tooMany = (why: string, retryAfterSec?: number) => new AppError(why, HttpStatus.TOO_MANY_REQUESTS, retryAfterSec ? { retryAfterSec } : {});
