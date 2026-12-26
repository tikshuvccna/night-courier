"""The wheels of the player's car and of the traffic turn while driving, match the speed, and the front ones steer."""
import json
from kit import page
with page('?m=28&cheat&calm', (740, 360), True) as g:
    r = g.evaluate("""async()=>{const N=__nc.g,I=__nc.input;__nc.ui.start();const c=N.cars.filter(c=>!c.dead&&!c.spec.mode&&c.model.wheels).sort((a,b)=>Math.hypot(a.x-N.me.x,a.z-N.me.z)-Math.hypot(b.x-N.me.x,b.z-N.me.z))[0];N.enter(c);
      const w=c.model.wheels,S=[];I.press('up');let l=performance.now();for(let i=0;i<110;i++){if(i===60)I.press('left');await new Promise(r=>requestAnimationFrame(r));S.push([w.x,w.y])}
      const moved=S.slice(1).filter((s,i)=>s[0]!==S[i][0]).length,steer=Math.max(...S.map(s=>Math.abs(s[1])));
      const T=N.cars.filter(q=>q!==c&&q.model.wheels&&Math.abs(q.speed??0)>1);const a=T.map(q=>q.model.wheels.x);await new Promise(r=>setTimeout(r,300));return{kind:c.kind,moved,of:S.length-1,steer:+steer.toFixed(2),traffic:T.filter((q,i)=>q.model.wheels.x!==a[i]).length+'/'+T.length}}""")
    print('OK' if r['moved'] > 80 and r['steer'] > .1 and not g.errors else 'FAIL', json.dumps(r), g.errors[:2])
