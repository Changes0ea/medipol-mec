const fs=require("fs");
const p="C:/Users/Xaser/Documents/Medipolmec/medipolmec.com/js/data.js";
let s=fs.readFileSync(p,"utf8");
// önce hepsini nötrle
s=s.replace(/cover: "assets\/img\/ig-[a-z0-9-]+\.jpg"/g,'cover: "assets/img/ig-c-level-26.jpg"');

// etkinlik slug -> görsel
const map={
 "c-level-25":"ig-c-level-26",
 "liderlikte-ve-ekonomide-kadin":"ig-kadin-zirvesi",
 "mec-talks-pazarlama-zirvesi":"ig-c-level-26-konu",
 "1b1n-bir-bilet-bir-nefes":"ig-final-haftasi",
 "engelsizfest":"ig-engelsizfest",
 "direksiyon-sende":"li-direksiyon-sende",
 "pin-drinks-case-challenge":"ig-c-level-26-konu",
 "nescafe-talks":"ig-mec-uyelik",
 "yardimhane-bayramlik":"ig-engelsizfest",
 "private-founder-dinner":"mec-private-story",
 "c-level-27":"ig-c-level-26"
};
for(const [slug,img] of Object.entries(map)){
  const re=new RegExp(`(slug: "${slug}"[\\s\\S]{0,600}?cover: ")assets/img/[^"]+"`);
  s=s.replace(re,`$1assets/img/${img}.jpg"`);
}
// blog yazıları: eventSlug ile aynı görseli kullan
const postMap={
 "c-level-25-bes-lider":"ig-c-level-26",
 "liderlikte-ve-ekonomide-kadin-notlari":"ig-kadin-zirvesi",
 "pazarlama-zirvesi-cmo-notlari":"ig-c-level-26-konu",
 "1b1n-bir-bilet-bir-nefes":"ig-final-haftasi",
 "engelsizfest-ureten-eller":"ig-engelsizfest",
 "direksiyon-sende-yapilmayani-yap":"li-direksiyon-sende",
 "pin-drinks-case-challenge-sonuc":"ig-c-level-26-konu",
 "yardimhane-saha-notlari":"ig-engelsizfest"
};
for(const [slug,img] of Object.entries(postMap)){
  const re=new RegExp(`(slug: "${slug}"[\\s\\S]{0,700}?cover: ")assets/img/[^"]+"`);
  s=s.replace(re,`$1assets/img/${img}.jpg"`);
}
fs.writeFileSync(p,s,"utf8");
console.log("guncellendi");
