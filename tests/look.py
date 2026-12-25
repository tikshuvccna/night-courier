"""Pictures of one part of the game. Usage: look.py <name>"""
import sys, time
from kit import page, shot
w = sys.argv[1]
def done(g): print(w, 'errors:', g.errors[:5], 'fps', round(g.evaluate('__nc.g.fps')), 'calls', g.evaluate('__nc.g.ren.info.render.calls'))
if w == 'title':
    with page() as g: time.sleep(2); shot(g, 'title'); done(g)
if w == 'start':
    with page('?m=0&play') as g:
        time.sleep(2.5); shot(g, 'start'); g.keyboard.down('w'); g.keyboard.down('d'); time.sleep(1.2); g.keyboard.up('d'); time.sleep(1.2); shot(g, 'drive'); done(g)
if w == 'city':
    with page('?m=3&cheat&play') as g:
        for d in range(1, 6):
            g.evaluate(f"(async()=>{{const n=__nc.g;n.put({{x:0,z:0}});}})()")
            g.evaluate(f"import('/src/world/layout.ts').then(l=>{{const p=l.place['hub{d}'];__nc.g.put({{x:p.x-6,z:p.z+8}})}})"); time.sleep(1.6); shot(g, f'city{d}')
        done(g)
if w == 'boss':
    with page('?m=5&cheat&play') as g:
        time.sleep(1); g.evaluate("import('/src/world/layout.ts').then(l=>__nc.g.put(l.place.arena1))"); time.sleep(1)
        for _ in range(6): g.keyboard.press('Space'); time.sleep(.4)
        time.sleep(3); shot(g, 'boss'); done(g)

if w == 'bosses':
    with page('?m=27&cheat&play') as g:
        for b in (2, 3, 4, 5):
            g.evaluate(f"import('/src/world/layout.ts').then(async l=>{{const F=await import('/src/game/foes.ts');const n=__nc.g;n.hurt=()=>{{}};n.boss?.end(true);const p=l.place['arena{b}'];n.active='x';n.put({{x:p.x-14,z:p.z+12}});n.boss=new F.Boss(n,{b},p.x,p.z);n.boss.stage=2}})"); time.sleep(4.5); shot(g, f'boss{b}')
        done(g)
if w == 'night':
    with page('?m=14&cheat&play') as g:
        for k, (d, i, j) in enumerate([(1, 2, 1), (2, 1, 3), (3, 2, 2), (3, 3, 1), (4, 1, 1), (5, 2, 3)]):
            g.evaluate(f"import('/src/world/layout.ts').then(l=>{{const p=l.node({d},{i},{j});__nc.g.put({{x:p.x-4,z:p.z+3}})}})"); time.sleep(1.6); shot(g, f'n{k}')
        done(g)
if w == 'arms':
    with page('?m=28&cheat&play') as g:
        ev = g.evaluate; ev("import('/src/world/layout.ts').then(l=>{const p=l.node(1,2,1);__nc.g.put({x:p.x-4,z:p.z+3},false);__nc.g.hurt=()=>{}})"); time.sleep(1.2)
        ev("{const n=__nc.g;['bot','bot','heavy','spit'].forEach((k,i)=>{const f=n.spawnFoe(k,n.me.x+12+i*2,n.me.z-6+i*4);f.hp=f.max=2000});n.active='x'}"); time.sleep(.6)
        g.mouse.move(900, 330); g.mouse.down()
        for i in range(1, 7):
            g.keyboard.press(str(i)); time.sleep(.55 if i < 6 else .9); shot(g, f'a{i}')
        g.mouse.up(); done(g); print(ev('JSON.stringify(__nc.save.arms)'), ev('JSON.stringify([__nc.input.mouse,__nc.g.cursor,__nc.g.me])'))
if w == 'zoom':
    with page('?m=28&cheat&play') as g:
        for z in (0, .42, 1):
            for c in (1, 0):
                g.evaluate(f"import('/src/world/layout.ts').then(l=>{{const p=l.node(3,2,1);__nc.save.opt.zoom={z};__nc.g.put({{x:p.x-4,z:p.z+3}},{'true' if c else 'false'})}})"); time.sleep(2.4); shot(g, f'z{int(z*100)}_{c}')
        done(g)
if w == 'law':
    with page('?m=28&cheat&play') as g:
        ev = g.evaluate; ev("import('/src/world/layout.ts').then(l=>{const p=l.node(2,2,1);__nc.g.put({x:p.x-4,z:p.z+3},false);__nc.g.hurt=()=>{};__nc.g.faint=()=>{}})"); time.sleep(1); ev("__nc.g.arms.addHeat(300)")
        for i in range(4): time.sleep(4); shot(g, f'l{i}'); print(ev("JSON.stringify([__nc.g.wanted,__nc.g.foes.map(f=>f.kind),__nc.g.cars.filter(c=>c.role==='guard').length])"))
        done(g)
