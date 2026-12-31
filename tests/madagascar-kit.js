// Shared boards for the Madagascar suites. Every order passes the server boundary,
// and every resulting board must survive the same validation a saved battle does.
import assert from 'node:assert/strict'
import {rules} from '../server/rules.js'
import {defs} from '../definitions.js'
import {MADAGASCAR,madagascarHex} from '../madagascar.js'
import {copy,at,fixed,stage,unit,send} from './ability-kit.js'
export {assert,rules,defs,copy,at,fixed,stage,unit,send,MADAGASCAR}
export const A='Armoured Assault Carrier',X='Inferno Chameleon',NEUTRAL=2
// Listed units stand on their own feet, unless a case seats them on purpose.
export function bay(units,{nations=['Russia','USA'],...options}={}){
 return stage(...nations,units.map(([n,s,q,r,extra])=>[n,s,q,r,{carrier:null,...extra}]),{map:MADAGASCAR,...options})
}
export const move=(b,k,p,seat)=>send(b,{order:'move',id:unit(b,k).uid,at:at(p.q,p.r)},seat)
export const cast=(b,a,p,extra={},k=0)=>send(b,{order:'ability',id:unit(b,k).uid,a,at:at(p.q,p.r),...extra})
export const shoot=(b,to,from=0,style='shoot')=>send(b,{order:'attack',id:unit(b,from).uid,at:at(unit(b,to).q,unit(b,to).r),target:unit(b,to).uid,style})
export const blast=(b,p,k=0)=>send(b,{order:'structure',id:unit(b,k).uid,at:at(p.q,p.r)})
export const veil=(b,k=0)=>send(b,{order:'veil',id:unit(b,k).uid,at:at(unit(b,k).q,unit(b,k).r)})
export const exit=(b,k,p,a=0)=>send(b,{order:'exit',id:unit(b,a).uid,aux:unit(b,k).uid,at:at(p.q,p.r)})
export const refused=(fn,why)=>assert.throws(fn,e=>[403,409,422].includes(e.status),why)
export const next=(b,dice=[6,1])=>fixed(dice,()=>send(b,{order:'next'}))
// Jump to the end of the round, where the wildlife phase runs.
export function wild(b,dice=[6]){
 b=Object.assign(copy(b),{who:b.who,side:1,priority:0,phase:1})
 return fixed(dice,()=>send(b,{order:'next'},1))
}
// The check an online client and a saved battle apply, against the same running battle.
export function valid(b){const g=rules();g.load(copy(b));return g.valid(copy(b))}
export const same=(b,extra)=>Object.assign(copy(b),{who:b.who},extra)
export const prop=(b,p)=>b.props.find(([q,r])=>q===p.q&&r===p.r)?.[2]
export const oilAt=(b,q,r)=>b.effects.some(e=>e.kind==='oil'&&e.q===q&&e.r===r&&e.until>b.round)
export function ground(rand){const g=rules();g.deploy({mode:'annihilation',attacker:0,map:MADAGASCAR,wildlife:false},[0,1].map(()=>({faction:'Russia',picks:defs.map(d=>+(d.i===0))})));return g.terrain()}
export const full=n=>defs.map((d,i)=>n[d.name]||0)
export function suite(title,tests){
 let failed=0
 for(const [name,run] of Object.entries(tests))try{run();console.log('PASS',name)}catch(e){failed++;console.log('FAIL',name,'—',(e.stack||String(e)).split('\n').slice(0,9).join(' | '))}
 const n=Object.keys(tests).length
 console.log(n-failed+' of '+n+' '+title+' rule groups passed')
 if(failed)process.exit(1)
}
