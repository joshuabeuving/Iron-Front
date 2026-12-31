"""Two real clients and the real backend with native wildlife on any map.

Use npm run dev with a fresh IRON_TEST_DB. MAP picks the battlefield, WILDLIFE=off checks the
empty one. Client 0 plays in Retro, client 1 in Modern. The server alone moves the animals.
"""
import json,os,tempfile,time
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

url=os.getenv('TEST_URL','http://127.0.0.1:3061')
pin=os.getenv('TEST_PIN','071')
field=os.getenv('MAP','steppe');wild=os.getenv('WILDLIFE','on')!='off'
native={'snow':'30','grass':'32','amazon':'31','dutch':'29','highlands':'13','steppe':'21,21,21,22','guadalcanal':'17,17'}[field]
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
 def army(p,nation):
  p.tap(f'#factions button[data-nation="{nation}"]');saved(p)
  for tab,unit,n in [('Ground Units','Assault',4),('Vehicles','Tank',1)]:
   p.locator('#tabs button',has_text=tab).tap()
   for _ in range(n):p.locator('#cards .unitcard',has_text=unit).first.locator('.plus').tap();saved(p)
  p.tap('#buildNext');saved(p)
 a=visit(0)
 a.locator('#buildBody button',has_text='Annihilation').first.tap()
 a.tap(f'#factions [data-map={field}]')
 assert a.locator('#buildBody input[type=checkbox]').count()==1 and a.is_checked('#wildlifeToggle')
 if not wild:a.tap('#wildlifeToggle');assert a.inner_text('#wildlifeState')=='OFF'
 a.tap('#buildNext');saved(a);army(a,'Russia')
 b=visit(1);army(b,'USA');pages=[a,b]
 def turn(fresh=False):
  if fresh:
   for p in pages:p.reload();p.tap('#online');p.fill('#pin',pin);p.tap('#joinSave');saved(p)
  for n in range(80):
   if n%8==0:
    for p in pages:p.evaluate("dispatchEvent(new Event('online'))")
    a.wait_for_timeout(200)
   states=[run(p,'JSON.stringify([side,phase,round,revision])') for p in pages]
   if states[0]==states[1]:break
   a.wait_for_timeout(250)
  assert states[0]==states[1],states
  return run(a,'side'),run(a,'phase'),run(a,'round')
 turn()
 for p in pages:assert run(p,"units.filter(native).map(u=>u.i).join()")==(native if wild else ''),run(p,"units.map(u=>u.i).join()")
 for p in pages:assert run(p,'wildlifeEnabled')==wild
 board="JSON.stringify(units.filter(u=>!u.redacted&&!u.buried).map(u=>[u.uid,u.i,u.q,u.r,u.hp,u.max,u.immobile||0,u.disabled||0,u.honked||0,u.hasteUntil||0,u.gripped||0,u.pursuit||0,u.lastActivation||0,u.s===2?JSON.stringify(u.cool||{}):0]).sort())"
 ground="JSON.stringify([effects.filter(e=>e.kind==='poop').map(e=>[e.q,e.r,e.until]).sort(),tiles.filter(t=>t.rock).length,wildlifeEnabled])"
 def same(label):
  x,y=[{r[0]:r for r in json.loads(run(q,board))} for q in pages]
  # Whom an animal hunts is only told to players who can see that unit.
  for k in x.keys()&y.keys():
   u,v=x[k][:],y[k][:]
   if not u[11] or not v[11]:u[11]=v[11]=0
   assert u==v,(label,u,v)
  assert run(a,ground)==run(b,ground),label
  return len([k for k in x.keys()&y.keys() if x[k][0].startswith('2-')])
 # March on the nearest animal so the two meet, and shoot whatever is in range.
 walk="""(()=>{const u=units.filter(u=>u.s===side&&u.hp>0&&!(u.spent>0)&&!u.gripped&&pointsLeft(u)>0)[%d];if(!u)return 'none'
  const f=movementField(u).costs,aim=units.filter(v=>v.s===2&&v.hp>0&&v.q!=null&&!v.redacted).sort((x,y)=>dist(u,x)-dist(u,y))[0]||{q:17,r:12}
  const t=[...f.keys()].filter(t=>t!==cell(u)&&!blocked(u,t)).sort((x,y)=>dist(x,aim)-dist(y,aim))[0]
  if(!t||dist(t,aim)>=dist(u,aim)||dist(u,aim)<5)return 'none';selected=u;performMove(u,t);return 'moved'})()"""
 fire="""(()=>{const u=units.filter(u=>u.s===side&&u.hp>0&&!u.used)[%d];if(!u)return 'none';selected=u;combatStyle='shoot'
  const v=units.filter(v=>v.s!==side&&v.hp>0&&v.g.visible&&!v.redacted&&dist(u,v)<=weaponRange(u)&&dist(u,v)>0&&!shotPath(u,v).some(p=>p.rock||p.building)).sort((x,y)=>(y.s===2)-(x.s===2))[0]
  if(v){act(u,v);return 'shot'}return 'none'})()"""
 began=time.time();acts=set();rounds=0;met=0
 while time.time()-began<75:
  s,phase,rnd=turn();p=pages[s]
  if run(p,'finished'):break
  if rnd!=rounds:
   turn(rnd==3);rounds=rnd;met=max(met,same('round '+str(rnd)))
   if wild:acts|={k for k in run(a,"units.filter(u=>native(u)&&u.lastAction).map(u=>u.lastAction.k)") if k}
   if wild:assert run(a,"units.filter(u=>native(u)&&u.hp>0&&u.s===2).every(u=>u.lastActivation===round-1||round===1||u.redacted||u.gripped||u.max&&u.uid)")
   if rnd>=5:break
  n=0
  for _ in range(8):
   p.wait_for_function("run('!units.some(u=>u.travel)')")
   rev=run(p,'revision');got=run(p,(walk if phase==0 else fire)%n)
   if got!='none':
    try:p.wait_for_function('r=>run("revision")>r',arg=rev,timeout=2500);saved(p);continue
    except Exception:pass
   n+=1
   if n>4:break
  was=run(p,'[side,phase,round].join()')
  for _ in range(3):
   p.tap('#next');p.wait_for_timeout(200);saved(p)
   if run(p,'[side,phase,round].join()')!=was:break
 assert rounds>=4,rounds
 if wild:
  # A client cannot give orders to a wild animal.
  s=turn()[0];p=pages[s];before=run(p,board)
  run(p,"(()=>{const u=units.find(u=>native(u)&&u.hp>0&&u.s===2);if(u){selected=u;ability=0;castAbility(u,cell(u));requestOrder('attack',u,units.find(v=>v.s===side&&v.hp>0));ability=null}return 0})()")
  p.wait_for_timeout(900);turn(True);assert run(p,board)==before,'a wild animal obeyed a client'
 turn(True);same('after reload')
 assert not errors,errors
 print(f'{field} wildlife {"on" if wild else "off"}: {rounds} rounds, identical animals on both screens',sorted(acts))
