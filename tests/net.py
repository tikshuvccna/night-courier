"""Two players in one room, in one browser. net.py <local|cloud> : cloud uses the real room server with a throw-away room name."""
import sys, time, random
from kit import URL, shot
from playwright.sync_api import sync_playwright
cloud = sys.argv[1:] == ['cloud']; room = 'test' + str(random.randint(10000, 99999)); q = '?m=28&cheat&play&q=0&calm' + ('' if cloud else '&net=local')
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']); c = b.new_context(viewport={'width': 900, 'height': 560}); P = []
    for i in range(2):
        g = c.new_page(); g.errors = []; g.on('pageerror', lambda e, g=g: g.errors.append(str(e))); g.goto(URL + q); g.wait_for_function('!!window.__nc', timeout=40000); P.append(g)
    A, B = P; both = lambda s: [x.evaluate(s) for x in P]
    both("window.N=__nc.g;N.populate=()=>{};for(const c of [...N.cars])if(c!==N.car)N.scrap(c);N.wanted=0;0")
    for g, n in zip(P, ('נועה', 'דן')): g.evaluate("([r,n])=>N.mates.join(r,n)", [room, n])
    time.sleep(1.5); print('in the room', both('N.mates.count'), both("[...N.mates.list.values()].map(m=>m.n).join()"))
    A.evaluate("N.put({x:N.me.x,z:N.me.z},false)"); at = A.evaluate('[N.me.x,N.me.z]'); B.evaluate("([x,z])=>N.put({x:x+9,z},false)", at); time.sleep(1.2)
    print('A sees B off by', A.evaluate("(()=>{const m=[...N.mates.list.values()][0];return [m.x-N.me.x,m.z-N.me.z].map(v=>+v.toFixed(1))})()"), 'body', A.evaluate("!![...N.mates.list.values()][0].body"))
    B.evaluate("N.safe=0;N.hp=100;__nc.save.vest=0;0"); A.evaluate("Object.defineProperty(N,'haven',{get:()=>false});N.me.a=0;N.arms.aim=0;for(let i=0;i<3;i++)setTimeout(()=>{const w=N.arms;w.aim=0;w.shoot(w.now)},i*700);0"); B.evaluate("Object.defineProperty(N,'haven',{get:()=>false});0"); time.sleep(3.2); print('B health after three shots', B.evaluate('Math.round(N.hp)')); A.bring_to_front(); time.sleep(.4); shot(A, 'n_foot')
    B.evaluate("N.safe=0;N.hurtT=0;N.hp=5;0"); A.evaluate("N.arms.aim=0;N.arms.shoot(N.arms.now);0"); time.sleep(1.8); print('point to A', A.evaluate('N.mates.score'), 'B back at', B.evaluate('Math.round(N.hp)'))
    B.evaluate("([x,z])=>{N.put({x:x+12,z},true);N.mates.say(1)}", at); time.sleep(1); A.bring_to_front(); time.sleep(.5); shot(A, 'n_car'); print('A sees the car', A.evaluate("[...N.mates.list.values()][0].k"), A.evaluate("!![...N.mates.list.values()][0].talk"))
    A.evaluate("__nc.ui.friends()"); time.sleep(.6); shot(A, 'n_room'); print('state seen by B', B.evaluate("[...N.mates.list.values()][0].st")); A.evaluate("__nc.ui.closeScreen()")
    A.evaluate("N.mates.startRace();0"); time.sleep(1.5); print('invitation', B.evaluate("document.getElementById('prompt').textContent")); B.evaluate("void N.mates.enterRace();0"); time.sleep(2); print('racing', both('N.active')); shot(A, 'n_wait'); time.sleep(13)
    for _ in range(26): both("(()=>{const o=N.car??N.me,t=N.target;if(t&&N.active&&!/מתחיל/.test(document.getElementById('task').textContent)){o.x=t.x;o.z=t.z}})()"); time.sleep(.18)
    time.sleep(1); print('results', both("N.mates.race.fin.map(f=>f.n+' '+(f.ms/1000).toFixed(1)).join(' | ')"), both('N.active')); both("N.mates.leave()") if cloud else B.close(); time.sleep(1.5)
    print('after leaving', A.evaluate('N.mates.count'), 'errors', [x.errors[:3] for x in P]); b.close()
