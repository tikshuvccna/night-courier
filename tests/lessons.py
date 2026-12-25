"""One lesson through its real screens: every step and picture, a failed quiz, a passed quiz, a lost game and three won levels. Usage: lessons.py <36..40> [w h]"""
import sys, time
from kit import page, shot
n = int(sys.argv[1]); size = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (1280, 720); touch = size[0] < 1000; tag = f'{size[0]}_' if touch else ''
START = {36: 2, 37: 8, 38: 13, 39: 19, 40: 24}[n]
OVER = """()=>{const o=[];const B=document.querySelector('.sheet');if(B&&B.scrollWidth>B.clientWidth+2)o.push('sheet scrolls sideways '+B.scrollWidth+'>'+B.clientWidth);
for(const e of document.querySelectorAll('.sheet button,.sheet p,.sheet h3,.sheet .rtable,.sheet .cterm,.sheet svg')){const r=e.getBoundingClientRect();if(r.width&&(r.left<-1||r.right>innerWidth+1))o.push(e.className+' off '+Math.round(r.left)+'..'+Math.round(r.right));if(!e.classList.contains('gopt')&&e.scrollWidth>e.clientWidth+3&&getComputedStyle(e).overflowX==='visible'&&e.tagName!=='svg')o.push('clip '+e.className+' '+e.textContent.slice(0,40));}return [...new Set(o)].slice(0,6);}"""
def click(g, sel): g.evaluate("s=>document.querySelector('#lessonsheet '+s).click()", sel)
def right(g): g.evaluate("()=>{const a=__learn.answer;[...document.querySelectorAll('#lessonsheet .opts .opt')].find(b=>b.textContent===a).click()}")
def wrong(g): g.evaluate("()=>{const a=__learn.answer;[...document.querySelectorAll('#lessonsheet .opts .opt')].find(b=>b.textContent!==a).click()}")
def note(g, where):
    o = g.evaluate(OVER)
    if o: print('  layout', where, o)
PLAY = {
 'quick': "()=>{const a=__learn.answer;const b=[...document.querySelectorAll('#lessonsheet .gopt')];if(b.some(x=>x.classList.contains('ok')))return;b.find(x=>x.dataset.t===a)?.click()}",
 'roads': "()=>{document.querySelectorAll('#lessonsheet .seg [data-ok]').forEach(b=>{if(!b.classList.contains('on'))b.click()});const g=[...document.querySelectorAll('#lessonsheet .slot.big')].find(b=>!b.disabled&&b.textContent.includes('סללו'));g?.click()}",
 'cheap': "()=>{const {g,path}=__learn.game;if(path.length>1&&path[path.length-1]===6)return;const best=(at,seen)=>{if(at===6)return[0,[6]];let b=[1e9,null];for(const l of g.links){if(l.dead||l.bad)continue;const o=l.a===at?l.b:l.b===at?l.a:-1;if(o<0||seen.includes(o))continue;const r=best(o,[...seen,o]);if(r[0]+l.c<b[0])b=[r[0]+l.c,[at,...r[1]]];}return b;};const p=best(0,[0])[1];for(const n of p.slice(1)){const e=document.querySelector('#lessonsheet [data-n=\"'+n+'\"]');e?.dispatchEvent(new MouseEvent('click',{bubbles:true}));}}",
 'gate': "()=>{const G=__learn.game;if(G.list.length)return;for(const t of G.sol){[...document.querySelectorAll('#lessonsheet .card')].find(b=>b.textContent.replace(/[\\u2066\\u2069]/g,'')===t)?.click()}[...document.querySelectorAll('#lessonsheet .slot.big')].find(b=>b.textContent.includes('פתחו'))?.click()}"}
