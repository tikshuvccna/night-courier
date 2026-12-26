"""Every kind of building: the door, the room, what can be used, and the way out. rooms.py [w h] [a|b] (half of the rooms)"""
import sys, time
from kit import page, shot
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1280, 720); T = W < 1000
REACH = """()=>{const r=N.inside.room,S=.2,R=.42,free=(x,z)=>Math.abs(x)<r.w/2-R&&Math.abs(z)<r.d/2-R&&!r.solids.some(([a,b,c,d])=>Math.hypot(x-Math.max(a,Math.min(c,x)),z-Math.max(b,Math.min(d,z)))<R)&&!r.people.some(p=>Math.hypot(p.position.x-x,p.position.z-z)<.8);const seen=new Set(),q=[[0,Math.round((r.d/2-1.9)/S)]];while(q.length){const[a,b]=q.pop(),k=a+','+b;if(seen.has(k)||!free(a*S,b*S))continue;seen.add(k);q.push([a+1,b],[a-1,b],[a,b+1],[a,b-1]);}
const P=[...seen].map(k=>k.split(',').map(v=>v*S));return r.stations.filter(s=>!P.some(([x,z])=>Math.hypot(x-s.x,z-s.z)<s.r-.2&&!r.stations.some(o=>o!==s&&Math.hypot(x-o.x,z-o.z)<o.r&&Math.hypot(x-o.x,z-o.z)<Math.hypot(x-s.x,z-s.z)))).map(s=>s.text)}"""
WIDE = "()=>{const b=document.querySelector('#screen .board');return b&&b.scrollWidth>b.clientWidth+2?'WIDE':''}"
with page('?m=9&cheat&play&q=1', (W, H), T) as g:
    ev = g.evaluate; J = lambda s: ev('JSON.stringify(' + s + ')')
    if T: ev("document.body.classList.add('touch');__nc.input.touch=true")
    ev("import('/src/world/layout.ts').then(l=>{window.L=l;window.N=__nc.g;N.populate=()=>{};__nc.save.coins=3000;__nc.save.freeTime=0})"); time.sleep(.4)
    if not T: print('doors per district', J("[1,2,3,4,5,6,7,8].map(d=>L.doors.filter(q=>q.d===d).length)"), 'wanted', J("L.doors.length"))
    for k, d in [('home', 1), ('kiosk', 1), ('cafe', 1), ('arcade', 6), ('clothes', 1), ('tools', 6), ('casino', 7), ('garage', 1)][slice(*{'a': (0, 4), 'b': (4, 8)}.get(sys.argv[-1], (0, 8)))]:
        ev(f"(()=>{{const q=L.doors.find(q=>q.id==='{k}{d}');N.put({{x:q.x,z:q.z+('{k}'==='garage'?11:2)}},'{k}'==='garage')}})()"); time.sleep(1); 
        if not T: shot(g, 'd_' + k)
        ask = ev("document.getElementById('prompt').textContent"); (g.tap('#prompt') if T else g.keyboard.press('e')); time.sleep(1.3); shot(g, f'r{W}_{k}')
        out = [k, ask, ev('N.inside.on'), 'unreachable', ev(REACH)]
        for i in range(ev('N.inside.room.stations.length')):
            ev(f"(()=>{{const s=N.inside.room.stations[{i}];N.inside.near=s;N.inside.act(s)}})()"); time.sleep(.35); wide = ev(WIDE); act = ev(f'N.inside.room.stations[{i}].act')
            if act not in ('coffee', 'bed'): shot(g, f's{W}_{act.replace(":", "_")}')
            if wide: out.append(act + ' ' + wide)
            time.sleep(.6 if act == 'bed' else 0); ev("__nc.ui.shut()"); time.sleep(.1)
        if not T: g.keyboard.down('s'); time.sleep(2.2); g.keyboard.up('s'); time.sleep(.4)
        else: ev("N.inside.me.x=0;N.inside.me.z=N.inside.room.d/2-.8"); time.sleep(.2); g.tap('#prompt'); time.sleep(.9)
        print(*out, 'left', not ev('N.inside.on'), 'in car', ev('!!N.car'))
        if ev('N.inside.on'): ev('N.inside.close()')
    print('errors', g.errors[:4])
