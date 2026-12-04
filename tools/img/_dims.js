const sharp=require("sharp"),fs=require("fs"),path=require("path");
const IMG="C:/Users/Xaser/Documents/Medipolmec/medipolmec.com/assets/img";
(async()=>{
  for(const f of fs.readdirSync(IMG).filter(f=>f.startsWith("ig-"))){
    const m=await sharp(path.join(IMG,f)).metadata();
    console.log(f.padEnd(30), m.width+"x"+m.height, Math.round(fs.statSync(path.join(IMG,f)).size/1024)+"KB");
  }
})();
