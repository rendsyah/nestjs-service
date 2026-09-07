import { ApiProperty } from '@nestjs/swagger';
import dayjs from 'dayjs';

import { transformString } from './string';

/**
 * Pagination query parameters from client
 */
export type PaginationQuery = {
  page: number;
  limit: number;
  cursor?: string;
  orderBy?: string;
  sort?: 'asc' | 'desc';
  search?: string;
  startDate?: string;
  endDate?: string;
};

/**
 * Parsed pagination parameters for internal use
 */
export type ParsedPagination = {
  page: number;
  limit: number;
  skip: number;
  cursor?: string; // already decoded, this is the ID
  orderBy?: string;
  sort?: 'asc' | 'desc';
  search?: string;
  startDate?: string;
  endDate?: string;
};

/**
 * Pagination metadata in response
 */
export class PaginationMeta {
  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 100 })
  total_data: number;

  @ApiProperty({ example: 10 })
  total_pages: number;

  @ApiProperty({ example: 10 })
  total_per_page: number;
}

/**
 * Cursor pagination metadata in response
 */
export class CursorMeta {
  @ApiProperty({ example: 'eyJpZCI6IjEyMyJ9', nullable: true })
  next_cursor: string | null;

  @ApiProperty({ example: true })
  has_more: boolean;

  @ApiProperty({ example: 100 })
  total_data: number;
}

/**
 * Pagination response wrapper
 */
export class PaginationResponse<T> {
  @ApiProperty({ isArray: true })
  items: T[];

  @ApiProperty({ type: PaginationMeta })
  meta: PaginationMeta;
}

/**
 * Cursor pagination response wrapper
 */
export class CursorResponse<T> {
  @ApiProperty({ isArray: true })
  items: T[];

  @ApiProperty({ type: CursorMeta })
  meta: CursorMeta;
}

/**
 * Parse pagination query parameters
 */
export const parsePagination = (query: PaginationQuery): ParsedPagination => {
  const page = query.page ?? 1;
  const limit = query.limit ?? 10;
  const skip = (page - 1) * limit;

  return {
    page,
    limit,
    skip,
    orderBy: query.orderBy,
    sort: query.sort,
    search: query.search,
    startDate: query.startDate ? dayjs(query.startDate).format('YYYY-MM-DD') : undefined,
    endDate: query.endDate ? dayjs(query.endDate).format('YYYY-MM-DD') : undefined,
    cursor: query.cursor ? transformString<{ id: string }>(query.cursor, 'decode').id : undefined,
  };
};

/**
 * Build standard pagination response
 */
export const buildPaginationResponse = <T>(
  items: T[],
  pagination: ParsedPagination,
  total: number,
): PaginationResponse<T> => {
  const totalPages = Math.ceil(total / pagination.limit);

  return {
    items,
    meta: {
      page: pagination.page,
      total_data: total,
      total_pages: totalPages,
      total_per_page: pagination.limit,
    },
  };
};

/**
 * Build standard cursor/infinite scroll response
 */
export const buildCursorResponse = <T extends { id: string }>(
  items: T[],
  pagination: ParsedPagination,
  total: number,
): CursorResponse<T> => {
  const hasMore = items.length === pagination.limit;
  const nextCursor = hasMore
    ? transformString(JSON.stringify({ id: items[items.length - 1].id }), 'encode')
    : null;

  return {
    items,
    meta: {
      next_cursor: nextCursor,
      has_more: hasMore,
      total_data: total,
    },
  };
};
