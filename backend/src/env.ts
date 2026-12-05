import "dotenv/config";

function required(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (!v) throw new Error(`Eksik ortam değişkeni: ${name}`);
  return v;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required(
    "DATABASE_URL",
    "postgres://postgres:postgres@localhost:5432/medipolmec"
  ),
  jwtSecret: required("JWT_SECRET", "dev-only-change-me"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  ticketSecret: required("TICKET_SECRET", "dev-ticket-secret-change-me"),

  corsOrigins: (process.env.CORS_ORIGINS ?? "http://localhost:8080,http://localhost:8110")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),

  storageDriver: (process.env.STORAGE_DRIVER ?? "local") as "local" | "s3",
  storageDir: process.env.STORAGE_DIR ?? "var/media",
  publicBaseUrl: process.env.PUBLIC_BASE_URL ?? "http://localhost:4000",
  mediaBaseUrl: process.env.MEDIA_BASE_URL ?? "http://localhost:4000/media",

  drive: {
    enabled: process.env.DRIVE_ENABLED === "true",
    // Servis hesabı: dosyayı JSON olarak ya da yol olarak ver
    serviceAccountJson: process.env.GOOGLE_SERVICE_ACCOUNT_JSON,
    serviceAccountFile: process.env.GOOGLE_SERVICE_ACCOUNT_FILE,
    folderId: process.env.DRIVE_FOLDER_ID ?? "",
    folderLabel: process.env.DRIVE_FOLDER_LABEL ?? "MEC Reels",
    // Değişiklik bildirimi (webhook) için genel URL
    webhookUrl: process.env.DRIVE_WEBHOOK_URL ?? "",
    webhookToken: process.env.DRIVE_WEBHOOK_TOKEN ?? "",
    pollIntervalMs: Number(process.env.DRIVE_POLL_MS ?? 5 * 60 * 1000),
  },

  media: {
    targetWidth: Number(process.env.REEL_WIDTH ?? 720),
    targetHeight: Number(process.env.REEL_HEIGHT ?? 1280),
    maxDurationSec: Number(process.env.REEL_MAX_SEC ?? 90),
    autoPublish: process.env.REEL_AUTO_PUBLISH === "true",
    ffmpegPath: (process.env.FFMPEG_PATH ?? "").trim(),
  },
};

export const isProd = env.nodeEnv === "production";
