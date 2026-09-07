import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

import { getOtelTraceparent } from '../otel';

@Injectable()
export class TraceMiddleware implements NestMiddleware {
  use(_req: Request, res: Response, next: NextFunction) {
    const traceparent = getOtelTraceparent();

    if (traceparent) {
      res.setHeader('traceparent', traceparent);
    }

    next();
  }
}
