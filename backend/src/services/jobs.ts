/**
 * Kalıcı iş kuyruğu (PostgreSQL tabanlı).
 * Redis gerekmez; tek instance veya birkaç worker ile güvenle çalışır
 * (FOR UPDATE SKIP LOCKED).
 *
 * İş tipleri:
 *   drive.sync    → izlenen klasörleri tara, yeni videoları kuyruğa at
 *   drive.process → tek dosyayı indir + transcode + reels kaydı
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { pool, query, queryOne, withTransaction } from "../db";
import { env } from "../env";
import { downloadDriveFile, listFolderVideos, enqueueDriveFile } from "./drive";
import { extractPoster, localPaths, probe, transcodeForReels, publicUrl } from "./media";
import { titleFromFileName } from "./drive";

const WORKER_ID = `${os.hostname()}-${process.pid}`;

type Job = {
  id: number;
  job_type: string;
  payload: Record<string, unknown>;
  attempts: number;
  max_attempts: number;
};

/** Kuyruktan bir iş alır (atomik). */
export async function claimJob(): Promise<Job | null> {
  const rows = await query<Job>(
    `update media_jobs
        set status = 'running', attempts = attempts + 1,
            locked_by = $1, locked_at = now(), updated_at = now()
      where id = (
        select id from media_jobs
         where status = 'queued' and run_after <= now()
         order by id asc
         for update skip locked
         limit 1
      )
      returning id, job_type, payload, attempts, max_attempts`,
    [WORKER_ID]
  );
  return rows[0] ?? null;
}

async function finish(job: Job, error?: string) {
  if (!error) {
    await query(
      `update media_jobs set status = 'done', last_error = null, updated_at = now() where id = $1`,
      [job.id]
    );
    return;
  }

  const dead = job.attempts >= job.max_attempts;
  const backoffSec = Math.min(60 * Math.pow(2, job.attempts), 3600);

  await query(
    `update media_jobs
        set status = $2,
            last_error = $3,
            run_after = now() + ($4 || ' seconds')::interval,
            updated_at = now()
      where id = $1`,
    [job.id, dead ? "dead" : "queued", error.slice(0, 900), String(backoffSec)]
  );
}

/* --------------------------------------------------------------- handlers */

async function handleDriveSync(payload: Record<string, unknown>) {
  const folderId = typeof payload.folderId === "string" ? payload.folderId : null;
  const folders = folderId
    ? await query<{ folder_id: string }>(`select folder_id from drive_watch where folder_id = $1`, [folderId])
    : await query<{ folder_id: string }>(`select folder_id from drive_watch where is_active = true`);

  for (const f of folders) {
    const videos = await listFolderVideos(f.folder_id);
    for (const v of videos) {
      const known = await queryOne<{ status: string }>(
        `select status from drive_files where drive_file_id = $1`,
        [v.id]
      );
      if (known && known.status !== "failed") continue;
      await enqueueDriveFile(v, f.folder_id);
    }
    await query(`update drive_watch set last_sync_at = now(), last_error = null where folder_id = $1`, [
      f.folder_id,
    ]);
  }
}

