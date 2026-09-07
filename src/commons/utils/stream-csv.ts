import { Response } from 'express';
import { format } from 'fast-csv';
import { CompiledQuery } from 'kysely';
import { PoolClient } from 'pg';
import QueryStream from 'pg-query-stream';

type CsvRow = Record<string, unknown>;

type StreamCsvOptions<T> = {
  res: Response;
  client: PoolClient;
  query: CompiledQuery;
  transform: (row: T) => CsvRow;
  batchSize?: number;
  filename?: string;
};

export const streamCsv = async <T>({
  res,
  client,
  query,
  transform,
  batchSize = 500,
  filename = 'export.csv',
}: StreamCsvOptions<T>): Promise<void> => {
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  const csvStream = format({ headers: true, transform: transform as (row: unknown) => CsvRow });
  csvStream.pipe(res);

  const queryStream = new QueryStream(query.sql, query.parameters as unknown[], { batchSize });
  const dbStream = client.query(queryStream);

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    dbStream.on('data', (row) => csvStream.write(row));
    dbStream.on('end', () => {
      csvStream.end();
      done();
    });
    dbStream.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
    csvStream.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
    res.on('close', () => {
      dbStream.destroy();
      csvStream.end();
      done();
    });
  });
};
