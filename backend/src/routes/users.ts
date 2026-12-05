import { Router, Request, Response } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { query, queryOne, withTransaction } from "../db";
import { ApiError, asyncHandler, audit, ok } from "../http";
import {
  ALL_ROLES,
  assertCanAssignRoles,
  assertNotLastSuperAdmin,
  AuthenticatedRequest,
  requireCapability,
  Role,
} from "../rbac";

export const usersRouter = Router();

/** GET /api/users?q=&role= — yönetici kullanıcı listesi. */
usersRouter.get(
  "/",
  requireCapability("role.assign_member"),
  asyncHandler(async (req: Request, res: Response) => {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const role = typeof req.query.role === "string" ? req.query.role : null;

    const params: unknown[] = [];
    const where: string[] = [];

    if (q) {
      params.push(`%${q}%`);
      where.push(
        `(u.full_name ilike $${params.length} or u.email ilike $${params.length} or u.student_no ilike $${params.length})`
      );
    }
    if (role && ALL_ROLES.includes(role as Role)) {
      params.push(role);
      where.push(
        `exists (select 1 from user_roles ur2 where ur2.user_id = u.id and ur2.role = $${params.length}::app_role)`
      );
    }

    const rows = await query(
      `select u.id, u.email, u.full_name, u.student_no, u.department, u.status,
              u.last_login_at, u.created_at,
              coalesce(
                (select json_agg(ur.role order by ur.role)
                   from user_roles ur
                  where ur.user_id = u.id
                    and (ur.expires_at is null or ur.expires_at > now())),
                '[]'::json
              ) as roles
         from users u
        ${where.length ? `where ${where.join(" and ")}` : ""}
        order by u.created_at desc
        limit 300`,
      params
    );
    ok(res, rows, { count: rows.length });
  })
);

/** POST /api/users — yönetici yeni hesap açar. */
usersRouter.post(
  "/",
  requireCapability("role.assign_member"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    const body = z
      .object({
        email: z.string().email(),
        fullName: z.string().min(2),
        password: z.string().min(8),
        studentNo: z.string().optional(),
        department: z.string().optional(),
        roles: z.array(z.enum(ALL_ROLES as [Role, ...Role[]])).default(["MEMBER"]),
      })
      .parse(req.body);

    assertCanAssignRoles(actor, body.roles);

    const hash = await bcrypt.hash(body.password, 12);

    const created = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `insert into users (email, password_hash, full_name, student_no, department, email_verified)
         values ($1,$2,$3,$4,$5,true)
         returning id, email, full_name, student_no, department, created_at`,
        [body.email.toLowerCase(), hash, body.fullName, body.studentNo ?? null, body.department ?? null]
      );
      const user = rows[0];
      for (const role of body.roles) {
        await client.query(
          `insert into user_roles (user_id, role, granted_by) values ($1,$2,$3)
           on conflict (user_id, role) do nothing`,
          [user.id, role, actor.id]
        );
      }
      await audit(client, {
        actorId: actor.id,
        action: "user.create",
        entity: "user",
        entityId: user.id,
        meta: { roles: body.roles },
        ip: req.ip,
      });
      return user;
    });

    res.status(201).json({ data: created });
  })
);

/** POST /api/users/:id/roles — rol ata. */
usersRouter.post(
  "/:id/roles",
  requireCapability("role.assign_member"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    const body = z
      .object({
        roles: z.array(z.enum(ALL_ROLES as [Role, ...Role[]])).min(1),
        expiresAt: z.string().datetime().optional(),
      })
      .parse(req.body);

    assertCanAssignRoles(actor, body.roles);

    const target = await queryOne<{ id: string; email: string }>(
      `select id, email from users where id = $1`,
      [req.params.id]
    );
    if (!target) throw new ApiError(404, "USER_NOT_FOUND", "Kullanıcı bulunamadı.");

    // Kendi süper adminliğini düşürmeye çalışıyorsa engelle
    if (target.id === actor.id && !body.roles.includes("SUPER_ADMIN")) {
      throw new ApiError(409, "SELF_DEMOTION", "Kendi süper admin rolünüzü kaldıramazsınız.");
    }

    await withTransaction(async (client) => {
      for (const role of body.roles) {
        await client.query(
          `insert into user_roles (user_id, role, granted_by, expires_at)
           values ($1,$2,$3,$4)
           on conflict (user_id, role)
           do update set granted_by = excluded.granted_by, expires_at = excluded.expires_at`,
          [target.id, role, actor.id, body.expiresAt ?? null]
        );
      }
      await audit(client, {
        actorId: actor.id,
        action: "role.assign",
        entity: "user",
        entityId: target.id,
        meta: { roles: body.roles, expiresAt: body.expiresAt ?? null },
        ip: req.ip,
      });
    });

    const roles = await query<{ role: string }>(
      `select role from user_roles where user_id = $1 order by role`,
      [target.id]
    );
    ok(res, { userId: target.id, roles: roles.map((r) => r.role) });
  })
);

/** DELETE /api/users/:id/roles/:role — rol kaldır. */
usersRouter.delete(
  "/:id/roles/:role",
  requireCapability("role.assign_member"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    const role = req.params.role as Role;
    if (!ALL_ROLES.includes(role)) throw new ApiError(400, "INVALID_ROLE", "Geçersiz rol.");

    assertCanAssignRoles(actor, [role]);

    if (role === "SUPER_ADMIN") {
      if (!actor.capabilities.includes("role.assign_any")) {
        throw new ApiError(403, "FORBIDDEN", "Süper admin rolünü yalnızca süper admin kaldırır.");
      }
      await assertNotLastSuperAdmin(req.params.id);
    }

    const removed = await queryOne(
      `delete from user_roles where user_id = $1 and role = $2::app_role returning role`,
      [req.params.id, role]
    );
    if (!removed) throw new ApiError(404, "ROLE_NOT_FOUND", "Kullanıcıda bu rol yok.");

    await query(
      `insert into audit_logs (actor_id, action, entity, entity_id, meta)
       values ($1,'role.revoke','user',$2,$3::jsonb)`,
      [actor.id, req.params.id, JSON.stringify({ role })]
    );

    ok(res, { userId: req.params.id, removed: role });
  })
);

/** PATCH /api/users/:id/status — hesabı askıya al / aç. */
usersRouter.patch(
  "/:id/status",
  requireCapability("role.assign_member"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    const body = z.object({ status: z.enum(["active", "suspended"]) }).parse(req.body);

    if (req.params.id === actor.id) {
      throw new ApiError(409, "SELF_SUSPEND", "Kendi hesabınızı askıya alamazsınız.");
    }

    const row = await queryOne(
      `update users set status = $1 where id = $2 returning id, email, status`,
      [body.status, req.params.id]
    );
    if (!row) throw new ApiError(404, "USER_NOT_FOUND", "Kullanıcı bulunamadı.");

    await query(
      `insert into audit_logs (actor_id, action, entity, entity_id, meta)
       values ($1,'user.status','user',$2,$3::jsonb)`,
      [actor.id, req.params.id, JSON.stringify(body)]
    );
    ok(res, row);
  })
);

/** GET /api/users/roles/catalog — rol & yetenek matrisi (panel için). */
usersRouter.get(
  "/roles/catalog",
  requireCapability("role.assign_member"),
  asyncHandler(async (_req: Request, res: Response) => {
    const rows = await query<{ role: string; capability: string }>(
      `select role, capability from role_permissions order by role, capability`
    );
    const matrix: Record<string, string[]> = {};
    for (const r of rows) {
      (matrix[r.role] ??= []).push(r.capability);
    }
    ok(res, matrix);
  })
);
