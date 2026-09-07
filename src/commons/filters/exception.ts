import { ExceptionFilter, Catch, ArgumentsHost, Injectable } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { Response } from 'express';

import { getOtelTraceId } from '../otel';
import { mapExceptionToResponse } from '../utils';

@Catch()
@Injectable()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;

    const ctx = host.switchToHttp();
    const responseCtx = ctx.getResponse<Response>();

    const { response, status } = mapExceptionToResponse(exception, getOtelTraceId());

    httpAdapter.reply(responseCtx, response, status);
  }
}
