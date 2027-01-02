def exercise(page):
    def run(js):
        return page.evaluate('s=>window.run(s)',js)
    run("""(()=>{
        renderer.setAnimationLoop(null)
        $('menu').hidden=$('builder').hidden=true
        $('map').value='dutch';$('f1').value='Madagascar';$('f2').value='Greece'
        mode='local';setup=true;build();setup=finished=false;$('roster').innerHTML=''
        side=priority=phase=0;round=7;spawn(5,0,14,4);spawn(5,1,17,4)
        kindle([cell(units[0]),...cell(units[0]).neighbors],newZone(),2,1)
        panX=tile(15,4).x;panZ=tile(15,4).z;zoom=.31;angle=.05
        resize();cam();update();renderer.render(scene,camera)
    })()""")
    def tap(q):
        point=run("""(()=>{
          resize();cam();renderer.render(scene,camera)
          const b=renderer.domElement.getBoundingClientRect(),t=tile(%s,4)
          const p=new T.Vector3(t.x,.12,t.z).project(camera)
          return [b.left+(p.x+1)*b.width/2,b.top+(1-p.y)*b.height/2]
        })()"""%q)
        page.touchscreen.tap(*point)
        page.wait_for_timeout(650)
    tap(14)
    assert run('selected?.name')=='Kitana'
    for q in [15,16]:
        tap(q)
        state=run('units.map(v=>[v.q,v.hp,v.spent,!!v.travel])')
        assert state[0]==[q,5,q-14,False],state
    print('Kitana touchscreen selection, burning route and second movement passed')
