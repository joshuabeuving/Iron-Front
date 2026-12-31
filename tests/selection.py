"""Checks faction, opponent, Siege and battlefield cards at phone, tablet and desktop sizes."""
from pathlib import Path
from shutil import which
import os,sys
from playwright.sync_api import sync_playwright
CARDS="""()=>[...document.querySelectorAll('.pictureCard')].map(b=>{const r=b.getBoundingClientRect(),i=b.querySelector('.cardArt'),t=b.querySelector('.cardTitle');return{
 id:b.id,name:t.textContent.trim(),art:i.getAttribute('src'),loaded:i.complete&&i.naturalWidth>=400,x:r.x,y:r.y,w:r.width,h:r.height,
 clipped:t.scrollWidth>t.clientWidth+1||t.offsetHeight>r.height,pressed:b.getAttribute('aria-pressed')}})"""
shots=sys.argv[1] if len(sys.argv)>1 else None
checks=0
style=os.getenv('STYLE','modern');place='terrain/'+('retro-' if style=='retro' else 'field-')
def ok(v,why):
 global checks
 assert v,why
 checks+=1
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
 for w,h in [(320,640),(390,844),(820,1180),(1280,900)]:
  p=b.new_page(viewport=dict(width=w,height=h),has_touch=w<900)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  def serve(r):
   path=r.request.url.split('localhost/')[-1].split('?')[0] or 'index.html'
   if 'three.module' in path:return r.fulfill(path='node_modules/three/build/three.module.js',content_type='application/javascript',headers={'Access-Control-Allow-Origin':'*'})
   if path=='game.js':return r.fulfill(body=Path(path).read_text().replace('/* browser harness */','renderer.setAnimationLoop(null);window.run=x=>eval(x)'),content_type='application/javascript')
   return r.fulfill(path=path) if Path(path).is_file() else r.fulfill(status=404)
  p.add_init_script(f"localStorage.setItem('ironFront.style','{style}')")
  p.route('**/*',serve);p.goto('http://localhost/')
  press=p.tap if w<900 else p.click
  def screen(name,count):
   p.wait_for_function("n=>{const a=[...document.querySelectorAll('.cardArt')];return a.length===n&&a.every(i=>i.complete)}",arg=count)
   c=p.evaluate(CARDS)
   ok(all(v['loaded'] for v in c),f'{w} {name}: artwork missing')
   ok(len({v['art'] for v in c})==count,f'{w} {name}: artwork reused')
   ok(not any(v['clipped'] for v in c),f'{w} {name}: title clipped')
   ok(len({(round(v['w']),round(v['h'])) for v in c})==1,f'{w} {name}: card sizes differ')
   ok(min(v['h'] for v in c)>=48 and all(v['x']>=0 and v['x']+v['w']<=w for v in c),f'{w} {name}: card out of reach')
   if shots:p.screenshot(path=f'{shots}/{name}-{w}.png',full_page=True)
   return c
  p.evaluate("run(\"mode='solo';$('menu').hidden=true;$('builder').hidden=false;beginBuilder();showVictoryMode()\")")
  ok(screen('victory',1)[0]['art']==place+'fort.webp','Siege shows the citadel')
  p.evaluate("run(\"victoryMode='annihilation';showFaction()\")")
  factions=screen('faction',6)
  p.evaluate("run('showOpponent()')")
  opponents=screen('opponent',6)
  ok([v['art'] for v in factions]==[v['art'] for v in opponents],'opponents match factions')
  for v in opponents:
   press('#'+v['id'])
   ok([x['name'] for x in p.evaluate(CARDS) if x['pressed']=='true']==[v['name']],f"{w} select {v['name']}")
  p.evaluate("run('showMap()')")
  fields=screen('map',7)
  ok(not {v['art'] for v in fields}&{v['art'] for v in factions},'locations never reuse faction art')
  a,c=[next(v for v in fields if v['id']==i) for i in ('highlandsPick','pacificPick')]
  ok(a['y']==c['y'] and 0<c['x']-a['x']-a['w']<20,f'{w}: Himalayan Highlands and Guadalcanal are not side by side')
  for v in fields:
   press('#'+v['id'])
   ok([x['id'] for x in p.evaluate(CARDS) if x['pressed']=='true']==[v['id']],f"{w} select {v['name']}")
   ok(v['art']==place+p.evaluate("run(\"$('map').value\")")+'.webp',f"{w} {v['name']} picks its own map")
  ok(p.evaluate("document.querySelector('#builder').scrollWidth<=innerWidth"),f'{w}: sideways scrolling')
  ok(not errors,errors);p.close()
 b.close()
print(checks,'selection checks passed')
