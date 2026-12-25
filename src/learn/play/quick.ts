/** Shared frame for the two junction games: a truck drives to the fork, and the player opens one gate before it arrives. */
import { sfx } from '../../core/audio';
import { save } from '../../core/save';
import { clock, el, hook, svg } from '../kit';
import { shell } from './shell';
import type { Done } from './types';
/** `hit`: text of the table row that explains the answer, lit after the choice. `last` marks the "drop it" gate, drawn with a bin. */
export interface Item { ask: string; plate: string; table?: (h: HTMLElement) => void; options: { t: string; ltr?: boolean; bin?: boolean }[]; correct: number; why: string; hit?: string }
const PAINT = ['#3f8cff', '#2fbf8f', '#ff9f3d', '#ff5f7a', '#b07bff'];
const truck = (): SVGElement => { const g = svg('g', { class: 'gtruck' }); g.append(
  svg('path', { d: 'M30 -6 L92 -26 L92 26 L30 6 Z', class: 'gbeam' }), svg('ellipse', { cx: 0, cy: 5, rx: 36, ry: 15, class: 'gshade' }),
  ...[[-20, -14], [-20, 14], [18, -14], [18, 14]].map(([x, y]) => svg('rect', { x: x - 6, y: y - 3, width: 12, height: 6, rx: 2, fill: '#0b1022' })),
  svg('rect', { x: -34, y: -14, width: 42, height: 28, rx: 4, class: 'gbox' }), svg('path', { d: 'M-34 -5 H8 M-34 5 H8 M-13 -14 V14', class: 'gbands' }),
  svg('rect', { x: 10, y: -12, width: 23, height: 24, rx: 6, class: 'gcab' }), svg('path', { d: 'M20 -9 H26 Q29 0 26 9 H20 Z', fill: '#17254f' }), svg('circle', { cx: 32, cy: -8, r: 2.6, fill: '#fff6c8' }), svg('circle', { cx: 32, cy: 8, r: 2.6, fill: '#fff6c8' }), svg('rect', { x: -36, y: -11, width: 3, height: 5, fill: '#ff5a4a' }), svg('rect', { x: -36, y: 6, width: 3, height: 5, fill: '#ff5a4a' })); return g; };
