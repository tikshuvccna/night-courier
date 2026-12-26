/**
 * The city as data: tiles, junctions, roads and named places. No drawing here.
 * One tile is 6 metres. x grows to the east, z grows to the south.
 */
import { rng, type V2 } from '../core/util';
export const T = 6, DS = 46, PITCH = 62, W = 234, H = 172, M = 1;
export const LINES = [2, 12, 22, 32, 42];
export const enum K { WATER, ROAD, WALK, LOT, GRASS, PLAZA, BRIDGE, SAND }
export interface District { id: number; name: string; prefix: string; gx: number; gz: number; tint: string; neon: string[]; lesson: string; low: number; high: number }
export const DISTRICTS: District[] = [
  { id: 1, name: 'הרובע הישן', prefix: '172.16.0.0/16', gx: 1, gz: 0, tint: '#ffb066', neon: ['#ffb347', '#ff7a59', '#ffe08a'], lesson: 'l36', low: 6, high: 11 },
  { id: 2, name: 'הנמל', prefix: '10.0.0.0/8', gx: 2, gz: 0, tint: '#4fd6c8', neon: ['#3ff0d0', '#ffd23d', '#ff6b4a'], lesson: 'l37', low: 7, high: 13 },
  { id: 3, name: 'המרכז', prefix: 'Area 0', gx: 3, gz: 0, tint: '#ff5fc4', neon: ['#ff4fd8', '#5fd4ff', '#a78bff'], lesson: 'l38', low: 14, high: 30 },
  { id: 4, name: 'רובע השומרים', prefix: '192.168.0.0/16', gx: 3, gz: 1, tint: '#ff6058', neon: ['#ff4545', '#ffb020', '#ffffff'], lesson: 'l39', low: 8, high: 16 },
  { id: 5, name: 'נמל התעופה', prefix: 'האינטרנט', gx: 2, gz: 1, tint: '#7aa2ff', neon: ['#7ab8ff', '#c8f4ff', '#8dffb8'], lesson: 'l40', low: 9, high: 20 },
  // the west coast: three islands that are open from the first minute. No story there, only free play; their centres repeat a lesson
  { id: 6, name: 'גבעות IPv6', prefix: '2001:db8::/32', gx: 0, gz: 0, tint: '#7dff9a', neon: ['#7dff9a', '#ffe08a', '#8dffea'], lesson: 'l36', low: 5, high: 10 },
  { id: 7, name: 'קריית הענן', prefix: '203.0.113.0/24', gx: 0, gz: 1, tint: '#b98bff', neon: ['#b98bff', '#5fd4ff', '#ff7ad9'], lesson: 'l38', low: 12, high: 26 },
  { id: 8, name: 'חוף הדגים', prefix: '198.51.100.0/24', gx: 0, gz: 2, tint: '#ffd23d', neon: ['#ffd23d', '#ff7a59', '#4fd6c8'], lesson: 'l37', low: 5, high: 9 },
];
export interface Node { id: number; d: number; i: number; j: number; x: number; z: number; out: number[] }
export interface Edge { id: number; a: number; b: number; len: number; cost: number; bridge: number; name: string }
export interface Building { x: number; z: number; w: number; d: number; h: number; style: number; roof: number; dist: number; seed: number }
export const tiles = new Uint8Array(W * H), solid = new Uint8Array(W * H);
export const nodes: Node[] = [], edges: Edge[] = [], buildings: Building[] = [];
export const parks: { x: number; z: number; d: number }[] = [], spots: { x: number; z: number; a: number }[] = [];
const at = (x: number, z: number) => z * W + x;
export const tileAt = (x: number, z: number): K => { const tx = Math.floor(x / T), tz = Math.floor(z / T); return tx < 0 || tz < 0 || tx >= W || tz >= H ? K.WATER : tiles[at(tx, tz)]; };
export const isSolid = (tx: number, tz: number): boolean => tx < 0 || tz < 0 || tx >= W || tz >= H || solid[at(tx, tz)] === 1;
export const origin = (d: District): [number, number] => [d.gx * PITCH + M, d.gz * PITCH + M];
export const districtAt = (x: number, z: number): District => {
  let best = DISTRICTS[0], bd = 1e9;
  for (const d of DISTRICTS) { const [ox, oz] = origin(d), v = Math.hypot(x / T - ox - DS / 2, z / T - oz - DS / 2); if (v < bd) { bd = v; best = d; } }
  return best;
};
export const node = (d: number, i: number, j: number): Node => nodes[(d - 1) * 25 + j * 5 + i];
export const other = (e: Edge, n: number): number => (e.a === n ? e.b : e.a);
/** The kind of every block (row by row). L lesson plaza, G garage plaza, A arena, P park, S special, B buildings, X buildings around a hidden yard. */
const PLAN: Record<number, string> = { 1: 'BBPB LBBG BBAA BPBX', 2: 'BSBB LSBG BSAA SBBX', 3: 'XBBP LBBG BPAA BBBB', 4: 'BPBB LBBG BBAA XBBP', 5: 'XBSB LSBG SBAA BBSP', 6: 'BPBP LBPG PBAA XBPB', 7: 'BBBX LBSG BBAA PBBS', 8: 'PBSB LPBG BBAA BPXB' };
export const place: Record<string, V2> = {};
const yards: Record<number, V2> = {};
/** Inside one of the hidden yards. */
export const yardsAt = (p: V2): boolean => Object.values(yards).some((y) => Math.abs(p.x - y.x) < 6.5 && Math.abs(p.z - y.z) < 7);
/** Two islands that no road reaches. In tiles: x, z, width, depth. */
export const ISLES = { loop: [76, 77, 18, 14], rig: [114, 37, 6, 6] } as const;

