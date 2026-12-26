"""Playing inside: play.py arcade | casino | tow | quests <first> <last>. Every cabinet pays by score, every table keeps honest books, every side story can be finished."""
import re, sys, time
from kit import page, shot
W = sys.argv[1]
SET = "import('/src/world/layout.ts').then(l=>{window.L=l;window.N=__nc.g;__nc.save.coins=1000})"
GO = lambda k: f"(()=>{{const q=L.doors.find(q=>q.id==='{k}');N.put({{x:q.x,z:q.z+2}},false);N.inside.enter(q)}})()"
if W == 'arcade':
    with page('?m=9&cheat&play&q=0') as g:
        ev = g.evaluate; ev(SET); time.sleep(.4); ev(GO('arcade6')); time.sleep(1.2)
        ev("window.bot=setInterval(()=>{const c=window.__cab;if(!c||c.g.over)return;for(const q of['left','right','up','down','fire'])Math.random()<.12?(c.k.hit.add(q),c.k.held.add(q)):Math.random()<.2&&c.k.held.delete(q);if(window.fast)for(let i=0;i<20&&!c.g.over;i++){c.g.step(.02,c.k);c.k.hit.clear()}},25)")
        for c in 'snake blocks guard bricks cross'.split():
            ev(f"(()=>{{const s=N.inside.room.stations.find(s=>s.act.includes('{c}'));N.inside.act(s);window.fast=false}})()"); time.sleep(.2); a = ev('__nc.save.coins')
            g.click('#screen .slot.big'); time.sleep(3); shot(g, 'a_' + c); ev('fast=true'); [time.sleep(.2) for _ in range(35) if not ev('__cab.g.over')]; ev('__cab.g.over=true'); s1 = ev('__cab.g.score'); time.sleep(1.4)
            print(c, 'score', s1, 'coins', ev('__nc.save.coins') - a, 'note', g.inner_text('#screen .stext'))
            ev('fast=false'); g.click('#screen .slot.big'); time.sleep(.2); a = ev('__nc.save.coins'); ev('__cab.g.score=200;__cab.g.over=true'); time.sleep(1.4); print('   gold pays', ev('__nc.save.coins') - a)
        print('errors', g.errors[:3])
elif W == 'casino':
    with page('?m=28&cheat&play&q=0') as g:
        ev = g.evaluate; ev(SET); time.sleep(.4); ev("for(const l of['l36','l37','l38','l39','l40'])__nc.save.lessons[l]={quiz:true,medal:1}"); ev(GO('casino7')); time.sleep(1.2)
        ev("window.T0=setTimeout;window.setTimeout=(f,t,...a)=>T0(f,t>30?t/40:t,...a);0")
        for t in 'slots wheel hilo bj quiz'.split():
            ev(f"(()=>{{const s=N.inside.room.stations.find(s=>s.act==='{t}');N.inside.act(s)}})()"); time.sleep(.2)
            r = ev("""async t=>{const sv=__nc.save,w=ms=>new Promise(r=>T0(r,ms)),A=sv.coins,P=sv.casino.plays,W0=sv.casino.won-sv.casino.lost;let min=1e9;sv.coins=1e5;const n=t==='quiz'||t==='hilo'?200:t==='bj'?120:80;for(let i=0;i<n;i++){const B=[...document.querySelectorAll('#screen .cacts button')];const p=sv.casino.plays;B[0].click();await w(1);if(t==='hilo'){for(let q=0;q<40&&sv.casino.plays===p;q++){B[2].disabled?B[0].disabled?B[1].click():B[0].click():B[2].click();await w(1)}}if(t==='bj'){B[2].click()}if(t==='quiz'){const o=document.querySelectorAll('#screen .qrow');if(!o.length)return'no question';o[i%o.length].click()}for(let q=0;q<400&&sv.casino.plays===p;q++)await w(4);if(sv.casino.plays!==p+1)return'stuck at '+i+' '+(sv.casino.plays-p);}
const d=sv.coins-1e5,b=sv.casino.won-sv.casino.lost-W0;sv.coins=1000;return{plays:sv.casino.plays-P,net:d,books:b,perCoin:+(1+d/(10*n)).toFixed(2)}}""", t)
            print(t, r); shot(g, 'c_' + t)
        ev("(()=>{__nc.save.coins=3;const s=N.inside.room.stations.find(s=>s.act==='slots');N.inside.act(s)})()"); g.click('#screen .cacts button'); time.sleep(.2); print('no coins:', g.inner_text('#screen .cmsg'), ev('__nc.save.coins'), 'errors', g.errors[:3])
elif W == 'tow':
    for how in ('room', 'arcade'):
        with page('?m=9&cheat&play&q=0') as g:
            ev = g.evaluate; ev(SET); time.sleep(.4); ev(GO('arcade6')); time.sleep(1.2); ev("__nc.save.freeTime=418")
            if how == 'arcade': ev("N.inside.act(N.inside.room.stations.find(s=>s.act.includes('snake')))"); time.sleep(.2); g.click('#screen .slot.big')
            time.sleep(6); print(how, 'inside', ev('N.inside.on'), 'free', ev('__nc.save.freeTime'), 'open:', ev("['say','lessonsheet','screen'].filter(i=>!document.getElementById(i).classList.contains('hide'))+' | '+N.active+' | '+N.mode"), g.errors[:2]); shot(g, 'tow_' + how)
else:
    a, b = int(sys.argv[2]), int(sys.argv[3]); src = open('drive.py', encoding='utf8').read(); BOT = re.search(r'BOT = """(.*?)"""', src, re.S)[1]
    with page('?m=28&cheat&play&q=0') as g:
        ev = g.evaluate; ev(SET); time.sleep(.4); ev("for(const l of['l36','l37','l38','l39','l40'])__nc.save.lessons[l]={quiz:true,medal:1}"); ev(BOT); ev("import('/src/game/quests.ts').then(q=>window.Q=q.QUESTS)"); time.sleep(.3)
        print('bad places', ev("import('/src/game/quests.ts').then(q=>q.questPlaces())"))
        for i in range(a, b + 1):
            ev(f"(()=>{{const q=Q[{i}];__nc.save.freeTime=0;N.wanted=0;N.put({{x:L.doors.find(d=>d.id==='garage'+q.d).x,z:L.doors.find(d=>d.id==='garage'+q.d).z+11}},true);N.quest(q)}})()"); t = time.time(); ok = False; c = ev('__nc.save.coins')
            while time.time() - t < 45:
                time.sleep(.3); ok = ev(f'__nc.save.quests.includes(Q[{i}].id)')
                if ok or not ev('!!N.active') and time.time() - t > 4: break
            time.sleep(.2); ok = ev(f'__nc.save.quests.includes(Q[{i}].id)')
            print(i, ev(f'Q[{i}].id'), 'DONE' if ok else 'NOT DONE', round(time.time() - t), 's', 'coins', ev('__nc.save.coins') - c, '' if ok else ev("document.getElementById('task').textContent+' '+N.active+' '+JSON.stringify(N.target)"), flush=True)
            if not ok: shot(g, f'q{i}'); break
        print('retries', ev("JSON.stringify(__rep)")[:300], 'log', ev('__log.slice(0,2)'), 'errors', g.errors[:3])
