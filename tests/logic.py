"""Checks thousands of generated road questions and that every gate scene has a solution."""
from kit import page
with page() as g:
    print(g.evaluate("""async()=>{const q=await import('/src/game/roadq.ts'),G=await import('/src/learn/play/gate.ts'),C=await import('/src/learn/play/cheap.ts'),B=(await import('/src/learn/bank.ts')).BANK,L=(await import('/src/learn/content.ts')).LESSONS,S=(await import('/src/learn/sims.ts')).SIMS;const bad=[];let n=0;
    for(const t of['lpm','ad','static','cost','dr','nbr','wild','acl','nat'])for(const h of[1,2])for(const k of[2,3,4])for(let i=0;i<400;i++){n++;const r=q.roadQ(t,h,k);if(r.rows.length!==k||r.short.length!==k)bad.push(t+h+k+' count '+r.rows.length);if(r.correct<0||r.correct>=k)bad.push(t+' correct');if(new Set(r.rows).size!==k)bad.push(t+h+k+' same rows '+r.rows.join(' ; '));if(/undefined|NaN/.test(JSON.stringify(r)))bad.push(t+' undefined');
      if(t==='lpm'){const R=r.rows.map(x=>{const m=x.match(/(\\S+) ([\\d.]+)\\/(\\d+) \\[(\\d+)\\/(\\d+)/);return{code:m[1],net:m[2],p:+m[3],ad:+m[4],metric:+m[5]}});if(q.lookup(r.goal,R)!==r.correct)bad.push('lpm wrong');}}
    let sc=0;G.SCENES.forEach((l,i)=>l.forEach((s,j)=>{sc++;const z=G.solve(s);if(!z)bad.push('scene '+i+j+' unsolvable');}));
    for(let lv=0;lv<3;lv++)for(let i=0;i<300;i++)if(!(C.cheapest(C.makeGraph(lv))<Infinity))bad.push('graph');
    for(const id in B){for(const c of B[id]){if(new Set(c.options).size!==c.options.length)bad.push('dup option '+c.q);if(c.options.length<3)bad.push('few '+c.q);}if(L[id].steps.length<6)bad.push(id+' steps');for(const s of L[id].steps){if(!S[s.widget])bad.push('no picture '+s.widget);if(!s.check.options[s.check.correct])bad.push('check '+s.title);}}
    return JSON.stringify({n,sc,bad:[...new Set(bad)].slice(0,12)})}"""))
