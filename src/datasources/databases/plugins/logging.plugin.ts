import type {
  KyselyPlugin,
  PluginTransformQueryArgs,
  PluginTransformResultArgs,
  QueryResult,
  RootOperationNode,
  UnknownRow,
} from 'kysely';

import { AppLoggerService } from 'src/commons/logger';

type QueryData = {
  sql: string;
  parameters: readonly unknown[];
  startTime: number;
};

type QueryCompilerLike = {
  compileQuery: (
    node: RootOperationNode,
    queryId: unknown,
  ) => { sql: string; parameters: readonly unknown[] };
};

export class LoggingPlugin implements KyselyPlugin {
  private readonly query: QueryData[] = [];

  constructor(
    private readonly logger: AppLoggerService,
    private readonly compiler: QueryCompilerLike,
  ) {
    this.logger.setContext('Database');
  }

  transformQuery(args: PluginTransformQueryArgs): RootOperationNode {
    const compiled = this.compiler.compileQuery(args.node, args.queryId);

    this.query.push({
      sql: compiled.sql,
      parameters: compiled.parameters,
      startTime: performance.now(),
    });

    return args.node;
  }

  transformResult(args: PluginTransformResultArgs): Promise<QueryResult<UnknownRow>> {
    const data = this.query.pop();

    if (!data) {
      return Promise.resolve(args.result);
    }

    const duration = +(performance.now() - data.startTime).toFixed(2);

    this.logger.debug('Query executed', {
      query: data.sql,
      params: data.parameters,
      duration,
    });

    return Promise.resolve(args.result);
  }
}
