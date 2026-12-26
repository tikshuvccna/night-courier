"""The first seconds of play: long frames, shader builds, and how evenly the car moves on screen. smooth.py [hz] [cpu slowdown] [w h]
SLOWGL=1 in the environment pretends the graphics card is weak, so loading itself steps the quality down."""
import os, sys, json
from kit import page
a = [int(x) for x in sys.argv[1:]] + [60, 4, 740, 360][len(sys.argv) - 1:]
hz, slow, W, H = a
with page('?m=28&cheat&calm', (W, H), True) as g:
    if os.environ.get('SLOWGL'):
        g.add_init_script("const R=WebGL2RenderingContext.prototype.readPixels;WebGL2RenderingContext.prototype.readPixels=function(...a){const t=performance.now();while(performance.now()-t<25);return R.apply(this,a)}"); g.reload(); g.wait_for_function('!!window.__nc', timeout=40000)
    g.context.new_cdp_session(g).send('Emulation.setCPUThrottlingRate', {'rate': slow})
    r = g.evaluate("""async hz=>{const N=__nc.g,P=N.ren.info.programs;const p0=P.length;__nc.ui.start();const c=N.cars.filter(c=>!c.dead&&!c.spec.mode).sort((a,b)=>Math.hypot(a.x-N.me.x,a.z-N.me.z)-Math.hypot(b.x-N.me.x,b.z-N.me.z))[0];if(!N.car&&c)N.enter(c);__nc.input.press('up');const F=[],Q=[];let l=performance.now(),q=N.quality;const t0=l;
      await new Promise(ok=>{const f=()=>{const t=performance.now();F.push([t-t0,t-l]);l=t;if(N.quality!==q){Q.push([Math.round(t-t0),q=N.quality])}const o=N.car?N.car.model||N.car.m:N.body;t-t0>14000?ok():requestAnimationFrame(f)};requestAnimationFrame(f)});
      const b=(a,z)=>{const s=F.filter(f=>f[0]>=a&&f[0]<z).map(f=>f[1]).sort((x,y)=>x-y);return{n:s.length,med:+s[s.length>>1].toFixed(1),p95:+s[Math.floor(s.length*.95)].toFixed(1),max:+s[s.length-1].toFixed(0),over50:s.filter(x=>x>50).length}};
      return{programs:[p0,P.length],quality:Q,q:N.quality,first3:b(0,3000),mid:b(3000,8000),late:b(8000,14000)}}""", hz)
    print(json.dumps(r), g.errors[:2])
