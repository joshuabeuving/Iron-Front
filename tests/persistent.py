"""Use npm run dev with a fresh IRON_TEST_DB for each run."""
from playwright.sync_api import sync_playwright
from shutil import which
from pathlib import Path
import tempfile
import os

url=os.getenv('TEST_URL','http://127.0.0.1:3061')
pin=os.getenv('TEST_PIN','061')
with sync_playwright() as pw:
 profiles=[tempfile.mkdtemp() for _ in range(3)]
 errors=[]
 def visit(n):
  c=pw.chromium.launch_persistent_context(profiles[n],executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'],viewport=dict(width=390,height=760),has_touch=True)
  p=c.pages[0]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('console',lambda e:errors.append(e.text) if e.type=='error' and '403' not in e.text else None)
  p.route('**/three.module.js',lambda route:route.fulfill(path='node_modules/three/build/three.module.js',content_type='application/javascript',headers={'Access-Control-Allow-Origin':'*'}))
  p.route('**/game.js',lambda r:r.fulfill(body=Path('game.js').read_text().replace('/* browser harness */','renderer.setAnimationLoop(null); window.run=x=>eval(x)'),content_type='application/javascript'))
  p.goto(url)
  p.tap('#online')
  p.fill('#pin',pin)
  return p
 def saved(p):
  p.wait_for_function("document.querySelector('#saveNote').textContent==='Battle saved' && !document.body.classList.contains('saving')")
 def join(n):
  p=visit(n)
  p.tap('#joinSave')
  saved(p)
  return p
 def army(p,side):
  p.tap('#factions button:nth-child(2)')
  saved(p)
  p.tap('#cards .unitcard:last-child .plus')
  saved(p)
  assert p.inner_text('#cards .unitcard:last-child > strong')=='1'
  p.tap('#buildNext')
  saved(p)
 def run(p,x):return p.evaluate('x=>run(x)',x)
 a=join(0)
 a.tap('#buildBody button:nth-child(2)')
 a.tap('#pacificPick')
 a.tap('#buildNext')
 saved(a)
 army(a,0)
 a.context.close()
 b=join(1)
 army(b,1)
 assert run(b,'units.length===4')
 b.context.close()
 c=visit(2)
 c.tap('#joinSave')
 c.get_by_text('Seat unavailable',exact=False).wait_for()
 c.context.close()
 print('Blue prepared offline, Red deployed, third seat rejected',flush=True)
 a=join(0)
 turn=run(a,'side')
 a.context.close()
 p=join(turn)
 assert run(p,'role===side')
 run(p,"performMove(units[side],tile(side?33:1,12))")
 saved(p)
 assert run(p,'units[side].spent')==1
 p.context.close()
 p=join(turn)
 assert run(p,'units[side].spent')==1
 p.tap('#next')
 saved(p)
 assert run(p,'role!==side')
 p.tap('#leaveSave')
 p.tap('#online')
 p.tap('#mySaves')
 p.locator('#savedList article button').first.wait_for()
 assert 'Opponent' in p.inner_text('#savedList')
 p.context.close()
 print('Independent browser restart, movement points, phase handoff, dashboard passed',flush=True)
 assert not errors,errors
