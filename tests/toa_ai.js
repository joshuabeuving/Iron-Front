// Complete battles between computers, through the server rules. New Zealand fields a Toa.
// Sides swap labels around each Blue turn, because the planner always commands Red.
import assert from 'node:assert/strict'
import {rules} from '../server/rules.js'
import {defs} from '../definitions.js'
import {TOA,toa} from '../toa.js'
const copy=x=>JSON.parse(JSON.stringify(x)),NZ='New Zealand'
const flip=b=>{
 const c=copy(b),s=n=>n===0||n===1?1-n:n
 c.side=s(b.side);c.priority=s(b.priority);c.attacker=s(b.attacker);c.f1=b.f2;c.f2=b.f1
 for(const v of [...c.units,...c.effects,...c.objectives||[]]){if('s' in v)v.s=s(v.s);if('owner' in v)v.owner=s(v.owner)}
 for(const k of ['picks','vp','unlocked'])c[k]=[...b[k]].reverse()
 return c
}
const picks=o=>defs.map(d=>o[d.i]||0)
const armies={[NZ]:{0:3,1:1,2:1,3:1,4:1,5:1,[TOA]:1},USA:{0:3,1:1,2:1,3:1,4:1,5:1,9:2},Russia:{0:3,1:1,2:1,3:1,4:1,5:1,10:2}}
// BASE=1 fields two more Assault and an Engineer instead, for comparison
if(process.env.TOAS)Object.assign(armies[NZ],{[TOA]:+process.env.TOAS,4:0,5:0})
if(process.env.BASE)Object.assign(armies[NZ],{[TOA]:0,0:5,2:2})
const [part,parts]=(process.env.SHARD||'0/1').split('/').map(Number),used={challenge:0,redirect:0,hook:0,execute:0,strike:0},tally={won:0,lost:0,draw:0},maps=['steppe','dutch','grass','snow']
for(let seed=1;seed<=+(process.env.MATCHES||12);seed++){
 if(seed%parts!==part)continue
 let x=seed*7919+13;const keep=Math.random;Math.random=()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
 try{
  const me=seed%2,foe=seed%4<2?'USA':'Russia',nations=me?[foe,NZ]:[NZ,foe]
  let b=copy(rules().deploy({mode:seed%3?'annihilation':'domination',attacker:0,map:maps[seed%4],wildlife:false},nations.map(f=>({faction:f,picks:picks(armies[f])})))),turns=0;const seen=new Set()
  while(!b.finished&&b.round<=20){
   assert(++turns<200,'stuck')
   const blue=b.side===0,g=rules();g.load(blue?flip(b):b)
   let n=copy(g.computer(['Recruit','Veteran','Elite'][seed%3]));if(blue)n=flip(n)
   for(const e of n.combatEvents||[])if(e.kind==='toa'&&e.action in used&&!seen.has(e.id)&&seen.add(e.id))used[e.action]++
   for(const u of n.units.filter(u=>u.i===TOA)){assert(u.hp<=10||u.rageHP||u.max===11,'over-healed '+u.hp+'/'+u.max);assert(!u.challenge||u.challenge<=n.round+1)}
   // Walking onto an unseen unit in a bush is an older rule of the game
   const bush=new Set(g.terrain().filter(t=>t.bush).map(t=>t.q+','+t.r)),on=n.units.filter(u=>u.hp>0&&!u.carrier&&!u.buried&&u.i!==8&&u.i!==16).map(u=>u.q+','+u.r).filter(k=>!bush.has(k));assert.equal(new Set(on).size,on.length,'two units on one hex')
   assert(n.round>b.round||n.side!==b.side||n.phase!==b.phase||n.finished,'no progress');b=n
  }
  const left=s=>b.units.filter(u=>u.s===s&&u.hp>0).length,score=b.finished?b.vp[me]-b.vp[1-me]||left(me)-left(1-me):0
  tally[score>0?'won':score<0?'lost':'draw']++
 }finally{Math.random=keep}
}
console.log('Toa in computer battles:',JSON.stringify(used),process.env.BASE?'without':'with','New Zealand',JSON.stringify(tally))
