import util from 'util';
import winston from 'winston';

const { APP_ENV, APP_NAME, LOG_LEVEL } = process.env;

/**
 * Production format for structured logging
 */
const productionFormat = winston.format.combine(
  winston.format((info) => {
    info.service = APP_NAME;
    info.environment = APP_ENV;
    return info;
  })(),
  winston.format.timestamp(),
  winston.format.json(),
);

/**
 * Development format for human-readable logs
 */
const developmentFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf((info) => {
    const { level, message, timestamp, ...rest } = info as {
      level: string;
      message: string;
      timestamp: string;
      [key: string]: unknown;
    };

    const cleanMeta = Object.fromEntries(
      Object.entries(rest).filter(([key]) => !['service', 'environment'].includes(key)),
    );

    const metaStr =
      Object.keys(cleanMeta).length > 0
        ? '\n' + util.inspect(cleanMeta, { colors: true, depth: null, showHidden: false })
        : '';

    return `${timestamp} ${level}: ${message}${metaStr}`;
  }),
);

const getTransports = (env: string) => {
  const transports: Record<string, () => winston.transport[]> = {
    test: () => [],
    development: () => [
      new winston.transports.Console({
        format: developmentFormat,
      }),
    ],
    staging: () => [
      new winston.transports.Console({
        format: productionFormat,
      }),
    ],
    production: () => [
      new winston.transports.Console({
        format: productionFormat,
      }),
    ],
  };

  return transports[env]() || transports.development();
};

export const logger = winston.createLogger({
  level: LOG_LEVEL || 'info',
  transports: getTransports(APP_ENV!),
  exitOnError: false,
});
