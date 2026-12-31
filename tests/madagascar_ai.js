// The computer plays both sides of Madagascar, through the server rules. Sides swap labels
// around each Blue turn, because the planner always commands Red.
import {rules,copy,full,assert,MADAGASCAR} from './madagascar-kit.js'
import {oilfield} from '../madagascar.js'
if(process.env.GRACE)oilfield.landing.grace=+process.env.GRACE // balance sweeps only
const flip=b=>{
 const c=copy(b),s=n=>n===0||n===1?1-n:n
 c.side=s(b.side);c.priority=s(b.priority);c.attacker=s(b.attacker);c.f1=b.f2;c.f2=b.f1
 for(const v of [...c.units,...c.effects,...c.objectives||[]]){if('s' in v)v.s=s(v.s);if('owner' in v)v.owner=s(v.owner)}
 for(const k of ['picks','vp','unlocked'])c[k]=[...b[k]].reverse()
 return c
}
const A={Assault:4,Medic:1,Recon:1,Engineer:1,Tank:1},B={...A,Leviathan:1,Assault:2,Engineer:0}
export function match(seed,{mode='annihilation',difficulty='Veteran',attacker=seed%2,armies=[A,A],nations=['USA','USA'],wildlife=seed%4>=2,limit=24}={}){
 let x=seed*7919+13;const keep=Math.random;Math.random=()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
 try{
  let b=copy(rules().deploy({mode,attacker,map:MADAGASCAR,wildlife},[0,1].map(s=>({faction:nations[s],picks:full(armies[s])})))),turns=0
  const seen={landed:null,turret:0,tongue:0,spit:0,bite:0,barrel:0,veil:0,intercept:0,tanker:0,oilHits:0}
  while(!b.finished&&b.round<=limit){
   assert(++turns<200,'stuck in round '+b.round)
   const blue=b.side===0,g=rules();g.load(blue?flip(b):b)
   let n=copy(g.computer(difficulty));if(blue)n=flip(n)
   const cargo=n.units.filter(u=>u.hp>0&&u.i===25)
   if(seen.landed===null&&n.units.some(u=>u.s===attacker&&u.hp>0&&u.i!==25&&u.i!==23&&!u.carrier&&u.q>10))seen.landed=n.round
   for(const e of n.combatEvents||[]){if(e.action in seen)seen[e.action]++}
   for(const a of cargo)assert(n.units.filter(u=>u.carrier===a.uid).length<=4)
   assert(n.round>b.round||n.side!==b.side||n.phase!==b.phase||n.finished,'no progress');b=n
  }
  const left=s=>b.units.filter(u=>u.s===s&&u.hp>0&&u.i!==25).length
  const won=b.finished?(b.vp[0]!==b.vp[1]&&mode!=='annihilation'?+(b.vp[1]>b.vp[0]):left(0)===left(1)?null:+(left(1)>left(0))):null
  return {seed,mode,attacker,round:b.round,won:won===null?'draw':won===attacker?'invader':'defender',left:[left(attacker),left(1-attacker)],vp:[b.vp[attacker],b.vp[1-attacker]],reward:b.unlocked.some(Boolean)?b.unlocked[attacker]?'invader':'defender':null,...seen}
 }finally{Math.random=keep}
}
export {A,B}
if(process.argv[1]?.endsWith('madagascar_ai.js')){
 const [part,parts]=(process.env.SHARD||'0/1').split('/').map(Number),n=+(process.env.MATCHES||12),tally={}
 for(const mode of (process.env.MODES||'annihilation,domination').split(','))for(let seed=1;seed<=n;seed++){
  if(seed%parts!==part)continue
  const fleet=seed%3===0,r=match(seed,{mode,armies:fleet?[0,1].map(s=>s===seed%2?B:A):[A,A],nations:[['USA','Russia'],['Russia','Nepal'],['Solomon Islands','Mongolia'],['New Zealand','USA']][seed%4],difficulty:['Recruit','Veteran','Elite'][seed%3]})
  const t=tally[mode]??={invader:0,defender:0,draw:0};t[r.won]++
  if(process.env.VERBOSE)console.log(JSON.stringify(r))
  assert(r.landed&&r.landed<=6,'the invader never landed '+seed)
 }
 console.log('PASS',JSON.stringify(tally))
}
