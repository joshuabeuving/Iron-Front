"""Campaign UI against an isolated dev server. Use a fresh database."""
import os,sys,tempfile
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
base=os.getenv('TEST_URL','http://127.0.0.1:3062/')
steppe='STEPPE' in os.environ
pin=os.getenv('TEST_PIN','062')
with sync_playwright() as pw:
 profiles=[tempfile.mkdtemp() for _ in range(2)]
 errors=[]
 def visit(i):
  c=pw.chromium.launch_persistent_context(profiles[i],executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'],viewport=dict(width=390 if i==0 else 1150,height=800),has_touch=True)
  p=c.pages[0]
  p.set_default_timeout(22000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda e:errors.append([e.text,e.location.get('url','').split('?')[0]]) if e.type=='error' else None)
  p.on('dialog',lambda d:(print('dialog',d.message,flush=True),d.accept()))
  style=os.getenv('STYLE','modern')
  p.add_init_script(f"localStorage.setItem('ironFront.style','{['retro','modern'][i] if style=='mixed' else style}')")
  p.route('**/three.module.js',lambda route:route.fulfill(path='node_modules/three/build/three.module.js',content_type='application/javascript',headers={'Access-Control-Allow-Origin':'*'}))
  p.route('**/game.js',lambda r:r.fulfill(body=Path('game.js').read_text().replace('/* browser harness */','renderer.setAnimationLoop(null); window.run=x=>eval(x)'),content_type='application/javascript'))
  p.goto(base)
  if errors:raise Exception(errors)
  p.tap('#worldStart')
  return p
 def click(p,name):
  p.locator('#command').get_by_role('button',name=name,exact=True).first.tap()
 def wait(p):
  p.wait_for_function("document.querySelector('#saveNote').textContent==='Campaign saved'&&!document.body.classList.contains('saving')&&!document.querySelector('#command').inert")
 def open_online(i):
  p=visit(i)
  click(p,'Online Multiplayer Campaign')
  p.fill('#pin',pin);p.tap('#joinSave')
  wait(p)
  return p
 def map_view(p):
  click(p,'Map')
  p.wait_for_function("document.querySelectorAll('#command .sea svg path').length>=200")
  click(p,'+');click(p,'Reset')
  assert p.evaluate("document.querySelector('#command').scrollWidth<=innerWidth+1")
  p.locator('#command').evaluate('e=>e.scrollTop=0')
  p.screenshot(path='/tmp/strategic-'+str(p.viewport_size['width'])+'.png')
 def attack(p,enemy):
  click(p,'Recruit')
  p.locator('.forces button.primary').first.tap();wait(p)
  assert '1440' in p.inner_text('.resources')
  click(p,'Map')
  p.locator('#command main nav').get_by_text(enemy).tap()
  click(p,'Launch Invasion');wait(p)
 def field(p):
  p.locator('#unitFinder').wait_for()
  return p.evaluate("run('[round,side,phase,units.length,units[0].campaignId,units[0].spent,victoryMode]')")
 def prepare(p):
  click(p,'Invasion')
  click(p,'Auto select');wait(p)
  click(p,'Confirm army');wait(p)
 try:
  if '--online' not in sys.argv:
   a=visit(0)
   click(a,'New Solo Campaign')
   a.select_option('#homeland','NP')
   click(a,'Confirm homeland');wait(a)
   map_view(a)
   if not a.locator('#command nav').get_by_text('Invasion',exact=True).count():attack(a,'Russia')
   prepare(a)
   before=field(a);assert before[1]==0 and before[4]
   a.tap('#next');wait(a)
   before=field(a);a.context.close()
   a=visit(0);click(a,'Continue Solo Campaign');click(a,'Resume')
   assert before==field(a)
   a.tap('#leaveSave');a.context.close()
   print('Solo AI, map zoom, tactical handoff and persistent browser restart passed',flush=True)
  a=open_online(0)
  a.select_option('#homeland','MN' if steppe else 'US')
  if steppe:a.get_by_label('Steppe wildlife').select_option('extreme')
  click(a,'Confirm homeland');wait(a)
  a.context.close()
  b=open_online(1)
  assert not b.locator('#homeland option[value="MN"]' if steppe else '#homeland option[value="US"]').count()
  b.select_option('#homeland','RU')
  click(b,'Confirm homeland');wait(b)
  map_view(b)
  t=int('Your turn' in b.inner_text('#command header'))
  b.context.close()
  p=open_online(t)
  attack(p,'Russia' if not t else ('Mongolia' if steppe else 'USA'))
  prepare(p);p.context.close()
  q=open_online(1-t);prepare(q)
  before=field(q)
  if steppe:
   assert q.evaluate("run(\"packMode==='extreme'&&$('f1').value===MN\")")
   if t:assert q.evaluate("run('units.filter(wildlife).length===4')")
  q.context.close()
  p=open_online(before[1]);assert field(p)[:4]==before[:4]
  p.tap('#next');wait(p)
  after=field(p);assert before[1]!=after[1]
  p.context.close()
  q=open_online(after[1]);assert field(q)[:4]==after[:4]
  q.context.close()
  assert not errors,errors
  print('Two online profiles, independent preparations, launch, browser restart and phase handoff passed')
 except Exception:
  print(errors,flush=True)
  for c in [globals().get(name) for name in ['a','b','p','q']]:
   if c and not c.is_closed():
    print(c.inner_text('body')[:640],flush=True);c.screenshot(path='/tmp/uierror.png')
  raise
