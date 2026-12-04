const fs=require("fs"),path=require("path"),https=require("https"),sharp=require("sharp");
const ROOT="C:/Users/Xaser/Documents/Medipolmec";
const IMG=path.join(ROOT,"medipolmec.com/assets/img");
const FETCH=path.join(ROOT,"tools/fetch");
const UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36";
function get(u,t=50000){return new Promise((res,rej)=>{const r=https.get(u,{headers:{"User-Agent":UA}},x=>{
 if(x.statusCode>=300&&x.statusCode<400&&x.headers.location){x.resume();return get(x.headers.location,t).then(res,rej);}
 if(x.statusCode!==200){x.resume();return rej(new Error("HTTP "+x.statusCode));}
 const c=[];x.on("data",d=>c.push(d));x.on("end",()=>res(Buffer.concat(c)));});r.on("error",rej);r.setTimeout(t,()=>r.destroy(new Error("timeout")));});}
(async()=>{
 // LinkedIn EXPO'26: yuksek cozunurluklu feed gorseli
 const md=fs.readFileSync(path.join(FETCH,"li-expo26.md"),"utf8");
 const m=[...md.matchAll(/\((https:\/\/media\.licdn\.com\/dms\/image\/[^)]+feedshare-image-high-res[^)]*)\)/g)];
 if(m.length){
   const url=m[0][1];
   const buf=await get(url);
   const info=await sharp(buf).metadata();
   await sharp(buf).resize(1400,null,{withoutEnlargement:true,kernel:"lanczos3"}).jpeg({quality:86,progressive:true,mozjpeg:true}).toFile(path.join(IMG,"li-expo26.jpg"));
   console.log("OK li-expo26",info.width+"x"+info.height,Math.round(fs.statSync(path.join(IMG,"li-expo26.jpg")).size/1024)+"KB");
 } else console.log("li-expo26 gorsel yok");
})();
