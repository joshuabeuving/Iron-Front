"""Checks the home screen graphics mode, voxel units, all battlefields and picking in both styles."""
from pathlib import Path
from shutil import which
import sys
from playwright.sync_api import sync_playwright
def ok(v,why):
 global checks
 assert v,why
 checks+=1
checks=0
ONE="""(()=>{const bad=[],n=[];let most=0
 for(const f of Object.keys(names))for(const d of defs)for(const s of [0,1]){
  if(!available(d.i,f)&&!summoned({i:d.i})&&![YETI,GHOST,SNAKE,WOLF,WORM].includes(d.i))continue
  const u=makeUnitModel(d.i,s,f);let tris=0,joints=0
  u.g.traverse(o=>{if(o.isMesh){tris+=o.geometry.index?o.geometry.index.count/3:0;if(o.userData.unit!==u)bad.push(u.name+' link')
   if(!o.geometry.attributes.position?.count)bad.push(u.name+' empty')}if(o.userData.joint)joints++})
  if(tris<250)bad.push(f+' '+u.name+' '+tris);most=Math.max(most,tris);n.push(u.name+joints)
  if(foot(u)&&!mounted(u)&&!u.g.getObjectByName('hip'))bad.push(u.name+' lost its joints')
 }return [n.length,bad,most]})()"""
FIELD="""(()=>{const t0=performance.now();mode='local';setup=true;$('map').value='%s';victoryMode='%s'==='fort'?'siege':'annihilation';$('f1').value='Russia';$('f2').value='USA';build()
 const ms=performance.now()-t0,free=tiles.filter(t=>!t.block&&!t.hp&&!t.bridge&&Math.abs(t.q-17)<8&&Math.abs(t.r-12)<6)
 ;[0,1,2,3,4,6,7].forEach((i,k)=>spawn(i,k%%2,free[Math.floor(k*free.length/7)].q,free[Math.floor(k*free.length/7)].r));setup=false;side=0;phase=0;round=3;selected=null;resize();update();draw()
 const missed=[],hidden=new Map();let picked=0
 for(const a of [.785,2.36,3.93,5.5])for(const u of units){angle=a;zoom=.7;panX=u.g.position.x;panZ=u.g.position.z;panY=0;cam();camera.updateMatrixWorld();scene.updateMatrixWorld(true)
  const v=new T.Vector3(cell(u).x,footing(u)+.06,cell(u).z).project(camera);ray.setFromCamera(new T.Vector2(v.x,v.y),camera)
  const hit=ray.intersectObjects(world.children,true).map(h=>h.object.userData.unit?cell(h.object.userData.unit):h.object.userData.tile).find(Boolean);picked++
  // A house, wall or soldier in front may hide a hex from one angle. Rotating the camera uncovers it.
  const cover=hit&&dist(hit,u)&&(cell(hit).building||cell(hit).hp||units.some(o=>o!==u&&!dist(o,hit)))
  if(cover){hidden.set(u,(hidden.get(u)||0)+1);if(hidden.get(u)>3)missed.push(u.name+' always hidden');continue}
  if(!hit||dist(hit,u))missed.push(u.name+'@'+u.q+','+u.r)}
 draw();const gl=renderer.getContext();return {ms,missed,picked,error:gl.getError(),fov:camera.fov,fog:!!scene.fog,ground:tiles[60].batch.material.map.magFilter===T.NearestFilter,trees:tiles.filter(t=>t.tree).every(t=>t.scenery?.length)}})()"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
 for w,h in [(390,844),(1280,860)]:
  p=b.new_context(viewport=dict(width=w,height=h),has_touch=w<900).new_page();errors=[]
  p.on('pageerror',lambda e:errors.append(e.stack));p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  def serve(r):
   path=r.request.url.split('localhost/')[-1].split('?')[0] or 'index.html'
   if 'three.module' in path:return r.fulfill(path='node_modules/three/build/three.module.js',content_type='application/javascript',headers={'Access-Control-Allow-Origin':'*'})
   if path=='game.js':return r.fulfill(body=Path(path).read_text().replace('/* browser harness */','window.run=x=>eval(x)'),content_type='application/javascript')
   return r.fulfill(path=path) if Path(path).is_file() else r.fulfill(status=404)
  p.route('**/*',serve);p.goto('http://localhost/');p.wait_for_selector('#menu.art-ready')
  press=p.tap if w<900 else p.click
  pressed=lambda:p.evaluate("[document.getElementById('styleToggle').getAttribute('aria-checked')==='true'?'retro':'modern']")
  ok(pressed()==['modern'] and not p.evaluate("document.body.classList.contains('retro')"),'modern is the default')
  boxes=p.evaluate("['solo','local','online','worldStart','styles'].map(i=>{const r=document.getElementById(i).getBoundingClientRect();return [r.top,r.bottom,r.left,r.right]})")
  ok(all(x[1]<=y[0]+1 for x,y in zip(boxes,boxes[1:])) and boxes[-1][1]<=h and all(x[2]>=0 and x[3]<=w for x in boxes),f'menu overlap {boxes}')
  press('#styleToggle');ok(pressed()==['retro'],'one tap to retro');press('#styleToggle');ok(pressed()==['modern'] and not p.evaluate("document.body.classList.contains('retro')"),'second tap back to modern')
  press('#styleToggle');ok(pressed()==['retro'] and p.evaluate("document.body.classList.contains('retro')"),'switch to retro')
  p.reload();p.wait_for_selector('#menu.art-ready');ok(pressed()==['retro'],'choice survives a reload')
  p.evaluate("run('renderer.setAnimationLoop(null)')")
  if w<900:
   count,bad,most=p.evaluate('x=>run(x)',ONE);ok(count>90 and not bad and most<60000,f'units {count} {bad} {most}');print(count,'unit models, largest',most,'triangles')
  for style in ['retro','modern']:
   if style=='modern':p.evaluate("run('setStyle(false)')")
   for m in ['snow','grass','dutch','amazon','highlands','guadalcanal','steppe','fort']:
    r=p.evaluate('x=>run(x)',FIELD%(m,m))
    ok(not r['missed'] and r['picked']==28,f'{style} {m}: picking {r["missed"]}')
    ok(not r['error'] and r['ms']<5000 and r['trees'],f'{style} {m}: {r}')
    ok(r['fov']==(14 if style=='retro' else 42) and r['fog']==(style=='modern') and r['ground']==(style=='retro'),f'{style} {m}: mixed styles {r}')
  ok(not errors,errors[:3]);p.context.close()
 b.close()
missing=[f for f in [str(f) for k in ('victory','faction') for f in Path('.').glob(k+'-*.jpg') if not f.stem.endswith('-card')] if not Path('terrain/retro-'+Path(f).stem+'.webp').exists()];ok(not missing,missing)
print(checks,'graphics mode checks passed')
