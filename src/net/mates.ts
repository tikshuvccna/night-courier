/** Friends in the same city: where they are, what they drive, their shots, short messages and races. Each player decides alone about hits on themselves, so nobody can be hurt by a slow network. */
import * as THREE from 'three';
import { sfx } from '../core/audio';
import { save, store } from '../core/save';
import { clamp, dist, pick, turnTo, type V2 } from '../core/util';
import { ARMS, type ArmId } from '../game/arms';
import { bump, Car } from '../game/car';
import type { Game } from '../game/game';
import { floor } from '../game/loose';
import type { Step } from '../game/story';
import { nodes, rampAt } from '../world/layout';
import { ARM_COL, CARS, dizzyPose, dropLabel, HERO, hold, label, PAINTS, person, walkPose, type Person } from '../world/models';
import { cloudLink, localLink, MAX, type Hello, type Link } from './link';

export const COLS = ['#22c8e8', '#f472b6', '#fbbf24', '#34d399', '#a78bfa', '#f87171', '#fb923c', '#9fb4ff'];
/** Ready-made lines only: a school game has no open chat. */
export const PHRASES = ['היי!', 'בואו אליי', 'מי למרוץ?', 'כל הכבוד!', 'חכו לי', 'תודה!', 'צריך עזרה', 'אני בשיעור'];
export interface Mate { id: string; n: string; c: string; x: number; z: number; a: number; vx: number; vz: number; y: number; tx: number; tz: number; ta: number; k: string; p: string; l: 0 | 1; arm: string; hp: number; s: number; st: number; ts: number; seen: number; car: Car | null; body: Person | null; tag: THREE.Sprite; talk: THREE.Sprite | null; talkT: number; ph: number; fresh: boolean; dizzy: number }
interface Race { id: string; by: string; at: number; pts: string[]; fin: { n: string; ms: number }[]; mine: number }
const num = (v: unknown, a = -1e5, b = 1e5): number => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : 0), text = (v: unknown, n: number): string => String(v ?? '').replace(/[^\p{L}\p{N} _.'"!?-]/gu, '').slice(0, n);
export const roomName = (s: string): string => s.trim().toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').slice(0, 12);

export class Mates {
  list = new Map<string, Mate>(); on = false; room = ''; score = 0; race: Race | null = null; id = Math.random().toString(36).slice(2, 10); color = COLS[0]; busy = false;
  private link: Link | null = null; private beat = 0; private last = ''; private lastAt = 0; private heard = new Set<string>(); private hitBy = ''; private hitT = -99; private held = 0;
  constructor(private g: Game) { addEventListener('pagehide', () => this.leave(true)); }
  get count(): number { return this.list.size + 1; }

  // ---------- coming and going ----------
  async join(room: string, nick: string): Promise<void> {
    if (this.on) this.leave(true); save.nick = nick; store(); this.room = room; const h = { seen: (id: string, d: Hello) => this.seen(id, d), event: (d: Record<string, unknown>) => this.event(d), left: (id: string) => this.left(id) };
    this.busy = true; try { const link = new URLSearchParams(location.search).get('net') === 'local' ? localLink(room, this.id, h) : await cloudLink(room, this.id, h); this.link = link; await link.connect(); } catch (e) { this.link?.leave(); this.link = null; this.list.forEach((m) => this.drop(m)); this.list.clear(); throw e; } finally { this.busy = false; }
    this.on = true; this.score = 0; this.race = null; this.last = ''; this.color = COLS[parseInt(this.id.slice(0, 4), 36) % COLS.length]; this.tell(); clearInterval(this.beat); this.beat = window.setInterval(() => this.tell(), 170); this.g.refresh();
  }
  leave(silent = false): void { if (!this.on) return; this.on = false; clearInterval(this.beat); this.link?.leave(); this.link = null; this.list.forEach((m) => this.drop(m)); this.list.clear(); this.race = null; if (!silent) this.g.ui.toast('יצאתם מהחדר'); }
  private drop(m: Mate): void { this.strip(m); dropLabel(m.tag); if (m.talk) dropLabel(m.talk); }
  private strip(m: Mate): void { if (m.car) { m.car.model.removeFromParent(); m.car.model.free(); m.car = null; } m.body?.removeFromParent(); m.body = null; }

  /** Tells the room where we are: only what changed, and a sign of life every three seconds. */
  private tell(): void {
    const g = this.g, c = g.car, me = g.me, L = this.link; if (!L) return; const st = !g.running || g.busy || g.inside.on ? 1 : g.active && !this.racing ? 2 : 0;
    const d = { n: save.nick || 'שליח', x: +me.x.toFixed(1), z: +me.z.toFixed(1), a: +me.a.toFixed(2), vx: +(st === 1 ? 0 : me.vx).toFixed(1), vz: +(st === 1 ? 0 : me.vz).toFixed(1), y: +(c ? c.y : g.hop).toFixed(1), k: c ? c.kind : '', p: c ? c.color : '', l: save.look, w: g.arms.id, h: Math.round(c ? clamp(c.hp / c.spec.hp, 0, 1) * 100 : g.hp), s: this.score, st, ts: 0 };
    const key = JSON.stringify(d), t = Date.now(); if (key === this.last && t - this.lastAt < 3000) return; this.last = key; this.lastAt = t; d.ts = L.now(); L.put(d);
  }
  private seen(id: string, d: Hello): void {
    const L = this.link; if (!L || typeof d !== 'object') return; const ts = num(d.ts, 0, 1e14); if (L.now() - ts > 20000) return; let m = this.list.get(id);
    if (!m) { if (this.list.size >= MAX - 1) return; const n = text(d.n, 14) || 'שליח', c = COLS[parseInt(id.slice(0, 4), 36) % COLS.length] ?? COLS[0]; m = { id, n, c, x: num(d.x), z: num(d.z), a: num(d.a), vx: 0, vz: 0, y: 0, tx: 0, tz: 0, ta: 0, k: '?', p: '', l: 0, arm: 'signal', hp: 100, s: 0, st: 0, ts, seen: 0, car: null, body: null, tag: label(n, '#14204a', 0.62, c), talk: null, talkT: 0, ph: 0, fresh: true, dizzy: 0 }; this.g.scene.add(m.tag); this.list.set(id, m); this.g.ui.toast(n + ' בעיר!', 'good'); sfx.card(); }
    if (ts < m.ts) return; const lag = clamp((L.now() - ts) / 1000, 0, 0.4), k = typeof d.k === 'string' && d.k in CARS ? d.k : '', p = PAINTS.includes(d.p as string) || d.p === '#f2f4fa' ? (d.p as string) : PAINTS[0], l = d.l === 1 ? 1 : 0;
    m.vx = num(d.vx, -80, 80); m.vz = num(d.vz, -80, 80); m.tx = num(d.x) + m.vx * lag; m.tz = num(d.z) + m.vz * lag; m.ta = num(d.a); m.y = num(d.y, -4, 60); m.hp = num(d.h, 0, 100); m.s = num(d.s, 0, 9999); m.st = num(d.st, 0, 2); m.arm = String(d.w) in ARMS ? String(d.w) : 'signal'; m.ts = ts; m.seen = performance.now();
    if (k !== m.k || l !== m.l || (k && p !== m.p)) { this.strip(m); m.k = k; m.l = l; m.p = p; } if (m.fresh || Math.hypot(m.tx - m.x, m.tz - m.z) > 45) { m.x = m.tx; m.z = m.tz; m.a = m.ta; m.fresh = false; }
  }
  private left(id: string): void { const m = this.list.get(id); if (!m) return; this.drop(m); this.list.delete(id); this.g.ui.toast(m.n + ' יצא מהעיר'); }

  // ---------- shots and messages ----------
  private send(d: Record<string, unknown>): void { if (this.link) this.link.send({ ...d, id: this.id, n: save.nick || 'שליח', ts: this.link.now() }); }
  /** Our shot, for the others. Quick tools are bundled: one message for a few shots. */
  shot(k: ArmId, x: number, z: number, a: number): void { if (!this.on || !save.opt.duel || !this.list.size || this.g.active) return; if (k === 'burst' && ++this.held % 3) return; this.send({ t: 'shot', k, x: +x.toFixed(1), z: +z.toFixed(1), a: +a.toFixed(2) }); }
  say(i: number): void { this.send({ t: 'say', i }); this.g.ui.toast('שלחתם: ' + PHRASES[i]); }
  /** True when a shot of ours touches a friend: it stops there. */
  stops(s: V2): boolean { for (const m of this.list.values()) if (m.st !== 1 && m.y < 3 && dist(m, s) < (m.car ? m.car.spec.w * 0.72 : 0.95)) return true; return false; }
  hurtBy(id: string): void { this.hitBy = id; this.hitT = this.g.time; }
  /** We went dizzy or lost the car. If a friend did it lately, the point is theirs. */
  down(): boolean { if (!this.on || this.g.time - this.hitT > 5 || !this.hitBy) return false; this.send({ t: 'ko', by: this.hitBy }); this.hitBy = ''; return true; }
  private event(d: Record<string, unknown>): void {
    const g = this.g, L = this.link; if (!L || !d || d.id === this.id) return; const key = `${d.id}|${d.ts}|${d.t}`; if (this.heard.has(key) || L.now() - num(d.ts, 0, 1e14) > 6000) return; if (this.heard.size > 500) this.heard.clear(); this.heard.add(key); const m = this.list.get(String(d.id)), n = m?.n ?? text(d.n, 14);
    if (d.t === 'say') { const line = PHRASES[num(d.i, 0, PHRASES.length - 1) | 0]; g.ui.toast(`${n}: ${line}`); sfx.radio(); if (m) { if (m.talk) dropLabel(m.talk); m.talk = label(line, m.c, 0.8, '#0d1430'); m.talkT = 4; g.scene.add(m.talk); } }
    else if (d.t === 'ko') { const who = this.list.get(String(d.by)); if (m) m.dizzy = 2; if (d.by === this.id) { this.score++; save.coins += 15; store(); sfx.win(); g.ui.toast(`סחררתם את ${n}! +15`, 'good'); } else g.ui.toast(`${who?.n ?? 'מישהו'} סחרר את ${n}`); }
    else if (d.t === 'race') { const pts = Array.isArray(d.pts) ? d.pts.map(String).filter((s) => /^[1678]\.[0-4]\.[0-4]$/.test(s)).slice(0, 8) : []; if (pts.length < 3 || this.racing) return; this.race = { id: String(d.r), by: n, at: num(d.at, 0, 1e14), pts, fin: [], mine: 0 }; g.ui.card('מרוץ חברים', n + ' פתח מרוץ', 'start'); sfx.phone(); }
    else if (d.t === 'fin' && this.race && d.r === this.race.id) this.done(n, num(d.ms, 0, 1e6));
    else if (d.t === 'shot' && save.opt.duel && !g.busy && !g.inside.on && g.running && dist(g.me, { x: num(d.x), z: num(d.z) }) < 90 && String(d.k) in ARMS) {
      const k = String(d.k) as ArmId, w = ARMS[k], x = num(d.x), z = num(d.z), a = num(d.a, -100, 100), c = ARM_COL[k], hurt = Math.min(30, w.dmg * (k === 'burst' ? 2 : 1.2)); g.fx.flash(x, z, a, c, 1.5); if (dist(g.me, { x, z }) < 45) sfx.zap();
      if (w.beam) { g.fx.beam(x, z, a, w.range, c, 0.24); const dx = g.me.x - x, dz = g.me.z - z, f = dx * Math.cos(a) + dz * Math.sin(a); if (f > 0 && f < w.range && Math.abs(-dx * Math.sin(a) + dz * Math.cos(a)) < (g.car ? 1.6 : 0.9) && this.open) { this.hurtBy(String(d.id)); g.hurt(hurt, x, z); } }
      else for (let i = 0; i < w.pellets; i++) g.fx.shoot(x, z, a + (w.pellets > 1 ? (i / (w.pellets - 1) - 0.5) * 2 * w.spread : 0), w.v, false, hurt, c, w.blast ? 0.5 : 0.3, { life: w.range / w.v, blast: w.blast, bounce: w.bounce, by: String(d.id) });
    }
  }
  /** Shots of friends count only in free roaming, away from the quiet places. */
  get open(): boolean { return this.on && save.opt.duel && !this.g.active && !this.g.haven && !this.g.high && !this.g.inside.on; }

  // ---------- races ----------
  get racing(): boolean { return this.on && this.g.active === 'מרוץ חברים'; }
  /** Seconds in which joining is still possible, or 0. */
  get invite(): number { const r = this.race; if (!r || !this.link || r.mine || this.racing) return 0; return Math.max(0, (r.at - this.link.now()) / 1000 - 1); }
  startRace(): void {
    if (!this.link || this.g.active) return; const near = [6, 1, 7, 8], d = pick(near), pool = nodes.filter((n) => n.d === d), pts: string[] = []; let p = pick(pool); for (let i = 0; i < 6; i++) { pts.push(`${p.d}.${p.i}.${p.j}`); const far = pool.filter((q) => dist(q, p) > 90 && dist(q, p) < 260 && !pts.includes(`${q.d}.${q.i}.${q.j}`)); p = pick(far.length ? far : pool); }
    this.race = { id: this.id + Date.now(), by: save.nick || 'שליח', at: this.link.now() + 15000, pts, fin: [], mine: 0 }; this.send({ t: 'race', r: this.race.id, at: this.race.at, pts }); void this.enterRace();
  }
  async enterRace(): Promise<void> {
    const r = this.race, g = this.g, L = this.link; if (!r || !L || r.mine || g.active) return; r.mine = 1; const [d, i, j] = r.pts[0].split('.').map(Number), s = nodes.find((n) => n.d === d && n.i === i && n.j === j)!, slot = [...this.list.keys(), this.id].sort().indexOf(this.id); g.busy = true;
    await g.ui.fade(() => g.put({ x: s.x - 6 - (slot % 2) * 6, z: s.z + (slot % 2 ? -4 : 3) + Math.floor(slot / 2) * 1.5 })); g.busy = false; const steps: Step[] = [{ t: 'wait', until: () => (r.at - L.now()) / 1000, text: 'המרוץ מתחיל בעוד' }, { t: 'race', pts: r.pts.slice(1), time: 300, text: 'עברו בכל השערים, ראשון מנצח' }];
    const ok = await g.run('מרוץ חברים', steps, true); if (ok && this.on) { const ms = Math.max(0, Math.round(L.now() - r.at)); this.send({ t: 'fin', r: r.id, ms }); this.done(save.nick || 'אתם', ms, true); } g.refresh();
  }
  private done(n: string, ms: number, mine = false): void { const r = this.race!; r.fin.push({ n, ms }); r.fin.sort((a, b) => a.ms - b.ms); const at = r.fin.findIndex((f) => f.n === n && f.ms === ms) + 1, time = (ms / 1000).toFixed(1); if (mine) { const pay = [60, 40, 30][at - 1] ?? 20; save.coins += pay; store(); this.g.ui.card(at === 1 ? 'מקום ראשון!' : 'מקום ' + at, `${time} שניות · +${pay}`, 'win'); sfx.win(); } else this.g.ui.toast(`${n} סיים: מקום ${at}, ${time} שניות`); }

  // ---------- every step and every picture ----------
  tick(): void { if (!this.on) return; const c = this.g.car; if (c) for (const m of this.list.values()) if (m.car && m.st !== 1 && !this.racing) { const h = bump(c, m.car); if (h > 5) { sfx.crash(clamp(h / 28, 0, 1)); this.g.fx.shake += h / 90; } } }
  draw(dt: number): void {
    if (!this.list.size) return; const g = this.g, t = performance.now();
    for (const m of [...this.list.values()]) {
      const idle = (t - m.seen) / 1000; if (idle > 14) { this.left(m.id); continue; } if (idle < 0.7) { m.tx += m.vx * dt; m.tz += m.vz * dt; m.x += m.vx * dt; m.z += m.vz * dt; } const k = Math.min(1, dt * 7); m.x += (m.tx - m.x) * k; m.z += (m.tz - m.z) * k; m.a += turnTo(m.a, m.ta) * Math.min(1, dt * 10); const v = idle < 0.7 ? Math.hypot(m.vx, m.vz) : 0, near = dist(m, g.look2) < 150; let top = 3.1;
      if (m.k) {
        if (!m.car && near) { m.car = new Car(m.k, m.p, m.x, m.z, m.a); m.car.role = 'player'; g.scene.add(m.car.model); } const c = m.car; if (c) { c.x = m.x; c.z = m.z; c.a = m.a; c.vx = m.vx; c.vz = m.vz; c.y += (m.y - c.y) * Math.min(1, dt * 9); c.up = false; c.pitch *= 0.9; c.roll *= 0.9; c.spin = c.vr = c.vp = 0; c.roll2 += c.fwd * 2.4 * dt; c.rot += dt * (m.y > 1 ? 30 : 0); c.lift = m.y > 1 ? 1 : 0; c.model.visible = near; c.sync(); top = c.y + 4.4; }
      } else {
        if (!m.body && near) { m.body = person({ ...HERO[m.l], top: m.c, hatCol: m.c }, 1.22, true); g.scene.add(m.body); } const b = m.body; if (b) { b.visible = near; m.ph += v * dt * 1.7; hold(b, m.arm); if (m.dizzy > 0) { m.dizzy -= dt; dizzyPose(b, g.time, false); g.fx.stars.push([m.x, 2.5, m.z, g.time]); } else walkPose(b, m.ph, clamp(v / 8, 0, 1) * 0.85, 0, g.time * 2); b.position.set(m.x, (rampAt(m.x, m.z) || floor(m.x, m.z)) + m.y, m.z); b.rotation.y = -m.a; top = 3.3 + m.y; }
      }
      m.tag.visible = near; m.tag.position.set(m.x, top + 1.5, m.z); if (m.hp < 100 && near) g.fx.bars.push([m.x, top, m.z, m.hp / 100, m.c]); if (m.talk) { m.talkT -= dt; m.talk.position.set(m.x, top + 3.6, m.z); if (m.talkT <= 0) { dropLabel(m.talk); m.talk = null; } }
    }
  }
}
