const sharp=require("sharp");
const SRC="C:/Users/Xaser/Downloads/Gemini_Generated_Image_ubdid4ubdid4ubdi.jfif";
(async()=>{
  const {data,info}=await sharp(SRC).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const W=info.width,H=info.height,ch=info.channels;
  const isWhite=(x,y)=>{const i=(y*W+x)*ch;return data[i]>242&&data[i+1]>242&&data[i+2]>242;};
  // satır/kolon profili: beyaz olmayan pikseller
  let minX=W,minY=H,maxX=-1,maxY=-1;
  const step=2;
  for(let y=0;y<H;y+=step)for(let x=0;x<W;x+=step){
    if(!isWhite(x,y)){if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;}
  }
  console.log("squircle bbox:",minX,minY,maxX,maxY,"=>",maxX-minX+1,"x",maxY-minY+1);
  console.log("boyut:",W,"x",H);
})();
