"""Roads, special vehicles and hidden places. Usage: world.py <roads|sea|air|secrets|fleet>"""
import sys, time
from kit import page, shot
w = sys.argv[1]
with page('?m=28&cheat&play&q=2') as g:
    ev = g.evaluate; J = lambda s: ev('JSON.stringify(' + s + ')'); K = g.keyboard
    ev("import('/src/world/layout.ts').then(l=>{window.L=l;window.N=__nc.g;N.wanted=0;window.at=(x,z,c)=>N.put({x,z},!!c);window.get=k=>{const c=N.cars.filter(c=>c.kind===k&&!c.dead).sort((a,b)=>Math.hypot(a.x-N.me.x,a.z-N.me.z)-Math.hypot(b.x-N.me.x,b.z-N.me.z))[0];return c}})"); time.sleep(.3)
    if w == 'roads':
        for i, (z, d, a, b, dx, dz) in enumerate([(1, 1, 2, 2, 4, 3), (.42, 2, 1, 1, 25, 4), (1, 3, 0, 0, 5, 5)]):
            ev(f"__nc.save.opt.zoom={z};const p=L.node({d},{a},{b});at(p.x+{dx},p.z+{dz},1)"); time.sleep(3); shot(g, f'w_road{i}')
        time.sleep(12); shot(g, 'w_road3'); off = ev("N.cars.filter(c=>c.role==='traffic').map(c=>{const a=L.nodes[c.from],b=L.nodes[c.to],h=Math.abs(a.z-b.z)<1;return +Math.abs(h?c.z-a.z:c.x-a.x).toFixed(1)})"); print('distance of traffic from the middle line', off, ev("[...new Set(N.cars.map(c=>c.kind))].join()"))
    if w == 'sea':
        ev("__nc.save.opt.zoom=.3;const f=L.fleet[0];at(f.x+4.5,f.z,0)"); time.sleep(.8); print('prompt', ev("document.getElementById('prompt').textContent")); K.press('e'); time.sleep(.4); print('in', ev('N.car&&N.car.kind'))
        K.down('w'); time.sleep(3); shot(g, 'w_boat'); K.down('d'); time.sleep(1.2); K.up('d'); time.sleep(1.5); K.up('w'); print('boat', J('[N.car.speed.toFixed(1),N.car.x|0,N.car.z|0,N.car.y.toFixed(1)]'), 'tile', ev("L.tileAt(N.car.x,N.car.z)")); near = ev('!!N.shore(N.car,7.5)'); K.press('e'); time.sleep(.3); print('near a shore', near, 'still aboard', ev('!!N.car')); ev('if(!N.car)N.enter(get("speed"))')
        ev("const c=N.car;c.x=L.place.rig.x+34;c.z=L.place.rig.z;c.vx=12;c.vz=0"); time.sleep(.1); far = ev('!N.shore(N.car,7.5)'); ev("__nc.input.press('exit');__nc.input.release('exit')"); time.sleep(1); print('open sea', far, 'green button keeps you aboard', ev('!!N.car'), ev("document.getElementById('toast').textContent"))
        ev("const c=N.car;c.x=L.fleet[0].x;c.z=L.fleet[0].z;c.vx=c.vz=0"); time.sleep(.5); K.press('e'); time.sleep(.4); print('ashore', ev('!N.car'), ev('L.tileAt(N.me.x,N.me.z)'))
        ev("at(L.place.rig.x,L.place.rig.z+6,0)"); time.sleep(1.2); print('secret', J('__nc.save.secrets'), J('__nc.save.cars')); shot(g, 'w_rig'); ev("N.enter(get('hover'))"); K.down('w'); time.sleep(2.6); shot(g, 'w_hover'); K.up('w'); print('hover', J('[N.car.kind,N.car.x|0,N.car.z|0,N.car.y.toFixed(1),L.tileAt(N.car.x,N.car.z)]'))
        ev("const c=N.car;N.wreck(c)"); time.sleep(.6); print('wreck at sea puts me on tile', ev('L.tileAt(N.me.x,N.me.z)'), ev('!N.car'))
    if w == 'air':
        ev("__nc.save.opt.zoom=.42;const f=L.fleet.find(f=>f.k==='heli');at(f.x+3.5,f.z+3,0)"); time.sleep(1); print('prompt', ev("document.getElementById('prompt').textContent")); shot(g, 'w_heli0'); K.press('e'); time.sleep(.3); K.down('w'); time.sleep(5); shot(g, 'w_heli1'); K.up('w'); print('flying', J('[N.car.kind,N.car.y|0,N.car.speed|0,N.car.x|0,N.car.z|0,N.high]'))
        ev("const p=L.node(1,2,2);N.car.x=p.x;N.car.z=p.z;N.car.vx=N.car.vz=0"); time.sleep(.4); K.press('e'); time.sleep(6.5); print('landed', J('[N.car.y,N.car.lift]')); shot(g, 'w_heli2'); K.press('e'); time.sleep(.4); print('out', ev('!N.car'))
        ev("__nc.save.bosses=['1'];N.enter(get('heli'));N.car.y=34;N.car.lift=1;const p=L.node(4,2,2);N.car.x=p.x;N.car.z=p.z"); time.sleep(.5); K.press('e'); time.sleep(.5); print('locked district refuses', ev('N.car.lift')); ev("N.wreck(N.car)"); time.sleep(4); print('after a crash', J('[!N.car,L.tileAt(N.me.x,N.me.z),L.landOf(N.me.x/6|0,N.me.z/6|0)]'))
    if w == 'secrets':
        ev("__nc.save.opt.zoom=.35;0")
        for s in ('vpn', 'dock', 'fiber', 'unit', 'lost', 'loop'):
            ev(f"const s=L.secrets.find(s=>s.id==='{s}');at(s.x,s.z+8,0)"); time.sleep(2.2); shot(g, 'w_s_' + s); print(s, J('__nc.save.secrets.length'), ev("N.cars.filter(c=>Math.hypot(c.x-N.me.x,c.z-N.me.z)<22).map(c=>c.kind).join()"), 'walk out', ev("(()=>{let q=[[N.me.x/6|0,N.me.z/6|0]],s=new Set([q[0]+'']),r=0;while(q.length&&r<400){const [x,z]=q.shift();r++;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=[x+a,z+b];if(!L.isSolid(...k)&&!s.has(k+'')){s.add(k+'');q.push(k)}}}return r})()"))
        ev("const t=L.tunnel[0];at(t.x+1,t.z+1,0)"); time.sleep(.6); print('prompt', ev("document.getElementById('prompt').textContent")); K.press('e'); time.sleep(2); print('through the tunnel', J('[N.me.x|0,N.me.z|0]'), J('[L.place.loop.x,L.place.loop.z]'), 'busy', ev('N.busy')); shot(g, 'w_isle'); K.press('Escape'); time.sleep(.3); shot(g, 'w_pause')
    if w == 'fleet':
        ev("window.R={};for(const k of ['bus','fire','ambulance','unit','jeep','apc','monster','light','ghost','cruiser','dirt']){const p=L.node(1,0,0);at(p.x,p.z,0);for(const c of [...N.cars])N.scrap(c);N.populate=()=>{};const c=N.add(k,'#e8493f',p.x+8,p.z+3,0),e=N.add('compact','#fff',p.x+150,p.z+3,0);N.enter(c);let t=0,v=0;while(t<9&&c.x<e.x-6){c.step(1/60,{gas:1,steer:0,hand:false,turbo:false});v=Math.max(v,c.speed);t+=1/60}R[k]=[+t.toFixed(1),Math.round(v*3.6)]}"); print('seconds for 140 m, top km/h', J('R'))
        for k in ('taxi', 'bus', 'ambulance', 'unit'): print(k, ev(f"(()=>{{N.leave(true);N.enter(N.add('{k}','#fff',N.me.x+3,N.me.z,0));const r=N.shift(()=>'1.2.2',1);return r&&r[0]+' '+r[1].length}})()"))
        ev("N.leave(true);const p=L.node(1,2,2);at(p.x,p.z,0);for(const c of [...N.cars])N.scrap(c);const m=N.add('monster','#35b06f',p.x-20,p.z+3,0);window.E=N.add('compact','#fff',p.x,p.z+3,0);N.enter(m);0"); K.down('w'); time.sleep(1.7); shot(g, 'w_crush'); time.sleep(.6); K.up('w'); print('crushed car hp', ev('E.hp|0'), 'dead', ev('!!E.dead'), 'mine', ev('N.car.hp|0'))
    if w == 'flow':
        r = ev("""()=>{const out={};for(const d of [1,3,5]){const p=L.node(d,2,2);at(p.x,p.z+14,0);N.me.x=p.x+9;N.me.z=p.z+9;const still=new Map();let on=0,all=0,slow=0,crash=0;for(let i=0;i<60*70;i++){N.tick(1/60);if(i<600||i%30)continue;for(const c of N.cars){if(c.role!=='traffic')continue;all++;if(c.speed<1)slow++;if(c.dead)crash++;const a=L.nodes[c.from],b=L.nodes[c.to],h=Math.abs(a.z-b.z)<1,m=h?Math.abs(c.z-a.z):Math.abs(c.x-a.x),k=h?Math.min(Math.abs(c.x-a.x),Math.abs(c.x-b.x)):Math.min(Math.abs(c.z-a.z),Math.abs(c.z-b.z));if(k>14){still.n=(still.n||0)+1;if(Math.abs(m-1.45)<.75||Math.abs(m-4.05)<.75)on++}}}out[d]={cars:N.cars.filter(c=>c.role==='traffic').length,inLane:Math.round(on/still.n*100)+'%',standing:Math.round(slow/all*100)+'%',wrecks:crash,kinds:new Set(N.cars.map(c=>c.kind)).size}}return JSON.stringify(out)}"""); print('traffic', r)
        ev("__nc.save.opt.zoom=1;const p=L.node(3,2,2);at(p.x+3,p.z+4,1)"); time.sleep(6); shot(g, 'w_flow')
        for d in (2, 3, 4, 5):
            ev(f"const s=L.secrets.filter(s=>s.r===6)[{d}-1];at(s.x-3,s.z+8.5,0)"); time.sleep(.7); ev(f"N.enter(get(['','','monster','light','unit','ghost'][{d}]));window.z0=N.car.z"); K.down('w'); time.sleep(2.2); K.up('w'); print('out of the yard', ev('N.car&&N.car.kind'), ev('N.me.z-z0|0'))
    print(w, 'errors', g.errors[:5])
