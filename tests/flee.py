"""A bot that only drives away from the wardens (no hiding, no shooting): how often it gets away, and after how long. flee.py [stars] [seed place]"""
import re, sys, time
from kit import page
BOT = re.search(r'BOT = """(.*?)"""', open('drive.py', encoding='utf8').read(), re.S)[1].replace("if(near)input.press('fire');", '').replace("input.press('pulse')", '0')
INS = """()=>{window.N=__nc.g;window.CL=0;window.OUT=[];const T=N.tick.bind(N);N.tick=function(d){CL+=d;T(d);if(window.RUN){RUN.t+=d;if(N.hunt.seen)RUN.seen+=d;const G=N.cars.filter(c=>c.role==='guard'&&!c.dead);RUN.n=Math.max(RUN.n,G.length+N.foes.filter(f=>f.law).length);if(N.wanted<RUN.w){RUN.drops.push(Math.round(RUN.t));RUN.w=N.wanted}if(!N.wanted||RUN.t>150){RUN.end=RUN.end||(N.wanted?'still chased':'away');OUT.push(RUN);window.RUN=null}}};const F=N.faint.bind(N);N.faint=m=>{if(window.RUN)RUN.end='CAUGHT '+m;F(m)}}"""
W = int(sys.argv[1]) if len(sys.argv) > 1 else 3; res = []
with page('?m=28&cheat&play&q=0') as g:
    ev = g.evaluate; ev(INS); ev(BOT); ev("import('/src/world/layout.ts').then(l=>{window.L=l})")
    for d in (1, 2, 3, 4, 5, 7, 8, 6):
        time.sleep(1.2); ev(f"(()=>{{const p=L.node({d},2,2);__nc.save.freeTime=0;for(const c of [...N.cars])if(c!==N.car)N.scrap(c);for(const f of N.foes)f.die(true);N.wanted=0;N.car&&N.car.hp;N.put({{x:p.x+4,z:p.z}},true);N.hp=100;N.caught=0;N.hunt.reset();N.arms.star({W});N.wanted={W};N.calmT=0;window.RUN={{t:0,seen:0,n:0,w:{W},drops:[]}}}})()"); t = time.time()
        while time.time() - t < 7 and ev('!!RUN'): time.sleep(.05)
        r = ev("(()=>{const r=RUN||OUT.at(-1);window.RUN=null;return r})()"); res.append(r); print(d, r.get('end', 'time up'), round(r['t']), 's, seen', round(100 * r['seen'] / max(r['t'], .1)), '%, most chasers', r['n'], 'stars fell at', r['drops'])
    print('got away', sum(r.get('end') == 'away' for r in res), 'of', len(res), 'errors', g.errors[:3], ev('__log.slice(0,2)'))
