/** Arcade driving: speed along the nose, sideways slip that tyres fight, walls and bumps, springs, jumps and spins. */
import { clamp, turnTo } from '../core/util';
import { H, isSolid, K, landOf, rampAt, T, tileAt, W } from '../world/layout';
import { save } from '../core/save';
import { carModel, CARS, seat, type CarModel, type CarSpec } from '../world/models';
export interface Body { x: number; z: number; vx: number; vz: number }
/** Pushes a circle out of walls and water. Returns how hard it hit. */
export function wallHit(b: Body, r: number, ox = 0, oz = 0, bounce = 0.25, solid = isSolid): number {
  let hit = 0; const x = b.x + ox, z = b.z + oz, x0 = Math.floor((x - r) / T), x1 = Math.floor((x + r) / T), z0 = Math.floor((z - r) / T), z1 = Math.floor((z + r) / T);
  for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) {
    if (!solid(tx, tz)) continue;
    const cx = b.x + ox, cz = b.z + oz, px = clamp(cx, tx * T, (tx + 1) * T), pz = clamp(cz, tz * T, (tz + 1) * T); let nx = cx - px, nz = cz - pz, d = Math.hypot(nx, nz);
    if (d >= r) continue;
    if (d < 1e-4) { // centre is inside: leave through the nearest open side
      const s = ([[-1, 0, cx - tx * T], [1, 0, (tx + 1) * T - cx], [0, -1, cz - tz * T], [0, 1, (tz + 1) * T - cz]] as const).filter((q) => !solid(tx + q[0], tz + q[1])).sort((a, c) => a[2] - c[2])[0]; if (!s) continue; nx = s[0]; nz = s[1]; d = -s[2];
    } else { nx /= d; nz /= d; }
    b.x += nx * (r - d); b.z += nz * (r - d); const v = b.vx * nx + b.vz * nz; if (v < 0) { b.vx -= nx * v * (1 + bounce); b.vz -= nz * v * (1 + bounce); hit = Math.max(hit, -v); }
  }
  return hit;
}
/** An island opens when the guardian before it is beaten. */
export const openLand = (d: number): boolean => d < 2 || d > 5 || save.bosses.includes(String(d - 1));
const kind = (tx: number, tz: number): K => tileAt((tx + 0.5) * T, (tz + 0.5) * T), out = (tx: number, tz: number) => tx < -14 || tz < -14 || tx > W + 13 || tz > H + 13;
/** What stops a boat, a helicopter below the roofs, and a hovercraft. */
const SOLID = {
  boat: (tx: number, tz: number): boolean => { const k = kind(tx, tz); return out(tx, tz) || (k !== K.WATER && k !== K.BRIDGE); },
  air: (tx: number, tz: number): boolean => out(tx, tz) || (kind(tx, tz) !== K.WATER && isSolid(tx, tz)),
  hover: (tx: number, tz: number): boolean => { const k = kind(tx, tz); return out(tx, tz) || (k !== K.WATER && (isSolid(tx, tz) || !openLand(landOf(tx, tz)))); },
};
/** Cruising height: above every roof. */
export const SKY = 34;
export interface Drive { gas: number; steer: number; hand: boolean; turbo: boolean }
export type Role = 'parked' | 'player' | 'traffic' | 'guard';
let uid = 1;
export class Car implements Body {
  id = uid++; spec: CarSpec; vx = 0; vz = 0; hp: number; model: CarModel; private rid = ''; slip = 0; role: Role = 'parked'; dead = 0; av = 0;
  // body: height, nose up/down, leaning, and the spin of a crash
  y = 0; vy = 0; pitch = 0; vp = 0; roll = 0; vr = 0; spin = 0; up = false; from0 = { x: 0, z: 0 }; jumped = 0; landed = 0; private ramp = 0;
  // autopilot state
  from = 0; to = 0; wait = 0; stuck = 0; phase = 0; tx = 0; tz = 0; skip = 0; lane = 1;
  /** Helicopter: -1 coming down, 0 on the ground, 1 flying. */
  lift = 0; rot = 0;
  /** How far the wheels have rolled, where the front ones point, and whether the brake lights shine. */
  roll2 = 0; steer = 0; brake = false; private bob = Math.random() * 6;
  constructor(public kind: string, public color: string, public x: number, public z: number, public a: number) { this.spec = CARS[kind]; this.hp = this.spec.hp; this.model = carModel(kind, color); this.sync(); }
  get speed(): number { return Math.hypot(this.vx, this.vz); }
  get fwd(): number { return this.vx * Math.cos(this.a) + this.vz * Math.sin(this.a); }
  /** Ground, ramps, flight and the springs. */
  private ride(dt: number, push: number): void {
    const r = rampAt(this.x, this.z), k = tileAt(this.x, this.z), g = r || (k === K.WALK || k === K.PLAZA || k === K.GRASS || k === K.SAND ? 0.12 : 0), v = this.speed; this.landed = 0;
    if (r > this.y + 0.95 && !this.up) { // the tall end of a ramp is a wall
      const c = this.x - this.vx * dt, e = this.z - this.vz * dt; this.x = c - this.vx * dt; this.z = e - this.vz * dt; this.vx *= -0.35; this.vz *= -0.35; return;
    }
    if (this.y > g + 0.03 && (this.up || this.vy > 1.5 || this.y > g + 0.35)) {
      if (!this.up) { this.up = true; this.from0 = { x: this.x, z: this.z }; } this.vy -= 21 * dt; this.y += this.vy * dt; const t = clamp(this.vy * 0.02, -0.28, 0.3); if (Math.abs(this.vp) < 2) this.pitch += (t - this.pitch) * Math.min(1, dt * 3); this.pitch += this.vp * dt; this.roll += this.vr * dt;
      if (this.y <= g) { this.y = g; this.landed = Math.max(0.01, -this.vy); this.jumped = Math.hypot(this.x - this.from0.x, this.z - this.from0.z); this.up = false; this.pitch = turnTo(0, this.pitch); this.roll = turnTo(0, this.roll); this.vp = clamp(-this.vy * 0.2, -2.4, 2.4); this.vr *= 0.3; if (this.vy < -7) { this.vy *= -0.24; this.up = true; } else this.vy = 0; }
    } else {
      if (r) { const rate = (r - this.y) / dt; this.vy = clamp(rate, 0, 12); if (this.ramp === 0) this.vp += v * 0.05; this.y = r; } else if (this.vy > 1.5) { this.y += this.vy * dt; } else { const old = this.y; this.y += (g - this.y) * Math.min(1, dt * 16); this.vy = 0; if (Math.abs(g - old) > 0.08) { this.vp += (g > old ? 1 : -1) * Math.min(1.1, v * 0.05); this.vr += (Math.random() - 0.5) * Math.min(1.2, v * 0.06); } }
      const lean = clamp(this.av * this.fwd * 0.0026, -0.085, 0.085), want = clamp(push * 0.0026, -0.075, 0.06) + (r ? 0.28 * Math.sign(this.fwd || 1) * (rampAt(this.x + Math.cos(this.a), this.z + Math.sin(this.a)) >= r ? 1 : -1) : 0); this.vp += ((want - this.pitch) * 150 - this.vp * 13) * dt; this.pitch += this.vp * dt; this.vr += ((lean - this.roll) * 130 - this.vr * 11) * dt; this.roll += this.vr * dt;
    }
    this.ramp = r;
  }
  /** Thrown by a blast. */
  fling(vx: number, vz: number, lift: number): void { const m = Math.max(0.6, this.spec.mass); this.vx += vx / m; this.vz += vz / m; this.vy = Math.max(this.vy, lift / m); if (!this.up) this.from0 = { x: this.x, z: this.z }; this.up = true; this.y += 0.05; this.vp += (Math.random() - 0.5) * lift * 0.5 / m; this.vr += (Math.random() < 0.5 ? -1 : 1) * lift * 0.35 / m; this.spin += (Math.random() - 0.5) * lift * 0.5 / m; }
  /** Boats, the hovercraft and helicopters: they glide, and their noses follow the speed. */
  private glide(dt: number, d: Drive, boost: number): number {
    const S = this.spec, mode = S.mode!, c = Math.cos(this.a), s = Math.sin(this.a), max = S.max * boost, air = mode === 'air'; let f = this.vx * c + this.vz * s, q = -this.vx * s + this.vz * c; const f0 = f; this.bob += dt; this.landed = 0; this.up = false;
    if (air) { if (this.dead) this.lift = -1; else if (!this.lift && d.gas > 0) this.lift = 1; const go = this.lift > 0 ? 1 : this.lift < 0 ? 0.7 : 0; this.rot += dt * (this.dead ? 6 : this.lift ? 30 : 0); const vy = this.dead ? -17 : this.lift > 0 ? clamp((SKY - this.y) * 1.6, -9, 13) : this.lift < 0 ? -clamp(this.y * 1.5 + 1.5, 2, 13) : 0; this.vy += (vy - this.vy) * Math.min(1, dt * 3); this.y += this.vy * dt; if (this.y <= 0.12 && this.vy <= 0) { this.y = 0.12; this.vy = 0; if (this.lift < 0) this.lift = 0; } const free = clamp((this.y - 1) / 9, 0, 1) * go; if (d.gas > 0) f += S.acc * Math.max(0, 1 - f / (max * Math.max(0.15, free))) * dt; else if (d.gas < 0) f -= S.acc * 0.9 * Math.max(0, 1 + f / (max * 0.45)) * free * dt; else f *= Math.exp(-0.7 * dt); if (!free) { f *= Math.exp(-5 * dt); q *= Math.exp(-5 * dt); } if (this.lift < 0) { f *= Math.exp(-1.6 * dt); q *= Math.exp(-1.6 * dt); } }
    else if (d.gas > 0) f += S.acc * Math.max(0, 1 - f / max) * dt; else if (d.gas < 0) f += (f > 0 ? S.acc * 1.5 : S.acc * 0.6 * Math.max(0, 1 + f / (max * 0.35))) * d.gas * dt; else f *= Math.exp(-0.55 * dt);
    if (d.hand) f *= Math.exp(-1.6 * dt); if (f > max) f += (max - f) * Math.min(1, dt * 2); q *= Math.exp(-S.grip * (d.hand ? 0.5 : 1) * dt); this.slip = 0;
    const bite = air ? (this.y > 1.5 ? 1 : 0) : mode === 'hover' ? 0.55 + 0.45 * clamp(Math.abs(f) / 8, 0, 1) : clamp(Math.abs(f) / 6, 0.12, 1) * (f < -0.5 ? -1 : 1); this.av += (d.steer * S.turn * bite - this.av) * Math.min(1, dt * (air ? 5 : 4)); this.spin *= Math.exp(-2 * dt); this.a += (this.av + this.spin) * dt; this.vx = c * f - s * q; this.vz = s * f + c * q; this.x += this.vx * dt; this.z += this.vz * dt;
    if (!air) { const wet = tileAt(this.x, this.z) === K.WATER || mode === 'boat', want = wet ? -2.05 + Math.sin(this.bob * 1.7) * 0.09 : 0.3 + Math.sin(this.bob * 6) * 0.03; this.y += (want - this.y) * Math.min(1, dt * 7); if (this.dead && wet) this.y -= dt * 6; }
    const acc = (f - f0) / dt, nose = air ? -clamp(f / max, -0.5, 1) * 0.2 - clamp(acc * 0.004, -0.1, 0.1) : clamp(f / max, 0, 1) * (mode === 'boat' ? 0.1 : 0.03) + Math.sin(this.bob * 1.3) * 0.015, tip = air ? this.av * 0.16 : -this.av * clamp(f / max, 0, 1) * 0.14 + Math.sin(this.bob) * 0.02; this.pitch += (nose - this.pitch) * Math.min(1, dt * 3); this.roll += (tip - this.roll) * Math.min(1, dt * 4);
    if (air && this.y > SKY - 3) { const lim = (v: number, a: number, b: number) => clamp(v, a, b); this.x = lim(this.x, -13 * T, (W + 13) * T); this.z = lim(this.z, -13 * T, (H + 13) * T); return 0; }
    const r = S.w * 0.5, k = S.l * 0.5 - r, X = Math.cos(this.a) * k, Z = Math.sin(this.a) * k, no = SOLID[mode]; return Math.max(wallHit(this, r, X, Z, 0.25, no), wallHit(this, r, -X, -Z, 0.25, no));
  }
  step(dt: number, d: Drive, boost = 1, gripUp = 1): number {
    if (this.spec.mode) return this.glide(dt, d, boost);
    if (this.up && this.y > 0.3) { // no road under the wheels: only a little turning
      this.av *= Math.exp(-1.5 * dt); this.a += (this.av + this.spin + d.steer * 0.35) * dt; this.x += this.vx * dt; this.z += this.vz * dt; this.slip = 0; this.ride(dt, 0); const r = this.spec.w * 0.5, k = this.spec.l * 0.5 - r; return Math.max(wallHit(this, r, Math.cos(this.a) * k, Math.sin(this.a) * k), wallHit(this, r, -Math.cos(this.a) * k, -Math.sin(this.a) * k));
    }
    this.steer += (d.steer * 0.48 - this.steer) * Math.min(1, dt * 10); this.brake = d.gas < 0 && this.fwd > 1 || d.hand;
    const c = Math.cos(this.a), s = Math.sin(this.a); let f = this.vx * c + this.vz * s; const f0 = f; this.roll2 += clamp(d.hand ? 0 : f * 2.4, -21, 21) * dt; let q = -this.vx * s + this.vz * c; const S = this.spec, max = S.max * boost;
    if (d.gas > 0) f += (f < 0 ? S.acc * 2.4 : S.acc * boost * Math.max(0, 1 - f / max)) * d.gas * dt; else if (d.gas < 0) f += (f > 0 ? S.acc * 2.6 : S.acc * 0.8 * Math.max(0, 1 + f / (max * 0.42))) * d.gas * dt; else f *= Math.exp(-0.65 * dt);
    if (d.hand) f *= Math.exp(-1.3 * dt); if (f > max) f += (max - f) * Math.min(1, dt * 2);
    const g = S.grip * gripUp * (d.hand ? 0.24 : 1); q *= Math.exp(-g * dt); this.slip = clamp(Math.abs(q) / 9, 0, 1);
    const bite = clamp(Math.abs(f) / 7, 0, 1) * Math.sign(f), want = d.steer * S.turn * bite * (1 - 0.42 * clamp(Math.abs(f) / 40, 0, 1)) * (d.hand ? 1.45 : 1); this.av += (want - this.av) * Math.min(1, dt * 11); this.spin *= Math.exp(-(d.hand ? 1.6 : 3) * dt); this.a += (this.av + this.spin) * dt;
    this.vx = c * f - s * q; this.vz = s * f + c * q; this.x += this.vx * dt; this.z += this.vz * dt; this.ride(dt, (f - f0) / dt);
    const r = S.w * 0.5, k = S.l * 0.5 - r; return Math.max(wallHit(this, r, Math.cos(this.a) * k, Math.sin(this.a) * k), wallHit(this, r, -Math.cos(this.a) * k, -Math.sin(this.a) * k));
  }
  /** Steers towards a point. */
  seek(x: number, z: number, top: number): Drive { const t = turnTo(this.a, Math.atan2(z - this.z, x - this.x)), f = this.fwd, slow = Math.abs(t) > 0.7 ? 0.45 : 1; return { gas: f < top * slow ? 1 : f > top * slow + 4 ? -0.7 : 0, steer: clamp(t * 2.4, -1, 1), hand: false, turbo: false }; }
  sync(): void { const M = this.model; if (M.wheels) M.wheels.set(this.roll2, this.steer); M.tail.scale.setScalar(this.brake ? 6.4 : 4); if (this.spec.two) { const r = this.role === 'player' ? 'hero' : this.role === 'parked' || this.dead ? 'none' : 'other'; if (r !== this.rid) { this.rid = r; seat(this.model, r, save.look, this.kind); } } this.model.beams.visible = this.role !== 'parked' && !this.dead; if (this.model.rotor) { this.model.rotor.rotation.y = this.rot; this.model.rotor.children[0].visible = this.lift !== 0; } this.model.position.set(this.x, this.y + 0.02 + Math.abs(Math.sin(this.roll)) * this.spec.w * 0.42 * (this.up ? 0 : 1), this.z); this.model.rotation.set(this.spec.two && !this.up && !this.spec.mode ? this.roll * 4 : this.roll, -this.a, this.pitch, 'YXZ'); this.model.shade.position.y = 0.05 - this.y; this.model.shade.scale.x = this.spec.l * (1.45 + this.y * 0.2); }
}
/** Two cars touch: push apart and share the speed. Returns the strength of the hit. */
export function bump(a: Car, b: Car): number {
  let most = 0; if (Math.abs(a.y - b.y) > 1.35) return 0; if (Math.abs(a.x - b.x) > 9 || Math.abs(a.z - b.z) > 9) return 0;
  for (const i of a.spec.l > 7 ? [-1, 0, 1] : [-1, 1]) for (const j of b.spec.l > 7 ? [-1, 0, 1] : [-1, 1]) {
    const ra = a.spec.w * 0.52, rb = b.spec.w * 0.52, ka = (a.spec.l / 2 - ra) * i, kb = (b.spec.l / 2 - rb) * j, ax = Math.cos(a.a) * ka, az = Math.sin(a.a) * ka, dx = a.x + ax - b.x - Math.cos(b.a) * kb, dz = a.z + az - b.z - Math.sin(b.a) * kb, d = Math.hypot(dx, dz), over = ra + rb - d;
    if (over <= 0 || d < 1e-4) continue; const nx = dx / d, nz = dz / d, ma = a.spec.mass, mb = b.spec.mass, wa = mb / (ma + mb), wb = 1 - wa; a.x += nx * over * wa; a.z += nz * over * wa; b.x -= nx * over * wb; b.z -= nz * over * wb;
    const v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (v < 0) { const J = -v * 1.3; a.vx += nx * J * wa; a.vz += nz * J * wa; b.vx -= nx * J * wb; b.vz -= nz * J * wb; { // a hit away from the middle turns the car
      const px = b.x + Math.cos(b.a) * kb + nx * rb, pz = b.z + Math.sin(b.a) * kb + nz * rb, turn = (c: Car, s: number, w: number) => { const t = ((px - c.x) * nz - (pz - c.z) * nx) * s * J * w * 0.055 * (c.role === 'player' ? 0.45 : 1); c.spin = clamp(c.spin + t, -5, 5); c.vr += (Math.random() - 0.5) * J * w * 0.12; c.vp += (Math.random() - 0.5) * J * w * 0.08; if (J * w > 9 && c.role !== 'player') { c.vy = Math.max(c.vy, 2.6); } }; turn(a, 1, wa); turn(b, -1, wb); } most = Math.max(most, -v); }
  }
  return most;
}
