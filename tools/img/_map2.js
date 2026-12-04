const fs=require("fs");
const p="C:/Users/Xaser/Documents/Medipolmec/medipolmec.com/js/data.js";
let s=fs.readFileSync(p,"utf8");
const swaps={
 "1b1n-bir-bilet-bir-nefes":"ig-1b1n",
 "mec-talks-pazarlama-zirvesi":"ig-pazarlama",
 "pin-drinks-case-challenge":"ig-pazarlama"
};
for(const [slug,img] of Object.entries(swaps)){
  const re=new RegExp(`(slug: "${slug}"[\\s\\S]{0,700}?cover: ")assets/img/[^"]+"`);
  s=s.replace(re,`$1assets/img/${img}.jpg"`);
}
const postSwaps={
 "1b1n-bir-bilet-bir-nefes":"ig-1b1n",
 "pazarlama-zirvesi-cmo-notlari":"ig-pazarlama",
 "pin-drinks-case-challenge-sonuc":"ig-pazarlama"
};
for(const [slug,img] of Object.entries(postSwaps)){
  const re=new RegExp(`(slug: "${slug}"[\\s\\S]{0,800}?cover: ")assets/img/[^"]+"`);
  s=s.replace(re,`$1assets/img/${img}.jpg"`);
}
fs.writeFileSync(p,s,"utf8");
console.log("done");
