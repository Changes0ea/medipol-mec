const sharp=require("sharp");
const SRC="C:/Users/Xaser/Downloads/Gemini_Generated_Image_ubdid4ubdid4ubdi.jfif";
(async()=>{
  const {data,info}=await sharp(SRC).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const W=info.width,H=info.height,ch=info.channels;
  const nonWhite=(x,y)=>{const i=(y*W+x)*ch;return !(data[i]>235&&data[i+1]>235&&data[i+2]>235);};
  const colCount=new Array(W).fill(0), rowCount=new Array(H).fill(0);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(nonWhite(x,y)){colCount[x]++;rowCount[y]++;}}
  const thC=Math.max(20,H*0.02), thR=Math.max(20,W*0.02);
  let x0=0;while(x0<W&&colCount[x0]<thC)x0++;
  let x1=W-1;while(x1>0&&colCount[x1]<thC)x1--;
  let y0=0;while(y0<H&&rowCount[y0]<thR)y0++;
  let y1=H-1;while(y1>0&&rowCount[y1]<thR)y1--;
  console.log(`bbox x:${x0}..${x1} (${x1-x0+1})  y:${y0}..${y1} (${y1-y0+1})`);
  console.log(`kenar boşluk: sol ${x0} sağ ${W-1-x1} üst ${y0} alt ${H-1-y1}`);
})();
