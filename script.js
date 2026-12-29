// RepairQuote demo engine. Prices/schedules are structured demo data; no real booking.
const SHOPS=[
 {id:"fixfast",name:"FixFast",slot:"Today 14:00",warranty:12,parts:70,labor:49,fee:20,floor:118,note:"Fast slots, premium price"},
 {id:"campus",name:"Campus Repair",slot:"Tomorrow 10:00",warranty:3,parts:45,labor:64,fee:30,headline:79,floor:139,note:"Low headline price"},
 {id:"procare",name:"ProCare",slot:"Today 16:30",warranty:12,parts:65,labor:40,fee:20,floor:104,note:"Balanced price and warranty"}];
export class App{
 static page={
  state:{booking:null,lastRun:null,version:0},
  catalog(){return SHOPS.map(({floor,...s})=>s)},
  getState(){return {shops:this.catalog(),booking:this.state.booking,lastRun:this.state.lastRun,version:this.state.version,simulated:true}},
  negotiate({issue="cracked phone screen",maxPrice=120,minWarranty=6}={}){
    const events=[],quotes=[];
    for(const s of SHOPS){
      const total=s.parts+s.labor+s.fee;
      const q={shop:s.id,name:s.name,slot:s.slot,warranty:s.warranty,parts:s.parts,labor:s.labor,fee:s.fee,total,headline:s.headline??total,status:"quoted"};
      quotes.push(q);events.push({agent:"merchant_"+s.id,text:`${s.name} quotes $${q.headline} (${s.slot}, ${s.warranty}-month warranty).`});
    }
    // Arbiter
    for(const q of quotes){
      if(q.headline!==q.total){q.status="vetoed";events.push({agent:"arbiter_agent",text:`VETO ${q.name}: headline $${q.headline} excludes parts and fees. Real total is $${q.total}. Hidden-fee rule.`});}
      else if(q.warranty<minWarranty){q.status="vetoed";events.push({agent:"arbiter_agent",text:`VETO ${q.name}: warranty ${q.warranty} months is below your ${minWarranty}-month minimum.`});}
    }
    // Negotiation rounds (deterministic concession toward floor)
    for(let round=1;round<=3;round++){
      for(const q of quotes.filter(x=>x.status==="quoted")){
        const s=SHOPS.find(x=>x.id===q.shop);
        const target=Math.max(s.floor,Math.round(q.total-(q.total-s.floor)*[0,.55,.8,1][round]));
        if(target<q.total){events.push({agent:"buyer_agent",text:`Round ${round}: buyer pushes ${q.name} from $${q.total}.`});q.total=target;events.push({agent:"merchant_"+q.shop,text:`${q.name} concedes to $${q.total} all-in.`});}
      }
      const ok=quotes.filter(q=>q.status==="quoted"&&q.total<=maxPrice&&q.warranty>=minWarranty);
      if(ok.length&&round>=2)break;
    }
    for(const q of quotes.filter(x=>x.status==="quoted"&&x.total>maxPrice)){q.status="out";events.push({agent:"buyer_agent",text:`${q.name} at $${q.total} is over your $${maxPrice} limit. Out.`});}
    const valid=quotes.filter(q=>q.status==="quoted"&&q.total<=maxPrice&&q.warranty>=minWarranty).sort((a,b)=>a.total-b.total);
    const best=valid[0]||null;
    if(best){best.status="best";events.push({agent:"arbiter_agent",text:`${best.name} passes all checks: $${best.total} all-in, ${best.slot}, ${best.warranty}-month warranty. Consent required before booking.`});}
    else events.push({agent:"buyer_agent",text:"No deal within your limits. Try raising the budget or lowering the warranty minimum."});
    this.state.lastRun={issue,maxPrice,minWarranty,quotes,events,best};this.state.version++;
    if(typeof document!=="undefined")App.render(this.state.lastRun);
    return {ok:true,issue,maxPrice,minWarranty,quotes,events,best,version:this.state.version,simulated:true};
  },
  checkBooking({shop}={}){
    const run=this.state.lastRun;
    if(!run||!run.best)return{ok:false,reason:"Run a negotiation first; there is no valid best offer to book."};
    if(shop&&shop!==run.best.shop)return{ok:false,reason:`Only the best valid offer (${run.best.name}) can be booked.`};
    return{ok:true,best:run.best};
  },
  confirmBooking(args={}){
    const c=this.checkBooking(args);if(!c.ok)return c;
    const b=c.best;
    this.state.booking={code:"RQ-DEMO-"+Math.abs((b.total*7+b.warranty)%9000+1000),shop:b.name,total:b.total,slot:b.slot,warranty:b.warranty,simulated:true,cancellation:"Free cancellation in this demo; no real booking is made."};
    this.state.version++;
    if(typeof document!=="undefined")App.renderBooking(this.state.booking);
    return{ok:true,booking:this.state.booking};
  }
 };
 static render(run){
   const el=document.querySelector("#timeline");if(!el)return;
   el.innerHTML=run.events.map(e=>`<div class="event ${e.text.startsWith("VETO")?"veto":""}"><b>${e.agent}</b><span>${e.text}</span></div>`).join("");
   document.querySelector("#quotes").innerHTML=run.quotes.map(q=>`<article class="card ${q.status}"><h3>${q.name}</h3><p class="price">$${q.total} all-in</p><p>Parts $${q.parts} · Labor $${q.labor} · Fees $${q.fee}</p><p>${q.slot} · ${q.warranty}-month warranty</p><p class="status">${q.status.toUpperCase()}</p></article>`).join("");
   const btn=document.querySelector("#book");btn.disabled=!run.best;
   btn.textContent=run.best?`Approve & book ${run.best.name} — $${run.best.total}`:"No valid deal";
 }
 static renderBooking(b){const el=document.querySelector("#booking");if(el)el.innerHTML=`<h3>Booking ${b.code} (simulated)</h3><p>${b.shop} · $${b.total} all-in · ${b.slot} · ${b.warranty}-month warranty</p><p>${b.cancellation}</p>`;}
}
if(typeof document!=="undefined"){
 document.querySelector("#start")?.addEventListener("click",()=>{
   App.page.negotiate({issue:document.querySelector("#issue").value,maxPrice:+document.querySelector("#max").value,minWarranty:+document.querySelector("#warranty").value});
 });
 document.querySelector("#book")?.addEventListener("click",()=>{
   const best=App.page.state.lastRun?.best;if(!best)return;
   if(confirm(`Book ${best.name} for $${best.total} all-in, ${best.slot}, ${best.warranty}-month warranty? This is a simulated booking.`))App.page.confirmBooking({});
 });
 document.querySelectorAll("[data-example]").forEach(b=>b.addEventListener("click",()=>{
   document.querySelector("#issue").value=b.dataset.example;
   if(b.dataset.max)document.querySelector("#max").value=b.dataset.max;
   document.querySelector("#start").click();
 }));
}
