import fs from "node:fs";
import path from "node:path";
import { pool } from "../src/db";
import { env } from "../src/env";

/**
 * Şemayı uygular: supabase/schema.sql
 * Şema idempotent yazıldı (create if not exists / on conflict), tekrar çalışabilir.
 */
async function main() {
  const candidates = [
    path.resolve(__dirname, "../../supabase/schema.sql"),
    path.resolve(process.cwd(), "../supabase/schema.sql"),
    path.resolve(process.cwd(), "supabase/schema.sql"),
  ];
  const file = candidates.find((p) => fs.existsSync(p));
  if (!file) throw new Error("schema.sql bulunamadı: " + candidates.join(", "));

  const sql = fs.readFileSync(file, "utf8");
  console.log(`[db] şema uygulanıyor: ${file} (${Math.round(sql.length / 1024)} KB)`);

  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query("select set_config('app.ticket_secret', $1, true)", [env.ticketSecret]);
    await client.query(sql);
    await client.query("commit");
    console.log("[db] şema uygulandı.");
  } catch (err) {
    await client.query("rollback").catch(() => undefined);
    console.error("[db] şema hatası:", err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

void main();
