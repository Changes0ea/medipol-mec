import { Router, Request, Response } from "express";
import { query, queryOne } from "../db";
import { asyncHandler, ok } from "../http";
import { requireCapability } from "../rbac";

export const statsRouter = Router();

/** GET /api/stats/overview — yönetici paneli özet kartları. */
statsRouter.get(
  "/overview",
  requireCapability("stats.read_all"),
  asyncHandler(async (_req: Request, res: Response) => {
    const totals = await queryOne(`select * from v_dashboard_stats`);
    const roles = await query(`select * from v_role_distribution`);
    const recent = await query(
      `select r.ticket_code, r.holder_name, r.status, e.title, r.created_at
         from registrations r join events e on e.id = r.event_id
        order by r.created_at desc limit 8`
    );
    const upcoming = await query(
      `select id, slug, title, starts_at, capacity,
              (select count(*) from registrations r
                where r.event_id = e.id and r.status in ('confirmed','checked_in'))::int as confirmed
         from events e
        where starts_at > now() and status = 'published'
        order by starts_at asc limit 5`
    );
    ok(res, { totals, roles, recent, upcoming });
  })
);

/** GET /api/stats/checkins?days=14 — giriş trendi. */
statsRouter.get(
  "/checkins",
  requireCapability("stats.read_all"),
  asyncHandler(async (req: Request, res: Response) => {
    const days = Math.min(Math.max(Number(req.query.days ?? 14) || 14, 1), 90);
    const rows = await query(
      `select date_trunc('day', checked_in_at) as day, count(*)::int as checkins
         from registrations
        where checked_in_at > now() - ($1 || ' days')::interval
        group by 1 order by 1`,
      [String(days)]
    );
    const signups = await query(
      `select date_trunc('day', created_at) as day, count(*)::int as signups
         from registrations
        where created_at > now() - ($1 || ' days')::interval
        group by 1 order by 1`,
      [String(days)]
    );
    ok(res, { days, checkins: rows, signups });
  })
);

/** GET /api/stats/audit?limit=50 — denetim kaydı. */
statsRouter.get(
  "/audit",
  requireCapability("audit.read"),
  asyncHandler(async (req: Request, res: Response) => {
    const limit = Math.min(Math.max(Number(req.query.limit ?? 50) || 50, 1), 200);
    const rows = await query(
      `select a.id, a.action, a.entity, a.entity_id, a.meta, a.created_at,
              u.full_name as actor_name, u.email as actor_email
         from audit_logs a left join users u on u.id = a.actor_id
        order by a.created_at desc limit $1`,
      [limit]
    );
    ok(res, rows);
  })
);