/** The number of a bridge that is never closed. */
const FREE_BRIDGE = 9;
function build(): void {
  for (const d of DISTRICTS) {
    const [ox, oz] = origin(d), R = rng(d.id * 977 + 5);
    for (let z = 0; z < DS; z++) for (let x = 0; x < DS; x++) tiles[at(ox + x, oz + z)] = K.WALK;
    for (const l of LINES) for (let k = 2; k < 44; k++) for (const s of [0, 1]) { tiles[at(ox + l + s, oz + k)] = K.ROAD; tiles[at(ox + k, oz + l + s)] = K.ROAD; }
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) nodes.push({ id: nodes.length, d: d.id, i, j, x: (ox + LINES[i] + 1) * T, z: (oz + LINES[j] + 1) * T, out: [] });
    const plan = PLAN[d.id].replace(/ /g, '');
    for (let bz = 0; bz < 4; bz++) for (let bx = 0; bx < 4; bx++) {
      const kind = plan[bz * 4 + bx], lx = ox + LINES[bx] + 3, lz = oz + LINES[bz] + 3, cx = (lx + 3) * T, cz = (lz + 3) * T;
      const paint = (k: K) => { for (let z = 0; z < 6; z++) for (let x = 0; x < 6; x++) tiles[at(lx + x, lz + z)] = k; };
      const put = (x: number, z: number, w: number, dd: number, h: number, style = Math.floor(R() * 3), roof = Math.floor(R() * 4)) => {
        for (let b = 0; b < dd; b++) for (let a = 0; a < w; a++) { solid[at(lx + x + a, lz + z + b)] = 1; tiles[at(lx + x + a, lz + z + b)] = K.LOT; }
        buildings.push({ x: (lx + x) * T, z: (lz + z) * T, w: w * T, d: dd * T, h, style, roof, dist: d.id, seed: Math.floor(R() * 1e6) });
      };
      const h = () => d.low + R() * (d.high - d.low);
      if (kind === 'B') {
        const v = R();
        if (v < 0.2) put(0, 0, 6, 6, h());
        else if (v < 0.45) { put(0, 0, 3, 6, h()); put(3, 0, 3, 6, h()); }
        else if (v < 0.7) { put(0, 0, 6, 3, h()); put(0, 3, 3, 3, h()); put(3, 3, 3, 3, h()); }
        else if (v < 0.85) { paint(K.PLAZA); put(0, 0, 6, 2, h()); put(0, 2, 2, 4, h()); spots.push({ x: cx + 9, z: cz + 9, a: 0 }); }
        else for (const [a, b] of [[0, 0], [3, 0], [0, 3], [3, 3]]) put(a, b, 3, 3, h());
      } else if (kind === 'X') { // a ring of houses with one narrow gap on the south side
        paint(K.PLAZA); const low = () => 5 + R() * 3; put(0, 0, 6, 2, low()); put(0, 2, 2, 4, low()); put(4, 2, 2, 4, low()); put(3, 4, 1, 2, low()); yards[d.id] = { x: (lx + 3) * T, z: (lz + 3) * T };
      } else if (kind === 'S') {
        paint(K.PLAZA);
        if (d.id === 2) { put(0, 0, 6, 2, 5.4, 8); put(0, 4, 4, 2, 5.4, 8); spots.push({ x: cx + 12, z: cz + 13, a: Math.PI }); }
        else { put(0, 0, 6, 3, 10, 9); spots.push({ x: cx - 8, z: cz + 12, a: 0 }); spots.push({ x: cx + 8, z: cz + 12, a: 0 }); }
      } else if (kind === 'P') { paint(K.GRASS); parks.push({ x: cx, z: cz, d: d.id }); }
      else {
        paint(K.PLAZA);
        if (kind === 'L') { put(2, 0, 2, 2, 24, 7); place['hub' + d.id] = { x: cx, z: cz + 6 }; }
        if (kind === 'G') { put(0, 0, 6, 2, 6, 6); place['garage' + d.id] = { x: cx, z: cz + 5 }; }
        if (kind === 'A') place['arena' + d.id] ??= { x: cx + 5 * T, z: cz };
      }
    }
    const [n1, n2, n3] = [node(d.id, 1, 0), node(d.id, 3, 4), node(d.id, 0, 3)];
    place['phone' + d.id + 'a'] = { x: n1.x + 9, z: n1.z + 9 }; place['phone' + d.id + 'b'] = { x: n2.x - 9, z: n2.z - 9 }; place['phone' + d.id + 'c'] = { x: n3.x + 9, z: n3.z + 9 };
  }
  const link = (a: Node, b: Node, bridge = 0) => {
    const len = Math.hypot(a.x - b.x, a.z - b.z), r = rng(a.id * 131 + b.id * 17)();
    const ring = !bridge && ((a.i === b.i && (a.i === 0 || a.i === 4)) || (a.j === b.j && (a.j === 0 || a.j === 4)));
    const e: Edge = { id: edges.length, a: a.id, b: b.id, len, cost: bridge ? 5 : ring ? 1 : r < 0.3 ? 64 : 10, bridge, name: '' };
    edges.push(e); a.out.push(e.id); b.out.push(e.id);
  };
  for (const d of DISTRICTS) for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { if (i < 4) link(node(d.id, i, j), node(d.id, i + 1, j)); if (j < 4) link(node(d.id, i, j), node(d.id, i, j + 1)); }
  const pave = (x: number, z: number) => { tiles[at(x, z)] = K.BRIDGE; };
  /** Bridges are numbered by the district they open. */
  const bridge = (a: number, b: number, opens: number) => {
    const A = DISTRICTS[a - 1], B = DISTRICTS[b - 1], [ax, az] = origin(A), [bx, bz] = origin(B);
    if (A.gz === B.gz) for (let x = ax + 44; x < bx + 2; x++) for (const s of [0, 1]) pave(x, az + 22 + s);
    else for (let z = az + 44; z < bz + 2; z++) for (const s of [0, 1]) pave(ax + 22 + s, z);
    link(A.gz === B.gz ? node(a, 4, 2) : node(a, 2, 4), A.gz === B.gz ? node(b, 0, 2) : node(b, 2, 0), opens);
  };
  bridge(1, 2, 2); bridge(2, 3, 3); bridge(3, 4, 4); bridge(5, 4, 5); bridge(2, 5, 6); bridge(6, 1, FREE_BRIDGE); bridge(6, 7, FREE_BRIDGE); bridge(7, 8, FREE_BRIDGE);
  { const [x0, z0, w, h] = ISLES.loop; for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const e = Math.min(x, z, w - 1 - x, h - 1 - z), corner = Math.min(x, w - 1 - x) + Math.min(z, h - 1 - z); if (corner < 2) continue; tiles[at(x0 + x, z0 + z)] = e < 1 || corner < 4 ? K.SAND : x > 5 && x < 13 && z > 3 && z < 11 ? K.PLAZA : K.GRASS; }
    for (let z = 0; z < 2; z++) for (let x = 0; x < 6; x++) { solid[at(x0 + 6 + x, z0 + 2 + z)] = 1; tiles[at(x0 + 6 + x, z0 + 2 + z)] = K.LOT; } buildings.push({ x: (x0 + 6) * T, z: (z0 + 2) * T, w: 6 * T, d: 2 * T, h: 6, style: 8, roof: 0, dist: 2, seed: 5151 }); place.loop = { x: (x0 + 9) * T, z: (z0 + 8) * T }; }
  { const [x0, z0, w, h] = ISLES.rig; for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) tiles[at(x0 + x, z0 + z)] = K.PLAZA; place.rig = { x: (x0 + 3) * T, z: (z0 + 3) * T }; }
  for (let i = 0; i < tiles.length; i++) if (tiles[i] === K.WATER) solid[i] = 1;
}
build();
export const bridgeOf = (opens: number): Edge => edges.find((e) => e.bridge === opens)!;
/** Hidden data crystals: eight in every district, behind buildings, in parks and on the quay. */
export const crystals: { id: string; d: number; x: number; z: number }[] = [];
for (const d of DISTRICTS) {
  const [ox, oz] = origin(d), R = rng(d.id * 31 + 9);
  const free: V2[] = [];
  for (let z = 0; z < DS; z++) for (let x = 0; x < DS; x++) {
    const k = tiles[at(ox + x, oz + z)], edge = x === 0 || z === 0 || x === DS - 1 || z === DS - 1;
    if (k === K.GRASS || (edge && k === K.WALK) || (k === K.PLAZA && R() < 0.5)) free.push({ x: (ox + x + 0.5) * T, z: (oz + z + 0.5) * T });
  }
  for (let n = 0; n < 8; n++) { const p = free.splice(Math.floor(R() * free.length), 1)[0]; for (let q = free.length - 1; q >= 0; q--) if (Math.hypot(free[q].x - p.x, free[q].z - p.z) < 38) free.splice(q, 1); crystals.push({ id: d.id + '.' + n, d: d.id, ...p }); }
}
export const nearestNode = (p: V2, d = 0): Node => { let b = nodes[0], bd = 1e9; for (const n of nodes) { if (d && n.d !== d) continue; const v = Math.hypot(n.x - p.x, n.z - p.z); if (v < bd) { bd = v; b = n; } } return b; };
/** Cheapest way between two junctions. `weight` returns Infinity for a closed road. */
export function route(from: number, to: number, weight: (e: Edge) => number): number[] | null {
  const D = new Float64Array(nodes.length).fill(Infinity), prev = new Int32Array(nodes.length).fill(-1), done = new Uint8Array(nodes.length);
  D[from] = 0;
  for (;;) {
    let u = -1; for (let i = 0; i < D.length; i++) if (!done[i] && D[i] < Infinity && (u < 0 || D[i] < D[u])) u = i;
    if (u < 0) return null; if (u === to) break; done[u] = 1;
    for (const id of nodes[u].out) { const e = edges[id], v = other(e, u), c = D[u] + weight(e); if (c < D[v]) { D[v] = c; prev[v] = u; } }
  }
  const p = [to]; while (p[0] !== from) p.unshift(prev[p[0]]); return p;
}
/** Stunt ramps on the wide quays. a = the way up. */
export interface Ramp { x: number; z: number; a: number; l: number; w: number; h: number }
export const ramps: Ramp[] = [];
for (const d of DISTRICTS) {
  const [ox, oz] = origin(d), far = (DS - 1) * T; for (const [x, z, a] of [[5, 27 * T, Math.PI / 2], [far + 1, 18 * T, -Math.PI / 2], [27 * T, 5, 0], [18 * T, far + 1, Math.PI]]) { if (d.id === 2 && a === Math.PI) continue; const p = { x: ox * T + x, z: oz * T + z }; if (crystals.some((c) => Math.hypot(c.x - p.x, c.z - p.z) < 7)) continue; ramps.push({ ...p, a, l: 8, w: 5, h: 2.3 }); }
}
/** Height of a ramp under a point, 0 beside it. */
export function rampAt(x: number, z: number): number { for (const r of ramps) { const dx = x - r.x, dz = z - r.z; if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue; const c = Math.cos(r.a), s = Math.sin(r.a), f = dx * c + dz * s, q = -dx * s + dz * c; if (Math.abs(f) <= r.l / 2 && Math.abs(q) <= r.w / 2) return (f / r.l + 0.5) * r.h; } return 0; }

