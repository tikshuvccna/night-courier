"""Jumping, tools on the pavement, raiders, the seven-minute tow truck and the west coast. free.py"""
import time
from kit import page, shot
with page('?m=8&cheat&play&q=1&calm', (1280, 720)) as g:
    ev = g.evaluate; J = lambda s: ev('JSON.stringify(' + s + ')'); K = g.keyboard
    ev("import('/src/world/layout.ts').then(l=>{window.L=l;window.N=__nc.g;N.populate=()=>{};for(const c of [...N.cars])N.scrap(c);const p=l.node(1,2,1);N.put({x:p.x-4,z:p.z+3},false)})"); time.sleep(.6)
    K.press('Space'); top = 0; t = time.time()
    while time.time() - t < 1.2: top = max(top, ev('N.hop')); time.sleep(.02)
    print('jump on foot', round(top, 2), 'back down', ev('N.hop') == 0)
    ev("window.f=N.spawnFoe('bot',N.me.x+1.2,N.me.z,true);f.fight=()=>[0,0];f.hp=f.max=200;0"); K.press('Space'); time.sleep(1.4); print('landing on a robot costs it', 200 - ev('f.hp')); ev("f.die(true)")
    ev("N.enter(N.add('compact','#fff',N.me.x+3,N.me.z,0));N.turbo=100"); time.sleep(.3); K.press('Space'); top = 0; t = time.time()
    while time.time() - t < 1.3: top = max(top, ev('N.car.y')); time.sleep(.02)
    print('car hop', round(top, 2), 'turbo', ev('Math.round(N.turbo)'), 'ground', ev('N.car.y<.3'))
    ev("N.leave(true);const r=L.racks.find(r=>r.d===6);window.r=r;N.put({x:r.x+11,z:r.z},false);delete __nc.save.arms[r.k];N.armory()"); time.sleep(.5); shot(g, 'f_rack'); n = ev("N.drops.filter(d=>d.kind==='tool').length"); ev("N.me.x=r.x+1;N.me.z=r.z"); time.sleep(.5); print('tools near', n, 'picked', ev("r.k"), J("[__nc.save.arms[r.k],__nc.save.arm]"))
    ev("window.R=[0,1].map(i=>N.spawnFoe('raider',N.me.x+13+i*2,N.me.z+i*3,true));N.safe=0;N.hp=100;0"); time.sleep(3.2); shot(g, 'f_raiders'); print('raiders shoot: health', ev('Math.round(N.hp)'), 'arms', J('R.map(r=>r.arm)')); ev("R.forEach(r=>r.hurt(99))"); time.sleep(.5); print('dizzy, not broken', J("N.folk.list.slice(-2).map(p=>p.out)"), 'dropped', ev("N.drops.filter(d=>d.kind==='tool').length")); shot(g, 'f_dizzy')
    way = ev("(()=>{const w=e=>N.closed.has(e.id)?Infinity:e.len;return [6,7,8].map(d=>{const r=L.route(L.node(1,2,2).id,L.node(d,2,2).id,w);return r&&r.length})})()"); print('roads from the old quarter to the west coast', way, 'locked airport', ev("L.route(L.node(1,2,2).id,L.node(5,2,2).id,e=>N.closed.has(e.id)?Infinity:e.len)"))
    ev("delete __nc.save.lessons.l37;__nc.save.lessons.l37=undefined;__nc.save.freeTime=7*60-62"); time.sleep(.3); print('gauge', ev("document.getElementById('roam').textContent"), ev("!document.getElementById('roam').classList.contains('hide')")); shot(g, 'f_gauge')
    ev("__nc.save.freeTime=7*60-.5;N.job=false"); time.sleep(4); print('tow: active mission', ev('N.active') or ev("document.querySelector('#say b')?.textContent"), 'freeTime', ev('Math.round(__nc.save.freeTime)')); shot(g, 'f_tow')
    print('errors', g.errors[:4])
