/** Street things that can be knocked over: they fly, tumble, roll, fall over and stay down until the player is far away. */
import * as THREE from 'three';
import { sfx } from '../core/audio';
import { K, tileAt } from '../world/layout';
import { style } from '../world/mat';
import { canvasTex, glowTex, seeThrough, type Bag } from '../world/mesh';
import { barrelGeo, benchGeo, bikeGeo, binGeo, coneGeo, crateGeo, hydrantGeo, lampGeo, mailboxGeo, signalGeo, tyreGeo, vendingGeo } from '../world/props';
import { wallHit } from './car';
import type { Game } from './game';
export type LooseKind = 'bin' | 'hydrant' | 'mailbox' | 'bench' | 'barrel' | 'crate' | 'cone' | 'bike' | 'vending' | 'lampA' | 'lampB' | 'signal' | 'tyre';
/** Where a thing stands. `pool` = its light on the ground: x, z, size, colour. */
export interface Place { k: LooseKind; x: number; z: number; a: number; c?: string; s?: number; y?: number; pool?: [number, number, number, string] }
/** h = half height, r = half width, m = mass next to a small car (1). */
interface Spec { h: number; r: number; m: number; geo: () => [Bag, Bag | null]; round?: boolean }
const SPEC: Record<LooseKind, Spec> = {
  bin: { h: 0.42, r: 0.3, m: 0.08, geo: binGeo, round: true }, hydrant: { h: 0.42, r: 0.2, m: 0.3, geo: hydrantGeo, round: true }, mailbox: { h: 0.63, r: 0.33, m: 0.28, geo: mailboxGeo }, bench: { h: 0.5, r: 0.6, m: 0.22, geo: benchGeo },
  barrel: { h: 0.48, r: 0.4, m: 0.16, geo: barrelGeo, round: true }, crate: { h: 0.5, r: 0.5, m: 0.1, geo: crateGeo }, cone: { h: 0.38, r: 0.22, m: 0.03, geo: coneGeo, round: true }, bike: { h: 0.5, r: 0.36, m: 0.07, geo: bikeGeo }, vending: { h: 1, r: 0.5, m: 0.6, geo: vendingGeo },
  lampA: { h: 2.7, r: 0.16, m: 0.4, geo: () => lampGeo(0) }, lampB: { h: 2.8, r: 0.16, m: 0.4, geo: () => lampGeo(1) }, signal: { h: 2.7, r: 0.16, m: 0.45, geo: signalGeo }, tyre: { h: 0.16, r: 0.36, m: 0.05, geo: tyreGeo, round: true },
};
export interface Thing { p: Place; s: Spec; x: number; y: number; z: number; vx: number; vy: number; vz: number; q: THREE.Quaternion; w: THREE.Vector3; awake: boolean; moved: boolean; dark: boolean; still: number; hot: boolean; temp: number; gone: boolean }
const CAP = 160, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), S1 = new THREE.Vector3(), C = new THREE.Color(), NIGHT = new THREE.Matrix4().makeScale(0, 0, 0), REACH = 98;
export class Loose {
  all: Thing[] = []; near: Thing[] = []; jets: { x: number; z: number; t: number; o: Thing }[] = []; private look = 0; private draw = new Map<LooseKind, [THREE.InstancedMesh, THREE.InstancedMesh | null]>(); private pool: THREE.InstancedMesh; cone: THREE.InstancedMesh; private noise = 0;
  constructor(public g: Game, places: Place[]) {
    const solid = style(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15 }), { see: true, rim: 1, dirt: true }), glow = seeThrough(new THREE.MeshBasicMaterial({ vertexColors: true }));
    for (const k in SPEC) { const [a, b] = SPEC[k as LooseKind].geo(), mk = (bag: Bag, m: THREE.Material, cast: boolean) => { const i = new THREE.InstancedMesh(bag.geo(), m, CAP); i.frustumCulled = false; i.castShadow = cast; i.receiveShadow = cast; i.count = 0; i.setColorAt(0, C.set('#fff')); g.scene.add(i); return i; }; this.draw.set(k as LooseKind, [mk(a, solid, true), b ? mk(b, glow, false) : null]); }
    this.pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.56, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), CAP * 2); this.pool.frustumCulled = false; this.pool.renderOrder = 1; this.pool.setColorAt(0, C.set('#fff')); g.scene.add(this.pool);
    // the visible beam under a street lamp
    const beam = new THREE.CylinderGeometry(0.3, 2.5, 5.2, 18, 1, true).translate(0, 2.75, 0); this.cone = new THREE.InstancedMesh(beam, new THREE.MeshBasicMaterial({ map: canvasTex(4, 64, (g) => { const q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(0.35, 'rgba(255,255,255,.34)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 4, 64); }), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), CAP); this.cone.frustumCulled = false; this.cone.renderOrder = 4; this.cone.setColorAt(0, C.set('#fff')); g.scene.add(this.cone);
    for (const p of places) this.all.push(this.make(p));
  }
  private make(p: Place): Thing { const s = SPEC[p.k]; const o: Thing = { p, s, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, q: new THREE.Quaternion(), w: new THREE.Vector3(), awake: false, moved: false, dark: false, still: 0, hot: false, temp: 0, gone: false }; this.home(o); return o; }
  private home(o: Thing): void { o.x = o.p.x; o.z = o.p.z; o.y = floor(o.x, o.z) + (o.p.y ?? 0) + o.s.h * (o.p.s ?? 1); o.vx = o.vy = o.vz = 0; o.w.set(0, 0, 0); o.q.setFromAxisAngle(UP, -o.p.a); o.awake = o.moved = o.dark = o.hot = o.gone = false; o.still = 0; }
  /** A loose part that lives for a while, like the wheel of a wreck. */
  toss(k: LooseKind, x: number, z: number, vx: number, vy: number, vz: number): void { if (this.all.filter((o) => o.temp > 0).length > 24) return; const o = this.make({ k, x, z, a: Math.random() * 6 }); o.temp = 14; o.y += 0.6; o.vx = vx; o.vy = vy; o.vz = vz; o.w.set(Math.random() * 14 - 7, Math.random() * 6, Math.random() * 14 - 7); o.awake = o.moved = true; this.all.push(o); this.near.push(o); }
  /** Pushes a thing. Small pushes only slide it; a real knock breaks it off and sends it flying. */
  knock(o: Thing, vx: number, vz: number, lift: number): void {
    if (o.gone) return; const v = Math.hypot(vx, vz); o.vx += vx; o.vz += vz; o.vy = Math.max(o.vy, lift); o.awake = o.moved = true; o.still = 0; if (v > 2) { const k = Math.min(7, v * 0.4) / Math.max(0.6, o.s.h); o.w.x += vz / v * k + (Math.random() - 0.5) * 2; o.w.z -= vx / v * k + (Math.random() - 0.5) * 2; o.w.y += (Math.random() - 0.5) * 5; }
    if (v > 3 && !o.dark) { o.dark = true; if (o.p.k === 'hydrant') { this.jets.push({ x: o.p.x, z: o.p.z, t: 14, o }); sfx.splash(); } if (o.p.k[0] === 'l' || o.p.k === 'signal' || o.p.k === 'vending') this.g.fx.burst(o.x, o.z, '#ffe6b0', 12, 8, 3); }
    if (this.noise <= 0 && v > 2) { this.noise = 0.07; sfx.clank(Math.min(1, v / 25) * (o.s.m > 0.2 ? 1 : 0.6)); }
  }
  /** Drums of energy: they blow up, and set off the next one. */
  explode(o: Thing): void { if (o.gone) return; o.gone = o.moved = true; this.g.arms.blast(o.x, o.z, 7, 60, true); }
  blast(x: number, z: number, r: number, power = 1): void { for (const o of this.near) { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz); if (o.gone || d > r + 1.5) continue; if (o.p.k === 'barrel' && !o.hot) { o.hot = true; this.g.after(0.12 + d * 0.02, () => this.explode(o)); continue; } const k = (1 - d / (r + 3)) * 15 * power / (0.7 + o.s.m * 1.8); this.knock(o, dx / (d || 1) * k, dz / (d || 1) * k, k * 0.55); } }
  /** A shot passes: true when it stops here. */
  shot(s: { x: number; z: number; vx: number; vz: number; dmg: number; last?: unknown }): boolean {
    for (const o of this.near) { if (o.gone || o === s.last || o.y > 3.4 || Math.abs(o.x - s.x) > 1.2 || Math.hypot(o.x - s.x, o.z - s.z) > o.s.r + 0.4) continue; s.last = o; if (o.p.k === 'barrel') { this.explode(o); return true; } const v = Math.hypot(s.vx, s.vz) || 1, tall = o.s.h > 2; if (tall && !o.moved) { if (!o.dark) { o.dark = true; this.g.fx.burst(o.x, o.z, '#ffe6b0', 10, 7, 4); sfx.clank(0.4); } continue; } const k = Math.min(14, 2.6 + s.dmg * 0.22) / (0.8 + o.s.m * 4); this.knock(o, s.vx / v * k, s.vz / v * k, k * 0.35); } return false;
  }
  private cars(o: Thing): void {
    for (const c of this.g.cars) {
      const dx = o.x - c.x, dz = o.z - c.z; if (Math.abs(dx) > 5.5 || Math.abs(dz) > 5.5 || c.y > o.y + 1 || c.y < -1) continue; const cs = Math.cos(c.a), sn = Math.sin(c.a), f = dx * cs + dz * sn, s = -dx * sn + dz * cs, r = o.moved && o.s.h > 1 ? 0.35 : o.s.r, F = c.spec.l / 2 + r - Math.abs(f), Z = c.spec.w / 2 + r - Math.abs(s); if (F <= 0 || Z <= 0) continue;
      const along = F < Z, d = along ? Math.sign(f) || 1 : Math.sign(s) || 1, nx = along ? cs * d : -sn * d, nz = along ? sn * d : cs * d, pen = along ? F : Z, vn = (c.vx - o.vx) * nx + (c.vz - o.vz) * nz; o.x += nx * pen; o.z += nz * pen; o.awake = o.moved = true; o.still = 0; if (vn <= 0) continue; const m = o.s.m, W = c.spec.mass, side = (c.vx * -nz + c.vz * nx) * 0.3;
      if (o.p.k === 'barrel' && vn > 9) { this.explode(o); continue; } const k = vn * 1.25 * W / (W + m); this.knock(o, nx * k - nz * side, nz * k + nx * side, vn > 3.5 ? Math.min(8.5, vn * 0.3) / (1 + m) : 0); const lost = vn * m / (W + m) * 0.9; c.vx -= nx * lost; c.vz -= nz * lost; if (vn > 5) { c.vp += Math.min(1.6, vn * m * 0.12); if (c === this.g.car) { this.g.fx.shake += Math.min(0.3, vn * m * 0.03); this.g.fx.burst(o.x, o.z, '#ffd9a0', 4, 7); } }
    }
  }
  step(dt: number): void {
    const me = this.g.me, fx = this.g.fx; this.noise -= dt; this.look -= dt;
    if (this.look <= 0) { this.look = 0.3; this.all = this.all.filter((o) => !(o.temp < 0)); this.near = []; for (const o of this.all) { const d = Math.hypot(o.x - me.x, o.z - me.z); if (o.moved && !o.temp && d > REACH + 14 && Math.hypot(o.p.x - me.x, o.p.z - me.z) > REACH + 14) this.home(o); if (d < REACH) this.near.push(o); } }
    for (const o of this.near) {
      if (o.gone) continue; if (o.temp > 0 && (o.temp -= dt) <= 0) { o.temp = -1; o.gone = true; fx.smoke(o.x, o.z, 0.5, 0.3); continue; } this.cars(o);
      if (!this.g.car) { const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz), r = o.s.r * 0.8 + 0.42; if (d < r && d > 0.01 && o.y < 3.4) { const v = Math.hypot(me.vx, me.vz), light = o.s.m < 0.12; if (light || o.moved || v > 20) this.knock(o, dx / d * v * 0.5, dz / d * v * 0.5, v > 20 ? 4 : 0); else { me.x -= dx / d * (r - d); me.z -= dz / d * (r - d); } } }
      if (!o.awake) continue; const h = o.s.h * (o.p.s ?? 1), rr = o.s.r * (o.p.s ?? 1); o.vy -= 23 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const wv = o.w.length(); if (wv > 0.001) o.q.premultiply(Q.setFromAxisAngle(V.copy(o.w).divideScalar(wv), wv * dt)).normalize(); wallHit(o, 0.35, 0, 0, 0.45);
      const u = V.set(0, 1, 0).applyQuaternion(o.q), lay = Math.sqrt(Math.max(0, 1 - u.y * u.y)), ground = floor(o.x, o.z) + Math.abs(u.y) * h + lay * rr;
      if (o.y <= ground) {
        o.y = ground; if (o.vy < -3) { o.vy *= -0.34; if (this.noise <= 0) { this.noise = 0.08; sfx.clank(Math.min(0.7, -o.vy / 9)); } } else o.vy = 0; const roll = o.s.round && lay > 0.7, e = Math.exp(-(roll ? 0.9 : 3.6) * dt); o.vx *= e; o.vz *= e; const damp = Math.exp(-(lay > 0.9 ? 5 : 2.2) * dt); o.w.multiplyScalar(damp);
        if (lay > 0.12) { const k = Math.max(-1, Math.min(1, u.y * 2.4)) * (o.s.h > o.s.r ? 1 : -1) * 26 / Math.max(1, h) * dt; o.w.x += u.z / lay * k; o.w.z -= u.x / lay * k; } else if (o.s.h > o.s.r === false) o.w.multiplyScalar(0.9); if (roll) { o.w.x += (o.vz / rr - o.w.x) * Math.min(1, dt * 7); o.w.z += (-o.vx / rr - o.w.z) * Math.min(1, dt * 7); }
        if (Math.hypot(o.vx, o.vz) < 0.25 && o.w.lengthSq() < 0.3 && (o.still += dt) > 0.35) { o.awake = false; o.vx = o.vz = 0; o.w.set(0, 0, 0); }
      }
    }
    this.jets = this.jets.filter((j) => { j.t -= dt; if (j.t <= 0 || Math.hypot(j.x - me.x, j.z - me.z) > 130) return false; const k = Math.min(1, j.t / 2); fx.water(j.x, j.z, k); for (const c of this.g.cars) if (Math.hypot(c.x - j.x, c.z - j.z) < 1.9) { c.vy = Math.min(3.2, c.vy + 60 * k * dt); c.vr += (Math.random() - 0.5) * dt * 20; } this.g.folk.splash(j.x, j.z); return true; });
  }
  /** Puts the visible things on screen. */
  sync(): void {
    const n = new Map<LooseKind, number>(); let p = 0, e = 0; for (const o of this.near) {
      const k = o.p.k, [a, b] = this.draw.get(k)!, i = n.get(k) ?? 0; if (o.gone || i >= CAP) continue; n.set(k, i + 1); const s = o.p.s ?? 1; M.compose(V.set(o.x, o.y, o.z), o.q, S1.set(s, s, s)); a.setMatrixAt(i, M); a.setColorAt(i, C.set(o.p.c ?? '#ffffff')); if (b) b.setMatrixAt(i, o.dark ? NIGHT : M);
      if (k[0] === 'l' && !o.dark && !o.moved && o.p.pool && e < CAP) { const d = k === 'lampA' ? 1.6 : 0; M.makeTranslation(o.p.x + Math.cos(o.p.a) * d, 0.1, o.p.z + Math.sin(o.p.a) * d); this.cone.setMatrixAt(e, M); this.cone.setColorAt(e++, C.set(o.p.pool[3])); }
      if (o.p.pool && !o.dark && p < CAP * 2) { const [x, z, size, c] = o.p.pool; M.makeScale(size, 1, size).setPosition(x, 0.17, z); this.pool.setMatrixAt(p, M); this.pool.setColorAt(p++, C.set(c)); if (p < CAP * 2) { M.makeScale(size * 0.13, 1, size * 1.05).setPosition(x, 0.175, z + size * 0.22); this.pool.setMatrixAt(p, M); this.pool.setColorAt(p++, C.set(c).multiplyScalar(1.25)); } }
    }
    for (const [k, [a, b]] of this.draw) { const c = n.get(k) ?? 0; for (const q of [a, b]) if (q) { q.count = c; q.instanceMatrix.needsUpdate = true; } if (a.instanceColor) a.instanceColor.needsUpdate = true; } this.cone.count = e; this.cone.instanceMatrix.needsUpdate = true; if (this.cone.instanceColor) this.cone.instanceColor.needsUpdate = true; this.pool.count = p; this.pool.instanceMatrix.needsUpdate = true; if (this.pool.instanceColor) this.pool.instanceColor.needsUpdate = true;
  }
}
/** Height of the ground: pavements are a step up. */
export const floor = (x: number, z: number): number => { const k = tileAt(x, z); return k === K.WALK || k === K.PLAZA || k === K.GRASS || k === K.SAND ? 0.12 : 0; };
