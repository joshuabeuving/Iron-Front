(async()=>{
 const checks=[]
 const ok=(v,label)=>{if(!v)throw Error(label);checks.push(label)}
 renderer.setAnimationLoop(null)
 mode='local';$('map').value='grass';$('f1').value='USA';$('f2').value='Russia';build();setup=false;side=0;phase=1;round=1
 spawn(9,0,1,12);spawn(0,1,2,13)
 const [u,v]=units
 u.spent=6;selected=u;ability=1
 selectKnife(u,v);update()
 const p=placement
 ok(p.choices.length===2&&!p.landing,'two shared landing choices')
 const [a,b]=p.choices
 ok(a.targetMark.visible&&b.targetMark.visible&&cell(v).targetMark.visible,'preview both landings and target')
 selectKnife(u,b);update()
 ok(p.landing===b,'choose landing')
 a.water=true
 ok(knifeLandings(u,v).length===1,'water blocked')
 a.water=false;a.tree=true
 ok(knifeLandings(u,v).length===1,'solid tree blocked')
 a.tree=false
 spawn(6,1,a.q,a.r)
 ok(!validSpecial(u,1,units[2])&&knifeLandings(u,v).length===1,'vehicle excluded and occupied tile blocked')
 addEffect({kind:'fire',...coord(b),until:4,s:1})
 ;[...panel.querySelectorAll('button')].find(x=>x.textContent==='Confirm').click()
 ok(u.used&&u.cool[1]===4&&u.spent===6&&u.hp===2&&v.hp===1&&cell(u)===b,'hazard once, damage, cooldown, no movement cost')
 await new Promise(r=>setTimeout(r,950))
 ok(!u.travel&&Math.abs(u.g.position.x-b.x)<.001&&Math.abs(u.g.position.z-b.z)<.001,'authoritative animation endpoint')
 const state=JSON.parse(JSON.stringify(snapshot()));receive(state)
 ok(!dist(units[0],b)&&units[1].hp===1&&units[0].cool[1]===4,'restored lunge')
 return checks
})()
