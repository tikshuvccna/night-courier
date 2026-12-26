"""Where the first long frames come from: times each part of the loop, and names shaders built during play."""
import sys, json
from kit import page
slow = int(sys.argv[1]) if len(sys.argv) > 1 else 1
with page('?m=28&cheat&calm', (740, 360), True) as g:
    g.context.new_cdp_session(g).send('Emulation.setCPUThrottlingRate', {'rate': slow})
    r = g.evaluate("""async()=>{const N=__nc.g,U=__nc.ui,out=[],t0=performance.now();const wrap=(o,k,n)=>{const f=o[k];o[k]=function(...a){const t=performance.now(),r=f.apply(this,a),d=performance.now()-t;if(d>9)out.push([Math.round(t-t0),n||k,Math.round(d)]);return r}};
      for(const k of ['tick','sync','paint','populate','quests','drawPath','stream','traffic','keepPace','sharp','setQuality'])wrap(N,k);wrap(N.fx,'step','fx');wrap(N.loose,'sync','loose');wrap(U,'hud');wrap(U,'over');wrap(U,'start');wrap(N.folk,'fill');wrap(N.folk,'step','folk');
      const have=new Set(N.ren.info.programs.map(p=>p.cacheKey));U.start();const c=N.cars.find(c=>!c.spec.mode);if(c)N.enter(c);__nc.input.press('up');await new Promise(r=>setTimeout(r,9000));
      return{out:out.slice(0,30),fresh:N.ren.info.programs.filter(p=>!have.has(p.cacheKey)).map(p=>p.name+' '+p.cacheKey.slice(0,60)+' .. '+p.cacheKey.slice(-160))}}""")
    for x in r['out']: print(x)
    print(*r['fresh'], sep='\n')
