"""Side jobs, workshop, saving, the tow truck, bridges and quitting a mission. Usage: extras.py <jobs|rest|arms|people>"""
import sys, time, re
from kit import page, shot
import pathlib
BOT = re.search(r'BOT = """(.*?)"""', pathlib.Path('story.py').read_text(encoding='utf-8'), re.S).group(1)
if sys.argv[1] == 'jobs':
    with page('?m=28&cheat&play&q=0') as g:
        g.evaluate("window.__jobs={};const G=__nc.g,r=G.run.bind(G);G.run=async(t,s,j)=>{const a=performance.now(),o=await r(t,s,j);(__jobs[t]??=[]).push(o);return o;};0"); g.evaluate(BOT); t = time.time()
        while time.time() - t < 50:
            g.evaluate("if(!__nc.g.active&&!__nc.g.busy)void __nc.g.phone()"); time.sleep(.3)
        print('jobs', g.evaluate('JSON.stringify(__jobs)'), 'count', g.evaluate('__nc.save.jobs'), 'stuck ms', g.evaluate('__stuck'), g.errors[:3])
elif sys.argv[1] == 'arms':
    with page('?m=28&play&q=0') as g:
        ev = g.evaluate; J = lambda s: ev('JSON.stringify(' + s + ')')
        print('no lessons: tools', J('Object.keys(__nc.save.arms)')); ev("for(const l of ['l36','l39'])__nc.save.lessons[l]={quiz:true,medal:1};__nc.g.gifts()"); print('after 36+39', J('__nc.save.arms'))
        ev("import('/src/world/layout.ts').then(l=>{const p=l.node(1,2,1);__nc.g.put({x:p.x-4,z:p.z+3},false);window.N=__nc.g;N.populate=()=>{};for(const c of [...N.cars])N.scrap(c);for(const f of N.foes)f.die(true)})"); time.sleep(.6)
        for k in ('w', 'd'): g.keyboard.press(k)
        ev("window.F=(k,x,z)=>{const f=N.spawnFoe(k,N.me.x+x,N.me.z+z);f.fight=()=>[0,0];return f};window.c0=N.add('compact','#fff',N.me.x+16,N.me.z,0);0")
        g.keyboard.press('1'); g.mouse.move(640 + 250, 372); g.mouse.down(); time.sleep(4.5); g.mouse.up(); print('mouse fire: car', J('[c0.hp<=0,!!c0.dead]'), 'heat', ev('Math.round(N.arms.heat)'), 'wanted', ev('N.wanted'))
        ev("N.wanted=0;N.arms.heat=0;N.active='t';window.f1=F('bot',10,0);f1.hp=f1.max=500;0"); g.keyboard.press('5'); g.mouse.click(890, 372); time.sleep(.3); print('freeze', J('[__nc.save.arm,+f1.freeze.toFixed(1),f1.hp<500]')); 
        ev("N.safe=0;N.hp=100;__nc.save.vest=100;N.hurt(20,0,0)"); print('vest', J('[N.hp,__nc.save.vest]')); g.keyboard.press('r'); time.sleep(.15); ev("N.hurtT=0;N.safe=0;N.hurt(50,0,0)"); print('firewall holds', J('[Math.round(N.hp),+N.arms.wall.toFixed(1)]')); g.keyboard.press('t'); time.sleep(.1); print('ping', ev('N.arms.ping>0'))
        x = ev('N.me.x'); g.keyboard.down('d'); g.keyboard.press('f'); time.sleep(.3); g.keyboard.up('d'); print('dash m', round(ev('N.me.x') - x, 1))
        ev("__nc.save.arms.lsa=3;f1.die(true);window.B=[F('bot',14,0),F('bot',16,2),F('bot',15,-2)];0"); g.keyboard.press('6'); g.mouse.click(900, 372); time.sleep(.9); print('blast kills', J('B.filter(b=>b.gone).length'), 'ammo', ev('__nc.save.arms.lsa'))
        ev("__nc.save.arms.burst=1"); g.keyboard.press('2'); g.mouse.move(900, 300); g.mouse.down(); time.sleep(.5); g.mouse.up(); print('empty falls back to', ev('__nc.save.arm'))
        z = [];
        for k in ('v', 'v', 'v'): g.keyboard.press(k); time.sleep(1.6); z.append([ev('__nc.save.opt.zoom'), round(ev('N.cam.position.y'))])
        g.mouse.wheel(0, 300); time.sleep(.3); z.append(round(ev('__nc.save.opt.zoom'), 2)); g.keyboard.down('='); time.sleep(.4); g.keyboard.up('='); z.append(round(ev('__nc.save.opt.zoom'), 2)); print('zoom', z)
        for k in ('ammo', 'armor', 'magnet', 'star', 'ghost', 'double', 'heart', 'turbo'): ev(f"N.drop('{k}',N.me.x,N.me.z,true)")
        time.sleep(.4); print('powers', J('N.arms.pow'), 'vest', ev('Math.round(__nc.save.vest)'))
        ev("N.active='';__nc.save.coins=3000;__nc.ui.workshop('gear')"); time.sleep(.3); shot(g, 'gearshop'); n = len(ev('Object.keys(__nc.save.arms)')); ev("document.querySelectorAll('.item .slot')[3].click()"); time.sleep(.1); print('bought', n, '->', J('Object.keys(__nc.save.arms)'), ev('__nc.save.coins')); ev("document.querySelectorAll('.item .slot')[2].click()"); print('burst ammo', ev('__nc.save.arms.burst')); print('errors', g.errors[:4])
