"""The wardens: they see, lose, search; hiding places, quiet driving and buildings put the stars out. hunt.py"""
import time
from kit import page, shot
with page('?m=9&cheat&play&q=0') as g:
    ev = g.evaluate; J = lambda s: ev('JSON.stringify(' + s + ')'); S = "[N.wanted,N.hunt.seen,N.hunt.hide,+N.hunt.quiet.toFixed(1)]"
    ev("import('/src/world/layout.ts').then(l=>{window.L=l;window.N=__nc.g;window.star=n=>{N.wanted=n;N.arms.star(n);N.calmT=0};window.clear2=()=>{for(const c of [...N.cars])if(c!==N.car)N.scrap(c);for(const f of N.foes)f.die(true)}})"); time.sleep(.4)
    def until0(limit):
        t = ev('N.time')
        while ev('N.time') - t < limit and ev('N.wanted') > 0: time.sleep(.1)
        return round(ev('N.time') - t, 1), J(S), 'health', ev('Math.round(N.hp)')
    ev("(()=>{const p=L.parks.find(p=>p.d===1);N.put({x:p.x+13,z:p.z+4},false);star(3)})()"); time.sleep(.3); print('on foot in a park, 3 stars:', *until0(40)); shot(g, 'h_park')
    ev("clear2();(()=>{const s=L.spots.find(s=>L.districtAt(s.x,s.z).id===1);N.put(s,true);N.car.x=s.x;N.car.z=s.z;star(2)})()"); time.sleep(3); shot(g, 'h_bay'); print('parked in a bay, 2 stars:', *until0(30))
    ev("clear2();(()=>{const q=L.doors.find(q=>q.id==='kiosk1');N.put({x:q.x,z:q.z+2},false);star(3)})()"); time.sleep(1); g.keyboard.press('e'); time.sleep(1); print('in a building, 3 stars:', *until0(25)); shot(g, 'h_in'); ev('N.inside.close()')
    ev("clear2();N.hp=100;(()=>{const p=L.node(1,2,2);N.put({x:p.x+4,z:p.z},true);N.hurt=()=>{};star(3)})()"); g.keyboard.down('w'); t = time.time(); seen = 0; n = 0; ev("N.out=0")
    while time.time() - t < 45 and ev('N.wanted') > 0:
        # a calm driver: 60% gas around the block, turning at walls
        n += 1; seen += ev('N.hunt.seen'); g.keyboard.up('w') if ev('N.car&&N.car.speed>15') else g.keyboard.down('w')
        if ev('N.car&&N.car.speed<2'): g.keyboard.down('d')
        else: g.keyboard.up('d')
        time.sleep(.1)
    print('slow driving, 3 stars: gone after', round(time.time() - t), 's', J(S), 'seen', round(100 * seen / max(1, n)), '% of the time'); shot(g, 'h_drive')
    print('errors', g.errors[:4])
