"""Every active ability through the real interface: select, open card, tap hex, confirm.

Runs with touch input on an Android sized viewport, or with a mouse when --desktop is given.
The gameplay state is checked after each order. SHARD=0/4 runs a quarter of the list.
"""
import os,sys
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

desktop='--desktop' in sys.argv
G='grass'
# faction, foe, units (slot, side, q, r, overrides), ability slot, taps after the card, result expression, options
A=lambda i,q=14,r=14,s=1,x='{}':(i,s,q,r,x)
CASES=[
 ('Satellite Freeze','Russia','USA',[(23,0,9,14,'{deployed:3}'),A(0,13)],0,[(13,14)],'units[1].frozen===8'),
 ('Rocket Barrage','Russia','USA',[(23,0,9,14,'{deployed:3}'),A(6,13)],1,[(13,14)],'units[1].hp===5'),
 ('Magnetic Pull','Russia','USA',[(23,0,9,14,'{deployed:3}'),A(6,13)],2,[(13,14)],'!units[1].hp&&units[1].q===9'),
 ('Grenade','Russia','USA',[(0,0,12,14,'{}'),A(0)],0,[(14,14)],'units[1].hp===1'),
 ('Barbed Wire','Russia','USA',[(0,0,12,14,'{}'),A(0,20)],1,[(13,14)],"effects.filter(e=>e.kind==='wire').length===1"),
 ('Shotgun','Russia','USA',[(0,0,12,14,'{}'),A(0,15),A(6,16,14)],2,[(15,14)],'units[1].hp===2&&lastRoll.shots.length===3'),
 ('Healing Aura','Russia','USA',[(1,0,12,14,'{}'),(0,0,14,14,'{hp:1}'),(0,0,12,16,'{hp:1}'),A(0,20)],0,[(14,14)],"units[1].hp===2&&units[2].hp===1"),
 ('Smoke','Russia','USA',[(1,0,12,14,'{}'),A(0,20)],1,[(14,14)],"effects.filter(e=>e.kind==='smoke').length===3"),
 ('Trap','Russia','USA',[(1,0,12,14,'{}'),A(0,20)],2,[],"effects.filter(e=>e.kind==='trap').length===3"),
 ('Trap turned','Russia','USA',[(1,0,12,14,'{}'),A(0,20)],2,[(13,14)],"effects.filter(e=>e.kind==='trap').length===3&&effects.some(e=>e.q===13&&e.r===14)"),
 ('Bazooka','Russia','USA',[(2,0,12,14,'{}'),A(6,16)],0,[(16,14)],'units[1].hp===5'),
 ('Barricade','Russia','USA',[(2,0,12,14,'{}'),A(0,20)],1,[],"effects.filter(e=>e.kind==='barrier').length===3"),
 ('Barricade turned','Russia','USA',[(2,0,12,14,'{}'),A(0,20)],1,[(11,14)],"effects.filter(e=>e.kind==='barrier').length===3&&effects.some(e=>e.q===11&&e.r===14)"),
 ('Repair Aura','Russia','USA',[(2,0,12,14,'{}'),(6,0,14,14,'{hp:3}'),A(0,20)],2,[(14,14)],"units[1].hp===4"),
 ('Laser','Russia','USA',[(3,0,12,14,'{}'),A(6,16)],0,[(16,14)],'units[1].hp===6&&lastRoll.summary.includes("Direct hit")'),
 ('Invisibility','Russia','USA',[(3,0,12,14,'{}'),(0,0,13,14,'{}'),(0,0,11,14,'{}'),A(0,20)],1,[(13,14)],'units[0].cloak===10&&!visibleUnit(units[0],1)&&!visibleUnit(units[1],1)&&visibleUnit(units[2],1)'),
 ('Invisibility suggested','Russia','USA',[(3,0,12,14,'{}'),(0,0,13,14,'{}'),A(0,20)],1,[],'units[0].cloak===10&&!visibleUnit(units[1],1)'),
 ('Tripwire','Russia','USA',[(3,0,12,14,'{}'),A(0,20)],2,[(13,14)],"effects.filter(e=>e.kind==='tripwire').length===1"),
 ('Dual Shell','Russia','USA',[(6,0,11,14,'{}'),A(0,15),A(1,16)],0,[(15,14)],'units[1].hp===1&&units[2].hp===1'),
 ('Armour','Russia','USA',[(6,0,11,14,'{hp:6}'),A(0,20)],1,[],'units[0].hp===7&&units[0].def===7'),
 ('Scan','Russia','USA',[(6,0,12,14,'{}'),A(3,20,x='{cloak:12}')],2,[],'visibleUnit(units[1],0)'),
 ('Drive-by','Russia','USA',[(7,0,12,14,'{}'),A(0,16)],1,[(16,14)],'units[1].hp===2&&units[0].retreat===7'),
 ('Motor Rocket','Russia','USA',[(7,0,12,14,'{}'),A(6,16)],2,[(16,14)],'units[1].hp===6'),
 ('Split Shot','USA','Russia',[(9,0,12,14,'{}'),A(0,15),A(1,14,16)],0,[(15,14),(14,16)],'units[1].hp===2&&units[2].hp===2'),
 ('Knife','USA','Russia',[(9,0,12,14,'{}'),A(0,14)],1,[(14,14)],'units[1].hp===1&&units[0].q===13'),
 ('Molotov','Russia','USA',[(10,0,12,14,'{}'),A(0,15)],0,[(15,14)],"effects.some(e=>e.kind==='fire')"),
 ('Rage','Russia','USA',[(10,0,12,14,'{}'),A(0,13)],1,[(13,14)],'units[1].hp<3'),
 ('Piercing','Russia','USA',[(10,0,12,14,'{}'),A(6,16)],2,[(16,14)],'units[1].hp===5'),
 ('Suppressive','Russia','USA',[(11,0,11,14,'{}'),A(0,15)],2,[(15,14)],'units[1].hp===2'),
 ('Minigun','Russia','USA',[(4,0,11,14,'{}'),A(0,15)],0,[(15,14)],'units[1].hp===2'),
 ('Timber','Russia','USA',[(4,0,'T-1','T','{}'),A(0,33,24)],1,[('T','T')],"effects.some(e=>e.kind==='cleared')",G),
 ('Nuke','Russia','USA',[(4,0,11,14,'{}'),A(0,18)],2,[(18,14)],"!units[1].hp&&effects.filter(e=>e.kind==='radiation').length===5"),
 ('Sandbags','Russia','USA',[(5,0,12,14,'{}'),A(0,20)],0,[(13,14)],"effects.filter(e=>e.kind==='sand').length===5"),
 ('Let Them Bleed','Russia','USA',[(5,0,12,14,'{}'),(0,0,13,14,'{}'),A(0,20)],1,[],'effectiveAtk(units[1])===4&&effectiveDef(units[1])===3'),
 ('Last Stand','Russia','USA',[(5,0,12,14,'{}'),(6,0,13,14,'{hp:0}'),A(0,20),(0,0,2,2,'{}')],2,[(13,14)],'units[1].hp===8&&!units[0].hp'),
 ('Vehicle Sabotage','USA','Russia',[(4,0,12,14,'{}'),A(6,13)],1,[(13,14)],'units[1].hp===6&&units[1].immobile===8'),
 ('Sniper','USA','Russia',[(4,0,12,14,'{}'),A(0,18)],2,[(18,14)],'units[1].hp===2'),
 ('Airstrike','USA','Russia',[(5,0,12,14,'{}'),A(6,17)],0,[(17,14)],"units[1].hp===6&&effects.some(e=>e.kind==='crater')"),
 ('Drone','USA','Russia',[(5,0,12,14,'{}'),A(0,20)],1,[(13,14)],'units.at(-1).i===8&&units.at(-1).g.visible'),
 ('Transfer','USA','Russia',[(5,0,12,14,'{}'),(0,0,13,14,'{hp:1}'),A(0,20)],2,[(13,14)],'units[0].hp===6&&units[1].hp===2'),
 ('Rage aura','New Zealand','Russia',[(4,0,12,14,'{}'),(0,0,13,14,'{}'),A(0,20)],0,[],'units[1].hp===4&&effectiveAtk(units[1])===4'),
 ('Enemy Eyes','New Zealand','Russia',[(4,0,12,14,'{}'),A(0,17),A(3,17,20,x='{cloak:12}')],2,[(17,14)],'visibleUnit(units[2],0)'),
 ('Cloaking Aura','New Zealand','Russia',[(5,0,12,14,'{}'),(0,0,13,14,'{}'),A(0,20)],1,[],'!visibleUnit(units[1],1)'),
 ('Mine','New Zealand','Russia',[(5,0,12,14,'{}'),A(0,20)],2,[(13,14)],"effects.some(e=>e.kind==='mine')"),
 ('All on Me','New Zealand','Russia',[(26,0,12,14,'{}'),(0,0,14,14,'{}'),A(0,20)],0,[],'units[0].challenge===7&&protectedBy(units[1])===units[0]'),
 ("I'll Eat You",'New Zealand','Russia',[(26,0,12,14,'{hp:7}'),A(0,13,x='{hp:1}'),A(0,20)],1,[(13,14)],'units[0].hp===8&&!units[1].hp'),
 ("Māui's Hook",'New Zealand','Russia',[(26,0,12,14,'{}'),A(0,16),A(0,20)],2,[(16,14),(13,14)],'units[1].hp===1&&units[1].q===13'),
 ('Double or Nothing','Madagascar','Russia',[(27,0,13,4,'{}'),A(0,15,4),A(0,30)],0,[(12,4)],"units[1].hp===1&&tile(12,4).drained&&units[0].hp===5"),
 ('Oil Raider Molotov','Madagascar','Russia',[(27,0,12,14,'{}'),A(0,16),A(0,30)],1,[(16,14)],"units[1].hp===2&&effects.filter(e=>e.kind==='fire').length===3"),
 ('Bound in Earth','Madagascar','Russia',[(4,0,12,14,'{}'),A(6,18)],0,[(18,14)],'units[1].rooted&&units[1].hp===8'),
 ('One with Nature','Madagascar','Russia',[(4,0,12,14,'{}'),A(0,20)],1,[],'tile(12,14).tree&&!visibleUnit(units[0],1)'),
 ('Roots of Evil','Madagascar','Russia',[(4,0,12,14,'{}'),A(0,17)],2,[(17,14)],"effects.filter(e=>e.kind==='roots').length>=6&&units[1].hp===3"),
 ('Jungle Frenzy','Madagascar','Russia',[(5,0,12,14,'{}'),A(0,16),A(0,18)],1,[(16,14)],'units[1].frenzy.until===8&&units[1].hp===3'),
 ('Lemur Summon','Madagascar','Russia',[(5,0,12,14,'{}'),A(0,20)],2,[(13,14)],'units.at(-1).i===LEMUR&&units.at(-1).s===0'),
 ('Lemur Sabotage','Madagascar','Russia',[(28,0,12,14,"{master:'0-2',nativeSide:0}"),A(6,17),(5,0,2,2,'{}'),A(0,30)],0,[(17,14)],'units[1].disabled===9&&units[0].s===2&&dist(units[0],units[1])===1'),
 ('Lemur Harassment','Madagascar','Russia',[(28,0,12,14,"{master:'0-2',nativeSide:0}"),A(0,16),(5,0,2,2,'{}'),A(0,30)],1,[(16,14),(15,14)],'units[1].hp===2&&units[1].harried&&units[0].s===2&&units[0].q===15'),
 ('Fire Squad','Nepal','Russia',[(4,0,12,14,'{}'),(0,0,14,14,'{used:true}'),A(0,20)],2,[(14,14)],'!units[1].used'),
 ('Fire Squad after firing','Nepal','Russia',[(4,0,12,14,'{used:true}'),(0,0,14,14,'{used:true}'),A(0,20)],2,[(14,14)],'!units[1].used'),
 ('Kukris Tornado','Nepal','Russia',[(5,0,12,14,'{}'),A(0,13)],1,[],'units[1].hp===1'),
 ('Drowning','Solomon Islands','Russia',[(14,0,9,14,'{}'),A(3,9,15)],1,[(9,15)],'!units[1].hp'),
 ('Raider Sabotage','Solomon Islands','Russia',[(14,0,12,14,'{}'),A(6,13)],2,[(13,14)],'units[1].hp===6&&units[1].immobile===8'),
 ('Shark Summon','Solomon Islands','Russia',[(4,0,8,14,'{cool:{}}'),A(0,20)],1,[(9,14)],'units.at(-1).i===SHARK'),
 ('Shark Bite','Solomon Islands','Russia',[(15,0,9,14,'{}'),A(3,9,15),(0,0,2,2,'{}'),A(0,30)],0,[(9,15)],'!units[1].hp&&!units[0].hp'),
 ('Eagle Summon','Solomon Islands','Russia',[(5,0,12,14,'{cool:{}}'),A(0,20)],1,[(14,14)],'units.at(-1).i===EAGLE'),
 ('Swoop','Solomon Islands','Russia',[(16,0,12,14,'{}'),A(0,14),(0,0,2,2,'{}')],0,[(14,14)],'units[1].hp===1&&!units[0].hp'),
 ('Detonation','USA','Russia',[(8,0,12,14,'{}'),A(0,14),(0,0,2,2,'{}')],0,[(14,14)],'units[1].hp===1&&!units[0].hp'),
 ('Bunker','Solomon Islands','Russia',[(5,0,12,14,'{cool:{}}'),A(0,30)],2,[(13,14)],'tile(13,14).bunker&&tile(13,14).hp===5'),
 ('Triple Threat','Mongolia','Russia',[(18,0,12,14,'{}'),A(6,16)],0,[(16,14)],'units[1].hp===5'),
 ('TNT Arrow','Mongolia','Russia',[(18,0,12,14,'{}'),A(0,16),A(1,17)],-1,[(16,14)],'units[1].hp===2&&units[2].hp===2'),
 ('Ghost Summon','Mongolia','Russia',[(4,0,12,14,'{}'),A(0,20)],0,[(13,14)],'units.at(-1).i===GHOST'),
 ('Engine Lance','Mongolia','Russia',[(4,0,11,14,'{}'),A(6,14)],1,[(14,14),(13,14),(11,14)],'units[1].hp===4'),
 ('Burning Fear','Mongolia','Russia',[(4,0,12,14,'{}'),A(0,13)],2,[],'units[1].hp===2&&units[1].suppressed===7'),
 ('Garden','Mongolia','Russia',[(5,0,12,14,'{}'),A(0,20)],0,[(14,14)],'units.at(-1).i===SNAKE'),
 ('Gaia','Mongolia','Russia',[(5,0,12,14,'{}'),(21,2,15,14,'{}'),A(0,20)],1,[(15,14)],'units[1].s===0&&units[1].handler===units[0].uid'),
 ('Mole','Mongolia','Russia',[(5,0,12,14,'{}'),A(0,20)],2,[],'units[0].buried'),
 ('Possession','Mongolia','Russia',[(19,0,12,14,"{master:'0-2'}"),A(0,13),(4,0,2,2,'{}'),A(1,30)],2,[(13,14)],'units[1].s===0&&!units[0].hp'),
 ('Venom','Mongolia','Russia',[(20,0,12,14,'{}'),A(0,14),(0,0,2,2,'{}')],1,[(14,14)],'units[1].hp===2&&units[1].poison===8'),
]
for k,(key,slot,damage) in enumerate([('Wolf',21,1),('Worm',22,3)]):
 CASES.append((key,'Mongolia','Russia',[(slot,0,12,14,'{}'),A(2,13),(0,0,2,2,'{}'),A(0,30)],-1,[(13,14)],f'units[1].hp==={3-damage}'))