LOSE = {
 'quick': "()=>{const a=__learn.answer;const b=[...document.querySelectorAll('#lessonsheet .gopt')];if(b.some(x=>x.classList.contains('ok')))return;b.find(x=>x.dataset.t!==a)?.click()}",
 'roads': "()=>{document.querySelectorAll('#lessonsheet .seg').forEach(s=>{const b=[...s.querySelectorAll('.segb')].find(x=>!x.dataset.ok);b&&!s.querySelector('.on')&&b.click()});[...document.querySelectorAll('#lessonsheet .slot.big')].find(b=>!b.disabled&&b.textContent.includes('סללו'))?.click()}",
 'cheap': "()=>0", 'gate': "()=>{const G=__learn.game;if(!G.list.length)[...document.querySelectorAll('#lessonsheet .card')].find(b=>b.textContent.replace(/[\\u2066\\u2069]/g,'')!==G.sol[0])?.click();[...document.querySelectorAll('#lessonsheet .slot.big')].find(b=>b.textContent.includes('פתחו'))?.click()}"}
kind = {36: 'quick', 37: 'roads', 38: 'cheap', 39: 'gate', 40: 'quick'}[n]
def play(g, code, until, lim=22):
    t = time.time()
    while time.time() - t < lim:
        if g.evaluate("s=>!!document.querySelector('#lessonsheet '+s)", until): return True
        g.evaluate(code); time.sleep(0.12)
    return False
with page(f'?m={START}&cheat&play&q=0', size, touch) as g:
    g.evaluate("id=>{(window.__learn??={}).speed=5;const S=__nc;S.save.mission=0;S.g.busy=true;S.ui.lesson(id).then(()=>S.g.busy=false)}", f'l{n}'); time.sleep(0.4)
    steps = 0
    while g.evaluate("!!document.querySelector('.progress')"):
        steps += 1; shot(g, f'l{n}_{tag}{steps}'); note(g, f'step {steps}')
        # press everything inside the picture, twice
        for r in range(2):
            c = g.evaluate("()=>document.querySelectorAll('#lessonsheet .widget button,#lessonsheet .widget .can').length")
            for i in range(min(c, 14)): g.evaluate("i=>{const b=document.querySelectorAll('#lessonsheet .widget button,#lessonsheet .widget .can')[i];b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}))}", i); time.sleep(0.03)
        time.sleep(0.25); note(g, f'step {steps} used'); shot(g, f'l{n}_{tag}{steps}b')
        wrong(g); right(g); click(g, '.next'); time.sleep(0.1)
        if steps > 9: break
    def quiz(good):
        k = 0
        while g.evaluate("!!document.querySelector('#lessonsheet .opts')"):
            (right if good else wrong)(g)
            if k == 0 and good: shot(g, f'l{n}_{tag}quiz'); note(g, 'quiz')
            click(g, '.next'); k += 1; time.sleep(0.04)
        return k
    a = quiz(False); failed = g.evaluate("document.querySelector('#lessonsheet .stitle').textContent"); click(g, '.next'); time.sleep(0.1); b = quiz(True); ok = g.evaluate("document.querySelector('#lessonsheet .stitle').textContent"); click(g, '.next'); time.sleep(0.1); shot(g, f'l{n}_{tag}levels'); note(g, 'levels')
    res = []
    if kind == 'cheap': g.evaluate("__learn.speed=40")
    g.evaluate("document.querySelectorAll('#lessonsheet .glevel')[0].click()"); lost = play(g, LOSE[kind], '.again'); g.evaluate("__learn.speed=5"); click(g, '.again' if lost else '.back')
    for lv in range(3):
        if lv: g.evaluate("i=>document.querySelectorAll('#lessonsheet .glevel')[i].click()", lv)
        time.sleep(0.25); shot(g, f'l{n}_{tag}game{lv}'); note(g, f'game {lv}'); w = play(g, PLAY[kind], '.won'); res.append(w)
        if not w: shot(g, f'l{n}_{tag}fail{lv}'); break
        click(g, '.won'); time.sleep(0.15)
    if all(res): click(g, '.leave'); time.sleep(0.3)
    print(f'lesson {n} {size}', 'steps', steps, '| quiz', a, failed, '|', b, ok, '| lost', lost, '| won', res, '| save', g.evaluate("id=>JSON.stringify(__nc.save.lessons[id])+__nc.save.coins", f'l{n}'), '| closed', g.evaluate("document.getElementById('lessonsheet').classList.contains('hide')&&!__nc.g.busy"), '| errors', g.errors[:4])
