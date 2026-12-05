import { Router, Request, Response } from "express";
import { z } from "zod";
import { query, queryOne, withTransaction } from "../db";
import { ApiError, asyncHandler, audit, cursorParams, ok } from "../http";
import { AuthenticatedRequest, requireCapability } from "../rbac";

export const postsRouter = Router();

/** GET /api/posts?category=&q=&cursor=&limit=&status= */
postsRouter.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor;
    const canSeeAll = !!actor?.capabilities.includes("post.write");
    const { limit, cursor } = cursorParams(req);
    const params: unknown[] = [];
    const where: string[] = [];

    const status = typeof req.query.status === "string" ? req.query.status : null;
    if (canSeeAll && status) {
      params.push(status);
      where.push(`p.status = $${params.length}::content_status`);
    } else {
      where.push(`p.status = 'published'`);
    }

    const category = typeof req.query.category === "string" ? req.query.category : null;
    if (category && category !== "Tümü") {
      params.push(category);
      where.push(`p.category = $${params.length}`);
    }

    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (q) {
      params.push(`%${q}%`);
      where.push(`(p.title ilike $${params.length} or p.excerpt ilike $${params.length})`);
    }

    if (cursor) {
      params.push(cursor);
      where.push(`p.published_at < $${params.length}`);
    }

    params.push(limit);
    const rows = await query(
      `select p.*, u.full_name as author_name
         from posts p left join users u on u.id = p.author_id
        where ${where.join(" and ")}
        order by coalesce(p.published_at, p.created_at) desc
        limit $${params.length}`,
      params
    );
    ok(res, rows, { count: rows.length });
  })
);

postsRouter.get(
  "/:slug",
  asyncHandler(async (req: Request, res: Response) => {
    const row = await queryOne(
      `select p.*, u.full_name as author_name from posts p
         left join users u on u.id = p.author_id
        where p.slug = $1`,
      [req.params.slug]
    );
    if (!row) throw new ApiError(404, "POST_NOT_FOUND", "Yazı bulunamadı.");
    ok(res, row);
  })
);

const postSchema = z.object({
  slug: z.string().min(3).regex(/^[a-z0-9-]+$/),
  title: z.string().min(3),
  excerpt: z.string().optional(),
  body: z.array(z.string()).default([]),
  coverUrl: z.string().url().optional(),
  category: z.string().default("Etkinlik"),
  eventId: z.string().uuid().optional(),
  source: z.enum(["editorial", "instagram", "linkedin"]).default("editorial"),
  sourceUrl: z.string().url().optional(),
  sdgs: z.array(z.number().int().min(1).max(17)).default([]),
});

/** POST /api/posts — CREW taslak/aonaya, MANAGER doğrudan yayına. */
postsRouter.post(
  "/",
  requireCapability("post.write"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    const body = postSchema.parse(req.body);
    const canPublish = actor.capabilities.includes("post.publish");

    const created = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `insert into posts
           (slug, title, excerpt, body, cover_url, category, event_id, source, source_url, sdgs,
            status, author_id, approved_by, approved_at, published_at)
         values ($1,$2,$3,$4::jsonb,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         returning *`,
        [
          body.slug,
          body.title,
          body.excerpt ?? null,
          JSON.stringify(body.body),
          body.coverUrl ?? null,
          body.category,
          body.eventId ?? null,
          body.source,
          body.sourceUrl ?? null,
          body.sdgs,
          canPublish ? "published" : "pending",
          actor.id,
          canPublish ? actor.id : null,
          canPublish ? new Date().toISOString() : null,
          canPublish ? new Date().toISOString() : null,
        ]
      );
      await audit(client, {
        actorId: actor.id,
        action: canPublish ? "post.create_published" : "post.create_pending",
        entity: "post",
        entityId: rows[0].id,
        ip: req.ip,
      });
      return rows[0];
    });

    res.status(201).json({ data: created });
  })
);

/** POST /api/posts/:id/publish — onay mekanizması. */
postsRouter.post(
  "/:id/publish",
  requireCapability("post.publish"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    const row = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `update posts set status = 'published', approved_by = $1, approved_at = now(),
                          published_at = coalesce(published_at, now())
          where id = $2 and status in ('draft','pending','rejected')
          returning *`,
        [actor.id, req.params.id]
      );
      if (!rows[0]) throw new ApiError(409, "NOT_PUBLISHABLE", "Yazı yayınlanabilir durumda değil.");
      await audit(client, {
        actorId: actor.id,
        action: "post.publish",
        entity: "post",
        entityId: req.params.id,
        ip: req.ip,
      });
      return rows[0];
    });
    ok(res, row);
  })
);

/** POST /api/posts/:id/reject */
postsRouter.post(
  "/:id/reject",
  requireCapability("post.publish"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    const row = await queryOne(
      `update posts set status = 'rejected' where id = $1 returning *`,
      [req.params.id]
    );
    if (!row) throw new ApiError(404, "POST_NOT_FOUND", "Yazı bulunamadı.");
    ok(res, row);
  })
);

postsRouter.delete(
  "/:id",
  requireCapability("post.delete"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    await withTransaction(async (client) => {
      const { rowCount } = await client.query(`delete from posts where id = $1`, [req.params.id]);
      if (!rowCount) throw new ApiError(404, "POST_NOT_FOUND", "Yazı bulunamadı.");
      await audit(client, {
        actorId: actor.id,
        action: "post.delete",
        entity: "post",
        entityId: req.params.id,
        ip: req.ip,
      });
    });
    res.status(204).end();
  })
);
