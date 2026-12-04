const sharp=require("sharp"),fs=require("fs"),path=require("path");
const SITE="C:/Users/Xaser/Documents/Medipolmec/medipolmec.com/assets";
(async()=>{
  const src=path.join(SITE,"logo-icon-4096.png");
  for(const s of [256,128]){
    const b=await sharp(src).resize(s,s,{kernel:"lanczos3"}).png({compressionLevel:9}).toBuffer();
    fs.writeFileSync(path.join(SITE,`logo-icon-${s}.png`),b);
    console.log(`logo-icon-${s}.png ${Math.round(b.length/1024)} KB`);
  }
  // web için hafif sürüm
  const w=await sharp(src).resize(512,512,{kernel:"lanczos3"}).webp({quality:92}).toBuffer();
  fs.writeFileSync(path.join(SITE,"logo-icon.webp"),w);
  console.log(`logo-icon.webp ${Math.round(w.length/1024)} KB`);
})();
