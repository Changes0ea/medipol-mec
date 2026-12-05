import { Pool, PoolClient, QueryResultRow } from "pg";
import { env } from "./env";

export const pool = new Pool({
  connectionString: env.databaseUrl,
  max: Number(process.env.PG_POOL_MAX ?? 10),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 8_000,
  ssl: process.env.PGSSL === "true" ? { rejectUnauthorized: false } : undefined,
});

pool.on("error", (err) => {
  console.error("[db] beklenmeyen havuz hatası:", err.message);
});

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const res = await pool.query<T>(text, params);
  return res.rows;
}

export async function queryOne<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

/** Birden fazla tabloyu etkileyen işlemler için transaction yardımcısı. */
export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("begin");
    // RLS fonksiyonları ve audit tetikleri için oturum değişkeni
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (err) {
    await client.query("rollback").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

/** İsteğe bağlı: RLS politikaları için aktör kimliğini oturuma yaz. */
export async function setActor(client: PoolClient, actorId: string | null) {
  await client.query("select set_config('app.actor_id', $1, true)", [actorId ?? ""]);
  await client.query("select set_config('app.ticket_secret', $1, true)", [env.ticketSecret]);
}
