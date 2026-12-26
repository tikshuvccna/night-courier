/** All sound is made in code: effects, the engine and a night-drive soundtrack that changes with the district and the danger. */
import { save } from './save';
let ac: AudioContext | null = null, fx: GainNode, mus: GainNode, noiseBuf: AudioBuffer;
let eng: { o: OscillatorNode; o2: OscillatorNode; f: BiquadFilterNode; g: GainNode; skid: GainNode } | null = null;
export function wake(): void {
  if (ac) { if (ac.state === 'suspended') void ac.resume(); return; }
  try { ac = new AudioContext(); } catch { return; }
  const out = ac.createDynamicsCompressor(); out.connect(ac.destination);
  fx = ac.createGain(); mus = ac.createGain(); fx.connect(out); mus.connect(out);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const g = ac.createGain(), f = ac.createBiquadFilter(), o = ac.createOscillator(), o2 = ac.createOscillator();
  g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 300; o.type = 'sawtooth'; o2.type = 'square'; o.connect(f); o2.connect(f); f.connect(g); g.connect(fx); o.start(); o2.start();
  const skid = ac.createGain(), n = ac.createBufferSource(), nf = ac.createBiquadFilter();
  skid.gain.value = 0; n.buffer = noiseBuf; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 1500; nf.Q.value = 3; n.connect(nf); nf.connect(skid); skid.connect(fx); n.start();
  eng = { o, o2, f, g, skid };
  volumes(); setInterval(beat, 60);
}
export function volumes(): void { if (!ac) return; fx.gain.value = save.opt.sfx * 0.6; mus.gain.value = save.opt.music * 0.34; }
export function engine(on: boolean, rev: number, slip: number): void {
  if (!ac || !eng) return; const t = ac.currentTime;
  eng.g.gain.setTargetAtTime(on ? 0.05 + rev * 0.06 : 0, t, 0.08);
  const gear = (rev * 4) % 1, hz = 42 + rev * 58 + gear * 34;
  eng.o.frequency.setTargetAtTime(hz, t, 0.05); eng.o2.frequency.setTargetAtTime(hz * 0.502, t, 0.05); eng.f.frequency.setTargetAtTime(240 + rev * 900, t, 0.05);
  eng.skid.gain.setTargetAtTime(on ? slip * 0.13 : 0, t, 0.05);
}
function tone(hz: number, to: number, len: number, vol: number, type: OscillatorType = 'square', at = 0): void {
  if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g); g.connect(fx); o.start(t); o.stop(t + len);
}
function hiss(len: number, vol: number, hz: number, out: AudioNode = fx, at = 0, type: BiquadFilterType = 'lowpass'): void {
  if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(hz, t); if (type === 'lowpass') f.frequency.exponentialRampToValueAtTime(90, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.4, len);
}
const arp = (n: number[], step: number, vol: number, type: OscillatorType = 'triangle') => n.forEach((h, i) => tone(h, h, step * 2.2, vol, type, i * step));
export const sfx = {
  click: () => tone(620, 780, 0.05, 0.1), bit: () => arp([784, 1175], 0.06, 0.16), nope: () => tone(190, 95, 0.24, 0.2, 'sawtooth'),
  win: () => arp([523, 659, 784, 1047, 1319], 0.09, 0.2), card: () => arp([659, 988, 1319], 0.07, 0.18), coin: () => arp([988, 1319], 0.05, 0.09),
  shot: () => tone(1500, 260, 0.11, 0.1), burst: () => { tone(1900, 500, 0.05, 0.07); hiss(0.04, 0.08, 4000); }, flood: () => { hiss(0.28, 0.4, 2600); tone(300, 70, 0.2, 0.2, 'triangle'); }, lsa: () => { hiss(0.5, 0.3, 1500); tone(140, 420, 0.35, 0.18, 'sawtooth'); }, beam: () => { tone(2400, 300, 0.24, 0.12, 'sawtooth'); tone(1200, 1600, 0.12, 0.08, 'sine'); }, freeze: () => arp([2093, 1760, 1397, 1175], 0.04, 0.09, 'sine'), power: () => arp([523, 784, 1047, 1568], 0.06, 0.17, 'square'), hurt: () => { tone(220, 60, 0.25, 0.25, 'sawtooth'); hiss(0.2, 0.2, 900); }, zap: () => { tone(900, 90, 0.2, 0.14, 'sawtooth'); hiss(0.12, 0.12, 3000); },
  boom: () => { hiss(0.7, 0.55, 1300); tone(110, 30, 0.6, 0.4, 'sine'); }, crash: (p: number) => { hiss(0.22, 0.12 + p * 0.3, 1800); tone(130, 50, 0.16, 0.1 + p * 0.2, 'triangle'); },
  boing: () => { tone(180, 620, 0.16, 0.16, 'sine'); tone(620, 240, 0.2, 0.1, 'sine', 0.15); }, dizzy: () => arp([1047, 1319, 1175, 1480, 1245, 1568], 0.075, 0.07, 'sine'), poof: () => { hiss(0.22, 0.2, 2200); tone(500, 1500, 0.16, 0.08, 'sine'); }, thud: () => { tone(120, 45, 0.12, 0.2, 'sine'); hiss(0.06, 0.12, 700); },
  clank: (p: number) => { tone(700 + Math.random() * 500, 260, 0.09, 0.03 + p * 0.09, 'triangle'); hiss(0.07, 0.05 + p * 0.16, 2600); }, splash: () => hiss(1.2, 0.3, 5200), land: (p: number) => { hiss(0.16, 0.1 + p * 0.3, 900); tone(90, 40, 0.18, 0.12 + p * 0.2, 'triangle'); }, slow: () => { tone(900, 120, 0.7, 0.16, 'sine'); tone(450, 60, 0.7, 0.1, 'triangle'); }, bounce: () => tone(520, 900, 0.07, 0.09, 'sine'),
  pulse: () => { tone(120, 900, 0.3, 0.2, 'sine'); hiss(0.4, 0.2, 2400); }, turbo: () => hiss(0.8, 0.3, 4200), door: () => { hiss(0.07, 0.3, 700); tone(170, 90, 0.08, 0.15, 'triangle'); },
  phone: () => { for (let i = 0; i < 6; i++) tone(i % 2 ? 1180 : 960, i % 2 ? 1180 : 960, 0.05, 0.08, 'square', i * 0.06); }, radio: () => { hiss(0.09, 0.07, 5000); tone(1250, 1250, 0.04, 0.05, 'square', 0.05); },
  spin: () => tone(340 + Math.random() * 300, 300, 0.05, 0.06), jackpot: () => { arp([523, 659, 784, 1047, 1319, 1568, 2093], 0.07, 0.2, 'square'); arp([1047, 1319, 1568, 2093], 0.09, 0.14); },
  siren: () => { tone(560, 860, 0.35, 0.06, 'triangle'); tone(860, 560, 0.35, 0.06, 'triangle', 0.35); }, horn: () => { tone(392, 392, 0.3, 0.11, 'sawtooth'); tone(494, 494, 0.3, 0.1, 'sawtooth'); },
};
/** Danger 0 = cruising, 1 = action, 2 = boss. District changes key and colour. */
export const mood = { district: 1, danger: 0, menu: true };
const PROG: Record<number, number[]> = { 1: [0, -4, 3, -2], 2: [0, 3, -2, 5], 3: [0, 5, -4, -2], 4: [0, 1, 0, -2], 5: [0, 7, -4, 3], 6: [0, 5, 3, -2], 7: [0, -4, 5, 3], 8: [0, 3, 5, -2], /* rooms: casino, arcade, quiet */ 9: [0, 5, 7, 5], 10: [0, 3, 7, 10], 11: [0, -3, 5, 0] }, ROOM_BPM: Record<number, number> = { 9: 112, 10: 128, 11: 78 };
let step = 0, next = 0;
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
function note(h: number, at: number, len: number, vol: number, type: OscillatorType, cut: number): void {
  const o = ac!.createOscillator(), f = ac!.createBiquadFilter(), g = ac!.createGain();
  o.type = type; o.frequency.value = h; f.type = 'lowpass'; f.frequency.setValueAtTime(cut, at); f.frequency.exponentialRampToValueAtTime(cut * 0.35, at + len);
  g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0006, at + len); o.connect(f); f.connect(g); g.connect(mus); o.start(at); o.stop(at + len + 0.02);
}
function beat(): void {
  if (!ac || ac.state !== 'running' || document.hidden || save.opt.music <= 0) { if (ac) next = ac.currentTime + 0.1; return; }
  const bpm = mood.menu ? 84 : ROOM_BPM[mood.district] ?? 98 + mood.danger * 13, s16 = 15 / bpm;
  if (next < ac.currentTime) next = ac.currentTime + 0.05;
  while (next < ac.currentTime + 0.18) {
    const bar = Math.floor(step / 16) % 8, s = step % 16, root = 38 + (mood.district % 3) + PROG[mood.district][Math.floor(bar / 2) % 4], minor = [0, 3, 7, 10, 12, 15];
    const d = mood.menu ? 0 : mood.danger;
    if (s % 2 === 0) note(hz(root + (s % 8 === 6 ? 12 : 0)), next, s16 * 1.9, 0.34, 'sawtooth', 420 + d * 420);
    if (s === 0 && bar % 2 === 0) for (const k of [0, 3, 7, 10]) note(hz(root + 24 + k), next, s16 * 30, 0.07, 'sawtooth', 1300);
    const m = minor[(step * 7 + bar * 3) % 6];
    if ((step * 5 + bar) % (d ? 2 : 3) === 0) note(hz(root + 36 + m), next, s16 * 3, 0.09, d === 2 ? 'square' : 'triangle', 3200);
    if (!mood.menu) {
      if (s % (d ? 4 : 8) === 0) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, next); o.frequency.exponentialRampToValueAtTime(42, next + 0.12); g.gain.setValueAtTime(0.7, next); g.gain.exponentialRampToValueAtTime(0.001, next + 0.22); o.connect(g); g.connect(mus); o.start(next); o.stop(next + 0.25); }
      if (s % 8 === 4) hiss(0.16, 0.34, 2600, mus, next - ac.currentTime, 'highpass');
      if (s % 2 === (d === 2 ? 0 : 1)) hiss(0.04, 0.12, 7500, mus, next - ac.currentTime, 'highpass');
    }
    next += s16; step++;
  }
}
