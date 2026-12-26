"""Street pictures at one quality: near on foot, driving, far. street.py <q> [tag] [w h]"""
import sys, time
from kit import page, shot
q = sys.argv[1]; tag = sys.argv[2] if len(sys.argv) > 2 else 's'; W, H = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1280, 720)
with page(f'?m=28&cheat&play&calm&q={q}', (W, H), W < 1000) as g:
    for i, (z, d, a, b, dx, dz, car) in enumerate([(0, 1, 2, 2, 9, 9, 0), (.42, 3, 1, 2, 20, 4, 1), (.1, 5, 2, 1, 6, 5, 1), (.42, 2, 1, 1, 9, 9, 0)]):
        g.evaluate(f"import('/src/world/layout.ts').then(L=>{{__nc.save.opt.zoom={z};const p=L.node({d},{a},{b}),N=__nc.g;N.wanted=0;N.put({{x:p.x+{dx},z:p.z+{dz}}},!!{car})}})"); time.sleep(4.5); shot(g, f'{tag}{q}_{i}')
    print('street', q, g.errors[:3])
