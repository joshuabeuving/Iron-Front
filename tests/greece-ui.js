(async()=>{
 const checks=[]
 const ok=(v,n)=>{if(!v)throw Error(n);checks.push(n)}
 renderer.setAnimationLoop(null);mode='local';beginBuilder();showFaction()
 const f=document.querySelector('[data-nation=Greece]')
 ok(f&&f.querySelector('img.cardFlag'),'Greek flag')
 await f.querySelector('.cardArt').decode()
 $('f1').value='Greece';$('f2').value='Russia';picks[0].fill(0)
 for(const i of [0,1]){category=i;showRoster();ok($('cards').textContent.includes(i?'Leonidas':'Hoplite Commando'),'recruitment '+i)}
 $('menu').hidden=$('builder').hidden=true;$('map').value='greece';victoryMode='domination';setup=true;build();setup=false
 round=2;side=priority=0;phase=1;finished=false;wildlifeEnabled=true
 for(const [i,s,q,r] of [[HOP,0,15,12],[4,0,16,12],[5,0,17,12],[0,1,20,12],[6,1,23,12]])spawn(i,s,q,r)
 populate();initObjectives()
 ok(units.at(-1).name==='Medusa'&&units.at(-1).hp===gorgon.hp,'Medusa at temple')
 ok(tiles.filter(t=>t.building).every(t=>t.houseMeshes&&t.houseBars.length===2),'village')
 for(const u of units)ok(u.g.children.length>0,u.name+' model built')
 panX=tile(17,12).x;panZ=tile(17,12).z;zoom=.56;resize();cam();camera.updateMatrixWorld()
 selected=units[2];ability=placement=null;update();animateGreek(1);renderHealthBars()
 panel.querySelector('[data-skill=athens]').click()
 ok($('abilityCard').open&&!selected.used,'inspect before cast')
 $('abilityCard').querySelector('button').click()
 ok(tiles.filter(t=>t.targetMark?.visible).length===18,'18 preview hexes')
 ;[...panel.querySelectorAll('button')].find(x=>x.textContent==='Confirm').click()
 ok(effects.filter(e=>e.kind==='fire').length===18&&selected.used,'confirmed 18 hexes')
 selected=units[1];ability=0;placement={u:selected,t:tile(18,12),rot:0,a:0};update()
 castAbility(selected,placement.t);ok(tile(18,12).spears,'spears')
 selected=units[0];ability=1;castAbility(selected,selected);update();animateGreek(2)
 ok(guarding(selected),'shield')
 renderer.render(scene,camera)
 return checks
})()
