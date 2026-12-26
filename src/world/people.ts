/** People and walking machines. Everyone is built from the same jointed body, dressed differently. All face +x. */
import * as THREE from 'three';
import { pick } from '../core/util';
import { style } from './mat';
import { Bag, shadeOf } from './mesh';

export const cloth = style(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.02 }), { rim: 1.5, weave: true });
export const metal = style(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.5 }), { rim: 1.3 });
export const lit = new THREE.MeshBasicMaterial({ vertexColors: true });
const dim = (c: string, k: number) => shadeOf(c, k);
const mix = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

export type Hair = 'short' | 'side' | 'long' | 'bun' | 'curly' | 'pony' | 'bald' | 'scarf';
export type Hat = '' | 'cap' | 'beanie' | 'kippah' | 'hard' | 'captain' | 'helmet';
export interface Look { skin: string; hair: string; style: Hair; wear: 'jacket' | 'hoodie' | 'shirt' | 'dress' | 'coat' | 'vest'; top: string; top2: string; legs: string; shoe: string; hat?: Hat; hatCol?: string; beard?: boolean; glasses?: boolean; phones?: boolean; bag?: 'courier' | 'school' | 'side' | ''; umbrella?: string }
export interface Person extends THREE.Group { torso: THREE.Object3D; legs: THREE.Object3D[]; shins: THREE.Object3D[]; arms: THREE.Object3D[]; fores: THREE.Object3D[]; hand: THREE.Group; held: string }

const HIP = 0.92, KNEE = 0.42, SHOULDER = 1.4, ELBOW = 1.11;
const inverse = new Map<string, THREE.Matrix4[]>(), EYE4 = new THREE.Matrix4(), BALL = new THREE.Sphere(new THREE.Vector3(0, 1.05, 0), 1.6);
/** Nine bones under one skin, so a whole person is a single drawing. Bones: 0 torso, then leg, shin, arm, forearm of each side (1..4 and 5..8). */
function rig(skins: [THREE.BufferGeometry, THREE.Material, boolean][], hip: number, shoulder: number): Person {
  const o = new THREE.Group() as Person, B = Array.from({ length: 9 }, () => new THREE.Bone()); o.torso = B[0]; o.add(B[0]); o.legs = [B[1], B[5]]; o.shins = [B[2], B[6]]; o.arms = [B[3], B[7]]; o.fores = [B[4], B[8]]; o.held = '';
  [-1, 1].forEach((z, i) => { o.legs[i].position.set(0, HIP, z * hip); o.shins[i].position.y = KNEE - HIP; o.legs[i].add(o.shins[i]); o.add(o.legs[i]); o.arms[i].position.set(0, SHOULDER, z * shoulder); o.fores[i].position.y = ELBOW - SHOULDER; o.arms[i].add(o.fores[i]); o.torso.add(o.arms[i]); });
  const key = hip + ',' + shoulder; let I = inverse.get(key); if (!I) { const at = [[0, 0], [HIP, -hip], [KNEE, -hip], [SHOULDER, -shoulder], [ELBOW, -shoulder], [HIP, hip], [KNEE, hip], [SHOULDER, shoulder], [ELBOW, shoulder]]; inverse.set(key, I = at.map(([y, z]) => new THREE.Matrix4().makeTranslation(0, -y, -z))); }
  const sk = new THREE.Skeleton(B, I); for (const [g, m, cast] of skins) { const q = new THREE.SkinnedMesh(g, m); q.bind(sk, EYE4); q.boundingSphere = BALL; q.castShadow = cast; o.add(q); }
  o.hand = new THREE.Group(); o.hand.position.y = -0.3; o.fores[1].add(o.hand); return o;
}
const soft = (t: number) => { const q = Math.min(1, Math.max(0, t)); return q * q * (3 - 2 * q); };
/** Points above the joint follow the first bone, points below it the second one, with a soft bend between. */
const joint = (a: number, y0: number, r: number) => (_x: number, y: number): [number, number, number] => [a, a + 1, soft((y0 + r - y) / (2 * r))];
const rigid = (a: number) => (): [number, number, number] => [a, a, 0];
/** Skirts and coat tails are pulled along by the legs. */
const skirt = (_x: number, y: number, z: number): [number, number, number] => [0, z < 0 ? 1 : 5, soft((0.86 - y) / 0.4) * 0.6 * soft(Math.abs(z) / 0.12)];

