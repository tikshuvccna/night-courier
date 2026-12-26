/** The courier's signal tools: six of them, with ammo, mouse aim, blasts, beams, power-ups and powers. Machines break; people only get dizzy. */
import { sfx } from '../core/audio';
import { input } from '../core/input';
import { lessonDone, save, store, up } from '../core/save';
import { dist, turnTo, type V2 } from '../core/util';
import { isSolid, K, T, tileAt } from '../world/layout';
import { ARM_COL } from '../world/people';
import type { Car } from './car';
import type { Game } from './game';
export type ArmId = 'signal' | 'burst' | 'flood' | 'lsa' | 'spf' | 'freeze' | 'echo';
export interface Arm { n: string; d: string; dmg: number; rate: number; v: number; spread: number; range: number; pellets: number; blast: number; beam: boolean; freeze: boolean; bounce: number; price: number; pack: [number, number] }
const A = (n: string, d: string, dmg: number, rate: number, range: number, price: number, pack: [number, number], o: Partial<Arm> = {}): Arm => ({ n, d, dmg, rate, range, price, pack, v: 62, spread: 0.02, pellets: 1, blast: 0, beam: false, freeze: false, bounce: 0, ...o });
export const ARMS: Record<ArmId, Arm> = {
  signal: A('אות', 'תמיד טעון', 8, 0.23, 50, 0, [0, 0]),
  burst: A('פרץ Burst', 'יורה מהר מאוד', 6, 0.085, 42, 280, [90, 40], { v: 74, spread: 0.07 }),
  flood: A('הצפה Flood', 'שבעה כיוונים, קרוב וחזק', 9, 0.72, 24, 380, [18, 40], { v: 58, spread: 0.3, pellets: 7 }),
  spf: A('קרן Dijkstra', 'קרן ישרה שעוברת דרך כולם', 26, 0.42, 58, 700, [30, 60], { beam: true, spread: 0 }),
  freeze: A('מקפיא Dead Timer', 'עוצר מכונה לארבע שניות', 7, 0.5, 40, 520, [30, 50], { beam: true, freeze: true, spread: 0 }),
  lsa: A('משגר LSA', 'פיצוץ שמגיע לכל הסביבה', 78, 1.1, 62, 950, [6, 80], { v: 36, blast: 8.5 }),
  echo: A('כדור Broadcast', 'קופץ מקירות ומעיף הכול', 34, 0.95, 60, 620, [8, 60], { v: 32, bounce: 3 }),
};
export const ORDER: ArmId[] = ['signal', 'burst', 'flood', 'spf', 'freeze', 'lsa', 'echo'];
/** Every lesson hands over a tool. */
export const GIFT: Record<string, ArmId> = { l36: 'burst', l37: 'flood', l38: 'spf', l39: 'freeze', l40: 'lsa' };
export type Power = 'magnet' | 'star' | 'ghost' | 'double';
export const POWER: Record<Power, [string, number]> = { magnet: ['מגנט', 25], star: ['בלתי פגיעים', 9], ghost: ['רוח רפאים', 18], double: ['נזק כפול', 18] };
const STAR_AT = [15, 45, 85, 140, 210];

export class Arms {
  cool = 0; aimT = 0; aim = 0; heat = 0; pow: Record<Power, number> = { magnet: 0, star: 0, ghost: 0, double: 0 }; cd = { dash: 0, wall: 0, ping: 0, slow: 0 }; slow = 0; wall = 0; ping = 0; dashT = 0; dashA = 0; private dry = false; private back = 0;
  constructor(public g: Game) {}
  get id(): ArmId { return (save.arms[save.arm] === undefined ? 'signal' : save.arm) as ArmId; }
  get now(): Arm { return ARMS[this.id]; }
  ammo(k: ArmId = this.id): number { return k === 'signal' ? Infinity : save.arms[k] ?? 0; }
  owned(): ArmId[] { return ORDER.filter((k) => save.arms[k] !== undefined); }
  select(k: ArmId): void { if (save.arms[k] === undefined || k === save.arm) return; save.arm = k; this.dry = false; this.cool = Math.max(this.cool, 0.15); sfx.click(); }
  cycle(d: number): void { const o = this.owned(); this.select(o[(o.indexOf(this.id) + d + o.length) % o.length]); }
  /** A new tool, or more charge for a tool already owned. */
  give(k: ArmId, n = ARMS[k].pack[0]): void { save.arms[k] = Math.min(ARMS[k].pack[0] * 6, (save.arms[k] ?? 0) + n); }
  /** Tools that finished lessons should have handed over. Returns the new ones. */
  gifts(): ArmId[] { const out: ArmId[] = []; for (const l in GIFT) if (lessonDone(l) && !save.gifts.includes(l)) { save.gifts.push(l); this.give(GIFT[l], ARMS[GIFT[l]].pack[0] * 2); out.push(GIFT[l]); } if (out.length) store(); return out; }
  refill(part = 0.6): void { for (const k of this.owned()) if (k !== 'signal') this.give(k, Math.ceil(ARMS[k].pack[0] * part)); }
  damage(w: Arm): number { return w.dmg * (1 + up('signal') * 0.3) * (this.pow.double > 0 ? 2 : 1) * (lessonDone('l38') && Math.random() < 0.12 ? 2 : 1); }

