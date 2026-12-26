/** Cars, vans, a truck, two-wheelers. Bodies are shells along the length, so bonnets, windows and roofs have real curves. */
import * as THREE from 'three';
import { style } from './mat';
import { Bag, canvasTex, glowTex } from './mesh';
import { fleetGeo, ROTOR, rotor } from './fleet';
import { HERO, lit, person, riderOf, ridePose, type Person } from './people';
export interface CarSpec { name: string; l: number; w: number; max: number; acc: number; turn: number; grip: number; hp: number; mass: number; price: number; two?: boolean; mode?: 'boat' | 'air' | 'hover'; c?: string }
/** mode: where it moves (nothing = road). c = its one colour. price 0 = cannot be bought. */
export const CARS: Record<string, CarSpec> = {
  scooter: { name: 'קטנוע', l: 2.3, w: 1, max: 25, acc: 19, turn: 3.7, grip: 6.5, hp: 45, mass: 0.35, price: 150, two: true },
  compact: { name: 'קומפקטית', l: 4.1, w: 2, max: 26, acc: 15, turn: 2.9, grip: 5, hp: 90, mass: 1, price: 0 },
  taxi: { name: 'מונית', l: 4.7, w: 2.1, max: 29, acc: 16, turn: 2.8, grip: 4.6, hp: 100, mass: 1.1, price: 350 },
  pickup: { name: 'טנדר פתוח', l: 5.2, w: 2.25, max: 27, acc: 15, turn: 2.6, grip: 4.4, hp: 150, mass: 1.5, price: 420 },
  van: { name: 'רכב משלוחים', l: 5.4, w: 2.4, max: 24, acc: 12, turn: 2.4, grip: 5, hp: 160, mass: 1.7, price: 500 },
  bike: { name: 'אופנוע מרוץ', l: 2.5, w: 1, max: 41, acc: 30, turn: 3.3, grip: 5.6, hp: 60, mass: 0.45, price: 750, two: true },
  sport: { name: 'ספורט "גיגה"', l: 4.6, w: 2.15, max: 38, acc: 25, turn: 2.9, grip: 4.2, hp: 85, mass: 1, price: 1200 },
  truck: { name: 'משאית Trunk', l: 7.6, w: 2.7, max: 22, acc: 10, turn: 1.9, grip: 5, hp: 260, mass: 3, price: 900 },
  armored: { name: 'משוריין Firewall', l: 5.8, w: 2.6, max: 26, acc: 14, turn: 2.3, grip: 5.2, hp: 420, mass: 2.8, price: 2200 },
  proto: { name: 'אב-טיפוס OSPF', l: 4.9, w: 2.2, max: 43, acc: 29, turn: 3.1, grip: 5.4, hp: 130, mass: 1.1, price: 2600 },
  guard: { name: 'ניידת פקחים', l: 4.8, w: 2.15, max: 31, acc: 19, turn: 3, grip: 5, hp: 120, mass: 1.4, price: 0 },
  dirt: { name: 'אופנוע שטח', l: 2.35, w: 0.95, max: 32, acc: 27, turn: 3.9, grip: 4.6, hp: 65, mass: 0.4, price: 480, two: true },
  cruiser: { name: 'צ\'ופר', l: 2.75, w: 1.05, max: 35, acc: 21, turn: 2.8, grip: 5.4, hp: 85, mass: 0.6, price: 620, two: true },
  jeep: { name: 'ג\'יפ צבאי', l: 4.2, w: 2.1, max: 29, acc: 19, turn: 3, grip: 4.8, hp: 190, mass: 1.6, price: 1300, c: '#7a8456' },
  ambulance: { name: 'אמבולנס', l: 5.9, w: 2.35, max: 32, acc: 17, turn: 2.5, grip: 5, hp: 170, mass: 1.9, price: 1000, c: '#f6f8ff' },
  bus: { name: 'אוטובוס', l: 10.6, w: 2.6, max: 23, acc: 9, turn: 1.55, grip: 5.4, hp: 380, mass: 5, price: 1500 },
  fire: { name: 'כבאית', l: 8.4, w: 2.65, max: 27, acc: 12, turn: 1.85, grip: 5.2, hp: 360, mass: 4.2, price: 1900, c: '#d8281e' },
  unit: { name: 'רכב ימ"מ', l: 5.7, w: 2.45, max: 36, acc: 22, turn: 2.6, grip: 5.4, hp: 460, mass: 2.6, price: 0, c: '#1b2030' },
  apc: { name: 'נגמ"ש קשר צבאי', l: 7.2, w: 2.9, max: 24, acc: 13, turn: 1.9, grip: 5.6, hp: 900, mass: 7, price: 0, c: '#6d7650' },
  monster: { name: 'מפלצת הרציף', l: 5.2, w: 3.3, max: 31, acc: 21, turn: 2.6, grip: 4.2, hp: 520, mass: 6, price: 0 },
  light: { name: 'סיב אופטי', l: 4.9, w: 2.2, max: 54, acc: 36, turn: 3.2, grip: 6, hp: 140, mass: 1.1, price: 0, c: '#141a30' },
  ghost: { name: 'קו 404', l: 10.6, w: 2.6, max: 40, acc: 17, turn: 1.9, grip: 5.6, hp: 600, mass: 5.5, price: 0, c: '#39465c' },
  hover: { name: 'רחפת', l: 5.6, w: 2.9, max: 33, acc: 17, turn: 2.6, grip: 1.5, hp: 230, mass: 2, price: 0, mode: 'hover' },
  speed: { name: 'סירת מרוץ', l: 6.2, w: 2.3, max: 40, acc: 18, turn: 2.1, grip: 1.7, hp: 130, mass: 1.6, price: 0, mode: 'boat' },
  jet: { name: 'אופנוע ים', l: 3, w: 1.1, max: 36, acc: 24, turn: 3.2, grip: 2, hp: 70, mass: 0.5, price: 0, two: true, mode: 'boat' },
  fisher: { name: 'סירת דייגים', l: 8.2, w: 3, max: 18, acc: 8, turn: 1.3, grip: 1.9, hp: 260, mass: 4, price: 0, mode: 'boat' },
  patrol: { name: 'סירת משמר', l: 8, w: 2.8, max: 32, acc: 15, turn: 1.8, grip: 1.8, hp: 320, mass: 3.4, price: 0, mode: 'boat', c: '#e8edf8' },
  heli: { name: 'מסוק', l: 7, w: 2.6, max: 36, acc: 14, turn: 1.9, grip: 1.1, hp: 160, mass: 2.2, price: 0, mode: 'air' },
  mheli: { name: 'מסוק צבאי', l: 8, w: 3, max: 44, acc: 18, turn: 1.8, grip: 1.2, hp: 420, mass: 4, price: 0, mode: 'air', c: '#6d7650' },
};
export const PAINTS = ['#e8493f', '#2f8fe0', '#f2b632', '#35b06f', '#f2f4fa', '#8a5be0', '#ff7ab8', '#2b3142'];
const trimMat = (wheel: boolean) => style(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.5, envMapIntensity: 1.3 }), { rim: 1.1, wheel });
const trim = trimMat(false);
/** Every car on the road turns its own wheels, so each one borrows a material and gives it back when it leaves. */
const garage: THREE.Material[] = [];
const paints = new Map<string, THREE.Material>();
const paintMat = (c: string) => { let m = paints.get(c); if (!m) paints.set(c, m = style(new THREE.MeshStandardMaterial({ color: c, roughness: 0.17, metalness: 0.4, vertexColors: true, envMapIntensity: 1.55 }), { rim: 1.7, flake: true })); return m; };
type G3 = [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry];
const cache = new Map<string, G3>();
const W = '#ffffff', D = '#161b2c', GL = '#213760', CH = '#cfd6e6', RB = '#0b0c12';
function carGeo(kind0: string): G3 {
  const kind = kind0 === 'light' ? 'proto' : kind0;
  const got = cache.get(kind); if (got) return got;
  const s = CARS[kind], p = new Bag(), t = new Bag(), g = new Bag(), { l, w } = s, X = l / 2, H = w / 2;
  // low parts and undersides are darker, as if the road shades them
  p.ao = t.ao = (_x, y, _z, ny) => (ny < -0.35 ? 0.55 : 1) * (0.62 + 0.38 * Math.min(1, Math.max(0, y / 0.75)));
  const wheel = (x: number, r = 0.4, thick = 0.3) => { for (const z of [-1, 1]) { const q = z * (H - thick / 2 + 0.03), e = thick / 2; t.turn(x, r, q, x > 0, () => {
    const ring = (o: number, k: number, n = 20) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x + Math.cos(a) * r * k, r + Math.sin(a) * r * k, q + z * o]; });
    t.skin([ring(-e, 0.6), ring(-e, 0.9), ring(-e * 0.72, 0.985), ring(-e * 0.25, 1), ring(e * 0.25, 1), ring(e * 0.72, 0.985), ring(e, 0.9), ring(e * 1.02, 0.74), ring(e * 0.86, 0.69)], (k, i) => (k > 0 && k < 5 ? (i + k) % 2 ? '#2a2e3c' : '#0f1118' : k === 6 && i % 5 === 0 ? '#3a4052' : '#0d0e15'), 0.5, false);
    t.skin([ring(e * 0.9, 0.7), ring(e * 1.0, 0.69), ring(e * 0.95, 0.62), ring(e * 0.3, 0.58), ring(e * 0.28, 0.02)], (k) => (k < 2 ? '#e6ebf7' : k === 2 ? '#7c86a2' : '#262b3b'), 0.5, false); t.tube([x, r, q + z * e * 0.3], [x, r, q + z * e * 0.45], r * 0.42, '#8b93a8', r * 0.42, 14);
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), u = r * 0.075; for (const f of [-1, 1]) t.tube([x + c * r * 0.1 - d * u * f * 0.7, r + d * r * 0.1 + c * u * f * 0.7, q + z * e * 0.86], [x + c * r * 0.64 - d * u * f * 1.5, r + d * r * 0.64 + c * u * f * 1.5, q + z * e * 0.92], u * 0.72, CH, u * 0.6, 5); } t.ball(x, r, q + z * e * 0.88, r * 0.15, r * 0.15, 0.03, '#f2f5ff', 9);
  }); } };
  const arch = (x: number, r = 0.49) => { for (const z of [-1, 1]) t.tube([x, r - 0.055, z * (H - 0.2)], [x, r - 0.055, z * (H - 0.012)], r, '#0c0f1a', r, 20); };
  const side = (b: Bag, f: () => void, z: number) => { const i = b.p.length; f(); for (let k = i; k < b.p.length; k += 3) b.p[k + 2] += z; };
  const front = (y: number, off: number, wide = 0.42, h = 0.14, c = '#fff6d8') => { for (const z of [-1, 1]) side(g, () => g.hull([{ x: X - 0.2, w: wide, y0: y, y1: y + h, r: 0.04 }, { x: X - 0.02, w: wide * 0.85, y0: y + 0.01, y1: y + h - 0.02, r: 0.04 }], c), z * (H - off)); };
  const back = (y: number, off: number, wide = 0.46, h = 0.12) => { for (const z of [-1, 1]) { side(g, () => g.hull([{ x: -X + 0.02, w: wide, y0: y, y1: y + h, r: 0.03 }, { x: -X + 0.16, w: wide, y0: y, y1: y + h, r: 0.03 }], '#ff2436'), z * (H - off)); } t.box(-X + 0.02, y - 0.17, 0, 0.05, 0.13, 0.5, '#ffd84a'); };
  const mirror = (x: number, y: number) => { for (const z of [-1, 1]) side(p, () => p.ball(x, y, 0, 0.1, 0.075, 0.12, W, 8), z * (H + 0.06)); };
  const seams = (xs: number[], y0: number, y1: number) => { for (const z of [-1, 1]) for (const x of xs) t.box(x, y0, z * (H + 0.001), 0.018, y1 - y0, 0.014, '#0c0f1a'); };
  const grips = (xs: number[], y: number) => { for (const z of [-1, 1]) for (const x of xs) t.box(x, y, z * (H + 0.012), 0.2, 0.04, 0.03, CH); };
  /** A glass house: windscreen foot, roof front, roof back, back window foot. */
  const cabin = (a: number, b: number, c: number, d: number, y: number, h: number, wb: number, wt: number) => {
    t.hull([{ x: d, w: wb - 0.14, top: wb - 0.2, y0: y - 0.12, y1: y + 0.02, r: 0.03 }, { x: c, w: wb, top: wt, y0: y - 0.12, y1: y + h, r: 0.1 }, { x: b, w: wb, top: wt, y0: y - 0.12, y1: y + h, r: 0.1 }, { x: a, w: wb - 0.14, top: wb - 0.2, y0: y - 0.12, y1: y + 0.02, r: 0.03 }], (k, i) => (i === 3 && k !== 1 ? '#22365f' : GL), 0.8);
    p.hull([{ x: c - 0.1, w: wt - 0.02, y0: y + h - 0.045, y1: y + h - 0.01, r: 0.015 }, { x: c + 0.12, w: wt + 0.05, y0: y + h - 0.04, y1: y + h + 0.045, r: 0.03 }, { x: b - 0.12, w: wt + 0.05, y0: y + h - 0.04, y1: y + h + 0.045, r: 0.03 }, { x: b + 0.08, w: wt - 0.02, y0: y + h - 0.045, y1: y + h - 0.01, r: 0.015 }], W, 0.6);
    for (const z of [-1, 1]) { const u = z * (wb / 2 + 0.0), v = z * (wt / 2 + 0.01); p.tube([a - 0.03, y, u - z * 0.09], [b, y + h, v], 0.034, W, 0.034, 6); p.tube([d + 0.03, y, u - z * 0.09], [c, y + h, v], 0.045, W, 0.045, 6); p.tube([(b + c) / 2, y - 0.05, u], [(b + c) / 2, y + h, v], 0.032, W, 0.032, 6); }
    for (const z of [-0.3, 0.25]) t.tube([a - 0.02, y + 0.045, z], [a - 0.34, y + 0.17, z + 0.32], 0.014, '#0a0c14', 0.01, 5);
  };
  /** Lower shell. h1 bonnet, h2 waist, h3 boot. */
  const shell = (h1: number, h2: number, h3: number, noseIn = 0.3, tailIn = 0.2, y0 = 0.22) => { p.hull([{ x: -X, w: w - tailIn - 0.25, y0: y0 + 0.16, y1: h3 - 0.16, r: 0.12 }, { x: -X + 0.12, w: w - tailIn, y0: y0 + 0.05, y1: h3 - 0.04, r: 0.16 }, { x: -X + 0.5, w: w - 0.05, y0, y1: h3, r: 0.17 }, { x: -l * 0.12, w, y0, y1: h2, r: 0.16 }, { x: l * 0.14, w, y0, y1: h2, r: 0.16 }, { x: X - 0.75, w: w - 0.03, y0, y1: h1, r: 0.19 }, { x: X - 0.2, w: w - noseIn * 0.6, y0: y0 + 0.03, y1: h1 - 0.09, r: 0.19 }, { x: X, w: w - noseIn - 0.3, y0: y0 + 0.13, y1: h1 - 0.24, r: 0.12 }], (_, i) => (i >= 9 && i <= 13 ? '#8f93a3' : W), 0.72); t.hull([{ x: -X + 0.05, w: w - 0.35, y0: 0.2, y1: 0.36, r: 0.05 }, { x: X - 0.02, w: w - 0.45, y0: 0.2, y1: 0.36, r: 0.05 }], D); };
  if (fleetGeo(kind, { p, t, g, l, w, wheel, arch, front, back, mirror })) { /* built in fleet.ts */ }
  else if (s.two) {
    const sp = kind === 'bike', r = sp ? 0.36 : 0.29, f = X - r - 0.02, b = -X + r + 0.04;
    for (const x of [f, b]) t.turn(x, r, 0, x > 0, () => { t.hoop(x, r, 0, r - 0.075, 0.08, RB, 20, 'z'); t.hoop(x, r, 0, r - 0.15, 0.022, '#ffd23d', 18, 'z'); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; t.tube([x, r, 0], [x + Math.cos(a) * (r - 0.14), r + Math.sin(a) * (r - 0.14), 0], 0.026, CH, 0.02, 5); } t.tube([x, r, -0.05], [x, r, 0.05], r * 0.32, '#8b93a8', r * 0.32, 12); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; t.box(x + Math.cos(a) * r, r + Math.sin(a) * r - 0.02, 0, 0.05, 0.04, 0.09, '#2a2e3c'); } });
    for (const z of [-0.08, 0.08]) t.tube([f, r, z], [f - 0.3, 0.98, z], 0.028, CH); t.tube([f - 0.3, 1.02, -0.36], [f - 0.3, 1.02, 0.36], 0.026, '#141828'); for (const z of [-1, 1]) { t.tube([f - 0.3, 1.02, z * 0.3], [f - 0.34, 1.02, z * 0.42], 0.04, '#0b0c12'); t.tube([f - 0.28, 1.03, z * 0.26], [f - 0.22, 1.2, z * 0.34], 0.012, '#141828'); t.ball(f - 0.22, 1.22, z * 0.36, 0.03, 0.05, 0.075, CH, 7); }
    if (sp) { p.hull([{ x: b - 0.25, w: 0.12, y0: 0.86, y1: 0.98, r: 0.03 }, { x: b + 0.2, w: 0.24, y0: 0.72, y1: 0.92, r: 0.06 }, { x: 0.05, w: 0.34, y0: 0.5, y1: 0.94, r: 0.1 }, { x: 0.34, w: 0.38, y0: 0.48, y1: 1.02, r: 0.12 }, { x: 0.72, w: 0.32, y0: 0.52, y1: 0.98, r: 0.1 }, { x: 0.98, w: 0.16, y0: 0.68, y1: 0.84, r: 0.05 }], (_, i) => (i === 3 ? '#e6e9f2' : W)); t.hull([{ x: b + 0.1, w: 0.22, y0: 0.88, y1: 0.95, r: 0.03 }, { x: 0.12, w: 0.26, y0: 0.88, y1: 0.95, r: 0.03 }], '#12162a'); t.hull([{ x: -0.1, w: 0.3, y0: 0.26, y1: 0.55, r: 0.08 }, { x: 0.4, w: 0.3, y0: 0.26, y1: 0.55, r: 0.08 }], '#3a4058'); t.tube([0.1, 0.3, 0.17], [b - 0.2, 0.5, 0.19], 0.045, CH, 0.06); t.ball(0.8, 0.98, 0, 0.16, 0.13, 0.13, GL, 10); }
    else { p.hull([{ x: -1.02, w: 0.2, y0: 0.6, y1: 0.76, r: 0.06 }, { x: -0.75, w: 0.4, y0: 0.42, y1: 0.8, r: 0.12 }, { x: -0.2, w: 0.38, y0: 0.4, y1: 0.76, r: 0.1 }, { x: -0.08, w: 0.32, y0: 0.26, y1: 0.4, r: 0.05 }, { x: 0.38, w: 0.34, y0: 0.26, y1: 0.36, r: 0.04 }], W); p.hull([{ x: 0.4, w: 0.36, y0: 0.28, y1: 0.98, r: 0.1 }, { x: 0.56, w: 0.3, y0: 0.36, y1: 1.04, r: 0.1 }], W); p.hull([{ x: f - 0.26, w: 0.16, y0: 0.55, y1: 0.63, r: 0.03 }, { x: f, w: 0.17, y0: 0.59, y1: 0.67, r: 0.03 }, { x: f + 0.24, w: 0.13, y0: 0.5, y1: 0.58, r: 0.03 }], W); t.hull([{ x: -0.85, w: 0.3, y0: 0.79, y1: 0.87, r: 0.03 }, { x: -0.12, w: 0.28, y0: 0.77, y1: 0.86, r: 0.03 }], '#1c2238'); p.hull([{ x: -1.18, w: 0.52, y0: 0.9, y1: 1.4, r: 0.05 }, { x: -0.68, w: 0.52, y0: 0.9, y1: 1.4, r: 0.05 }], (_, i) => (i === 3 ? '#ffd23d' : '#3b63c9')); t.box(-0.93, 1.15, 0, 0.52, 0.06, 0.535, '#f4f7ff'); }
    g.ball(f - 0.12, 0.88, 0, 0.09, 0.09, 0.1, '#fff6d8', 9); g.ball(b - 0.27, 0.78, 0, 0.05, 0.05, 0.1, '#ff2436', 8);
  } else if (kind === 'truck') {
    for (const x of [X - 1.15, -X + 1.1, -X + 2.05]) wheel(x, 0.5, 0.36); t.box(-0.4, 0.45, 0, l - 1, 0.24, w - 1.1, D);
    p.hull([{ x: X - 2.3, w: w - 0.12, y0: 0.4, y1: 2.35, r: 0.1 }, { x: X - 1.6, w: w - 0.06, y0: 0.36, y1: 2.45, r: 0.16 }, { x: X - 0.7, w: w - 0.06, y0: 0.36, y1: 2.38, r: 0.18 }, { x: X - 0.32, w: w - 0.1, y0: 0.36, y1: 1.4, r: 0.14 }, { x: X, w: w - 0.3, y0: 0.42, y1: 1.15, r: 0.14 }], W, 0.6); t.quad([X - 0.29, 1.42, w / 2 - 0.3], [X - 0.29, 1.42, -w / 2 + 0.3], [X - 0.66, 2.24, -w / 2 + 0.36], [X - 0.66, 2.24, w / 2 - 0.36], GL); for (const z of [-1, 1]) { t.box(X - 1.2, 1.45, z * (H - 0.025), 0.8, 0.62, 0.03, GL); t.box(X - 0.55, 1.6, z * (H + 0.2), 0.08, 0.42, 0.2, '#141828'); t.tube([X - 2.1, 0.6, z * (H - 0.35)], [X - 2.1, 2.9, z * (H - 0.35)], 0.07, CH); }
    const bx = -0.98; t.hull([{ x: -X, w: w - 0.04, y0: 0.72, y1: 2.95, r: 0.06 }, { x: X - 2.45, w: w - 0.04, y0: 0.72, y1: 2.95, r: 0.06 }], (_, i) => (i === 3 ? '#dfe5f3' : '#eef1f9'), 0.6); for (let k = 0; k < 9; k++) t.box(-X + 0.35 + k * 0.6, 2.95, 0, 0.05, 0.035, w - 0.2, '#aeb8d0'); p.box(bx, 1.5, 0, 5, 0.42, w - 0.03, W); for (const z of [-1, 1]) { g.box(bx - 1.2, 1.62, z * (H + 0.002), 1.3, 0.16, 0.02, '#ffd23d'); t.box(bx, 0.74, z * (H - 0.01), 5.1, 0.07, 0.05, '#5b6582'); } t.box(-X - 0.01, 0.8, 0, 0.03, 2, 0.04, '#5b6582'); p.box(X - 1.6, 2.44, 0, 1, 0.22, w - 0.8, W); front(0.66, 0.5, 0.4, 0.2); back(0.56, 0.35, 0.36, 0.14); for (const z of [-0.7, 0, 0.7]) g.box(X - 0.95, 2.44, z, 0.1, 0.07, 0.2, '#ffb84a');
  } else if (kind === 'van' || kind === 'armored') {
    const ar = kind === 'armored', h = ar ? 2.15 : 2.12; for (const x of [X - 0.95, -X + 1]) { arch(x, ar ? 0.56 : 0.475); wheel(x, ar ? 0.5 : 0.41, 0.34); }
    p.hull([{ x: -X, w: w - 0.25, y0: 0.38, y1: h - 0.12, r: 0.14 }, { x: -X + 0.18, w: w - 0.06, y0: 0.26, y1: h, r: 0.17 }, { x: X - 2.0, w: w - 0.03, y0: 0.24, y1: h + 0.02, r: 0.18 }, { x: X - 1.55, w: w - 0.03, y0: 0.24, y1: h - 0.04, r: 0.18 }, { x: X - 0.82, w: w - 0.04, y0: 0.24, y1: 1.24, r: 0.14 }, { x: X - 0.22, w: w - 0.14, y0: 0.26, y1: 1.04, r: 0.16 }, { x: X, w: w - 0.45, y0: 0.38, y1: 0.86, r: 0.12 }], (_, i) => (i >= 9 && i <= 13 ? '#8f93a3' : W), 0.7);
    t.quad([X - 0.8, 1.27, H - 0.24], [X - 0.8, 1.27, -H + 0.24], [X - 1.5, h - 0.09, -H + 0.32], [X - 1.5, h - 0.09, H - 0.32], GL); for (const z of [-1, 1]) { t.box(X - 1.78, 1.24, z * (H - 0.035), 0.75, 0.56, 0.05, GL); if (ar) for (const x of [-1.9, -0.9]) t.box(x, 1.4, z * (H - 0.03), 0.5, 0.22, 0.06, GL); } mirror(X - 1.15, 1.32); seams([X - 1.35, X - 2.25, -0.75], 0.42, 1.95); grips([X - 2.05, -0.55], 1.1);
    if (ar) { for (const x of [-1.6, -0.4]) p.box(x, h, 0, 0.9, 0.1, 1.2, '#c4c9d8'); t.hull([{ x: X - 0.02, w: w - 0.2, y0: 0.34, y1: 0.62, r: 0.06 }, { x: X + 0.18, w: w - 0.5, y0: 0.38, y1: 0.58, r: 0.06 }], '#5b6582'); g.box(-0.2, 1.05, H + 0.005, 3.2, 0.08, 0.02, '#ff6a4a'); g.box(-0.2, 1.05, -H - 0.005, 3.2, 0.08, 0.02, '#ff6a4a'); for (let k = 0; k < 6; k++) for (const z of [-1, 1]) t.ball(-X + 0.6 + k * 0.7, 1.98, z * (H - 0.05), 0.035, 0.035, 0.035, CH, 5); } else { for (const z of [-0.62, 0.62]) t.tube([-X + 0.7, h + 0.09, z], [X - 2.1, h + 0.09, z], 0.035, CH); for (const x of [-1.5, -0.4]) t.box(x, h + 0.06, 0, 0.07, 0.04, 1.3, CH); p.box(-0.95, h + 0.01, 0, 1.1, 0.1, 0.8, '#dfe5f3'); for (const z of [-1, 1]) { t.box(-1.35, 0.9, z * (H + 0.0), 1.5, 0.62, 0.02, '#f4f7ff'); side(g, () => g.at(-1.35, 1.21, 0, 0, () => { g.box(-0.1, -0.05, 0, 0.55, 0.1, 0.012, '#ff9a2e'); g.tri([0.18, 0.19, 0.007], [0.18, -0.19, 0.007], [0.5, 0, 0.007], '#ff9a2e'); g.tri([0.18, -0.19, -0.007], [0.18, 0.19, -0.007], [0.5, 0, -0.007], '#ff9a2e'); }), z * (H + 0.016)); } }
    front(0.68, 0.38, 0.38, 0.17); back(0.95, 0.24, 0.2, 0.4); t.box(X - 0.03, 0.46, 0, 0.06, 0.18, 1.1, '#10131f');
  } else {
    const low = kind === 'sport' || kind === 'proto', pick = kind === 'pickup', h = low ? 0.78 : pick ? 1.08 : 0.94, r = pick ? 0.44 : low ? 0.335 : 0.35;
    for (const x of [X - (low ? 0.92 : 0.8), -X + 0.86]) { arch(x, r + 0.06); wheel(x, r, low ? 0.36 : 0.28); }
    if (low) shell(0.7, 0.8, 0.86, 0.4, 0.2, 0.17); else shell(h - 0.08, h, pick ? 1.05 : h - 0.02);
    if (pick) { cabin(1.02, 0.5, -0.42, -0.62, h, 0.62, w - 0.16, w - 0.6); t.box(-X + 1.03, h - 0.02, 0, 1.75, 0.06, w - 0.5, '#0d1120'); for (const z of [-1, 1]) t.tube([-X + 0.15, h + 0.06, z * (H - 0.18)], [-0.75, h + 0.06, z * (H - 0.18)], 0.045, CH); t.tube([-0.85, h + 0.5, -H + 0.3], [-0.85, h + 0.5, H - 0.3], 0.045, CH); for (const z of [-1, 1]) t.tube([-0.85, h, z * (H - 0.3)], [-0.85, h + 0.5, z * (H - 0.3)], 0.045, CH); for (const z of [-0.5, 0.5]) g.box(-0.82, h + 0.52, z, 0.1, 0.13, 0.24, '#fff0b8'); t.hoop(-X + 0.7, h + 0.1, 0.35, 0.24, 0.1, RB, 12); p.box(-X + 1.35, h, -0.4, 0.62, 0.42, 0.6, '#c9945a'); }
    else if (low) { cabin(0.95, 0.12, -0.72, -1.42, h, 0.4, w - 0.22, w - 0.82); for (const z of [-1, 1]) { t.box(-X + 0.32, 0.86, z * (H - 0.38), 0.1, 0.26, 0.05, D); t.box(-0.95, 0.52, z * (H - 0.0), 0.5, 0.16, 0.03, '#0a0c14'); } p.hull([{ x: -X + 0.02, w: w - 0.1, y0: 1.09, y1: 1.13, r: 0.015 }, { x: -X + 0.44, w: w - 0.06, y0: 1.12, y1: 1.17, r: 0.02 }], W); t.hull([{ x: X - 0.1, w: w - 0.5, y0: 0.13, y1: 0.18, r: 0.02 }, { x: X + 0.09, w: w - 0.75, y0: 0.13, y1: 0.17, r: 0.02 }], '#0c0f1a'); for (let k = 0; k < 4; k++) t.box(-1.55 - k * 0.14, 0.835 + 0.0, 0, 0.06, 0.04, 0.9, '#0c0f1a'); t.box(X - 0.75, 0.665, 0, 0.42, 0.05, 0.6, '#0c0f1a'); }
    else cabin(l * 0.2, l * 0.055, -l * 0.21, -l * 0.33, h, 0.5, w - 0.16, w - 0.62);
    mirror(low ? 0.62 : l * 0.17, h + 0.06); seams(low ? [0.62, -0.5] : [l * 0.2, 0.02 * l, -l * 0.19], 0.34, h - 0.09); grips(low ? [-0.3] : [l * 0.05, -l * 0.15], h - 0.2); t.box(X - 0.03, 0.36, 0, 0.06, 0.15, w * 0.46, '#0c0f1a'); t.box(X - 0.02, 0.44, 0, 0.05, 0.02, w * 0.44, CH); for (const z of low ? [-0.42, -0.28, 0.28, 0.42] : [0.5]) t.tube([-X - 0.04, 0.27, z], [-X + 0.2, 0.27, z], 0.055, CH, 0.055, 8); t.tube([-l * 0.28, h + 0.02, -0.3], [-l * 0.31, h + 0.5, -0.36], 0.01, '#0c0f1a', 0.006, 4);
    if (low) { front(0.47, 0.48, 0.44, 0.09); back(0.62, 0.52, 0.72, 0.07); } else { front(pick ? 0.66 : 0.55, 0.4); back(pick ? 0.7 : 0.6, 0.34); }
    { // shut lines, a crease along the side, sills, plates, fog lights, a fin on the roof
      const y1 = low ? 0.72 : h - 0.03, line = (x: number, y: number, w2: number) => t.box(x, y, 0, 0.022, 0.016, w2, '#0c0f1a'), roof = h + (low ? 0.4 : pick ? 0.62 : 0.5) + 0.045, top = low ? -0.3 : pick ? 0.04 : -l * 0.08;
      line(X - 0.42, y1 - (low ? 0.12 : 0.02), w - 0.62); if (!pick) line(-l * 0.36, h + (low ? 0.07 : 0.0), w - 0.5); for (const z of [-1, 1]) {
        t.at(0, 0, 0, 0, () => { t.box(-0.02, h * 0.62, z * (H + 0.004), l * 0.6, 0.022, 0.012, CH); t.box(0, 0.2, z * (H - 0.03), l * 0.5, 0.09, 0.09, '#10131f'); }); p.hull([{ x: X - 1.35, w: 0.12, y0: y1 - 0.03, y1: y1 + (low ? 0.02 : 0.03), r: 0.02 }, { x: X - 0.5, w: 0.07, y0: y1 - 0.12, y1: y1 - (low ? 0.06 : 0.0), r: 0.02 }].map((q) => ({ ...q })), W, 0.5, 3);
        g.ball(X - 0.07, 0.36, z * (H - 0.42), 0.04, 0.05, 0.075, '#ffe9b0', 8); t.box(-X + 0.02, 0.46, z * 0.62, 0.05, 0.035, 0.3, '#5a0f1a'); g.box(X - 0.16, low ? 0.44 : 0.52, z * (H - 0.1), 0.22, 0.03, 0.05, '#ffb03a');
      }
      t.box(X + 0.0, 0.44, 0, 0.03, 0.11, 0.46, '#f2d24a'); t.hull([{ x: top - 0.52, w: 0.04, y0: roof - 0.02, y1: roof + 0.09, r: 0.012 }, { x: top - 0.34, w: 0.04, y0: roof - 0.02, y1: roof + 0.0, r: 0.008 }], '#12162a');
      if (kind === 'compact' || kind === 'sport') t.hull([{ x: top - 0.26, w: w * 0.36, y0: roof - 0.03, y1: roof + 0.008, r: 0.01 }, { x: top + 0.26, w: w * 0.36, y0: roof - 0.03, y1: roof + 0.008, r: 0.01 }], (_, i) => (i === 3 ? '#2b4470' : '#0c0f1a'));
    }
    if (kind === 'taxi') { g.hull([{ x: -0.42, w: 0.8, y0: 1.47, y1: 1.72, r: 0.05 }, { x: -0.08, w: 0.8, y0: 1.47, y1: 1.72, r: 0.05 }], '#fff0a0'); for (let k = 0; k < 9; k++) for (const z of [-1, 1]) { t.box(-1.72 + k * 0.42, 0.6, z * (H + 0.004), 0.21, 0.08, 0.02, '#0c0f1a'); t.box(-1.51 + k * 0.42, 0.52, z * (H + 0.004), 0.21, 0.08, 0.02, '#0c0f1a'); } }
    if (kind === 'guard') { t.box(-0.28, 1.47, 0, 0.36, 0.06, 1.3, '#141828'); g.hull([{ x: -0.42, w: 0.58, y0: 1.52, y1: 1.68, r: 0.05 }, { x: -0.12, w: 0.58, y0: 1.52, y1: 1.68, r: 0.05 }], '#ff8a1e'); for (const z of [-0.45, 0.45]) g.box(-0.27, 1.53, z, 0.26, 0.12, 0.24, '#7ad0ff'); for (const z of [-1, 1]) { t.box(-0.1, 0.52, z * (H + 0.004), 2.6, 0.26, 0.02, '#2458c4'); g.box(-0.1, 0.63, z * (H + 0.008), 2.6, 0.04, 0.02, '#ffd23d'); } p.box(X - 1.05, 0.875, 0, 0.75, 0.02, 1.0, '#ff9a3c'); }
    if (kind === 'proto') { for (const z of [-1, 1]) { g.box(0, 0.3, z * (H + 0.004), l * 0.62, 0.05, 0.03, '#5ff0ff'); side(g, () => g.hull([{ x: X - 1.6, w: 0.05, y0: 0.79, y1: 0.83, r: 0.01 }, { x: X - 0.6, w: 0.05, y0: 0.7, y1: 0.75, r: 0.01 }], '#5ff0ff'), z * 0.5); } g.box(-X + 0.05, 0.62, 0, 0.06, 0.05, w * 0.7, '#ff3a5a'); }
  }
  if (kind === 'sport') { for (const z of [-0.24, 0.24]) side(t, () => { t.hull([{ x: 1.0, w: 0.22, y0: 0.7, y1: 0.812, r: 0.01 }, { x: X - 0.72, w: 0.22, y0: 0.6, y1: 0.708, r: 0.01 }, { x: X - 0.24, w: 0.2, y0: 0.5, y1: 0.62, r: 0.01 }], '#f4f7ff'); t.box(-0.3, 1.215, 0, 0.75, 0.02, 0.22, '#f4f7ff'); }, z); }
  const r: G3 = [p.geo(), t.geo(), g.geo()]; cache.set(kind, r); return r;
}
const coneTex = canvasTex(128, 128, (g) => { const d = g.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const u = x / 128, v = Math.abs(y - 64) / 64, s = 0.16 + u * 0.75, a = Math.max(0, 1 - (v / s) ** 2) * (1 - u) ** 1.3 * Math.min(1, u * 12); d.data.set([255, 244, 214, a * 235], (y * 128 + x) * 4); } g.putImageData(d, 0, 0); });
const coneMat = new THREE.MeshBasicMaterial({ map: coneTex, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }), tailMat = new THREE.MeshBasicMaterial({ map: glowTex, color: '#ff2030', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
const shadeMat = new THREE.MeshBasicMaterial({ map: glowTex, color: '#000000', transparent: true, opacity: 0.55, depthWrite: false });
const blades = new Map<string, THREE.BufferGeometry>(), blur = new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
export const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
export interface CarModel extends THREE.Group { beams: THREE.Object3D; shade: THREE.Object3D; rider: Person | null; rotor: THREE.Mesh | null; tail: THREE.Object3D; wheels: THREE.Vector2 | null; free: () => void }
export function carModel(kind: string, color: string): CarModel {
  const o = new THREE.Group() as CarModel, [a, b, c] = carGeo(kind), s = CARS[kind], sh = new THREE.Mesh(plane, shadeMat); sh.scale.set(s.l * 1.45, 1, s.w * 1.7); sh.position.y = 0.05; sh.renderOrder = 1;
  const body = new THREE.Mesh(a, paintMat(s.c ?? color)), rolls = b.hasAttribute('whl'), t = new THREE.Mesh(b, rolls ? garage.pop() ?? trimMat(true) : trim); body.castShadow = true; body.name = 'paint'; o.add(body, t, new THREE.Mesh(c, lit), sh);
  const cone = new THREE.Mesh(plane, coneMat); cone.scale.set(16, 1, s.two ? 7 : 11); cone.position.set(s.l / 2 + 7.7, 0.2, 0); cone.renderOrder = 2; const tail = new THREE.Mesh(plane, tailMat); tail.scale.set(4, 1, 4); tail.position.set(-s.l / 2 - 0.7, 0.19, 0); tail.renderOrder = 2; o.beams = new THREE.Group(); o.beams.add(cone, tail); o.add(o.beams);
  o.wheels = rolls ? (t.material as THREE.Material).userData.wh : null; o.free = () => { if (rolls && o.wheels) { o.wheels = null; garage.push(t.material as THREE.Material); } }; o.tail = tail;
  o.shade = sh; o.rider = null; o.rotor = null; if (ROTOR[kind]) { const [x, y, R] = ROTOR[kind]; let q = blades.get(kind); if (!q) { const k = new Bag(); rotor(kind, k); blades.set(kind, q = k.geo()); } o.rotor = new THREE.Mesh(q, trim); o.rotor.castShadow = true; o.rotor.position.set(x, y, 0); const d = new THREE.Mesh(new THREE.CircleGeometry(R, 28).rotateX(-Math.PI / 2), blur); d.position.y = 0.06; o.rotor.add(d); o.add(o.rotor); } if (s.mode) { tail.visible = false; if (s.mode !== 'air') sh.visible = false; } return o;
}
/** Two-wheelers show who is riding. */
export function seat(o: CarModel, who: 'none' | 'hero' | 'other', look: 0 | 1 = 0, kind = 'scooter'): void {
  if (o.rider) { o.rider.removeFromParent(); o.rider = null; } if (who === 'none') return; const p = person(who === 'hero' ? HERO[look] : riderOf(Math.floor(Math.random() * 5)), 1.05); ridePose(p); p.position.set(kind === 'bike' ? -0.22 : kind === 'jet' ? -0.4 : -0.35, ({ bike: 0.02, dirt: 0.08, jet: -0.05, cruiser: -0.05 } as Record<string, number>)[kind] ?? -0.08, 0); if (kind === 'bike') p.torso.rotation.z = -0.5; o.rider = p; o.add(p);
}
export const repaint = (o: THREE.Group, color: string): void => { (o.getObjectByName('paint') as THREE.Mesh).material = paintMat(color); };

/** Builds every kind once, so the first bus of the evening does not stop the game. */
export const CARGEO = Object.keys(CARS); export const prepareCar = (k: string): void => { carGeo(k); };
