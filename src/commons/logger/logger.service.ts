import { Injectable, Scope } from '@nestjs/common';

import { logger } from './logger.instance';

@Injectable({ scope: Scope.TRANSIENT })
export class AppLoggerService {
  private context: string = 'App';
  private readonly sensitiveFields = new Set([
    'token',
    'access_token',
    'password',
    'old_password',
    'new_password',
    'otp',
  ]);

  /**
   * Set context for the logger instance
   * @param context
   */
  setContext(context: string) {
    this.context = context;
  }

  /**
   * Recursive scrub sensitive data
   * @param data
   * @returns
   */
  private scrub(data: unknown): unknown {
    if (typeof data !== 'object' || data === null) {
      return data;
    }

    if (Array.isArray(data)) {
      return data.map((item) => this.scrub(item));
    }

    return Object.fromEntries(
      Object.entries(data as Record<string, unknown>).map(([key, value]) => [
        key,
        this.sensitiveFields.has(key.toLowerCase()) ? '[REDACTED]' : this.scrub(value),
      ]),
    );
  }

  info<T extends object>(message: string, meta?: T) {
    this.log('info', message, meta ?? {});
  }

  warn<T extends object>(message: string, meta?: T) {
    this.log('warn', message, meta ?? {});
  }

  error<T extends object>(message: string, meta?: T) {
    this.log('error', message, meta ?? {});
  }

  debug<T extends object>(message: string, meta?: T) {
    this.log('debug', message, meta ?? {});
  }

  /**
   * Main log method
   * @param level
   * @param message
   * @param meta
   */
  log(
    level: 'info' | 'warn' | 'error' | 'debug',
    message: string,
    meta: Record<string, unknown> = {},
  ) {
    const cleanMeta = this.scrub(meta) as Record<string, unknown>;
    logger[level](message, {
      context: this.context,
      ...cleanMeta,
    });
  }
}
