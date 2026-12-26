/** Every picture that is painted in code: the ground, the walls, the shop windows, neon signs and posters. */
import * as THREE from 'three';
import { pick, rng } from '../core/util';
import { canvasTex } from './mesh';
type G2 = CanvasRenderingContext2D;
const N = 512;
const speck = (g: G2, r: () => number, x: number, y: number, w: number, h: number, n: number, a: number, s = 3) => { for (let k = 0; k < n; k++) { g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${r() * a})` : `rgba(0,0,0,${r() * a * 1.6})`; const q = 1 + r() * s; g.fillRect(x + r() * w, y + r() * h, q, q); } };
/** Ground: 4 x 3 tiles of 6 metres. Road tiles hold one direction (two lanes): left edge = middle of the road, up = the way cars drive. 0 road, 1 crossing with a stop line before it, 2 junction, 3 pavement, 4 grass, 5 plaza, 6 bridge, 7 yard, 8 crossing after a junction, 9 lane arrows, 10 junction with a manhole, 11 sand. The second picture says where it is wet. */
export function groundTex(): [THREE.Texture, THREE.Texture] {
  const paint = (wetMap: boolean) => canvasTex(N * 4, N * 3, (g) => {
    const cell = (i: number, base: string, dry: number, f: (x: number, y: number, r: () => number) => void) => {
      const r = rng(40 + i), x = (i % 4) * N, y = Math.floor(i / 4) * N; g.save(); g.beginPath(); g.rect(x, y, N, N); g.clip();
      if (wetMap) { g.fillStyle = `rgb(0,${dry},0)`; g.fillRect(x, y, N, N); for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(0,${dry + (r() - 0.5) * 60},0,.25)`; g.fillRect(x + r() * N, y + r() * N, 60 * r(), 60 * r()); } g.restore(); return; }
      g.fillStyle = base; g.fillRect(x, y, N, N); speck(g, r, x, y, N, N, 3400, 0.09); f(x, y, r); g.restore();
    };
    const asphalt = (x: number, y: number, r: () => number) => {
      for (const c of [0.3, 0.7]) { const q = g.createLinearGradient(x + (c - 0.13) * N, 0, x + (c + 0.13) * N, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.5, 'rgba(8,10,20,.3)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x, y, N, N); }
      g.strokeStyle = 'rgba(8,8,18,.5)'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { let a = x + r() * N, b = y + r() * N; g.beginPath(); g.moveTo(a, b); for (let j = 0; j < 7; j++) { a += (r() - 0.5) * 60; b += r() * 34; g.lineTo(a, b); } g.stroke(); }
    };
    const kerb = (x: number, y: number) => { g.fillStyle = '#9aa2b6'; g.fillRect(x + N - 20, y, 20, N); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + N - 6, y, 6, N); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x + N - 32, y, 12, N); g.fillStyle = 'rgba(30,34,50,.6)'; for (let k = 0; k < N; k += 128) g.fillRect(x + N - 20, y + k, 20, 3); };
    const road = '#3a3f4e';
    // markings are the same at the top and the bottom of a tile, so the two directions always meet
    const LINE = 'rgba(232,237,252,.82)', worn = (r: () => number, x: number, y: number) => { g.globalCompositeOperation = 'source-atop'; speck(g, r, x, y, N, N, 1300, 0.26, 5); g.globalCompositeOperation = 'source-over'; };
    const middle = (x: number, y: number) => { g.fillStyle = '#e8b93c'; g.fillRect(x + 7, y, 9, N); }, edge = (x: number, y: number) => { g.fillStyle = LINE; g.fillRect(x + N - 48, y, 7, N); }, split = (x: number, y: number, solid = false) => { g.fillStyle = LINE; if (solid) g.fillRect(x + 234, y, 8, N); else for (const q of [64, 320]) g.fillRect(x + 234, y + q, 8, 128); };
    const zebra = (x: number, y: number) => { g.fillStyle = 'rgba(214,220,238,.74)'; for (let k = 0; k < 6; k++) g.fillRect(x + 18 + k * 78, y + 110, 42, 232); };
    const arrow = (cx: number, cy: number, bend: number) => { g.fillStyle = LINE; g.strokeStyle = LINE; g.lineWidth = 13; g.beginPath(); g.moveTo(cx, cy + 120); g.lineTo(cx, cy - 60); g.stroke(); g.beginPath(); g.moveTo(cx, cy - 130); g.lineTo(cx - 30, cy - 56); g.lineTo(cx + 30, cy - 56); g.fill(); g.beginPath(); g.moveTo(cx, cy + 74); g.quadraticCurveTo(cx, cy + 14, cx + bend * 34, cy + 14); g.stroke(); g.beginPath(); g.moveTo(cx + bend * 78, cy + 14); g.lineTo(cx + bend * 32, cy - 14); g.lineTo(cx + bend * 32, cy + 42); g.fill(); };
    cell(0, road, 120, (x, y, r) => { asphalt(x, y, r); middle(x, y); split(x, y); edge(x, y); worn(r, x, y); g.fillStyle = '#161a28'; g.fillRect(x + N - 40, y + 420, 22, 60); g.fillStyle = '#5b627a'; for (let k = 0; k < 5; k++) g.fillRect(x + N - 39, y + 426 + k * 11, 20, 4); kerb(x, y); });
    cell(1, road, 120, (x, y, r) => { asphalt(x, y, r); zebra(x, y); g.fillStyle = 'rgba(238,242,255,.9)'; g.fillRect(x + 4, y + 420, N - 48, 24); g.fillStyle = '#e8b93c'; g.fillRect(x + 7, y + 444, 9, 68); g.fillStyle = LINE; g.fillRect(x + 234, y + 444, 8, 68); worn(r, x, y); kerb(x, y); });
    cell(8, road, 120, (x, y, r) => { asphalt(x, y, r); zebra(x, y - 0 + 60); g.fillStyle = '#e8b93c'; g.fillRect(x + 7, y, 9, 68); worn(r, x, y); kerb(x, y); });
    cell(9, road, 120, (x, y, r) => { asphalt(x, y, r); middle(x, y); split(x, y, true); edge(x, y); arrow(x + 125, y + 250, -1); arrow(x + 352, y + 250, 1); worn(r, x, y); kerb(x, y); });
    const bare = (x: number, y: number, r: () => number) => { speck(g, r, x, y, N, N, 900, 0.12, 6); g.strokeStyle = 'rgba(8,10,20,.13)'; g.lineWidth = 46; for (const q of [150, 380]) { g.beginPath(); g.moveTo(x, y + q); g.lineTo(x + N, y + q); g.moveTo(x + q, y); g.lineTo(x + q, y + N); g.stroke(); } };
    cell(2, road, 120, bare);
    cell(10, road, 120, (x, y, r) => { bare(x, y, r); const a = x + 380, b = y + 120; g.fillStyle = '#23283a'; g.beginPath(); g.arc(a, b, 36, 0, 7); g.fill(); g.strokeStyle = '#69718c'; g.lineWidth = 6; g.stroke(); g.lineWidth = 3; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(a - 24, b + k * 11); g.lineTo(a + 24, b + k * 11); g.stroke(); } });
    cell(11, '#b79a6c', 235, (x, y, r) => { speck(g, r, x, y, N, N, 2600, 0.14, 5); g.strokeStyle = 'rgba(120,90,50,.25)'; g.lineWidth = 5; for (let k = 0; k < 9; k++) { g.beginPath(); for (let q = 0; q <= N; q += 32) g.lineTo(x + q, y + k * 58 + 20 + Math.sin(q / 82 + k) * 9); g.stroke(); } });
    const slabs = (x: number, y: number, s: number, a: string, shift = false) => { g.strokeStyle = a; g.lineWidth = 3; for (let j = 0; j * s <= N; j++) { g.beginPath(); g.moveTo(x, y + j * s); g.lineTo(x + N, y + j * s); g.stroke(); for (let k = 0; k * s <= N; k++) { const q = x + k * s + (shift && j % 2 ? s / 2 : 0); g.beginPath(); g.moveTo(q, y + j * s); g.lineTo(q, y + j * s + s); g.stroke(); } } };
    cell(3, '#8a8892', 200, (x, y, r) => { for (let k = 0; k < 64; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '10,10,40'},${r() * 0.12})`; g.fillRect(x + (k % 8) * 64, y + Math.floor(k / 8) * 64, 64, 64); } slabs(x, y, 64, 'rgba(24,26,44,.42)', true); g.fillStyle = 'rgba(255,255,255,.08)'; for (let k = 0; k < 8; k++) g.fillRect(x, y + k * 64 + 3, N, 2); });
    cell(4, '#2a5a41', 235, (x, y, r) => { for (let k = 0; k < 4200; k++) { g.strokeStyle = pick(['#2f6b4c', '#1f4736', '#3a7d57', '#28604a', '#4c9465'], r); g.lineWidth = 2; const a = x + r() * N, b = y + r() * N; g.beginPath(); g.moveTo(a, b); g.lineTo(a + r() * 8 - 4, b - 5 - r() * 8); g.stroke(); } for (let k = 0; k < 26; k++) { g.fillStyle = pick(['#ffe08a', '#ffffff', '#ff9fc4'], r); const a = x + r() * N, b = y + r() * N; for (let q = 0; q < 5; q++) { g.beginPath(); g.arc(a + Math.cos(q * 1.26) * 4, b + Math.sin(q * 1.26) * 4, 2.6, 0, 7); g.fill(); } } });
    cell(5, '#6f6b82', 120, (x, y, r) => { for (let k = 0; k < 16; k++) { g.fillStyle = (k + Math.floor(k / 4)) % 2 ? 'rgba(255,255,255,.07)' : 'rgba(10,10,50,.1)'; g.fillRect(x + (k % 4) * 128, y + Math.floor(k / 4) * 128, 128, 128); } slabs(x, y, 128, 'rgba(12,14,32,.55)'); g.fillStyle = '#c9a86a'; for (let k = 0; k < 16; k++) { g.save(); g.translate(x + (k % 4) * 128, y + Math.floor(k / 4) * 128); g.rotate(Math.PI / 4); g.fillRect(-7, -7, 14, 14); g.restore(); } speck(g, r, x, y, N, N, 500, 0.1); });
    cell(6, '#464c60', 140, (x, y, r) => { asphalt(x, y, r); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x, y + 250, N, 10); g.fillStyle = '#7d859e'; g.fillRect(x, y + 260, N, 4); middle(x, y); split(x, y); g.fillStyle = '#b9c0d6'; g.fillRect(x + N - 34, y, 34, N); g.fillStyle = '#ffd23d'; for (let k = 0; k < 8; k += 2) g.fillRect(x + N - 34, y + k * 64, 34, 64); });
    cell(7, '#3a3e4d', 200, (x, y, r) => { speck(g, r, x, y, N, N, 800, 0.12, 8); });
  }, !wetMap);
  const a = paint(false), b = paint(true); a.anisotropy = 8; return [a, b];
}
export type Wall = 'stone' | 'flat' | 'glass' | 'strip' | 'metal' | 'brick';
const F = 512;
/** Walls: 4 windows by 4 floors, 12 x 12.8 metres. Returns colour, light and depth. */
export function wallTex(kind: Wall, wall: string, warm: string[], seed: number): [THREE.Texture, THREE.Texture, THREE.Texture] {
  const lit = (() => { const r = rng(seed * 71 + 3); return Array.from({ length: 16 }, () => (r() < 0.46 ? pick(warm, r) : '')); })(), C = 128;
  const win: Record<Wall, [number, number, number, number]> = { stone: [36, 26, 56, 78], flat: [24, 28, 80, 70], glass: [4, 5, 120, 118], strip: [0, 34, 128, 62], metal: [22, 30, 84, 34], brick: [32, 28, 64, 74] };
  const [wx, wy, ww, wh] = win[kind], arch = kind === 'stone';
  const pane = (g: G2, x: number, y: number, grow = 0) => { g.beginPath(); const a = x + wx - grow, b = y + wy - grow, w = ww + grow * 2, h = wh + grow * 2; if (arch) { g.moveTo(a, b + h); g.lineTo(a, b + w * 0.4); g.quadraticCurveTo(a, b, a + w / 2, b); g.quadraticCurveTo(a + w, b, a + w, b + w * 0.4); g.lineTo(a + w, b + h); g.closePath(); } else g.rect(a, b, w, h); };
  const bars = (g: G2, x: number, y: number, c: string) => { g.fillStyle = c; if (kind === 'glass') { g.fillRect(x + 62, y, 3, C); g.fillRect(x, y + 88, C, 3); } else if (kind === 'strip') { for (let k = 0; k < 4; k++) g.fillRect(x + k * 32, y + wy, 3, wh); } else { g.fillRect(x + 62, y + wy, 4, wh); g.fillRect(x + wx, y + wy + wh * 0.38, ww, 3); } };
  const each = (f: (x: number, y: number, k: number) => void) => { for (let k = 0; k < 16; k++) f((k % 4) * C, Math.floor(k / 4) * C, k); };
  const base = (g: G2, r: () => number) => {
    g.fillStyle = wall; g.fillRect(0, 0, F, F); speck(g, r, 0, 0, F, F, 2600, 0.08, 4);
    if (kind === 'brick') { for (let j = 0; j < 64; j++) for (let i = 0; i < 17; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,220,200' : '20,0,10'},${r() * 0.16})`; g.fillRect(i * 32 - (j % 2) * 16 + 1, j * 8 + 1, 30, 6); } }
    if (kind === 'stone') for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,240,210' : '30,10,0'},${r() * 0.13})`; g.fillRect(i * 64 - (j % 2) * 32 + 1, j * 32 + 1, 62, 30); }
    if (kind === 'metal') for (let i = 0; i < 64; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.16)'; g.fillRect(i * 8, 0, 8, F); }
    if (kind === 'flat') for (let i = 0; i < 14; i++) { const x = r() * F, q = g.createLinearGradient(0, 0, 0, 160); q.addColorStop(0, 'rgba(0,0,20,.16)'); q.addColorStop(1, 'rgba(0,0,20,0)'); g.fillStyle = q; g.save(); g.translate(x, Math.floor(r() * 4) * C); g.fillRect(0, 0, 5 + r() * 10, 160); g.restore(); }
  };
  const a = canvasTex(F, F, (g) => {
    const r = rng(seed + 9); base(g, r);
    each((x, y, k) => {
      if (kind !== 'glass') { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, y + C - 7, C, 7); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x, y + C - 10, C, 3); }
      g.fillStyle = kind === 'metal' ? '#c4ccde' : 'rgba(255,255,255,.42)'; pane(g, x, y, 6); g.fill(); const q = g.createLinearGradient(x, y + wy, x + ww * 0.7, y + wy + wh); q.addColorStop(0, '#33456f'); q.addColorStop(0.45, '#1a2442'); q.addColorStop(0.5, '#2c3d66'); q.addColorStop(1, '#121a30'); g.fillStyle = q; pane(g, x, y); g.fill(); bars(g, x, y, kind === 'glass' ? '#6b7aa8' : '#dfe4ef');
      if (kind === 'stone' || (kind === 'brick' && k % 3)) { const c = pick(['#3f6f6a', '#7a4a3a', '#4a5a8a'], r); for (const s of [-1, 1]) { const u = x + 64 + s * (ww / 2 + 15) - 10; g.fillStyle = c; g.fillRect(u, y + wy + 12, 20, wh - 12); g.fillStyle = 'rgba(0,0,0,.35)'; for (let j = 0; j < 8; j++) g.fillRect(u + 3, y + wy + 17 + j * 8, 14, 3); } }
      if (kind !== 'glass' && kind !== 'strip') { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + wx - 9, y + wy + wh + 4, ww + 18, 5); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + wx - 9, y + wy + wh + 9, ww + 18, 5); }
    });
  });
  const b = canvasTex(F, F, (g) => {
    const r = rng(seed + 5); g.fillStyle = '#000'; g.fillRect(0, 0, F, F);
    each((x, y, k) => {
      if (!lit[k]) return; const q = g.createLinearGradient(0, y + wy, 0, y + wy + wh); q.addColorStop(0, lit[k]); q.addColorStop(0.7, '#' + new THREE.Color(lit[k]).multiplyScalar(0.5).getHexString()); q.addColorStop(1, '#2a1a18'); g.save(); pane(g, x, y); g.clip(); g.fillStyle = q; g.fillRect(x, y, C, C); const v = r();
      if (v < 0.4) { g.fillStyle = 'rgba(60,20,30,.55)'; g.fillRect(x + wx, y + wy, ww * 0.22, wh); g.fillRect(x + wx + ww * 0.78, y + wy, ww * 0.22, wh); } else if (v < 0.6) { g.fillStyle = 'rgba(20,10,30,.8)'; const c = x + wx + ww * (0.3 + r() * 0.4), f = y + wy + wh; g.beginPath(); g.arc(c, f - 34, 9, 0, 7); g.fill(); g.beginPath(); g.ellipse(c, f - 8, 15, 20, 0, 0, 7); g.fill(); } else if (v < 0.78) { g.fillStyle = 'rgba(20,40,20,.75)'; for (let j = 0; j < 7; j++) { g.beginPath(); g.ellipse(x + wx + 16 + r() * 22, y + wy + wh - 14 - r() * 18, 4, 11, r() * 3, 0, 7); g.fill(); } } else { g.fillStyle = 'rgba(10,10,30,.45)'; for (let j = 0; j < 6; j++) g.fillRect(x + wx, y + wy + j * 7, ww, 3); }
      bars(g, x, y, 'rgba(0,0,0,.65)'); g.restore();
    });
  });
  const c = canvasTex(F / 2, F / 2, (g) => { g.scale(0.5, 0.5); g.fillStyle = '#999'; g.fillRect(0, 0, F, F); if (kind === 'metal') for (let i = 0; i < 64; i += 2) { g.fillStyle = '#c4c4c4'; g.fillRect(i * 8, 0, 8, F); } if (kind === 'brick') { g.fillStyle = '#777'; for (let j = 0; j < 64; j++) g.fillRect(0, j * 8, F, 1.5); } each((x, y) => { g.fillStyle = '#fff'; pane(g, x, y, 7); g.fill(); g.fillStyle = '#222'; pane(g, x, y); g.fill(); bars(g, x, y, '#ccc'); if (kind !== 'glass') { g.fillStyle = '#eee'; g.fillRect(x, y + C - 11, C, 5); } }); }, false);
  for (const t of [a, b, c]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; } return [a, b, c];
}
/** Street level: 8 fronts of 6 x 4 metres. Colour and light. 6 = roller shutter, 7 = house door. */
export function shopTex(): [THREE.Texture, THREE.Texture] {
  const W = 384, H = 256, paint = (glow: boolean) => canvasTex(W * 4, H * 2, (g) => {
    for (let i = 0; i < 8; i++) {
      const r = rng(i * 13 + 2), x = (i % 4) * W, y = Math.floor(i / 4) * H; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, W, H); g.clip();
      g.fillStyle = glow ? '#000' : ['#5b4a52', '#3f5668', '#6b5a48', '#4a4f72', '#5e4a3c', '#3c5a56', '#4b5063', '#665c58'][i]; g.fillRect(0, 0, W, H); if (!glow) { speck(g, r, 0, 0, W, H, 700, 0.1); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, H - 26, W, 26); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 8, W, 5); }
      const k = glow ? 1 : 0.55, tone = (c: string) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
      if (i < 6) {
        const warm = ['#ffcf8a', '#ffd9a0', '#c9f0d8', '#a9d4ff', '#ffe0a8', '#ffb8dc'][i], room = (a: number, w: number, top = 40) => { const q = g.createLinearGradient(0, top, 0, H - 30); q.addColorStop(0, tone(warm)); q.addColorStop(1, tone('#7a4a3a')); g.fillStyle = q; g.fillRect(a, top, w, H - 30 - top); };
        if (!glow) { g.fillStyle = '#e2e6f0'; g.fillRect(14, 34, 250, H - 58); g.fillRect(280, 34, 90, H - 58); } room(20, 238); room(286, 78);
        const shelf = (y0: number, f: (n: number) => void) => { g.fillStyle = tone('#6b4430'); g.fillRect(24, y0, 230, 5); for (let n = 0; n < 9; n++) { g.save(); g.translate(38 + n * 25, y0); f(n); g.restore(); } };
        if (i === 0) for (const s of [100, 150, 200]) shelf(s, (n) => { g.fillStyle = tone(pick(['#d98f4a', '#e8b06a', '#a8622e'], r)); g.beginPath(); g.ellipse(0, -8, 11, 7 + (n % 2) * 3, 0, 0, 7); g.fill(); });
        if (i === 1) { for (const c of [60, 130, 200]) { g.fillStyle = tone('#5a3324'); g.fillRect(c - 24, 176, 48, 5); g.fillRect(c - 3, 176, 6, 50); g.fillStyle = tone('#2a1a2a'); for (const s of [-1, 1]) { g.beginPath(); g.arc(c + s * 24, 134, 11, 0, 7); g.fill(); g.beginPath(); g.ellipse(c + s * 26, 172, 14, 28, 0, 0, 7); g.fill(); } g.fillStyle = tone('#ffffff'); g.fillRect(c - 5, 168, 9, 8); g.fillStyle = tone('#fff3c0'); g.beginPath(); g.arc(c, 66, 9, 0, 7); g.fill(); g.fillRect(c - 1, 40, 2, 20); } }
        if (i === 2) for (const s of [90, 132, 174, 216]) shelf(s, () => { g.fillStyle = tone(pick(['#ff7a5a', '#ffd23d', '#5fc88a', '#5fa8ff', '#ffffff', '#d86ad0'], r)); g.fillRect(-9, -26, 8, 26); g.fillRect(2, -20, 8, 20); });
        if (i === 3) for (const [a, b] of [[34, 60], [110, 60], [186, 60], [34, 136], [110, 136], [186, 136]]) { g.fillStyle = tone('#10182c'); g.fillRect(a, b, 64, 46); g.fillStyle = tone(pick(['#4fe3ff', '#ff7ac8', '#7dff9a', '#ffd23d'], r)); g.fillRect(a + 4, b + 4, 56, 36); g.fillStyle = 'rgba(255,255,255,.6)'; for (let q = 0; q < 3; q++) g.fillRect(a + 9, b + 10 + q * 9, 20 + r() * 24, 4); }
        if (i === 4) for (const s of [92, 140, 188, 226]) shelf(s, () => { for (let q = 0; q < 3; q++) { g.fillStyle = tone(pick(['#a83f3a', '#3f6fa8', '#4a8a5a', '#d9a63a', '#7a4a9a'], r)); g.fillRect(-10 + q * 7, -34 + r() * 6, 6, 34); } });
        if (i === 5) for (let n = 0; n < 30; n++) { const a = 34 + r() * 210, b = 120 + r() * 90; g.strokeStyle = tone('#3f8a5a'); g.lineWidth = 3; g.beginPath(); g.moveTo(a, b + 34); g.lineTo(a, b); g.stroke(); g.fillStyle = tone(pick(['#ff6f91', '#ffd23d', '#ffffff', '#c77dff', '#ff8a5a'], r)); g.beginPath(); g.arc(a, b, 9, 0, 7); g.fill(); }
        g.fillStyle = glow ? 'rgba(0,0,0,.6)' : '#e2e6f0'; g.fillRect(136, 34, 5, H - 60); g.fillRect(322, 34, 4, H - 60); g.fillStyle = tone('#ffffff'); g.fillRect(312, 130, 6, 30); if (!glow) { g.fillStyle = 'rgba(200,220,255,.13)'; g.beginPath(); g.moveTo(40, H - 30); g.lineTo(150, 40); g.lineTo(200, 40); g.lineTo(90, H - 30); g.fill(); }
      } else if (i === 6) { if (!glow) { for (let j = 0; j < 17; j++) { g.fillStyle = j % 2 ? '#7d86a0' : '#9aa3bd'; g.fillRect(24, 40 + j * 11, W - 48, 11); } g.fillStyle = '#2b3352'; g.fillRect(24, H - 34, W - 48, 8); g.lineWidth = 9; g.lineCap = 'round'; for (const [c, o] of [['#ff5fa8', 0], ['#5fe0ff', 6]] as const) { g.strokeStyle = c; g.beginPath(); g.moveTo(70 + o, 150); g.bezierCurveTo(110, 60, 140, 210, 180 + o, 120); g.bezierCurveTo(210, 60, 230, 190, 300 + o, 100); g.stroke(); } } else { g.fillStyle = '#ffd9a0'; g.fillRect(170, 18, 44, 8); } }
      else { if (!glow) { g.fillStyle = '#cfc6b8'; g.fillRect(140, 44, 104, H - 60); g.fillStyle = '#7a3f34'; g.fillRect(150, 54, 84, H - 80); g.fillStyle = 'rgba(0,0,0,.3)'; for (const [a, b] of [[158, 64], [196, 64], [158, 140], [196, 140]]) g.fillRect(a, b, 30, 62); g.fillStyle = '#ffd23d'; g.beginPath(); g.arc(224, 146, 5, 0, 7); g.fill(); g.fillStyle = '#9aa3bd'; g.fillRect(262, 120, 22, 34); g.fillStyle = '#20263c'; for (let q = 0; q < 6; q++) g.fillRect(266 + (q % 2) * 8, 126 + Math.floor(q / 2) * 8, 5, 5); g.fillStyle = '#3a4260'; g.fillRect(26, 70, 80, 60); g.fillRect(300, 70, 64, 60); } else { g.fillStyle = '#ffe2a8'; g.fillRect(150, 30, 84, 9); g.fillStyle = '#ffc98a'; g.fillRect(30, 74, 72, 52); g.fillStyle = '#000'; g.fillRect(64, 74, 4, 52); } }
      g.restore();
    }
  });
  const a = paint(false), b = paint(true); a.anisotropy = b.anisotropy = 8; return [a, b];
}
export const SIGNS = ['מאפיית הביט', 'קפה 127.0.0.1', 'פלאפל PING', 'כבלים ובניו', 'מלון TTL', 'ספרים /24', 'פיצה Port 80', 'פרחי הנתב', 'גלידה 404', 'מכולת הבית', 'שעוני Dead', 'חניון Area 0', 'טוסטר DHCP', 'אופני Cost', 'מרק Hello', 'תפוס תור'];
export function signTex(): THREE.Texture {
  return canvasTex(1024, 1024, (g) => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
    SIGNS.forEach((s, i) => { const x = (i % 2) * 512, y = Math.floor(i / 2) * 128, c = ['#ff5fc4', '#4fe3ff', '#ffd23d', '#7dff9a', '#ff8a5c', '#b79bff'][i % 6]; g.fillStyle = '#0d1022'; g.fillRect(x, y, 512, 128); g.strokeStyle = c; g.lineWidth = 7; g.shadowColor = c; g.shadowBlur = 16; g.strokeRect(x + 14, y + 14, 484, 100); g.font = '900 62px "Heebo Variable", Arial'; g.shadowBlur = 22; g.fillStyle = '#fff'; g.fillText(s, x + 256, y + 68, 440); g.shadowBlur = 0; });
  });
}
/** Roof posters, 2 x 4 pictures. */
export const ADS: [string, string, string, string][] = [['סודה LSA', 'מוצפים בטעם', '#ff5f7a', '#ffd23d'], ['0.0.0.0/0', 'תמיד יש דרך', '#2f6fe0', '#8dffea'], ['רדיו OSPF 89 FM', 'כולם מקשיבים לכולם', '#7a3fd0', '#ff9fe0'], ['מתחמי /24', '254 דירות. פינוי מיידי', '#0f7a5a', '#c8ff9a'], ['NAT ושות׳', 'כתובת אחת לכל המשפחה', '#c9612e', '#ffe08a'], ['נעלי TTL', 'רצות עד הקפיצה האחרונה', '#b02a6a', '#ffc0dc'], ['שומרי ACL', 'השורה הראשונה מחליטה', '#26304f', '#ff6a5a'], ['מלון Loopback', 'תמיד חוזרים אלינו', '#14607a', '#ffd88a']];
export function adTex(): THREE.Texture {
  return canvasTex(1024, 1024, (g) => {
    g.textBaseline = 'middle'; g.direction = 'rtl';
    ADS.forEach(([t, s, c, d], i) => { const x = (i % 2) * 512, y = Math.floor(i / 2) * 256, r = rng(i + 3); g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, 512, 256); g.clip(); const q = g.createLinearGradient(0, 0, 512, 256); q.addColorStop(0, c); q.addColorStop(1, '#' + new THREE.Color(c).multiplyScalar(0.4).getHexString()); g.fillStyle = q; g.fillRect(0, 0, 512, 256); g.globalAlpha = 0.5; g.fillStyle = d; for (let k = 0; k < 7; k++) { g.beginPath(); const a = 40 + r() * 130, b = 40 + r() * 180, z = 12 + r() * 34; if (i % 3 === 0) g.arc(a, b, z, 0, 7); else if (i % 3 === 1) { g.moveTo(a - z, b + z); g.lineTo(a, b - z); g.lineTo(a + z, b + z); } else g.rect(a - z, b - z, z * 2, z * 2); g.fill(); } g.globalAlpha = 1; g.strokeStyle = d; g.lineWidth = 8; g.beginPath(); for (let k = 0; k < 4; k++) { const a = [40, 150, 60, 170][k], b = [60, 110, 190, 220][k]; if (k) g.lineTo(a, b); else g.moveTo(a, b); } g.stroke(); g.fillStyle = '#fff'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc([40, 150, 60, 170][k], [60, 110, 190, 220][k], 15, 0, 7); g.fill(); } g.textAlign = 'right'; g.fillStyle = '#fff'; g.font = '900 62px "Heebo Variable", Arial'; g.fillText(t, 488, 104, 330); g.fillStyle = d; g.font = '700 31px "Heebo Variable", Arial'; g.fillText(s, 488, 168, 320); g.restore(); });
  });
}
