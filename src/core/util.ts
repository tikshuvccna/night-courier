export type V2 = { x: number; z: number };
export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const dist = (a: V2, b: V2): number => Math.hypot(a.x - b.x, a.z - b.z);
/** Signed shortest turn from angle a to angle b. */
export const turnTo = (a: number, b: number): number => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const angleTo = (a: V2, b: V2): number => Math.atan2(b.z - a.z, b.x - a.x);
/** Repeatable random numbers, so the city is the same for everyone. */
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const pick = <T,>(a: readonly T[], r: () => number = Math.random): T => a[Math.floor(r() * a.length)];
export const mmss = (s: number): string => { const n = Math.max(0, Math.ceil(s)); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); };