elif sys.argv[1] == 'people':
    # real mouse and keyboard: shoot somebody, run somebody over, watch them get dizzy and vanish, slow time, bounce the echo ball
    with page('?m=28&cheat&play&q=0') as g:
        ev = g.evaluate; J = lambda s: ev('JSON.stringify(' + s + ')')
        ev("import('/src/world/layout.ts').then(l=>{window.N=__nc.g;const p=l.node(1,2,1);N.put({x:p.x-4,z:p.z+3},false);N.populate=()=>{};N.wanted=0;for(const c of [...N.cars])N.scrap(c);for(const f of N.foes)f.die(true);window.P=(x,z)=>{const p=N.folk.list.find(q=>!q.out&&!window.used?.has(q));(window.used??=new Set()).add(p);p.x=N.me.x+x;p.z=N.me.z+z;p.vx=p.vz=0;p.v=0;p.fear=0;p.nerve=1;return p}})"); time.sleep(.7)
        def watch(name, secs=4.6):
            seen, t = [], time.time()
            while time.time() - t < secs:
                s = ev(f"{name}.x<-900?'gone':{name}.out||'walk'")
                if not seen or seen[-1] != s: seen.append(s)
                if s == 'gone': break
                time.sleep(.04)
            return seen
        ev("window.p1=P(9,0);0"); g.keyboard.press('1'); g.mouse.move(890, 372); g.mouse.down(); time.sleep(.5); g.mouse.up(); print('shot person', watch('p1'))
        ev("{const c=N.add('taxi','#f2b632',N.me.x+1.5,N.me.z,0);c.vx=c.vz=0}"); time.sleep(.2); g.keyboard.press('e'); time.sleep(.4); inside = ev('!!N.car')
        ev("window.p2=P(24,0);0"); g.keyboard.down('w'); r = watch('p2', 7); g.keyboard.up('w'); print('in car', inside, '| driven over', r, '| dizzy', ev('__nc.save.dizzy'), 'heat', ev('Math.round(N.arms.heat)'), 'speed', ev('Math.round(N.me.x)'))
        g.keyboard.down('s'); time.sleep(.5); g.keyboard.up('s'); ev("N.put({x:N.me.x,z:N.me.z},false)"); time.sleep(.3)
        g.keyboard.press('z'); time.sleep(.15); print('slow', J('[N.arms.slow>4,N.arms.cd.slow>20]'))
        ev("__nc.save.arms.echo=9;window.p3=P(12,0);0"); time.sleep(.1); g.keyboard.press('7'); g.mouse.click(900, 372); print('echo', ev('__nc.save.arm'), watch('p3', 7), 'left', ev('__nc.save.arms.echo'))
        ev("N.wanted=0;N.arms.heat=0;N.arms.cd.dash=0;window.p4=P(3,0);0"); g.keyboard.down('d'); time.sleep(.05); g.keyboard.press('f'); print('dash into person', watch('p4')); g.keyboard.up('d'); print('people alive', J('[N.folk.list.length,N.folk.list.filter(p=>p.x>-900).length]'), 'errors', g.errors[:4])