function head(b: Bag, L: Look): void {
  const y = 1.7, s = L.skin, h = L.hair, iris = ['#4a2f1c', '#2f5a3f', '#2f4f7a', '#3a2a20'][(L.hair.charCodeAt(2) + L.skin.charCodeAt(3)) % 4]; b.limb([[1.42, 0.085, 0.09], [1.5, 0.07, 0.072, 0.005], [1.62, 0.068, 0.07, 0.01]], dim(s, 0.8), 12);
  b.ball(0, y + 0.012, 0, 0.176, 0.2, 0.163, s, 18); b.ball(0.045, y - 0.1, 0, 0.122, 0.105, 0.118, s, 14); b.ball(0.1, y - 0.166, 0, 0.045, 0.034, 0.055, s, 10);
  b.tube([0.168, y + 0.035, 0], [0.194, y - 0.03, 0], 0.015, mix(s, '#ffffff', 0.08), 0.024, 8); b.ball(0.19, y - 0.038, 0, 0.022, 0.021, 0.026, mix(s, '#d9705a', 0.12), 9);
  for (const z of [-1, 1]) {
    b.ball(-0.005, y - 0.015, z * 0.165, 0.036, 0.052, 0.02, dim(s, 0.94), 10); b.ball(0.004, y - 0.012, z * 0.179, 0.02, 0.032, 0.01, dim(s, 0.68), 7);
    b.ball(0.143, y + 0.022, z * 0.063, 0.03, 0.031, 0.034, '#fbfbff', 11); b.ball(0.166, y + 0.02, z * 0.061, 0.011, 0.019, 0.019, iris, 10); b.ball(0.1725, y + 0.02, z * 0.06, 0.007, 0.0115, 0.0115, '#120e14', 8); b.ball(0.177, y + 0.028, z * 0.055, 0.004, 0.005, 0.005, '#ffffff', 5);
    b.tube([0.172, y + 0.048, z * 0.036], [0.158, y + 0.046, z * 0.094], 0.0075, dim(h === '#e6e6ec' || h === '#eceef4' ? '#8b8f9c' : h, 0.4), 0.005, 5); b.tube([0.172, y + 0.098, z * 0.034], [0.146, y + 0.09, z * 0.106], 0.0125, dim(h, 0.72), 0.008, 6);
    b.ball(0.122, y - 0.058, z * 0.086, 0.036, 0.026, 0.036, mix(s, '#e8705a', 0.1), 10);
  }
  b.tube([0.171, y - 0.1, -0.043], [0.171, y - 0.1, 0.043], 0.008, '#a34d48', 0.008, 6); b.ball(0.166, y - 0.112, 0, 0.014, 0.011, 0.034, mix(s, '#c9564e', 0.5), 7); for (const z of [-1, 1]) b.tube([0.17, y - 0.1, z * 0.04], [0.155, y - 0.08, z * 0.064], 0.007, '#8f3b38', 0.004, 5);
  if (L.beard) { b.ball(0.028, y - 0.115, 0, 0.144, 0.118, 0.146, (k, i) => dim(h, 0.86 + ((k + i) % 3) * 0.08), 18); b.ball(0.166, y - 0.103, 0, 0.018, 0.013, 0.036, '#a34d48', 7); for (const z of [-1, 1]) b.tube([0.186, y - 0.07, z * 0.008], [0.15, y - 0.09, z * 0.066], 0.014, h, 0.008, 6); }
  if (L.glasses) for (const z of [-1, 1]) { b.at(0.187, y + 0.02, z * 0.066, Math.PI / 2, () => b.hoop(0, 0, 0, 0.044, 0.008, '#20263c', 14, 'z')); b.tube([0.186, y + 0.03, z * 0.108], [0.0, y + 0.03, z * 0.172], 0.007, '#20263c', 0.007, 5); } if (L.glasses) b.tube([0.194, y + 0.026, -0.024], [0.194, y + 0.026, 0.024], 0.007, '#20263c', 0.007, 5);
  const strand = (k: number, i: number) => dim(h, 0.84 + ((i * 7 + k * 3) % 5) * 0.075), top = (r = 0.19, k = 0.52, up = 0.035, x = -0.02) => b.ball(x, y + up, 0, r, 0.195, r * 0.97, strand, 26, k);
  if (L.style === 'scarf') { b.ball(-0.02, y + 0.03, 0, 0.2, 0.212, 0.192, (a) => (a % 4 ? h : mix(h, '#ffffff', 0.28)), 20, 0.6); b.ball(-0.18, y - 0.03, 0, 0.1, 0.09, 0.1, h, 10); b.tube([-0.2, y - 0.08, 0.03], [-0.25, y - 0.34, 0.07], 0.035, mix(h, '#ffffff', 0.12), 0.02); b.tube([-0.2, y - 0.08, -0.03], [-0.23, y - 0.28, -0.07], 0.032, h, 0.018); return; }
  if (L.style !== 'bald') { top(); b.ball(-0.072, y - 0.005, 0, 0.13, 0.165, 0.162, strand, 20); for (const z of [-1, 1]) b.ball(0.05, y + 0.03, z * 0.153, 0.036, 0.07, 0.018, h, 8); }
  if (L.hat && L.hat !== 'kippah') { /* the hat covers the fringe */ } else if (L.style === 'short') for (let k = 0; k < 6; k++) b.ball(0.1 - Math.abs(k - 2.5) * 0.013, y + 0.137 + (k % 2) * 0.014, (k - 2.5) * 0.046, 0.066, 0.04, 0.034, strand(k, k), 8); if (L.style === 'side') { for (let k = 0; k < 6; k++) b.ball(0.085 - k * 0.008, y + 0.135 + k * 0.012, 0.115 - k * 0.042, 0.088, 0.044, 0.04, strand(k, k + 1), 9); b.ball(-0.02, y + 0.18, -0.03, 0.12, 0.05, 0.1, h, 12); }
  if (L.style === 'long') { b.hull([{ x: -0.215, w: 0.2, y0: y - 0.35, y1: y + 0.1, r: 0.08 }, { x: -0.11, w: 0.345, y0: y - 0.37, y1: y + 0.12, r: 0.1 }, { x: 0.0, w: 0.36, y0: y - 0.24, y1: y + 0.1, r: 0.08 }], (_, i) => dim(h, 0.88 + (i % 3) * 0.08), 0.4, 5); for (let k = 0; k < 4; k++) b.ball(0.095 - k * 0.012, y + 0.135 + k * 0.01, 0.09 - k * 0.05, 0.075, 0.04, 0.045, strand(k, k), 8); }
  if (L.style === 'bun') { b.ball(-0.12, y + 0.205, 0, 0.092, 0.088, 0.092, strand, 14); b.hoop(-0.1, y + 0.145, 0, 0.055, 0.02, '#ff8a5c', 12); } if (L.style === 'pony') { b.ball(-0.2, y + 0.06, 0, 0.06, 0.06, 0.06, h, 10); b.limb([[y - 0.27, 0.012, 0.014, -0.34], [y - 0.16, 0.045, 0.05, -0.33], [y - 0.04, 0.056, 0.06, -0.28], [y + 0.06, 0.036, 0.04, -0.215]], strand, 10); b.hoop(-0.215, y + 0.055, 0, 0.034, 0.014, '#ffd23d', 10); }
  if (L.style === 'curly' && (!L.hat || L.hat === 'kippah')) for (let k = 0; k < 20; k++) { const a = k * 2.4, q = 0.03 + (k / 20) * 0.165; b.ball(-0.035 + Math.cos(a) * q * 1.02, y + 0.215 - q * q * 5.2, Math.sin(a) * q * 1.04, 0.058, 0.056, 0.058, strand(k, k), 8); }
  const c = L.hatCol ?? '#e8493f';
  if (L.hat === 'cap') { b.ball(-0.015, y + 0.055, 0, 0.2, 0.192, 0.194, (_, i) => (i % 4 === 0 ? dim(c, 0.8) : i < 7 || i > 17 ? c : dim(c, 0.9)), 24, 0.5); b.hoop(-0.013, y + 0.058, 0, 0.19, 0.012, dim(c, 0.6), 20); b.hull([{ x: 0.12, w: 0.28, y0: y + 0.05, y1: y + 0.074, r: 0.01 }, { x: 0.22, w: 0.27, y0: y + 0.042, y1: y + 0.066, r: 0.01 }, { x: 0.29, w: 0.2, y0: y + 0.03, y1: y + 0.052, r: 0.008 }, { x: 0.325, w: 0.1, y0: y + 0.024, y1: y + 0.04, r: 0.006 }], dim(c, 0.72)); b.ball(-0.015, y + 0.247, 0, 0.022, 0.014, 0.022, '#ffffff', 7); b.ball(0.166, y + 0.13, 0, 0.014, 0.036, 0.042, '#ffffff', 9); }
  if (L.hat === 'beanie') { b.ball(-0.02, y + 0.04, 0, 0.2, 0.222, 0.194, (_, i) => (i % 2 ? c : dim(c, 0.84)), 28, 0.52); b.hoop(-0.02, y + 0.045, 0, 0.182, 0.034, dim(c, 0.7), 20); b.ball(-0.02, y + 0.275, 0, 0.055, 0.055, 0.055, '#ffffff', 10); }
  if (L.hat === 'kippah') b.ball(-0.045, y + 0.1, 0, 0.134, 0.136, 0.134, (k) => (k % 2 ? c : mix(c, '#ffffff', 0.35)), 18, 0.42);
  if (L.hat === 'hard') { b.ball(0, y + 0.05, 0, 0.214, 0.206, 0.204, c, 20, 0.5); b.hoop(0.012, y + 0.06, 0, 0.216, 0.014, dim(c, 0.85), 20); for (const z of [-0.07, 0, 0.07]) b.hull([{ x: -0.16, w: 0.028, y0: y + 0.17, y1: y + 0.2, r: 0.01 }, { x: 0, w: 0.032, y0: y + 0.235 - Math.abs(z) * 0.2, y1: y + 0.27 - Math.abs(z) * 0.2, r: 0.01 }, { x: 0.16, w: 0.028, y0: y + 0.17, y1: y + 0.2, r: 0.01 }], mix(c, '#ffffff', 0.28)); }
  if (L.hat === 'captain') { b.ball(-0.01, y + 0.155, 0, 0.22, 0.075, 0.215, '#f4f6ff', 20); b.cyl(-0.01, y + 0.06, 0, 0.188, 0.075, '#1d2b52'); b.hoop(-0.01, y + 0.07, 0, 0.19, 0.008, '#ffd23d', 20); b.hull([{ x: 0.13, w: 0.26, y0: y + 0.058, y1: y + 0.074, r: 0.006 }, { x: 0.24, w: 0.17, y0: y + 0.036, y1: y + 0.05, r: 0.006 }], '#10131f'); b.ball(0.186, y + 0.122, 0, 0.015, 0.032, 0.032, '#ffd23d', 9); }
  if (L.hat === 'helmet') { b.ball(0, y + 0.01, 0, 0.228, 0.238, 0.218, (k, i) => (i % 22 < 2 || i > 19 ? '#ffffff' : k < 3 ? dim(c, 0.7) : c), 22, 0.72); b.ball(0.062, y + 0.018, 0, 0.182, 0.094, 0.188, '#182038', 18); b.ball(0.15, y + 0.05, 0.05, 0.09, 0.02, 0.06, '#5f7fc0', 9); }
  if (L.phones) { const A = (t: number) => [0, y + 0.01 + Math.sin(t) * 0.222, Math.cos(t) * 0.197]; for (let k = 0; k < 10; k++) b.tube(A(k / 10 * Math.PI), A((k + 1) / 10 * Math.PI), 0.018, '#f2f4fa', 0.018, 7); for (const z of [-1, 1]) { b.ball(0, y - 0.01, z * 0.187, 0.064, 0.072, 0.036, '#ffd23d', 14); b.ball(0, y - 0.01, z * 0.215, 0.034, 0.038, 0.014, '#2a2f45', 10); } }
}
const bodies = new Map<string, THREE.BufferGeometry>();
const slimOf = (L: Look) => L.wear === 'dress' || L.style === 'long' || L.style === 'pony' || L.style === 'bun' || L.style === 'scarf';
function bodyGeo(L: Look, hi = false): THREE.BufferGeometry {
  const key = JSON.stringify({ ...L, umbrella: 0 }), got = bodies.get(key); if (got) return got;
  Bag.fine = hi ? 0.92 : 0.64; const b = new Bag(), t = L.top, u = L.top2, dress = L.wear === 'dress', coat = L.wear === 'coat', slim = slimOf(L), S = slim ? 0.188 : 0.22, m = slim ? 0.87 : 1;
  // folds of cloth: every second side a little darker, more at the waist
  const cloth2 = (c: string) => (k: number, i: number) => dim(c, 1 - ((i * 5 + k * 3) % 7 === 0 ? 0.1 : 0) - (k === 1 ? 0.07 : 0));
  b.ao = (x, y, z, ny) => (y > 1.56 ? (ny < -0.35 ? 0.86 : 1) : (ny < -0.3 ? 0.68 : 1) * (y > 1.4 && Math.hypot(x, z) < 0.13 ? 0.78 : 1) * (0.72 + 0.28 * soft(y / 0.75)) * (Math.abs(z) < 0.045 && y < 0.88 && y > 0.12 ? 0.72 : 1));
  b.bone = rigid(0);
  b.loft([{ y: 0.83, l: 0.2, w: 0.3, r: 0.1 }, { y: 0.9, l: 0.262, w: 0.36 * (slim ? 1 : 0.98), r: 0.13 }, { y: 1.0, l: 0.25, w: 0.35 * m, r: 0.12 }, { y: 1.08, l: 0.236, w: 0.345 * m, r: 0.118 }, { y: 1.18, l: 0.268, w: 0.4 * m, r: 0.134 }, { y: 1.29, l: slim ? 0.292 : 0.298, w: 0.45 * m, r: 0.145 }, { y: 1.385, l: 0.268, w: 0.5 * m, r: 0.13 }, { y: 1.445, l: 0.212, w: 0.45 * m, r: 0.105 }, { y: 1.485, l: 0.16, w: 0.25, r: 0.08 }, { y: 1.51, l: 0.13, w: 0.16, r: 0.065 }], dress || coat ? t : [L.legs, L.legs, t, dim(t, 0.94), t, t, t, t, t], t, 5);
  if (!dress && !coat) { b.loft([{ y: 0.955, l: 0.264, w: 0.366, r: 0.13 }, { y: 0.992, l: 0.262, w: 0.362, r: 0.13 }], '#2a2230', undefined, 5); b.box(0.128, 0.957, 0, 0.018, 0.034, 0.05, '#d8c27a'); }
  if (L.wear !== 'shirt' && !dress && !coat) b.loft([{ y: 0.975, l: 0.27, w: 0.372, r: 0.132 }, { y: 1.02, l: 0.274, w: 0.374 * (slim ? 0.94 : 1), r: 0.134 }], dim(L.wear === 'vest' ? u : t, 0.74), undefined, 5);
  if (L.wear === 'jacket' || coat) { b.hull([{ x: 0.1, w: 0.1, y0: 1.0, y1: 1.47, r: 0.03 }, { x: 0.153, w: 0.085, y0: 1.02, y1: 1.4, r: 0.03 }], u); for (const z of [-1, 1]) { b.at(0, 0, z * 0.057, 0, () => b.box(0.152, 1.0, 0, 0.014, 0.4, 0.016, dim(t, 0.62))); } for (const z of [-1, 1]) { b.at(0.128, 1.05, z * 0.125, z * 0.35, () => { b.box(0, 0, 0, 0.02, 0.085, 0.085, dim(t, 0.86)); b.box(0.004, 0.075, 0, 0.02, 0.014, 0.09, dim(t, 0.62)); }); b.tube([0.02, 1.47, z * 0.09], [0.115, 1.41, z * 0.05], 0.032, dim(t, 0.8), 0.018, 8); } b.hoop(-0.01, 1.48, 0, 0.094, 0.034, dim(t, 0.8), 16); }
  if (L.wear === 'jacket' && !L.bag) b.loft([{ y: 1.25, l: 0.302, w: 0.445 * m, r: 0.146 }, { y: 1.285, l: 0.305, w: 0.456 * m, r: 0.147 }], u, undefined, 5);
  if (L.wear === 'hoodie') { b.ball(-0.115, 1.455, 0, 0.115, 0.085, 0.16, (k, i) => dim(t, 0.74 + ((k + i) % 2) * 0.05), 14); b.hoop(0.01, 1.475, 0, 0.1, 0.03, dim(t, 0.84), 16); b.hull([{ x: 0.1, w: 0.26, y0: 1.03, y1: 1.14, r: 0.02 }, { x: 0.147, w: 0.2, y0: 1.035, y1: 1.135, r: 0.02 }], dim(t, 0.82)); for (const z of [-1, 1]) { b.tube([0.13, 1.43, z * 0.045], [0.158, 1.28, z * 0.05], 0.008, '#ffffff', 0.008, 6); b.ball(0.159, 1.27, z * 0.05, 0.011, 0.014, 0.011, '#d8dcea', 6); } b.ball(0.147, 1.24, 0, 0.01, 0.05, 0.05, u, 14); }
  if (L.wear === 'shirt') { b.hoop(0, 1.49, 0, 0.082, 0.02, u, 16); b.loft([{ y: 1.19, l: 0.278, w: 0.41 * m, r: 0.138 }, { y: 1.265, l: 0.3, w: 0.444 * m, r: 0.146 }], u, undefined, 5); b.loft([{ y: 0.94, l: 0.268, w: 0.368, r: 0.132 }, { y: 0.965, l: 0.27, w: 0.37, r: 0.132 }], dim(t, 0.8), undefined, 5); }
  if (L.wear === 'vest') { b.loft([{ y: 1.0, l: 0.272, w: 0.376, r: 0.134 }, { y: 1.18, l: 0.29, w: 0.424 * m, r: 0.142 }, { y: 1.29, l: 0.32, w: 0.47 * m, r: 0.15 }, { y: 1.4, l: 0.28, w: 0.45 * m, r: 0.132 }, { y: 1.45, l: 0.2, w: 0.33, r: 0.09 }], u, undefined, 5); for (const [y, l, w] of [[1.07, 0.284, 0.4], [1.225, 0.308, 0.446]]) b.loft([{ y, l, w: w * m, r: 0.142 }, { y: y + 0.045, l: l + 0.004, w: (w + 0.008) * m, r: 0.144 }], '#f4f7ff', undefined, 5); b.box(0.15, 1.02, 0, 0.014, 0.4, 0.012, dim(u, 0.6)); }
  if (dress) { b.bone = skirt; b.loft([{ y: 0.42, l: 0.5, w: 0.56, r: 0.25 }, { y: 0.455, l: 0.49, w: 0.55, r: 0.245 }, { y: 0.6, l: 0.425, w: 0.49, r: 0.21 }, { y: 0.78, l: 0.345, w: 0.42, r: 0.17 }, { y: 0.92, l: 0.28, w: 0.37, r: 0.14 }, { y: 1.02, l: 0.256, w: 0.318, r: 0.126 }], [u, dim(t, 0.94), t, t, t], t, 6); b.bone = rigid(0); b.hoop(0, 1.03, 0, 0.136, 0.022, u, 18); b.hoop(0.0, 1.488, 0, 0.082, 0.014, u, 14); }
  if (coat) { b.bone = skirt; b.loft([{ y: 0.5, l: 0.385, w: 0.47, r: 0.17 }, { y: 0.7, l: 0.34, w: 0.435, r: 0.16 }, { y: 0.88, l: 0.29, w: 0.39, r: 0.145 }, { y: 1.0, l: 0.268, w: 0.365 * m, r: 0.135 }], [dim(t, 0.9), t, t], t, 6); b.bone = rigid(0); b.loft([{ y: 1.02, l: 0.264, w: 0.36 * m, r: 0.132 }, { y: 1.06, l: 0.262, w: 0.358 * m, r: 0.13 }], dim(t, 0.62), undefined, 5); for (const y of [1.12, 1.22, 1.32]) b.ball(0.152 + (y > 1.2 ? 0.006 : -0.008), y, 0.03, 0.008, 0.012, 0.012, '#ffd98a', 7); }
  head(b, L);
  if (L.bag === 'courier') { // the big cube bag with a reflective band and the city arrow
    b.hull([{ x: -0.56, w: 0.44, y0: 0.93, y1: 1.5, r: 0.05 }, { x: -0.54, w: 0.5, y0: 0.89, y1: 1.54, r: 0.06 }, { x: -0.18, w: 0.5, y0: 0.89, y1: 1.54, r: 0.06 }, { x: -0.145, w: 0.44, y0: 0.93, y1: 1.5, r: 0.05 }], (k, i) => (i === 3 && k === 1 ? '#4f79e0' : '#2f56b8')); b.box(-0.36, 1.12, 0, 0.44, 0.05, 0.512, '#f4f7ff'); b.box(-0.36, 1.2, 0, 0.44, 0.02, 0.512, '#ffd23d'); for (const z of [-1, 1]) { b.box(-0.36, 1.505, z * 0.246, 0.36, 0.012, 0.02, '#1d2b52'); b.box(-0.55, 0.95, z * 0.19, 0.03, 0.09, 0.05, '#ff5548'); } b.box(-0.565, 1.25, 0, 0.012, 0.2, 0.3, '#e9eefc'); b.at(-0.573, 1.35, 0, 0, () => { b.tri([0, -0.05, -0.07], [0, -0.05, 0.07], [0, 0.07, 0], '#ff9a2e'); });
    b.at(-0.36, 1.547, 0, 0, () => { b.tri([-0.06, 0, 0.15], [0.14, 0, 0], [-0.0, 0, 0], '#ffd23d'); b.tri([0, 0, 0], [0.14, 0, 0], [-0.06, 0, -0.15], '#ffb52e'); }); for (const z of [-1, 1]) { b.tube([-0.12, 1.5, z * 0.15], [0.1, 1.46, z * 0.15], 0.024, '#1d2b52'); b.tube([0.1, 1.46, z * 0.15], [0.158, 1.3, z * 0.145], 0.024, '#1d2b52'); b.tube([0.158, 1.3, z * 0.145], [0.13, 1.06, z * 0.15], 0.022, '#1d2b52'); b.box(0.158, 1.24, z * 0.146, 0.026, 0.04, 0.056, '#ffd23d'); }
  }
  if (L.bag === 'school') { b.hull([{ x: -0.36, w: 0.26, y0: 1.0, y1: 1.38, r: 0.08 }, { x: -0.13, w: 0.34, y0: 0.96, y1: 1.44, r: 0.1 }], u, 0.6, 5); b.hull([{ x: -0.4, w: 0.18, y0: 1.03, y1: 1.18, r: 0.03 }, { x: -0.33, w: 0.24, y0: 1.02, y1: 1.2, r: 0.04 }], dim(u, 0.75)); for (const z of [-1, 1]) { b.tube([-0.12, 1.45, z * 0.13], [0.11, 1.43, z * 0.13], 0.02, dim(u, 0.6)); b.tube([0.11, 1.43, z * 0.13], [0.13, 1.08, z * 0.14], 0.018, dim(u, 0.6)); } }
  if (L.bag === 'side') { b.tube([0.0, 1.47, 0.12], [0.155, 1.25, 0.0], 0.016, '#5b3a28'); b.tube([0.155, 1.25, 0], [0.04, 0.98, -0.2], 0.016, '#5b3a28'); b.hull([{ x: -0.13, w: 0.52, y0: 0.82, y1: 1.02, r: 0.03 }, { x: 0.13, w: 0.52, y0: 0.82, y1: 1.02, r: 0.03 }].map((q) => ({ ...q, w: 0.09 })), '#7a4d33'); }
  const sleeve = L.wear === 'vest' ? '#dfe5f5' : t, bare = L.wear === 'shirt', leg = dress ? mix(L.skin, '#3a2a30', 0.45) : L.legs, fine = slim ? 0.9 : 1;
  [-1, 1].forEach((z, i) => {
    const A = 3 + i * 4, G = 1 + i * 4, skin = L.skin, hand = -0.555;
    b.bone = joint(A, ELBOW, 0.06); b.at(0, SHOULDER, z * S, 0, () => {
      const E = (y: number, r: number, q = r) => [y, r * fine, q * fine, 0.004 + (y < -0.29 ? (-0.29 - y) * 0.05 : 0), z * (0.012 + -y * 0.05)];
      if (bare) { b.limb([E(0.052, 0.018), E(0.036, 0.046), E(-0.004, 0.071, 0.064), E(-0.08, 0.077, 0.072), E(-0.19, 0.074, 0.07), E(-0.2, 0.06)], (k) => (k === 3 ? dim(sleeve, 0.8) : sleeve), 14); b.limb([E(-0.15, 0.054), E(-0.24, 0.048), E(-0.29, 0.047), E(-0.36, 0.047), E(-0.47, 0.034), E(-0.52, 0.03)], skin, 12); if (z < 0) b.hoop(0.012, -0.475, z * 0.036, 0.034, 0.011, '#20263c', 12); }
      else { b.limb([E(0.052, 0.018), E(0.036, 0.046), E(-0.004, 0.071, 0.064), E(-0.08, 0.073, 0.068), E(-0.19, 0.063), E(-0.25, 0.062), E(-0.285, 0.056), E(-0.32, 0.061), E(-0.4, 0.055), E(-0.47, 0.049)], cloth2(sleeve), 14); b.limb([E(-0.462, 0.053), E(-0.475, 0.056), E(-0.5, 0.054), E(-0.505, 0.03)], dim(sleeve, 0.7), 14); }
      const hx = 0.016, hz = z * 0.036; b.ball(hx, hand + 0.018, hz, 0.036, 0.048, 0.024, skin, 12); b.ball(hx + 0.004, hand - 0.035, hz - z * 0.004, 0.03, 0.036, 0.02, dim(skin, 0.95), 10); b.tube([hx + 0.028, hand + 0.03, hz - z * 0.008], [hx + 0.05, hand - 0.018, hz - z * 0.02], 0.014, skin, 0.011, 7);
    });
    b.bone = joint(G, KNEE, 0.075); b.at(0, HIP, z * 0.1, 0, () => { const F = (y: number, r: number, q = r, x = 0) => [y, r * (slim ? 0.93 : 1), q * (slim ? 0.93 : 1), x, 0]; if (dress) { b.limb([F(-0.2, 0.07), F(-0.42, 0.056), F(-0.5, 0.054), F(-0.6, 0.056, 0.054, -0.012), F(-0.74, 0.042, 0.04, -0.008), F(-0.85, 0.036)], leg, 12); } else { b.limb([F(0.03, 0.09), F(-0.05, 0.1, 0.094), F(-0.2, 0.092, 0.087), F(-0.38, 0.077, 0.074), F(-0.46, 0.072, 0.069, 0.004), F(-0.5, 0.068, 0.066, 0.004), F(-0.55, 0.07, 0.067), F(-0.68, 0.066, 0.061, -0.006), F(-0.79, 0.058, 0.055), F(-0.83, 0.064, 0.06), F(-0.842, 0.05)], cloth2(leg), 14); b.box(-0.085, -0.13, z * 0.01, 0.02, 0.09, 0.075, dim(leg, 0.8)); } });
    b.bone = rigid(G + 1); b.at(0, 0, z * 0.1, 0, () => { b.hull([{ x: -0.085, w: 0.08, y0: 0.0, y1: 0.1, r: 0.03 }, { x: -0.055, w: 0.108, y0: 0.0, y1: 0.125, r: 0.04 }, { x: 0.03, w: 0.112, y0: 0.0, y1: 0.115, r: 0.04 }, { x: 0.1, w: 0.118, y0: 0.0, y1: 0.075, r: 0.03 }, { x: 0.165, w: 0.11, y0: 0.0, y1: 0.058, r: 0.026 }, { x: 0.195, w: 0.06, y0: 0.004, y1: 0.04, r: 0.016 }], L.shoe, 0.3, 4); b.hull([{ x: -0.095, w: 0.08, y0: -0.026, y1: 0.012, r: 0.012 }, { x: -0.06, w: 0.12, y0: -0.026, y1: 0.012, r: 0.012 }, { x: 0.14, w: 0.13, y0: -0.026, y1: 0.012, r: 0.012 }, { x: 0.205, w: 0.07, y0: -0.018, y1: 0.012, r: 0.012 }], L.shoe === '#f4f6fb' || L.shoe === '#e9edf6' ? '#ff8a4a' : '#eef1f8', 0.5, 4); for (const x of [0.04, 0.07, 0.1]) b.box(x, 0.105 - (x - 0.04) * 0.7, 0, 0.012, 0.012, 0.055, '#dfe4f2'); });
  });
  Bag.fine = 1; const g = b.geo(); bodies.set(key, g); return g;
}
export function person(L: Look, scale = 1.15, hi = false): Person {
  const S = slimOf(L) ? 0.188 : 0.22, p = rig([[bodyGeo(L, hi), cloth, true]], 0.1, S);
  if (L.umbrella) { const c = L.umbrella; let g = brollies.get(c); if (!g) { const m = new Bag(); m.tube([0.2, 1.3, 0.24], [0.12, 2.35, 0.1], 0.013, '#dfe4f2'); m.ball(0.12, 2.12, 0.1, 0.72, 0.34, 0.72, (_, i) => (i % 2 ? c : mix(c, '#ffffff', 0.22)), 16, 0.42); m.tube([0.12, 2.44, 0.1], [0.12, 2.54, 0.1], 0.018, '#dfe4f2'); for (let k = 0; k < 8; k++) { const a = k * 0.785; m.tube([0.12, 2.42, 0.1], [0.12 + Math.cos(a) * 0.69, 2.2, 0.1 + Math.sin(a) * 0.69], 0.008, '#dfe4f2', 0.006, 4); } brollies.set(c, g = m.geo()); } const q = new THREE.Mesh(g, umb); q.castShadow = true; p.torso.add(q); }
  p.scale.setScalar(scale); return p;
}
const brollies = new Map<string, THREE.BufferGeometry>();
const umb = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide });
const SKIN = ['#f0c19c', '#e2ab84', '#c98d62', '#a8714a', '#7d4f33'], HAIR = ['#1f1714', '#3b2519', '#6b3b22', '#a8652f', '#d0a05a', '#8b8f9c', '#e6e6ec'], TOP = ['#e8604c', '#3f8fd6', '#59b37a', '#d66aa2', '#e9b93a', '#8d74d8', '#e9edf6', '#2f3b63', '#c2703d', '#39a5a5'], PANTS = ['#2b355e', '#1f2438', '#5a4a3f', '#6b7288', '#3f4a3c', '#8a7a62'], SHOE = ['#e9edf6', '#2a2c3a', '#c9473c', '#5a3b28', '#3f8fd6'];
export function passerLook(): Look {
  const w = Math.random() < 0.48, r = Math.random; const style: Hair = w ? pick(['long', 'pony', 'bun', 'curly', 'scarf', 'long'] as const) : pick(['short', 'side', 'short', 'curly', 'bald'] as const), hat: Hat = style === 'scarf' ? '' : w ? (r() < 0.12 ? 'beanie' : '') : pick(['', '', 'cap', 'kippah', 'kippah', 'beanie', ''] as const), top = pick(TOP);
  return { skin: pick(SKIN), hair: style === 'scarf' ? pick(TOP) : pick(HAIR), style, wear: w ? pick(['dress', 'jacket', 'hoodie', 'coat', 'shirt'] as const) : pick(['jacket', 'hoodie', 'shirt', 'coat', 'vest'] as const), top, top2: pick(TOP.filter((c) => c !== top)), legs: pick(PANTS), shoe: pick(SHOE), hat, hatCol: pick(TOP), beard: !w && r() < 0.35, glasses: r() < 0.22, phones: r() < 0.12 && !hat, bag: pick(['', '', 'school', 'side'] as const), umbrella: r() < 0.28 ? pick(TOP) : undefined };
}
/** A crowd is made of a few looks that are ready before the game starts, so nobody is built while you play. */
const crowd: Look[] = [], riders: Look[] = [];
export const PASSERS = 18;
export function castOf(i: number): Look { while (crowd.length <= i) { const L = passerLook(); L.umbrella = undefined; crowd.push(L); } return crowd[i]; }
export function riderOf(i: number): Look { while (riders.length <= i) riders.push({ ...passerLook(), hat: 'helmet', umbrella: undefined, wear: 'jacket' }); return riders[i]; }
export const passer = (): Person => person({ ...castOf(Math.floor(Math.random() * PASSERS)), umbrella: Math.random() < 0.26 ? pick(TOP) : undefined });
export const HERO: Record<0 | 1, Look> = {
  0: { skin: '#e2ab84', hair: '#2a1d18', style: 'short', wear: 'jacket', top: '#ff9a2e', top2: '#f4f7ff', legs: '#27335f', shoe: '#f4f6fb', hat: 'cap', hatCol: '#e8493f', bag: 'courier' },
  1: { skin: '#e2ab84', hair: '#6b3b22', style: 'pony', wear: 'jacket', top: '#ff7a3d', top2: '#f4f7ff', legs: '#2d3560', shoe: '#f4f6fb', phones: true, bag: 'courier' },
};
export const hero = (look: 0 | 1): Person => person(HERO[look], 1.22, true);
/** Parcel raiders: hoods, dark clothes and one loud colour. Four looks, so they are built once. */
let raid = 0;
export const raiderLook = (): Look => { const i = raid++ % 4; return { skin: ['#e2ab84', '#a8714a', '#c98d62', '#d79c70'][i], hair: '#1f1a20', style: i % 2 ? 'scarf' : 'short', wear: i % 2 ? 'jacket' : 'hoodie', top: '#23263a', top2: ['#ff7a3a', '#c94fff', '#3affb0', '#ff4a6a'][i], legs: '#191c2c', shoe: ['#ff7a3a', '#c94fff', '#3affb0', '#ff4a6a'][i], hat: i % 2 ? '' : 'beanie', hatCol: '#14162a', glasses: true, bag: 'side' }; };
export const CAST: Record<string, Look> = {
  yona: { skin: '#e8bd98', hair: '#eceef4', style: 'short', wear: 'vest', top: '#6d8f5a', top2: '#5c7d4b', legs: '#5a4a3f', shoe: '#5a3b28', hat: 'cap', hatCol: '#7d5a3a', beard: true }, shiraz: { skin: '#c98d62', hair: '#1f1a20', style: 'long', wear: 'coat', top: '#24407e', top2: '#f4f7ff', legs: '#1f2438', shoe: '#2a2c3a', hat: 'captain' },
  amit: { skin: '#e2ab84', hair: '#c9763a', style: 'side', wear: 'hoodie', top: '#8a5be0', top2: '#ffd23d', legs: '#2b355e', shoe: '#e9edf6', glasses: true }, levia: { skin: '#a8714a', hair: '#241812', style: 'curly', wear: 'jacket', top: '#b8433a', top2: '#2a2c3a', legs: '#1f2438', shoe: '#2a2c3a' },
  rami: { skin: '#d79c70', hair: '#332a2a', style: 'short', wear: 'shirt', top: '#3a7a9a', top2: '#2c5f7a', legs: '#2b355e', shoe: '#5a3b28', hat: 'cap', hatCol: '#26506a', beard: true }, smith: { skin: '#c98d62', hair: '#2a1d18', style: 'bald', wear: 'vest', top: '#e08a2e', top2: '#e08a2e', legs: '#3b4158', shoe: '#5a3b28', hat: 'hard', hatCol: '#ffd23d', beard: true },
};

