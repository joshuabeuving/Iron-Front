import {rules} from '../server/rules.js'
import {defs} from '../definitions.js'
import assert from 'node:assert/strict'
const clean=o=>JSON.parse(JSON.stringify(o))
function board(faction,i,f2='Russia',j=0){
 const st=rules().deploy({mode:'annihilation',attacker:0,map:'grass'},[{faction,picks:defs.map(d=>+(d.i===i))},{faction:f2,picks:defs.map(d=>+(d.i===j))}])
 st.side=0;st.phase=1;st.round=7
 st.units[0].q=1;st.units[1].q=2
 return clean(st)
}
function order(st,cmd,seat=0){
 const engine=rules()
 engine.load(clean(st))
 const result=clean(engine.order({revision:st.revision,phase:st.phase,round:st.round,order:'ability',id:st.units[0].uid,rot:0,...cmd},seat))
 const restore=rules()
 restore.load(result)
 assert.deepEqual(clean(restore.view(0)).units.filter(u=>!u.s),result.units.filter(u=>!u.s))
 return result
}
let st=board('USA',9)
st.units[1].r=13
const command={at:{q:2,r:13},target:st.units[1].uid,a:1,landing:{q:1,r:13}}
let lunge=order(st,command)
assert.equal(lunge.units[0].r,13)
assert.equal(lunge.units[0].cool[1],10)
assert.equal(lunge.units[1].hp,1)
st.effects=[{q:1,r:13,s:1,kind:'trap',until:0}]
lunge=order(st,command)
assert.equal(lunge.units[0].hp,2)
assert.equal(lunge.units[1].hp,3)
assert.equal(lunge.effects.length,0)
for(const [f,i,a,q,r] of [['USA',0,1,1,13],['USA',1,1,2,12],['Russia',10,0,2,12],['Nepal',5,1,1,12],['Solomon Islands',5,2,1,13],['Solomon Islands',5,1,2,12],['USA',5,1,0,12],['Russia',4,2,3,12],['USA',6,0,2,12]]){
 const out=order(board(f,i),{a,at:{q,r}})
 assert(out.units[0].used,f+' '+i+' '+a)
 console.log(f,i,a,'restored')
}
