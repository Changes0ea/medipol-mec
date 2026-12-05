import type { Request, Response, NextFunction } from "express";
import type { PoolClient } from "pg";

/** API genelinde kullanılan, HTTP durum kodu taşıyan hata. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown
  ) {
    super(message);
  }
}

/** async route handler'ları sarmalar. */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

/** Transaction içinde hata varsa geri al; dışarıda tek noktadan map et. */
export function mapDbError(err: unknown): never {
  const message = err instanceof Error ? err.message : String(err);

  if (message.includes("EVENT_NOT_FOUND")) {
    throw new ApiError(404, "EVENT_NOT_FOUND", "Etkinlik bulunamadı.");
  }
  if (message.includes("REGISTRATION_CLOSED")) {
    throw new ApiError(409, "REGISTRATION_CLOSED", "Bu etkinliğin kaydı kapalı.");
  }
  if (message.includes("duplicate key") && message.includes("ticket_code")) {
    throw new ApiError(409, "TICKET_COLLISION", "Bilet kodu çakıştı, tekrar deneyin.");
  }
  if (message.includes("duplicate key") && message.includes("registrations_event")) {
    throw new ApiError(409, "ALREADY_REGISTERED", "Bu etkinliğe zaten başvurdun.");
  }
  throw err;
}

/** Audit kaydı: kritik işlemler iz bırakır. */
export async function audit(
  client: PoolClient,
  input: {
    actorId: string | null;
    action: string;
    entity: string;
    entityId?: string | null;
    meta?: Record<string, unknown>;
    ip?: string;
  }
) {
  await client.query(
    `insert into audit_logs (actor_id, action, entity, entity_id, meta, ip)
     values ($1, $2, $3, $4, $5::jsonb, $6)`,
    [
      input.actorId,
      input.action,
      input.entity,
      input.entityId ?? null,
      JSON.stringify(input.meta ?? {}),
      input.ip ?? null,
    ]
  );
}

/** Sayfalama: ?cursor=<iso>&limit=20 */
export function cursorParams(req: Request, defaultLimit = 20) {
  const limit = Math.min(Math.max(Number(req.query.limit ?? defaultLimit) || defaultLimit, 1), 100);
  const cursor = typeof req.query.cursor === "string" ? req.query.cursor : null;
  return { limit, cursor };
}

export function ok(res: Response, data: unknown, meta?: Record<string, unknown>) {
  res.json(meta ? { data, meta } : { data });
}
