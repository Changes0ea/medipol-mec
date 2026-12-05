import { Router, Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../env";
import { queryOne, withTransaction } from "../db";
import { ApiError } from "../http";
import { loadActor, AuthenticatedRequest } from "../rbac";

export const authRouter = Router();

type UserRow = {
  id: string;
  email: string;
  password_hash: string | null;
  full_name: string;
  status: string;
  student_no: string | null;
  department: string | null;
};

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

/** POST /api/auth/login — e-posta + şifre, JWT döner. */
authRouter.post("/login", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = loginSchema.parse(req.body);

    const user = await queryOne<UserRow>(
      `select u.id, u.email, u.password_hash, u.full_name, u.status, u.student_no, u.department
         from users u where u.email = $1`,
      [body.email.toLowerCase()]
    );

    // Zamanlama saldırısını azaltmak için kullanıcı yoksa da hash karşılaştır
    const hash = user?.password_hash ?? "$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva";
    const ok = await bcrypt.compare(body.password, hash).catch(() => false);

    if (!user || !user.password_hash || !ok) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "E-posta veya şifre hatalı.");
    }
    if (user.status !== "active") {
      throw new ApiError(403, "ACCOUNT_DISABLED", "Hesap devre dışı.");
    }

    await queryOne(`update users set last_login_at = now() where id = $1 returning id`, [user.id]);

    const token = jwt.sign(
      { sub: user.id, email: user.email },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn as jwt.SignOptions["expiresIn"] }
    );

    const actor = await loadActor(user.id);

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        studentNo: user.student_no,
        department: user.department,
      },
      roles: actor.roles,
      capabilities: actor.capabilities,
    });
  } catch (err) {
    next(err);
  }
});

/** POST /api/auth/register — öğrenci kaydı, MEMBER rolü ile. */
authRouter.post("/register", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = z
      .object({
        email: z.string().email(),
        password: z.string().min(8),
        fullName: z.string().min(2),
        studentNo: z.string().min(5).optional(),
        department: z.string().optional(),
        kvkk: z.literal(true),
      })
      .parse(req.body);

    const email = body.email.toLowerCase();

    const existing = await queryOne<{ id: string }>(`select id from users where email = $1`, [email]);
    if (existing) {
      throw new ApiError(409, "EMAIL_TAKEN", "Bu e-posta zaten kayıtlı.");
    }

    const hash = await bcrypt.hash(body.password, 12);

    const created = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `insert into users (email, password_hash, full_name, student_no, department, email_verified)
         values ($1,$2,$3,$4,$5,true)
         returning id, email, full_name, student_no, department`,
        [email, hash, body.fullName, body.studentNo ?? null, body.department ?? null]
      );
      const user = rows[0];

      // Yeni kayıt her zaman standart üye
      await client.query(
        `insert into user_roles (user_id, role) values ($1, 'MEMBER')
         on conflict (user_id, role) do nothing`,
        [user.id]
      );

      await client.query(
        `insert into audit_logs (actor_id, action, entity, entity_id, meta)
         values ($1::uuid,'user.register','user',$1::text,$2::jsonb)`,
        [user.id, JSON.stringify({ source: "mobile" })]
      );

      return user;
    });

    const token = jwt.sign(
      { sub: created.id, email: created.email },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn as jwt.SignOptions["expiresIn"] }
    );

    const actor = await loadActor(created.id);

    res.status(201).json({
      token,
      user: {
        id: created.id,
        email: created.email,
        fullName: created.full_name,
        studentNo: created.student_no,
        department: created.department,
      },
      roles: actor.roles,
      capabilities: actor.capabilities,
    });
  } catch (err) {
    next(err);
  }
});

/** GET /api/auth/me — oturum sahibi + etkin yetkiler. */
authRouter.get("/me", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const auth = req as AuthenticatedRequest;
    if (!auth.actor) throw new ApiError(401, "UNAUTHENTICATED", "Giriş gerekli.");

    const user = await queryOne(
      `select id, email, full_name, student_no, department, class_year, avatar_url, created_at
         from users where id = $1`,
      [auth.actor.id]
    );
    if (!user) throw new ApiError(404, "USER_NOT_FOUND", "Kullanıcı bulunamadı.");

    res.json({ user, roles: auth.actor.roles, capabilities: auth.actor.capabilities });
  } catch (err) {
    next(err);
  }
});

/** POST /api/auth/password — kendi şifresini değiştir. */
authRouter.post("/password", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const auth = req as AuthenticatedRequest;
    if (!auth.actor) throw new ApiError(401, "UNAUTHENTICATED", "Giriş gerekli.");

    const schema = z.object({
      currentPassword: z.string().min(6),
      newPassword: z.string().min(8),
    });
    const body = schema.parse(req.body);

    const row = await queryOne<{ password_hash: string | null }>(
      `select password_hash from users where id = $1`,
      [auth.actor.id]
    );
    if (!row?.password_hash) throw new ApiError(400, "NO_PASSWORD", "Bu hesap sosyal giriş kullanıyor.");

    const ok = await bcrypt.compare(body.currentPassword, row.password_hash);
    if (!ok) throw new ApiError(400, "WRONG_PASSWORD", "Mevcut şifre hatalı.");

    const hash = await bcrypt.hash(body.newPassword, 12);
    await queryOne(`update users set password_hash = $1 where id = $2 returning id`, [
      hash,
      auth.actor.id,
    ]);

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
