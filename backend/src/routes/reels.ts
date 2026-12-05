import { Router, Request, Response } from "express";
import { z } from "zod";
import { query, queryOne, withTransaction } from "../db";
import { ApiError, asyncHandler, audit, cursorParams, ok } from "../http";
import { AuthenticatedRequest, requireCapability } from "../rbac";

export const reelsRouter = Router();

/** GET /api/reels — mobil Reels akışı. Yalnızca yayınlanmış videolar. */
reelsRouter.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor;
    const canSeeAll = !!actor?.capabilities.includes("reel.write");
    const { limit, cursor } = cursorParams(req, 10);
    const params: unknown[] = [];
    const where: string[] = [];

    const status = typeof req.query.status === "string" ? req.query.status : null;
    if (canSeeAll && status) {
      params.push(status);
      where.push(`r.status = $${params.length}::reel_status`);
    } else {
      where.push(`r.status = 'published'`);
    }

    if (cursor) {
      params.push(cursor);
      where.push(`r.published_at < $${params.length}`);
    }

    params.push(limit);

    const rows = await query(
      `select id, title, caption, video_url, poster_url, duration_ms, width, height,
              aspect, status, sort_order, published_at, drive_file_id
         from reels r
        where ${where.join(" and ")}
        order by r.sort_order asc, r.published_at desc
        limit $${params.length}`,
      params
    );
    ok(res, rows, { count: rows.length });
  })
);

/** GET /api/reels/:id */
reelsRouter.get(
  "/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const row = await queryOne(`select * from reels where id = $1`, [req.params.id]);
    if (!row) throw new ApiError(404, "REEL_NOT_FOUND", "Video bulunamadı.");
    ok(res, row);
  })
);

const reelSchema = z.object({
  title: z.string().min(2),
  caption: z.string().optional(),
  videoUrl: z.string().url(),
  posterUrl: z.string().url().optional(),
  durationMs: z.number().int().optional(),
  width: z.number().int().optional(),
  height: z.number().int().optional(),
  sortOrder: z.number().int().default(0),
});

/** POST /api/reels — manuel yükleme (Drive dışı). */
reelsRouter.post(
  "/",
  requireCapability("reel.write"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    const body = reelSchema.parse(req.body);
    const canPublish = actor.capabilities.includes("reel.publish");

    const created = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `insert into reels
           (title, caption, source, video_url, poster_url, duration_ms, width, height,
            aspect, sort_order, status, created_by, approved_by, approved_at, published_at)
         values ($1,$2,'manual',$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
         returning *`,
        [
          body.title,
          body.caption ?? null,
          body.videoUrl,
          body.posterUrl ?? null,
          body.durationMs ?? null,
          body.width ?? null,
          body.height ?? null,
          body.width && body.height ? `${body.width}:${body.height}` : "9:16",
          body.sortOrder,
          canPublish ? "published" : "ready",
          actor.id,
          canPublish ? actor.id : null,
          canPublish ? new Date().toISOString() : null,
          canPublish ? new Date().toISOString() : null,
        ]
      );
      await audit(client, {
        actorId: actor.id,
        action: "reel.create",
        entity: "reel",
        entityId: rows[0].id,
        ip: req.ip,
      });
      return rows[0];
    });

    res.status(201).json({ data: created });
  })
);

/** PATCH /api/reels/:id — başlık/açıklama düzenleme (İcra Ekibi). */
reelsRouter.patch(
  "/:id",
  requireCapability("reel.write"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    const body = z
      .object({
        title: z.string().min(2).optional(),
        caption: z.string().optional(),
        sortOrder: z.number().int().optional(),
        posterUrl: z.string().url().optional(),
      })
      .parse(req.body);

    const sets: string[] = [];
    const params: unknown[] = [];
    if (body.title !== undefined) {
      params.push(body.title);
      sets.push(`title = $${params.length}`);
    }
    if (body.caption !== undefined) {
      params.push(body.caption);
      sets.push(`caption = $${params.length}`);
    }
    if (body.sortOrder !== undefined) {
      params.push(body.sortOrder);
      sets.push(`sort_order = $${params.length}`);
    }
    if (body.posterUrl !== undefined) {
      params.push(body.posterUrl);
      sets.push(`poster_url = $${params.length}`);
    }
    if (!sets.length) throw new ApiError(400, "EMPTY_PATCH", "Güncellenecek alan yok.");
    params.push(req.params.id);

    const row = await queryOne(
      `update reels set ${sets.join(", ")} where id = $${params.length} returning *`,
      params
    );
    if (!row) throw new ApiError(404, "REEL_NOT_FOUND", "Video bulunamadı.");

    await query(
      `insert into audit_logs (actor_id, action, entity, entity_id, meta)
       values ($1,'reel.update','reel',$2,$3::jsonb)`,
      [actor.id, req.params.id, JSON.stringify({ fields: Object.keys(body) })]
    );

    ok(res, row);
  })
);

/** POST /api/reels/:id/publish */
reelsRouter.post(
  "/:id/publish",
  requireCapability("reel.publish"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    const row = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `update reels
            set status = 'published', approved_by = $1, approved_at = now(),
                published_at = coalesce(published_at, now())
          where id = $2 and status <> 'archived'
          returning *`,
        [actor.id, req.params.id]
      );
      if (!rows[0]) throw new ApiError(404, "REEL_NOT_FOUND", "Video bulunamadı.");
      await audit(client, {
        actorId: actor.id,
        action: "reel.publish",
        entity: "reel",
        entityId: req.params.id,
        ip: req.ip,
      });
      return rows[0];
    });
    ok(res, row);
  })
);

/** POST /api/reels/:id/archive — yayından kaldırma. */
reelsRouter.post(
  "/:id/archive",
  requireCapability("reel.write"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    const row = await queryOne(
      `update reels set status = 'archived' where id = $1 returning *`,
      [req.params.id]
    );
    if (!row) throw new ApiError(404, "REEL_NOT_FOUND", "Video bulunamadı.");
    await query(
      `insert into audit_logs (actor_id, action, entity, entity_id)
       values ($1,'reel.archive','reel',$2)`,
      [actor.id, req.params.id]
    );
    ok(res, row);
  })
);

/** DELETE /api/reels/:id — yalnızca reel.delete. */
reelsRouter.delete(
  "/:id",
  requireCapability("reel.delete"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    await withTransaction(async (client) => {
      const { rowCount } = await client.query(`delete from reels where id = $1`, [req.params.id]);
      if (!rowCount) throw new ApiError(404, "REEL_NOT_FOUND", "Video bulunamadı.");
      await audit(client, {
        actorId: actor.id,
        action: "reel.delete",
        entity: "reel",
        entityId: req.params.id,
        ip: req.ip,
      });
    });
    res.status(204).end();
  })
);
