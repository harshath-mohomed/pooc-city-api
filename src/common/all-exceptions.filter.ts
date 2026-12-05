import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import type { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    let message = 'Something went wrong.';
    let details: unknown;

    if (exception instanceof HttpException) {
      const body = exception.getResponse() as any;
      if (typeof body === 'string') {
        message = body;
      } else if (Array.isArray(body.message)) {
        message = 'Validation failed.';
        details = body.message;
      } else {
        message = body.message ?? message;
      }
    }

    res.status(status).json({
      status_code: status,
      code: HttpStatus[status] ?? 'ERROR',
      message,
      details,
      request_id: (req as any).id,
    });
  }
}