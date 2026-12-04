const sharp=require("sharp"),fs=require("fs");
const p="C:/Users/Xaser/Documents/Medipolmec/medipolmec.com/assets/logo-icon-4096.png";
(async()=>{
  const b=await sharp(p).png({compressionLevel:9,palette:true,quality:100,effort:10}).toBuffer();
  fs.writeFileSync(p,b);
  console.log("4096 optimize:", Math.round(b.length/1024), "KB");
})();
