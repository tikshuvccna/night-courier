/** Drones, guardians and their attacks. Everything here is a machine. */
import * as THREE from 'three';
import { clamp, dist, turnTo } from '../core/util';
import { sfx } from '../core/audio';
import { save, up } from '../core/save';
import { edges, nearestNode, nodes, other } from '../world/layout';
import { bossModel, BOSS_COL, drone, DRONE_COL, hold, label, dropLabel, walkPose, type DroneKind, type Machine } from '../world/models';
import { wallHit } from './car';
import type { Game } from './game';
import { BOSSES } from './story';
import { roadQ, type RoadQ } from './roadq';
import type { ArmId } from './arms';

const HP: Record<DroneKind, number> = { noise: 24, spit: 34, loop: 44, flap: 36, tank: 95, thief: 130, bot: 46, cop: 50, heavy: 130, heli: 220, core: 240, raider: 44 };
export class Foe {
  /** law = sent by the wardens; freeze = seconds it stands still. */
  law = false; freeze = 0; /** what a raider shoots with, and drops */ arm: ArmId = 'burst'; private ph = 0; private side = Math.random() < 0.5 ? 1 : -1; private ice = false;
  m: Machine; hp: number; max: number; vx = 0; vz = 0; a = 0; t = Math.random() * 5; cool = 1.5; stun = 0; on = true; r: number; gone = false; node = 0; prev = 0; home: { x: number; z: number };
  constructor(public g: Game, public kind: DroneKind, public x: number, public z: number, public wild = false) {
    this.m = drone(kind); g.scene.add(this.m); this.hp = this.max = HP[kind]; this.r = kind === 'tank' || kind === 'core' ? 2 : kind === 'loop' ? 1.7 : kind === 'heli' ? 2.6 : kind === 'heavy' ? 1.2 : 1.05; if (kind === 'raider') this.arm = (['burst', 'flood', 'freeze', 'echo'] as const)[Math.floor(Math.random() * 4)]; if (this.m.walker) hold(this.m.walker, kind === 'raider' ? this.arm : kind === 'heavy' ? 'flood' : kind === 'cop' ? 'freeze' : 'burst'); this.home = { x, z };
    if (kind === 'thief') { this.node = nearestNode(this).id; this.prev = this.node; }
  }
  get top(): number { return this.kind === 'heli' ? 10.5 : this.kind === 'tank' || this.kind === 'core' ? 5 : this.m.walker ? (this.kind === 'heavy' ? 3.2 : 2.7) : 3.4; }
  hurt(n: number, fromPulse = false): void {
    if (this.gone) return; if (this.kind === 'flap' && !this.on) { this.g.fx.burst(this.x, this.z, '#8fb4c8', 3, 5); return; } if (this.kind === 'tank' && !fromPulse && n < 20) n *= 0.6;
    this.hp -= n; this.g.ui.pop(this.x, this.top, this.z, n); this.g.fx.burst(this.x, this.z, DRONE_COL[this.kind], 5, 8, 2); if (this.law) this.g.arms.addHeat(this.hp <= 0 ? 12 : 1.5); if (fromPulse && this.kind !== 'core') this.stun = 1.4; if (this.hp <= 0) this.die();
  }
  die(quiet = false): void {
    if (this.gone) return; this.gone = true; this.m.removeFromParent(); if (quiet) return;
    if (this.kind === 'raider') { const g = this.g; g.folk.fallen(this.m.walker!, this.x, this.z, this.vx, this.vz); save.dizzy++; g.fx.burst(this.x, this.z, '#ffe27a', 12, 9, 2); g.drop('tool', this.x, this.z, true, this.arm); for (let i = 0; i < 4; i++) g.drop('coin', this.x + Math.random() * 4 - 2, this.z + Math.random() * 4 - 2); return; }
    this.g.fx.burst(this.x, this.z, DRONE_COL[this.kind], 22, 14, 2); this.g.fx.ring(this.x, this.z, DRONE_COL[this.kind], 6); this.g.fx.shake += 0.25; sfx.boom();
    if (this.kind === 'core') { this.g.fx.boom(this.x, this.z, 8); this.g.nestDown(this); } if (this.kind === 'heli') this.g.fx.boom(this.x, this.z, 6); save.kills++; if (Math.random() < (this.kind === 'heavy' ? 0.9 : 0.2)) this.g.drop('ammo', this.x + 1, this.z + 1); if (this.kind === 'heavy') this.g.drop('armor', this.x - 1, this.z);
    const n = this.kind === 'tank' || this.kind === 'core' ? 5 : this.kind === 'noise' ? 2 : 3; for (let i = 0; i < n; i++) this.g.drop('coin', this.x + (Math.random() - 0.5) * 4, this.z + (Math.random() - 0.5) * 4); if (Math.random() < 0.16) this.g.drop('heart', this.x, this.z);
  }
  /** Walking machines and the lift drone: come close, keep a distance, step sideways, fire slow readable shots. */
  private fight(d: number, to: number, fire: boolean): [number, number] {
    const g = this.g, c = DRONE_COL[this.kind], k = this.kind; if (!fire || (!this.law && this.wild && d > 46)) { const h = dist(this, this.home); return [h > 6 ? 3 : 0, Math.atan2(this.home.z - this.z, this.home.x - this.x)]; }
    if (Math.random() < 0.006) this.side *= -1; const near = k === 'heli' ? 11 : k === 'heavy' ? 9 : k === 'cop' ? 7 : 10, far = near + 7;
    if (this.cool < 0 && d < (k === 'heli' ? 34 : 29) && (!this.law || g.hunt.seen)) { const s = (o: number, v: number, n: number) => g.fx.shoot(this.x + Math.cos(to) * 1.2, this.z + Math.sin(to) * 1.2, to + o, v, false, n, c, 0.32); if (k === 'heavy') { this.cool = 2.3; for (const o of [-0.22, 0, 0.22]) s(o, 13, 9); } else if (k === 'raider') { const A = this.arm; this.cool = A === 'burst' ? (this.t % 3 < 1 ? 0.16 : 0.9) : 1.9; if (A === 'flood') for (const o of [-0.24, -0.08, 0.08, 0.24]) s(o, 14, 6); else s((Math.random() - 0.5) * (A === 'burst' ? 0.26 : 0.1), A === 'echo' ? 12 : A === 'freeze' ? 21 : 17, A === 'echo' ? 13 : 6); } else if (k === 'heli') { this.cool = 1.9; for (const o of [-0.07, 0.07]) s(o, 18, 7); } else { this.cool = k === 'cop' ? 1.7 : 1.5 + Math.random() * 0.8; s((Math.random() - 0.5) * 0.18, k === 'cop' ? 16 : 14, 7); } g.fx.flash(this.x + Math.cos(to), this.z + Math.sin(to), to, c, 1); sfx.zap(); }
    const goal = this.law ? g.hunt.prey(this) : g.me, v = k === 'heli' ? 14 : k === 'heavy' ? 4.6 : k === 'cop' ? 7.4 : k === 'raider' ? 6.8 : 6.2; if (d > far) { if (k !== 'heli' && d > 26) { const a = nearestNode(this), b = nearestNode(goal); if (a !== b) { let best = a, bd = 1e9; for (const e of a.out) { const n = nodes[other(edges[e], a.id)], q = dist(n, goal); if (q < bd) { bd = q; best = n; } } const n = dist(this, a) > 9 && dist(this, best) > dist(a, best) ? a : best; return [v, Math.atan2(n.z + 7 - this.z, n.x + 7 - this.x)]; } } return [v, to]; } return d < near ? [v * 0.8, to + Math.PI + this.side * 0.5] : [v * 0.6, to + this.side * 1.5];
  }
  private ram(d: number): void { const g = this.g, c = g.car; if (c && this.on && this.kind !== 'heli' && c.speed > 8 && d < this.r + 1.7) { this.hurt(c.speed * (2.4 + up('armor') * 0.5), true); this.vx = c.vx * 1.3; this.vz = c.vz * 1.3; g.fx.shake += 0.3; if (this.kind === 'tank' || this.kind === 'core' || this.kind === 'heavy') { c.vx *= 0.5; c.vz *= 0.5; } } }
  step(dt: number): void {
    const g = this.g, p = this.law ? g.hunt.prey(this) : g.me, calm = save.opt.calm ? 0.7 : 1, d = dist(this, p), to = Math.atan2(p.z - this.z, p.x - this.x); this.t += dt; this.cool -= dt * calm; this.stun -= dt; this.freeze -= dt; const ghost = g.arms.pow.ghost > 0 && !g.active, fire = !ghost && !g.haven;
    if (this.freeze > 0 !== this.ice) { this.ice = this.freeze > 0; g.fx.ring(this.x, this.z, '#bfe6ff', this.ice ? 4 : 2, 0.3); } if (this.ice) { this.vx *= Math.exp(-9 * dt); this.vz *= Math.exp(-9 * dt); this.x += this.vx * dt; this.z += this.vz * dt; this.m.position.x = this.x + Math.sin(this.t * 60) * 0.03; this.m.position.z = this.z; if (Math.random() < dt * 9) g.fx.burst(this.x, this.z, '#dff4ff', 1, 2, 2); this.ram(d); return; }
    let sp = 0, dir = to;
    if (this.kind === 'thief') {
      const n = nodes[this.node], q = Math.hypot(n.x - this.x, n.z - this.z); dir = Math.atan2(n.z - this.z, n.x - this.x);
      if (q < 6) { const opts = n.out.map((e) => edges[e]).filter((e) => !e.bridge && !g.closed.has(e.id)).map((e) => other(e, n.id)).filter((v) => v !== this.prev); const away = opts.sort((a, b) => dist(nodes[b], p) - dist(nodes[a], p)); this.prev = this.node; this.node = away[Math.random() < 0.7 ? 0 : away.length - 1] ?? this.prev; }
      sp = clamp(25 - d * 0.24, 10, 20) * calm; if (this.cool < 0 && d < 40) { this.cool = 2.6; g.fx.shoot(this.x, this.z, to, 10, false, 8, '#7dff9a'); }
    } else if (this.kind === 'core') { sp = 0; if (d < 48 && fire && this.cool < 0 && g.foes.filter((f) => f.kind === 'bot').length < 5) { this.cool = 5; g.fx.ring(this.x, this.z, DRONE_COL.core, 5, 0.5); g.spawnFoe('bot', this.x + Math.cos(this.t) * 4, this.z + Math.sin(this.t) * 4, true); } }
    else if (this.m.walker || this.kind === 'heli') [sp, dir] = this.fight(d, to, fire);
    else if (d > 75 || !fire) { dir = Math.atan2(this.home.z - this.z, this.home.x - this.x); sp = dist(this, this.home) > 5 ? 6 : 0; }
    else if (this.kind === 'noise') { sp = 9.5 + Math.sin(this.t * 3) * 3; dir += Math.sin(this.t * 2.2) * 0.7; if (d < 3 && this.cool < 0) { this.cool = 1.2; g.hurt(9, this.x, this.z); this.vx = -Math.cos(to) * 16; this.vz = -Math.sin(to) * 16; } }
    else if (this.kind === 'spit') { sp = d > 20 ? 8 : d < 13 ? -7 : 0; if (d < 32 && this.cool < 0) { this.cool = 2; g.fx.shoot(this.x, this.z, to + (Math.random() - 0.5) * 0.14, 15, false, 9, DRONE_COL.spit); sfx.zap(); } }
    else if (this.kind === 'loop') { const o = to + Math.PI + 0.9, tx = p.x + Math.cos(o) * 14, tz = p.z + Math.sin(o) * 14; dir = Math.atan2(tz - this.z, tx - this.x); sp = 15; if (d < 30 && this.cool < 0) { this.cool = 1.5; for (const k of [-0.3, 0.3]) g.fx.shoot(this.x, this.z, to + k, 12, false, 7, DRONE_COL.loop); } }
    else if (this.kind === 'flap') { const on = this.t % 3.4 < 2; if (on !== this.on) { this.on = on; this.m.traverse((o) => { if (o instanceof THREE.Mesh) o.visible = on; }); if (!on) g.fx.burst(this.x, this.z, DRONE_COL.flap, 5, 5, 2); } sp = on ? 7 : 17; if (!on) dir += 1.1; if (on && d < 30 && this.cool < 0) { this.cool = 1.7; for (const k of [-0.2, 0, 0.2]) g.fx.shoot(this.x, this.z, to + k, 14, false, 7, DRONE_COL.flap); } }
    else { sp = 6.5; if (this.cool < 0 && d < 30) { this.cool = 3; for (let i = 0; i < 10; i++) g.fx.shoot(this.x, this.z, i / 10 * Math.PI * 2 + this.t, 10, false, 9, DRONE_COL.tank); sfx.zap(); } if (d < 3.6 && g.car === null) g.hurt(12 * dt, this.x, this.z); }
    if (this.stun > 0) sp = 0; sp *= calm;
    const k = Math.min(1, dt * 3.4); this.vx += (Math.cos(dir) * sp - this.vx) * k; this.vz += (Math.sin(dir) * sp - this.vz) * k; this.x += this.vx * dt; this.z += this.vz * dt; if (this.kind !== 'thief' && this.kind !== 'heli') wallHit(this, this.m.walker ? 0.7 : 1.1); this.ram(d);
    if (this.m.walker) { const w = this.m.walker, v = Math.hypot(this.vx, this.vz), see = d < 34 && fire && (!this.law || g.hunt.seen); this.a += turnTo(this.a, see || v < 0.5 ? to : Math.atan2(this.vz, this.vx)) * Math.min(1, dt * 9); this.ph += v * dt * 1.7; walkPose(w, this.ph, clamp(v / 7, 0, 1) * 0.85, see ? 1 : 0, this.t * 2); this.m.position.set(this.x, 0.08, this.z); this.m.rotation.set(0, -this.a, this.stun > 0 ? Math.sin(this.t * 40) * 0.12 : 0); return; }
    if (this.kind === 'heli') { this.a += turnTo(this.a, to) * Math.min(1, dt * 3); this.m.position.set(this.x, 7.4 + Math.sin(this.t * 2) * 0.3, this.z); this.m.rotation.set(0, -this.a, -0.1 + (this.stun > 0 ? Math.sin(this.t * 30) * 0.2 : 0)); return; }
    if (this.kind === 'core') { this.m.position.set(this.x, 0, this.z); this.m.rotation.y = this.t * 0.4; return; }
    this.a += turnTo(this.a, to) * Math.min(1, dt * 6); this.m.position.set(this.x, 1.9 + Math.sin(this.t * 4) * 0.2, this.z); this.m.rotation.y = -this.a + (this.kind === 'loop' ? this.t * 3 : 0); this.m.rotation.z = this.stun > 0 ? Math.sin(this.t * 40) * 0.2 : 0;
  }
}

