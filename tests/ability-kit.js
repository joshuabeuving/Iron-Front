// Shared board builder and scripted dice for ability tests.
import {rules} from '../server/rules.js'
import {resolveTactical} from '../orders.js'
import {CARRIER} from '../carrier.js'
import {defs,names,unitStats,originalNation,summoned} from '../definitions.js'

export const copy=x=>JSON.parse(JSON.stringify(x))
export const at=(q,r=14)=>({q,r})
export function fixed(dice,fn){
 // Three.js identifiers also draw random numbers. Only the game's own die()
 // advances the script, and an odd tail keeps priority ties from looping.
 const keep=Math.random,list=[].concat(dice);let k=0
 Math.random=()=>{
  if(!/\bat die\b/.test(Error().stack))return .01
  return ((k<60?list[Math.min(k,list.length-1)]:1+k%6)-.5)/6*(k++,1)
 }
 try{return fn()}finally{Math.random=keep}
}
const slotOf=(n,f)=>n===names[f]?.[0]?4:n===names[f]?.[1]?5:defs.find(d=>d.name===n).i
// units: [name, side, q, r, overrides]
export function stage(blue,red,units,{map='dutch',round=7,phase=1,mode='annihilation',...rest}={}){
 const nations=[blue,red],rows=units.map(([n,s,q,r,extra])=>({i:slotOf(n,nations[s]),n,s,q,r,extra}))
 const army=s=>({faction:nations[s],picks:defs.map(d=>rows.filter(v=>v.s===s&&v.i===d.i&&!summoned(d)&&!['beast','critter'].includes(d.kind)&&d.i!==CARRIER).length)})
 const b=copy(rules().deploy({mode,attacker:0,map,wildlife:false,...rest},[army(0),army(1)]))
 const taken=new Set()
 rows.forEach((v,k)=>{
  let u=b.units.find(w=>w.s===v.s&&w.i===v.i&&!taken.has(w))
  if(!u){
   const [,,,hp]=unitStats(v.i,v.n)
   u={...copy(b.units[0]),i:v.i,s:v.s,nation:originalNation(v.i,nations[v.s])??nations[v.s],hp,max:hp,uid:v.s+'-x'+k,def:defs[v.i].stats[2],cool:{}}
   b.units.push(u)
  }
  taken.add(u);Object.assign(u,{q:v.q,r:v.r,used:false,cool:{}},v.extra);v.u=u
 })
 b.side=0;b.phase=phase;b.round=round;b.priority=0
 return Object.assign(b,{who:rows.map(v=>v.u.uid)})
}
export const unit=(b,k)=>b.units.find(v=>v.uid===(typeof k==='number'?b.who[k]:k))
export function send(b,m,seat=b.side){
 const out=copy(resolveTactical(rules(),copy(b),seat,{revision:b.revision,phase:b.phase,round:b.round,rot:0,...m}))
 return Object.assign(out,{who:b.who})
}
