/**
 * Google Drive → Backend → Mobil Reels otomasyonu
 * -----------------------------------------------------------------------------
 * Klasör yapısı (önerilen):
 *
 *   MEC/                              (paylaşılan sürücü)
 *   └── 01-Reels/                     ← izlenen klasör (DRIVE_FOLDER_ID)
 *       ├── 2026-12-Founders-Night/   (opsiyonel alt klasör, alt klasörler de taranır)
 *       │   ├── reel-01.mp4
 *       │   └── reel-02.mp4
 *       ├── 2026-12-C-Level/
 *       │   └── c-level-teaser.mp4
 *       └── _arsiv/                   ← "skipped" durumuna düşen dosyalar buraya taşınabilir
 *
 *   Kabul edilen tipler: video/mp4, video/quicktime, video/x-matroska
 *   Adlandırma kuralı (opsiyonel):  <sira>-<baslik>.mp4  → başlık otomatik türetilir
 *   Örn: "03-pazarlama-zirvesi-teaser.mp4" → "Pazarlama Zirvesi Teaser"
 *
 * Akış:
 *   1. Push (webhook) veya 5 dk'lık polling → "değişiklik var" sinyali
 *   2. listFolderVideos() → yeni dosyalar (drive_files defteriyle karşılaştırılır)
 *   3. enqueueDriveFile() → media_jobs'a 'drive.process' işi
 *   4. Worker: indir → ffprobe → transcode (9:16, H.264, faststart) → poster → storage
 *   5. reels kaydı 'processing' → 'ready' (veya REEL_AUTO_PUBLISH=true ise 'published')
 *   6. Panel: İcra Ekibi başlık/açıklama düzenler, Yönetici yayınlar
 *
 * Klasör bazlı erişim: servis hesabı klasöre "Görüntüleyen" olarak eklenmelidir.
 * Paylaşılan sürücüde ayrıca "Shared drive" üyeliği gerekir (supportsAllDrives).
 */
import fs from "node:fs";
import path from "node:path";
import { google, drive_v3 } from "googleapis";
import { env } from "../env";
import { query, queryOne } from "../db";

const VIDEO_MIME = new Set([
  "video/mp4",
  "video/quicktime",
  "video/x-matroska",
  "video/webm",
  "video/x-msvideo",
]);

const SCOPES = [
  "https://www.googleapis.com/auth/drive.readonly",
  "https://www.googleapis.com/auth/drive.metadata.readonly",
];

let cachedClient: drive_v3.Drive | null = null;

function credentials() {
  if (env.drive.serviceAccountJson) {
    return JSON.parse(env.drive.serviceAccountJson);
  }
  if (env.drive.serviceAccountFile && fs.existsSync(env.drive.serviceAccountFile)) {
    const raw = fs.readFileSync(env.drive.serviceAccountFile, "utf8");
    return JSON.parse(raw);
  }
  throw new Error(
    "Drive kimlik bilgisi yok. GOOGLE_SERVICE_ACCOUNT_JSON veya GOOGLE_SERVICE_ACCOUNT_FILE tanımla."
  );
}

export async function ensureDriveClient(): Promise<drive_v3.Drive> {
  if (cachedClient) return cachedClient;
  const auth = new google.auth.GoogleAuth({ credentials: credentials(), scopes: SCOPES });
  const client = await auth.getClient();
  cachedClient = google.drive({ version: "v3", auth: client as never });
  return cachedClient;
}

export type DriveVideo = {
  id: string;
  name: string;
  mimeType: string;
  size?: string | null;
  md5Checksum?: string | null;
  videoMediaMetadata?: {
    width?: number | null;
    height?: number | null;
    durationMillis?: string | null;
  } | null;
  modifiedTime?: string | null;
};

/** "03-pazarlama-zirvesi-teaser.mp4" → "Pazarlama Zirvesi Teaser" */
export function titleFromFileName(name: string): string {
  return name
    .replace(/\.[^.]+$/, "")
    .replace(/^\d+[-_.\s]*/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\p{L}/gu, (c) => c.toLocaleUpperCase("tr-TR"));
}

/**
 * Klasördeki (ve tek seviye alt klasörlerdeki) videoları listeler.
 * Sayfalama yapılır; 1000+ dosyada da çalışır.
 */
