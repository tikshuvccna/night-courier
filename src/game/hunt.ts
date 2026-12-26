/** What the wardens know: who sees the player, where they saw them last, and how the stars go away. */
import { save } from '../core/save';
import { dist, pick, type V2 } from '../core/util';
import { isSolid, K, nodes, spots, T, tileAt, yardsAt } from '../world/layout';
import type { Game } from './game';

/** Seconds out of sight for one star, and seconds of quiet driving for one star even when they are close. */
export const LOSE = 4, QUIET = 12;
export class Hunt {
  /** Somebody sees the player right now. */
  seen = false; last: V2 = { x: 0, z: 0 }; quiet = 0; hide = ''; private blind = 9; private plan = new Map<object, V2 & { t: number }>();
  constructor(private g: Game) {}
  /** Any trouble starts the quiet clock again. */
  crime(): void { this.quiet = 0; }
  /** A place where only somebody very close can notice the player. */
  private cover(): string {
    const g = this.g, me = g.me, c = g.car; if (g.high || this.quiet < 1.5) return '';
    if (!c) { if (tileAt(me.x, me.z) === K.GRASS) return 'בין השיחים'; if (yardsAt(me)) return 'בחצר'; }
    else if (c.speed < 1.2 && !c.spec.mode) { if (spots.some((s) => dist(s, me) < 4)) return 'רכב חונה'; if (yardsAt(me)) return 'בחצר'; }
    return '';
  }
  /** From how far the player is noticed: slow and small is hard to see. */
  private range(): number { const g = this.g, v = Math.hypot(g.me.vx, g.me.vz); if (this.hide) return 6.5; if (!g.car) return v > 9.5 ? 22 : 16; return g.turboOn || v > 30 ? 36 : v > 14 ? 28 : 20; }
  private clear(a: V2, b: V2): boolean { const n = Math.ceil(dist(a, b) / 2.5); for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (isSolid(Math.floor(x / T), Math.floor(z / T)) && tileAt(x, z) !== K.WATER) return false; } return true; }
  step(dt: number, eyes: (V2 & { high?: boolean })[]): void {
    const g = this.g, me = g.me; this.hide = this.cover(); const R = this.range(), v = Math.hypot(me.vx, me.vz); this.quiet += !g.turboOn && v < 27 ? dt : dt * 0.5;
    if (eyes.some((e) => dist(e, me) < R && (e.high || dist(e, me) < 5 || this.clear(e, me)))) { this.blind = 0; this.last = { x: me.x, z: me.z }; } else this.blind += dt;
    const was = this.seen; this.seen = this.blind < 0.7; if (this.seen !== was) this.plan.clear(); if (this.seen) g.calmT = 0; else if (this.hide) g.calmT += dt * 0.6;
  }
  /** Where a warden goes: to the player, or around the last place where the player was seen. */
  prey(who: V2): V2 {
    if (this.seen || this.g.wanted <= 0) return this.g.me; let p = this.plan.get(who); if (!p) this.plan.set(who, p = { ...this.last, t: this.g.time + 9 }); else if (dist(p, who) < 13 || p.t < this.g.time) { const near = nodes.filter((n) => dist(n, this.last) < 95); const n = near.length ? pick(near) : this.last; this.plan.set(who, p = { x: n.x, z: n.z, t: this.g.time + 9 }); } return p;
  }
  /** Help comes from behind: nobody appears in front of a player who is getting away. */
  behind(n: V2): boolean { const m = this.g.me; return (n.x - m.x) * m.vx + (n.z - m.z) * m.vz <= 0; }
  /** 0..1: how close the next star is to going out. */
  get fade(): number { const k = save.opt.calm ? 0.75 : 1; return Math.min(1, Math.max(this.g.calmT / (LOSE * k), this.quiet / (QUIET * k))); }
  reset(): void { this.seen = false; /* the first call-out names the right street */ this.blind = -2.5; this.quiet = 0; this.last.x = this.g.me.x; this.last.z = this.g.me.z; this.plan.clear(); }
}