async function handleDriveProcess(payload: Record<string, unknown>) {
  const driveFileId = typeof payload.driveFileId === "string" ? payload.driveFileId : null;
  if (!driveFileId) throw new Error("drive.process: driveFileId eksik");

  const file = await queryOne<{
    drive_file_id: string;
    folder_id: string;
    name: string;
    duration_ms: number | null;
    width: number | null;
    height: number | null;
  }>(`select * from drive_files where drive_file_id = $1`, [driveFileId]);

  if (!file) throw new Error(`drive_files kaydı yok: ${driveFileId}`);

  await query(`update drive_files set status = 'downloading' where drive_file_id = $1`, [driveFileId]);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "mec-drive-"));
  const rawPath = path.join(tmpDir, "raw.bin");

  try {
    await downloadDriveFile(driveFileId, rawPath);
    const meta = await probe(rawPath);

    if (!meta.width || !meta.height) throw new Error("Video akışı okunamadı (ffprobe).");
    if (meta.durationMs < 1500) throw new Error("Video çok kısa (<1.5 sn).");

    const reelKey = `reels/${driveFileId}.mp4`;
    const posterKey = `reels/${driveFileId}.jpg`;
    const out = localPaths(reelKey);
    const poster = localPaths(posterKey);

    const encoded = await transcodeForReels(rawPath, out.abs, meta);
    await extractPoster(rawPath, poster.abs, Math.min(3, Math.max(1, meta.durationMs / 1000 / 3)));

    const title = titleFromFileName(file.name);
    const status = env.media.autoPublish ? "published" : "ready";

    const reel = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `insert into reels
           (title, caption, drive_file_id, drive_folder_id, source, video_url, poster_url,
            duration_ms, width, height, file_size, aspect, status, published_at)
         values ($1,$2,$3,$4,'drive',$5,$6,$7,$8,$9,$10,'9:16',$11,$12)
         on conflict (drive_file_id) do update
           set video_url = excluded.video_url,
               poster_url = excluded.poster_url,
               duration_ms = excluded.duration_ms,
               width = excluded.width,
               height = excluded.height,
               file_size = excluded.file_size,
               status = case when reels.status = 'published' then 'published' else excluded.status end
         returning *`,
        [
          title,
          null,
          driveFileId,
          file.folder_id,
          out.url,
          poster.url,
          meta.durationMs,
          encoded.width,
          encoded.height,
          fs.statSync(out.abs).size,
          status,
          status === "published" ? new Date().toISOString() : null,
        ]
      );
      return rows[0];
    });

    await query(
      `update drive_files
          set status = 'published', reel_id = $2, processed_at = now(),
              duration_ms = $3, width = $4, height = $5, last_error = null
        where drive_file_id = $1`,
      [driveFileId, reel.id, meta.durationMs, encoded.width, encoded.height]
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await query(
      `update drive_files set status = 'failed', last_error = $2 where drive_file_id = $1`,
      [driveFileId, message.slice(0, 900)]
    );
    throw err;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

const HANDLERS: Record<string, (p: Record<string, unknown>) => Promise<void>> = {
  "drive.sync": handleDriveSync,
  "drive.process": handleDriveProcess,
};

/** Tek iş çalıştırır; iş yoksa false döner. */
export async function runOneJob(): Promise<boolean> {
  const job = await claimJob();
  if (!job) return false;

  const handler = HANDLERS[job.job_type];
  if (!handler) {
    await finish(job, `Bilinmeyen iş tipi: ${job.job_type}`);
    return true;
  }

  try {
    await handler(job.payload);
    await finish(job);
    console.log(`[jobs] #${job.id} ${job.job_type} tamam`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[jobs] #${job.id} ${job.job_type} hata: ${message}`);
    await finish(job, message);
  }
  return true;
}

let timer: NodeJS.Timeout | null = null;

/** Worker döngüsü: boşta 2 sn bekler, iş varsa hemen devam eder. */
export function startWorker(intervalMs = 2000) {
  if (timer) return;
  const tick = async () => {
    try {
      let busy = true;
      while (busy) busy = await runOneJob();
    } catch (err) {
      console.error("[jobs] döngü hatası:", err);
    } finally {
      timer = setTimeout(tick, intervalMs);
    }
  };
  timer = setTimeout(tick, 500);
  console.log("[jobs] worker başladı:", WORKER_ID);
}

export function stopWorker() {
  if (timer) clearTimeout(timer);
  timer = null;
}

/** Zamanlanmış tam senkron (webhook yoksa yedek). */
export async function schedulePeriodicSync() {
  const existing = await queryOne<{ id: number }>(
    `select id from media_jobs where job_type = 'drive.sync' and status = 'queued' limit 1`
  );
  if (existing) return;
  await query(`insert into media_jobs (job_type, payload) values ('drive.sync','{}'::jsonb)`);
  console.log("[drive] periyodik senkron kuyruğa alındı");
}

export { pool };
