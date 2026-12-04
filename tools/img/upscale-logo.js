/**
 * Verilen logo dosyasını KORUYARAK 4K'ya yükseltir.
 * Yeniden çizim yok, kırpma yok, renk değişimi yok — yalnızca yüksek kaliteli
 * upscale (Lanczos3) + hafif unsharp mask.
 */
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const ROOT = path.resolve(__dirname, "..", "..");
const SITE = path.join(ROOT, "medipolmec.com", "assets");
const SRC = process.argv[2];

if (!SRC || !fs.existsSync(SRC)) {
  console.error("Kaynak bulunamadı:", SRC);
  process.exit(1);
}

const targets = [
  { name: "logo-icon-4096.png", size: 4096 },
  { name: "logo-icon-1024.png", size: 1024 },
  { name: "favicon-512.png", size: 512 },
  { name: "apple-touch-icon.png", size: 180 },
  { name: "favicon.png", size: 64 },
];

(async () => {
  const meta = await sharp(SRC).metadata();
  console.log(`Kaynak: ${path.basename(SRC)} ${meta.width}x${meta.height} ${meta.format}`);

  for (const t of targets) {
    const buf = await sharp(SRC)
      .resize(t.size, t.size, { kernel: "lanczos3", fit: "fill" })
      .sharpen({ sigma: t.size >= 2048 ? 0.6 : 0.4, m1: 0.6, m2: 2 })
      .png({ compressionLevel: 9, adaptiveFiltering: true, palette: false })
      .toBuffer();
    fs.writeFileSync(path.join(SITE, t.name), buf);
    console.log(`  ${t.name}  ${t.size}px  ${Math.round(buf.length / 1024)} KB`);
  }

  // Uygulama ikonu ve splash — birebir aynı görsel
  const APP = path.join(ROOT, "mec-app", "assets");
  if (fs.existsSync(APP)) {
    const iconBuf = await sharp(SRC)
      .resize(1024, 1024, { kernel: "lanczos3" })
      .sharpen({ sigma: 0.4 })
      .png({ compressionLevel: 9 })
      .toBuffer();
    fs.writeFileSync(path.join(APP, "icon.png"), iconBuf);
    fs.writeFileSync(path.join(APP, "splash-icon.png"), iconBuf);
    const fg = await sharp(SRC).resize(432, 432, { kernel: "lanczos3" }).png().toBuffer();
    fs.writeFileSync(path.join(APP, "android-icon-foreground.png"), fg);
    const fav = await sharp(SRC).resize(48, 48, { kernel: "lanczos3" }).png().toBuffer();
    fs.writeFileSync(path.join(APP, "favicon.png"), fav);
    console.log("  mobil varlıklar güncellendi (aynı görsel)");
  }
})().catch((e) => {
  console.error("HATA:", e.message);
  process.exit(1);
});
