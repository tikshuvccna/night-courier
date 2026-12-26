/** Things to pick up: spinning discs with a drawn icon, and the glow under them. */
import * as THREE from 'three';
import { canvasTex, glowTex } from '../world/mesh';
import { plane } from '../world/vehicles';
import { ARM_COL, tool } from '../world/people';
export type DropKind = 'coin' | 'heart' | 'turbo' | 'ammo' | 'armor' | 'magnet' | 'star' | 'ghost' | 'double' | 'tool';
export const DROP_COL: Record<DropKind, string> = { coin: '#ffd23d', heart: '#ff5a7a', turbo: '#5fe0ff', ammo: '#ffb347', armor: '#6fa8ff', magnet: '#ff6a5a', star: '#fff07a', ghost: '#c9a5ff', double: '#ff7a3a', tool: '#ffd23d' };
type C = CanvasRenderingContext2D;
const poly = (g: C, p: number[]) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
const ICON: Record<DropKind, (g: C) => void> = {
  coin: (g) => { g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 26, 0, 7); g.stroke(); g.fillRect(59, 44, 10, 40); },
  heart: (g) => { g.beginPath(); g.moveTo(64, 98); g.bezierCurveTo(14, 62, 30, 26, 64, 46); g.bezierCurveTo(98, 26, 114, 62, 64, 98); g.fill(); },
  turbo: (g) => poly(g, [74, 22, 36, 70, 60, 70, 52, 106, 92, 56, 68, 56]),
  ammo: (g) => { for (const x of [36, 56, 76]) { g.beginPath(); g.roundRect(x, 34, 15, 60, [8, 8, 2, 2]); g.fill(); } },
  armor: (g) => { g.beginPath(); g.moveTo(64, 24); g.lineTo(98, 36); g.quadraticCurveTo(98, 84, 64, 104); g.quadraticCurveTo(30, 84, 30, 36); g.fill(); },
  magnet: (g) => { g.lineWidth = 17; g.beginPath(); g.arc(64, 58, 25, Math.PI, 0); g.lineTo(89, 92); g.moveTo(39, 58); g.lineTo(39, 92); g.stroke(); g.fillStyle = '#ffffff'; g.fillRect(30, 82, 18, 14); g.fillRect(80, 82, 18, 14); },
  star: (g) => { const p: number[] = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 17 : 42; p.push(64 + Math.cos(a) * r, 66 + Math.sin(a) * r); } poly(g, p); },
  ghost: (g) => { g.beginPath(); g.arc(64, 56, 28, Math.PI, 0); g.lineTo(92, 100); g.lineTo(78, 88); g.lineTo(64, 100); g.lineTo(50, 88); g.lineTo(36, 100); g.fill(); g.fillStyle = '#fff'; for (const x of [54, 74]) { g.beginPath(); g.arc(x, 56, 6, 0, 7); g.fill(); } },
  tool: () => {},
  double: (g) => { g.font = '900 60px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('x2', 64, 68); },
};
const pads = new Map<string, THREE.MeshBasicMaterial>(), mats = new Map<DropKind, THREE.Material[]>(), body = new THREE.CylinderGeometry(1, 1, 0.24, 28).rotateX(Math.PI / 2);
export function dropModel(k: DropKind, arm = ''): THREE.Group {
  if (k === 'tool') { const o = new THREE.Group(), t = tool(arm), c = ARM_COL[arm]; t.rotation.z = 0.25; t.scale.setScalar(3); t.position.y = 0.25; let g = pads.get(arm); if (!g) pads.set(arm, g = new THREE.MeshBasicMaterial({ map: glowTex, color: c, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); const q = new THREE.Mesh(plane, g); q.scale.setScalar(6.5); q.position.y = -1.04; o.add(t, q); return o; }
  let m = mats.get(k); if (!m) { const c = DROP_COL[k], t = canvasTex(128, 128, (g) => { g.fillStyle = '#12183a'; g.fillRect(0, 0, 128, 128); g.lineWidth = 9; g.strokeStyle = c; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.stroke(); g.fillStyle = c; ICON[k](g); }); const f = new THREE.MeshBasicMaterial({ map: t }); mats.set(k, m = [new THREE.MeshBasicMaterial({ color: c }), f, f, new THREE.MeshBasicMaterial({ map: glowTex, color: c, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })]); }
  const o = new THREE.Group(), s = k === 'coin' ? 0.45 : 0.95, d = new THREE.Mesh(body, m.slice(0, 3)); d.scale.setScalar(s); const g = new THREE.Mesh(plane, m[3]); g.scale.setScalar(k === 'coin' ? 2 : 5); g.position.y = -1.05; o.add(d, g); return o;
}