export function quick(host: HTMLElement, done: Done, goal: number, secs: number, next: (n: number) => Item, winText: string): () => void {
  const s = shell(host, done), T = secs * (save.opt.calm ? 1.5 : 1); let left = 0, lives = 3, streak = 0, lock = false, it: Item, n = 0, go = -1, ok = false, chosen = -1, wait = 0, shake = 0;
  const area = el('div', 'gdesk'), why = el('p', 'wmsg'); s.body.append(area);
  let field: HTMLElement, plate: HTMLElement, gates: HTMLElement[] = [], base: SVGPathElement, arms: SVGPathElement[] = [], car: SVGElement, key = '';
  const stat = () => s.status(`${s.score} / ${goal}`, ['♥'.repeat(lives) + '♡'.repeat(3 - lives), lives === 1], ...(streak > 1 ? ['רצף ×' + streak] : []));
  /** Roads are drawn from the real places of the gates, again whenever the sheet changes size. */
  const draw = () => {
    const F = field.getBoundingClientRect(), k = `${F.width | 0}x${F.height | 0}`; if (!F.width || k === key) return; key = k; field.querySelector('svg')?.remove();
    const S = svg('svg', { viewBox: `0 0 ${F.width} ${F.height}`, class: 'groad', 'aria-hidden': 'true' }), g0 = gates[0].getBoundingClientRect(), end = g0.left - F.left, y0 = F.height / 2 + 10, fork = Math.max(70, end * 0.56), ds = gates.map((g) => { const r = g.getBoundingClientRect(), y = r.top + r.height / 2 - F.top; return `M${fork} ${y0} C${fork + (end - fork) * 0.55} ${y0} ${fork + (end - fork) * 0.35} ${y} ${end + 8} ${y}`; }), b = `M-46 ${y0} H${fork}`;
    for (const c of ['edge', 'tar', 'dash']) for (const d of [b, ...ds]) S.append(svg('path', { d, class: 'g' + c }));
    const all = [...S.querySelectorAll<SVGPathElement>('.gdash')]; base = all[0]; arms = all.slice(1); car = truck(); car.style.setProperty('--paint', PAINT[Math.min(PAINT.length - 1, Math.floor(streak / 2))]); S.append(car); field.prepend(S); arms[chosen]?.classList.add('on');
  };
  const deal = () => {
    if (s.over) return; it = next(n++); lock = false; left = T; go = -1; chosen = -1; shake = 0; key = ''; area.textContent = ''; why.textContent = ''; const side = el('div', 'gside'); it.table?.(side); side.append(el('p', 'gtask', it.ask), why); area.classList.toggle('wide', !!it.table); area.append(side); hook().answer = it.options[it.correct].t;
    field = el('div', 'gfield'); field.dir = 'ltr'; plate = el('div', 'gpacket', it.plate); const o = el('div', 'gopts'); gates = it.options.map((x, i) => { const b = el('button', 'gopt' + (x.bin ? ' trash' : '')); b.type = 'button'; b.dataset.t = x.t; b.append(el('i', '', String(i + 1)), el('span', '', x.t)); b.dir = x.ltr ? 'ltr' : 'rtl'; b.onclick = () => answer(i); o.append(b); return b; }); field.append(plate, o); area.append(field); draw(); stat();
  };
  const answer = (i: number) => {
    if (lock || s.over) return; lock = true; ok = i === it.correct; chosen = i; go = 0; arms[i]?.classList.add('on'); gates[i]?.classList.add(ok ? 'ok' : 'bad'); gates[it.correct]?.classList.add('ok'); why.className = 'wmsg ' + (ok ? 'good' : 'bad'); why.textContent = (i < 0 ? 'המשאית הגיעה לצומת בלי הוראה. ' : '') + it.why; sfx[ok ? 'bit' : 'nope'](); if (it.hit) for (const r of area.querySelectorAll('.rrow')) r.classList.toggle('hit', !!r.textContent?.includes(it.hit));
    if (ok) { s.score++; streak++; if (streak > 2) sfx.coin(); } else { lives--; s.mistakes++; streak = 0; plate.classList.add('lost'); } stat(); wait = ok ? 0.85 : 2.6;
  };
  const place = (p: SVGPathElement, at: number) => { const L = p.getTotalLength(), a = p.getPointAtLength(Math.max(0, at * L - 2)), c = p.getPointAtLength(Math.min(L, at * L)), sh = shake > 0 ? Math.sin(shake * 60) * 4 * shake : 0; car.setAttribute('transform', `translate(${c.x} ${c.y + sh}) rotate(${Math.atan2(c.y - a.y, c.x - a.x) * 57.3})`); };
  const press = (e: KeyboardEvent) => { const k = Number(e.key) - 1; if (gates[k] && !e.repeat) answer(k); }; addEventListener('keydown', press); s.stops.push(() => removeEventListener('keydown', press));
  let here = 0;
  s.stops.push(clock((dt) => {
    if (s.over) return; draw(); if (!base || !car) return;
    if (!lock) { left -= dt; here = 0.1 + 0.86 * (1 - Math.max(0, left) / T); field.classList.toggle('late', left < T * 0.3); if (left <= 0) { answer(-1); shake = 1; } else place(base, here); return; }
    go += dt; wait -= dt; shake = Math.max(0, shake - dt * 1.5);
    if (chosen >= 0) { const f = Math.min(1, go / 0.62), e = f * f, cut = 0.35 * (1 - here); if (e < cut) place(base, here + (e / cut) * (1 - here)); else { const a = (e - cut) / (1 - cut), stop = ok ? 1 : 0.72; if (!ok && a >= stop && car.dataset.hit !== '1') { car.dataset.hit = '1'; shake = 1; } place(arms[chosen], Math.min(a, stop)); if (ok && f === 1) car.style.opacity = '0'; } } else place(base, 0.96);
    if (wait <= 0) { if (s.score >= goal) s.end(true, 'עבודה מצוינת!', winText, goal); else if (lives <= 0) s.end(false, 'העומס ניצח הפעם', 'קראו את ההסבר על כל טעות ונסו שוב.', goal); else deal(); }
  })); deal(); return () => s.stop();
}
