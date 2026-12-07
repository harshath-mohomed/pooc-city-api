import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

type ErrorBody = {
  code?: string;
  message?: string | string[];
  details?: unknown;
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request & { id?: unknown }>();
    const res = ctx.getResponse<Response>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    let code: string = HttpStatus[status] ?? 'ERROR';
    let message = 'Something went wrong.';
    let details: unknown;

    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else {
        const parsed = body as ErrorBody;
        if (Array.isArray(parsed.message)) {
          code = 'VALIDATION_FAILED';
          message = 'Validation failed.';
          details = parsed.message;
        } else {
          message = parsed.message ?? message;
          details = parsed.details;
        }
        if (parsed.code) {
          code = parsed.code;
        }
      }
    } else {
      this.logger.error(
        exception instanceof Error
          ? (exception.stack ?? exception.message)
          : String(exception),
      );
    }

    res.status(status).json({
      status_code: status,
      code,
      message,
      details,
      request_id: req.id,
    });
  }
}