// ---------- hidden places and the special fleet ----------
/** `car` joins the workshop for good once the place is found. */
export interface Secret { id: string; name: string; hint: string; gift: string; x: number; z: number; r: number; car?: string }
const Y = (d: number): V2 => yards[d];
export const secrets: Secret[] = [
  { id: 'vpn', name: 'מנהרת ה-VPN', hint: 'ברובע הישן יש חצר בין בתים. במדרכה שלה יש מכסה סגול.', gift: 'קיצור דרך אל האי הביתה', ...Y(1), r: 6 },
  { id: 'dock', name: 'מחסן 13', hint: 'בנמל, מאחורי שורת בתים, משהו גדול נוהם בלילה.', gift: 'מפלצת הרציף נוספה למוסך', ...Y(2), r: 6, car: 'monster' },
  { id: 'fiber', name: 'המעבדה האופטית', hint: 'במרכז, חצר אחת מאירה בתכלת. משם יוצא האור הכי מהיר בעיר.', gift: 'סיב אופטי נוסף למוסך', ...Y(3), r: 6, car: 'light' },
  { id: 'unit', name: 'בסיס הימ"מ', hint: 'ברובע השומרים יש בסיס בלי שלט. הכניסה צרה.', gift: 'רכב ימ"מ נוסף למוסך', ...Y(4), r: 6, car: 'unit' },
  { id: 'lost', name: 'תחנה 404', hint: 'ליד שדה התעופה עוצר אוטובוס שלא מופיע בשום לוח זמנים.', gift: 'קו 404 נוסף למוסך', ...Y(5), r: 6, car: 'ghost' },
  { id: 'loop', name: 'האי הביתה 127.0.0.1', hint: 'בים, מדרום לרובע הישן, יש אי שתמיד מחזיר אתכם הביתה. מגיעים בסירה, במסוק או במנהרה.', gift: 'נגמ"ש קשר נוסף למוסך', x: place.loop.x, z: place.loop.z, r: 17, car: 'apc' },
  { id: 'dual', name: 'חצר Dual Stack', hint: 'בגבעות IPv6 יש חצר ששני עולמות גרים בה יחד.', gift: 'שני עולמות, חצר אחת. מצאתם אותה', ...Y(6), r: 6 },
  { id: 'rain', name: 'חדר השרתים שבענן', hint: 'בקריית הענן, בין המגדלים, חצר אחת מזמזמת כל הלילה.', gift: 'כאן שמורים כל הגיבויים של העיר', ...Y(7), r: 6 },
  { id: 'pearl', name: 'חצר הפנינים', hint: 'בחוף הדגים מישהו מחביא אוסף מאחורי הבתים.', gift: 'אוסף הפנינים של קפטן שירז', ...Y(8), r: 6 },
  { id: 'rig', name: 'אסדת הנתונים', hint: 'בין הרובע הישן לנמל עומדת אסדה באמצע המים.', gift: 'רחפת נוספה למוסך', x: place.rig.x, z: place.rig.z, r: 11, car: 'hover' },
];
/** Both ends of the tunnel. */
export const tunnel: [V2, V2] = [{ x: Y(1).x - 3, z: Y(1).z - 3 }, { x: place.loop.x - 15, z: place.loop.z + 9 }];
export interface Berth { k: string; x: number; z: number; a: number; c: string; pad?: boolean }
export const fleet: Berth[] = [];
{
  const N = -Math.PI / 2, side = ['speed', 'fisher', 'speed', 'jet', 'patrol'], top = ['jet', 'patrol', 'jet', 'speed', 'speed'], C = ['#e8493f', '#2f8fe0', '#f2b632', '#35b06f', '#8a5be0'];
  for (const d of DISTRICTS) { const [ox, oz] = origin(d), g = place['garage' + d.id]; fleet.push({ k: side[(d.id - 1) % 5], x: ox * T - 2.9, z: (oz + 16) * T, a: N, c: C[(d.id - 1) % 5] }, { k: top[(d.id - 1) % 5], x: (ox + 14) * T, z: oz * T - 2.9, a: 0, c: C[d.id % 5] }); if (d.id % 2) fleet.push({ k: 'heli', x: g.x + 11.5, z: g.z + 7.5, a: N, c: C[(d.id + 1) % 5], pad: true }); }
  const l = place.loop, r = place.rig, y = (k: string, d: number, c = '#f2f4fa') => fleet.push({ k, x: Y(d).x - 3, z: Y(d).z + 0.4, a: Math.PI / 2, c });
  y('monster', 2, '#35b06f'); y('light', 3); y('unit', 4); y('ghost', 5);
  fleet.push({ k: 'mheli', x: l.x + 10, z: l.z + 5, a: N, c: '#6d7650', pad: true }, { k: 'apc', x: l.x - 6, z: l.z - 6, a: 0, c: '#6d7650' }, { k: 'jeep', x: l.x + 6, z: l.z - 8, a: 0, c: '#7a8456' }, { k: 'patrol', x: l.x, z: (ISLES.loop[1] + ISLES.loop[3]) * T + 3.2, a: 0, c: '#e8edf8' }, { k: 'hover', x: r.x - 4, z: r.z + 2, a: N, c: '#8a5be0' }, { k: 'jet', x: (ISLES.rig[0]) * T - 2.4, z: r.z, a: N, c: '#f2b632' });
}
/** The district whose land a tile belongs to; 0 at sea and on the hidden islands. */
export const landOf = (tx: number, tz: number): number => { for (const d of DISTRICTS) { const [ox, oz] = origin(d); if (tx >= ox && tz >= oz && tx < ox + DS && tz < oz + DS) return d.id; } return 0; };
/** Where a tool lies on the pavement, waiting to be picked up. Three in every district; each comes back after a while. */
export const racks: { d: number; x: number; z: number; k: string }[] = [];
for (const d of DISTRICTS) { const R = rng(d.id * 53 + 3), K3 = ['burst', 'flood', 'freeze', 'echo', 'spf', 'lsa']; [[1, 1], [3, 1], [2, 3]].forEach(([i, j], q) => { const n = node(d.id, i, j); racks.push({ d: d.id, x: n.x + (R() < 0.5 ? 8.6 : -8.6), z: n.z - 8.6, k: K3[(d.id * 2 + q * (d.id < 3 ? 1 : 2)) % (d.id < 3 ? 4 : 6)] }); }); }

