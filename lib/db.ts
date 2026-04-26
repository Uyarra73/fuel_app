import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from "pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("Missing DATABASE_URL environment variable");
}

const globalForDb = globalThis as typeof globalThis & {
  fuelPool?: Pool;
};

export const pool =
  globalForDb.fuelPool ??
  new Pool({
    connectionString
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.fuelPool = pool;
}

export function query<Row extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<QueryResult<Row>> {
  return pool.query<Row>(text, params);
}

export async function withTransaction<T>(callback: (client: PoolClient) => Promise<T>) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
