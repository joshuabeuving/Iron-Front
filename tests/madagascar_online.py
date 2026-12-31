"""Two real clients and the real backend on Madagascar: sail, land, unload, shoot barrels, reload.

Use npm run dev with a fresh IRON_TEST_DB. Client 0 plays in Retro, client 1 in Modern.
"""
import os,tempfile
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

url=os.getenv('TEST_URL','http://127.0.0.1:3061')
pin=os.getenv('TEST_PIN','067')
with sync_playwright() as pw:
 profiles=[tempfile.mkdtemp() for _ in range(2)]
 errors=[]
 def visit(n):
  c=pw.chromium.launch_persistent_context(profiles[n],executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'],viewport=dict(width=390,height=760),has_touch=True)
  p=c.pages[0];p.set_default_timeout(20000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.add_init_script(f"if(!localStorage['ironFront.style'])localStorage.setItem('ironFront.style','{['retro','modern'][n]}')")
  p.route('**/three.module.js',lambda r:r.fulfill(path='node_modules/three/build/three.module.js',content_type='application/javascript',headers={'Access-Control-Allow-Origin':'*'}))
  p.route('**/game.js',lambda r:r.fulfill(body=Path('game.js').read_text().replace('/* browser harness */','renderer.setAnimationLoop(null); window.run=x=>eval(x)'),content_type='application/javascript'))
  p.goto(url);p.tap('#online');p.fill('#pin',pin);p.tap('#joinSave');saved(p)
  return p
 def saved(p):p.wait_for_function("document.querySelector('#saveNote').textContent==='Battle saved'&&!document.body.classList.contains('saving')")
 def run(p,x):return p.evaluate('x=>run(x)',x)
 def order(p,x):
  p.wait_for_function("run('!units.some(u=>u.travel)')")
  assert run(p,x) is not False,(x[:60],run(p,"JSON.stringify([side,phase,round,mode,units.filter(u=>isCarrier(u)||u.carrier).map(u=>[u.name,u.q,u.r,u.used,u.spent,u.carrier,u.hp]),document.querySelector('#log').textContent.slice(0,200)])"))
  p.wait_for_timeout(120);saved(p)
 def army(p,nation,*rows):
  p.tap(f'#factions button[data-nation="{nation}"]');saved(p)
  for tab,unit,n in rows:
   p.locator('#tabs button',has_text=tab).tap()
   for _ in range(n):p.locator('#cards .unitcard',has_text=unit).first.locator('.plus').tap();saved(p)
  p.tap('#buildNext');saved(p)
 a=visit(0)
 a.locator('#buildBody button',has_text='Domination').tap()
 a.tap('#madagascarPick');assert 'Amphibious invasion' in a.inner_text('#mapChoice');a.tap('#buildNext');saved(a)
 army(a,'Russia',('Ground Units','Assault',3),('Vehicles','Tank',1),('Naval','Leviathan',1));b=visit(1);army(b,'USA',('Ground Units','Assault',4),('Vehicles','Tank',1))
 pages=[a,b]
 def turn(fresh=False):
  # Both screens follow the server by themselves; a reload proves the stored battle is complete.
  if fresh:
   for p in pages:p.reload();p.tap('#online');p.fill('#pin',pin);p.tap('#joinSave');saved(p)
  for n in range(60):
   if n%8==0:
    for p in pages:p.evaluate("dispatchEvent(new Event('online'))")
    a.wait_for_timeout(200)
   states=[run(p,'JSON.stringify([side,phase,round,revision])') for p in pages]
   if states[0]==states[1]:break
   a.wait_for_timeout(250)
  assert states[0]==states[1],states
  return run(a,'side'),run(a,'phase'),run(a,'round')
 assert run(a,'look.retro') and not run(b,'look.retro')
 boat="units.find(u=>isCarrier(u))";landed=False;fired=False;rest=0
 for step in range(28):
  s,phase,rnd=turn();p=pages[s]
  for q in pages:
   assert run(q,"units.filter(isCarrier).length")==1 and run(q,f"{boat}.s")==0
   # Nobody within five hexes: the backend never sends the beast.
   far=run(a if q is a else b,f"!units.some(u=>u.s==={pages.index(q)}&&u.hp>0&&!u.carrier&&dist(u,{{q:29,r:4}})<=14)")
   if far and rnd==1:assert run(q,"!lizard()"),'hidden beast leaked'
  if s==0 and phase==0 and not landed:
   if run(p,f"!!cell({boat}).water&&pointsLeft({boat})>0&&!{boat}.used"):
    order(p,f"(()=>{{const u={boat},o=beachOptions(u),t=o.shores.filter(t=>t.neighbors.some(n=>exitTile(t,n))).sort((a,b)=>o.cost.get(a)-o.cost.get(b)||a.q-b.q)[0],f=movementField(u).costs;selected=u;for(let x=t;x&&x!==cell(u);x=o.prev.get(x))if(f.has(x))return performMove(u,x)!==false;return false}})()")
    assert run(p,f"passengers({boat}).length")==4
   if not run(p,f"!!cell({boat}).water"):
    for _ in range(4):
     if run(p,f"(()=>{{const u={boat},v=passengers(u)[0];return !!v&&u.neighbors!==0&&cell(u).neighbors.some(t=>exitTile(u,t,v))&&pointsLeft(v)>0}})()"):
      order(p,f"(()=>{{const u={boat},v=passengers(u)[0],t=cell(u).neighbors.find(t=>exitTile(u,t,v));selected=u;return disembark(u,v,t)}})()")
    left=run(p,f"passengers({boat}).length");landed=left<4;print('ashore',4-left,'round',rnd,flush=True)
  if s==1 and phase==0 and rnd<=4:
   order(p,"(()=>{const u=units.find(u=>u.s===1&&vehicle(u)),t=tile(23,6),f=movementField(u).costs,g=[...f.keys()].filter(x=>!blocked(u,x)).sort((x,y)=>dist(x,t)-dist(y,t))[0];selected=u;return performMove(u,g)!==false})()") if run(p,"(()=>{const u=units.find(u=>u.s===1&&vehicle(u));return dist(u,{q:23,r:6})>3})()") else None
  if s==1 and phase==1 and not fired and run(p,"(()=>{const u=units.find(u=>u.s===1&&vehicle(u));return tiles.some(t=>t.prop==='barrel'&&t.hp&&!propIssue(u,t))})()"):
   run(p,"(()=>{const u=units.find(u=>u.s===1&&vehicle(u)),t=tiles.filter(t=>t.prop==='barrel'&&t.hp&&!propIssue(u,t)&&![...propZone(t)].includes(cell(u)))[0]||tiles.find(t=>t.prop==='barrel'&&t.hp&&!propIssue(u,t));selected=u;propAim={u,t};update();return 0})()")
   assert 'explosion 2 HP' in p.inner_text('#detail')
   p.locator('#panel button, button',has_text='Fire at barrels').first.tap();p.wait_for_timeout(150);saved(p);fired=True
   props=[None,None];turn(True)
   for k,q in enumerate(pages):props[k]=run(q,"JSON.stringify(snapshot().props)")
   assert props[0]==props[1],props;print('barrels agree',props[0][:60],flush=True)
  if landed and fired:break
  p=pages[run(pages[0],'side')];p.tap('#next');p.wait_for_timeout(250);saved(p)
 assert landed and fired,(landed,fired)
 turn(True)
 same="JSON.stringify(units.filter(u=>u.s===%d&&u.hp>0).map(u=>[u.uid,u.q,u.r,u.hp,u.carrier||null]))"
 for s in (0,1):
  own=run(pages[s],same%s);assert '"' in own
 assert not errors,errors
 print('Madagascar online: landing, unloading, barrels, hidden beast and reloads passed')
