"""What goes wrong while loading: page errors, the loading bar and a picture after a few seconds."""
import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio']); g = b.new_page(viewport={'width': 960, 'height': 540}); E = []
    g.on('pageerror', lambda e: E.append(str(e.stack)[:900])); g.on('console', lambda m: m.type in ('error', 'warning') and E.append(m.text[:1500])); t = time.time(); g.goto('http://localhost:5218/?m=28&cheat&play&calm')
    for _ in range(24):
        time.sleep(1)
        if g.evaluate('!!window.__nc') or E: break
    print(round(time.time() - t, 1), 's', g.evaluate("document.querySelector('#wait i')?.style.width"), *E[:4], sep='\n'); b.close()
