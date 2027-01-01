(async()=>{
 const checks=[]
 renderer.setAnimationLoop(null)
 $('map').value='dutch';$('f1').value='Russia';$('f2').value='Madagascar'
 mode='solo';setup=finished=false;side=1;phase=0;round=7;setup=true;build();setup=finished=false
 spawn(5,1,14,4);spawn(0,0,20,4)
 const k=units[0],start=cell(k),exit=tile(15,4)
 kindle([start,...start.neighbors],newZone(),2,0)
 const ok=(b,n)=>{if(!b)throw Error(n);checks.push(n)}
 ok(movementField(k).costs.get(exit)===1,'Kitana can leave a completely burning pocket')
 ok(performMove(k,exit)&&k.hp===5&&k.spent===1,'one charge for entering fire '+JSON.stringify([k.name,k.hp,k.spent,k.q,side,phase,setup,finished,units.length]))
 await new Promise(resolve=>setTimeout(resolve,620))
 ok(!k.travel&&performMove(k,tile(16,4))&&k.hp===5,'second move leaves fire')
 return checks
})()
