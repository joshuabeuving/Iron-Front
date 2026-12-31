"""Use npm run dev with a fresh IRON_TEST_DB for each run."""
from playwright.sync_api import sync_playwright
from shutil import which
from pathlib import Path
import tempfile
import os

url=os.getenv('TEST_URL','http://127.0.0.1:3061')
steppe='STEPPE' in os.environ
pin=os.getenv('TEST_PIN','061')
with sync_playwright() as pw:
 profiles=[tempfile.mkdtemp() for _ in range(3)]
 errors=[]
 def visit(n):
  c=pw.chromium.launch_persistent_context(profiles[n],executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'],viewport=dict(width=390,height=760),has_touch=True)
  p=c.pages[0]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('console',lambda e:errors.append(e.text) if e.type=='error' and not any(code in e.text for code in ['403','503']) else None)
  style=os.getenv('STYLE','modern')
  p.add_init_script(f"localStorage.setItem('ironFront.style','{['retro','modern','retro'][n] if style=='mixed' else style}')")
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
  p.tap('#factions button:last-child' if steppe else '#factions button:nth-child(2)')
  saved(p)
  p.tap('#cards .unitcard:last-child .plus')
  saved(p)
  assert p.inner_text('#cards .unitcard:last-child > strong')=='1'
  p.tap('#buildNext')
  saved(p)
 def run(p,x):return p.evaluate('x=>run(x)',x)
 a=join(0)
 a.tap('#buildBody button:nth-child(2)')
 a.tap('#steppePick' if steppe else '#pacificPick')
 if steppe:a.select_option('#packChoice','extreme')
 a.tap('#buildNext')
 saved(a)
 army(a,0)
 a.context.close()
 b=join(1)
 army(b,1)
 assert run(b,"units.length===6&&packMode==='extreme'&&units[0].i===RIDER" if steppe else 'units.length===4')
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
 # Drop the response after the real backend commits the move.
 seen=[]
 def lose_first_ack(route):
  data=route.request.post_data_json
  if data.get('op')=='order':
   seen.append(data['action'])
   if len(seen)==1:
    reply=route.fetch()
    assert reply.ok
    route.fulfill(status=503,body='temporary fault')
    return
  route.continue_()
 p.route('**/api/battle',lose_first_ack)
 run(p,"performMove(units[side],tile(side?33:1,12))")
 p.wait_for_function("document.querySelector('#saveNote').textContent.includes('retrying')")
 saved(p)
 assert run(p,'units[side].spent')==1
 assert len(seen)==2 and seen[0]==seen[1]
 code=p.evaluate("pin=>JSON.parse(localStorage['iron.battle.'+pin]).token",pin)
 p.context.close()
 c=visit(2)
 c.locator('#savedGames summary').tap()
 c.fill('#recovery',code)
 c.tap('#joinSave')
 saved(c)
 assert run(c,'role')==turn and run(c,'units[side].spent')==1
 c.context.close()
 print('Lost acknowledgement, same-ID retry and private recovery on separate device passed',flush=True)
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
