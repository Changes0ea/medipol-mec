/**
 * @medipolmec Instagram gönderilerinden gerçek görsel + açıklama indirir.
 * Jina Reader üzerinden gönderi sayfası metni alınır, ilk fotoğraf indirilir.
 */
const fs = require("fs");
const path = require("path");
const https = require("https");
const sharp = require("sharp");

const ROOT = path.resolve(__dirname, "..", "..");
const IMG = path.join(ROOT, "medipolmec.com", "assets", "img");
const FETCH = path.join(__dirname, "..", "fetch");

const POSTS = [
  { slug: "ig-c-level-26", url: "https://www.instagram.com/p/DgUkFurISQu/" },
  { slug: "ig-c-level-26-konu", url: "https://www.instagram.com/p/DgLVXojoghR/" },
  { slug: "ig-kadin-zirvesi", url: "https://www.instagram.com/p/DWD9hNxDEib/" },
  { slug: "ig-kadin-cananal", url: "https://www.instagram.com/reel/DWPBYAVDJgW/" },
  { slug: "ig-direksiyon", url: "https://www.instagram.com/reel/ChrezWUpxtg/" },
  { slug: "ig-engelsizfest", url: "https://www.instagram.com/p/DYFBITdDAJx/" },
  { slug: "ig-final-haftasi", url: "https://www.instagram.com/p/DEumXDmMU6o/" },
  { slug: "ig-mec-uyelik", url: "https://www.instagram.com/reel/CMu1SF5hJpN/" },
];

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

function get(url, timeout = 45000) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { "User-Agent": UA, Accept: "*/*" } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return get(res.headers.location, timeout).then(resolve, reject);
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error("HTTP " + res.statusCode));
      }
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve(Buffer.concat(chunks)));
    });
    req.on("error", reject);
    req.setTimeout(timeout, () => req.destroy(new Error("timeout")));
  });
}

(async () => {
  if (!fs.existsSync(IMG)) fs.mkdirSync(IMG, { recursive: true });
  fs.mkdirSync(FETCH, { recursive: true });

  const manifest = [];

  for (const post of POSTS) {
    try {
      const raw = await get("https://r.jina.ai/" + post.url);
      const text = raw.toString("utf8");
      fs.writeFileSync(path.join(FETCH, post.slug + ".md"), text, "utf8");

      const titleMatch = text.match(/^Title:\s*(.+)$/m);
      const caption = titleMatch
        ? titleMatch[1].replace(/^.*?\bon Instagram:\s*"?/, "").replace(/"?\s*$/, "").replace(/\\n/g, " ").trim()
        : "";

      // postun kendi görseli: "Photo by" / "Video by" etiketli ilk görsel
      const own = [...text.matchAll(/!\[Image \d+:\s*(Photo|Video) by[^\]]*\]\((https:\/\/scontent[^)]+)\)/g)];
      let imgUrl = own.length ? own[0][2] : null;
      if (!imgUrl) {
        const any = [...text.matchAll(/!\[Image \d+:[^\]]*\]\((https:\/\/scontent[^)]+)\)/g)];
        imgUrl = any.length ? any[1] ? any[1][1] : any[0][1] : null;
      }
      if (!imgUrl) {
        console.log(`- ${post.slug}: görsel bulunamadı`);
        continue;
      }

      const buf = await get(imgUrl);
      const out = path.join(IMG, post.slug + ".jpg");
      await sharp(buf)
        .resize(1400, null, { withoutEnlargement: true, kernel: "lanczos3" })
        .jpeg({ quality: 84, progressive: true, mozjpeg: true })
        .toFile(out);
      const kb = Math.round(fs.statSync(out).size / 1024);
      console.log(`OK ${post.slug}.jpg  ${kb} KB  "${caption.slice(0, 60)}…"`);
      manifest.push({ slug: post.slug, file: post.slug + ".jpg", source: post.url, caption });
    } catch (e) {
      console.log(`HATA ${post.slug}: ${e.message}`);
    }
  }

  fs.writeFileSync(path.join(IMG, "_sosyal-medya.json"), JSON.stringify(manifest, null, 2), "utf8");
  console.log(`\n${manifest.length} görsel indirildi.`);
})();
