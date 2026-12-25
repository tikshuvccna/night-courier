"""Load time, triangles and draw calls for each quality level."""
import time
from kit import page
for q in (0, 1, 2):
    t = time.time()
    with page(f'?m=14&cheat&play&q={q}') as g:
        L = time.time() - t; time.sleep(2.5); g.evaluate("__nc.g.ren.info.autoReset=false"); g.evaluate("new Promise(r=>requestAnimationFrame(()=>{__nc.g.ren.info.reset();requestAnimationFrame(()=>r())}))")
        print('q', q, 'open s', round(L, 1), 'fps', round(g.evaluate('__nc.g.fps')), 'frame', g.evaluate("JSON.stringify([__nc.g.ren.info.render.calls,__nc.g.ren.info.render.triangles])"), g.errors[:2])
