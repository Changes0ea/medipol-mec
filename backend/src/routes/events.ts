import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { query, queryOne, withTransaction } from "../db";
import { ApiError, asyncHandler, audit, cursorParams, mapDbError, ok } from "../http";
import { AuthenticatedRequest, requireCapability } from "../rbac";
import { env } from "../env";
import crypto from "crypto";

export const eventsRouter = Router();

/* ------------------------------------------------------------------ okuma */

/** GET /api/events?scope=public|all&status=&q=&cursor=&limit= */
eventsRouter.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor;
    const { limit, cursor } = cursorParams(req);
    const canSeeDrafts = !!actor?.capabilities.includes("event.read_all");
    const scope = String(req.query.scope ?? "public");
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const status = typeof req.query.status === "string" ? req.query.status : null;

    const params: unknown[] = [];
    const where: string[] = [];

    if (scope !== "all" || !canSeeDrafts) {
      where.push(`e.status = 'published'`);
    } else if (status) {
      params.push(status);
      where.push(`e.status = $${params.length}::content_status`);
    }

    if (q) {
      params.push(`%${q}%`);
      where.push(
        `(e.title ilike $${params.length} or e.summary ilike $${params.length} or e.category ilike $${params.length})`
      );
    }

    if (cursor) {
      params.push(cursor);
      where.push(`e.starts_at >= $${params.length}`);
    }

    params.push(limit);

    const rows = await query(
      `select e.*,
              coalesce(json_agg(distinct jsonb_build_object('name', s.name, 'title', s.title, 'company', s.company))
                       filter (where s.id is not null), '[]') as speakers,
              coalesce(json_agg(distinct jsonb_build_object('name', sp.name, 'role', sp.role))
                       filter (where sp.id is not null), '[]') as sponsors,
              coalesce(array_agg(distinct es.sdg_no) filter (where es.sdg_no is not null), '{}') as sdgs,
              c.confirmed_count, c.waitlist_count, c.seats_left
         from events e
         left join event_speakers s on s.event_id = e.id
         left join event_sponsors sp on sp.event_id = e.id
         left join event_sdgs es on es.event_id = e.id
         left join v_event_capacity c on c.id = e.id
        ${where.length ? `where ${where.join(" and ")}` : ""}
        group by e.id, c.confirmed_count, c.waitlist_count, c.seats_left
        order by e.starts_at asc
        limit $${params.length}`,
      params
    );

    ok(res, rows, { count: rows.length });
  })
);

/** GET /api/events/:slug */
eventsRouter.get(
  "/:slug",
  asyncHandler(async (req: Request, res: Response) => {
    const row = await queryOne(
      `select e.*,
              coalesce(json_agg(distinct jsonb_build_object('name', s.name, 'title', s.title, 'company', s.company))
                       filter (where s.id is not null), '[]') as speakers,
              coalesce(json_agg(distinct jsonb_build_object('name', sp.name, 'role', sp.role))
                       filter (where sp.id is not null), '[]') as sponsors,
              coalesce(array_agg(distinct es.sdg_no) filter (where es.sdg_no is not null), '{}') as sdgs
         from events e
         left join event_speakers s on s.event_id = e.id
         left join event_sponsors sp on sp.event_id = e.id
         left join event_sdgs es on es.event_id = e.id
        where e.slug = $1
        group by e.id`,
      [req.params.slug]
    );
    if (!row) throw new ApiError(404, "EVENT_NOT_FOUND", "Etkinlik bulunamadı.");
    ok(res, row);
  })
);

/* ------------------------------------------------------------------ yazma */

const eventSchema = z.object({
  slug: z.string().min(3).regex(/^[a-z0-9-]+$/),
  title: z.string().min(3),
  summary: z.string().optional(),
  description: z.string().optional(),
  category: z.string().default("Zirve"),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime().optional(),
  locationName: z.string().min(2),
  city: z.string().optional(),
  capacity: z.number().int().min(0).default(0),
  visibility: z.enum(["public", "private"]).default("public"),
  coverUrl: z.string().url().optional(),
  privateOpensAt: z.string().datetime().optional(),
  publicOpensAt: z.string().datetime().optional(),
  registrationOpen: z.boolean().default(true),
  sdgs: z.array(z.number().int().min(1).max(17)).default([]),
  speakers: z
    .array(z.object({ name: z.string(), title: z.string().optional(), company: z.string().optional() }))
    .default([]),
  sponsors: z.array(z.object({ name: z.string(), role: z.string().optional() })).default([]),
});

