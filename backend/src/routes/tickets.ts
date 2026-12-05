import { Router, Request, Response } from "express";
import { z } from "zod";
import { query, queryOne } from "../db";
import { ApiError, asyncHandler, ok } from "../http";
import { AuthenticatedRequest, requireCapability } from "../rbac";

export const ticketsRouter = Router();

const scanSchema = z.object({
  code: z.string().min(4),
  note: z.string().max(200).optional(),
});

type CheckInResult = {
  result: string;
  message: string;
  registration_id: string | null;
  ticket_code: string | null;
  holder_name: string | null;
  holder_student_no: string | null;
  holder_department: string | null;
  is_vip: boolean | null;
  status: string | null;
  checked_in_at: string | null;
  event_id: string | null;
};

/**
 * POST /api/tickets/verify
 * Kapıdaki QR okutma. Yetki: ticket.scan (CREW / MANAGER / SUPER_ADMIN).
 * Aynı bilet ikinci kez geçmez; her deneme checkin_logs'a yazılır.
 */
ticketsRouter.post(
  "/verify",
  requireCapability("ticket.scan"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    const body = scanSchema.parse(req.body);

    const rows = await query<CheckInResult>(
      `select result, message, registration_id, ticket_code, holder_name,
              holder_student_no, holder_department, is_vip, status, checked_in_at, event_id
         from check_in_ticket($1, $2, $3)`,
      [body.code, actor.id, body.note ?? null]
    );
    const r = rows[0];

    const statusMap: Record<string, number> = {
      ok: 200,
      already_checked_in: 409,
      not_found: 404,
      invalid_status: 409,
      forbidden: 403,
    };

    res.status(statusMap[r.result] ?? 200).json({
      result: r.result,
      message: r.message,
      data: r.registration_id
        ? {
            id: r.registration_id,
            ticketCode: r.ticket_code,
            holderName: r.holder_name,
            holderStudentNo: r.holder_student_no,
            holderDepartment: r.holder_department,
            isVip: r.is_vip,
            status: r.status,
            checkedInAt: r.checked_in_at,
            eventId: r.event_id,
          }
        : null,
    });
  })
);

/** POST /api/tickets/:id/undo — yanlış okutmayı geri al (ticket.revoke). */
ticketsRouter.post(
  "/:id/undo",
  requireCapability("ticket.revoke"),
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor!;
    const updated = await queryOne(
      `update registrations
          set status = 'confirmed', checked_in_at = null, checked_in_by = null
        where id = $1 and status = 'checked_in'
        returning id, ticket_code, holder_name, status`,
      [req.params.id]
    );
    if (!updated) throw new ApiError(409, "NOT_CHECKED_IN", "Bu kayıt giriş yapmış durumda değil.");

    await query(
      `insert into checkin_logs (registration_id, action, actor_id, note)
       values ($1, 'undo', $2, $3)`,
      [req.params.id, actor.id, "Manuel geri alma"]
    );
    ok(res, updated);
  })
);

/** GET /api/tickets/:code — bilet sahibi kendi biletini görür (giriş gerekmez, kod gizli). */
ticketsRouter.get(
  "/:code",
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor;
    const row = await queryOne(
      `select r.ticket_code, r.holder_name, r.holder_student_no, r.holder_department,
              r.is_vip, r.status, r.checked_in_at, r.qr_payload,
              e.title as event_title, e.starts_at, e.ends_at, e.location_name, e.city, e.slug,
              e.cover_url
         from registrations r
         join events e on e.id = r.event_id
        where upper(r.ticket_code) = upper($1)`,
      [req.params.code]
    );
    if (!row) throw new ApiError(404, "TICKET_NOT_FOUND", "Bilet bulunamadı.");

    // Ekip değilse yalnızca kendi kaydına ait bileti görebilir
    const staff = !!actor?.capabilities.includes("ticket.scan");
    if (!staff) {
      if (!actor) {
        throw new ApiError(401, "UNAUTHENTICATED", "Bileti görüntülemek için giriş yap.");
      }
      const mine = await queryOne(
        `select 1 from registrations where upper(ticket_code) = upper($1) and user_id = $2`,
        [req.params.code, actor.id]
      );
      if (!mine) {
        throw new ApiError(403, "FORBIDDEN", "Bu bileti görüntüleme yetkiniz yok.");
      }
    }

    ok(res, row);
  })
);

/** GET /api/tickets/me — oturum sahibinin tüm biletleri. */
ticketsRouter.get(
  "/me/list",
  asyncHandler(async (req: Request, res: Response) => {
    const actor = (req as AuthenticatedRequest).actor;
    if (!actor) throw new ApiError(401, "UNAUTHENTICATED", "Giriş yapmalısın.");

    const rows = await query(
      `select r.ticket_code, r.status, r.is_vip, r.checked_in_at,
              e.title, e.starts_at, e.location_name, e.slug, e.cover_url
         from registrations r
         join events e on e.id = r.event_id
        where r.user_id = $1
        order by e.starts_at desc`,
      [actor.id]
    );
    ok(res, rows);
  })
);
