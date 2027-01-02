(async()=>{
 const checks=[]
 const ok=(v,label)=>{if(!v)throw Error(label);checks.push(label)}
 renderer.setAnimationLoop(null)
 const all=new Set()
 for(const f of Object.keys(factions))for(const d of defs){
  const n=hero(d)?names[f][d.i-4]:d.name
  if(all.has(n))continue
  all.add(n)
  for(const [a,title] of skillsFor(n,d.i).entries()){
   const u={i:d.i,name:n},meta=info(u,a)
   ok(meta.description.length>35&&!meta.description.includes('undefined'),n+' '+title)
   inspectAbility(u,a,'',null)
   ok($('abilityCard').open&&$('abilityCard').innerText.toLowerCase().includes(title.toLowerCase()),'read '+title)
   $('abilityCard').close()
  }
 }
 mode='local';$('map').value='grass';$('f1').value='USA';$('f2').value='Russia';build();setup=false;side=0;phase=1;round=1
 spawn(3,0,1,12);spawn(0,1,2,12);spawn(0,0,1,13);selected=units[0];update()
 const el=$('abilityCard')
 const btn=()=>panel.querySelector('[data-skill="10"]')
 btn().click()
 ok(el.open&&!selected.used&&!selected.cloak&&ability===null,'inspect without mutation')
 el.querySelector('button:last-child').click()
 ok(!selected.used&&!el.open,'cancel')
 btn().click();el.querySelector('button').click()
 ok(!selected.used&&placement?.t===cell(units[2]),'the adjacent ally is suggested')
 ;[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Hide'&&b.offsetParent).click()
 ok(selected.used&&selected.cloak===4&&selected.ward===units[2].uid,'confirm companion')
 btn().click()
 ok(el.querySelector('button').disabled&&el.innerText.includes('Ready in'),'inspect cooldown')
 el.close()
 return checks
})()
