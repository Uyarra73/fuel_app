declare module "*.css";

declare module "pg" {
  export interface QueryResultRow {
    [column: string]: unknown;
  }

  export interface QueryResult<Row extends QueryResultRow = QueryResultRow> {
    rows: Row[];
    rowCount: number | null;
  }

  export interface PoolClient {
    query<Row extends QueryResultRow = QueryResultRow>(
      text: string,
      params?: unknown[]
    ): Promise<QueryResult<Row>>;
    release(): void;
  }

  export class Pool {
    constructor(config?: { connectionString?: string });
    query<Row extends QueryResultRow = QueryResultRow>(
      text: string,
      params?: unknown[]
    ): Promise<QueryResult<Row>>;
    connect(): Promise<PoolClient>;
  }
}
