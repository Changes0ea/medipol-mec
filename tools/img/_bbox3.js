const sharp=require("sharp");
const SRC="C:/Users/Xaser/Downloads/Gemini_Generated_Image_ubdid4ubdid4ubdi.jfif";
(async()=>{
  const {data,info}=await sharp(SRC).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const W=info.width,H=info.height,ch=info.channels;
  const lum=(x,y)=>{const i=(y*W+x)*ch;return 0.299*data[i]+0.587*data[i+1]+0.114*data[i+2];};
  const colC=new Array(W).fill(0), rowC=new Array(H).fill(0);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(lum(x,y)<170){colC[x]++;rowC[y]++;}}
  const tC=H*0.05, tR=W*0.05;
  let x0=0;while(x0<W&&colC[x0]<tC)x0++;
  let x1=W-1;while(x1>0&&colC[x1]<tC)x1--;
  let y0=0;while(y0<H&&rowC[y0]<tR)y0++;
  let y1=H-1;while(y1>0&&rowC[y1]<tR)y1--;
  console.log(`koyu bbox: x ${x0}..${x1} (${x1-x0+1})  y ${y0}..${y1} (${y1-y0+1})`);
  console.log(`bosluk: sol ${x0} sag ${W-1-x1} ust ${y0} alt ${H-1-y1}`);
})();
