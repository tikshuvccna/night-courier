"""Plays story missions by itself (jumps between places) to check that every step can finish. Usage: story.py <first> <last>"""
import sys, time
from kit import page, shot
a, b = int(sys.argv[1]), int(sys.argv[2])
BOT = """()=>{const {g,ui,save}=__nc;const log=window.__log=[];let last='',since=performance.now();
const go=p=>{const c=g.car;const o=c||g.me;o.x=p.x;o.z=p.z;o.vx=o.vz=0;g.me.x=p.x;g.me.z=p.z;};let phase=0;
const h=setInterval(()=>{try{
 const vis=id=>!document.getElementById(id).classList.contains('hide');
 const k=save.mission+'|'+g.active+'|'+document.querySelector('#task').textContent;if(k!==last){last=k;since=performance.now();log.push(Math.round(performance.now()/1000)+' '+k);}
 window.__stuck=performance.now()-since;
 g.hp=100;if(g.car)g.car.hp=Math.max(g.car.hp,200);
 if(vis('say')){document.getElementById('say').click();return;}
 if(vis('lessonsheet')){const id=['l36','l37','l38','l39','l40'].find(l=>!(save.lessons[l]&&save.lessons[l].quiz));if(id)save.lessons[id]={quiz:true,medal:1};document.querySelector('#lessonsheet .back').click();return;}
 if(vis('screen')){const n=document.querySelector('#screen .next');if(n)n.click();return;}
 if(g.busy)return;
 for(const f of [...g.foes])if(!f.wild){f.on=true;f.hurt(60,true);}
 if(g.boss&&!g.boss.done){const B=g.boss;if(B.shield){const p=B.pylons.find(p=>p.i===B.q.correct);if(p)go(p);}else{go({x:B.x+14,z:B.z});B.hurt(60);}}
 else if(g.beaconsView.length){const p=g.beaconsView.find(p=>p.i===ui.q.q.correct);go(p);}
 else if(ui.q&&ui.q.arrows&&g.target){const t=g.target;if(phase===0||phase.x!==t.x||phase.z!==t.z){phase=t;go(t);}else{const an=ui.q.arrows[ui.q.q.correct];go({x:t.x+Math.cos(an)*18,z:t.z+Math.sin(an)*18});phase=0;}}
 else if(g.wanted>0&&!g.target){g.calmT=9;for(const c of [...g.cars])if(c.role==='guard')g.scrap(c);}
 else if(g.target)go(g.target);
 for(let i=0;i<14&&!g.busy;i++)g.tick(1/60);
}catch(e){log.push('ERR '+e.stack);}},60);}"""
with page(f'?m={a}&cheat&play&q=0') as g:
    g.evaluate(BOT); t = time.time(); end = 'none'
    while time.time() - t < 100:
        time.sleep(0.5); m, stuck, ended = g.evaluate('[__nc.save.mission, window.__stuck, __nc.save.ended]')
        if m > b: end = 'DONE'; break
        if stuck > 14000: end = 'STUCK'; break
    log = g.evaluate('window.__log')
    print(f'{a}-{b}', end, 'mission', m, 'ended', ended, round(time.time() - t), 's errors', g.errors[:4])
    if end != 'DONE': print('\n'.join(log[-12:])); shot(g, f'stuck{a}')
    print(*[l for l in log if 'ERR' in l][:3])
    if ended: time.sleep(3); shot(g, 'afterend')
