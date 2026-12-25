/**
 * Networking questions that are answered by driving: signs at junctions, checkpoints and boss pylons.
 * Each one is generated and then solved by the same rules a router uses, so the answer is always computed, never typed in.
 */
import { pick } from '../core/util';
import { shuffle } from '../learn/kit';
export type Topic = 'lpm' | 'ad' | 'static' | 'cost' | 'dr' | 'nbr' | 'wild' | 'acl' | 'nat';
export interface RoadQ { topic: Topic; title: string; goal: string; rows: string[]; short: string[]; correct: number; why: string }
const ri = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
export const ipNum = (s: string): number => s.split('.').reduce((n, o) => n * 256 + Number(o), 0);
export const maskNum = (p: number): number => (p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0);
export const inNet = (ip: string, net: string, p: number): boolean => ((ipNum(ip) & maskNum(p)) >>> 0) === ((ipNum(net) & maskNum(p)) >>> 0);
export interface Row { code: 'C' | 'S' | 'O' | 'S*'; net: string; p: number; ad: number; metric: number }
/** Longest match first, then the lowest administrative distance, then the lowest metric. -1 = dropped. */
export function lookup(ip: string, rows: Row[]): number {
  let b = -1;
  rows.forEach((r, i) => { if (!inNet(ip, r.net, r.p)) return; const q = rows[b]; if (b < 0 || r.p > q.p || (r.p === q.p && (r.ad < q.ad || (r.ad === q.ad && r.metric < q.metric)))) b = i; });
  return b;
}
export interface Rule { ok: boolean; proto: 'ip' | 'tcp' | 'udp' | 'icmp'; src: string; sw: string; dst?: string; dw?: string; port?: number }
export interface Pkt { proto: 'tcp' | 'udp' | 'icmp'; src: string; dst: string; port?: number }
const wildHit = (ip: string, net: string, w: string): boolean => net === 'any' || ((ipNum(ip) | ipNum(w)) >>> 0) === ((ipNum(net) | ipNum(w)) >>> 0);
/** First matching line decides. -1 = the invisible deny any at the end. */
export function aclHit(p: Pkt, rules: Rule[]): number {
  return rules.findIndex((r) => (r.proto === 'ip' || r.proto === p.proto) && wildHit(p.src, r.src, r.sw) && (!r.dst || wildHit(p.dst, r.dst, r.dw ?? '0.0.0.0')) && (r.port === undefined || r.port === p.port));
}
export const aclPass = (p: Pkt, rules: Rule[]): boolean => { const i = aclHit(p, rules); return i >= 0 && rules[i].ok; };
const who = (net: string, w: string) => (net === 'any' ? 'any' : w === '0.0.0.0' ? 'host ' + net : net + ' ' + w);
export const ruleText = (r: Rule, ext = !!r.dst): string => (r.ok ? 'permit ' : 'deny ') + (ext ? r.proto + ' ' : '') + who(r.src, r.sw) + (ext ? ' ' + who(r.dst ?? 'any', r.dw ?? '0.0.0.0') : '') + (r.port !== undefined ? ' eq ' + r.port : '');

