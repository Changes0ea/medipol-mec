const sharp=require("sharp"),fs=require("fs");
const ROOT="C:/Users/Xaser/Documents/Medipolmec";
const SITE=ROOT+"/medipolmec.com/assets";
const APP=ROOT+"/mec-app/assets";
const SRC=process.env.USERPROFILE+"/Downloads/privatemeclogo.jpeg";
(async()=>{
  // ana gorsel: squircle korunur, 900px
  const big=await sharp(SRC).resize(900,900,{kernel:"lanczos3"}).jpeg({quality:88,progressive:true,mozjpeg:true}).toBuffer();
  fs.writeFileSync(SITE+"/img/mec-private-logo.jpg",big);
  fs.writeFileSync(APP+"/images/mec-private-logo.jpg",big);
  console.log("mec-private-logo.jpg",Math.round(big.length/1024),"KB");
  // webp
  const w=await sharp(SRC).resize(600,600,{kernel:"lanczos3"}).webp({quality:90}).toBuffer();
  fs.writeFileSync(SITE+"/img/mec-private-logo.webp",w);
  console.log("webp",Math.round(w.length/1024),"KB");
  // 4K arsiv
  const k4=await sharp(SRC).resize(4096,4096,{kernel:"lanczos3"}).sharpen({sigma:.5,m1:.5,m2:1.6}).png({compressionLevel:9,palette:true,quality:100}).toBuffer();
  fs.writeFileSync(SITE+"/img/mec-private-logo-4k.png",k4);
  console.log("4k",Math.round(k4.length/1024),"KB");
})();