  // ---------- wanted level ----------
  addHeat(n: number): void { const g = this.g; if (n >= 3) g.hunt.crime(); if (g.active || g.boss || g.haven || this.pow.ghost > 0 || g.natT > 0) return; this.heat = Math.min(260, this.heat + n); let s = g.wanted; while (s < 5 && this.heat >= STAR_AT[s]) s++; if (s > g.wanted) { g.wanted = s; g.calmT = 0; g.ui.toast(s === 1 ? 'הפקחים בדרך! האטו, או הסתתרו בפארק או במבנה' : 'הפקחים בדרך! רמה ' + s, 'bad'); sfx.siren(); } }
  star(n: number): void { this.heat = n > 0 ? Math.max(this.heat, STAR_AT[n - 1]) : 0; }
  cooled(n: number): void { this.heat = n > 0 ? STAR_AT[n - 1] : 0; }

  // ---------- every tick ----------
  step(dt: number): void {
    const g = this.g, me = g.me; this.cool -= dt; this.aimT -= dt; this.wall -= dt; this.ping -= dt; this.slow -= dt; this.back -= dt; for (const k in this.pow) this.pow[k as Power] -= dt; for (const k in this.cd) this.cd[k as 'dash'] -= dt;
    ORDER.forEach((k, i) => { if (input.hit(('w' + (i + 1)) as 'w1')) this.select(k); }); if (input.hit('next')) this.cycle(1);
    if (input.hit('slow')) this.ttl(); if (input.hit('wall')) this.firewall(); if (input.hit('ping')) this.hello(); if (!g.car && input.hit('turbo') && this.cd.dash <= 0) { this.cd.dash = 4; this.dashT = 0.2; const v = Math.hypot(me.vx, me.vz); this.dashA = v > 1 ? Math.atan2(me.vz, me.vx) : me.a; g.safe = Math.max(g.safe, 0.3); sfx.turbo(); }
    if (this.dashT > 0) { this.dashT -= dt; me.vx = Math.cos(this.dashA) * 34; me.vz = Math.sin(this.dashA) * 34; if (!g.car) g.fx.burst(me.x, me.z, '#8dffea', 2, 3, 1); }
    const want = input.held('fire') || input.mouse.down || input.mouse.tap; if (!want) { this.dry = false; return; } if (this.cool > 0) return;
    let w = this.now; if (this.ammo() <= 0) { if (!this.dry) { g.ui.toast('נגמרה הטעינה. עוברים לאות.', 'bad'); sfx.nope(); } this.dry = true; save.arm = 'signal'; w = ARMS.signal; }
    input.mouse.tap = false; this.aim = this.direction(w); this.aimT = 0.9; this.cool = w.rate; if (this.id !== 'signal') save.arms[this.id]--; this.shoot(w); 
  }
  targets(): { x: number; z: number }[] { const g = this.g; return [...g.foes.filter((q) => q.on), ...(g.boss && !g.boss.done ? [g.boss] : []), ...g.cars.filter((c) => c.role === 'guard' && !c.dead)]; }
  /** Mouse players aim themselves, with a little help. Everyone else gets the nearest machine. */
  private direction(w: Arm): number {
    const g = this.g, me = g.me, m = input.mouse; if (m.on && !input.touch) { const a = Math.atan2(g.cursor.z - me.z, g.cursor.x - me.x); let b = a, bd = lessonDone('l38') ? 0.26 : 0.16; for (const t of this.targets()) { const d = dist(t, me); if (d > w.range + 6) continue; const o = Math.abs(turnTo(a, Math.atan2(t.z - me.z, t.x - me.x))); if (o < bd) { bd = o; b = Math.atan2(t.z - me.z, t.x - me.x); } } return b; }
    let best: V2 | null = null, bs = 1e9; for (const t of this.targets()) { const d = dist(t, me); if (d > Math.min(44, w.range + 4)) continue; const v = d + Math.abs(turnTo(me.a, Math.atan2(t.z - me.z, t.x - me.x))) * 6; if (v < bs) { bs = v; best = t; } } return best ? Math.atan2(best.z - me.z, best.x - me.x) : g.car ? me.a : me.a;
  }
  shoot(w: Arm): void {
    const g = this.g, me = g.me, c = ARM_COL[this.id], a = this.aim, off = g.car ? 1.4 : 1.1, x = me.x + Math.cos(a) * off, z = me.z + Math.sin(a) * off; g.fx.flash(x, z, a, c, w.blast ? 2.6 : w.pellets > 1 ? 2.4 : 1.5); g.fx.shake += w.blast ? 0.3 : w.pellets > 1 ? 0.2 : 0.045; ({ signal: sfx.shot, burst: sfx.burst, flood: sfx.flood, lsa: sfx.lsa, echo: sfx.boing, spf: sfx.beam, freeze: sfx.freeze })[this.id]();
    if (w.beam) this.beam(w, x, z, a, c); else for (let i = 0; i < w.pellets; i++) { const s = w.pellets > 1 ? (i / (w.pellets - 1) - 0.5) * 2 * w.spread + (Math.random() - 0.5) * 0.07 : (Math.random() - 0.5) * 2 * w.spread; g.fx.shoot(x, z, a + s, w.v * (w.pellets > 1 ? 0.9 + Math.random() * 0.2 : 1), true, this.damage(w), c, w.blast || w.bounce ? 0.42 : 0.2, { life: w.range / w.v, blast: w.blast, bounce: w.bounce }); }
    g.mates.shot(this.id, x, z, a); this.fright(8, 0.5);
  }
  /** People duck and run. Shooting next to them is noticed. */
  fright(r: number, heat: number): void { const g = this.g, n = g.folk.scare(g.me, r, 3.5); if (n && this.back <= 0) { this.back = 0.4; this.addHeat(heat * Math.min(3, n)); } }
  private beam(w: Arm, x: number, z: number, a: number, c: string): void {
    const g = this.g, cs = Math.cos(a), sn = Math.sin(a); let L = w.range; for (let t = 1; t < w.range; t += 1.5) { const px = x + cs * t, pz = z + sn * t; if (isSolid(Math.floor(px / T), Math.floor(pz / T)) && tileAt(px, pz) !== K.WATER) { L = t; break; } }
    g.fx.beam(x, z, a, L, c, w.freeze ? 0.32 : 0.24); const on = (o: V2, r: number) => { const dx = o.x - x, dz = o.z - z, f = dx * cs + dz * sn; return f > -1 && f < L + 1 && Math.abs(-dx * sn + dz * cs) < r; }, n = this.damage(w);
    for (const p of g.folk.list) if (!p.out && on(p, 0.8)) g.folk.hit(p, cs, sn, w.freeze ? 3 : 6, true); for (let t = 2; t < L; t += 1.2) g.loose.shot({ x: x + cs * t, z: z + sn * t, vx: cs * 40, vz: sn * 40, dmg: n });
    for (const f of [...g.foes]) if (f.on && on(f, f.r + 0.7)) { if (w.freeze) f.freeze = f.kind === 'heli' ? 1.2 : 4; f.hurt(n); } const b = g.boss; if (b && !b.done && on(b, b.r + 0.6)) { b.hurt(n); if (w.freeze) b.slow = 1.6; } for (const q of [...g.cars]) if (q !== g.car && !q.dead && on(q, q.spec.w * 0.8)) { if (w.freeze && q.role === 'guard') q.stuck = -4; this.hitCar(q, n); }
  }
  /** The broadcast wave: throws everything, breaks little. */
  wave(x: number, z: number, r = 9.5, n = 34): void {
    const g = this.g, at = { x, z }; g.fx.ring(x, z, ARM_COL.echo, r, 0.4); g.fx.ring(x, z, '#ffffff', r * 0.6, 0.3); g.fx.burst(x, z, ARM_COL.echo, 22, 15); g.fx.shine(x, z, ARM_COL.echo, 150); g.fx.shake += 0.35; sfx.pulse(); g.loose.blast(x, z, r, 1.25); g.folk.wave(x, z, r, 17, true);
    for (const f of [...g.foes]) if (f.on && dist(f, at) < r + f.r) { const d = dist(f, at) || 1; f.vx += (f.x - x) / d * 20; f.vz += (f.z - z) / d * 20; f.hurt(this.damage(ARMS.echo) * n / 34, true); } const b = g.boss; if (b && !b.done && dist(b, at) < r + b.r) b.hurt(n); for (const c of [...g.cars]) { const d = dist(c, at) || 1; if (c === g.car || d > r) continue; c.fling((c.x - x) / d * 13, (c.z - z) / d * 13, 5.5); if (!c.dead) this.hitCar(c, 12); }
  }
  hitCar(c: Car, n: number): void { const g = this.g; if (c.dead) return; c.hp -= n; g.fx.burst(c.x, c.z, '#ffe0a0', 3, 7); this.addHeat(c.role === 'guard' ? 5 : c.role === 'traffic' ? 3 : 1.5); if (c.hp <= 0) { this.addHeat(c.role === 'guard' ? 26 : 12); if (c.role === 'guard') { g.drop('coin', c.x, c.z); g.drop('coin', c.x + 1, c.z); g.drop('ammo', c.x, c.z + 1.4); save.kills++; } g.wreck(c); } }
  blast(x: number, z: number, r: number, n: number, mine: boolean): void {
    const g = this.g; g.fx.boom(x, z, r); g.fx.shake += 0.55 * Math.max(0.2, 1 - dist({ x, z }, g.me) / 60); sfx.boom(); const k = (o: V2) => 1 - Math.min(1, dist(o, { x, z }) / r) * 0.6; if (mine) { for (const f of [...g.foes]) if (f.on && dist(f, { x, z }) < r + f.r) f.hurt(n * k(f), true); const b = g.boss; if (b && !b.done && dist(b, { x, z }) < r + b.r) b.hurt(n * k(b)); for (const c of [...g.cars]) if (c !== g.car && !c.dead && dist(c, { x, z }) < r) this.hitCar(c, n * 0.9 * k(c)); }
    for (const c of g.cars) { const q = dist(c, { x, z }) || 1; if (q < r && c !== g.car) c.fling((c.x - x) / q * 9 * k(c), (c.z - z) / q * 9 * k(c), 6.5 * k(c)); } g.loose.blast(x, z, r); g.folk.wave(x, z, r, 15, mine);
    const d = dist(g.me, { x, z }); if (d < r) g.hurt(n * (mine ? 0.12 : 0.4) * k(g.me), x, z);
  }
  firewall(): void { const g = this.g; if (!lessonDone('l39')) { g.ui.toast('חומת אש נפתחת אחרי השיעור על ACL', 'bad'); return; } if (this.cd.wall > 0) { sfx.nope(); return; } this.cd.wall = 32; this.wall = 4.5; sfx.pulse(); g.fx.ring(g.me.x, g.me.z, '#ff9a5c', 7); g.ui.toast('חומת אש: 4.5 שניות של deny any', 'good'); }
  /** Time To Live: the city runs at a third of its speed, the courier does not. */
  ttl(): void { const g = this.g; if (!lessonDone('l37')) { g.ui.toast('האטת TTL נפתחת אחרי השיעור על ניתוב סטטי', 'bad'); return; } if (this.cd.slow > 0) { sfx.nope(); return; } this.cd.slow = 28; this.slow = 5; sfx.slow(); g.fx.ring(g.me.x, g.me.z, '#d29bff', 40, 0.7); g.ui.toast('TTL: העולם מאט לחמש שניות', 'good'); }
  hello(): void { const g = this.g; if (!lessonDone('l36')) { g.ui.toast('Ping נפתח אחרי השיעור על טבלת הניתוב', 'bad'); return; } if (this.cd.ping > 0) { sfx.nope(); return; } this.cd.ping = 18; this.ping = 9; sfx.card(); g.fx.ring(g.me.x, g.me.z, '#8dffea', 60, 0.9); g.ui.toast('Ping: אויבים וגבישים מסומנים במפה', 'good'); }
  get immune(): boolean { return this.pow.star > 0 || this.wall > 0; }
  power(k: Power): void { this.pow[k] = POWER[k][1]; if (k === 'ghost') { this.g.wanted = this.g.active ? this.g.wanted : 0; this.heat = 0; } this.g.ui.toast(POWER[k][0] + '!', 'good'); }
}
