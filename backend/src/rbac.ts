import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "./env";
import { query } from "./db";
import { ApiError } from "./http";

export type Role = "MEMBER" | "VIP" | "CREW" | "MANAGER" | "SUPER_ADMIN";

export const ALL_ROLES: Role[] = ["MEMBER", "VIP", "CREW", "MANAGER", "SUPER_ADMIN"];

/** Rol hiyerarşisi: bir üst rol, alt rolün tüm yeteneklerini devralır. */
const INHERITS: Record<Role, Role[]> = {
  MEMBER: [],
  VIP: [],
  CREW: [],
  MANAGER: ["CREW", "VIP", "MEMBER"],
  SUPER_ADMIN: ["MANAGER", "CREW", "VIP", "MEMBER"],
};

export type Actor = {
  id: string;
  email: string;
  roles: Role[];
  capabilities: string[];
};

export type AuthenticatedRequest = Request & { actor?: Actor };

type RoleRow = { role: Role };
type CapRow = { capability: string };

/**
 * Kullanıcının etkin rollerini ve bunlardan türeyen yeteneklerini yükler.
 * Tek sorguda: rol + izin matrisi birleşimi.
 */
export async function loadActor(userId: string): Promise<Actor> {
  const roleRows = await query<RoleRow>(
    `select distinct ur.role
       from user_roles ur
       join users u on u.id = ur.user_id
      where ur.user_id = $1
        and u.status = 'active'
        and (ur.expires_at is null or ur.expires_at > now())`,
    [userId]
  );

  const direct = roleRows.map((r) => r.role);
  const effective = new Set<Role>();
  for (const role of direct) {
    effective.add(role);
    for (const inherited of INHERITS[role] ?? []) effective.add(inherited);
  }

  const roles = [...effective];

  if (!roles.length) {
    const user = await query<{ email: string }>(`select email from users where id = $1`, [userId]);
    return { id: userId, email: user[0]?.email ?? "", roles: [], capabilities: [] };
  }

  const capRows = await query<CapRow>(
    `select distinct capability from role_permissions where role = any($1::app_role[])`,
    [roles]
  );

  const user = await query<{ email: string }>(`select email from users where id = $1`, [userId]);

  return {
    id: userId,
    email: user[0]?.email ?? "",
    roles,
    capabilities: capRows.map((c) => c.capability).sort(),
  };
}

/** Bearer token çözer, actor'ı isteğe iliştirir. Token yoksa devam eder. */
export async function attachActor(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return next();

  try {
    const payload = jwt.verify(header.slice(7), env.jwtSecret) as jwt.JwtPayload;
    if (!payload.sub) return next();
    (req as AuthenticatedRequest).actor = await loadActor(payload.sub);
  } catch {
    // Geçersiz token: kimliksiz devam (public uçlar çalışsın)
  }
  next();
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  if (!(req as AuthenticatedRequest).actor) {
    return next(new ApiError(401, "UNAUTHENTICATED", "Giriş yapmalısın."));
  }
  next();
}

/** Yetenek tabanlı koruma: RBAC'in tek kapısı. */
export function requireCapability(...needed: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const actor = (req as AuthenticatedRequest).actor;
    if (!actor) return next(new ApiError(401, "UNAUTHENTICATED", "Giriş yapmalısın."));

    const missing = needed.filter((c) => !actor.capabilities.includes(c));
    if (missing.length) {
      return next(
        new ApiError(403, "FORBIDDEN", `Bu işlem için yetkiniz yok: ${missing.join(", ")}`)
      );
    }
    next();
  };
}

/** Rol tabanlı koruma (yetenek yerine doğrudan rol kontrolü). */
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const actor = (req as AuthenticatedRequest).actor;
    if (!actor) return next(new ApiError(401, "UNAUTHENTICATED", "Giriş yapmalısın."));
    if (!roles.some((r) => actor.roles.includes(r))) {
      return next(new ApiError(403, "FORBIDDEN", "Bu alan için rol yetkiniz yok."));
    }
    next();
  };
}

export function can(actor: Actor | undefined, capability: string): boolean {
  return !!actor?.capabilities.includes(capability);
}

/**
 * Rol atama kuralı:
 *  - SUPER_ADMIN her rolü verir/alır
 *  - MANAGER yalnızca MEMBER / VIP / CREW verir
 *  - Kimse kendi SUPER_ADMIN rolünü silemez (son admin korunur)
 */
export function assertCanAssignRoles(actor: Actor, next: Role[]) {
  if (actor.roles.includes("SUPER_ADMIN")) return;

  if (!actor.capabilities.includes("role.assign_member")) {
    throw new ApiError(403, "FORBIDDEN", "Rol atama yetkiniz yok.");
  }

  const disallowed = next.filter((r) => !["MEMBER", "VIP", "CREW"].includes(r));
  if (disallowed.length) {
    throw new ApiError(
      403,
      "ROLE_ESCALATION",
      `Yönetici yalnızca MEMBER/VIP/CREW atayabilir. Reddedilen: ${disallowed.join(", ")}`
    );
  }
}

/** Son süper adminin rolünün silinmesini engeller. */
export async function assertNotLastSuperAdmin(targetId: string) {
  const rows = await query<{ count: string }>(
    `select count(*)::text as count
       from user_roles ur
       join users u on u.id = ur.user_id
      where ur.role = 'SUPER_ADMIN'
        and u.status = 'active'
        and ur.user_id <> $1
        and (ur.expires_at is null or ur.expires_at > now())`,
    [targetId]
  );
  if (Number(rows[0]?.count ?? "0") === 0) {
    throw new ApiError(
      409,
      "LAST_SUPER_ADMIN",
      "Sistemde en az bir süper admin kalmalı."
    );
  }
}
