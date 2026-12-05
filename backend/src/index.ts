import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import path from "node:path";
import fs from "node:fs";

import { env, isProd } from "./env";
import { pool } from "./db";
import { ApiError } from "./http";
import { attachActor } from "./rbac";
import { authRouter } from "./routes/auth";
import { eventsRouter } from "./routes/events";
import { ticketsRouter } from "./routes/tickets";
import { postsRouter } from "./routes/posts";
import { reelsRouter } from "./routes/reels";
import { usersRouter } from "./routes/users";
import { statsRouter } from "./routes/stats";
import { driveRouter } from "./routes/drive";
import { startWorker, schedulePeriodicSync } from "./services/jobs";

const app = express();

app.set("trust proxy", 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true); // mobil uygulama / curl
      if (env.corsOrigins.includes(origin)) return cb(null, true);
      if (!isProd) return cb(null, true);
      cb(new Error(`CORS reddedildi: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(morgan(isProd ? "combined" : "dev"));

// Kimlik: her istekte token varsa actor yüklenir
app.use(attachActor);

/* ------------------------------------------------------------------ sağlık */
app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("select 1");
    res.json({ ok: true, service: "medipol-mec-api", time: new Date().toISOString() });
  } catch {
    res.status(503).json({ ok: false, db: "down" });
  }
});

/* -------------------------------------------------------------------- API */
const api = express.Router();

// Halka açık başvuru formu için sıkı limit
const applyLimiter = rateLimit({
  windowMs: 60_000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMITED", message: "Çok fazla istek. Bir dakika sonra dene." } },
});

const loginLimiter = rateLimit({ windowMs: 60_000, limit: 10, standardHeaders: "draft-7", legacyHeaders: false });

api.use("/auth/login", loginLimiter);
api.use("/events/:id/registrations", applyLimiter);

api.use("/auth", authRouter);
api.use("/events", eventsRouter);
api.use("/tickets", ticketsRouter);
api.use("/posts", postsRouter);
api.use("/reels", reelsRouter);
api.use("/users", usersRouter);
api.use("/stats", statsRouter);
api.use("/drive", driveRouter);

app.use("/api", api);

/* ------------------------------------------------- statik medya (reels) */
const mediaRoot = path.resolve(env.storageDir);
fs.mkdirSync(mediaRoot, { recursive: true });
app.use(
  "/media",
  express.static(mediaRoot, {
    maxAge: "7d",
    setHeaders(res) {
      res.setHeader("Accept-Ranges", "bytes"); // video seek
    },
  })
);

/* ------------------------------------------------------------- 404 & hata */
app.use((_req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Uç nokta bulunamadı." } });
});

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof ApiError) {
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, details: err.details ?? undefined },
    });
  }
  if (err instanceof Error && err.name === "ZodError") {
    return res.status(422).json({
      error: { code: "VALIDATION_ERROR", message: "Gönderilen veri geçersiz.", details: err },
    });
  }
  const message = err instanceof Error ? err.message : String(err);
  console.error("[api] işlenmeyen hata:", message);
  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: isProd ? "Beklenmeyen bir hata oluştu." : message,
    },
  });
});

/* ------------------------------------------------------------------- boot */
const server = app.listen(env.port, () => {
  console.log(`[api] http://localhost:${env.port} (${env.nodeEnv})`);
  startWorker();

  if (env.drive.enabled) {
    schedulePeriodicSync().catch((e) => console.error("[drive] sync kuyruğu:", e));
    setInterval(() => {
      schedulePeriodicSync().catch(() => undefined);
    }, env.drive.pollIntervalMs);
  }
});

async function shutdown(signal: string) {
  console.log(`[api] ${signal} — kapatılıyor`);
  server.close(() => undefined);
  await pool.end().catch(() => undefined);
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

export default app;
