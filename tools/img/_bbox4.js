const sharp=require("sharp");
const SRC="C:/Users/Xaser/Downloads/Gemini_Generated_Image_ubdid4ubdid4ubdi.jfif";
(async()=>{
  const {data,info}=await sharp(SRC).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const W=info.width,H=info.height,ch=info.channels;
  const lum=(x,y)=>{const i=(y*W+x)*ch;return 0.299*data[i]+0.587*data[i+1]+0.114*data[i+2];};
  const firstDarkX=(y)=>{for(let x=0;x<W;x++) if(lum(x,y)<200) return x; return -1;};
  const firstDarkY=(x)=>{for(let y=0;y<H;y++) if(lum(x,y)<200) return y; return -1;};
  console.log("y=0 -> ilk koyu x:", firstDarkX(0));
  console.log("y=5 ->", firstDarkX(5), " y=20 ->", firstDarkX(20), " y=100 ->", firstDarkX(100), " y=200 ->", firstDarkX(200));
  console.log("x=0 -> ilk koyu y:", firstDarkY(0));
  console.log("x=5 ->", firstDarkY(5), " x=20 ->", firstDarkY(20), " x=100 ->", firstDarkY(100));
  // koselerdeki beyaz alan boyutu: kose bolgesinde beyaz oran
  let whiteInCorner=0,tot=0;
  for(let y=0;y<250;y++)for(let x=0;x<250;x++){tot++;if(lum(x,y)>235)whiteInCorner++;}
  console.log("sol-ust 250x250 beyaz oran:", (whiteInCorner/tot*100).toFixed(1)+"%");
})();
