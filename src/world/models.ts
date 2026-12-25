/** Everything that moves, plus the floating signs. All models face +x. */
import * as THREE from 'three';
import { canvasTex } from './mesh';
export * from './people';
export * from './vehicles';
export * from './machines';
/** A road-sign label that always faces the camera. */
export function label(text: string, bg = '#0a5c3c', size = 1, fg = '#ffffff'): THREE.Sprite {
  const t = canvasTex(512, 160, (g) => { g.direction = /[\u0590-\u05ff]/.test(text) ? 'rtl' : 'ltr'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(6, 10, 500, 140, 30); g.fill(); g.fillStyle = bg; g.beginPath(); g.roundRect(14, 18, 484, 124, 24); g.fill(); g.fillStyle = fg; g.font = '900 74px "Heebo Variable", Arial'; g.fillText(text, 256, 86, 450); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: '#a9adb8', fog: false, depthTest: false, transparent: true })); s.scale.set(9 * size, 2.8 * size, 1); s.renderOrder = 10; return s;
}
export const dropLabel = (s: THREE.Sprite): void => { s.removeFromParent(); s.material.map?.dispose(); s.material.dispose(); };
