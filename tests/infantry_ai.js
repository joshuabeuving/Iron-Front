// Complete battles between computers with plain infantry armies. Counts how often each
// core ability is used, and checks every board on the way. MATCHES, SHARD and BASE as usual.
import assert from 'node:assert/strict'
import {rules} from '../server/rules.js'
import {defs,names} from '../definitions.js'
const copy=x=>JSON.parse(JSON.stringify(x))
const flip=b=>{
 const c=copy(b),s=n=>n===0||n===1?1-n:n
 c.side=s(b.side);c.priority=s(b.priority);c.attacker=s(b.attacker);c.f1=b.f2;c.f2=b.f1
 for(const v of [...c.units,...c.effects,...c.objectives||[],...c.combatEvents||[],...c.savedLog||[]]){for(const k of ['s','owner','secret'])if(k in v)v[k]=s(v[k])}
 for(const k of ['picks','vp','unlocked'])c[k]=[...b[k]].reverse()
 return c
}
const nations=Object.keys(names),maps=['dutch','grass','snow','steppe','amazon','highlands'],army={0:2,1:1,2:2,3:2,4:1,6:1},spare={...army,2:1}
const used={wire:0,spree:0,healAura:0,smoke:0,trap:0,barrier:0,repairAura:0,beam:0,hide:0,tripwire:0},after={snag:0,crush:0,tripped:0,own:0},fate={misplaced:0,glancing:0,direct:0}
const [part,parts]=(process.env.SHARD||'0/1').split('/').map(Number),rounds=[]
for(let seed=1;seed<=+(process.env.MATCHES||8);seed++){
 if(seed%parts!==part)continue
 let x=seed*6101+7;const keep=Math.random;Math.random=()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
 try{
  const pair=[nations[seed%8],nations[(seed*3+1)%8]]
  let b=copy(rules().deploy({mode:seed%3?'annihilation':'domination',attacker:0,map:maps[seed%6],wildlife:seed%2===0},pair.map(f=>({faction:f,picks:defs.map(d=>(['Mongolia','Greece'].includes(f)?spare:army)[d.i]||0)})))),turns=0;const seen=new Set()
  while(!b.finished&&b.round<=16){
   assert(++turns<200,'stuck')
   const blue=b.side===0,g=rules();g.load(blue?flip(b):b)
   let n=copy(g.computer(['Recruit','Veteran','Elite'][seed%3]))
   if(blue)n=flip(n)
   // Swapping sides cannot restore tamed animals and the steppe herd, so those boards are left out.
   const check=rules();check.load(n);if(!pair.includes('Mongolia')&&b.map!=='steppe')assert(check.valid(copy(n)),'invalid board')
   const before=new Map(b.units.map(u=>[u.uid,u]))
   for(const e of n.combatEvents||[])if(e.kind==='infantry'&&!seen.has(e.id)){
    seen.add(e.id);const k=e.action==='deploy'?e.what:e.action;if(k in used)used[k]++;if(k in after)after[k]++
    if(k==='bomb'){fate[e.fate]++;assert(e.q>=0&&e.q<35&&e.r>=0&&e.r<28)}
    // Who walks into wire on his own turn did so on purpose.
    if(k==='snag'&&before.get(e.uid)?.s===b.side)after.own++
   }
   for(const u of n.units){assert(u.hp<=u.max);if(u.ward)assert.equal(u.i,3)}
   assert(n.round>b.round||n.side!==b.side||n.phase!==b.phase||n.finished,'no progress');b=n
  }
  rounds.push(b.round)
 }finally{Math.random=keep}
}
console.log('Core infantry in computer battles:',JSON.stringify({used,after,fate,rounds}))
if(parts===1&&+(process.env.MATCHES||8)>=8)for(const [k,n] of Object.entries(used))assert(n>0,'the computer never uses '+k)