/** Walking machines: a rogue bot, a city warden and a heavy warden. */
export type BotKind = 'bot' | 'cop' | 'heavy';
export const BOT_COL: Record<BotKind, string> = { bot: '#ff4a5e', cop: '#4fb0ff', heavy: '#ffa030' };
const botCache = new Map<string, THREE.BufferGeometry[]>();
export function robot(k: BotKind): Person {
  let G = botCache.get(k); const c = BOT_COL[k], A = { bot: '#5a2a38', cop: '#e8edfa', heavy: '#39415f' }[k], B = { bot: '#2a1c2c', cop: '#2c4378', heavy: '#1f2540' }[k], J = '#171b2c', fat = k === 'heavy' ? 1.3 : 1;
  if (!G) {
    const b = new Bag(), g = new Bag(); b.bone = g.bone = rigid(0); b.ao = (_x, y, _z, ny) => (ny < -0.3 ? 0.6 : 1) * (0.7 + 0.3 * soft(y / 0.8));
    b.loft([{ y: 0.86, l: 0.24, w: 0.32 * fat, r: 0.1 }, { y: 0.98, l: 0.26, w: 0.34 * fat, r: 0.1 }], J); b.loft([{ y: 0.98, l: 0.26 * fat, w: 0.34 * fat, r: 0.1 }, { y: 1.1, l: 0.36 * fat, w: 0.5 * fat, r: 0.14 }, { y: 1.36, l: 0.4 * fat, w: 0.62 * fat, r: 0.16 }, { y: 1.48, l: 0.26, w: 0.44 * fat, r: 0.12 }], [B, A, A], B);
    b.hull([{ x: 0.17 * fat, w: 0.3, y0: 1.12, y1: 1.38, r: 0.04 }, { x: 0.215 * fat, w: 0.26, y0: 1.15, y1: 1.35, r: 0.04 }], B); g.box(0.218 * fat, 1.215, 0, 0.012, 0.07, 0.16, c); b.hull([{ x: -0.3 * fat, w: 0.28 * fat, y0: 1.08, y1: 1.4, r: 0.06 }, { x: -0.14, w: 0.36 * fat, y0: 1.06, y1: 1.44, r: 0.06 }], B); for (const z of [-1, 1]) g.box(-0.3 * fat, 1.14, z * 0.08, 0.02, 0.18, 0.03, c);
    b.tube([0, 1.46, 0], [0, 1.58, 0], 0.07, J); b.hull([{ x: -0.17, w: 0.2, y0: 1.6, y1: 1.84, r: 0.08 }, { x: -0.06, w: 0.3, y0: 1.55, y1: 1.92, r: 0.1 }, { x: 0.1, w: 0.29, y0: 1.55, y1: 1.89, r: 0.1 }, { x: 0.18, w: 0.22, y0: 1.58, y1: 1.82, r: 0.07 }], A); b.box(0.15, 1.68, 0, 0.07, 0.12, 0.27, '#0c1020'); g.box(0.187, 1.712, 0, 0.012, 0.05, k === 'bot' ? 0.06 : 0.22, c); if (k === 'bot') { g.ball(0.18, 1.735, 0, 0.03, 0.045, 0.045, c, 8); for (const z of [-1, 1]) b.tube([-0.03, 1.88, z * 0.09], [-0.1, 2.06, z * 0.16], 0.022, B, 0.006); } if (k === 'cop') { b.ball(0, 1.84, 0, 0.19, 0.13, 0.18, B, 12, 0.5); b.box(0.17, 1.835, 0, 0.13, 0.02, 0.24, B); g.ball(0, 1.965, 0, 0.05, 0.05, 0.05, c, 8); } if (k === 'heavy') { b.ball(0, 1.8, 0, 0.21, 0.18, 0.2, '#4a5478', 12, 0.5); g.box(0, 1.97, 0, 0.12, 0.05, 0.2, c); }
    const limb = (b0: number, y: number, z: number, f: (b: Bag) => void) => { b.bone = rigid(b0); b.at(0, y, z, 0, () => f(b)); }; [-1, 1].forEach((z, i) => { limb(1 + i * 4, HIP, z * 0.13 * fat, (th) => { th.ball(0, 0, 0, 0.1 * fat, 0.1, 0.1, J, 8); th.tube([0, -0.04, 0], [0, -0.44, 0], 0.1 * fat, A, 0.075, 8); th.ball(0, -0.5, 0, 0.075, 0.075, 0.08, J, 8); }); limb(2 + i * 4, KNEE, z * 0.13 * fat, (si) => { si.tube([0, -0.05, 0], [0, -0.34, 0], 0.08 * fat, A, 0.095, 8); si.hull([{ x: -0.1 * fat, w: 0.13 * fat, y0: -0.44, y1: -0.3, r: 0.03 }, { x: 0.08 * fat, w: 0.17 * fat, y0: -0.44, y1: -0.31, r: 0.03 }, { x: 0.19 * fat, w: 0.14 * fat, y0: -0.44, y1: -0.38, r: 0.02 }], B); si.box(0.07 * fat, -0.2, 0, 0.05, 0.12, 0.06, B); });
    limb(3 + i * 4, SHOULDER, z * 0.36 * fat, (ar) => { ar.ball(0, 0, 0, 0.13 * fat, 0.12, 0.12, A, 10); ar.tube([0, -0.05, 0], [0, -0.28, 0], 0.06, J, 0.05, 8); }); limb(4 + i * 4, ELBOW, z * 0.36 * fat, (fo) => { fo.ball(0, 0, 0, 0.065, 0.065, 0.065, J, 7); fo.tube([0, -0.03, 0], [0, -0.24, 0], 0.075 * fat, A, 0.06, 8); fo.box(0.01, -0.32, 0, 0.08, 0.09, 0.07, J); }); });
    botCache.set(k, G = [b.geo(), g.geo()]);
  }
  const o = rig([[G[0], metal, true], [G[1], lit, false]], 0.13 * fat, 0.36 * fat); o.scale.setScalar(k === 'heavy' ? 1.5 : 1.25); hold(o, k === 'heavy' ? 'flood' : k === 'cop' ? 'burst' : 'signal'); return o;
}
/** The signal tools. They look like network gear, not like guns. */
const toolCache = new Map<string, [THREE.BufferGeometry, THREE.BufferGeometry]>();
export const ARM_COL: Record<string, string> = { signal: '#ffd23d', burst: '#ff9a5c', flood: '#5fe0ff', lsa: '#ff5f7a', spf: '#7dffb0', freeze: '#bfe6ff', echo: '#d29bff' };
export function tool(k: string): THREE.Group {
  let G = toolCache.get(k); if (!G) {
    const b = new Bag(), g = new Bag(), c = ARM_COL[k] ?? '#ffd23d', D = '#2b3352', S = '#c9d2ea'; b.tube([0.02, 0, 0], [-0.03, -0.14, 0], 0.03, '#171b2c');
    if (k === 'signal') { b.hull([{ x: -0.1, w: 0.08, y0: 0, y1: 0.12, r: 0.03 }, { x: 0.22, w: 0.08, y0: 0.01, y1: 0.12, r: 0.03 }], S); b.hoop(0.3, 0.065, 0, 0.001, 0.02, D, 8); for (const r of [0.05, 0.09]) g.at(0.24 + r * 0.8, 0.065, 0, Math.PI / 2, () => g.hoop(0, 0, 0, r, 0.012, c, 12, 'z')); g.box(0.05, 0.12, 0, 0.12, 0.02, 0.04, c); }
    if (k === 'burst') { b.hull([{ x: -0.2, w: 0.09, y0: 0, y1: 0.13, r: 0.03 }, { x: 0.3, w: 0.1, y0: 0, y1: 0.14, r: 0.03 }], D); for (const z of [-1, 0, 1]) { b.tube([0.28, 0.07, z * 0.04], [0.55, 0.07, z * 0.04], 0.018, S); g.ball(0.56, 0.07, z * 0.04, 0.02, 0.02, 0.02, c, 6); } b.box(0.12, -0.12, 0, 0.09, 0.14, 0.05, S); for (let i = 0; i < 4; i++) g.box(-0.1 + i * 0.09, 0.14, 0, 0.04, 0.015, 0.05, c); }
    if (k === 'flood') { b.hull([{ x: -0.22, w: 0.1, y0: -0.02, y1: 0.15, r: 0.04 }, { x: 0.2, w: 0.14, y0: -0.02, y1: 0.17, r: 0.05 }, { x: 0.42, w: 0.3, y0: -0.06, y1: 0.21, r: 0.06 }, { x: 0.46, w: 0.32, y0: -0.07, y1: 0.22, r: 0.06 }], (q) => (q === 2 ? S : D)); g.box(0.465, 0.0, 0, 0.012, 0.15, 0.24, c); b.tube([-0.15, 0.2, 0.0], [0.15, 0.2, 0], 0.05, '#3aa0c8'); }
    if (k === 'lsa') { b.tube([-0.42, 0.13, 0], [0.45, 0.13, 0], 0.1, D, 0.1, 12); for (const x of [-0.42, 0.38]) b.tube([x, 0.13, 0], [x + 0.07, 0.13, 0], 0.125, S, 0.125, 12); g.ball(0.44, 0.13, 0, 0.09, 0.08, 0.08, c, 10); b.box(0.05, 0.22, 0, 0.16, 0.08, 0.04, S); }
    if (k === 'spf') { b.hull([{ x: -0.25, w: 0.08, y0: 0, y1: 0.12, r: 0.03 }, { x: 0.25, w: 0.08, y0: 0.01, y1: 0.12, r: 0.03 }], S); for (const z of [-1, 1]) b.box(0.4, 0.045, z * 0.055, 0.4, 0.04, 0.025, D); for (let i = 0; i < 4; i++) g.box(0.27 + i * 0.09, 0.055, 0, 0.035, 0.03, 0.08, c); g.ball(-0.02, 0.15, 0, 0.05, 0.05, 0.05, c, 8); }
    if (k === 'freeze') { b.hull([{ x: -0.18, w: 0.09, y0: 0, y1: 0.13, r: 0.03 }, { x: 0.2, w: 0.1, y0: 0, y1: 0.13, r: 0.04 }], '#dfeaf8'); b.tube([0.18, 0.065, 0], [0.45, 0.065, 0], 0.035, D, 0.06); g.ball(0.46, 0.065, 0, 0.05, 0.055, 0.055, c, 8); g.tube([-0.12, 0.18, 0], [0.12, 0.18, 0], 0.045, c); }
    if (k === 'echo') { b.hull([{ x: -0.2, w: 0.1, y0: 0, y1: 0.14, r: 0.04 }, { x: 0.16, w: 0.12, y0: -0.01, y1: 0.15, r: 0.05 }], D); b.tube([0.14, 0.07, 0], [0.34, 0.07, 0], 0.07, S, 0.13, 12); g.ball(0.36, 0.07, 0, 0.1, 0.1, 0.1, c, 12); for (const r of [0.1, 0.02]) b.hoop(-r, 0.17, 0, 0.045, 0.014, S, 10); }
    toolCache.set(k, G = [b.geo(), g.geo()]);
  }
  const o = new THREE.Group(); o.add(new THREE.Mesh(G[0], metal), new THREE.Mesh(G[1], lit)); o.rotation.z = -Math.PI / 2; return o;
}
export function hold(p: Person, k: string): void { if (p.held === k) return; p.held = k; p.hand.clear(); if (k) p.hand.add(tool(k)); }
/** Moves the joints. phase = steps taken, amount 0..1 = how fast, aim = holding a tool up. */
export function walkPose(p: Person, phase: number, amount: number, aim = 0, idle = 0): void {
  const s = Math.sin(phase), c = Math.cos(phase), A = amount * 0.85; p.legs[0].rotation.z = s * A; p.legs[1].rotation.z = -s * A; p.shins[0].rotation.z = -Math.max(0, c) * A * 1.25 - 0.04; p.shins[1].rotation.z = -Math.max(0, -c) * A * 1.25 - 0.04;
  p.torso.position.y = Math.abs(c) * 0.055 * amount + Math.sin(idle) * 0.008; p.torso.rotation.x = 0; p.legs[0].rotation.x = p.legs[1].rotation.x = 0; p.torso.rotation.z = -amount * 0.09; p.torso.rotation.y = s * 0.09 * amount;
  p.arms[0].rotation.z = -s * A * 0.9 * (1 - aim) + aim * 1.25; p.arms[0].rotation.x = aim * 0.42 - 0.05; p.arms[1].rotation.z = s * A * 0.9 * (1 - aim) + aim * 1.5; p.arms[1].rotation.x = 0.05 - aim * 0.12; p.fores[0].rotation.z = 0.25 + amount * 0.6 * (1 - aim) + aim * 0.3; p.fores[1].rotation.z = (0.25 + amount * 0.6) * (1 - aim) + aim * 0.05;
}
/** Sitting on a two-wheeler. */
export function ridePose(p: Person): void { p.legs.forEach((l, i) => { l.rotation.z = 1.1; l.rotation.x = i ? -0.25 : 0.25; }); p.shins.forEach((l) => (l.rotation.z = -1.35)); p.arms.forEach((a) => (a.rotation.z = 1.05)); p.fores.forEach((a) => (a.rotation.z = 0.25)); p.torso.rotation.z = -0.22; }
/** Seeing stars. Sitting on the ground, or turning on the spot with soft knees. */
export function dizzyPose(p: Person, t: number, sit: boolean): void {
  const a = t * 5.2, c = Math.cos(a), s = Math.sin(a); p.torso.rotation.set(s * 0.22, 0, c * 0.2 - (sit ? 0.05 : 0)); p.torso.position.y = 0;
  p.legs.forEach((l, i) => l.rotation.set((i ? -1 : 1) * (sit ? 0.32 : 0.1), 0, sit ? 1.42 : Math.sin(a * 0.9 + i * 3) * 0.3)); p.shins.forEach((l, i) => (l.rotation.z = sit ? -0.25 - i * 0.3 : -0.35 - Math.max(0, Math.sin(a + i * 3)) * 0.5));
  p.arms.forEach((l, i) => l.rotation.set((i ? -1 : 1) * (sit ? 0.45 : 1.0 + s * 0.3), 0, sit ? (i ? 2.5 : -0.5) : 0.5 + c * 0.4)); p.fores.forEach((l, i) => (l.rotation.z = sit ? (i ? 1.5 : 0) : 0.4));
}
/** Arms and legs everywhere, in the air. */
export function tumblePose(p: Person, t: number): void { p.torso.rotation.set(0, 0, 0); p.torso.position.y = 0; p.legs.forEach((l, i) => l.rotation.set((i ? -1 : 1) * 0.3, 0, Math.sin(t + i * 2.4) * 0.9)); p.shins.forEach((l, i) => (l.rotation.z = -0.6 - Math.sin(t * 1.3 + i) * 0.5)); p.arms.forEach((l, i) => l.rotation.set((i ? -1 : 1) * 0.9, 0, 1.6 + Math.sin(t * 1.2 + i * 2) * 1.2)); p.fores.forEach((l) => (l.rotation.z = 0.3)); }
