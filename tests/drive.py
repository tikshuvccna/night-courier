"""A bot that really drives, shoots and answers (faster than real time). Reports time and retries per mission. Usage: drive.py <first> <last> [calm]"""
import sys, time
from kit import page, shot
a, b = int(sys.argv[1]), int(sys.argv[2]); calm = '&calm' if len(sys.argv) > 3 else ''
BOT = """async()=>{const L=await import('/src/world/layout.ts');const {g,ui,save,input}=__nc;const R=window.__rep={};window.__log=[];
const card=ui.card.bind(ui);let gt=0,start=0,cur=-1;ui.card=(t,s,c)=>{if(c==='bad'){const r=R[save.mission]??={retry:0};r.retry++;r.why=(r.why||'')+' '+t+'@'+g.active+Math.round(gt-start);}card(t,s,c);};
const toast=ui.toast.bind(ui);ui.toast=(t,c)=>{if(t.includes('הרכב כבה')||t.includes('תפסו'))(R[save.mission]??={retry:0}).wreck=((R[save.mission].wreck)||0)+1;toast(t,c);};
const set=(k,v)=>v?input.press(k):input.release(k);let rev=0,stuck=0,ph=null,jig=0,tl=[];
const aim=()=>{const me=g.me;
 if(g.boss&&!g.boss.done){const B=g.boss;if(B.shield){const p=B.pylons.find(p=>p.i===B.q.correct);if(p)return[p,1];}const t=gt*0.55;return[{x:B.cx+Math.cos(t)*30,z:B.cz+Math.sin(t)*20},1];}
 if(g.beaconsView.length)return[g.beaconsView.find(p=>p.i===ui.q.q.correct),0];
 if(ui.q&&ui.q.arrows&&g.target){const t=g.target,d=Math.hypot(me.x-t.x,me.z-t.z);if(!ph||ph.x!==t.x||ph.z!==t.z){if(d<5)ph={x:t.x,z:t.z};return[t,0];}const an=ui.q.arrows[ui.q.q.correct];return[{x:t.x+Math.cos(an)*24,z:t.z+Math.sin(an)*24},1];}
 const f=g.foes.filter(f=>!f.wild).sort((p,q)=>Math.hypot(p.x-me.x,p.z-me.z)-Math.hypot(q.x-me.x,q.z-me.z))[0];
 if(g.hold>=0&&g.target){const t=gt*1.1;return[{x:g.target.x+Math.cos(t)*7,z:g.target.z+Math.sin(t)*7},1];}
 if(f&&!g.target)return[f,Math.hypot(f.x-me.x,f.z-me.z)<30?1:0];
 if(g.wanted>0&&!g.target){const n=L.nodes.filter(n=>n.d===L.districtAt(me.x,me.z).id);if(tl[0]&&Math.hypot(tl[0].x-me.x,tl[0].z-me.z)>14&&gt-tl[1]<9)return[tl[0],0];let best=n[0],s=-1;for(const q of n){if(Math.hypot(q.x-me.x,q.z-me.z)<40)continue;const d=Math.min(...g.cars.filter(c=>c.role==='guard').map(c=>Math.hypot(c.x-q.x,c.z-q.z)),200);if(d>s){s=d+Math.random()*20;best=q;}}tl=[best,gt];return[best,0];}
 return[g.target,0];};
const ctrl=()=>{gt+=1/60;if(save.mission!==cur){if(cur>=0)(R[cur]??={retry:0}).t=Math.round(gt-start);cur=save.mission;start=gt;}
 for(const k of['up','down','left','right','fire','turbo','brake'])input.release(k);const me=g.me;
 if(!g.car){let c=null,b=1e9;for(const q of g.cars){if(q.dead||q.role==='guard')continue;const d=Math.hypot(q.x-me.x,q.z-me.z);if(d<b){b=d;c=q;}}if(c&&b<4)input.press('use');else if(c){set('right',c.x>me.x+.5);set('left',c.x<me.x-.5);set('down',c.z>me.z+.5);set('up',c.z<me.z-.5);if(b>60||(jig++>1500)){jig=0;g.put({x:me.x,z:me.z});R[cur]=R[cur]||{retry:0};R[cur].put=1;}}return;}jig=0;
 const near=[...g.foes,...(g.boss&&!g.boss.shield?[g.boss]:[])].some(f=>Math.hypot(f.x-me.x,f.z-me.z)<40);if(near)input.press('fire');if(g.pulseT<=0&&(g.foes.some(f=>Math.hypot(f.x-me.x,f.z-me.z)<12)||g.cars.some(c=>c.role==='guard'&&Math.hypot(c.x-me.x,c.z-me.z)<12)))input.press('pulse');
 let [p,direct]=aim();if(!p)return;let q=p;if(!direct){const na=L.nearestNode(me),nb=L.nearestNode(p),r=na===nb?[na.id]:L.route(na.id,nb.id,e=>g.closed.has(e.id)?Infinity:e.len);const d=Math.hypot(p.x-me.x,p.z-me.z);if(r&&d>20){let i=0;while(i<r.length-1&&Math.hypot(L.nodes[r[i]].x-me.x,L.nodes[r[i]].z-me.z)<11)i++;const n=L.nodes[r[i]];const nd=Math.hypot(n.x-p.x,n.z-p.z);if(r.length>1&&i===0&&Math.hypot(L.nodes[r[1]].x-me.x,L.nodes[r[1]].z-me.z)<Math.hypot(L.nodes[r[1]].x-n.x,L.nodes[r[1]].z-n.z)-3){q=L.nodes[r[1]];}else if(i<r.length-1||(Math.hypot(n.x-me.x,n.z-me.z)>11&&d>nd+5))q=n;}}
 const c=g.car,an=Math.atan2(q.z-me.z,q.x-me.x);let da=Math.atan2(Math.sin(an-c.a),Math.cos(an-c.a));const dist=Math.hypot(q.x-me.x,q.z-me.z);
 if(c.speed<1.2)stuck+=1/60;else stuck=0;if(stuck>.7){rev=.8;stuck=0;}if(rev>0){rev-=1/60;input.press('down');set(da>0?'left':'right',1);return;}
 if(Math.abs(da)>.06)input.press(da>0?'right':'left');const vmax=direct?20:dist>40?40:dist>18?20:Math.abs(da)>.5?5:12;if(c.speed<vmax)input.press('up');else if(c.speed>vmax+4)input.press('down');if(Math.abs(da)<.1&&dist>60)input.press('turbo');if(g.timer>=0)R[cur]=Object.assign(R[cur]||{retry:0},{left:Math.round(g.timer)});};
g.view=()=>{};const T=g.tick.bind(g);g.tick=dt=>{ctrl();T(dt);};
const hub=setInterval(()=>{try{const vis=id=>!document.getElementById(id).classList.contains('hide');
 if(vis('say')){document.getElementById('say').click();return;}
 if(vis('lessonsheet')){const id=['l36','l37','l38','l39','l40'].find(l=>!(save.lessons[l]&&save.lessons[l].quiz));if(id)save.lessons[id]={quiz:true,medal:1};document.querySelector('#lessonsheet .back').click();return;}
 if(vis('screen')){const n=document.querySelector('#screen .next');if(n)n.click();return;}
 if(g.busy)return;for(let i=0;i<60&&!g.busy;i++){g.tick(1/60);if(window.__stopAt!==undefined&&save.mission>window.__stopAt)break;}}catch(e){__log.push(e.stack)}},20);}"""
with page(f'?m={a}&cheat&play&q=0{calm}') as g:
    g.evaluate(BOT); t = time.time(); m = a
    while time.time() - t < 55:
        time.sleep(0.5); m = g.evaluate('__nc.save.mission')
        if m > b: break
    rep = g.evaluate('window.__rep')
    print(f'== {a}-{b} reached {m} in {round(time.time()-t)}s real, errors {g.errors[:3]} {g.evaluate("__log.slice(0,2)")}')
    for k in sorted(rep, key=int): print('  ', k, rep[k])
    if m <= b: print('   now', g.evaluate('({x:__nc.g.me.x,z:__nc.g.me.z,act:__nc.g.active,task:document.querySelector("#task").textContent,hp:__nc.g.hp,car:!!__nc.g.car,w:__nc.g.wanted,bh:__nc.g.boss&&__nc.g.boss.hp})')); shot(g, f'drive{a}')
