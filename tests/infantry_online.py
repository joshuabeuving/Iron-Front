"""Two real clients and the real backend: core infantry orders, and nothing hidden reaches the enemy.

Every response the opponent receives is searched. Client 0 plays in Retro, client 1 in Modern.
"""
import json,os,tempfile
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

url=os.getenv('TEST_URL','http://127.0.0.1:3061')
pin=os.getenv('TEST_PIN','073')
with sync_playwright() as pw:
 errors=[];heard=[[],[]]
 def visit(n):
  c=pw.chromium.launch_persistent_context(tempfile.mkdtemp(),executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'],viewport=dict(width=390,height=760),has_touch=True)
  p=c.pages[0];p.set_default_timeout(20000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  def note(r):
   if '/api/' in r.url:
    try:heard[n].append(r.text())
    except Exception:pass
  p.on('response',note)
  p.add_init_script(f"if(!localStorage['ironFront.style'])localStorage.setItem('ironFront.style','{['retro','modern'][n]}')")
  p.route('**/three.module.js',lambda r:r.fulfill(path='node_modules/three/build/three.module.js',content_type='application/javascript',headers={'Access-Control-Allow-Origin':'*'}))
  p.route('**/game.js',lambda r:r.fulfill(body=Path('game.js').read_text().replace('/* browser harness */','renderer.setAnimationLoop(null); window.run=x=>eval(x)'),content_type='application/javascript'))
  enter(p);return p
 def enter(p):p.goto(url);p.tap('#online');p.fill('#pin',pin);p.tap('#joinSave');saved(p)
 def saved(p):p.wait_for_function("document.querySelector('#saveNote').textContent==='Battle saved'&&!document.body.classList.contains('saving')")
 def run(p,x):return p.evaluate('x=>run(x)',x)
 def army(p,nation):
  p.tap(f'#factions button[data-nation="{nation}"]');saved(p)
  p.locator('#tabs button',has_text='Ground Units').tap()
  for unit,n in (('Frontline infantry',1),('Keeps infantry alive',2),('Anti-vehicle specialist',1),('Long-range scout',2)):
   for _ in range(n):p.locator('#cards .unitcard',has_text=unit).first.locator('.plus').tap();saved(p)
  p.tap('#buildNext');saved(p)
 a=visit(0);a.locator('#buildBody button',has_text='Annihilation').first.tap();a.tap('#buildNext');saved(a)
 army(a,'New Zealand');b=visit(1);army(b,'USA');pages=[a,b]
 def level():
  for n in range(60):
   if n%6==0:
    for p in pages:p.evaluate("dispatchEvent(new Event('online'))")
   states=[run(p,'JSON.stringify([side,phase,round,revision])') for p in pages]
   if states[0]==states[1]:return json.loads(states[0])
   a.wait_for_timeout(200)
  raise AssertionError(states)
 def order(p,i,k,a_,aim):
  """k-th unit of class i uses ability a_ on the first legal hex or unit."""
  rev=run(p,'revision')
  got=run(p,"""(()=>{const u=units.filter(u=>u.s===side&&u.i===%d&&u.hp>0)[%d];if(!u)return 'no unit';selected=u
   const t=%s;if(!t)return 'no target';const rot=[0,1,2,3,4,5].find(k=>!abilityIssue(u,%d,t,k));if(rot===undefined)return abilityIssue(u,%d,t,0)
   ability=%d;placement={u,a:%d,t:cell(t),rot};castAbility(u,t);ability=placement=null;return 'sent'})()"""%(i,k,aim,a_,a_,a_,a_))
  assert got=='sent',(i,a_,got)
  p.wait_for_function('r=>run("revision")>r',arg=rev);saved(p)
 free="cell(u).neighbors.find(t=>!abilityIssue(u,%d,t))"
 done=set()
 for _ in range(12):
  s,phase,rnd,_r=level();p=pages[s];foe=pages[1-s]
  if phase==1 and s not in done:
   done.add(s);mark=len(heard[1-s])
   order(p,0,0,1,free%1);order(p,3,0,2,free%2);order(p,1,0,2,'u');order(p,1,1,1,"tiles.find(t=>dist(t,u)===3&&!abilityIssue(u,1,t))")
   order(p,2,0,1,'u');order(p,3,1,1,'u')
   own=json.loads(run(p,"JSON.stringify(effects.filter(e=>e.s===%d).map(e=>e.kind))"%s));level()
   assert own.count('tripwire')==1 and 1<=own.count('trap')<=3 and own.count('smoke')==3 and own.count('wire')==1 and 1<=own.count('barrier')<=3,own
   other=json.loads(run(foe,"JSON.stringify(effects.filter(e=>e.s===%d).map(e=>e.kind))"%s))
   assert 'tripwire' not in other and 'trap' not in other,other
   assert other.count('smoke')==3 and other.count('wire')==1 and other.count('barrier')==own.count('barrier'),other
   # Walk through everything the enemy was sent. Nothing of this side may be named there.
   def walk(x):
    if isinstance(x,dict):
     yield x
     for v in x.values():yield from walk(v)
    elif isinstance(x,list):
     for v in x:yield from walk(v)
   sent=[d for t in heard[1-s][mark:] if t.startswith('{') for d in walk(json.loads(t))];assert len(sent)>20,(s,len(sent),[t[:80] for t in heard[1-s][mark:]])
   assert not [d for d in sent if d.get('kind') in ('tripwire','trap') and d.get('s')==s],'a hidden device was sent'
   assert not [d for d in sent if d.get('secret')==s or d.get('what') in ('tripwire','trap') and d.get('secret')!=1-s],'a secret event or line was sent'
   assert not [d for d in sent if d.get('side')==s and 'Tripwire' in str(d.get('text',''))],'the log names it'
   assert run(foe,"units.filter(u=>u.s!==%d&&u.i===3&&!u.redacted).length"%(1-s))<2,'the hidden scout was sent'
   enter(foe);assert 'tripwire' not in run(foe,"JSON.stringify(effects.filter(e=>e.s===%d).map(e=>e.kind))"%s)
   enter(p);assert 'tripwire' in run(p,"JSON.stringify(effects.filter(e=>e.s===%d).map(e=>e.kind))"%s),'lost after a reload'
  if len(done)==2:break
  s,phase,rnd,_r=level();rev=run(p,'revision');p.tap('#next');p.wait_for_function('r=>run("revision")>r',arg=rev);saved(p)
 assert len(done)==2 and not errors,(done,errors)
 print('Core infantry online: six orders per side, devices kept secret in every response, reloads passed')
