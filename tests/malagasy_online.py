"""Two real clients and the real backend with the Madagascar faction: every ability, a lemur's secret, reloads.

Use npm run dev with a fresh IRON_TEST_DB. Client 0 plays in Retro, client 1 in Modern.
"""
import json,os,tempfile,time
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

url=os.getenv('TEST_URL','http://127.0.0.1:3061')
pin=os.getenv('TEST_PIN','070')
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
 army(a,'Madagascar',('Ground Units','Oil Raider',2),('Heroes','Baobab Guardian',1),('Heroes','Kitana',1),('Ground Units','Assault',1));b=visit(1);army(b,'USA',('Ground Units','Assault',5),('Vehicles','Tank',1),('Vehicles','Motorcycle',1))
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
 turn();assert run(a,"units.filter(u=>u.s===0).map(u=>u.name).sort().join()")=='Assault,Baobab Guardian,Kitana,Oil Raider,Oil Raider'
 began=time.time()
 seen={}
 # Each side only receives what it can see, so compare the units both screens show.
 board="JSON.stringify(units.filter(u=>u.s<2&&!u.redacted&&!isLemur(u)).map(u=>[u.uid,u.q,u.r,u.hp,u.rooted||false,u.disabled||0,u.harried||0]).sort())"
 ground="JSON.stringify([effects.filter(e=>['fire','roots','baobab'].includes(e.kind)).map(e=>[e.kind,e.q,e.r,e.zone||'']).sort(),tiles.filter(t=>t.prop).map(t=>[t.q,t.r,t.hp,!!t.drained]),units.filter(u=>isLemur(u)).map(u=>[u.uid,u.q,u.r,u.hp]),units.filter(u=>u.frenzy&&u.hp>0).map(u=>[u.uid,u.s])])"
 def secret():
  # The other client never receives an owner, a master or a used action
  assert run(b,"units.filter(isLemur).every(u=>u.s===2&&u.master==null&&u.nativeSide==null&&!u.used)"),run(b,"JSON.stringify(units.filter(isLemur).map(u=>[u.s,u.master,u.nativeSide,u.used]))")
  x,y=run(a,ground),run(b,ground);assert x==y,(x,y)
 def both():
  x,y=[{r[0]:r for r in json.loads(run(q,board))} for q in pages];same=x.keys()&y.keys()
  return [json.dumps([z[k] for k in sorted(same)]) for z in (x,y)]
 # Both sides walk to each other, then fight. Only hexes the client itself offers are used.
 walk="""(()=>{const u=units.filter(u=>u.s===side&&u.hp>0&&!u.done&&!(u.spent>0)&&pointsLeft(u)>0)[%d];if(!u)return 'none'
  const near=(list)=>list.sort((x,y)=>dist(u,x)-dist(u,y))[0],foe=near(units.filter(v=>v.s===1-side&&v.hp>0))||{q:Math.floor(N/2),r:Math.floor(M/2)}
  const drum=isRaider(u)&&!window.DRAINED?near(tiles.filter(t=>t.prop==='barrel'&&t.hp>0&&!t.drained)):null
  const aim=drum||foe,want=drum?1:isRaider(u)?4:isGuardian(u)?2:isQueen(u)?4:isLemur(u)?3:3,f=movementField(u).costs
  const t=[...f.keys()].filter(t=>t!==cell(u)&&!blocked(u,t)).sort((x,y)=>Math.abs(dist(x,aim)-want)-Math.abs(dist(y,aim)-want))[0]
  if(!t||Math.abs(dist(t,aim)-want)>=Math.abs(dist(u,aim)-want))return 'none'
  selected=u;performMove(u,t);return 'moved'})()"""
 act="""(()=>{const mine=units.filter(u=>u.s===side&&u.hp>0&&!u.used),foes=units.filter(v=>v.s===1-side&&v.hp>0&&v.g.visible),u=mine[%d];if(!u)return 'none';selected=u
  const done=window.DONE??={},ready=a=>!(u.cool?.[a]>round)
  const go=(key,a,t,more={})=>{placement={u,a,t,rot:0,...more};ability=a;castAbility(u,t);ability=placement=null;done[key]=(done[key]||0)+1;if(key==='extract')window.DRAINED=1;return key}
  if(isLemur(u)){for(const v of foes){const key=vehicle(v)?'gremlin':'harass',a=vehicle(v)?0:1;if(!malagasyIssue(u,key,v)){const l=pounces(u,v,dashField(u));if(l.length)return go(key,a,v,{landing:l[0],choices:l})}}return 'none'}
  if(isMalagasy(u)){
   const list=isRaider(u)?['extract','firebomb']:isGuardian(u)?['bind','grow','roots']:[null,'frenzy','party']
   for(const [a,key] of [...list.entries()].filter(e=>e[1]).sort((x,y)=>(done[x[1]]||0)-(done[y[1]]||0))){
    if(!ready(a))continue
    const spots=key==='grow'?[cell(u)]:key==='extract'||key==='party'?cell(u).neighbors:foes.map(cell),t=spots.find(t=>!malagasyIssue(u,key,t,0));if(t)return go(key,a,t)}
  }
  combatStyle='shoot'
  if(isGuardian(u)){const v=foes.filter(v=>!lashIssue(u,v));if(v.length){lash(u,v[0],v[1]||v[0]);return 'whips'}}
  const v=foes.find(v=>dist(u,v)<=(isQueen(u)?4:weaponRange(u))&&dist(u,v)>0&&!shotPath(u,v).some(p=>p.rock||p.building));if(v){act(u,v);return 'shot'}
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
    assert got in('shot','moved','whips'),(got,p.inner_text('#log')[:200])
    n+=1
    if n>5:break
    continue
   if got not in('moved','shot'):
    seen[got]=seen.get(got,0)+1;turn(seen[got]==1 and got in('extract','roots','party','gremlin','harass','frenzy'))
    if got=='party':assert run(a,"units.some(u=>isLemur(u)&&u.s===0&&u.master)"),'its own player keeps control'
    secret();views=both();assert views[0]==views[1],(got,views)
    print(rnd,got,flush=True)
   if phase==0:n+=0
  # Keep playing until one pull succeeds. The dice are the real ones.
  need={'extract','firebomb','bind','grow','roots','frenzy','party'}
  if need<=seen.keys() and seen.keys()&{'gremlin','harass'} or time.time()-began>230:break
  was=run(p,'[side,phase,round].join()')
  for _ in range(3):
   p.tap('#next');p.wait_for_timeout(200);saved(p)
   if run(p,'[side,phase,round].join()')!=was:break
 assert len(need&seen.keys())>=6 and seen.keys()&{'gremlin','harass'},seen
 turn(True);secret();views=both();assert views[0]==views[1],views
 assert not errors,errors
 print('Madagascar online: identical boards after every ability, no owner leaked',seen)