// ---------- buildings with a door ----------
export type RoomKind = 'garage' | 'kiosk' | 'tools' | 'clothes' | 'cafe' | 'arcade' | 'casino' | 'home';
/** x, z = the middle of the front wall; people come in from the south. */
export interface Door { id: string; d: number; kind: RoomKind; name: string; x: number; z: number }
const SHOPS: Record<number, RoomKind[]> = { 1: ['home', 'kiosk', 'cafe', 'arcade', 'clothes'], 2: ['kiosk', 'cafe', 'tools', 'arcade'], 3: ['casino', 'arcade', 'cafe', 'clothes', 'tools'], 4: ['kiosk', 'cafe', 'tools', 'arcade'], 5: ['kiosk', 'cafe', 'clothes', 'arcade'], 6: ['kiosk', 'cafe', 'arcade', 'tools'], 7: ['casino', 'arcade', 'cafe', 'clothes'], 8: ['casino', 'kiosk', 'cafe', 'arcade'] };
export const ROOM_NAME: Record<RoomKind, string> = { garage: 'המוסך', kiosk: 'מכולת 24/7', tools: 'חנות הכלים', clothes: 'המלתחה', cafe: 'קפה השליחים', arcade: 'עולם הארקייד', casino: 'קזינו המזל', home: 'הדירה שלכם' };
export const doors: Door[] = [];
for (const d of DISTRICTS) {
  const G = place['garage' + d.id]; doors.push({ id: 'garage' + d.id, d: d.id, kind: 'garage', name: ROOM_NAME.garage, x: G.x, z: G.z - 11 });
  const free = buildings.filter((b) => { if (b.dist !== d.id || b.style > 5 || b.w < 12) return false; const x = b.x + b.w / 2, z = b.z + b.d; return [-3, 3].every((o) => { const tx = Math.floor((x + o) / T), tz = Math.floor(z / T); return !solid[at(tx, tz)] && tiles[at(tx, tz)] === K.WALK; }) && ['a', 'b', 'c'].every((k) => Math.hypot(place['phone' + d.id + k].x - x, place['phone' + d.id + k].z - z) > 9); }).map((b) => ({ x: b.x + b.w / 2, z: b.z + b.d }));
  const used: V2[] = [], start = node(d.id, d.id === 1 ? 0 : 2, d.id === 1 ? 0 : 2);
  for (const kind of SHOPS[d.id]) {
    // the first one is close to where people arrive, the others are spread over the district
    const score = (p: V2) => (used.length ? Math.min(...used.map((u) => Math.hypot(u.x - p.x, u.z - p.z)), 90) : -Math.hypot(start.x - p.x, start.z - p.z)), best = free.filter((p) => !used.includes(p)).sort((a, b) => score(b) - score(a))[0]; if (!best) break; used.push(best); doors.push({ id: kind + d.id, d: d.id, kind, name: ROOM_NAME[kind], ...best });
  }
}
