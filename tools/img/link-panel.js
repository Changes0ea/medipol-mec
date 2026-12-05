// Site HTML dosyalarinda panel erisimini tek seferde, kontrollu sekilde kurar.
const fs = require("fs");
const path = require("path");

const DIR = "C:/Users/Xaser/Documents/Medipolmec/medipolmec.com";
const files = fs
  .readdirSync(DIR)
  .filter((f) => f.endsWith(".html") && f !== "ekip.html");

let changed = 0;

for (const file of files) {
  const p = path.join(DIR, file);
  let html = fs.readFileSync(p, "utf8");
  const before = html;

  // 1) Header nav: "Biletlerim" baglantisindan sonra "Panel"
  html = html.replace(
    /(<a href="bilet\.html">Biletlerim<\/a>)(\s*\n\s*)(<a class="nav__cta)/,
    '$1\n        <a href="admin/index.html">Panel</a>$2$3'
  );

  // 2) Footer "Operasyon" kolonu: kapanis </ul> oncesine panel girisi
  html = html.replace(
    /(<li><a href="bilet\.html">Biletlerim<\/a><\/li>)(\s*)<\/ul>/,
    '$1$2  <li><a href="admin/index.html">Personel paneli</a></li>$2</ul>'
  );

  // 3) Eski demo panel linklerini yeni panele cevir
  html = html.replace(/href="ekip\.html"/g, 'href="admin/index.html"');

  // 4) Eski etiketleri guncelle (yalnizca metin)
  html = html.replace(/İcra Ekibi paneli/g, "Personel paneli");

  if (html !== before) {
    fs.writeFileSync(p, html, "utf8");
    changed++;
    console.log("guncellendi:", file);
  }
}

console.log(`\n${changed} dosya guncellendi.`);
