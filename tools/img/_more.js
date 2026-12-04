const fs=require("fs"),path=require("path"),https=require("https"),sharp=require("sharp");
const ROOT="C:/Users/Xaser/Documents/Medipolmec";
const IMG=path.join(ROOT,"medipolmec.com/assets/img");
const UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36";
function get(u,t=45000){return new Promise((res,rej)=>{const r=https.get(u,{headers:{"User-Agent":UA}},x=>{
 if(x.statusCode>=300&&x.statusCode<400&&x.headers.location){x.resume();return get(x.headers.location,t).then(res,rej);}
 if(x.statusCode!==200){x.resume();return rej(new Error("HTTP "+x.statusCode));}
 const c=[];x.on("data",d=>c.push(d));x.on("end",()=>res(Buffer.concat(c)));});r.on("error",rej);r.setTimeout(t,()=>r.destroy(new Error("timeout")));});}
const targets=[
 {file:"ig-1b1n.md", out:"ig-1b1n"},
 {file:"ig-pazarlama.md", out:"ig-pazarlama"}
];
(async()=>{
 for(const t of targets){
  const md=fs.readFileSync(path.join(ROOT,"tools/fetch",t.file),"utf8");
  const m=[...md.matchAll(/!\[Image \d+:\s*(?:Photo|Video) by[^\]]*\]\((https:\/\/scontent[^)]+)\)/g)];
  if(!m.length){console.log("-",t.out,"yok");continue;}
  const url=m[0][1].replace(/&stp=[^&]*/,"");
  try{
    const buf=await get(url);
    const info=await sharp(buf).metadata();
    if(info.width<700){console.log("kucuk:",t.out,info.width);}
    const out=path.join(IMG,t.out+".jpg");
    await sharp(buf).resize(1400,null,{withoutEnlargement:true,kernel:"lanczos3"}).jpeg({quality:86,progressive:true,mozjpeg:true}).toFile(out);
    console.log("OK",t.out,info.width+"x"+info.height,"->",Math.round(fs.statSync(out).size/1024)+"KB");
  }catch(e){console.log("HATA",t.out,e.message);}
 }
})();