if w == 'nest':
    with page('?m=28&cheat&play') as g:
        ev = g.evaluate; ev("import('/src/world/layout.ts').then(l=>{const p=l.parks[0];__nc.g.put({x:p.x-24,z:p.z+24},false);__nc.g.hurt=()=>{};window.PP=p;__nc.g.nests()})"); time.sleep(.5); ev("__nc.g.put({x:PP.x-60,z:PP.z},false)"); time.sleep(1.5); ev("__nc.g.me.x=PP.x-14;__nc.g.me.z=PP.z+6"); time.sleep(1.6); shot(g, 'nest'); print(ev("JSON.stringify([__nc.g.foes.map(f=>f.kind),__nc.save.nests])")); ev("__nc.g.nest&&__nc.g.nest.hurt(9999)"); time.sleep(.25); shot(g, 'nest2'); print(ev("__nc.save.nests")); done(g)

if w == 'close':
    with page('?m=28&cheat&play') as g:
        ev = g.evaluate; ev("import('/src/world/layout.ts').then(l=>{const p=l.node(1,2,1);const n=__nc.g;__nc.save.opt.zoom=.15;n.put({x:p.x-4,z:p.z+3},false);n.hurt=()=>{};n.active='x';['bot','cop','heavy','heli','spit'].forEach((k,i)=>{const f=n.spawnFoe(k,n.me.x+6+i*2.5,n.me.z-7+i*3);f.step=()=>{f.m.position.set(f.x,f.kind==='heli'?5:f.kind==='spit'?2:.08,f.z);f.m.rotation.y=2.6}});['coin','ammo','armor','star','ghost','double','magnet','heart','turbo'].forEach((k,i)=>n.drop(k,n.me.x-8+i*2.6,n.me.z+6,true));n.add('sport','#e8493f',n.me.x-9,n.me.z-3,.5);n.peds.slice(0,5).forEach((p,i)=>{p.x=n.me.x-3+i*2;p.z=n.me.z-9})})"); time.sleep(1.8); shot(g, 'close')
        ev("__nc.g.fx.boom(__nc.g.me.x+7,__nc.g.me.z,7)"); time.sleep(.12); shot(g, 'boom1'); time.sleep(.3); shot(g, 'boom2'); done(g)

if w == 'folk':
    with page('?m=28&cheat&play') as g:
        ev = g.evaluate; ev("import('/src/world/layout.ts').then(l=>{const p=l.node(1,2,1);const n=window.N=__nc.g;__nc.save.opt.zoom=.12;n.put({x:p.x-4,z:p.z+3},false);n.hurt=()=>{};n.active='x';n.folk.list.slice(0,6).forEach((p,i)=>{n.folk.reset(p,n.me.x+3+i*1.5,n.me.z-4+i%3*2);p.v=0.01});})"); time.sleep(.6)
        ev("N.folk.list.slice(0,6).forEach((p,i)=>N.folk.hit(p,1,.4*i-1,i<3?4:15,true))")
        for i in range(5): time.sleep(.25 if i < 2 else .8); shot(g, f'f{i}')
        print(ev("JSON.stringify([N.folk.list.slice(0,6).map(p=>[p.out,Math.round(p.x)]),__nc.save.dizzy])")); done(g)
if w == 'props':
    with page('?m=28&cheat&play') as g:
        ev = g.evaluate; ev("import('/src/world/layout.ts').then(l=>{const p=l.node(1,2,1);const n=window.N=__nc.g;window.L=l;__nc.save.opt.zoom=.2;n.put({x:p.x-4,z:p.z+3});n.active='x';['bin','hydrant','mailbox','bench','barrel','crate','cone','bike','vending','lampA','lampB','signal','tyre'].forEach((k,i)=>{const o=n.loose.make({k,x:n.me.x-10+i%7*3.4,z:n.me.z-9+Math.floor(i/7)*15,a:.6,c:k=='bin'?'#3f7a5a':undefined});n.loose.all.push(o)})})"); time.sleep(1.3); shot(g, 'r0')
        ev("N.loose.near.filter(o=>Math.hypot(o.x-N.me.x,o.z-N.me.z)<17&&o.p.k!='barrel').forEach(o=>N.loose.knock(o,8,-3,5))"); time.sleep(.35); shot(g, 'r1'); time.sleep(3); shot(g, 'r2')
        ev("N.loose.near.filter(o=>o.p.k=='barrel').forEach(o=>N.loose.explode(o))"); time.sleep(.15); shot(g, 'r3'); print(ev("JSON.stringify([N.loose.near.length,N.loose.all.length,N.loose.near.filter(o=>o.awake).length])"))
        ev("{const r=L.ramps[0];__nc.save.opt.zoom=.3;window.R=r;const c=N.car;c.x=N.me.x=r.x-Math.cos(r.a)*45;c.z=N.me.z=r.z-Math.sin(r.a)*45;c.a=r.a;c.vx=c.vz=0;N.look.x=c.x;N.look.z=c.z}"); g.keyboard.down('w'); g.keyboard.down('f'); mx = 0
        for i in range(60):
            time.sleep(.08); y = ev('N.car.y'); mx = max(mx, y)
            if i in (20, 26, 30, 34, 40): shot(g, f'j{i}')
        print('ramps', ev('L.ramps.length'), 'top', round(mx, 1), 'jump', ev('__nc.save.jump')); done(g)
