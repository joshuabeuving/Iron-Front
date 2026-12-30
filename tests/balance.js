// Seeds 1–2 use the classic roster. Seeds 3–4 add the Gunslinger and APC.
// Seeded Domination and Siege smoke tests. Both teams use the red AI by reversing
// side labels around each blue turn. Movement and effects are resolved instantly.
(()=>{
let results=[]
animateTravel=()=>{};emitFX=()=>{};showRoll=()=>{};battleResult=()=>{};update=()=>{refreshFlag();refreshObjectives();if(victoryMode==='siege'&&!controlsCourt())held=false}
let swap=()=>{
 side=1-side;attacker=1-attacker
 for(let v of [...units,...effects])v.s=1-v.s
 for(let o of objectives)if(o.owner!==null)o.owner=1-o.owner
 vp.reverse()
}
for(let m of ['snow','grass','amazon','dutch','fort'])for(let seed=1;seed<=4;seed++){
 let rng=seed;Math.random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296)
 mode='local';setup=true;finished=false;winnerText='';attacker=seed%2;held=false;round=1;phase=0;priority=side=seed%2;vp=[0,0];objectives=[];aiPosture='balanced'
 victoryMode=m==='fort'?'siege':'domination';$('map').value=m;$('f1').value=$('f2').value='USA';build()
 for(let s=0;s<2;s++)[...(seed<=2?[0,0,1,2,3,6,7]:[0,0,1,2,9,11,7]),...(budget(s)>1000?[0,0,2]:[])].forEach((i,k)=>deploy(i,s,k))
 setup=false;initObjectives()
 while(!finished&&round<=15){
  let flip=side===0;if(flip)swap()
  for(let u of aiFriends().sort((a,b)=>aiOrder(a)-aiOrder(b))){
   if(!u.used&&u.hp>0){if(phase)aiCombat(u);else aiMove(u);ability=null}
   if(finished)break
  }
  if(flip)swap()
  update()
  if(![0,1].every(s=>units.some(v=>v.s===s&&v.hp>0&&v.i!==8)))finished=true
  if(!finished)next()
 }
 let score=[0,1].map(s=>units.filter(u=>u.s===s&&u.hp>0).length)
 results.push([m,seed,round,winnerText||score.join('/'),vp.join('/'),attacker])
}
return results
})()