else:
    with page('?m=9&cheat&play&q=0') as g:
        ev = g.evaluate
        print('bridges shut', ev('[...__nc.g.closed.keys()].length'), 'open list', ev('[2,3,4,5,6].map(o=>__nc.g.bridgeOpen(o))'))
        ev("__nc.save.coins=5000;__nc.ui.workshop('up')"); time.sleep(.2); ev("document.querySelectorAll('.item .slot')[0].click()"); print('upgrade', ev('JSON.stringify(__nc.save.up)'), ev('__nc.save.coins'))
        ev("__nc.ui.workshop('car')"); time.sleep(.2); ev("document.querySelectorAll('.item .slot')[2].click()"); print('car', ev('__nc.save.car'), ev('__nc.g.car&&__nc.g.car.kind'))
        ev("__nc.ui.workshop('paint')"); time.sleep(.2); ev("document.querySelectorAll('.swatch')[3].click()"); ev("__nc.ui.closeScreen()"); time.sleep(.3)
        ev("import('/src/world/layout.ts').then(L=>{const c=L.crystals.find(c=>c.d===2);__nc.g.car.x=c.x;__nc.g.car.z=c.z;})"); time.sleep(.8); print('crystals', ev('__nc.save.found.length'))
        # leaving a lesson early must not trap the player
        ev("__nc.save.mission=8;__nc.save.lessons.l37=undefined;delete __nc.save.lessons.l37;import('/src/world/layout.ts').then(L=>{const h=L.place.hub2;__nc.g.car.x=h.x;__nc.g.car.z=h.z;__nc.g.refresh()})"); time.sleep(1.2)
        for _ in range(4): ev("document.getElementById('say').classList.contains('hide')||document.getElementById('say').click()"); time.sleep(.3)
        time.sleep(.5); print('lesson open', ev("!document.getElementById('lessonsheet').classList.contains('hide')")); ev("document.querySelector('#lessonsheet .back').click()"); time.sleep(6)
        print('after leaving: open again?', ev("!document.getElementById('lessonsheet').classList.contains('hide')||!document.getElementById('say').classList.contains('hide')"), 'prompt', ev("document.getElementById('prompt').textContent"), 'active', ev('__nc.g.active')); shot(g, 'left')
        # tow truck
        ev("import('/src/world/layout.ts').then(L=>{const n=L.node(2,4,4);__nc.g.put({x:n.x,z:n.z});__nc.save.freeTime=7*60-1})"); time.sleep(3.5); print('tow: near hub', ev("import('/src/world/layout.ts').then(L=>Math.round(Math.hypot(__nc.g.me.x-L.place.hub2.x,__nc.g.me.z-L.place.hub2.z)))"), 'freeTime', ev('Math.round(__nc.save.freeTime)'))
        # wreck, on foot, enter
        # the tow starts the waiting mission by itself: leave its lesson, then get into a car
        for _ in range(6): ev("document.getElementById('say').classList.contains('hide')||document.getElementById('say').click()"); time.sleep(.3)
        print('tow opened the lesson', ev("!document.getElementById('lessonsheet').classList.contains('hide')")); ev("document.querySelector('#lessonsheet .back')?.click()"); time.sleep(.5)
        if ev('!__nc.g.car'): ev("{const n=__nc.g;n.add('taxi','#f2b632',n.me.x+3,n.me.z,0);}0"); time.sleep(.2); g.keyboard.press('e'); time.sleep(.4)
        ev("__nc.g.safe=0;__nc.g.wreck(__nc.g.car)"); time.sleep(.5); print('on foot', ev('!__nc.g.car')); g.keyboard.down('d'); time.sleep(.6); g.keyboard.up('d'); shot(g, 'foot')
        ev("{const n=__nc.g,c=n.add('taxi','#f2b632',n.me.x+3,n.me.z,0);}"); time.sleep(.2); g.keyboard.press('e'); time.sleep(.3); print('in car again', ev('!!__nc.g.car'))
        ev("__nc.g.wanted=2"); time.sleep(3); g.keyboard.press('m'); time.sleep(.3); shot(g, 'map'); g.keyboard.press('m'); time.sleep(.2); g.keyboard.press('Escape'); time.sleep(.3); print('paused', ev("document.querySelector('.bhead h2').textContent")); ev('__nc.ui.closeScreen()')
        ev("dispatchEvent(new Event('pagehide'))"); before = ev('JSON.stringify([__nc.save.mission,__nc.save.coins,__nc.save.car,__nc.save.up,__nc.save.found,__nc.save.paint])'); g.goto(g.url.split('?')[0]); g.wait_for_function('!!window.__nc'); time.sleep(1); after = ev('JSON.stringify([__nc.save.mission,__nc.save.coins,__nc.save.car,__nc.save.up,__nc.save.found,__nc.save.paint])'); print('save kept', before == after, after); shot(g, 'title2')
        ev("[...document.querySelectorAll('.exit')][1].click()"); time.sleep(.2); ev("[...document.querySelectorAll('.slot')][0].click()"); time.sleep(.2); shot(g, 'create'); g.fill('input', 'נועה'); g.keyboard.press('Enter'); time.sleep(1); print('new game', ev('JSON.stringify([__nc.save.name,__nc.save.mission,__nc.save.coins,__nc.g.running])'), 'errors', g.errors[:4])