function make(topic: Topic, title: string, goal: string, opts: { row: string; short: string; ok: boolean }[], why: string): RoadQ {
  const o = shuffle(opts); return { topic, title, goal, rows: o.map((x) => x.row), short: o.map((x) => x.short), correct: o.findIndex((x) => x.ok), why };
}
const gen: Record<Topic, (hard: number, n: number) => RoadQ> = {
  lpm: (hard, n) => {
    for (;;) {
      const a = pick(['172.16', '10.' + ri(1, 9), '192.168']), c = ri(1, 60), d = ri(2, 250), ip = `${a}.${c}.${d}`, [o1] = a.split('.');
      const good: Row[] = [{ code: 'O', net: `${a}.0.0`, p: 16, ad: 110, metric: ri(2, 40) }, { code: 'O', net: `${a}.${c}.0`, p: 24, ad: 110, metric: ri(2, 40) }, { code: 'S', net: `${o1}.0.0.0`, p: 8, ad: 1, metric: 0 }];
      if (hard > 1) good.push({ code: 'S', net: `${a}.${c}.${Math.floor(d / 64) * 64}`, p: 26, ad: 1, metric: 0 });
      const near: Row[] = [{ code: 'O', net: `${a}.${c + 1}.0`, p: 24, ad: 110, metric: ri(1, 9) }, { code: 'S', net: `${a}.${c}.${d === 9 ? 8 : 9}`, p: 32, ad: 1, metric: 0 }, { code: 'S', net: `${Number(o1) + 1}.0.0.0`, p: 8, ad: 1, metric: 0 }];
      const rows = shuffle([...shuffle(good).slice(0, n > 3 ? 2 : ri(1, 2)), { code: 'S*', net: '0.0.0.0', p: 0, ad: 1, metric: 0 } as Row, ...shuffle(near)]).slice(0, n), w = lookup(ip, rows);
      if (w < 0) continue;
      const hits = rows.filter((r) => inNet(ip, r.net, r.p)).length;
      return make('lpm', 'לאן ממשיכים?', ip, rows.map((r, i) => ({ row: `${r.code} ${r.net}/${r.p} [${r.ad}/${r.metric}]`, short: `${r.net}/${r.p}`, ok: i === w })), rows[w].p === 0 ? 'אף שורה אחרת לא מתאימה, אז ברירת המחדל.' : hits > 1 ? `${hits} שורות מתאימות. הארוכה מנצחת: /${rows[w].p}.` : `רק ${rows[w].net}/${rows[w].p} מתאימה.`);
    }
  },
  ad: (_h, n) => {
    const net = `10.${ri(1, 99)}.${ri(0, 99)}.0`, m = ri(2, 30), src = shuffle([{ t: 'S', ad: 1, me: 0 }, { t: 'S', ad: 120, me: 0 }, { t: 'O', ad: 110, me: m }, { t: 'O', ad: 110, me: m + ri(5, 40) }]).slice(0, n);
    const b = src.reduce((x, y) => (y.ad < x.ad || (y.ad === x.ad && y.me < x.me) ? y : x));
    return make('ad', 'מי נכנס לטבלה?', net + '/24', src.map((s) => ({ row: `${s.t} [${s.ad}/${s.me}]`, short: `[${s.ad}/${s.me}]`, ok: s === b })), src.filter((s) => s.ad === b.ad).length > 1 ? `ה-AD שווה, אז ה-Metric הנמוך: ${b.me}.` : `אותה רשת, אז ה-AD הנמוך מנצח: ${b.ad}.`);
  },
  static: (_h, n) => {
    if (Math.random() < 0.5) {
      const ads = shuffle([1, 120, 130, 150, 200]).slice(0, n + 1).sort((a, b) => a - b), [dead, ...rest] = ads;
      return make('static', 'הקו הראשי נפל. מי מחליף?', `ראשי: AD ${dead} ✖`, rest.map((a, i) => ({ row: `ip route ... ${a}`, short: `AD ${a}`, ok: i === 0 })), `מבין הנתיבים שנשארו, AD ${rest[0]} הוא הנמוך.`);
    }
    const net = `10.${ri(1, 60)}.${ri(1, 60)}.0`, hop = `192.168.${ri(1, 9)}.2`, M = '255.255.255.0';
    const all = [{ row: `ip route ${net} ${M} ${hop}`, short: 'רשת, מסכה, הבא', ok: true }, { row: `ip route ${hop} ${M} ${net}`, short: 'הבא, מסכה, רשת', ok: false }, { row: `ip route ${net} ${hop}`, short: 'רשת, הבא', ok: false }, { row: `ip route ${net} 0.0.0.255 ${hop}`, short: 'עם Wildcard', ok: false }];
    return make('static', 'איזו פקודה נכונה?', `${net}/24 דרך ${hop}`, all.slice(0, n), 'קודם רשת היעד, אחריה המסכה, ובסוף הקפיצה הבאה.');
  },
  cost: (h, n) => {
    for (;;) {
      const paths = Array.from({ length: n }, () => Array.from({ length: ri(1, 3) + (h > 1 ? 1 : 0) }, () => pick([1, 1, 10, 10, 64]))), sum = paths.map((p) => p.reduce((a, b) => a + b, 0)), best = Math.min(...sum);
      if (sum.filter((s) => s === best).length > 1 || new Set(sum).size < n) continue;
      return make('cost', 'מה הדרך הזולה ב-OSPF?', 'Cost נמוך', paths.map((p, i) => ({ row: p.join(' + '), short: p.join('+'), ok: sum[i] === best })), `הסכום הנמוך הוא ${best}. מספר הקפיצות לא קובע.`);
    }
  },
  dr: (h, n) => {
    const ids = shuffle([1, 2, 3, 4, 5, 6]).slice(0, n), tie = Math.random() < 0.5, pr = ids.map(() => (tie ? pick([0, 1, 1]) : pick([0, 1, 10, 50, 100, 255]))); if (pr.filter(Boolean).length < 2) { pr[0] = 1; pr[1] = 1; }
    const rank = ids.map((id, i) => ({ id, p: pr[i], i })).filter((r) => r.p > 0).sort((a, b) => b.p - a.p || b.id - a.id), wantB = h > 1 && Math.random() < 0.4, w = rank[wantB ? 1 : 0];
    return make('dr', wantB ? 'מי ה-BDR?' : 'מי ה-DR?', 'בחירות חדשות', ids.map((id, i) => ({ row: `RID ${id}.${id}.${id}.${id}  Priority ${pr[i]}`, short: `${id}.${id}.${id}.${id} P${pr[i]}`, ok: i === w.i })), 'Priority גבוה מנצח. בתיקו: Router-ID גבוה. 0 לא מועמד.');
  },
  nbr: (_h, n) => {
    const bad = shuffle([{ row: 'Area 1, 10/40, RID 2.2.2.2', short: 'Area 1' }, { row: 'Area 0, 5/20, RID 2.2.2.2', short: 'Hello 5' }, { row: 'Area 0, 10/40, RID 1.1.1.1', short: 'RID 1.1.1.1' }]).slice(0, n - 1).map((x) => ({ ...x, ok: false }));
    return make('nbr', 'מי יהיה שכן של R1?', 'R1: Area 0, 10/40, RID 1.1.1.1', [{ row: 'Area 0, 10/40, RID 3.3.3.3', short: 'RID 3.3.3.3', ok: true }, ...bad], 'אותו אזור, אותם זמנים, Router-ID שונה.');
  },
  wild: (_h, n) => {
    const all: [string, string][] = shuffle([['255.255.255.0', '0.0.0.255'], ['255.255.0.0', '0.0.255.255'], ['255.255.255.192', '0.0.0.63'], ['255.255.255.240', '0.0.0.15'], ['255.0.0.0', '0.255.255.255']]);
    return make('wild', 'מה ה-Wildcard?', all[0][0], all.slice(0, n).map((x, i) => ({ row: x[1], short: x[1], ok: i === 0 })), `255.255.255.255 פחות ${all[0][0]} הוא ${all[0][1]}.`);
  },
  acl: (h, n) => {
    for (;;) {
      const c = ri(10, 40), me = `192.168.${c}.${ri(5, 200)}`, ext = h > 1, p: Pkt = { proto: 'tcp', src: me, dst: '10.30.30.30', port: pick([80, 443]) }, W = '0.0.0.255', Z = '0.0.0.0';
      const s = (ok: boolean, k: number): Rule => { const base: [string, string][] = [[me, Z], [`192.168.${c}.0`, W], [`192.168.${c + 1}.0`, W], ['any', Z]]; const r: Rule = { ok, proto: 'ip', src: base[k][0], sw: base[k][1] }; if (ext && k > 0) { r.proto = pick(['tcp', 'ip', 'tcp', 'udp'] as const); r.dst = 'any'; if (r.proto !== 'ip') r.port = pick([80, 443, 53]); } else if (ext) r.dst = 'any'; return r; };
      const lists = Array.from({ length: n }, () => { const len = ri(2, 3); return Array.from({ length: len }, (_, i) => s(Math.random() < 0.5, i === len - 1 ? pick([1, 3]) : ri(0, 2))); }), pass = lists.map((l) => aclPass(p, l));
      if (pass.filter(Boolean).length !== 1 || new Set(lists.map((l) => l.map((r) => ruleText(r)).join())).size < n) continue;
      const w = pass.indexOf(true), names = ['A', 'B', 'C', 'D'];
      const at = aclHit(p, lists[w]);
      return { topic: 'acl', title: 'איזה מחסום מתיר אתכם?', goal: ext ? `${me} · TCP ${p.port}` : me, rows: lists.map((l, i) => names[i] + '\n' + l.map((r) => ruleText(r, ext)).join('\n')), short: names.slice(0, n), correct: w, why: `במחסום ${names[w]} השורה הראשונה שמתאימה היא מספר ${at + 1}, והיא permit.` };
    }
  },
  nat: (h, n) => {
    const base = ri(100, 900) * 10 + 50000, hosts = shuffle([10, 11, 12, 20, 25, 31]).slice(0, n).map((x) => '192.168.1.' + x), pub = '212.55.48.3', k = ri(0, n - 1);
    if (h > 1 && Math.random() < 0.35) return make('nat', 'הפורט תפוס. מה הבא בתור?', `${pub}:${base} תפוס`, [base + 1, base, base - 1, 80].slice(0, n).map((x, i) => ({ row: `${pub}:${x}`, short: String(x), ok: i === 0 })), 'PAT לוקח את הפורט הפנוי הבא.');
    return make('nat', 'למי שייכת התשובה?', `אל ${pub}:${base + k}`, hosts.map((x, i) => ({ row: `${pub}:${base + i}  <  ${x}`, short: x, ok: i === k })), `בטבלה, פורט ${base + k} רשום על ${hosts[k]}.`);
  },
};
export const roadQ = (t: Topic, hard = 1, n = 3): RoadQ => gen[t](hard, n);
