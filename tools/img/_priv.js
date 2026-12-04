const sharp=require("sharp");
(async()=>{
  await sharp("C:/Users/Xaser/Documents/Medipolmec/medipolmec.com/assets/img/_src-priv.png")
    .resize(700,700,{kernel:"lanczos3"}).jpeg({quality:86,progressive:true,mozjpeg:true})
    .toFile("C:/Users/Xaser/Documents/Medipolmec/medipolmec.com/assets/img/mec-private-logo.jpg");
  console.log("mec-private-logo.jpg olusturuldu");
})();
