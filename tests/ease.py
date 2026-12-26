"""A device that cannot keep up: the graphics must step down during play without building a shader or freezing."""
import json
from kit import page
with page('?m=28&cheat&calm', (740, 360), True) as g:
    r = g.evaluate("""async()=>{const N=__nc.g;__nc.ui.start();__nc.input.press('up');const wait=n=>new Promise(ok=>{let m=0,l=performance.now(),k=0;const f=()=>{const t=performance.now();m=Math.max(m,t-l);l=t;++k<n?requestAnimationFrame(f):ok(Math.round(m))};requestAnimationFrame(f)});
      await wait(60);const p0=N.ren.info.programs.length,out=[[N.quality,await wait(60)]];
      const fall=async()=>{const q=N.quality;for(let i=0;i<900&&N.quality===q&&q;i++)N.keepPace(1/20)};
      while(N.quality>0){const t=performance.now();await fall();const own=Math.round(performance.now()-t);out.push([N.quality,own,await wait(60)])}
      return{levels:out,programs:[p0,N.ren.info.programs.length],auto:__nc.save.opt.auto}}""")
    g.screenshot(path='../tmp/ease.png')
    ok = r['programs'][0] == r['programs'][1] and r['levels'][-1][0] == 0 and not g.errors
    print('OK' if ok else 'FAIL', json.dumps(r), g.errors[:2])
