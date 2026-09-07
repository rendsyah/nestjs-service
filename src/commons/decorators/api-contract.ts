import { applyDecorators, HttpStatus, Type } from '@nestjs/common';
import { ApiExtraModels, ApiProperty, ApiResponse, getSchemaPath } from '@nestjs/swagger';

export class BaseResponse<T> {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'Success' })
  message: string;

  @ApiProperty({ nullable: true })
  data: T | null;

  @ApiProperty({ example: [], isArray: true })
  errors: string[];

  @ApiProperty({
    example: '00-7c3f4d9a2b8e6f1a3d5c7b9a0e2f4c6d-2a1b3c4d5e6f7a8b-01',
    description: 'W3C trace id for request correlation',
  })
  trace_id: string;
}

type ApiContractOptions<T extends Type<unknown>> = {
  response: T | T[] | null;
  status?: HttpStatus;
  description?: string;
  withAuth?: boolean;
  withForbidden?: boolean;
  withNotFound?: boolean;
  isStream?: boolean;
};

const ApiErrorResponse = (status: HttpStatus, description: string, message: string) =>
  ApiResponse({
    status,
    description,
    schema: {
      example: {
        success: false,
        message,
        data: null,
        errors: [],
        trace_id: '00-7c3f4d9a2b8e6f1a3d5c7b9a0e2f4c6d-2a1b3c4d5e6f7a8b-01',
      },
    },
  });

export const ApiContract = <T extends Type<unknown>>({
  response,
  status = HttpStatus.OK,
  description = 'Success',
  withAuth = true,
  withForbidden = true,
  withNotFound = true,
  isStream = false,
}: ApiContractOptions<T>) => {
  const isArray = Array.isArray(response);
  const responseType = isArray ? response[0] : response;

  const successSchema = isStream
    ? undefined
    : responseType
      ? {
          allOf: [
            {
              properties: {
                success: { type: 'boolean', example: true },
                message: { type: 'string', example: 'Success' },
                data: isArray
                  ? { type: 'array', items: { $ref: getSchemaPath(responseType) } }
                  : { $ref: getSchemaPath(responseType) },
              },
            },
          ],
        }
      : {
          example: {
            success: true,
            message: 'Success',
            data: null,
          },
        };

  //prettier-ignore
  const errorResponses = [
    ApiErrorResponse(HttpStatus.BAD_REQUEST, 'Bad Request', 'Validation failed'),
    ...(withAuth ? [ApiErrorResponse(HttpStatus.UNAUTHORIZED, 'Unauthorized', 'Unauthorized')] : []),
    ...(withForbidden ? [ApiErrorResponse(HttpStatus.FORBIDDEN, 'Forbidden', 'Forbidden resource')] : []),
    ...(withNotFound ? [ApiErrorResponse(HttpStatus.NOT_FOUND, 'Not Found', 'Not found')] : []),
    ApiErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, 'Internal Server Error', 'An unexpected error occurred'),
  ];

  return applyDecorators(
    ...(responseType && !isStream ? [ApiExtraModels(BaseResponse, responseType)] : []),
    ApiResponse({
      status,
      description,
      ...(isStream
        ? {
            headers: {
              'Content-Type': { schema: { type: 'string', example: 'text/csv' } },
              'Content-Disposition': {
                schema: { type: 'string', example: 'attachment; filename="export.csv"' },
              },
            },
            content: {
              'text/csv': {
                schema: { type: 'string', format: 'binary' },
              },
            },
          }
        : { schema: successSchema }),
    }),
    ...errorResponses,
  );
};
