import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  HttpStatus,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';

import { SKIP_LOGGING_KEY } from '../decorators';
import { UserClaims } from '../decorators/user';
import { AppLoggerService } from '../logger';
import { getOtelTraceId } from '../otel';
import { ErrorData, mapExceptionToResponse, serializeError } from '../utils';

type RequestHeaders = {
  host: string;
  referer: string;
  accept: string;
  'user-agent': string;
  'content-type': string;
  'x-forwarded-for': string | string[];
};

type RequestData = {
  method: string;
  protocol: string;
  httpVersion: string;
  url: string;
  remoteAddress: string;
  headers: RequestHeaders;
  body: Record<string, unknown>;
  query: Record<string, unknown>;
  params: Record<string, unknown>;
};

type InterceptData = {
  req: RequestData;
  res: Record<string, unknown> | null;
  error?: ErrorData | string | null;
  responseTime: number;
  user: UserClaims | null;
};

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly loggerService: AppLoggerService,
  ) {
    this.loggerService.setContext('HTTP');
  }

  private extractHeaders(headers: Request['headers']): RequestHeaders {
    return {
      host: headers?.['host'] ?? '',
      referer: headers?.['referer'] ?? '',
      accept: headers?.['accept'] ?? '',
      'user-agent': headers?.['user-agent'] ?? '',
      'content-type': headers?.['content-type'] ?? '',
      'x-forwarded-for': headers?.['x-forwarded-for'] ?? '',
    };
  }

  private buildRequestData(request: Request): RequestData {
    return {
      method: request.method,
      protocol: request.protocol,
      httpVersion: request.httpVersion,
      url: request.url,
      remoteAddress: request.ip ?? '',
      headers: this.extractHeaders(request.headers),
      body: request.body ?? {},
      query: request.query ?? {},
      params: request.params ?? {},
    };
  }

  private logSuccess(logMessage: string, interceptData: InterceptData, startTime: number): void {
    delete interceptData.error;
    interceptData.responseTime = +(performance.now() - startTime).toFixed(2);
    this.loggerService.log('info', logMessage, interceptData);
  }

  private logError(
    logMessage: string,
    interceptData: InterceptData,
    startTime: number,
    error: Error,
  ): void {
    const { response, status } = mapExceptionToResponse(error, getOtelTraceId());

    interceptData.res = response;
    interceptData.error = serializeError(error);
    interceptData.responseTime = +(performance.now() - startTime).toFixed(2);

    const logLevel = status >= HttpStatus.INTERNAL_SERVER_ERROR ? 'error' : 'warn';
    this.loggerService.log(logLevel, logMessage, interceptData);
  }

  intercept(context: ExecutionContext, next: CallHandler) {
    const skipLogging = this.reflector.getAllAndOverride<boolean>(SKIP_LOGGING_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (skipLogging) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<Request>();
    const logMessage = `${request.method} ${request.path}`;
    const startTime = performance.now();

    const user: UserClaims | null = (request.user ?? null) as UserClaims | null;

    const interceptData: InterceptData = {
      req: this.buildRequestData(request),
      res: null,
      error: null,
      responseTime: 0,
      user,
    };

    return next.handle().pipe(
      tap(() => {
        this.logSuccess(logMessage, interceptData, startTime);
      }),
      catchError((error: Error) => {
        this.logError(logMessage, interceptData, startTime, error);
        return throwError(() => error);
      }),
    );
  }
}
