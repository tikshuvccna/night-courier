/** A small modelling kit: every shape is written into a bag of triangles, and a bag becomes one mesh. */
import * as THREE from 'three';
const C = new THREE.Color();
export interface Sec { y: number; l: number; w: number; r?: number; x?: number; z?: number }
/** Colours are read from text once. */
const tints = new Map<string, THREE.Color>();
const tint = (c: string): THREE.Color => { let t = tints.get(c); if (!t) tints.set(c, t = new THREE.Color(c)); return t; };
const mixed = new Map<string, string>();
/** A colour made darker or lighter. */
export const shadeOf = (c: string, k: number): string => { const q = c + Math.round(k * 50); let t = mixed.get(q); if (!t) mixed.set(q, t = '#' + new THREE.Color(c).multiplyScalar(Math.round(k * 50) / 50).getHexString()); return t; };
export class Bag {
  /** Smaller = fewer corners on round shapes. */
  static fine = 1;
  p: number[] = []; n: number[] = []; c: number[] = []; u: number[] = [];
  /** Extra darkness by place, e.g. low down or facing the ground. */
  ao: ((x: number, y: number, z: number, ny: number) => number) | null = null;
  /** Which two bones hold a point, and how much of the second one. */
  bone: ((x: number, y: number, z: number) => [number, number, number]) | null = null;
  private sk: number[] = []; private wh: number[] = []; private hub: [number, number, number, number] | null = null;
  /** Everything added inside `f` is part of a wheel around (x, y, z). */
  turn(x: number, y: number, z: number, front: boolean, f: () => void): this { this.hub = [x, y, z, front ? 1 : 0]; f(); this.hub = null; return this; }
  /** Bookkeeping for the corner that was just written. */
  private mark(): void { const i = this.p.length - 3, x = this.p[i], y = this.p[i + 1], z = this.p[i + 2]; if (this.ao) { const k = this.ao(x, y, z, this.n[i + 1]); this.c[i] *= k; this.c[i + 1] *= k; this.c[i + 2] *= k; } if (this.bone) this.sk.push(...this.bone(x, y, z)); if (this.hub) { while (this.wh.length < i / 3 * 4) this.wh.push(0, 0, 0, -1); this.wh.push(...this.hub); } }
  private m: THREE.Matrix4 | null = null; private nm = new THREE.Matrix3(); private v = new THREE.Vector3();
  /** Everything added inside `f` is placed at x,y,z and turned by a (0 = facing +x). */
  at(x: number, y: number, z: number, a: number, f: () => void, s = 1): this {
    const old = this.m, k = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a), new THREE.Vector3(s, s, s));
    this.m = old ? old.clone().multiply(k) : k; this.nm.getNormalMatrix(this.m); f(); this.m = old; if (old) this.nm.getNormalMatrix(old); return this;
  }
  tri(a: number[], b: number[], c: number[], col: string, uv?: number[][]): void {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = this.v.set(e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]).normalize();
    if (this.m) n.applyMatrix3(this.nm).normalize();
    const nx = n.x, ny = n.y, nz = n.z; C.copy(tint(col));
    [a, b, c].forEach((q, i) => {
      const t = this.v.set(q[0], q[1], q[2]); if (this.m) t.applyMatrix4(this.m);
      this.p.push(t.x, t.y, t.z); this.n.push(nx, ny, nz); this.c.push(C.r, C.g, C.b); this.u.push(uv?.[i][0] ?? 0, uv?.[i][1] ?? 0); this.mark();
    });
  }
  /** One corner with its own normal. */
  private vert(q: number[], n: number[], col: string, uv?: number[]): void {
    const t = this.v.set(q[0], q[1], q[2]); if (this.m) t.applyMatrix4(this.m); this.p.push(t.x, t.y, t.z);
    t.set(n[0], n[1], n[2]); if (this.m) t.applyMatrix3(this.nm); t.normalize(); this.n.push(t.x, t.y, t.z); C.copy(tint(col)); this.c.push(C.r, C.g, C.b); this.u.push(uv?.[0] ?? 0, uv?.[1] ?? 0); this.mark();
  }
  /** A smooth skin over rings of points. Corners sharper than `crease` stay sharp. Closed around; open at both ends unless capped. */
  skin(R: number[][][], col: string | ((k: number, i: number) => string), crease = 0.55, caps = true): this {
    const K = R.length - 1, N = R[0].length, f: number[][][] = []; let out = 0;
    const mid = R.map((r) => [0, 1, 2].map((q) => r.reduce((s, v) => s + v[q], 0) / N));
    for (let k = 0; k < K; k++) { f[k] = []; for (let i = 0; i < N; i++) { const a = R[k][i], b = R[k][(i + 1) % N], c = R[k + 1][(i + 1) % N], d = R[k + 1][i], e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], g = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], l = Math.hypot(n[0], n[1], n[2]) || 1; const m = n.map((v) => v / l); f[k][i] = m; const x = mid[k]; out += l * (m[0] * ((a[0] + c[0]) / 2 - (x[0] + mid[k + 1][0]) / 2) + m[1] * ((a[1] + c[1]) / 2 - (x[1] + mid[k + 1][1]) / 2) + m[2] * ((a[2] + c[2]) / 2 - (x[2] + mid[k + 1][2]) / 2)); } }
    const flip = out < 0; if (flip) for (const r of f) for (const n of r) { n[0] *= -1; n[1] *= -1; n[2] *= -1; }
    const at = (k: number, i: number, F: number[]) => { let x = 0, y = 0, z = 0; for (const a of [k - 1, k]) for (const b of [i - 1, i]) { const n = f[a]?.[(b + N) % N]; if (!n) continue; if (n[0] * F[0] + n[1] * F[1] + n[2] * F[2] >= crease) { x += n[0]; y += n[1]; z += n[2]; } } return x || y || z ? [x, y, z] : F; };
    for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, F = f[k][i], c = typeof col === 'string' ? col : col(k, i), V = [[k, i], [k, j], [k + 1, j], [k + 1, i]], o = flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]; for (const q of o) { const [a, b] = V[q]; this.vert(R[a][b], at(a, b, F), c); } }
    if (caps) for (const [k, s] of [[0, -1], [K, 1]]) { const r = R[k], o = R[k === 0 ? 1 : K - 1], m = mid[k], q = mid[k === 0 ? 1 : K - 1]; if (Math.hypot(r[0][0] - m[0], r[0][1] - m[1], r[0][2] - m[2]) < 0.004) continue; void o; const d = [m[0] - q[0], m[1] - q[1], m[2] - q[2]], c = typeof col === 'string' ? col : col(Math.min(k, K - 1), 0), rev = (s > 0) !== flip; for (let i = 0; i < N; i++) { const a = r[i], b = r[(i + 1) % N]; this.vert(m, d, c); if (rev) { this.vert(a, d, c); this.vert(b, d, c); } else { this.vert(b, d, c); this.vert(a, d, c); } } }
    return this;
  }
  /** A limb: rings stacked along y. Every ring is [y, radius forward, radius sideways, x, z]. */
  limb(S: number[][], col: string | ((k: number, i: number) => string), n = 12, crease = 0.2): this { n = Math.max(6, Math.round(n * Bag.fine)); return this.skin(S.map(([y, a, b, x = 0, z = 0]) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return [x + Math.cos(t) * a, y, z + Math.sin(t) * b]; })), col, crease); }
  /** An egg shape. `part` 0..1 keeps only the top part (1 = all). */
  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, col: string | ((k: number, i: number) => string), n = 10, part = 1): this {
    n = Math.max(5, Math.round(n * Bag.fine));     const R: number[][][] = [], K = Math.max(3, Math.round(n * 0.6)); for (let k = 0; k <= K; k++) { const p = Math.PI * (1 - part * (1 - k / K)) , e = k === K ? Math.PI : p, r = Math.max(0.001, Math.sin(e)), h = -Math.cos(e); R.push(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x + Math.cos(a) * r * rx, y + h * ry, z + Math.sin(a) * r * rz]; })); }
    return this.skin(R, col, -0.2, false);
  }
  /** A round bar between two points. */
  tube(a: number[], b: number[], r: number, col: string, r2 = r, n = 8): this {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(), w = d.clone().cross(u), ring = (p: number[], q: number) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, c = Math.cos(t) * q, s = Math.sin(t) * q; return [p[0] + u.x * c + w.x * s, p[1] + u.y * c + w.y * s, p[2] + u.z * c + w.z * s]; });
    return this.skin([ring(a, r), ring(b, r2)], col, 0.3);
  }
  /** A shell along x: every slice is a rounded box from y0 to y1, `top` metres wide above and `w` wide below. */
  hull(S: { x: number; w: number; top?: number; y0: number; y1: number; r?: number }[], col: string | ((k: number, i: number) => string), crease = 0.75, seg = 3): this {
    const ring = (s: (typeof S)[0]) => { const t = s.top ?? s.w, h = s.y1 - s.y0, r = Math.min(s.r ?? 0.15, h / 2 - 0.001, t / 2 - 0.001), o: number[][] = []; for (const [sz, sy, q] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= seg; i++) { const a = (q + i / seg) * Math.PI / 2, y = (s.y0 + s.y1) / 2 + sy * (h / 2 - r) + Math.sin(a) * r, k = (y - s.y0) / (h || 1), half = (s.w + (t - s.w) * k) / 2; o.push([s.x, y, sz * (half - r) + Math.cos(a) * r]); } return o; };
    return this.skin(S.map(ring), col, crease);
  }
  /** Ring around the y axis (tyres lie down with `at`). */
  hoop(x: number, y: number, z: number, R: number, r: number, col: string, n = 16, axis: 'y' | 'z' = 'y'): this {
    n = Math.max(7, Math.round(n * Bag.fine));     const P: number[][][] = []; for (let k = 0; k < 6; k++) { const b = k / 6 * Math.PI * 2; P.push(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, q = R + Math.cos(b) * r, h = Math.sin(b) * r; return axis === 'y' ? [x + Math.cos(a) * q, y + h, z + Math.sin(a) * q] : [x + Math.cos(a) * q, y + Math.sin(a) * q, z + h]; })); }
    for (let k = 0; k < 6; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = P[k][i], B = P[k][j], c = P[(k + 1) % 6][j], D = P[(k + 1) % 6][i], b = (k + 0.5) / 6 * Math.PI * 2, a = (i + 0.5) / n * Math.PI * 2, nn = axis === 'y' ? [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)] : [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)]; const V = axis === 'y' ? [A, c, B, A, D, c] : [A, B, c, A, c, D]; for (const q of V) this.vert(q, nn, col); }
    return this;
  }
  quad(a: number[], b: number[], c: number[], d: number[], col = '#fff', uv = [[0, 0], [1, 0], [1, 1], [0, 1]]): this { this.tri(a, b, c, col, [uv[0], uv[1], uv[2]]); this.tri(a, c, d, col, [uv[0], uv[2], uv[3]]); return this; }
  /** Flat rectangle on the ground, seen from above. */
  flat(x: number, y: number, z: number, l: number, w: number, col = '#fff', uv?: number[][]): this { const a = l / 2, b = w / 2; return this.quad([x - a, y, z + b], [x + a, y, z + b], [x + a, y, z - b], [x - a, y, z - b], col, uv); }
  box(x: number, y: number, z: number, l: number, h: number, w: number, col: string, top = col): this {
    const a = x - l / 2, b = x + l / 2, c = z - w / 2, d = z + w / 2, e = y + h;
    return this.quad([a, y, d], [b, y, d], [b, e, d], [a, e, d], col).quad([b, y, c], [a, y, c], [a, e, c], [b, e, c], col).quad([b, y, d], [b, y, c], [b, e, c], [b, e, d], col).quad([a, y, c], [a, y, d], [a, e, d], [a, e, c], col).quad([a, e, d], [b, e, d], [b, e, c], [a, e, c], top);
  }
  /** Rounded sections stacked upwards: car bodies, people, drones, tanks. */
  loft(secs: Sec[], col: string | string[], top?: string, seg = 3): this {
    const ring = (s: Sec) => {
      const r = Math.min(s.r ?? 0.2, s.l / 2, s.w / 2), o: number[][] = [];
      [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sz, q]) => { for (let i = 0; i <= seg; i++) { const a = (q + i / seg) * Math.PI / 2; o.push([(s.x ?? 0) + sx * (s.l / 2 - r) + Math.cos(a) * r, s.y, (s.z ?? 0) + sz * (s.w / 2 - r) + Math.sin(a) * r]); } });
      return o;
    };
    const R = secs.map(ring); this.skin(R, (k) => (Array.isArray(col) ? col[Math.min(k, col.length - 1)] : col), 0.6, false);
    const last = R[R.length - 1], s = secs[secs.length - 1], mid = [s.x ?? 0, s.y, s.z ?? 0], tc = top ?? (Array.isArray(col) ? col[col.length - 1] : col);
    for (let i = 0; i < last.length; i++) this.tri(mid, last[(i + 1) % last.length], last[i], tc);
    return this;
  }
  cyl(x: number, y: number, z: number, r: number, h: number, col: string, top = col, r2 = r): this { return this.loft([{ y, l: r * 2, w: r * 2, r, x, z }, { y: y + h, l: r2 * 2, w: r2 * 2, r: r2, x, z }], col, top); }
  geo(pickTri?: number[]): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), n = pickTri ? pickTri.length * 3 : this.p.length / 3, P = new Float32Array(n * 3), M8 = new Int8Array(n * 4), C8 = new Uint16Array(n * 4), U = new Float32Array(n * 2);
    for (let q = 0; q < n; q++) { const i = pickTri ? pickTri[Math.floor(q / 3)] * 3 + q % 3 : q; for (let k = 0; k < 3; k++) { P[q * 3 + k] = this.p[i * 3 + k]; M8[q * 4 + k] = Math.round(this.n[i * 3 + k] * 127); C8[q * 4 + k] = Math.round(Math.min(1, this.c[i * 3 + k]) * 65535); } C8[q * 4 + 3] = 65535; U[q * 2] = this.u[i * 2]; U[q * 2 + 1] = this.u[i * 2 + 1]; }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(M8, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C8, 4, true)); if (U.some((q) => q !== 0)) g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    if (this.sk.length) { const I = new Uint8Array(n * 4), O = new Uint8Array(n * 4); for (let q = 0; q < n; q++) { I[q * 4] = this.sk[q * 3]; I[q * 4 + 1] = this.sk[q * 3 + 1]; O[q * 4 + 1] = Math.round(this.sk[q * 3 + 2] * 255); O[q * 4] = 255 - O[q * 4 + 1]; } g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(O, 4, true)); }
    if (this.wh.length) { while (this.wh.length < n * 4) this.wh.push(0, 0, 0, -1); g.setAttribute('whl', new THREE.BufferAttribute(new Float32Array(this.wh), 4)); }
    g.computeBoundingSphere(); return g;
  }
  /** Cuts the bag into square pieces of `size` metres, so the camera only draws what it sees. */
  pieces(size: number): THREE.BufferGeometry[] {
    const m = new Map<string, number[]>(), n = this.p.length / 9; for (let t = 0; t < n; t++) { const x = (this.p[t * 9] + this.p[t * 9 + 3] + this.p[t * 9 + 6]) / 3, z = (this.p[t * 9 + 2] + this.p[t * 9 + 5] + this.p[t * 9 + 8]) / 3, k = Math.floor(x / size) + ',' + Math.floor(z / size); let l = m.get(k); if (!l) m.set(k, l = []); l.push(t); }
    return [...m.values()].map((l) => this.geo(l));
  }
}
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const glowTex = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.45)'); r.addColorStop(0.65, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
export { eye, seeThrough } from './mat';
