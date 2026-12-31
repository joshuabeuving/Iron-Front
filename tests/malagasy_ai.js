// Complete battles between computers, through the server rules. One side is Madagascar.
// Sides swap labels around each Blue turn, because the planner always commands Red.
import assert from 'node:assert/strict'
import {rules} from '../server/rules.js'
import {defs} from '../definitions.js'
import {OIL_RAIDER,LEMUR,malagasy} from '../malagasy.js'
const copy=x=>JSON.parse(JSON.stringify(x)),MG='Madagascar'
const flip=b=>{
 const c=copy(b),s=n=>n===0||n===1?1-n:n
 c.side=s(b.side);c.priority=s(b.priority);c.attacker=s(b.attacker);c.f1=b.f2;c.f2=b.f1
 for(const v of [...c.units,...c.effects,...c.objectives||[]]){if('s' in v)v.s=s(v.s);if(v.nativeSide!=null)v.nativeSide=s(v.nativeSide);if(v.frenzy)v.frenzy.side=s(v.frenzy.side);if('owner' in v)v.owner=s(v.owner)}
 for(const k of ['picks','vp','unlocked'])c[k]=[...b[k]].reverse()
 return c
}
const picks=o=>defs.map(d=>o[d.i]||0)
const armies={[MG]:{0:2,1:1,3:1,4:1,5:1,[OIL_RAIDER]:2},USA:{0:3,1:1,2:1,3:1,4:1,5:1,9:2},Russia:{0:2,3:1,4:1,5:1,6:1},'New Zealand':{0:3,4:1,5:1,11:1}}
const [part,parts]=(process.env.SHARD||'0/1').split('/').map(Number)
const kinds=['extract','firebomb','heal','flame','vines','bind','grow','roots','katana','dart','frenzy','party','gremlin','harass','dodge'],used=Object.fromEntries(kinds.map(k=>[k,0]))
const tally={won:0,lost:0,draw:0},maps=['steppe','dutch','grass','snow','madagascar','amazon'];let slowest=0,wild=0
for(let seed=1;seed<=+(process.env.MATCHES||12);seed++){
 if(seed%parts!==part)continue
 let x=seed*7919+13;const keep=Math.random;Math.random=()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
 try{
  const me=seed%2,foe=['USA','Russia','New Zealand'][seed%3],nations=me?[foe,MG]:[MG,foe]
  let b=copy(rules().deploy({mode:seed%4?'annihilation':'domination',attacker:0,map:maps[seed%6],wildlife:false},nations.map(f=>({faction:f,picks:picks(armies[f])})))),turns=0;const seen=new Set()
  while(!b.finished&&b.round<=20){
   assert(++turns<200,'stuck')
   const blue=b.side===0,g=rules();g.load(blue?flip(b):b);const t=performance.now()
   let n=copy(g.computer(['Recruit','Veteran','Elite'][seed%3]));slowest=Math.max(slowest,performance.now()-t);if(blue)n=flip(n)
   for(const e of n.combatEvents||[])if(e.kind==='malagasy'&&e.action in used&&!seen.has(e.id)&&seen.add(e.id))used[e.action]++
   const lemurs=n.units.filter(u=>u.i===LEMUR&&u.hp>0);wild=Math.max(wild,lemurs.filter(u=>u.s===2).length)
   assert(lemurs.every(u=>u.hp<=malagasy.lemur.hp)&&lemurs.filter(u=>u.s===me).length<=1&&!lemurs.some(u=>u.s===1-me),'lemurs')
   for(const u of n.units){assert(u.hp>=0&&u.hp<=Math.max(u.max,10),u.name+' '+u.hp);if(u.i===OIL_RAIDER)assert(u.hp<=5&&(u.regen?.n||0)<=3);if(u.frenzy)assert(u.s===2&&u.frenzy.until>=n.round,'frenzy ends')}
   const bush=new Set(g.terrain().filter(t=>t.bush||t.tree).map(t=>t.q+','+t.r)),on=n.units.filter(u=>u.hp>0&&!u.carrier&&!u.buried&&u.i!==8&&u.i!==16).map(u=>u.q+','+u.r).filter(k=>!bush.has(k));assert.equal(new Set(on).size,on.length,'two units on one hex')
   assert(n.round>b.round||n.side!==b.side||n.phase!==b.phase||n.finished,'no progress');b=n
  }
  const left=s=>b.units.filter(u=>u.s===s&&u.hp>0&&u.i!==LEMUR).length,score=b.finished?b.vp[me]-b.vp[1-me]||left(me)-left(1-me):0
  tally[score>0?'won':score<0?'lost':'draw']++
 }finally{Math.random=keep}
}
console.log('Madagascar in computer battles:',JSON.stringify(used),JSON.stringify(tally),'most wild lemurs',wild,'slowest turn',Math.round(slowest)+' ms')
