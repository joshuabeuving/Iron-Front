"""Two real tabs. A local channel substitutes only for PeerJS signalling and WebRTC."""
def exercise(p, q, nepal=False, pacific=False):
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
    if pacific:
        return islands(p, q, run, wait)
    if nepal:
        return highlands(p, q, run, wait)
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
        update();sync()
    }""")
    wait(p,'tile(17,12).water')
    run(p,'hurt(units[1],4);hurt(units[2],6);update();sync()')
    wait(q,'units[1].duck&&units[2].hp===0&&tile(17,12).water&&burning(tile(17,12))!=null')
    signature="""JSON.stringify(units.map(u=>[u.uid,u.q,u.r,u.hp,u.carrier,u.spent,u.duck,u.cool,u.appearance]))"""
    assert run(p,signature)==run(q,signature)
    assert run(p,'units[1].hp===1&&!units[0].carrier&&units[0].hp===2')
    print('Network split dice, cooldowns, fire, bridge, Duck and Cover and evacuation matched')
    for invalid in ["s.units[1].carrier='1-5'",'s.units[1].spent=99','s.units[1].duck=false',
                    "s.units[1].i=10","s.units[0].uid='fake'","s.effects.push({kind:'fire',q:1,r:1,until:99})"]:
        assert run(p, '(()=>{const s=structuredClone(snapshot());'+invalid+';return !validSnapshot(s)})()')
    print('Invalid snapshots rejected')


def highlands(p, q, run, wait):
    for tab, i in [(q, 1), (p, 0)]:
        tab.tap('#factions [data-nation=Nepal]')
        picks = [1,0,0,0,1,1,i,0,0,0,0,0,1-i,0]
        run(tab, f"picks[{i}]={picks};$('buildNext').onclick()")
        if i:
            wait(p, '!!remoteArmy')
    p.tap('#highlandsPick')
    run(p, "die=(()=>{let i=0;return ()=>i++%2?1:6})();$('buildNext').onclick()")
    wait(q, '!setup')
    for tab in [p, q]:
        assert run(tab, "side===0&&units.length===9&&units.find(u=>u.i===YETI).hp===10&&wildlifeEnabled&&$('map').value==='highlands'")
    print('Highlands negotiated with Nepal on both sides')
    run(p, """{
        for(const [j,[q,r]] of [[4,12],[5,12],[9,12],[2,12],[10,12],[26,12],[31,12],[32,12]].entries()){
           const u=units[j],h=tile(q,r)
           u.q=q;u.r=r;u.g.position.set(h.x,0,h.z)
        }
        update();sync()
    }""")
    wait(q, 'units[0].bonusHP===1&&units[1].q===5')
    assert run(q, 'units[3].stones.visible&&!units[3].g.visible&&!units[1].halo?.visible')
    assert run(p, "performMove(units[3],tile(8,12))")
    run(p, "update();sync()")
    wait(q, "units[3].q===8")
    assert run(q,"units[3].stones.visible&&!units[3].g.visible")
    wait(p,'!units[3].travel')
    p.tap('#next')
    wait(q,'side===1')
    q.tap('#next')
    wait(p,'phase===1&&side===0')
    run(p, """{
        const [p,b,a,g,v]=units
        act(g,v);act(b,v);mountainAbility(b,2,g);mountainAbility(a,1,a)
        hurt(p,1);update();sync()
    }""")
    wait(q,'units[1].command===1')
    assert run(q,"""!units[3].used&&units[3].g.visible&&units[3].fired===1&&units[1].used&&units[1].cool[2]===4&&
        units[0].bonusSpent&&!units[0].bonusHP&&lastRoll.title==='Kukris Tornado'&&lastRoll.shots.length===1""")
    print('Rock, reveal, aura consumption, command and Tornado synchronized')
    assert run(p, """(()=>{const st=snapshot();st.units.at(-1).q++;return !validSnapshot(st)})()""")
    for n in [1,2]:
        if n==2:
            q.tap('#next')
            wait(p,'side===0&&phase===0')
            p.tap('#next')
            wait(q,'side===1&&phase===1')
            q.tap('#next')
            wait(p,'side===0&&phase===1')
        run(p,"die=(()=>{let i=0;return ()=>i++%2?6:1})()")
        p.tap('#next')
        if n==1:
            wait(q,'side===1&&phase===1')
            q.tap('#next')
        for tab in [p,q]:
            wait(tab, 'round===%d&&phase===0' % (n+1))
            assert run(tab,'units.find(u=>u.i===YETI).lastActivation===%d' % n)
        signature="""JSON.stringify(units.map(u=>[u.uid,u.q,u.r,u.hp,u.max,u.cool,u.fired,u.command,u.tough,u.patrolEnd,u.pursuit,u.lastActivation]))"""
        assert run(p,signature)==run(q,signature)
        print('Host-only neutral activation matched round',n)
    # Neutral melee consumes a variable number of dice before the priority roll.
    # Hand control to the guest in combat, regardless of who won round 3.
    for _ in range(3):
        if run(p, 'phase===1&&side===1'):
            break
        phase_id, active = run(p, '[phase,side]')
        (p,q)[active].tap('#next')
        for tab in [p,q]:
            wait(tab, f'phase!=={phase_id}||side!=={active}')
    assert run(q, 'phase===1&&side===1&&!finished')
    run(p,'hurt(units.find(u=>u.i===YETI),10);update();sync()')
    wait(q,'!units.some(u=>u.i===YETI&&u.hp>0)')
    assert run(p,"""(()=>{const st=snapshot();st.units.at(-1).hp=10;return !validSnapshot(st)})()""")
    print('No client movement forgery or neutral resurrection')
    # Hand off to red movement in the next round and drive through a real forest.
    for _ in range(3):
        turn, phase_id, active = run(p, '[round,phase,side]')
        if turn == 4 and phase_id == 0 and active == 1:
            break
        (p,q)[active].tap('#next')
        for tab in [p,q]:
            wait(tab, f'phase!=={phase_id}||side!=={active}')
    assert run(q, 'round===4&&phase===0&&side===1')
    forest = run(p, """(()=>{
        const g=units[3],tank=units[7]
        const t=tiles.find(t=>t.tree&&t.q>5&&t.q<14&&Math.abs(t.r-12)>3&&
          [-2,-1,1].every(d=>!tile(t.q+d,t.r).block))
        for(const [u,x] of [[g,t.q],[tank,t.q-2]]){
           const h=tile(x,t.r)
           u.q=x;u.r=t.r;u.g.position.set(h.x,0,h.z)
        }
        update();sync()
        return [t.q,t.r]
    })()""")
    x, y = forest
    wait(q, 'units[3].redacted')
    assert run(q, 'units[3].hp===0&&units[3].q===0&&!units[3].g.visible&&!units[3].stones?.visible')
    assert run(p, 'units[3].g.visible')
    assert run(q, f'performMove(units[7],tile({x+1},{y}))')
    run(q, 'update();sync()')
    wait(p, f'units[3].hp===0&&!tile({x},{y}).tree&&units[7].q==={x+1}')
    wait(q,"!units[3].redacted&&units[3].hp===0")
    assert run(p, signature)==run(q, signature)
    print('Tree concealment, intermediate tank crush, casualty and cleared terrain matched')


def islands(p, q, run, wait):
    for tab, i in [(q, 1), (p, 0)]:
        tab.tap('#factions [data-nation="Solomon Islands"]')
        run(tab, f"picks[{i}]=[0,0,0,0,1,1,0,0,0,0,0,0,0,0,1];$('buildNext').onclick()")
        if i:
            wait(p, '!!remoteArmy')
    p.tap('#pacificPick')
    run(p, "die=(()=>{let i=0;return ()=>i++%2?1:6})();$('buildNext').onclick()")
    wait(q, '!setup')
    assert run(q, 'units.length===8&&wildlifeEnabled&&validSnapshot(snapshot())')
    run(p,"""{
        round=1;units[0].cool=units[1].cool={};units[4].cool={};phase=1
        for(const [j,[q,r]] of [[10,19],[2,12],[11,19],[24,12],[13,19],[14,19]].entries()){
           const u=units[j],h=tile(q,r)
           u.q=q;u.r=r;u.g.position.set(h.x,0,h.z)
        }
        ability=1;castAbility(units[0],tile(10,18))
        ability=2;placement={u:units[1],a:2,t:tile(3,12),rot:3}
        castAbility(units[1],tile(3,12))
        update();sync()
    }""")
    wait(q, 'units.length===9&&tile(3,12).hp===5')
    assert run(q,'[0,2,8].every(j=>units[j].redacted&&!units[j].hp&&!units[j].q&&!units[j].r)')
    assert run(p,'units[8].hp===5&&units[8].master===units[0].uid')
    print('Host masks submerged actors and restores directional bunker')
    p.tap('#next')
    wait(q,'side===1&&phase===1')
    run(q,"ability=1;castAbility(units[4],tile(12,19))")
    wait(q,'units.length===10&&units[8].hp===5')
    assert run(q,'units[2].g.visible&&units[0].g.visible&&units[9].master===units[4].uid')
    print('Guest eagle order revealed all three contacts')
    run(q,'ability=0;castAbility(units[9],units[2])')
    wait(p,'!units[9].hp')
    wait(q,'!units[9].hp&&units[2].redacted')
    assert run(p,'units[2].hp===2&&units[0].hp===6')
    run(q,"conn.send({kind:'state',state:{...snapshot(),finished:true}})")
    q.tap('#next')
    for tab in [p,q]:
        wait(tab,'round===2&&phase===0')
        assert run(tab,'!finished&&units.slice(6,8).every(v=>v.lastActivation===1)')
    assert run(p,'JSON.stringify(units.slice(6,8).map(coord))')==run(q,'JSON.stringify(units.slice(6,8).map(coord))')
    print('Swoop, redaction, forged state rejection and host-only crocodile patrol matched')
