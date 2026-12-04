const sharp=require("sharp");
const SRC="C:/Users/Xaser/Downloads/Gemini_Generated_Image_ubdid4ubdid4ubdi.jfif";
(async()=>{
  const {data,info}=await sharp(SRC).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const W=info.width,ch=info.channels;
  const px=(x,y)=>{const i=(y*W+x)*ch;return [data[i],data[i+1],data[i+2]];};
  console.log("y=0 satiri:");
  for(const x of [0,50,200,512,1024,1536,2000,2047]) console.log("  x="+x, px(x,0).join(","));
  console.log("x=0 kolonu:");
  for(const y of [0,50,200,512,1024,1536,2000,2047]) console.log("  y="+y, px(0,y).join(","));
  console.log("diyagonal (0,0)->(200,200):");
  for(const d of [0,10,30,60,100,150,200]) console.log("  "+d, px(d,d).join(","));
})();