CASES+=[
 ('Crocodile Bite','Mongolia','Russia',[(17,0,9,14,'{}'),A(3,9,15),(0,0,2,2,'{}'),A(0,30)],-1,[(9,15)],'units[1].hp<units[1].max'),
 # Native wildlife in the hands of Baatar. Slot W+n is the n-th special ability of an animal.
 ('Rock On','Mongolia','Russia',[(13,0,'R-1','R','{}'),A(6,'R-3','R'),(0,0,2,2,'{}'),A(0,30)],0,[('R-3','R')],'units[1].hp===5&&!window.K0.rock','highlands'),
 ('Final Roar','Mongolia','Russia',[(13,0,12,14,'{}'),A(0,14),(0,0,2,2,'{}'),A(0,30)],1,[],'dist(units[0],units[1])>=6&&units[1].hp===3'),
 ('Enraged','Mongolia','Russia',[(13,0,12,14,'{}'),(0,0,2,2,'{}'),A(0,30)],2,[],'moveLimit(units[0])===7'),
 ('Death Roll','Mongolia','Russia',[(17,0,9,14,'{}'),A(3,9,15),(0,0,2,2,'{}'),A(0,30)],0,[(9,15)],'!units[1].hp'),
 ('Tail Slap','Mongolia','Russia',[(17,0,9,14,'{}'),A(11,9,15),(0,0,2,2,'{}'),A(0,30)],1,[(9,15)],'units[1].disabled===8&&units[1].hp===units[1].max'),
 ('Feeding Frenzy','Mongolia','Russia',[(17,0,9,14,'{}'),(0,0,2,2,'{}'),A(0,30)],2,[],'moveLimit(units[0])===9'),
 ("It's Dinner",'Mongolia','Russia',[(22,0,12,14,'{}'),A(6,15),(0,0,2,2,'{}'),A(0,30)],0,[(15,14)],'!units[1].hp&&dist(units[0],units[1])===1'),
 ('Poison Spitter','Mongolia','Russia',[(22,0,12,14,'{}'),A(0,15),(0,0,2,2,'{}'),A(0,30)],1,[(15,14)],'units[1].hp===2'),
 ('Honk of Doom','Mongolia','Russia',[(29,0,12,14,'{}'),A(0,14),(0,0,2,2,'{}'),A(0,30)],0,[],'units[1].honked>=7'),
 ('Duck Duck GOOSE','Mongolia','Russia',[(29,0,12,14,'{}'),A(0,17),(0,0,2,2,'{}'),A(0,30)],1,[(17,14)],'units[1].hp===1&&dist(units[0],units[1])===1'),
 ('Green Poop','Mongolia','Russia',[(29,0,12,14,'{}'),(0,0,2,2,'{}'),A(0,30)],2,[(14,14)],"effects.filter(e=>e.kind==='poop').length===3"),
 ('Bear Maul','Mongolia','Russia',[(30,0,12,14,'{}'),A(0,13),(0,0,2,2,'{}'),A(0,30)],0,[(13,14)],'!units[1].hp'),
 ('Stunning Roar','Mongolia','Russia',[(30,0,12,14,'{}'),A(0,14),(0,0,2,2,'{}'),A(0,30)],1,[],'units[1].immobile===8'),
 ('Wrath of Bear','Mongolia','Russia',[(30,0,12,14,'{}'),A(6,13),(0,0,2,2,'{}'),A(0,30)],2,[(13,14)],'units[1].hp===5'),
 ('Squeeze of Death','Mongolia','Russia',[(31,0,12,14,'{}'),A(0,13),(0,0,2,2,'{}'),A(0,30)],0,[(13,14)],'units[1].hp===1&&units[1].gripped'),
 ('Crushing Coil','Mongolia','Russia',[(31,0,12,14,'{}'),A(6,13),(0,0,2,2,'{}'),A(0,30)],2,[(13,14)],'units[1].hp===5&&units[1].disabled===8'),
 ('Mighty Kick','Mongolia','Russia',[(32,0,12,14,'{}'),(1,1,13,14,'{hp:4,max:4}'),(0,0,2,2,'{}'),A(0,30)],0,[(13,14)],'units[1].hp===1&&units[1].q>13'),
 ('Stampede','Mongolia','Russia',[(32,0,12,14,'{}'),A(0,14),(0,0,2,2,'{}'),A(0,30)],1,[(15,14)],'units[1].hp===2&&units[0].q>13'),
 ('Chicken Feed','Mongolia','Russia',[(32,0,12,14,'{}'),A(0,13,x='{hp:2}'),(0,0,2,2,'{}'),A(0,30)],2,[(13,14)],'!units[1].hp'),
 ('Swarming Bomb','Solomon Islands','Russia',[(15,0,9,14,'{}'),A(11,9,16),(0,0,2,2,'{}'),A(0,30)],1,[(9,16)],'units[1].hp===3&&!units[0].hp'),
 # Partner abilities belong to movement. A partner button replaces the target and Confirm.
 ('Transport','Russia','USA',[(11,0,12,14,'{}'),(0,0,13,14,'{}'),A(0,30)],1,[],'units[1].carrier===units[0].uid&&passengers(units[0]).length===1','dutch','Board Assault'),
 ('Swim with','Solomon Islands','Russia',[(4,0,9,14,'{}'),(15,0,9,15,'{}'),A(0,30)],2,[],'!!partner(units[0])','dutch','Swim with'),
]
part,parts=map(int,os.getenv('SHARD','0/1').split('/'))
only=os.getenv('ONLY')
fails=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
 c=b.new_context(viewport=dict(width=1280,height=800) if desktop else dict(width=390,height=760),has_touch=not desktop,is_mobile=not desktop)
 p=c.new_page();p.set_default_timeout(6000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(e.stack))
 def serve(route):
  path=route.request.url.split('localhost/')[-1].split('?')[0] or 'index.html'
  if 'three.module' in path:return route.fulfill(path='node_modules/three/build/three.module.js',content_type='application/javascript',headers={'Access-Control-Allow-Origin':'*'})
  if path=='game.js':return route.fulfill(body=Path(path).read_text().replace('/* browser harness */','renderer.setAnimationLoop(null);window.run=x=>eval(x)'),content_type='application/javascript')
  return route.fulfill(path=path) if Path(path).is_file() else route.fulfill(status=404)
 p.route('**/*',serve)
 p.add_init_script(f"localStorage.setItem('ironFront.style','{os.getenv('STYLE','modern')}')")
 p.goto('http://localhost/')
 run=lambda x:p.evaluate('x=>run(x)',x)
 run("""window.tapAt=(q,r)=>{const t=tile(q,r);camera.updateMatrixWorld();scene.updateMatrixWorld(true)
  const v=new T.Vector3(t.x,footing(t)+.08,t.z).project(camera),b=renderer.domElement.getBoundingClientRect()
  return [b.left+(v.x+1)/2*b.width,b.top+(1-v.y)/2*b.height]};0""")
 def tap(q,r):
  x,y=run(f'tapAt({q},{r})')
  p.mouse.click(x,y) if desktop else p.touchscreen.tap(x,y)
 def press(sel):
  p.locator(sel).first.click() if desktop else p.locator(sel).first.tap()
 count=0
 for case in CASES[part::parts]:
  name,blue,red,units,slot,taps,want=case[:7];field=case[7] if len(case)>7 else 'dutch';partner=case[8] if len(case)>8 else None
  if only and only!=name:continue
  count+=1
  try:
   run(f"""mode='local';role=0;setup=true;$('menu').hidden=true;$('builder').hidden=true;$('map').value='{field}';$('f1').value='{blue}';$('f2').value='{red}';victoryMode='annihilation';build()
    window.K0=tiles.find(t=>t.rock&&t.q>8&&t.q<28&&t.r>3&&t.r<20&&[-1,-3].every(k=>(h=>h&&!h.block&&!h.rock&&!h.tree&&!h.water&&!h.building)(tile(t.q+k,t.r))));window.T0=tiles.find(t=>t.tree&&t.q>5&&t.q<15&&t.r>3&&t.r<20&&!tile(t.q-1,t.r).block);resize();0""")
   tree=run('[window.T0?.q||0,window.T0?.r||0]');rock=run('[window.K0?.q||0,window.K0?.r||0]')
   fix=lambda q,r:(rock[0]+int(q[1:] or 0),rock[1]) if str(q)[0]=='R' else (tree[0]-1 if q=='T-1' else tree[0] if q=='T' else q,tree[1] if r=='T' else r)
   for i,s,q,r,x in units:
    q,r=fix(q,r);run(f"spawn({i},{s},{q},{r});Object.assign(units.at(-1),{{cool:{{}}}},{x});0")
   run("Math.random=()=>.97;setup=false;finished=false;side=0;phase="+('0' if partner else '1')+";round=7;priority=0;units.forEach(u=>{if(!u.hp)u.g.visible=false});selected=null;const a=units[0],g=cell(a);const far=Math.max(3,...units.filter(u=>dist(u,a)<9).map(u=>dist(u,a)));panX=g.x+far*.9;panZ=g.z;panY=0;zoom=.4+far*.09;angle=0;cam();update();0")
   q,r=fix(units[0][2],units[0][3]);tap(q,r)
   assert run('selected===units[0]'),'actor was not selected by tapping it'
   before=run("JSON.stringify([units.map(u=>[u.hp,u.used,u.cool]),effects.length])")
   key=run(f"info(selected,{slot}).key")
   if slot==-1:press('button:text-matches("^(TNT Arrow|Maul|Bite|Eruption|Peck|Swipe)$")')
   else:p.evaluate("k=>{const b=document.querySelector(`[data-skill=\"${CSS.escape(k)}\"]`);b.scrollIntoView();b.id='skillUnderTest'}",str(key));press('#skillUnderTest')
   assert not p.locator('#abilityCard p').count(),'blocked: '+p.locator('#abilityCard').inner_text()
   assert before==run("JSON.stringify([units.map(u=>[u.hp,u.used,u.cool]),effects.length])"),'opening the card changed the battle'
   press('#abilityCard button')
   for spot in taps:tap(*fix(*spot))
   if key not in [19,20,'Let Them Bleed','grow','Cloaking Aura','Māori Rage','enraged','feeding']:
    if taps:assert before==run("JSON.stringify([units.map(u=>[u.hp,u.used,u.cool]),effects.length])"),'aiming spent a resource'
    press(f'button:text-matches("^{partner}")' if partner else 'button:text-matches("^(Confirm|Deploy$|Heal|Repair|Hide|Call|Build|Summon|Fire|Burn|Throw|Raise|Hunt|Charge|Attack)")')
   assert run(want),'no effect: '+run("JSON.stringify([units.map(u=>[u.name,u.hp,u.q,u.r,u.used,u.cool]),$('log').textContent])")
   assert not errors,errors
  except Exception as e:
   fails.append(name);print('FAIL',name,str(e)[:420],flush=True);errors.clear()
   run("document.querySelectorAll('dialog[open]').forEach(d=>d.close());0")
 b.close()
print(count-len(fails),'of',count,'abilities completed by','mouse on desktop' if desktop else 'touch on 390px')
sys.exit(bool(fails))
