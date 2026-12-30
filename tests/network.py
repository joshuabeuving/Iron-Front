"""Two real tabs. A local channel substitutes only for PeerJS signalling and WebRTC."""
def exercise(p, q):
    def run(page, code):
        return page.evaluate('code=>run(code)', code)

    def wait(page, code):
        page.wait_for_function('code=>run(code)', arg=code, timeout=60000)

    for i, page in enumerate([p, q]):
        run(page, """{
            renderer.setAnimationLoop(null)
            graphics.value='balanced'
            role=%d
            const wire=new BroadcastChannel('iron-front-test'),callbacks={}
            bindConnection({open:true,send:m=>wire.postMessage(m),on:(k,f)=>callbacks[k]=f})
            wire.onmessage=e=>callbacks.data(e.data)
            callbacks.open()
        }""" % i)
    p.tap('#buildBody button:nth-child(2)')
    wait(q, "buildStep==='faction'")
    run(q, "$('f2').value='Russia';picks[1]=[1,0,0,0,0,0,0,0,0,0,1,1];buildStep='roster';$('buildNext').onclick()")
    wait(p, '!!remoteArmy')
    run(p, "$('f1').value='USA';picks[0]=[1,0,0,0,0,0,0,0,0,1,0,1];buildStep='roster';$('buildNext').onclick()")
    p.tap('#grassPick')
    run(p, "die=(()=>{let i=0;return ()=>i++%2?1:6})();$('buildNext').onclick()")
    wait(q, '!setup')
    for tab in [p, q]:
        assert run(tab, 'validSnapshot(snapshot())&&side===0&&units.length===6')
    print('Network roster and initial snapshot passed')
    q.tap('#next')
    assert run(q, 'side===0')
    run(p, """{
        for(const [j,[q,r]] of [[15,11],[16,10],[16,11],[20,11],[19,11],[22,11]].entries()){
           const u=units[j],h=tile(q,r)
           u.q=q;u.r=r;u.g.position.set(h.x,0,h.z)
        }
        update();sync()
    }""")
    wait(q,'units[2].q===16')
    assert run(p, 'embark(units[1],units[2])&&embark(units[0],units[2])')
    run(p, 'update();sync()')
    wait(q, 'passengers(units[2]).length===2')
    assert run(p, 'performMove(units[2],tile(17,11))')
    run(p,'update();sync()')
    wait(q, 'units[2].q===17&&units[2].spent===2&&units[1].spent===1&&units[0].q===17')
    wait(p, '!units[2].travel')
    assert run(p, 'disembark(units[2],units[1],tile(16,11))')
    run(p,'update();sync()')
    wait(q,'units[1].spent===2&&!units[1].carrier')
    print('Network boarding, amphibious movement, remaining points and exit passed')
    p.tap('#next')
    wait(q,'side===1')
    q.tap('#next')
    wait(p,'phase===1&&side===0')
    run(p, 'die=()=>6;selected=units[1];ability=0;special(selected,0,[units[3],units[4]],true);update();sync()')
    wait(q,'units[1].cool?.[0]===3&&lastRoll.title==="Split Shot"')
    assert run(q,"lastRoll.shots.length===2&&units[4].hp===4")
    p.tap('#next')
    wait(q,'side===1&&phase===1')
    run(q, """{
        const w=units[4]
        ability=0;castAbility(w,tile(17,12))
        hurt(units[1],4);hurt(units[2],6);update();sync()
    }""")
    wait(p,'units[1].duck&&units[2].hp===0&&tile(17,12).water&&burning(tile(17,12))!=null')
    signature="""JSON.stringify(units.map(u=>[u.uid,u.q,u.r,u.hp,u.carrier,u.spent,u.duck,u.cool,u.appearance]))"""
    assert run(p,signature)==run(q,signature)
    assert run(p,'units[1].hp===1&&!units[0].carrier&&units[0].hp===2')
    print('Network split dice, cooldowns, fire, bridge, Duck and Cover and evacuation matched')
    for invalid in ["s.units[1].carrier='1-5'",'s.units[1].spent=99','s.units[1].duck=false',
                    "s.units[1].i=10","s.units[0].uid='fake'","s.effects.push({kind:'fire',q:1,r:1,until:99})"]:
        assert run(p, '(()=>{const s=structuredClone(snapshot());'+invalid+';return !validSnapshot(s)})()')
    print('Invalid snapshots rejected')
