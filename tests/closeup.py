"""Close pictures of moving traffic and the crowd. closeup.py <q> [tag]"""
import sys, time
from kit import page, shot
q = sys.argv[1]; tag = sys.argv[2] if len(sys.argv) > 2 else 'k'
with page(f'?m=28&cheat&play&calm&q={q}', (1280, 720)) as g:
    g.evaluate("import('/src/world/layout.ts').then(L=>{window.L=L})"); time.sleep(.4)
    for i, (d, a, b, z) in enumerate([(3, 1, 1, .12), (5, 2, 2, .3), (1, 1, 1, 0), (4, 1, 2, .42)]):
        g.evaluate(f"(()=>{{__nc.save.opt.zoom={z};const p=L.node({d},{a},{b}),N=__nc.g;N.wanted=0;N.put({{x:p.x+9,z:p.z+8}},false);}})()"); time.sleep(1.2)
        g.evaluate("(()=>{const N=__nc.g,m=N.me;let k=0;for(const p of N.peds){if(k>8)break;p.x=m.x+3+(k%5)*2.2;p.z=m.z-1.5+Math.floor(k/5)*2.6;p.out='';p.m.visible=true;k++}['compact','bus','sport','unit','bike'].forEach((c,i)=>{const r=N.add(c,['#2f8fe0','#35b06f','#f2b632','#fff','#e8493f'][i],m.x-8+i*8,m.z-(i%2?12.5:9.8),0);r.role='traffic';r.model.beams.visible=true})})()"); time.sleep(.35); shot(g, f'{tag}{q}_{i}')
    print('closeup', q, g.errors[:3])
