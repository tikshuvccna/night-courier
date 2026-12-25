"""Getting out of a car on a phone: real taps on the button and on the prompt. exit.py [hz]"""
import sys, time
from kit import page, shot
hz = int(sys.argv[1]) if len(sys.argv) > 1 else 60
W, H = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (740, 360)
with page('?m=28&cheat&q=0&calm&play', (W, H), True) as g:
    if hz > 60:  # a fast phone screen: more frames than game steps
        g.evaluate("""hz => { const cb=[]; let id=0; window.requestAnimationFrame=f=>{cb.push(f);return ++id}; const ch=new MessageChannel(); let last=performance.now();
          ch.port1.onmessage=()=>{const t=performance.now(); if(t-last>=1000/hz){last=t; cb.splice(0).forEach(f=>f(t));} ch.port2.postMessage(0)}; ch.port2.postMessage(0) }""", hz)
        time.sleep(.5)
    ride = "()=>{const G=window.__nc.g; if(!G.car){const c=G.cars.filter(c=>!c.dead&&c.role!='guard'&&!c.spec.mode).sort((a,b)=>Math.hypot(a.x-G.me.x,a.z-G.me.z)-Math.hypot(b.x-G.me.x,b.z-G.me.z))[0]; G.enter(c)} const c=G.car; c.vx=c.vz=0; return c.kind}"
    inside = "()=>!!window.__nc.g.car"
    def center(sel):
        b = g.locator(sel).bounding_box(); return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2
    def wait_out(s=3.5):
        t = time.time()
        while time.time() - t < s:
            if not g.evaluate(inside): return True
            time.sleep(.05)
        return False
    def trial(name, sel, v=0, n=6):
        ok = 0
        for _ in range(n):
            g.evaluate(ride); time.sleep(.35)
            if v: g.evaluate("v=>{const c=window.__nc.g.car; c.vx=Math.cos(c.a)*v; c.vz=Math.sin(c.a)*v}", v)
            if sel == '#prompt' and not g.locator(sel).is_visible(): continue
            g.touchscreen.tap(*center(sel)); ok += wait_out(); time.sleep(.2)
        print(hz, 'Hz', name, f'{ok}/{n}', flush=True)
    print('running', g.evaluate("()=>[window.__nc.g.running,window.__nc.g.busy,document.getElementById('prompt').textContent]"))
    trial('button, standing', '#pads [data-k=use]'); trial('prompt, standing', '#prompt'); trial('button, 12 m/s', '#pads [data-k=use]', 12, 4)
    g.evaluate(ride); time.sleep(.5); shot(g, f'exit_{W}'); print('errors', g.errors)
