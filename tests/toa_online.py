"""Two real clients and the real backend with a Toa: challenge, redirected shots, hook, execution, reload.

Use npm run dev with a fresh IRON_TEST_DB. Client 0 plays in Retro, client 1 in Modern.
"""
import json,os,tempfile,time
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

url=os.getenv('TEST_URL','http://127.0.0.1:3061')
pin=os.getenv('TEST_PIN','069')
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
  assert run(p,x) is not False,(x[:60],run(p,"JSON.stringify([side,phase,round,mode,units.filter(u=>u.hp>0).map(u=>[u.name,u.q,u.r,u.used,u.spent,u.hp,u.challenge]),document.querySelector('#log').textContent.slice(0,200)])"))
  p.wait_for_timeout(120);saved(p)
 def army(p,nation,*rows):
  p.tap(f'#factions button[data-nation="{nation}"]');saved(p)
  for tab,unit,n in rows:
   p.locator('#tabs button',has_text=tab).tap()
   for _ in range(n):p.locator('#cards .unitcard',has_text=unit).first.locator('.plus').tap();saved(p)
  p.tap('#buildNext');saved(p)
 a=visit(0)
 a.locator('#buildBody button',has_text='Annihilation').first.tap();a.tap('#buildNext');saved(a)
 army(a,'New Zealand',('Ground Units','Toa',1),('Ground Units','Assault',3));b=visit(1);army(b,'USA',('Ground Units','Assault',4),('Ground Units','Gunslinger',1))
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
 turn();own=run(a,"units.filter(isToa).map(u=>[u.s,u.hp,u.max]).join()");assert own=='0,10,10',(own,run(a,"units.map(u=>u.name).join()"))
 began=time.time()
 seen=dict(challenge=0,redirect=0,hook=0,pull=0,execute=0)
 # Each side only receives what it can see, so compare the units both screens show.
 board="JSON.stringify(units.filter(u=>u.s<2&&!u.redacted).map(u=>[u.uid,u.q,u.r,u.hp,u.challenge||0]).sort())"
 def both():
  x,y=[{r[0]:r for r in json.loads(run(q,board))} for q in pages];same=x.keys()&y.keys()
  return [json.dumps([z[k] for k in sorted(same)]) for z in (x,y)]
 # Both sides walk to each other, then fight. Only hexes the client itself offers are used.
 walk="""(()=>{const u=units.filter(u=>u.s===side&&u.hp>0&&!u.done&&!(u.spent>0)&&pointsLeft(u)>0)[%d];if(!u)return 'none'
  const toa=units.find(v=>isToa(v)&&v.hp>0),foe=units.filter(v=>v.s===1-side&&v.hp>0).sort((x,y)=>dist(u,x)-dist(u,y))[0],goal=foe||{q:Math.floor(N/2),r:Math.floor(M/2)}
  const near=toa&&side===0&&!isToa(u)&&dist(toa,goal)<12,want=isToa(u)?4:near?2:5,aim=near?toa:goal,f=movementField(u).costs
  const t=[...f.keys()].filter(t=>t!==cell(u)&&!blocked(u,t)).sort((x,y)=>Math.abs(dist(x,aim)-want)-Math.abs(dist(y,aim)-want))[0]
  if(!t||Math.abs(dist(t,aim)-want)>=Math.abs(dist(u,aim)-want))return 'none'
  selected=u;performMove(u,t);return 'moved'})()"""
 act="""(()=>{const mine=units.filter(u=>u.s===side&&u.hp>0&&!u.used),foes=units.filter(v=>v.s===1-side&&v.hp>0&&v.g.visible),u=mine[%d];if(!u)return 'none';selected=u
  const ready=k=>!(u.cool?.[k]>round)
  if(isToa(u)){
   if(ready(1)){const v=foes.find(v=>!toaIssue(u,'execute',v));if(v){ability=1;castAbility(u,v);return 'execute'}}
   if(ready(2)){const v=foes.find(v=>!toaIssue(u,'hook',v));if(v){placement={u,a:2,t:v,landing:hookRoutes(u,v,true).keys().next().value,rot:0};ability=2;castAbility(u,v);placement=null;return 'hook'}}
   if(ready(0)&&foes.some(v=>dist(u,v)<=14)&&units.some(v=>v!==u&&v.s===u.s&&v.hp>0&&dist(u,v)<=3)){ability=0;castAbility(u,u);return 'challenge'}
  }else{const near=foes.filter(v=>dist(u,v)<=weaponRange(u)&&!shotPath(u,v).some(p=>p.rock||p.building)),v=near.find(v=>protectedBy(v)!==v)||near[0];if(v){const drawn=protectedBy(v)!==v;act(u,v);return drawn?'redirect':'shot'}}
  return 'none'})()"""
 for step in range(56):
  s,phase,rnd=turn();p=pages[s]
  if run(p,'finished'):break
  n=0
  for _ in range(14):
   p.wait_for_function("run('!units.some(u=>u.travel)')")
   before=run(p,board);rev=run(p,'revision');got=run(p,(walk if phase==0 else act)%n)
   if got=='none':
    n+=1
    if n>5:break
    continue
   try:p.wait_for_function('r=>run("revision")>r',arg=rev,timeout=2500);saved(p)
   except Exception:
    # A plain shot or walk may be refused, a Toa ability the client offered may not
    assert got in('shot','moved'),(got,p.inner_text('#log')[:200])
    n+=1
    if n>5:break
    continue
   if got in seen:
    seen[got]+=1;turn(got=='challenge' and seen[got]==1)
    views=both();assert views[0]==views[1],(got,views);assert run(p,board)!=before or got in('hook','redirect'),(got,'changed nothing')
    if got=='hook':seen['pull']+=run(p,board)!=before
    if got=='redirect':assert 'All on Me' in p.inner_text('#log'),p.inner_text('#log')
    assert len({tuple(x[1:3]) for x in json.loads(views[0]) if x[3]>0})==len([1 for x in json.loads(views[0]) if x[3]>0]),'two units on one hex'
    print(rnd,got,seen['pull'],flush=True)
   if phase==0:n+=0
  # Keep playing until one pull succeeds. The dice are the real ones.
  if seen['redirect'] and seen['challenge'] and seen['hook'] and (seen['pull'] or time.time()-began>240):break
  was=run(p,'[side,phase,round].join()')
  for _ in range(3):
   p.tap('#next');p.wait_for_timeout(200);saved(p)
   if run(p,'[side,phase,round].join()')!=was:break
 assert seen['challenge'] and seen['redirect'] and seen['hook'],seen
 turn(True);views=both();assert views[0]==views[1],views
 assert run(a,"JSON.stringify(units.find(isToa).cool)")==run(b,"JSON.stringify(units.find(isToa).cool)")
 assert not errors,errors
 print('Toa online: identical boards after every ability',seen)