export interface Beacon { x: number; z: number; tag: THREE.Sprite; ring: THREE.Mesh; i: number }
export function beacon(g: Game, x: number, z: number, i: number, text: string, color = '#0a5c3c'): Beacon {
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 6, 28, 1, true), new THREE.MeshBasicMaterial({ color: '#7dffc0', transparent: true, opacity: 0.32, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); ring.position.set(x, 3, z); g.scene.add(ring);
  const tag = label(text, color, 1.15); tag.position.set(x, 8.5, z); g.scene.add(tag); return { x, z, tag, ring, i };
}
export const dropBeacon = (b: Beacon): void => { dropLabel(b.tag); b.ring.removeFromParent(); b.ring.geometry.dispose(); (b.ring.material as THREE.Material).dispose(); };
export const LETTERS = ['A', 'B', 'C', 'D'];

/** A guardian. The shield falls only at the pylon with the right answer. */
export class Boss {
  m: THREE.Group; hp: number; max: number; x: number; z: number; t = 0; a = 0; shield = true; open = 0; q: RoadQ | null = null; pylons: Beacon[] = []; next = 2; act = ''; at = 0; aim = 0; vx = 0; vz = 0; last = ''; name: string; done = false; stage = 0; slow = 0; r = 3.4; slams: { x: number; z: number; t: number; m: THREE.Mesh }[] = []; beams: THREE.Mesh[] = []; hint = 0;
  constructor(public g: Game, public n: number, public cx: number, public cz: number) {
    const B = BOSSES[n]; this.name = B.name; this.hp = this.max = B.hp * (save.opt.calm ? 0.75 : 1); this.m = bossModel(n); this.x = cx; this.z = cz; g.scene.add(this.m); this.ask();
    for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 1.1), new THREE.MeshBasicMaterial({ color: BOSS_COL[n], transparent: true, opacity: 0.85 })); b.visible = false; g.scene.add(b); this.beams.push(b); }
  }
  ask(): void {
    this.shield = true; this.pylons.forEach(dropBeacon); const T = BOSSES[this.n].topics, n = this.stage > 0 && this.n > 1 ? 4 : 3; this.q = roadQ(T[(this.stage + this.hint) % T.length], this.stage > 1 || this.n > 4 ? 2 : 1, n); this.hint++;
    const P = [[-40, 0], [40, 0], [0, 28], [0, -28]]; this.pylons = this.q.rows.map((_, i) => beacon(this.g, this.cx + P[i][0], this.cz + P[i][1], i, LETTERS[i])); this.g.ui.panel(this.q, 'המגן פעיל. סעו אל העמוד הנכון');
  }
  answer(i: number): void {
    const q = this.q!; if (i === q.correct) {
      this.shield = false; this.open = 11 + (save.opt.calm ? 4 : 0); this.pylons.forEach(dropBeacon); this.pylons = []; this.g.ui.panel(null); this.g.ui.toast('המגן נפל! ' + q.why, 'good'); sfx.card(); this.g.fx.ring(this.x, this.z, '#ffffff', 16); this.g.fx.shake += 0.6; this.act = ''; this.next = 2.2; this.beams.forEach((b) => (b.visible = false));
    } else { this.g.ui.toast('לא העמוד הזה. ' + q.why, 'bad'); sfx.nope(); this.g.hurt(14, this.x, this.z); this.spray(16, 12); this.ask(); }
  }
  spray(n: number, v: number, off = 0): void { for (let i = 0; i < n; i++) this.g.fx.shoot(this.x, this.z, off + i / n * Math.PI * 2, v, false, 9, BOSS_COL[this.n], 0.5); }
  hurt(n: number): void {
    if (this.done) return; if (this.shield) { if (Math.random() < 0.3) this.g.fx.burst(this.x + 4, this.z, '#ffffff', 2, 6); return; }
    const before = Math.ceil(this.hp / this.max * 3); this.hp -= n; this.g.ui.pop(this.x, 6, this.z, n); this.g.fx.burst(this.x, this.z, BOSS_COL[this.n], 4, 10, 2.5);
    if (this.hp <= 0) { this.end(); return; } if (Math.ceil(this.hp / this.max * 3) < before) { this.stage++; this.open = 0; this.g.fx.ring(this.x, this.z, BOSS_COL[this.n], 22); this.spray(20, 11); this.g.ui.toast(this.name + ' משנה קצב!', 'bad'); this.ask(); }
  }
  end(quiet = false): void {
    if (this.done) return; this.done = true; this.pylons.forEach(dropBeacon); this.pylons = []; this.slams.forEach((s) => s.m.removeFromParent()); this.beams.forEach((b) => b.removeFromParent()); this.m.removeFromParent(); this.g.ui.panel(null); this.g.fx.shots = [];
    if (!quiet) { for (let i = 0; i < 5; i++) { this.g.fx.burst(this.x + Math.random() * 6 - 3, this.z + Math.random() * 6 - 3, BOSS_COL[this.n], 24, 20, 3); this.g.fx.ring(this.x, this.z, '#ffffff', 10 + i * 6, 0.5 + i * 0.15); } this.g.fx.shake += 1.4; sfx.boom(); sfx.win(); for (let i = 0; i < 14; i++) this.g.drop('coin', this.x + Math.random() * 16 - 8, this.z + Math.random() * 16 - 8); }
  }
  step(dt: number): void {
    const g = this.g, p = g.me, calm = save.opt.calm ? 0.7 : 1, d = dist(this, p), to = Math.atan2(p.z - this.z, p.x - this.x); this.slow -= dt; if (this.slow > 0) dt *= 0.45; this.t += dt; this.at += dt; if (this.done) return;
    if (!this.shield && (this.open -= dt) <= 0) { g.ui.toast('המגן חזר', 'bad'); this.ask(); }
    for (const b of this.pylons) if (dist(b, p) < 5.6) { this.answer(b.i); break; }
    // movement
    let tx = this.cx + Math.cos(this.t * 0.5) * 22, tz = this.cz + Math.sin(this.t * 0.8) * 12, sp = 7 + this.stage * 2; if (this.act === 'charge' && this.at > 0.9) sp = 0;
    const dd = Math.hypot(tx - this.x, tz - this.z) || 1; this.vx += ((tx - this.x) / dd * sp - this.vx) * dt * 2; this.vz += ((tz - this.z) / dd * sp - this.vz) * dt * 2;
    // attacks: wind-up first, always readable
    if (!this.act && (this.next -= dt * calm * (this.shield ? 0.75 : 1)) <= 0) {
      const all = [['fan', 'ring'], ['fan', 'slam', 'charge'], ['ring', 'fan', 'spawn', 'charge'], ['slam', 'beam', 'fan', 'spawn'], ['ring', 'beam', 'slam', 'charge', 'spawn', 'fan']][this.n - 1].filter((a) => a !== this.last && !(a === 'spawn' && g.foes.length > 4)); this.act = this.last = all[Math.floor(Math.random() * all.length)]; this.at = 0; this.aim = to;
      if (this.act === 'slam') for (let i = 0; i < 4 + this.stage * 2; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.4, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff4a4a', transparent: true, opacity: 0.8 })); const x = p.x + (i ? (Math.random() - 0.5) * 34 : 0), z = p.z + (i ? (Math.random() - 0.5) * 26 : 0); m.position.set(x, 0.3, z); g.scene.add(m); this.slams.push({ x, z, t: 1.15 + i * 0.12, m }); }
    }
    const fin = (pause: number) => { this.act = ''; this.next = Math.max(0.6, pause - this.stage * 0.25); };
    if (this.act === 'fan' && this.at > 0.55) { const n = 5 + this.stage * 2; for (let i = 0; i < n; i++) g.fx.shoot(this.x, this.z, to + (i - (n - 1) / 2) * 0.17, 17, false, 9, BOSS_COL[this.n], 0.5); sfx.zap(); fin(1.5); }
    else if (this.act === 'ring' && this.at > 0.6) { const k = Math.floor((this.at - 0.6) / 0.4); if (k > this.hintWave) { this.hintWave = k; this.spray(14 + this.stage * 3, 10, k * 0.2); sfx.zap(); } if (this.at > 1.5) { this.hintWave = -1; fin(1.7); } }
    else if (this.act === 'spawn' && this.at > 0.6) { for (let i = 0; i < 2 + (this.stage > 1 ? 1 : 0); i++) g.spawnFoe((['noise', 'spit', 'flap', 'loop'] as const)[Math.floor(Math.random() * Math.min(4, this.n))], this.x + i * 4 - 3, this.z + 5); fin(2); }
    else if (this.act === 'charge') { if (this.at < 0.9) { this.aim = to; this.vx *= 0.9; this.vz *= 0.9; if (Math.random() < 0.3) g.fx.burst(this.x, this.z, '#ff4a4a', 2, 8); } else { this.vx = Math.cos(this.aim) * 36; this.vz = Math.sin(this.aim) * 36; if (this.at > 1.65 || Math.abs(this.x - this.cx) > 48 || Math.abs(this.z - this.cz) > 27) fin(1.6); } }
    else if (this.act === 'beam') { if (this.at > 0.8) { this.beams.forEach((b, i) => { const a = this.aim + 0.9 + (this.at - 0.8) * (0.62 + this.stage * 0.1) + i * Math.PI, L = 46; b.visible = true; b.position.set(this.x + Math.cos(a) * (L / 2 + 3), 1, this.z + Math.sin(a) * (L / 2 + 3)); b.scale.set(L, 1, 1); b.rotation.y = -a; const off = Math.abs(turnTo(a, to)); if (off < 1 && Math.sin(off) * d < 1.5 && d < L) g.hurt(26 * dt, this.x, this.z); }); if (this.at > 5) { this.beams.forEach((b) => (b.visible = false)); fin(1.4); } } }
    else if (this.act === 'slam' && this.at > 1.2) fin(1.7);
    this.slams = this.slams.filter((s) => { s.t -= dt; s.m.scale.setScalar(0.4 + 0.6 * Math.min(1, Math.max(0, 1.2 - s.t))); if (s.t > 0) return true; g.fx.burst(s.x, s.z, BOSS_COL[this.n], 12, 13); g.fx.ring(s.x, s.z, BOSS_COL[this.n], 6, 0.3); g.fx.shake += 0.15; if (dist(s, p) < 4.6) g.hurt(16, s.x, s.z); s.m.removeFromParent(); return false; });
    this.x = clamp(this.x + this.vx * dt, this.cx - 50, this.cx + 50); this.z = clamp(this.z + this.vz * dt, this.cz - 29, this.cz + 29);
    if (d < 5) { const c = g.car; if (c) { const v = c.speed; if (!this.shield && v > 10) this.hurt(v * 1.1); const nx = (p.x - this.x) / (d || 1), nz = (p.z - this.z) / (d || 1); c.vx = nx * 17; c.vz = nz * 17; c.x += nx * 0.6; c.z += nz * 0.6; } g.hurt(this.act === 'charge' ? 15 : 7, this.x, this.z); }
    this.a += turnTo(this.a, to) * Math.min(1, dt * 3); const wind = this.act && this.at < 0.8 ? 1 + Math.sin(this.at * 30) * 0.05 : 1; this.m.position.set(this.x, 3 + Math.sin(this.t * 2) * 0.35 - (this.shield ? 0 : 0.7), this.z); this.m.scale.setScalar(wind); this.m.rotation.y = -this.a; this.m.rotation.z = this.shield ? 0 : Math.sin(this.t * 9) * 0.06;
    const ring = this.m.getObjectByName('ring')!; if (this.n !== 2 && this.n !== 4) ring.rotation.y = this.t * 1.2; else ring.rotation.y = Math.sin(this.t) * 0.2; const sh = this.m.getObjectByName('shield') as THREE.Mesh; (sh.material as THREE.ShaderMaterial).uniforms.t.value = this.t; sh.visible = this.shield; sh.scale.setScalar(1 + Math.sin(this.t * 3) * 0.03);
    if (!this.shield && Math.random() < dt * 14) g.fx.smoke(this.x + Math.random() * 4 - 2, this.z + Math.random() * 4 - 2);
  }
  private hintWave = -1;
}
