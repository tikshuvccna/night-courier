/** Lesson 37. Road builders: write the missing route on a map, then watch the convoy try it. */
import { sfx } from '../../core/audio';
import { button, el, hook, Net, pick, shuffle } from '../kit';
import { shell } from './shell';
import type { MiniGame } from './types';
interface Task { text: string; at: string; net: string; mask: string; hop: string; ad?: string; path: string[]; opts: { net: string[]; mask: string[]; hop: string[]; ad?: string[] }; cut?: boolean }
const NODE = { a: ['LAN A', '192.168.1.0'], b: ['LAN B', '10.20.0.0'], c: ['LAN C', '172.16.7.0'] };
const M16 = '255.255.0.0', M24 = '255.255.255.0', M0 = '0.0.0.0', M32 = '255.255.255.255';
const tasks = (lv: number): Task[] => {
  const nets = ['192.168.1.0', '10.20.0.0', '172.16.7.0', '0.0.0.0'], hops = ['10.0.12.1', '10.0.12.2', '10.0.13.3', '203.0.113.1'], masks = [M24, M16, M0, M32], o = { net: nets, mask: masks, hop: hops };
  const fwd: Task[] = [{ text: 'R1 צריך להגיע ל-LAN B', at: 'R1', net: '10.20.0.0', mask: M16, hop: '10.0.12.2', path: ['a', 'r1', 'r2', 'b'], opts: o }, { text: 'R1 צריך להגיע ל-LAN C', at: 'R1', net: '172.16.7.0', mask: M24, hop: '10.0.13.3', path: ['a', 'r1', 'r3', 'c'], opts: o }], back: Task = { text: 'הבקשה הגיעה, אבל התשובה לא. R2 צריך לחזור ל-LAN A', at: 'R2', net: '192.168.1.0', mask: M24, hop: '10.0.12.1', path: ['b', 'r2', 'r1', 'a'], opts: o }, def: Task = { text: 'כל מה שאין לו שורה ב-R1 יוצא לספק', at: 'R1', net: '0.0.0.0', mask: M0, hop: '203.0.113.1', path: ['a', 'r1', 'isp'], opts: o }, host: Task = { text: 'רק השרת 10.20.0.9 יעבור דרך R3', at: 'R1', net: '10.20.0.9', mask: M32, hop: '10.0.13.3', path: ['a', 'r1', 'r3'], opts: { ...o, net: ['10.20.0.9', '10.20.0.0', '192.168.1.0', '0.0.0.0'] } };
  const fl = (): Task => ({ text: 'OSPF כבר מגיע ל-LAN B דרך R2. הוסיפו גיבוי דרך R3, שיחכה בצד', at: 'R1', net: '10.20.0.0', mask: M16, hop: '10.0.13.3', ad: '120', path: ['a', 'r1', 'r3', 'r2', 'b'], opts: { ...o, ad: shuffle(['120', '110', '1', pick(['90', '5'])]) }, cut: true });
  return lv === 0 ? [...shuffle(fwd), pick([def, back])] : lv === 1 ? shuffle([pick(fwd), back, def, host]) : [pick(fwd), def, host, back, fl()];
};
export const roads: MiniGame = (lv, host, done) => {
  const s = shell(host, done), T = tasks(lv); let i = 0, lives = 3, busy = false;
  const show = () => {
    if (s.over) return; const t = T[i]; s.body.textContent = ''; s.status(`דרך ${i + 1} / ${T.length}`, ['♥'.repeat(lives) + '♡'.repeat(3 - lives), lives === 1]); s.body.append(el('p', 'gtask', t.text)); const n = new Net(s.body, 560, 240, 'מפת הנתבים');
    n.node('a', 50, 110, '🏘', NODE.a[0], '192.168.1.0/24').node('r1', 190, 110, '🔀', 'R1').node('r2', 350, 50, '🔀', 'R2', '10.0.12.2').node('r3', 350, 180, '🔀', 'R3', '10.0.13.3').node('b', 500, 50, '🏢', NODE.b[0], '10.20.0.0/16').node('c', 500, 175, '🏫', NODE.c[0], '172.16.7.0/24').node('isp', 190, 28, '🌐', 'ספק 203.0.113.1').link('a', 'r1').link('r1', 'r2').link('r1', 'r3').link('r2', 'b').link('r3', 'c').link('r1', 'isp').link('r3', 'r2', 'weak'); n.mark(t.at.toLowerCase(), 'live');
    const v: Record<string, string> = {}, line = el('div', 'cterm'); line.dir = 'ltr'; const keys = ['net', 'mask', 'hop', ...(t.ad ? ['ad'] : [])], names: Record<string, string> = { net: 'לאן', mask: 'מסכה', hop: 'דרך', ad: 'AD' }, draw = () => { line.textContent = `${t.at}(config)# ip route ${keys.map((k) => v[k] ?? '____').join(' ')}`; go.disabled = keys.some((k) => !v[k]); }, why = el('p', 'wmsg'), go = button('slot big', 'סללו ושלחו שיירה', async () => {
      if (busy) return; busy = true; const bad = keys.find((k) => v[k] !== t[k as 'net']); if (!bad) { if (t.cut) { n.links.r1r2.classList.add('dead'); n.mark('r2', 'live'); why.textContent = 'הקו הראשי נחתך. הגיבוי נכנס!'; } sfx.bit(); await n.fly(t.path, '🚚', '#ffd23d', 0.32 / (hook().speed ?? 1)); if (s.over) return; s.score++; sfx.card(); i++; busy = false; if (i >= T.length) s.end(true, 'כל הדרכים סלולות!', 'השיירות מגיעות לכל מקום, ובחזרה.', T.length); else show(); return; }
      s.mistakes++; lives--; sfx.nope(); await n.fly([t.path[0], t.path[1]], '🚧', '#ff8a7a', 0.32); if (s.over) return; busy = false; if (lives <= 0) { s.end(false, 'השיירה נתקעה', 'קודם לאן, אחר כך המסכה, ובסוף השכן שדרכו עוברים.', T.length); return; } s.status(`דרך ${i + 1} / ${T.length}`, ['♥'.repeat(lives) + '♡'.repeat(3 - lives), lives === 1]); why.className = 'wmsg bad'; why.textContent = { net: 'זו לא רשת היעד. מי צריך לקבל את החבילה?', mask: 'המסכה לא מתאימה לרשת הזו.', hop: `הקפיצה הבאה היא הנתב השכן של ${t.at} בדרך ליעד.`, ad: 'גיבוי ל-OSPF צריך AD גבוה מ-110.' }[bad]!; });
    for (const k of keys) { const r = el('div', 'seg'); r.append(el('span', 'seglabel', names[k])); for (const o of t.opts[k as 'net']) { const b = button('segb', o, () => { v[k] = o; r.querySelectorAll('.on').forEach((x) => x.classList.remove('on')); b.classList.add('on'); sfx.click(); draw(); }); b.dir = 'ltr'; if (o === t[k as 'net']) b.dataset.ok = '1'; r.append(b); } s.body.append(r); }
    s.body.append(line, go, why); draw();
  };
  show(); return () => s.stop();
};
