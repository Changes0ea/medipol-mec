const https=require("https");
const base="http://localhost:4000";
(async()=>{
  // Icra ekibi token
  const login=await fetch(base+"/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({email:"icra@medipolmec.com",password:"MecDemo!2026"})}).then(r=>r.json());
  // Yeni bilet uret
  const ev=await fetch(base+"/api/events").then(r=>r.json());
  const reg=await fetch(base+"/api/events/"+ev.data[0].id+"/registrations",{method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({fullName:"Mobil QR Test",email:"mobilqr@medipol.edu.tr",phone:"05551112233",
      studentNo:"2024"+(Math.floor(Math.random()*90000)+10000),department:"İşletme",kvkk:true})}).then(r=>r.json());
  console.log("ticket:",reg.data.ticketCode);
  // API ile dogrula
  const v=await fetch(base+"/api/tickets/verify",{method:"POST",
    headers:{"Content-Type":"application/json",Authorization:"Bearer "+login.token},
    body:JSON.stringify({code:reg.data.ticketCode})}).then(r=>r.json());
  console.log("verify:",JSON.stringify(v).slice(0,300));
})();
