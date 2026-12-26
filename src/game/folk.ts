/** People on the pavements. They walk, run away, jump aside. Whoever is hit flies, sits down dizzy with stars around the head, and vanishes in a puff. Nobody is ever hurt. */
import { sfx } from '../core/audio';
import { save, store } from '../core/save';
import { dist, turnTo, type V2 } from '../core/util';
import { isSolid, K, T, tileAt } from '../world/layout';
import { dizzyPose, hold, passer, tumblePose, walkPose, type Person } from '../world/people';
import { wallHit, type Body } from './car';
import type { Game } from './game';
import { floor } from './loose';
/** out: '' walking, 'spin' = hit by a signal, 'fly' = in the air, 'sit' = on the ground with stars. */
export interface Ped extends Body { m: Person; a: number; t: number; v: number; dodge: number; dir: number; fear: number; y: number; vy: number; out: '' | 'spin' | 'fly' | 'sit'; ot: number; turn: number; nerve: number; cool: number }
const HEAD = 2.25;
export class Folk {
  list: Ped[] = []; private told = false; private saved = 0;
  constructor(public g: Game) {}
  private add(m = passer()): Ped { this.g.scene.add(m); const p: Ped = { m, x: -999, z: -999, vx: 0, vz: 0, a: 0, t: 0, v: 1.6 + Math.random() * 1.4, dodge: 0, dir: 0, fear: 0, y: 0, vy: 0, out: '', ot: 0, turn: 0, nerve: Math.random(), cool: 0 }; this.list.push(p); return p; }
  /** Keeps the pavements around the player busy. */
  fill(max: number): void {
    const me = this.g.me; while (this.list.length < max) this.add(); while (this.list.length > max + 6) this.list.pop()!.m.removeFromParent();
    for (const p of this.list) if (dist(p, me) > 85) for (let k = 0; k < 6; k++) { const a = Math.random() * 7, r = 48 + Math.random() * 28, x = me.x + Math.cos(a) * r, z = me.z + Math.sin(a) * r; if (tileAt(x, z) !== K.WALK) continue; this.reset(p, (Math.floor(x / T) + 0.5) * T, (Math.floor(z / T) + 0.5) * T); p.dir = Math.floor(Math.random() * 4); break; }
  }
  private reset(p: Ped, x: number, z: number): void { p.x = x; p.z = z; p.vx = p.vz = p.vy = p.y = p.fear = p.dodge = p.ot = 0; p.out = ''; p.m.visible = true; p.m.scale.setScalar(1.15); p.m.rotation.set(0, 0, 0); p.nerve = Math.random(); }
  /** Someone steps out of a car and runs. */
  leaves(x: number, z: number, a: number, scared: number): void { const me = this.g.me, p = this.list.find((q) => !q.out && dist(q, me) > 40) ?? (this.list.length < 40 ? this.add() : null); if (!p) return; this.reset(p, x - Math.sin(a) * 2.4, z + Math.cos(a) * 2.4); p.dodge = 0.5; p.cool = 1.5; p.vx = -Math.sin(a) * 7; p.vz = Math.cos(a) * 7; p.fear = scared; }
  /** A raider who lost: flies back, sits down dizzy, vanishes, and comes back one day as an honest passer-by. */
  fallen(m: Person, x: number, z: number, vx: number, vz: number): void { hold(m, ''); this.g.scene.add(m); const p = this.add(m); this.reset(p, x, z); this.hit(p, vx || 1, vz, 11, false); }
  scare(at: V2, r: number, t: number): number { let n = 0; for (const p of this.list) if (!p.out && dist(p, at) < r) { p.fear = t; n++; } return n; }
  /** Somebody was hit. force = metres a second; big ones fly. */
  hit(p: Ped, vx: number, vz: number, force: number, mine: boolean): boolean {
    if (p.out || p.x < -900) return false; const g = this.g, v = Math.hypot(vx, vz) || 1; p.fear = 0; p.dodge = 0; p.ot = 0; p.turn = (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 5);
    if (force > 7) { p.out = 'fly'; p.vx = vx / v * Math.min(17, force * 0.75); p.vz = vz / v * Math.min(17, force * 0.75); p.vy = Math.min(9.5, 3.4 + force * 0.24); g.fx.burst(p.x, p.z, '#fff3b0', 7, 7); sfx.boing(); } else { p.out = 'spin'; p.vx = vx / v * 3; p.vz = vz / v * 3; g.fx.burst(p.x, p.z, '#ffe27a', 5, 5, 2); } sfx.dizzy();
    if (mine) { save.dizzy++; if (!this.told && save.dizzy < 3) { this.told = true; g.ui.toast('רק סחרחורת. עוד רגע הם נעלמים הביתה.'); } if (++this.saved > 5) { this.saved = 0; store(); } g.arms.addHeat(force > 7 ? 9 : 6); this.scare(p, 13, 4.5); } return true;
  }
  /** Everyone near a wave or a blast. */
  wave(x: number, z: number, r: number, force: number, mine: boolean): void { for (const p of this.list) { const d = dist(p, { x, z }); if (d < r) this.hit(p, p.x - x, p.z - z, force * (1 - d / r * 0.5), mine); else if (d < r + 11) p.fear = 4; } }
  splash(x: number, z: number): void { for (const p of this.list) if (!p.out && Math.hypot(p.x - x, p.z - z) < 1.6) p.fear = 1.5; }
  private puff(p: Ped): void { this.g.fx.poof(p.x, p.z); sfx.poof(); this.reset(p, -999, -999); p.m.visible = false; }
  private dizzy(p: Ped, dt: number): void {
    const g = this.g; p.ot += dt; const o = p.m;
    if (p.out === 'fly') {
      p.vy -= 23 * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; wallHit(p, 0.5, 0, 0, 0.5); if (p.y <= 0) { p.y = 0; if (p.vy < -4) { p.vy *= -0.36; p.vx *= 0.6; p.vz *= 0.6; p.turn *= 0.6; g.fx.burst(p.x, p.z, '#cfd8f5', 3, 4, 0.3); sfx.thud(); } else { p.out = 'sit'; p.ot = 0; } }
      p.a += p.turn * 0.4 * dt; tumblePose(o, p.ot * 9); o.rotation.set(0, -p.a, p.out === 'sit' ? 0 : -p.ot * p.turn * 0.7); o.position.set(p.x, floor(p.x, p.z) + p.y + 0.35, p.z); return;
    }
    p.vx *= Math.exp(-3 * dt); p.vz *= Math.exp(-3 * dt); p.x += p.vx * dt; p.z += p.vz * dt; wallHit(p, 0.5, 0, 0, 0.2); const sit = p.out === 'sit', life = sit ? 2.7 : 2.3, end = Math.max(0, p.ot - life) / 0.35;
    if (!sit) { p.a += p.turn * dt * Math.max(0.35, 1 - p.ot * 0.3); p.x += Math.cos(p.ot * 5) * dt * 1.1; p.z += Math.sin(p.ot * 5) * dt * 1.1; } dizzyPose(o, p.ot, sit); o.rotation.set(Math.sin(p.ot * 5) * 0.13, -p.a - end * 9, Math.cos(p.ot * 5) * 0.13); o.position.set(p.x, floor(p.x, p.z) + (sit ? -0.82 : 0) + end * 0.8, p.z); o.scale.setScalar(1.15 * Math.max(0.02, 1 - end)); g.fx.stars.push([p.x, (sit ? HEAD - 0.82 : HEAD) + floor(p.x, p.z), p.z, p.ot]); if (end >= 1) this.puff(p);
  }
  step(dt: number): void {
    const g = this.g, me = g.me;
    for (const p of this.list) {
      if (p.x < -900) continue; if (p.out) { this.dizzy(p, dt); continue; } p.dodge -= dt; p.cool -= dt; p.fear -= dt;
      for (const c of g.cars) {
        const dx = p.x - c.x, dz = p.z - c.z, r = Math.hypot(dx, dz); if (r > 13 || c.y > 1.7 || c.y < -1) continue; const v = c.speed, cs = Math.cos(c.a), sn = Math.sin(c.a), f = dx * cs + dz * sn, s = -dx * sn + dz * cs, mine = c === g.car;
        if (Math.abs(f) < c.spec.l / 2 + 0.35 && Math.abs(s) < c.spec.w / 2 + 0.35) { if (v > (mine ? 5 : 8) && p.cool <= 0) { this.hit(p, c.vx + dx * 2, c.vz + dz * 2, v, mine); if (mine) { g.fx.shake += 0.12; c.vx *= 0.97; c.vz *= 0.97; } break; } const k = c.spec.w / 2 + 0.4 - Math.abs(s), d = Math.sign(s) || 1; p.x += -sn * d * k; p.z += cs * d * k; }
        // everyone sees traffic coming; only some are quick enough for a racing courier
        if (v > 5 && f > 0 === c.fwd > 0 && r < 4 + v * 0.3 && Math.abs(s) < c.spec.w / 2 + 1.6 && p.dodge <= 0 && (!mine || p.nerve < 0.38)) { const d = -c.vz * dx + c.vx * dz > 0 ? 1 : -1; p.vx = -c.vz / v * d * 9; p.vz = c.vx / v * d * 9; p.dodge = 0.55; p.fear = 2; p.nerve = Math.random(); }
      }
      if (p.out) continue; if (!g.car && g.arms.dashT > 0 && dist(p, me) < 1.4) { this.hit(p, me.vx, me.vz, 12, true); continue; }
      if (p.fear > 0 && p.dodge <= 0) { const q = Math.atan2(p.z - me.z, p.x - me.x) + Math.sin(p.t * 0.4) * 0.5, k = Math.min(1, dt * 5); p.vx += (Math.cos(q) * 6.6 - p.vx) * k; p.vz += (Math.sin(q) * 6.6 - p.vz) * k; } else if (p.dodge <= 0) { const D = [[1, 0], [0, 1], [-1, 0], [0, -1]][p.dir], nx = p.x + D[0] * 3.4, nz = p.z + D[1] * 3.4, k = tileAt(nx, nz); if ((k !== K.WALK && k !== K.PLAZA && k !== K.GRASS) || isSolid(Math.floor(nx / T), Math.floor(nz / T))) p.dir = (p.dir + (Math.random() < 0.5 ? 1 : 3)) % 4; p.vx = D[0] * p.v; p.vz = D[1] * p.v; }
      p.x += p.vx * dt; p.z += p.vz * dt; wallHit(p, 0.5, 0, 0, 0); const v = Math.hypot(p.vx, p.vz); if (v > 0.1) p.a += turnTo(p.a, Math.atan2(p.vz, p.vx)) * Math.min(1, dt * 9); p.t += v * dt * 2.4; const hop = p.dodge > 0 ? Math.sin((0.55 - p.dodge) / 0.55 * Math.PI) * 1.3 : 0; p.m.position.set(p.x, floor(p.x, p.z) + hop, p.z); p.m.rotation.set(0, -p.a, 0); walkPose(p.m, p.t, p.fear > 0 ? 1 : 0.6); if (p.fear > 0) for (const a of p.m.arms) a.rotation.z = 2.7 + Math.sin(p.t * 2) * 0.25;
    }
  }
}
