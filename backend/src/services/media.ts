import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import ffmpegStatic from "ffmpeg-static";
import ffprobeStatic from "ffprobe-static";
import { env } from "../env";

const FFMPEG = env.media.ffmpegPath || (ffmpegStatic as unknown as string);
const FFPROBE = (ffprobeStatic as unknown as { path: string }).path;

export type ProbeResult = {
  durationMs: number;
  width: number;
  height: number;
  bitrate: number;
  codec: string;
  hasAudio: boolean;
};

function run(bin: string, args: string[]): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { windowsHide: true });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(`${path.basename(bin)} çıkış kodu ${code}: ${stderr.slice(-800)}`));
    });
  });
}

/** Video meta verisi (süre, çözünürlük). */
export async function probe(filePath: string): Promise<ProbeResult> {
  const { stdout } = await run(FFPROBE, [
    "-v",
    "quiet",
    "-print_format",
    "json",
    "-show_format",
    "-show_streams",
    filePath,
  ]);

  const parsed = JSON.parse(stdout) as {
    format?: { duration?: string; bit_rate?: string };
    streams?: Array<{
      codec_type?: string;
      codec_name?: string;
      width?: number;
      height?: number;
      duration?: string;
    }>;
  };

  const video = parsed.streams?.find((s) => s.codec_type === "video");
  const audio = parsed.streams?.find((s) => s.codec_type === "audio");
  const durationSec = Number(parsed.format?.duration ?? video?.duration ?? 0);

  return {
    durationMs: Math.round(durationSec * 1000),
    width: Number(video?.width ?? 0),
    height: Number(video?.height ?? 0),
    bitrate: Number(parsed.format?.bit_rate ?? 0),
    codec: String(video?.codec_name ?? "unknown"),
    hasAudio: !!audio,
  };
}

/**
 * Reels için optimize eder:
 *  - 9:16 (720x1280) kutuya "cover" kırpma, dikeyde ortalanmış
 *  - H.264 High, CRF 23, faststart (mobilde anında oynar)
 *  - ses varsa AAC 128k, yoksa sessiz
 *  - süre REEL_MAX_SEC ile sınırlanır
 */
export async function transcodeForReels(
  inputPath: string,
  outputPath: string,
  meta: ProbeResult
): Promise<{ width: number; height: number }> {
  const w = env.media.targetWidth;
  const h = env.media.targetHeight;
  const maxSec = env.media.maxDurationSec;

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  const vf =
    `scale=${w}:${h}:force_original_aspect_ratio=increase,` +
    `crop=${w}:${h},` +
    `setsar=1,fps=30`;

  const args = [
    "-y",
    "-i",
    inputPath,
    "-t",
    String(maxSec),
    "-vf",
    vf,
    "-c:v",
    "libx264",
    "-profile:v",
    "high",
    "-crf",
    "23",
    "-preset",
    "medium",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
  ];

  if (meta.hasAudio) {
    args.push("-c:a", "aac", "-b:a", "128k", "-ac", "2", "-ar", "44100");
  } else {
    args.push("-an");
  }

  args.push(outputPath);
  await run(FFMPEG, args);

  const out = await probe(outputPath);
  return { width: out.width, height: out.height };
}

/** Kapak görseli (poster) üretir; 3. saniyeden kare alır. */
export async function extractPoster(
  inputPath: string,
  outputPath: string,
  atSecond = 3
): Promise<void> {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  await run(FFMPEG, [
    "-y",
    "-ss",
    String(atSecond),
    "-i",
    inputPath,
    "-frames:v",
    "1",
    "-vf",
    `scale=${env.media.targetWidth}:-2`,
    "-q:v",
    "3",
    outputPath,
  ]);
}

/** Yerel depolama: var/media/<kind>/<file>. S3 kullanılıyorsa buraya adapter yazılır. */
export function localPaths(key: string) {
  const abs = path.resolve(env.storageDir, key);
  const url = `${env.mediaBaseUrl.replace(/\/$/, "")}/${key.replace(/\\/g, "/")}`;
  return { abs, url };
}

export function publicUrl(key: string) {
  return `${env.mediaBaseUrl.replace(/\/$/, "")}/${key.replace(/\\/g, "/")}`;
}
