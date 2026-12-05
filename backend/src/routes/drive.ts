import { Router, Request, Response } from "express";
import { z } from "zod";
import { query, queryOne } from "../db";
import { ApiError, asyncHandler, ok } from "../http";
import { AuthenticatedRequest, requireCapability } from "../rbac";
import { env } from "../env";
import {
  ensureDriveClient,
  listFolderVideos,
  enqueueDriveFile,
  startWatchChannel,
  stopWatchChannel,
} from "../services/drive";

export const driveRouter = Router();

/** GET /api/drive/status — bağlantı ve kuyruk durumu. */
driveRouter.get(
  "/status",
  requireCapability("drive.manage"),
  asyncHandler(async (_req: Request, res: Response) => {
    const folders = await query(`select * from drive_watch order by created_at asc`);
    const files = await query(
      `select status, count(*)::int as count from drive_files group by status`
    );
    const jobs = await query(
      `select status, count(*)::int as count from media_jobs group by status`
    );
    ok(res, {
      enabled: env.drive.enabled,
      folderConfigured: !!env.drive.folderId,
      folders,
      files,
      jobs,
    });
  })
);

/** POST /api/drive/watch — klasörü izlemeye al (webhook + polling). */
driveRouter.post(
  "/watch",
  requireCapability("drive.manage"),
  asyncHandler(async (req: Request, res: Response) => {
    const body = z
      .object({
        folderId: z.string().min(10),
        folderLabel: z.string().optional(),
        registerWebhook: z.boolean().default(true),
      })
      .parse(req.body);

    const drive = await ensureDriveClient();
    const folder = await drive.files.get({
      fileId: body.folderId,
      fields: "id,name,mimeType",
      supportsAllDrives: true,
    });

    if (folder.data.mimeType !== "application/vnd.google-apps.folder") {
      throw new ApiError(400, "NOT_A_FOLDER", "Verilen kimlik bir klasör değil.");
    }

    let channel: { id?: string | null; resourceId?: string | null; expiry?: string | null } = {};
    if (body.registerWebhook && env.drive.webhookUrl) {
      channel = await startWatchChannel(body.folderId);
    }

    const row = await queryOne(
      `insert into drive_watch
         (folder_id, folder_label, channel_id, resource_id, channel_expiry, is_active)
       values ($1,$2,$3,$4,$5,true)
       on conflict (folder_id) do update
         set folder_label = coalesce(excluded.folder_label, drive_watch.folder_label),
             channel_id = coalesce(excluded.channel_id, drive_watch.channel_id),
             resource_id = coalesce(excluded.resource_id, drive_watch.resource_id),
             channel_expiry = coalesce(excluded.channel_expiry, drive_watch.channel_expiry),
             is_active = true,
             last_error = null
       returning *`,
      [
        body.folderId,
        body.folderLabel ?? folder.data.name ?? null,
        channel.id ?? null,
        channel.resourceId ?? null,
        channel.expiry ?? null,
      ]
    );

    ok(res, row);
  })
);

/** DELETE /api/drive/watch/:folderId — izlemeyi bırak. */
driveRouter.delete(
  "/watch/:folderId",
  requireCapability("drive.manage"),
  asyncHandler(async (req: Request, res: Response) => {
    const row = await queryOne<{ channel_id: string | null; resource_id: string | null }>(
      `select channel_id, resource_id from drive_watch where folder_id = $1`,
      [req.params.folderId]
    );
    if (!row) throw new ApiError(404, "WATCH_NOT_FOUND", "Bu klasör izlenmiyor.");

    if (row.channel_id && row.resource_id) {
      await stopWatchChannel(row.channel_id, row.resource_id).catch(() => undefined);
    }
    await query(`delete from drive_watch where folder_id = $1`, [req.params.folderId]);
    res.status(204).end();
  })
);

/**
 * POST /api/drive/sync — elle senkron.
 * Klasördeki yeni videoları bulur, iş kuyruğuna yazar.
 */
