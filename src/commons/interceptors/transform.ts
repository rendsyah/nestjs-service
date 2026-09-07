import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { SKIP_TRANSFORM_KEY } from '../decorators/skip';

interface TransformResponse<T> {
  success: boolean;
  message: string;
  data: T | null;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, TransformResponse<T>> {
  constructor(private readonly reflector: Reflector) {}

  private isEmptyObject(value: unknown): boolean {
    return (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value) &&
      Object.keys(value).length === 0
    );
  }

  private transformResponse(res: T): TransformResponse<T> {
    const data = !res || this.isEmptyObject(res) ? null : res;
    return {
      success: true,
      message: 'Success',
      data,
    };
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<TransformResponse<T>> {
    const skipTransform = this.reflector.getAllAndOverride<boolean>(SKIP_TRANSFORM_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (skipTransform) {
      return next.handle() as Observable<TransformResponse<T>>;
    }

    return next.handle().pipe(map((res) => this.transformResponse(res)));
  }
}
