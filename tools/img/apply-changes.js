const fs = require("fs");
const p = "C:/Users/Xaser/Documents/Medipolmec/medipolmec.com/js/data.js";
let s = fs.readFileSync(p, "utf8");

/* 1) MEC Private Founder Dinner etkinliğini ve blog kaydını kaldır */
const startMarker = '    {\n      id: "evt-10",';
const endMarker = '    {\n      id: "evt-11",';
const a = s.indexOf(startMarker);
const b = s.indexOf(endMarker);
if (a >= 0 && b > a) {
  s = s.slice(0, a) + s.slice(b);
  console.log("Founder Dinner etkinliği kaldırıldı.");
}

/* 2) C-LEVEL'26 → 800+ katılımcı */
s = s.replace(
  /(slug: "c-level-26"[\s\S]{0,900}?)seats: 600,\n      filled: 600,/,
  "$1seats: 800,\n      filled: 800,"
);
s = s.replace(
  /(slug: "c-level-26"[\s\S]{0,900}?)"600\+ öğrenci katılımı"/,
  '$1"800+ öğrenci katılımı"'
);
s = s.replace(
  /(slug: "c-level-26"[\s\S]{0,1200}?)50'den fazla marka stant açtı\./,
  "$1800'den fazla öğrenci katıldı, 50'den fazla marka stant açtı."
);
console.log("C-LEVEL'26 → 800+ katılımcı");

/* 3) Görselleri gerçek gönderilerle değiştir */
const covers = {
  "c-level-25": "ig-clevel-25-konuklar",
  "1b1n-bir-bilet-bir-nefes": "ig-1b1n-konser",
  "mec-talks-pazarlama-zirvesi": "li-expo26",
  "pin-drinks-case-challenge": "ig-case-challenge",
};
for (const [slug, img] of Object.entries(covers)) {
  const re = new RegExp(`(slug: "${slug}"[\\s\\S]{0,900}?cover: ")assets/img/[^"]+"`);
  s = s.replace(re, `$1assets/img/${img}.jpg"`);
}

/* Blog yazıları */
const postCovers = {
  "c-level-25-bes-lider": "ig-clevel-25-konuklar",
  "1b1n-bir-bilet-bir-nefes": "ig-1b1n-konser",
  "pazarlama-zirvesi-cmo-notlari": "li-expo26",
  "pin-drinks-case-challenge-sonuc": "ig-case-challenge",
};
for (const [slug, img] of Object.entries(postCovers)) {
  const re = new RegExp(`(slug: "${slug}"[\\s\\S]{0,900}?cover: ")assets/img/[^"]+"`);
  s = s.replace(re, `$1assets/img/${img}.jpg"`);
}

/* 4) C-LEVEL'25 ve pazarlama kaynak linklerini güncelle */
s = s.replace(
  'social: { platform: "instagram", url: "https://www.instagram.com/p/DgUkFurISQu/", handle: "@medipolmec" },\n      cover: "assets/img/ig-clevel-25-konuklar.jpg"',
  'social: { platform: "instagram", url: "https://www.instagram.com/p/DSSmTebjBmv/", handle: "@medipolmec" },\n      cover: "assets/img/ig-clevel-25-konuklar.jpg"'
);
s = s.replace(
  'social: { platform: "instagram", url: "https://www.instagram.com/p/DgLVXojoghR/", handle: "@medipolmec" },\n      cover: "assets/img/li-expo26.jpg"',
  'social: { platform: "linkedin", url: "https://tr.linkedin.com/posts/melisa-buldu-a5613b20a_mec-talks-expo26-22-nisanda-medipol-university-activity-7454970572339331073-IVj2", handle: "MEC Talks EXPO\'26" },\n      cover: "assets/img/li-expo26.jpg"'
);
s = s.replace(
  'social: { platform: "instagram", url: "https://www.instagram.com/p/DgLVXojoghR/", handle: "@medipolmec" },\n      cover: "assets/img/ig-case-challenge.jpg"',
  'social: { platform: "instagram", url: "https://www.instagram.com/p/DRu1JPHDIR9/", handle: "@medipolmec" },\n      cover: "assets/img/ig-case-challenge.jpg"'
);
s = s.replace(
  'social: { platform: "instagram", url: "https://www.instagram.com/p/DEumXDmMU6o/", handle: "@medipolmec" },\n      cover: "assets/img/ig-1b1n-konser.jpg"',
  'social: { platform: "instagram", url: "https://www.instagram.com/p/DXjMFN9Dga7/", handle: "@1b1nbagiskonseri" },\n      cover: "assets/img/ig-1b1n-konser.jpg"'
);

/* 5) Etkinlik sayısını güncelle (11 → 10) */
s = s.replace(/seats: 12,\n      filled: 9,\n      price: "Private",\n      private: true,\n      featured: true,\n    \},\n/, "");

fs.writeFileSync(p, s, "utf8");
console.log("data.js güncellendi.");
