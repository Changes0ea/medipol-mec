/**
 * Logoyu KORUYARAK yalnızca dış beyaz zemini saydamlaştırır + 4K'ya yükseltir.
 * Yeniden çizim, kırpma, renk değişimi YOK.
 *
 * Yöntem: köşelerden başlayan flood-fill ile "dış beyaz" bölge bulunur;
 * logonun içindeki beyaz harfler bu bölgeye bağlı olmadığı için korunur.
 */
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const ROOT = path.resolve(__dirname, "..", "..");
const SITE = path.join(ROOT, "medipolmec.com", "assets");
const SRC = process.argv[2];
const OUT = process.argv[3] || path.join(SITE, "logo-icon-4096.png");

if (!SRC || !fs.existsSync(SRC)) {
  console.error("Kaynak yok:", SRC);
  process.exit(1);
}

(async () => {
  const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, ch = info.channels;
  const lum = (i) => 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];

  // dış beyaz maskesi (flood fill, 4 köşeden)
  const outside = new Uint8Array(W * H);
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const p = y * W + x;
    if (outside[p]) return;
    const i = p * ch;
    if (lum(i) < 232) return;
    outside[p] = 1;
    stack.push(p);
  };
  push(0, 0); push(W - 1, 0); push(0, H - 1); push(W - 1, H - 1);
  while (stack.length) {
    const p = stack.pop();
    const x = p % W, y = (p - x) / W;
    push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
  }

  let cleared = 0;
  for (let p = 0; p < W * H; p++) {
    if (outside[p]) { data[p * ch + 3] = 0; cleared++; }
  }
  console.log(`dış zemin saydamlaştırıldı: %${((cleared / (W * H)) * 100).toFixed(1)}`);

  // kenar yumuşatma: alfa kanalını hafifçe bulanıklaştır
  const rgba = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
  const base = await sharp(rgba).blur(0.6).toBuffer();

  fs.writeFileSync(path.join(SITE, "_logo-master.png"), base);

  const targets = [
    ["logo-icon-4096.png", 4096],
    ["logo-icon-1024.png", 1024],
    ["logo-icon-512.png", 512],
    ["logo-icon-256.png", 256],
    ["favicon-512.png", 512],
    ["apple-touch-icon.png", 180],
    ["favicon.png", 64],
  ];
  for (const [name, size] of targets) {
    const buf = await sharp(base)
      .resize(size, size, { kernel: "lanczos3", fit: "fill" })
      .sharpen({ sigma: 0.45, m1: 0.5, m2: 1.8 })
      .png({ compressionLevel: 9 })
      .toBuffer();
    fs.writeFileSync(path.join(SITE, name), buf);
    console.log(`  ${name} ${size}px ${Math.round(buf.length / 1024)} KB`);
  }

  const webp = await sharp(base).resize(512, 512, { kernel: "lanczos3" }).webp({ quality: 94 }).toBuffer();
  fs.writeFileSync(path.join(SITE, "logo-icon.webp"), webp);

  const APP = path.join(ROOT, "mec-app", "assets");
  if (fs.existsSync(APP)) {
    fs.writeFileSync(path.join(APP, "icon.png"), fs.readFileSync(path.join(SITE, "logo-icon-1024.png")));
    fs.writeFileSync(path.join(APP, "splash-icon.png"), fs.readFileSync(path.join(SITE, "logo-icon-1024.png")));
    fs.writeFileSync(
      path.join(APP, "android-icon-foreground.png"),
      await sharp(base).resize(432, 432, { kernel: "lanczos3" }).png().toBuffer()
    );
    fs.writeFileSync(
      path.join(APP, "favicon.png"),
      await sharp(base).resize(48, 48, { kernel: "lanczos3" }).png().toBuffer()
    );
    console.log("  mobil varlıklar güncellendi");
  }
})().catch((e) => { console.error("HATA:", e.message); process.exit(1); });
