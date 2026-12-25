"""Runs independent checks side by side, four browsers at most. Usage: all.py "story.py 0 13" "lessons.py 36" ..."""
import subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
sys.stdout.reconfigure(encoding='utf-8')
def one(cmd):
    t = time.time()
    try: r = subprocess.run([sys.executable, *cmd.split()], capture_output=True, text=True, encoding='utf-8', timeout=170); out = r.stdout + r.stderr[-600:]
    except subprocess.TimeoutExpired: out = 'TIMEOUT'
    return f'### {cmd} ({round(time.time() - t)}s)\n{out.strip()[-900:]}'
with ThreadPoolExecutor(4) as p:
    for r in p.map(one, sys.argv[1:]): print(r, flush=True)
