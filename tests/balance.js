// Seeds 1–2 use the classic roster. Seeds 3–4 add the Gunslinger and APC.
// Seeded Domination and Siege smoke tests. Both teams use the red AI by reversing
// side labels around each blue turn. Movement and effects are resolved instantly.
(()=>{
// The Highlands pairs alternate initial priority with the wildlife both on and off.
renderer.setAnimationLoop(null);graphics.value='balanced'
// SHARD=0/4 plays a quarter of the matches. FLEET=1 puts a Leviathan in every army.
const [part,parts]=(window.SHARD||'0/1').split('/').map(Number),fleet=!!window.FLEET
let results=[],match=0
animateTravel=()=>{};emitFX=()=>{};showRoll=()=>{};battleResult=()=>{};update=()=>{refreshToughness();refreshFlag();refreshObjectives();if(victoryMode==='siege'&&!controlsCourt())held=false}
// Skip only the animation timer. Use the same patrol, detection and attack rules.
wildTurn=()=>{
 tendWildlife();squeezeAll()
 if($('map').value===MADAGASCAR)return chameleonTurn()
 let hunted=false
 for(const u of units.filter(u=>native(u)&&u.s===NEUTRAL&&u.hp>0&&!frozen(u)&&u.lastActivation!==round)){ // a tightening snake already acted
  if(u.hp<=0)continue
  if(u.lastActivation===round)throw Error('duplicate neutral turn '+[$('map').value,u.name,u.uid,u.lastActivation,round,phase,side,priority])
  if(roam(u)||hunted&&u.i===WOLF)continue
  if(rouse(u)==='thehunt')hunted=true
 }
 endRound()
}
chameleonTurn=()=>{
 const c=lizard()
 if(!c||c.lastActivation===round)return endRound()
 c.lastActivation=round
 const path=planInferno(c);c.spent=path.length
 if(path.length)Object.assign(c,{q:path.at(-1).q,r:path.at(-1).r})
 if(c.hp>0)infernoStrike(c)
 if(phase===2)endRound()
}
let swap=()=>{
 side=1-side;attacker=1-attacker
 for(let v of [...units,...effects])if(v.s!==NEUTRAL)v.s=1-v.s
 for(let o of objectives)if(o.owner!==null)o.owner=1-o.owner
 vp.reverse();unlocked.reverse()
}
for(let m of ['snow','grass','amazon','dutch','fort','highlands',PACIFIC,MADAGASCAR])for(let seed=1;seed<=(m==='highlands'?12:m===MADAGASCAR?12:m===PACIFIC?6:4);seed++){
 if(window.ONLY&&window.ONLY!==m)continue
 if(fleet&&dryReason(m)||match++%parts!==part)continue
 let rng=seed;Math.random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296)
 mode='local';setup=true;finished=false;winnerText='';attacker=seed%2;held=false;round=1;phase=0;priority=side=seed%2;vp=[0,0];objectives=[];aiPosture='balanced'
 victoryMode=m==='fort'?'siege':'domination';$('map').value=m;$('f1').value=$('f2').value=m==='highlands'?'Nepal':m===PACIFIC?ISLANDS:'USA';build()
 for(let s=0;s<2;s++)[...(m===PACIFIC?[0,1,2,4,5,11,RAIDER,RAIDER]:m==='highlands'?[0,1,2,4,5,11,GURKHA,GURKHA]:seed<=2?[0,0,1,2,3,6,7]:[0,0,1,2,9,11,7]),...(budget(s)>1000?[0,0,2]:[])].map(i=>fleet&&[6,11].includes(i)?LEVIATHAN:i).filter((i,k,a)=>i!==LEVIATHAN||a.indexOf(i)===k).forEach((i,k)=>deploy(i,s,k))
 const acts={}
 setup=false;initObjectives();aiDifficulty=m===PACIFIC?['Recruit','Veteran','Elite'][seed%3]:'Veteran'
 // Native wildlife lives in half of the matches on every map that has any.
 wildlifeEnabled=seed%4>=2;if(m!==MADAGASCAR)populate()
 const landed=[]
 if(m===MADAGASCAR){
  // The landing side alternates, and so does the presence of the Chameleon.
  embarkation();initObjectives();if(seed%4>=2)spawnChameleon()
 }
 while(!finished&&round<=15){
  let flip=side===0;if(flip)swap()
  for(let u of aiFriends().sort((a,b)=>aiOrder(a)-aiOrder(b))){
   if(isCarrier(u)&&u.hp>0&&!phase){
    const out=[];carrierUnload(u,out);if(!out.length||!passengers(u).length)aiMove(u);carrierUnload(u,out)
    if(out.length)landed.push(round)
   }else if(!u.used&&u.hp>0){if(phase)aiCombat(u);else aiMove(u);ability=null}
   if(fleet&&ship(u)&&u.lastAction?.round===round&&phase===1)acts[u.lastAction.k]=(acts[u.lastAction.k]||0)+1
   if(finished)break
  }
  if(phase===1&&!finished){
   const extra=[]
   if(aiCommand(extra))aiCombat(extra[0])
  }
  if(flip)swap()
  update()
  if(![0,1].every(s=>units.some(v=>v.s===s&&v.hp>0&&armyUnit(v))))finished=true
  if(!finished)next()
 }
 if(!finished)throw Error('simulation failed to finish '+m+' '+seed)
 let score=[0,1].map(s=>units.filter(u=>u.s===s&&u.hp>0).length)
 results.push([m,seed,round,winnerText||score.join('/'),vp.join('/'),attacker,...fleet?[acts]:[],...m===MADAGASCAR?[{landed:landed[0],unlocked:unlocked.join(),beast:units.find(isChameleon)?.hp}]:[]])
}
return results
})()
