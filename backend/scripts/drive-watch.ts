/**
 * Drive izleme kanalını yeniler (kanal ömrü ~6 gün).
 * Cron: her 3 günde bir çalıştır → kanal süresi dolmadan yenilenir.
 *
 *   npm run drive:watch
 */
import { pool, query } from "../src/db";
import { env } from "../src/env";
import { startWatchChannel, stopWatchChannel } from "../src/services/drive";

async function main() {
  if (!env.drive.webhookUrl) {
    console.log("[drive] DRIVE_WEBHOOK_URL tanımlı değil; yalnızca polling kullanılacak.");
    await pool.end();
    return;
  }

  const folders = await query<{
    folder_id: string;
    channel_id: string | null;
    resource_id: string | null;
  }>(`select folder_id, channel_id, resource_id from drive_watch where is_active = true`);

  for (const f of folders) {
    if (f.channel_id && f.resource_id) {
      await stopWatchChannel(f.channel_id, f.resource_id).catch(() => undefined);
    }
    const channel = await startWatchChannel(f.folder_id);
    await query(
      `update drive_watch
          set channel_id = $2, resource_id = $3, channel_expiry = $4, last_error = null
        where folder_id = $1`,
      [f.folder_id, channel.id, channel.resourceId, channel.expiry]
    );
    console.log(`[drive] kanal yenilendi: ${f.folder_id} → ${channel.expiry}`);
  }

  await pool.end();
}

void main().catch(async (err) => {
  console.error("[drive] hata:", err);
  await pool.end().catch(() => undefined);
  process.exit(1);
});