driveRouter.post(
  "/sync",
  requireCapability("drive.manage"),
  asyncHandler(async (req: Request, res: Response) => {
    const body = z.object({ folderId: z.string().optional() }).parse(req.body ?? {});

    const folders = body.folderId
      ? await query(`select * from drive_watch where folder_id = $1`, [body.folderId])
      : await query(`select * from drive_watch where is_active = true`);

    if (!folders.length) {
      throw new ApiError(409, "NO_FOLDER", "Önce bir Drive klasörü ekleyin.");
    }

    const results: Array<{ folderId: string; found: number; queued: number }> = [];

    for (const folder of folders as Array<{ folder_id: string }>) {
      const videos = await listFolderVideos(folder.folder_id);
      let queued = 0;

      for (const v of videos) {
        const existing = await queryOne<{ status: string }>(
          `select status from drive_files where drive_file_id = $1`,
          [v.id]
        );
        if (existing && existing.status !== "failed") continue;

        await enqueueDriveFile(v, folder.folder_id);
        queued += 1;
      }

      await query(
        `update drive_watch set last_sync_at = now(), last_error = null where folder_id = $1`,
        [folder.folder_id]
      );

      results.push({ folderId: folder.folder_id, found: videos.length, queued });
    }

    ok(res, results);
  })
);

/**
 * POST /api/drive/webhook — Google Drive push bildirimi.
 * Kimlik doğrulaması: kanal token'ı (DRIVE_WEBHOOK_TOKEN).
 * Gövde boş gelir; başlıklardan dosya bilgisi okunur.
 */
driveRouter.post(
  "/webhook",
  asyncHandler(async (req: Request, res: Response) => {
    const channelToken = req.header("x-goog-channel-token") ?? "";
    const resourceState = req.header("x-goog-resource-state") ?? "";
    const channelId = req.header("x-goog-channel-id") ?? "";

    if (!env.drive.webhookToken || channelToken !== env.drive.webhookToken) {
      throw new ApiError(401, "INVALID_CHANNEL", "Geçersiz kanal token'ı.");
    }

    // Google ilk kurulumda "sync" gönderir; iş yapma
    if (resourceState === "sync") {
      res.status(200).end();
      return;
    }

    const folder = await queryOne<{ folder_id: string }>(
      `select folder_id from drive_watch where channel_id = $1`,
      [channelId]
    );
    if (!folder) {
      res.status(200).end();
      return;
    }

    // Bildirim yalnızca "değişiklik var" der; gerçek listeyi kuyruğa devret
    await query(
      `insert into media_jobs (job_type, payload) values ('drive.sync', $1::jsonb)`,
      [JSON.stringify({ folderId: folder.folder_id })]
    );

    res.status(200).end();
  })
);

/** GET /api/drive/files — işlenen dosya defteri. */
driveRouter.get(
  "/files",
  requireCapability("drive.manage"),
  asyncHandler(async (req: Request, res: Response) => {
    const status = typeof req.query.status === "string" ? req.query.status : null;
    const rows = await query(
      `select df.*, r.title as reel_title, r.status as reel_status
         from drive_files df
         left join reels r on r.id = df.reel_id
        ${status ? "where df.status = $1" : ""}
        order by df.discovered_at desc
        limit 200`,
      status ? [status] : []
    );
    ok(res, rows, { count: rows.length });
  })
);

/** POST /api/drive/files/:id/retry — başarısız dosyayı yeniden kuyruğa al. */
driveRouter.post(
  "/files/:id/retry",
  requireCapability("drive.manage"),
  asyncHandler(async (req: Request, res: Response) => {
    const row = await queryOne(
      `update drive_files set status = 'pending', attempts = 0, last_error = null
        where drive_file_id = $1 returning *`,
      [req.params.id]
    );
    if (!row) throw new ApiError(404, "FILE_NOT_FOUND", "Dosya kaydı bulunamadı.");

    await query(
      `insert into media_jobs (job_type, payload) values ('drive.process', $1::jsonb)`,
      [JSON.stringify({ driveFileId: req.params.id })]
    );
    ok(res, row);
  })
);
