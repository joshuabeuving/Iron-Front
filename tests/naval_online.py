"""Two real clients and the real backend: drive, sail, deploy, reload, fire.

Use npm run dev with a fresh IRON_TEST_DB. Client 0 plays in Retro, client 1 in Modern.
"""
import os,tempfile
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

url=os.getenv('TEST_URL','http://127.0.0.1:3061')
pin=os.getenv('TEST_PIN','066')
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
  assert run(p,x) is not False,x
  p.wait_for_timeout(120);saved(p)
 def army(p,nation):
  p.tap(f'#factions button[data-nation="{nation}"]');saved(p)
  p.locator('#tabs button',has_text='Naval').tap()
  p.tap('#cards .plus');saved(p)
  p.locator('#tabs button',has_text='Vehicles').tap()
  p.locator('#cards .unitcard',has_text='Tank').locator('.plus').tap();saved(p)
  p.tap('#buildNext');saved(p)
 a=visit(0)
 a.locator('#buildBody button',has_text='Annihilation').tap()
 a.tap('#tulip');a.tap('#buildNext');saved(a)
 army(a,'Nepal');b=visit(1);army(b,'Mongolia')
 pages=[a,b]
 def turn():
  # The seat that may act now, after both clients have the same revision.
  for p in pages:p.reload();p.tap('#online');p.fill('#pin',pin);p.tap('#joinSave');saved(p)
  states=[run(p,'JSON.stringify([side,phase,round])') for p in pages]
  assert states[0]==states[1],states
  return run(a,'side'),run(a,'phase'),run(a,'round')
 mine="units.find(u=>u.i===LEVIATHAN&&u.s===%d)"
 deployed=[False,False]
 for step in range(16):
  s,phase,rnd=turn();p=pages[s];u=mine%s
  if phase==0 and not deployed[s]:
   run(p,f"selected={u};0")
   goal="t.water&&!t.bridge" if run(p,f"[...movementField({u}).costs.keys()].some(t=>t.water&&!t.bridge)") else "true"
   order(p,f"(()=>{{const u={u},f=movementField(u).costs,to={25 if s else 9};const t=[...f.keys()].filter(t=>{goal}).sort((x,y)=>Math.abs(x.q-to)-Math.abs(y.q-to))[0];return !t||performMove(u,t)}})()")
   assert run(p,f"{u}.spent")<=6
  if phase==1 and not deployed[s] and run(p,f"!!cell({u}).water"):
   run(p,f"selected={u};update();0")
   p.tap('#deployButton');assert 'Deployment is permanent. This unit cannot move again.' in p.inner_text('#deployWarning')
   p.locator('button',has_text='Confirm deployment').tap();p.wait_for_timeout(120);saved(p);deployed[s]=rnd
  if all(deployed):break
  p.tap('#next');saved(p)
 assert all(deployed),deployed
 turn()
 for p in pages:
  for s in (0,1):
   assert run(p,f"[{mine%s}.deployed,{mine%s}.hp,{mine%s}.s]")==[deployed[s],5,s],(s,deployed)
   run(p,'for(let k=0;k<200;k++){animateNaval.last=0;animateNaval(.05)}')
 seen=[run(p,"[look.retro,...units.filter(u=>u.i===LEVIATHAN&&u.g.visible).map(u=>u.shape.deploy)]") for p in pages]
 assert seen[0][0] and not seen[1][0] and all(1 in x[1:] for x in seen),seen
 # The backend, not only the browser, refuses to move a deployed Leviathan.
 while True:
  s,phase,_=turn();p=pages[s]
  if phase==0:break
  p.tap('#next');saved(p)
 before=run(p,f"JSON.stringify([{mine%s}.q,{mine%s}.r])")
 reply=run(p,f"(()=>{{const u={mine%s};u.deployed=undefined;const r=requestOrder('move',u,tile(u.q,u.r+1));return r}})()")
 p.wait_for_timeout(1200);turn()
 assert run(p,f"JSON.stringify([{mine%s}.q,{mine%s}.r])")==before
 a.context.close();b.context.close()
 assert not errors,errors
 print('Retro and Modern clients: naval roster, sailing, deployment, reload and server refusal passed')
