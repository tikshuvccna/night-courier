/** People and walking machines. Everyone is built from the same jointed body, dressed differently. All face +x. */
import * as THREE from 'three';
import { pick } from '../core/util';
import { Bag, shadeOf } from './mesh';

export const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.02 });
export const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.45 });
export const lit = new THREE.MeshBasicMaterial({ vertexColors: true });
const dim = (c: string, k: number) => shadeOf(c, k);
const mix = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

export type Hair = 'short' | 'side' | 'long' | 'bun' | 'curly' | 'pony' | 'bald' | 'scarf';
export type Hat = '' | 'cap' | 'beanie' | 'kippah' | 'hard' | 'captain' | 'helmet';
export interface Look { skin: string; hair: string; style: Hair; wear: 'jacket' | 'hoodie' | 'shirt' | 'dress' | 'coat' | 'vest'; top: string; top2: string; legs: string; shoe: string; hat?: Hat; hatCol?: string; beard?: boolean; glasses?: boolean; phones?: boolean; bag?: 'courier' | 'school' | 'side' | ''; umbrella?: string }
export interface Person extends THREE.Group { torso: THREE.Group; legs: THREE.Group[]; shins: THREE.Group[]; arms: THREE.Group[]; fores: THREE.Group[]; hand: THREE.Group; held: string }

const HIP = 0.92, KNEE = 0.44, SHOULDER = 1.4, ELBOW = 0.29;
/** Joints without any clothes on. */
function frame(parts: { torso: THREE.Object3D[]; thigh: (z: number) => THREE.Object3D[]; shin: (z: number) => THREE.Object3D[]; arm: (z: number) => THREE.Object3D[]; fore: (z: number) => THREE.Object3D[] }, hip = 0.12, shoulder = 0.29): Person {
  const o = new THREE.Group() as Person; o.torso = new THREE.Group(); o.torso.add(...parts.torso); o.add(o.torso); o.legs = []; o.shins = []; o.arms = []; o.fores = []; o.held = '';
  for (const z of [-1, 1]) {
    const l = new THREE.Group(), s = new THREE.Group(); l.position.set(0, HIP, z * hip); s.position.y = -(HIP - KNEE) - 0.02; l.add(...parts.thigh(z), s); s.add(...parts.shin(z)); o.add(l); o.legs.push(l); o.shins.push(s);
    const a = new THREE.Group(), f = new THREE.Group(); a.position.set(0, SHOULDER, z * shoulder); f.position.y = -ELBOW; a.add(...parts.arm(z), f); f.add(...parts.fore(z)); o.torso.add(a); o.arms.push(a); o.fores.push(f);
  }
  o.hand = new THREE.Group(); o.hand.position.y = -0.3; o.fores[1].add(o.hand); return o;
}
const mesh = (b: Bag, m: THREE.Material = cloth, cast = false) => { const q = new THREE.Mesh(b.geo(), m); q.castShadow = cast; return q; };

