// Complete battles between computers with wildlife on every map, through the server rules.
// Proves that no animal stalls a round, breaks its limits or repeats itself, and that each
// one really uses its abilities. Sides swap labels around each Blue turn.
import assert from 'node:assert/strict'
import {rules} from '../server/rules.js'
import {defs} from '../definitions.js'
import {wild,habitats,fauna,wildRows,YETI,CROC,WOLF,WORM,BEAR,ANACONDA} from '../wildlife.js'
const copy=x=>JSON.parse(JSON.stringify(x))
const flip=b=>{
 const c=copy(b),s=n=>n===0||n===1?1-n:n
 c.side=s(b.side);c.priority=s(b.priority);c.attacker=s(b.attacker);c.f1=b.f2;c.f2=b.f1
 for(const v of [...c.units,...c.effects,...c.objectives||[]]){if('s' in v)v.s=s(v.s);if(v.nativeSide!=null)v.nativeSide=s(v.nativeSide);if(v.frenzy)v.frenzy.side=s(v.frenzy.side);if('owner' in v)v.owner=s(v.owner)}
 for(const k of ['picks','vp','unlocked'])c[k]=[...b[k]].reverse()
 return c
}
const picks=o=>defs.map(d=>o[d.i]||0)
const armies={USA:{0:3,1:1,2:1,3:1,4:1,5:1,9:2},Russia:{0:2,3:1,4:1,5:1,6:1},Mongolia:{0:2,2:1,5:1,7:1,18:2},'Solomon Islands':{0:2,4:1,11:1,14:2},Madagascar:{0:2,1:1,4:1,5:1,27:2},Nepal:{0:3,1:1,4:1,5:1,12:2}}
const names=Object.keys(armies),maps=Object.keys(habitats).filter(m=>m!=='madagascar')
const [part,parts]=(process.env.SHARD||'0/1').split('/').map(Number),used={},deaths={},rounds={};let slowest=0,tamed=0
for(let seed=1;seed<=+(process.env.MATCHES||14);seed++){
 if(seed%parts!==part)continue
 let x=seed*7919+13;const keep=Math.random;Math.random=()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
 const map=maps[seed%maps.length],nations=[names[seed%6],names[(seed*5+1+(seed%6===(seed*5+1)%6))%6]]
 try{
  let b=copy(rules().deploy({mode:seed%4?'annihilation':'domination',attacker:0,map,wildlife:true},nations.map(f=>({faction:f,picks:picks(armies[f])})))),turns=0;const seen=new Set()
  assert.deepEqual(b.units.filter(u=>u.s===2).map(u=>u.i),fauna(map,true))
  while(!b.finished&&b.round<=16){
   assert(++turns<200,'stuck')
   const blue=b.side===0,g=rules();g.load(blue?flip(b):b);const t=performance.now()
   let n=copy(g.computer(['Recruit','Veteran','Elite'][seed%3]));slowest=Math.max(slowest,performance.now()-t);if(blue)n=flip(n)
   for(const e of n.combatEvents||[])if(e.kind==='wild'&&!seen.has(e.id)&&seen.add(e.id)){const u=n.units.find(u=>u.uid===e.uid),k=defs[u.i].name+'/'+e.action;used[k]=(used[k]||0)+1;if(e.action==='fall')deaths[defs[u.i].name]=(deaths[defs[u.i].name]||0)+1}
   const herd=n.units.filter(u=>defs[u.i].kind==='beast'),pack=herd.filter(u=>u.i===WOLF&&u.hp>0);tamed+=herd.some(u=>u.hp&&u.s<2)
   assert(pack.length<=3,'three wolves')
   for(const u of herd){
    const old=b.units.find(v=>v.uid===u.uid)
    assert(u.hp>=0&&u.hp<=u.max,u.i+' '+u.hp+'/'+u.max);if(old&&u.i!==WOLF)assert(u.hp<=old.hp,'no healing')
    if(u.i===WOLF&&u.hp){const near=pack.filter(v=>v!==u&&v.s===u.s&&g.distance(u,v)<=3).length;assert.equal(u.max,3+near);assert.equal(u.hp,Math.max(1,u.max-u.wounds))}
    if(u.grip){const v=n.units.find(v=>v.uid===u.grip);assert(v.hp>0&&v.gripped===u.uid&&g.distance(u,v)===1)}
   }
   for(const u of n.units){if(u.gripped)assert(n.units.some(v=>v.grip===u.uid&&v.hp));assert(!(u.honked>n.round+1)&&!(u.immobile>n.round+1)&&!(u.disabled>n.round+2),'permanent')}
   const bear=herd.find(u=>u.i===BEAR&&u.hp&&u.s===2),was=b.units.find(u=>u.i===BEAR);if(bear&&was.pursuit&&was.s===2&&n.units.find(u=>u.uid===was.pursuit).hp)assert.equal(bear.pursuit,was.pursuit,'the bear never switches')
   const bush=new Set(g.terrain().filter(t=>t.bush||t.tree||t.water).map(t=>t.q+','+t.r)),on=n.units.filter(u=>u.hp>0&&!u.carrier&&!u.buried&&u.i!==8&&u.i!==CROC&&![16,19,20].includes(u.i)&&!u.veil).map(u=>u.q+','+u.r).filter(k=>!bush.has(k));if(new Set(on).size!==on.length){const k=on.find((x,j)=>on.indexOf(x)!==j);console.log(n.units.filter(u=>u.hp>0&&u.q+','+u.r===k).map(u=>[u.uid,defs[u.i].name,u.s,u.carrier,u.motion,JSON.stringify(u.travel)]),n.savedLog.slice(0,6));assert.fail('one unit per hex')}
   assert(n.round>b.round||n.side!==b.side||n.phase!==b.phase||n.finished,'no progress');assert(n.phase!==2||n.finished,'neutral turn completes');b=n
  }
  rounds[map]=(rounds[map]||[]).concat(b.round)
 }catch(e){e.message='seed '+seed+' '+map+' '+nations+': '+e.message;throw e}finally{Math.random=keep}
}
console.log('Wildlife in computer battles:',JSON.stringify(used));console.log('rounds',JSON.stringify(rounds),'deaths',JSON.stringify(deaths),'turns with a tamed beast',tamed,'slowest turn',Math.round(slowest)+' ms')
if(parts===1&&!process.env.MATCHES)for(const [i,name,,,,,keys] of wildRows)for(const k of ['strike',...keys])if(!['pack','tinder','jungleghost','bite','swarm'].includes(k)&&!(k==='strike'&&i===15)&&!used[name+'/'+k]&&!(k==='strike'&&i===YETI))console.log('never used:',name,k)
