"""Looks at the two junction games at four sizes, with the hardest level, in the middle of the road and after a right answer. Usage: games.py"""
import sys, time
from concurrent.futures import ThreadPoolExecutor
from kit import page, shot
def one(a):
    n, w, h = a
    with page(f'?m={2 if n == 36 else 24}&cheat&play&q=0', (w, h), w < 1000) as g:
        g.evaluate("id=>{const S=__nc;S.save.mission=0;S.g.busy=true;S.save.lessons[id]={quiz:true,medal:3};S.ui.lesson(id).then(()=>S.g.busy=false)}", f'l{n}'); time.sleep(.5)
        g.evaluate("document.querySelectorAll('#lessonsheet .glevel')[2].click()"); time.sleep(3)
        shot(g, f'g{n}_{w}'); low = g.evaluate("Math.round(Math.max(...[...document.querySelectorAll('.gopt')].map(b=>b.getBoundingClientRect().bottom)))")
        g.evaluate("[...document.querySelectorAll('.gopt')].find(b=>b.dataset.t===__learn.answer).click()"); time.sleep(.42); shot(g, f'g{n}_{w}b')
        return f'game {n} {w}x{h}: last gate ends at {low} of {h}, errors {g.errors[:3]}'
jobs = [(n, *s) for n in (36, 40) for s in ((1280, 720), (740, 360), (360, 640), (320, 568))]
with ThreadPoolExecutor(4) as p:
    for r in p.map(one, jobs): print(r)
