/**
 * LinkedIn gönderilerinden gerçek görsel + açıklama indirir (jina reader üzerinden).
 */
const fs = require("fs");
const path = require("path");
const https = require("https");
const sharp = require("sharp");

const ROOT = path.resolve(__dirname, "..", "..");
const IMG = path.join(ROOT, "medipolmec.com", "assets", "img");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

const POSTS = [
  {
    slug: "li-kadin-zirvesi",
    url: "https://tr.linkedin.com/posts/kerimcangursoy_8-mart-d%C3%BCnya-kad%C4%B1nlar-g%C3%BCn%C3%BC-kapsam%C4%B1nda-medipol-activity-7436411749676908544-1nB7",
  },
  {
    slug: "li-direksiyon-sende",
    url: "https://tr.linkedin.com/posts/pinglobalgida_ceomuz-emre-sever-ve-d%C3%BCnyan%C4%B1n-ilk-ve-tek-activity-7460932051828035584-wSS4",
  },
];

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
  const manifest = [];
  for (const post of POSTS) {
    try {
      const text = (await get("https://r.jina.ai/" + post.url)).toString("utf8");
      fs.writeFileSync(path.join(__dirname, "..", "fetch", post.slug + ".md"), text, "utf8");

      const title = (text.match(/^Title:\s*(.+)$/m) || [])[1] || "";
      const caption = title.replace(/\s*\|\s*[^|]+$/, "").trim();

      // yüksek çözünürlüklü feed görseli
      const imgs = [...text.matchAll(/\((https:\/\/media\.licdn\.com\/dms\/image\/[^)]+)\)/g)]
        .map((m) => m[1])
        .filter((u) => /feedshare|company-background/.test(u));
      const pick =
        imgs.find((u) => /feedshare-image-high-res/.test(u)) ||
        imgs.find((u) => /feedshare-shrink_1280/.test(u)) ||
        imgs[0];
      if (!pick) { console.log("- görsel yok:", post.slug); continue; }

      const buf = await get(pick);
      const out = path.join(IMG, post.slug + ".jpg");
      await sharp(buf)
        .resize(1400, null, { withoutEnlargement: true, kernel: "lanczos3" })
        .jpeg({ quality: 85, progressive: true, mozjpeg: true })
        .toFile(out);
      console.log(`OK ${post.slug}.jpg ${Math.round(fs.statSync(out).size / 1024)} KB`);
      manifest.push({ slug: post.slug, file: post.slug + ".jpg", source: post.url, caption });
    } catch (e) {
      console.log(`HATA ${post.slug}: ${e.message}`);
    }
  }
  fs.writeFileSync(path.join(IMG, "_linkedin.json"), JSON.stringify(manifest, null, 2), "utf8");
})();
