const fs=require("fs"),path=require("path"),https=require("https"),sharp=require("sharp");
const ROOT="C:/Users/Xaser/Documents/Medipolmec";
const IMG=path.join(ROOT,"medipolmec.com/assets/img");
const UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36";
function get(u,t=50000){return new Promise((res,rej)=>{const r=https.get(u,{headers:{"User-Agent":UA}},x=>{
 if(x.statusCode>=300&&x.statusCode<400&&x.headers.location){x.resume();return get(x.headers.location,t).then(res,rej);}
 if(x.statusCode!==200){x.resume();return rej(new Error("HTTP "+x.statusCode));}
 const c=[];x.on("data",d=>c.push(d));x.on("end",()=>res(Buffer.concat(c)));});r.on("error",rej);r.setTimeout(t,()=>r.destroy(new Error("timeout")));});}
(async()=>{
 const md=fs.readFileSync(path.join(ROOT,"tools/fetch/ig-expo26.md"),"utf8");
 // kendi gonderisi: "Photo by" etiketli, profil avatarini atla
 const own=[...md.matchAll(/!\[Image \d+:\s*(?:Photo|Video) by[^\]]*\]\((https:\/\/scontent[^)]+)\)/g)].map(x=>x[1]);
 const all=[...md.matchAll(/!\[Image \d+:[^\]]*\]\((https:\/\/scontent[^)]+)\)/g)].map(x=>x[1]).filter(u=>!/s150x150/.test(u));
 const pick=(own[0]||all[0]||"").replace(/&stp=[^&]*/,"");
 if(!pick){console.log("yok");return;}
 const buf=await get(pick);
 const info=await sharp(buf).metadata();
 await sharp(buf).resize(1400,null,{withoutEnlargement:true,kernel:"lanczos3"}).jpeg({quality:86,progressive:true,mozjpeg:true}).toFile(path.join(IMG,"ig-expo26.jpg"));
 console.log("OK ig-expo26",info.width+"x"+info.height,Math.round(fs.statSync(path.join(IMG,"ig-expo26.jpg")).size/1024)+"KB");
})();
