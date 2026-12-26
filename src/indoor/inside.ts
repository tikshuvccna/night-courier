/** Walking around inside a building. The city outside stands still, only the seven-minute meter goes on. */
import * as THREE from 'three';
import { engine, mood, sfx } from '../core/audio';
import { input } from '../core/input';
import { save, store } from '../core/save';
import { clamp, dist, turnTo, type V2 } from '../core/util';
import type { Game } from '../game/game';
import type { UI } from '../ui/ui';
import { rainy } from '../world/mat';
import { eye } from '../world/mesh';
import { doors, type Door } from '../world/layout';
import { carModel, hold, PAINTS, walkPose, type CarModel } from '../world/models';
import { arcade, records } from './arcade';
import { casino } from './casino';
import { coffee, jobs, kiosk, lessons, rest, trophies, wardrobe } from './counter';
import { buildRoom, type Room, type Station } from './rooms';
/** The rooms stand far out at sea, where nobody can go. */
const RX = -620, RZ = -620, MUSIC: Record<string, number> = { casino: 9, arcade: 10 };
export class Inside {
  on = false; door: Door | null = null; room: Room | null = null; me: V2 & { a: number; vx: number; vz: number } = { x: 0, z: 0, a: 0, vx: 0, vz: 0 }; near: Station | null = null;
  /** A new car or colour was chosen while the player came on foot: it waits outside. */
  fresh = false; private walk = 0; private hop = 0; private hopV = 0; private look: V2 = { x: 0, z: 0 }; private cool = 0; private car: CarModel | null = null; private carKey = ''; private lost = 0; private gone = false;
  constructor(private g: Game) {}
  /** A door the player can use right now. */
  at(p: V2): Door | null { for (const d of doors) if (d.kind !== 'garage' && Math.abs(p.x - d.x) < 2.4 && p.z > d.z - 0.5 && p.z < d.z + 4.2) return d; return null; }
  async enter(d: Door): Promise<void> {
    const g = this.g; if (this.on || g.busy) return; sfx.door(); this.gone = false; await g.ui.fade(() => this.show(d)); g.ui.card(d.name, d.kind === 'garage' ? '' : g.wanted > 0 ? 'כאן לא יחפשו אתכם' : 'ברוכים הבאים', 'start');
  }
  private show(d: Door): void {
    const g = this.g; this.on = true; this.door = d; this.fresh = false; this.lost = 0; this.room = buildRoom(d.kind); const r = this.room; r.group.position.set(RX, 0, RZ); g.scene.add(r.group); Object.assign(this.me, { x: 0, z: r.d / 2 - 1.9, a: -Math.PI / 2, vx: 0, vz: 0 }); this.look = { x: 0, z: r.d / 2 - 4 }; this.hop = this.hopV = 0; this.cool = 0.5;
    document.body.classList.add('indoor'); engine(false, 0, 0); g.sun.intensity = 2.1; g.sun.color.set('#fff1dc'); g.hemi.intensity = 2; g.ui.nums0(); if (g.wanted > 0) for (const c of [...g.cars]) if (c.role === 'guard') g.scrap(c); if (g.wanted > 0) for (const f of g.foes) if (f.law) f.die(true); this.lift();
  }
  /** Back to the street, in front of the same door. */
  async leave(): Promise<void> { if (!this.on || this.gone) return; this.gone = true; sfx.door(); await this.g.ui.fade(() => this.close()); }
  /** `silent` = the player is being moved somewhere else anyway. */
  close(silent = false): void {
    if (!this.on) return; const g = this.g, d = this.door!; this.on = false; this.gone = false; this.near = null; this.car?.removeFromParent(); this.car?.free(); this.car = null; this.carKey = ''; this.room?.free(); this.room = null; document.body.classList.remove('indoor'); g.sun.intensity = 1.9; g.sun.color.set('#b4c2ff'); g.hemi.intensity = 1.45; mood.danger = 0; g.body.visible = !g.car; g.settle();
    if (!silent && !g.car) { Object.assign(g.me, d.kind === 'garage' ? { vx: 0, vz: 0 } : { x: d.x, z: d.z + 2, vx: 0, vz: 0, a: Math.PI / 2 }); g.settle(); if (this.fresh) g.swapCar(); } this.fresh = false; store();
  }
  /** The player's own car on the workshop lift. */
  private lift(): void {
    const r = this.room; if (!r?.car) return; const kind = this.g.car && !this.g.car.spec.mode ? this.g.car.kind : save.car, key = kind + save.paint; if (key === this.carKey) return; this.carKey = key; this.car?.removeFromParent(); this.car?.free(); this.car = carModel(kind, PAINTS[save.paint]); this.car.position.set(RX + r.car[0], 0.42, RZ + r.car[1]); this.car.beams.visible = false; this.g.scene.add(this.car);
  }
  private act(s: Station): void {
    const g = this.g, ui = g.ui as UI, a = s.act; sfx.click(); if (a === 'up' || a === 'gear' || a === 'car' || a === 'paint') ui.workshop(a); else if (a === 'kiosk') kiosk(ui, g); else if (a === 'coffee') coffee(ui, g); else if (a === 'jobs') jobs(ui, g, this.door!.d); else if (a === 'wear') wardrobe(ui, g, this.door!.kind === 'home'); else if (a === 'bed') void rest(ui, g); else if (a === 'trophies') trophies(ui); else if (a === 'pc') lessons(ui, g); else if (a === 'records') records(ui); else if (a.startsWith('arc:')) arcade(ui, a.slice(4)); else casino(ui, a);
  }
  /** Time goes on in here too, also while a machine is being played. */
  time(dt: number): void { const g = this.g, open = document.getElementById('screen')!.classList; if (!g.busy || open.contains('arcade') || open.contains('casino')) g.roaming(dt); }
  tick(dt: number): void {
    const g = this.g, r = this.room, m = this.me; if (!r) return; mood.menu = false; mood.danger = 0; mood.district = MUSIC[this.door!.kind] ?? 11; this.cool -= dt;
    let x = input.stick.on ? input.stick.x : Number(input.held('right')) - Number(input.held('left')), z = input.stick.on ? input.stick.z : Number(input.held('down')) - Number(input.held('up')); const q = Math.hypot(x, z); if (q > 1) { x /= q; z /= q; } const run = input.held('turbo') ? 7.6 : 5.6, k = Math.min(1, dt * 12); m.vx += (x * run - m.vx) * k; m.vz += (z * run - m.vz) * k; m.x += m.vx * dt; m.z += m.vz * dt; if (q > 0.1) m.a += turnTo(m.a, Math.atan2(z, x)) * Math.min(1, dt * 14);
    const R = 0.42; for (const [x0, z0, x1, z1] of r.solids) { const cx = clamp(m.x, x0, x1), cz = clamp(m.z, z0, z1), dx = m.x - cx, dz = m.z - cz, d = Math.hypot(dx, dz); if (d >= R) continue; if (d > 0.001) { m.x = cx + dx / d * R; m.z = cz + dz / d * R; } else { const e = [m.x - x0, x1 - m.x, m.z - z0, z1 - m.z], i = e.indexOf(Math.min(...e)); if (i === 0) m.x = x0 - R; else if (i === 1) m.x = x1 + R; else if (i === 2) m.z = z0 - R; else m.z = z1 + R; } }
    for (const p of r.people) { const dx = m.x - p.position.x, dz = m.z - p.position.z, d = Math.hypot(dx, dz); if (d < 0.8 && d > 0.01) { m.x += dx / d * (0.8 - d); m.z += dz / d * (0.8 - d); } }
    const gate = Math.abs(m.x) < 1.35; m.x = clamp(m.x, -r.w / 2 + R, r.w / 2 - R); m.z = clamp(m.z, -r.d / 2 + R, r.d / 2 - (gate ? 0.05 : R));
    if (input.hit('jump') && this.hop <= 0) { this.hopV = 7.4; this.hop = 0.01; sfx.boing(); } if (this.hop > 0) { this.hopV -= 21 * dt; this.hop += this.hopV * dt; if (this.hop <= 0) { this.hop = 0; sfx.thud(); } }
    const v = Math.hypot(m.vx, m.vz); this.walk += v * dt * 1.9; hold(g.body, ''); walkPose(g.body, this.walk, clamp(v / 6, 0, 1) * 0.85, 0, g.time * 2);
    // what is close enough to use
    let best = 1e9; this.near = null; for (const s of r.stations) { const d = dist(s, m); if (d < s.r && d < best) { best = d; this.near = s; } } const out = m.z > r.d / 2 - 1.3 && gate; g.ui.prompt(this.near ? this.near.text : out ? 'לצאת לרחוב' : ''); const use = input.hit('use') || input.hit('exit');
    if (this.cool <= 0) { if (use && this.near) { this.act(this.near); return; } if (gate && m.z > r.d / 2 - 0.35 || (use && out)) { void this.leave(); return; } }
    // nobody searches inside: the stars go out one by one
    if (g.wanted > 0) { this.lost += dt; if (this.lost > 4) { this.lost = 0; g.wanted--; g.arms.cooled(g.wanted); sfx.bit(); g.ui.toast(g.wanted ? 'ירד כוכב. נשארו ' + g.wanted : 'הפקחים התייאשו והלכו', 'good'); if (!g.wanted) g.ui.card('נעלמתם', 'אפשר לצאת', 'win'); } } this.lift(); g.waiting();
  }
  /** 0..1 until the next star goes out. */
  get fade(): number { return this.lost / 4; }
  view(dt: number): void {
    const g = this.g, r = this.room!, m = this.me, b = g.body; b.visible = true; b.position.set(RX + m.x, this.hop, RZ + m.z); b.rotation.y = -m.a; r.tick(g.time); r.people.forEach((p, i) => walkPose(p, 0, 0, 0, g.time * 1.8 + i));
    const tall = innerHeight > innerWidth, h = tall ? 12 : 10.4, ax = Math.max(0, r.w / 2 - (tall ? 3.6 : 7.5)), K = Math.min(1, dt * 5); this.look.x += (clamp(m.x, -ax, ax) - this.look.x) * K; this.look.z += (clamp(m.z, -r.d / 2 + 3.6, r.d / 2 - 3.4) - this.look.z) * K; const X = RX + this.look.x, Z = RZ + this.look.z; g.cam.position.set(X, h, Z + h * 0.78); g.cam.lookAt(X, tall ? 0.6 : 1.5, Z - (tall ? 0.4 : 1.1)); eye.value.set(1e5, 1, 0); rainy.value = 0;
    g.sun.target.position.set(X, 0, Z); g.sun.position.set(X - 12, 42, Z + 20); g.hemi.color.set(r.tint); if (this.car) this.car.rotation.y = 0; g.fx.step(dt, X, Z, false, g.cam.quaternion); g.mates.draw(dt); g.show();
  }
  /** Everything a room draws with, so the graphics card meets it before the game starts. */
  warm(): THREE.Object3D { const r = buildRoom('cafe'); return r.group; }
}