function head(b: Bag, L: Look): void {
  const y = 1.7, s = L.skin, h = L.hair; b.tube([0, 1.42, 0], [0.01, 1.58, 0], 0.075, dim(s, 0.86)); b.ball(0.01, y, 0, 0.17, 0.2, 0.16, s, 14); b.ball(0.05, y - 0.11, 0, 0.12, 0.1, 0.115, s, 10);
  b.ball(0.185, y - 0.025, 0, 0.032, 0.042, 0.026, mix(s, '#d9705a', 0.18), 8); for (const z of [-1, 1]) { b.ball(-0.005, y - 0.02, z * 0.162, 0.038, 0.05, 0.022, dim(s, 0.92), 8); b.ball(0.146, y + 0.02, z * 0.062, 0.026, 0.032, 0.03, '#ffffff', 8); b.ball(0.165, y + 0.018, z * 0.062, 0.012, 0.019, 0.017, '#1b1622', 8); b.tube([0.166, y + 0.082, z * 0.036], [0.146, y + 0.08, z * 0.1], 0.011, dim(h, 0.75), 0.008, 5); b.ball(0.125, y - 0.06, z * 0.085, 0.03, 0.025, 0.03, mix(s, '#e8705a', 0.22), 6); }
  for (const z of [-1, 1]) b.tube([0.172, y - 0.103, 0], [0.156, y - 0.088, z * 0.05], 0.009, '#8f3b38', 0.006, 5); if (L.beard) { b.ball(0.035, y - 0.115, 0, 0.142, 0.115, 0.142, h, 12); b.ball(0.162, y - 0.1, 0, 0.022, 0.012, 0.04, '#8f3b38', 6); b.box(0.168, y - 0.076, 0, 0.026, 0.02, 0.1, h); }
  if (L.glasses) for (const z of [-1, 1]) { b.at(0.185, y + 0.02, z * 0.066, Math.PI / 2, () => b.hoop(0, 0, 0, 0.044, 0.009, '#20263c', 10, 'z')); b.box(0.09, y + 0.03, z * 0.163, 0.2, 0.014, 0.01, '#20263c'); }
  const top = (r = 0.185, k = 0.52, up = 0.035, x = -0.022) => b.ball(x, y + up, 0, r, 0.19, r * 0.97, (_, i) => (i % 3 ? h : mix(h, '#ffffff', 0.06)), 16, k);
  if (L.style === 'scarf') { b.ball(-0.02, y + 0.03, 0, 0.196, 0.205, 0.188, (a) => (a % 3 ? h : mix(h, '#ffffff', 0.25)), 14, 0.6); b.ball(-0.18, y - 0.03, 0, 0.1, 0.09, 0.1, h, 8); b.tube([-0.2, y - 0.08, 0.03], [-0.25, y - 0.34, 0.07], 0.035, mix(h, '#ffffff', 0.12), 0.02); return; }
  if (L.style !== 'bald') { top(); b.ball(-0.075, y - 0.005, 0, 0.125, 0.16, 0.158, h, 12); }
  if (L.hat && L.hat !== 'kippah') { /* the hat covers the fringe */ } else if (L.style === 'short') { b.ball(0.095, y + 0.135, 0.03, 0.08, 0.05, 0.11, mix(h, '#ffffff', 0.08), 8); } if (L.style === 'side') { b.ball(0.075, y + 0.13, 0.045, 0.12, 0.062, 0.12, mix(h, '#ffffff', 0.1), 10); b.ball(0, y + 0.18, -0.03, 0.12, 0.05, 0.1, h, 8); }
  if (L.style === 'long') { b.hull([{ x: -0.2, w: 0.2, y0: y - 0.33, y1: y + 0.1, r: 0.08 }, { x: -0.1, w: 0.34, y0: y - 0.34, y1: y + 0.12, r: 0.1 }, { x: 0.0, w: 0.35, y0: y - 0.22, y1: y + 0.1, r: 0.08 }], h); b.ball(0.08, y + 0.13, 0.05, 0.1, 0.05, 0.11, h, 8); }
  if (L.style === 'bun') { b.ball(-0.12, y + 0.2, 0, 0.09, 0.085, 0.09, h, 10); b.hoop(-0.1, y + 0.145, 0, 0.055, 0.02, '#ff8a5c', 10); } if (L.style === 'pony') { b.ball(-0.2, y + 0.06, 0, 0.06, 0.06, 0.06, h, 8); b.tube([-0.22, y + 0.04, 0], [-0.33, y - 0.2, 0], 0.055, h, 0.02); }
  if (L.style === 'curly' && (!L.hat || L.hat === 'kippah')) for (let k = 0; k < 11; k++) { const a = k * 2.4, q = 0.05 + (k % 4) * 0.045; b.ball(-0.03 + Math.cos(a) * q * 1.05, y + 0.2 - q * 0.62, Math.sin(a) * q * 1.05, 0.075, 0.07, 0.075, k % 2 ? h : mix(h, '#ffffff', 0.07), 7); }
  const c = L.hatCol ?? '#e8493f';
  if (L.hat === 'cap') { b.ball(-0.015, y + 0.055, 0, 0.196, 0.185, 0.19, (_, i) => (i < 4 || i > 10 ? c : dim(c, 0.84)), 14, 0.5); b.hull([{ x: 0.12, w: 0.27, y0: y + 0.048, y1: y + 0.072, r: 0.01 }, { x: 0.25, w: 0.25, y0: y + 0.036, y1: y + 0.058, r: 0.01 }, { x: 0.315, w: 0.13, y0: y + 0.028, y1: y + 0.046, r: 0.008 }], dim(c, 0.72)); b.ball(-0.015, y + 0.24, 0, 0.022, 0.014, 0.022, '#ffffff', 6); }
  if (L.hat === 'beanie') { b.ball(-0.02, y + 0.04, 0, 0.196, 0.215, 0.19, (k) => (k % 2 ? c : dim(c, 0.86)), 14, 0.52); b.hoop(-0.02, y + 0.045, 0, 0.18, 0.032, dim(c, 0.7), 14); b.ball(-0.02, y + 0.27, 0, 0.05, 0.05, 0.05, '#ffffff', 8); }
  if (L.hat === 'kippah') b.ball(-0.045, y + 0.1, 0, 0.13, 0.13, 0.13, (k) => (k % 2 ? c : mix(c, '#ffffff', 0.35)), 12, 0.42);
  if (L.hat === 'hard') { b.ball(0, y + 0.05, 0, 0.21, 0.2, 0.2, c, 14, 0.5); b.hoop(0.01, y + 0.06, 0, 0.21, 0.014, dim(c, 0.85), 14); b.box(0, y + 0.23, 0, 0.3, 0.03, 0.05, mix(c, '#ffffff', 0.3)); }
  if (L.hat === 'captain') { b.ball(-0.01, y + 0.15, 0, 0.215, 0.075, 0.21, '#f4f6ff', 14); b.cyl(-0.01, y + 0.06, 0, 0.185, 0.07, '#1d2b52'); b.box(0.17, y + 0.06, 0, 0.11, 0.018, 0.22, '#10131f'); b.ball(0.18, y + 0.12, 0, 0.015, 0.03, 0.03, '#ffd23d', 6); }
  if (L.hat === 'helmet') { b.ball(0, y + 0.01, 0, 0.225, 0.235, 0.215, (k) => (k > 5 ? '#ffffff' : c), 14, 0.72); b.ball(0.06, y + 0.015, 0, 0.18, 0.09, 0.185, '#182038', 12); }
  if (L.phones) { const A = (t: number) => [0, y + 0.01 + Math.sin(t) * 0.215, Math.cos(t) * 0.192]; for (let k = 0; k < 8; k++) b.tube(A(k / 8 * Math.PI), A((k + 1) / 8 * Math.PI), 0.017, '#f2f4fa', 0.017, 6); for (const z of [-1, 1]) b.ball(0, y - 0.01, z * 0.185, 0.06, 0.068, 0.035, '#ffd23d', 10); }
}
export function person(L: Look, scale = 1.15): Person {
  const b = new Bag(), t = L.top, u = L.top2, dress = L.wear === 'dress', coat = L.wear === 'coat', slim = dress || L.style === 'long' || L.style === 'pony' || L.style === 'bun';
  const sh = slim ? 0.47 : 0.54;
  b.loft([{ y: 0.86, l: 0.25, w: 0.34, r: 0.12 }, { y: 0.96, l: 0.265, w: 0.36, r: 0.13 }, { y: 1.08, l: 0.25, w: slim ? 0.33 : 0.38, r: 0.12 }, { y: 1.24, l: 0.29, w: sh - 0.06, r: 0.14 }, { y: 1.38, l: 0.27, w: sh, r: 0.13 }, { y: 1.46, l: 0.2, w: sh - 0.14, r: 0.1 }, { y: 1.5, l: 0.14, w: 0.18, r: 0.07 }], [dress || coat ? t : L.legs, t, t, t, t, t], t);
  if (!dress && !coat) b.hoop(0, 0.965, 0, 0.145, 0.022, '#2a2230', 12);
  if (L.wear === 'jacket' || coat) { b.hull([{ x: 0.1, w: 0.12, y0: 0.98, y1: 1.47, r: 0.03 }, { x: 0.158, w: 0.1, y0: 1.0, y1: 1.42, r: 0.03 }], u); for (const z of [-1, 1]) { b.box(0.145, 1.0, z * 0.075, 0.02, 0.4, 0.018, dim(t, 0.68)); b.box(0.13, 1.02, z * 0.135, 0.03, 0.09, 0.085, dim(t, 0.82)); } b.hoop(0, 1.475, 0, 0.1, 0.035, dim(t, 0.78), 12); }
  if (L.wear === 'hoodie') { b.ball(-0.12, 1.46, 0, 0.11, 0.09, 0.15, dim(t, 0.8), 10); b.box(0.13, 1.0, 0, 0.035, 0.12, 0.22, dim(t, 0.84)); for (const z of [-1, 1]) b.tube([0.14, 1.42, z * 0.05], [0.155, 1.27, z * 0.05], 0.009, '#ffffff'); b.ball(0.146, 1.27, 0, 0.012, 0.055, 0.055, u, 8); }
  if (L.wear === 'shirt') { b.hoop(0, 1.485, 0, 0.082, 0.022, u, 12); b.loft([{ y: 1.17, l: 0.297, w: sh - 0.055, r: 0.14 }, { y: 1.24, l: 0.302, w: sh - 0.045, r: 0.14 }], u); }
  if (L.wear === 'vest') { b.loft([{ y: 0.98, l: 0.285, w: 0.4, r: 0.13 }, { y: 1.24, l: 0.315, w: sh - 0.03, r: 0.14 }, { y: 1.42, l: 0.27, w: sh - 0.08, r: 0.12 }], u); for (const y of [1.07, 1.23]) b.loft([{ y, l: 0.32, w: 0.43 + (y - 1.07) * 0.5, r: 0.14 }, { y: y + 0.045, l: 0.325, w: 0.435 + (y - 1.07) * 0.5, r: 0.14 }], '#f4f7ff'); }
  if (dress) { b.loft([{ y: 0.42, l: 0.5, w: 0.56, r: 0.25 }, { y: 0.5, l: 0.47, w: 0.53, r: 0.23 }, { y: 0.78, l: 0.34, w: 0.42, r: 0.17 }, { y: 1.0, l: 0.26, w: 0.345, r: 0.13 }], [u, t, t], t); b.hoop(0, 1.03, 0, 0.142, 0.025, u, 12); }
  if (coat) b.loft([{ y: 0.52, l: 0.38, w: 0.47, r: 0.17 }, { y: 0.98, l: 0.285, w: 0.4, r: 0.14 }], t);
  head(b, L);
  if (L.bag === 'courier') { // the big cube bag with a reflective band and the city arrow
    b.hull([{ x: -0.56, w: 0.44, y0: 0.93, y1: 1.5, r: 0.05 }, { x: -0.54, w: 0.5, y0: 0.89, y1: 1.54, r: 0.06 }, { x: -0.18, w: 0.5, y0: 0.89, y1: 1.54, r: 0.06 }, { x: -0.15, w: 0.44, y0: 0.93, y1: 1.5, r: 0.05 }], (k, i) => (i === 3 && k === 1 ? '#4f79e0' : '#2f56b8')); b.box(-0.36, 1.12, 0, 0.44, 0.05, 0.512, '#f4f7ff'); b.box(-0.36, 1.2, 0, 0.44, 0.02, 0.512, '#ffd23d');
    b.at(-0.36, 1.547, 0, 0, () => { b.tri([-0.06, 0, 0.15], [0.14, 0, 0], [-0.0, 0, 0], '#ffd23d'); b.tri([0, 0, 0], [0.14, 0, 0], [-0.06, 0, -0.15], '#ffb52e'); }); for (const z of [-1, 1]) { b.tube([-0.12, 1.5, z * 0.15], [0.13, 1.43, z * 0.15], 0.024, '#1d2b52'); b.tube([0.13, 1.43, z * 0.15], [0.15, 1.05, z * 0.16], 0.024, '#1d2b52'); }
  }
  if (L.bag === 'school') { b.hull([{ x: -0.36, w: 0.26, y0: 1.0, y1: 1.38, r: 0.08 }, { x: -0.14, w: 0.34, y0: 0.96, y1: 1.44, r: 0.1 }], u); b.box(-0.35, 1.04, 0, 0.04, 0.14, 0.2, dim(u, 0.75)); } if (L.bag === 'side') { b.tube([0, 1.47, 0.16], [0.02, 1.0, -0.21], 0.018, '#5b3a28'); b.hull([{ x: -0.13, w: 0.09, y0: 0.82, y1: 1.02, r: 0.03 }, { x: 0.13, w: 0.09, y0: 0.82, y1: 1.02, r: 0.03 }].map((q) => ({ ...q })), '#7a4d33'); }
  const torso = [mesh(b, cloth, true)];
  if (L.umbrella) { const c = L.umbrella, m = new Bag(); m.tube([0.2, 1.3, 0.24], [0.12, 2.35, 0.1], 0.013, '#dfe4f2'); m.ball(0.12, 2.12, 0.1, 0.72, 0.34, 0.72, (_, i) => (i % 2 ? c : mix(c, '#ffffff', 0.22)), 12, 0.42); m.tube([0.12, 2.44, 0.1], [0.12, 2.54, 0.1], 0.018, '#dfe4f2'); torso.push(mesh(m, umb, true)); }
  const sleeve = L.wear === 'vest' ? '#dfe5f5' : t, bare = L.wear === 'shirt', cuff = dim(sleeve, 0.72), leg = dress ? mix(L.skin, '#3a2a30', 0.45) : L.legs;
  const p = frame({
    torso, thigh: () => { const q = new Bag(); q.tube([0, 0.03, 0], [0.012, -0.5, 0], 0.092, leg, 0.068, 10); q.ball(0.012, -0.5, 0, 0.069, 0.07, 0.069, leg, 8); return [mesh(q)]; },
    shin: () => { const q = new Bag(); q.tube([0, 0.02, 0], [-0.012, -0.36, 0], 0.068, leg, 0.055, 10); q.hoop(-0.012, -0.35, 0, 0.052, 0.014, dim(leg, 0.8), 10); q.hull([{ x: -0.08, w: 0.1, y0: -0.43, y1: -0.33, r: 0.04 }, { x: 0.0, w: 0.115, y0: -0.43, y1: -0.31, r: 0.04 }, { x: 0.1, w: 0.12, y0: -0.43, y1: -0.36, r: 0.03 }, { x: 0.17, w: 0.09, y0: -0.43, y1: -0.38, r: 0.02 }], L.shoe); q.box(0.045, -0.445, 0, 0.26, 0.024, 0.122, '#f4f6fb'); return [mesh(q)]; },
    arm: (z) => { const q = new Bag(); q.ball(0, -0.012, 0, 0.074, 0.074, 0.068, sleeve, 10); q.tube([0, 0, 0], [0, -0.29, z * 0.018], 0.066, sleeve, 0.052, 10); q.ball(0, -0.29, z * 0.018, 0.055, 0.055, 0.055, bare ? L.skin : sleeve, 7); return [mesh(q)]; },
    fore: (z) => { const q = new Bag(); q.tube([0, 0, z * 0.018], [0.01, -0.21, z * 0.01], bare ? 0.045 : 0.055, bare ? L.skin : sleeve, 0.042, 9); if (!bare) q.hoop(0.01, -0.2, z * 0.01, 0.036, 0.013, cuff, 9); q.ball(0.014, -0.265, z * 0.006, 0.042, 0.055, 0.032, L.skin, 8); q.ball(0.045, -0.25, 0, 0.018, 0.032, 0.016, L.skin, 6); return [mesh(q)]; },
  }, 0.1, sh / 2 + 0.005);
  p.scale.setScalar(scale); return p;
}
const umb = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide });
const SKIN = ['#f0c19c', '#e2ab84', '#c98d62', '#a8714a', '#7d4f33'], HAIR = ['#1f1714', '#3b2519', '#6b3b22', '#a8652f', '#d0a05a', '#8b8f9c', '#e6e6ec'], TOP = ['#e8604c', '#3f8fd6', '#59b37a', '#d66aa2', '#e9b93a', '#8d74d8', '#e9edf6', '#2f3b63', '#c2703d', '#39a5a5'], PANTS = ['#2b355e', '#1f2438', '#5a4a3f', '#6b7288', '#3f4a3c', '#8a7a62'], SHOE = ['#e9edf6', '#2a2c3a', '#c9473c', '#5a3b28', '#3f8fd6'];
export function passerLook(): Look {
  const w = Math.random() < 0.48, r = Math.random; const style: Hair = w ? pick(['long', 'pony', 'bun', 'curly', 'scarf', 'long'] as const) : pick(['short', 'side', 'short', 'curly', 'bald'] as const), hat: Hat = style === 'scarf' ? '' : w ? (r() < 0.12 ? 'beanie' : '') : pick(['', '', 'cap', 'kippah', 'kippah', 'beanie', ''] as const), top = pick(TOP);
  return { skin: pick(SKIN), hair: style === 'scarf' ? pick(TOP) : pick(HAIR), style, wear: w ? pick(['dress', 'jacket', 'hoodie', 'coat', 'shirt'] as const) : pick(['jacket', 'hoodie', 'shirt', 'coat', 'vest'] as const), top, top2: pick(TOP.filter((c) => c !== top)), legs: pick(PANTS), shoe: pick(SHOE), hat, hatCol: pick(TOP), beard: !w && r() < 0.35, glasses: r() < 0.22, phones: r() < 0.12 && !hat, bag: pick(['', '', 'school', 'side'] as const), umbrella: r() < 0.28 ? pick(TOP) : undefined };
}
export const passer = (): Person => person(passerLook());
export const HERO: Record<0 | 1, Look> = {
  0: { skin: '#e2ab84', hair: '#2a1d18', style: 'short', wear: 'jacket', top: '#ff9a2e', top2: '#f4f7ff', legs: '#27335f', shoe: '#f4f6fb', hat: 'cap', hatCol: '#e8493f', bag: 'courier' },
  1: { skin: '#e2ab84', hair: '#6b3b22', style: 'pony', wear: 'jacket', top: '#ff7a3d', top2: '#f4f7ff', legs: '#2d3560', shoe: '#f4f6fb', phones: true, bag: 'courier' },
};
export const hero = (look: 0 | 1): Person => person(HERO[look], 1.22);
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
    const b = new Bag(), g = new Bag();
    b.loft([{ y: 0.86, l: 0.24, w: 0.32 * fat, r: 0.1 }, { y: 0.98, l: 0.26, w: 0.34 * fat, r: 0.1 }], J); b.loft([{ y: 0.98, l: 0.26 * fat, w: 0.34 * fat, r: 0.1 }, { y: 1.1, l: 0.36 * fat, w: 0.5 * fat, r: 0.14 }, { y: 1.36, l: 0.4 * fat, w: 0.62 * fat, r: 0.16 }, { y: 1.48, l: 0.26, w: 0.44 * fat, r: 0.12 }], [B, A, A], B);
    b.hull([{ x: 0.17 * fat, w: 0.3, y0: 1.12, y1: 1.38, r: 0.04 }, { x: 0.215 * fat, w: 0.26, y0: 1.15, y1: 1.35, r: 0.04 }], B); g.box(0.218 * fat, 1.215, 0, 0.012, 0.07, 0.16, c); b.hull([{ x: -0.3 * fat, w: 0.28 * fat, y0: 1.08, y1: 1.4, r: 0.06 }, { x: -0.14, w: 0.36 * fat, y0: 1.06, y1: 1.44, r: 0.06 }], B); for (const z of [-1, 1]) g.box(-0.3 * fat, 1.14, z * 0.08, 0.02, 0.18, 0.03, c);
    b.tube([0, 1.46, 0], [0, 1.58, 0], 0.07, J); b.hull([{ x: -0.17, w: 0.2, y0: 1.6, y1: 1.84, r: 0.08 }, { x: -0.06, w: 0.3, y0: 1.55, y1: 1.92, r: 0.1 }, { x: 0.1, w: 0.29, y0: 1.55, y1: 1.89, r: 0.1 }, { x: 0.18, w: 0.22, y0: 1.58, y1: 1.82, r: 0.07 }], A); b.box(0.15, 1.68, 0, 0.07, 0.12, 0.27, '#0c1020'); g.box(0.187, 1.712, 0, 0.012, 0.05, k === 'bot' ? 0.06 : 0.22, c); if (k === 'bot') { g.ball(0.18, 1.735, 0, 0.03, 0.045, 0.045, c, 8); for (const z of [-1, 1]) b.tube([-0.03, 1.88, z * 0.09], [-0.1, 2.06, z * 0.16], 0.022, B, 0.006); } if (k === 'cop') { b.ball(0, 1.84, 0, 0.19, 0.13, 0.18, B, 12, 0.5); b.box(0.17, 1.835, 0, 0.13, 0.02, 0.24, B); g.ball(0, 1.965, 0, 0.05, 0.05, 0.05, c, 8); } if (k === 'heavy') { b.ball(0, 1.8, 0, 0.21, 0.18, 0.2, '#4a5478', 12, 0.5); g.box(0, 1.97, 0, 0.12, 0.05, 0.2, c); }
    const th = new Bag(), si = new Bag(), ar = new Bag(), fo = new Bag(); th.ball(0, 0, 0, 0.1 * fat, 0.1, 0.1, J, 8); th.tube([0, -0.04, 0], [0, -0.44, 0], 0.1 * fat, A, 0.075, 8); th.ball(0, -0.5, 0, 0.075, 0.075, 0.08, J, 8); si.tube([0, -0.05, 0], [0, -0.34, 0], 0.08 * fat, A, 0.095, 8); si.box(0.04, -0.44, 0, 0.28 * fat, 0.12, 0.16 * fat, B); 
    ar.ball(0, 0, 0, 0.13 * fat, 0.12, 0.12, A, 10); ar.tube([0, -0.05, 0], [0, -0.28, 0], 0.06, J, 0.05, 8); fo.ball(0, 0, 0, 0.065, 0.065, 0.065, J, 7); fo.tube([0, -0.03, 0], [0, -0.24, 0], 0.075 * fat, A, 0.06, 8); fo.box(0.01, -0.32, 0, 0.08, 0.09, 0.07, J);
    botCache.set(k, G = [b.geo(), g.geo(), th.geo(), si.geo(), ar.geo(), fo.geo()]);
  }
  const [b, g, th, si, ar, fo] = G, body = new THREE.Mesh(b, metal); body.castShadow = true; const M = (q: THREE.BufferGeometry) => [new THREE.Mesh(q, metal)];
  const o = frame({ torso: [body, new THREE.Mesh(g, lit)], thigh: () => M(th), shin: () => M(si), arm: () => M(ar), fore: () => M(fo) }, 0.13 * fat, 0.36 * fat); o.scale.setScalar(k === 'heavy' ? 1.5 : 1.25); hold(o, k === 'heavy' ? 'flood' : k === 'cop' ? 'burst' : 'signal'); return o;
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