/** POST /api/events — CREW ve üstü oluşturur, Yönetici onayıyla yayınlanır. */
eventsRouter.post(
  "/",
  requireCapability("event.write"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    const body = eventSchema.parse(req.body);
    const canPublish = actor.capabilities.includes("event.publish");

    const created = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `insert into events
           (slug, title, summary, description, category, starts_at, ends_at,
            location_name, city, capacity, visibility, cover_url,
            private_opens_at, public_opens_at, registration_open,
            status, created_by, approved_by, approved_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
         returning *`,
        [
          body.slug,
          body.title,
          body.summary ?? null,
          body.description ?? null,
          body.category,
          body.startsAt,
          body.endsAt ?? null,
          body.locationName,
          body.city ?? null,
          body.capacity,
          body.visibility,
          body.coverUrl ?? null,
          body.privateOpensAt ?? null,
          body.publicOpensAt ?? null,
          body.registrationOpen,
          canPublish ? "published" : "pending",
          actor.id,
          canPublish ? actor.id : null,
          canPublish ? new Date().toISOString() : null,
        ]
      );
      const ev = rows[0];

      for (const [i, s] of body.speakers.entries()) {
        await client.query(
          `insert into event_speakers (event_id, name, title, company, sort_order)
           values ($1,$2,$3,$4,$5)`,
          [ev.id, s.name, s.title ?? null, s.company ?? null, i]
        );
      }
      for (const sp of body.sponsors) {
        await client.query(
          `insert into event_sponsors (event_id, name, role) values ($1,$2,$3)`,
          [ev.id, sp.name, sp.role ?? null]
        );
      }
      for (const sdg of body.sdgs) {
        await client.query(`insert into event_sdgs (event_id, sdg_no) values ($1,$2)`, [ev.id, sdg]);
      }

      await audit(client, {
        actorId: actor.id,
        action: canPublish ? "event.create_published" : "event.create_pending",
        entity: "event",
        entityId: ev.id,
        meta: { slug: body.slug },
        ip: req.ip,
      });

      return ev;
    });

    res.status(201).json({ data: created });
  })
);

/** PATCH /api/events/:id */
eventsRouter.patch(
  "/:id",
  requireCapability("event.write"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    const body = eventSchema.partial().parse(req.body);

    const map: Record<string, string> = {
      slug: "slug",
      title: "title",
      summary: "summary",
      description: "description",
      category: "category",
      startsAt: "starts_at",
      endsAt: "ends_at",
      locationName: "location_name",
      city: "city",
      capacity: "capacity",
      visibility: "visibility",
      coverUrl: "cover_url",
      privateOpensAt: "private_opens_at",
      publicOpensAt: "public_opens_at",
      registrationOpen: "registration_open",
    };

    const sets: string[] = [];
    const params: unknown[] = [];
    for (const [key, col] of Object.entries(map)) {
      const value = (body as Record<string, unknown>)[key];
      if (value === undefined) continue;
      params.push(value);
      sets.push(`${col} = $${params.length}`);
    }

    // İçerik değişince onay sıfırlanır (yönetici onayı tekrar gerekir)
    if (!actor.capabilities.includes("event.publish")) {
      sets.push(`status = 'pending'`);
      sets.push(`approved_by = null`);
      sets.push(`approved_at = null`);
    }

    if (!sets.length) throw new ApiError(400, "EMPTY_PATCH", "Güncellenecek alan yok.");
    params.push(req.params.id);

    const updated = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `update events set ${sets.join(", ")} where id = $${params.length} returning *`,
        params
      );
      if (!rows[0]) throw new ApiError(404, "EVENT_NOT_FOUND", "Etkinlik bulunamadı.");
      await audit(client, {
        actorId: actor.id,
        action: "event.update",
        entity: "event",
        entityId: req.params.id,
        meta: { fields: Object.keys(body) },
        ip: req.ip,
      });
      return rows[0];
    });

    ok(res, updated);
  })
);

/** POST /api/events/:id/publish — yalnızca event.publish yetkisi. */
eventsRouter.post(
  "/:id/publish",
  requireCapability("event.publish"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    const row = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `update events
            set status = 'published', approved_by = $1, approved_at = now()
          where id = $2 and status in ('draft','pending','rejected')
          returning *`,
        [actor.id, req.params.id]
      );
      if (!rows[0]) throw new ApiError(409, "NOT_PUBLISHABLE", "Etkinlik yayınlanabilir durumda değil.");
      await audit(client, {
        actorId: actor.id,
        action: "event.publish",
        entity: "event",
        entityId: req.params.id,
        ip: req.ip,
      });
      return rows[0];
    });
    ok(res, row);
  })
);

