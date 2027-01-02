import {assert,copy,rules,defs} from './madagascar-kit.js'
const flip=b=>{
 const c=copy(b),s=n=>n===0||n===1?1-n:n
 // A completed result is expressed in the same colour space as the board.
 c.winnerText=b.winnerText.replace(/^(Red|Blue) wins/,(_,side)=>(side==='Red'?'Blue':'Red')+' wins')
 c.side=s(b.side);c.priority=s(b.priority);c.attacker=s(b.attacker);c.f1=b.f2;c.f2=b.f1
 for(const v of [...c.units,...c.effects,...c.objectives||[]]){if('s' in v)v.s=s(v.s);if(v.nativeSide!=null)v.nativeSide=s(v.nativeSide);if(v.frenzy)v.frenzy.side=s(v.frenzy.side);if('owner' in v)v.owner=s(v.owner)}
 for(const k of ['picks','vp','unlocked'])c[k]=[...b[k]].reverse()
 return c
}
const picks=o=>defs.map(d=>o[d.i]||0)
const armies={Greece:{0:1,1:1,4:1,5:1,33:3},USA:{0:3,1:1,2:1,3:1,4:1,5:1,9:2},Russia:{0:2,3:1,4:1,5:1,6:1},Madagascar:{0:2,1:1,3:1,4:1,5:1,27:2},Nepal:{0:3,4:1,5:1,12:3}}
const tally={}
for(let seed=0;seed<Number(process.env.MATCHES||4);seed++){
 let x=seed+47;Math.random=()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
 const vs=['USA','Russia','Madagascar','Nepal'][seed%4],mode=['annihilation','domination','ctf'][seed%3]
 const factions=seed%8>=4?[vs,'Greece']:['Greece',vs]
 let b=copy(rules().deploy({mode,map:'greece',wildlife:true,attacker:0},factions.map(faction=>({faction,picks:picks(armies[faction])}))))
 for(let n=0;!b.finished&&n<240;n++){
  const blue=b.side===0,g=rules();g.load(blue?flip(b):b)
  let c=copy(g.computer(['Recruit','Veteran','Elite'][seed%3]));if(blue)c=flip(c)
  for(const e of c.combatEvents)if(e.kind==='greek'&&!b.combatEvents.some(w=>w.id===e.id))tally[e.action]=(tally[e.action]||0)+1
  assert(c.finished||c.round>b.round||c.side!==b.side||c.phase!==b.phase,'stalled')
  assert(c.units.every(u=>u.hp>=0&&u.hp<=u.max))
  b=c
 }
 assert(b.winnerText,'missing winner or draw')
 console.log(seed,vs,mode,b.round,b.winnerText,b.winnerText.startsWith('Draw')?'-':factions[b.winnerText.startsWith('Red')?1:0])
 if(!b.finished)console.error(b.units.filter(v=>v.hp).map(({s,i,hp,q,r})=>({s,i,hp,q,r})))
 assert(b.finished)
}
console.log(tally)