export async function listFolderVideos(folderId: string): Promise<DriveVideo[]> {
  const drive = await ensureDriveClient();
  const out: DriveVideo[] = [];

  const queue: string[] = [folderId];
  const visited = new Set<string>();

  while (queue.length) {
    const current = queue.shift()!;
    if (visited.has(current)) continue;
    visited.add(current);

    let pageToken: string | undefined;
    do {
      const res = await drive.files.list({
        q: `'${current}' in parents and trashed = false`,
        fields:
          "nextPageToken, files(id,name,mimeType,size,md5Checksum,modifiedTime,videoMediaMetadata)",
        pageSize: 200,
        pageToken,
        supportsAllDrives: true,
        includeItemsFromAllDrives: true,
        orderBy: "createdTime",
      });

      const files = (res.data.files ?? []) as DriveVideo[];
      for (const f of files) {
        if (f.mimeType === "application/vnd.google-apps.folder") {
          queue.push(f.id);
          continue;
        }
        if (VIDEO_MIME.has(f.mimeType)) out.push(f);
      }
      pageToken = res.data.nextPageToken ?? undefined;
    } while (pageToken);
  }

  return out;
}

/** drive_files defterine yazar, iş kuyruğuna ekler. */
export async function enqueueDriveFile(file: DriveVideo, folderId: string) {
  await query(
    `insert into drive_files
       (drive_file_id, folder_id, name, mime_type, size_bytes, md5_checksum,
        width, height, duration_ms, status)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'pending')
     on conflict (drive_file_id) do update
       set status = case when drive_files.status = 'failed' then 'pending' else drive_files.status end,
           md5_checksum = excluded.md5_checksum,
           last_error = null`,
    [
      file.id,
      folderId,
      file.name,
      file.mimeType,
      file.size ? Number(file.size) : null,
      file.md5Checksum ?? null,
      file.videoMediaMetadata?.width ?? null,
      file.videoMediaMetadata?.height ?? null,
      file.videoMediaMetadata?.durationMillis ? Number(file.videoMediaMetadata.durationMillis) : null,
    ]
  );

  await query(
    `insert into media_jobs (job_type, payload) values ('drive.process', $1::jsonb)`,
    [JSON.stringify({ driveFileId: file.id })]
  );

  return file.id;
}

/** Google Drive push kanalı açar (dosya değişince webhook vurur). */
export async function startWatchChannel(folderId: string) {
  const drive = await ensureDriveClient();

  const res = await drive.files.watch({
    fileId: folderId,
    supportsAllDrives: true,
    requestBody: {
      id: crypto.randomUUID(),
      type: "web_hook",
      address: env.drive.webhookUrl,
      token: env.drive.webhookToken || undefined,
      expiration: String(Date.now() + 6 * 24 * 60 * 60 * 1000), // ~6 gün (Drive limiti)
    },
  });

  return {
    id: res.data.id ?? null,
    resourceId: res.data.resourceId ?? null,
    expiry: res.data.expiration
      ? new Date(Number(res.data.expiration)).toISOString()
      : null,
  };
}

export async function stopWatchChannel(channelId: string, resourceId: string) {
  const drive = await ensureDriveClient();
  await drive.channels.stop({
    requestBody: { id: channelId, resourceId },
  });
}

/** Dosyayı akış olarak indirir (büyük dosyalarda bellek şişmesin). */
export async function downloadDriveFile(fileId: string, destPath: string): Promise<string> {
  const drive = await ensureDriveClient();
  fs.mkdirSync(path.dirname(destPath), { recursive: true });

  const res = await drive.files.get(
    { fileId, alt: "media", supportsAllDrives: true },
    { responseType: "stream" }
  );

  await new Promise<void>((resolve, reject) => {
    const stream = res.data as unknown as NodeJS.ReadableStream;
    const out = fs.createWriteStream(destPath);
    stream.pipe(out);
    stream.on("error", reject);
    out.on("error", reject);
    out.on("finish", () => resolve());
  });

  const stat = fs.statSync(destPath);
  if (stat.size === 0) throw new Error("Drive dosyası boş indirildi");
  return destPath;
}

/** Drive klasörlerini periyodik senkronize eden döngü (worker bunu çağırır). */
export async function syncAllWatchedFolders(): Promise<Array<{ folderId: string; queued: number }>> {
  const folders = await query<{ folder_id: string }>(
    `select folder_id from drive_watch where is_active = true`
  );
  const results: Array<{ folderId: string; queued: number }> = [];

  for (const f of folders) {
    try {
      const videos = await listFolderVideos(f.folder_id);
      let queued = 0;
      for (const v of videos) {
        const known = await queryOne<{ status: string }>(
          `select status from drive_files where drive_file_id = $1`,
          [v.id]
        );
        if (known && known.status !== "failed") continue;
        await enqueueDriveFile(v, f.folder_id);
        queued += 1;
      }
      await query(
        `update drive_watch set last_sync_at = now(), last_error = null where folder_id = $1`,
        [f.folder_id]
      );
      results.push({ folderId: f.folder_id, queued });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await query(`update drive_watch set last_error = $1 where folder_id = $2`, [
        message.slice(0, 500),
        f.folder_id,
      ]);
      results.push({ folderId: f.folder_id, queued: 0 });
    }
  }

  return results;
}
