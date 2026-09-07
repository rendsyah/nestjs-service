import { HttpException, HttpStatus } from '@nestjs/common';

export type ValidationError = {
  path: string[];
  message: string;
};

export type PipeError = {
  message: string;
  errors: ValidationError[];
};

export type ErrorResponse = {
  success: boolean;
  message: string;
  data: null;
  errors: { field: string; message: string }[];
  trace_id?: string;
};

export type ErrorData = {
  name: string;
  message: string;
  stack?: string;
};

export type MappedError = {
  response: ErrorResponse;
  status: HttpStatus;
};

/**
 * Serialize error object to a plain object
 * @param error
 * @returns
 */
export const serializeError = (error: unknown): ErrorData | string => {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };
  }
  return String(error);
};

/**
 * Map HttpException or unknown error to standardized ErrorResponse
 */
export const mapExceptionToResponse = (error: unknown, traceId?: string): MappedError => {
  const response: ErrorResponse = {
    success: false,
    message: 'An unexpected error occurred',
    data: null,
    errors: [],
    trace_id: traceId,
  };

  let status = HttpStatus.INTERNAL_SERVER_ERROR;

  if (error instanceof HttpException) {
    status = error.getStatus();
    const exceptionResponse = error.getResponse();

    if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
      const { message, errors } = exceptionResponse as PipeError;
      response.message = message || response.message;
      response.errors =
        errors?.map((error) => ({
          field: error.path.join('.'),
          message: error.message,
        })) ?? [];
    } else {
      response.message = String(exceptionResponse);
    }
  }

  return { response, status };
};