/** DELETE /api/events/:id — yalnızca event.delete. */
eventsRouter.delete(
  "/:id",
  requireCapability("event.delete"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    await withTransaction(async (client) => {
      const { rowCount } = await client.query(`delete from events where id = $1`, [req.params.id]);
      if (!rowCount) throw new ApiError(404, "EVENT_NOT_FOUND", "Etkinlik bulunamadı.");
      await audit(client, {
        actorId: actor.id,
        action: "event.delete",
        entity: "event",
        entityId: req.params.id,
        ip: req.ip,
      });
    });
    res.status(204).end();
  })
);

/* --------------------------------------------------------------- başvuru */

const registerSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(10),
  studentNo: z.string().min(5).optional(),
  department: z.string().optional(),
  kvkk: z.literal(true),
  answers: z.record(z.unknown()).optional(),
});

/**
 * POST /api/events/:id/registrations — public.
 * Web, mobil ve saha aynı havuza yazar; kontenjan atomik yönetilir.
 */
eventsRouter.post(
  "/:id/registrations",
  asyncHandler(async (req: Request, res: Response) => {
    const body = registerSchema.parse(req.body);
    const actor = (req as AuthenticatedRequest).actor;
    const source = req.headers["x-client"] === "mobile" ? "mobile" : "web";

    const row = await withTransaction(async (client) => {
      await client.query("select set_config('app.ticket_secret', $1, true)", [env.ticketSecret]);
      await client.query("select set_config('app.actor_id', $1, true)", [actor?.id ?? ""]);

      const { rows } = await client.query(
        `select * from register_for_event($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)`,
        [
          req.params.id,
          body.fullName,
          body.email.toLowerCase(),
          body.phone,
          body.studentNo ?? null,
          body.department ?? null,
          actor?.id ?? null,
          source,
          JSON.stringify(body.answers ?? {}),
        ]
      );
      return rows[0];
    }).catch((err) => mapDbError(err));

    res.status(201).json({
      data: {
        ticketCode: row.ticket_code,
        status: row.status,
        waitlistRank: row.waitlist_rank,
        eventId: row.event_id,
        holderName: row.holder_name,
        isVip: row.is_vip,
      },
    });
  })
);

/** GET /api/events/:id/registrations — ekip listesi (ticket.scan). */
eventsRouter.get(
  "/:id/registrations",
  requireCapability("ticket.scan"),
  asyncHandler(async (req: Request, res: Response) => {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const params: unknown[] = [req.params.id];
    let sql = `select id, ticket_code, holder_name, holder_email, holder_phone, holder_student_no,
                      holder_department, is_vip, status, waitlist_rank, source,
                      checked_in_at, checked_in_by, created_at
                 from registrations
                where event_id = $1`;
    if (q) {
      params.push(`%${q}%`);
      sql += ` and (holder_name ilike $2 or holder_student_no ilike $2 or ticket_code ilike $2)`;
    }
    sql += ` order by created_at desc limit 500`;
    const rows = await query(sql, params);
    ok(res, rows, { count: rows.length });
  })
);

/** GET /api/events/:id/stats */
eventsRouter.get(
  "/:id/stats",
  requireCapability("stats.read_event"),
  asyncHandler(async (req: Request, res: Response) => {
    const row = await queryOne(`select * from v_event_capacity where id = $1`, [req.params.id]);
    if (!row) throw new ApiError(404, "EVENT_NOT_FOUND", "Etkinlik bulunamadı.");
    const hourly = await query(
      `select date_trunc('hour', checked_in_at) as hour, count(*)::int as count
         from registrations
        where event_id = $1 and checked_in_at is not null
        group by 1 order by 1`,
      [req.params.id]
    );
    ok(res, { capacity: row, hourly });
  })
);

/** QR yükü imzası: mobil/web istemci sadece kodu gösterir, doğrulama sunucuda. */
export function signTicket(ticketCode: string, eventId: string) {
  return crypto
    .createHmac("sha256", env.ticketSecret)
    .update(`${ticketCode}|${eventId}`)
    .digest("hex");
}
