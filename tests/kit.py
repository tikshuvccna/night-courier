"""Shared start-up for the browser checks: an isolated profile, the real GPU, and a list of page errors."""
import os, sys, time
from contextlib import contextmanager
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
URL = os.environ.get('GAME_URL', 'http://localhost:5218/')
@contextmanager
def page(query='', size=(1280, 720), touch=False):
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'])
        c = b.new_context(viewport={'width': size[0], 'height': size[1]}, has_touch=touch, is_mobile=touch)
        g = c.new_page(); g.errors = []
        g.on('pageerror', lambda e: g.errors.append(str(e))); g.on('console', lambda m: m.type == 'error' and g.errors.append(m.text))
        g.goto(URL + query); g.wait_for_function('!!window.__nc', timeout=30000); time.sleep(0.8)
        yield g
        b.close()
def shot(g, name): g.screenshot(path=f'../tmp/{name}.png')
