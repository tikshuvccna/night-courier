/** Lesson 40. The exchange desk: read the live NAT table and act on every packet. */
import { el, pick, shuffle } from '../kit';
import { quick, type Item } from './quick';
import type { MiniGame } from './types';
export const desk: MiniGame = (lv, host, done) => {
  const PUB = '212.55.48.3'; let rows: { ip: string; p: number; fix?: boolean }[] = []; const fresh = () => { const hosts = shuffle([10, 11, 12, 14, 20, 25]).slice(0, 3 + (lv > 1 ? 1 : 0)), b = 51000 + Math.floor(Math.random() * 50) * 10; rows = hosts.map((h, i) => ({ ip: '192.168.1.' + h, p: b + i })); if (lv === 2) rows.push({ ip: '192.168.1.50', p: 80, fix: true }); };
  return quick(host, done, [8, 10, 12][lv], [16, 14, 11][lv], (n): Item => {
    if (n % 3 === 0) fresh(); const kind = lv > 0 && n % 3 === 1 ? 'out' : lv === 2 && n % 4 === 2 ? 'in' : n % 5 === 4 ? 'lost' : 'back';
    const table = (h: HTMLElement) => { const t = el('div', 'rtable'); t.dir = 'ltr'; t.append(el('div', 'rrow head', 'Inside global           Inside local')); for (const r of rows) t.append(el('div', 'rrow', `${PUB}:${r.p}`.padEnd(24) + `${r.ip}:${r.fix ? 80 : 51000}${r.fix ? '  static' : ''}`)); h.append(t); }, live = rows.filter((r) => !r.fix), hostsOpt = [...rows.map((r) => ({ t: r.ip, ltr: true })), { t: 'זריקה: אין שורה', bin: true }];
    if (kind === 'out') { const base = live[0].p, free = base + live.length, o = shuffle([free, base, base + 1, 80]); return { table, ask: 'מחשב חדש יוצא. הפורט שביקש תפוס. איזה פורט הוא מקבל?', plate: `192.168.1.99:${base}`, options: o.map((x) => ({ t: String(x), ltr: true })), correct: o.indexOf(free), why: `${base} עד ${free - 1} תפוסים. הפנוי הבא הוא ${free}.` }; }
    if (kind === 'in') return { table, ask: 'פנייה חדשה מבחוץ. לאן?', plate: `${PUB}:80`, options: hostsOpt, correct: rows.findIndex((r) => r.fix), hit: 'static', why: 'Port Forwarding: השורה הקבועה של פורט 80.' };
    if (kind === 'lost') { const p = pick([22, 40000, 3389]); return { table, ask: 'חבילה מבחוץ. לאן?', plate: `${PUB}:${p}`, options: hostsOpt, correct: rows.length, why: `אין שורה לפורט ${p}, אז היא נזרקת.` }; }
    const r = pick(live); return { table, ask: 'תשובה חזרה מהאינטרנט. של מי היא?', plate: `${PUB}:${r.p}`, options: hostsOpt, correct: rows.indexOf(r), hit: `:${r.p}`, why: `פורט ${r.p} רשום על ${r.ip}.` };
  }, 'הטבלה מסודרת, וכל תשובה חזרה הביתה.');
};
