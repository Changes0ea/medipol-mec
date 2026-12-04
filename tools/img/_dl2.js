const fs=require("fs"),path=require("path"),https=require("https"),sharp=require("sharp");
const ROOT="C:/Users/Xaser/Documents/Medipolmec";
const IMG=path.join(ROOT,"medipolmec.com/assets/img");
const FETCH=path.join(ROOT,"tools/fetch");
const UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36";
function get(u,t=50000){return new Promise((res,rej)=>{const r=https.get(u,{headers:{"User-Agent":UA}},x=>{
 if(x.statusCode>=300&&x.statusCode<400&&x.headers.location){x.resume();return get(x.headers.location,t).then(res,rej);}
 if(x.statusCode!==200){x.resume();return rej(new Error("HTTP "+x.statusCode));}
 const c=[];x.on("data",d=>c.push(d));x.on("end",()=>res(Buffer.concat(c)));});r.on("error",rej);r.setTimeout(t,()=>r.destroy(new Error("timeout")));});}
const jobs=[
 {md:"ig-clevel25-reel.md", out:"ig-clevel-25", idx:0},
 {md:"ig-1b1n-konser.md", out:"ig-1b1n-konser", idx:0},
 {md:"ig-case-challenge.md", out:"ig-case-challenge", idx:0},
 {md:"ig-clevel25-konuklar.md", out:"ig-clevel-25-konuklar", idx:0}
];
(async()=>{
 for(const j of jobs){
  const f=path.join(FETCH,j.md);
  if(!fs.existsSync(f)){console.log("- yok:",j.md);continue;}
  const md=fs.readFileSync(f,"utf8");
  let m=[...md.matchAll(/!\[Image \d+:\s*(?:Photo|Video) by[^\]]*\]\((https:\/\/scontent[^)]+)\)/g)];
  if(!m.length) m=[...md.matchAll(/!\[Image \d+:[^\]]*\]\((https:\/\/scontent[^)]+)\)/g)].filter(x=>!/profile picture/i.test(x[0]));
  if(!m.length){console.log("- gorsel yok:",j.out);continue;}
  const pick=m[Math.min(j.idx,m.length-1)][1].replace(/&stp=[^&]*/,"");
  try{
    const buf=await get(pick);
    const info=await sharp(buf).metadata();
    const out=path.join(IMG,j.out+".jpg");
    await sharp(buf).resize(1400,null,{withoutEnlargement:true,kernel:"lanczos3"}).jpeg({quality:86,progressive:true,mozjpeg:true}).toFile(out);
    console.log("OK",j.out,info.width+"x"+info.height,"->",Math.round(fs.statSync(out).size/1024)+"KB");
  }catch(e){console.log("HATA",j.out,e.message);}
 }
})();
