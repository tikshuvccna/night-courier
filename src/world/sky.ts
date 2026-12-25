/** What shiny things reflect: a night sky with a warm city glow and rows of street lights. */
import * as THREE from 'three';
export function nightEnv(ren: THREE.WebGLRenderer): THREE.Texture {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(50, 32, 20), col: number[] = [], p = g.attributes.position, C = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 50; if (y > 0) C.set('#5b6aa8').lerp(new THREE.Color('#141c40'), Math.min(1, y * 1.5)); else C.set('#6a5560').lerp(new THREE.Color('#1c1c2c'), Math.min(1, -y * 2)); if (y > -0.02 && y < 0.16) C.lerp(new THREE.Color('#ffb070'), 0.4); col.push(C.r, C.g, C.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const lamp = (x: number, y: number, z: number, w: number, h: number, c: string, k: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  for (let i = -2; i <= 2; i++) { lamp(i * 12, 26, -8, 3.2, 12, '#ffe2b0', 9); lamp(i * 14, 20, 24, 2.4, 9, '#bcd2ff', 7); } lamp(-34, 10, 6, 5, 9, '#ff6fd0', 5); lamp(34, 10, -6, 5, 9, '#5fd8ff', 6); lamp(0, 8, 38, 20, 4, '#ffb060', 3.5); lamp(6, 38, 4, 9, 9, '#dfe8ff', 5);
  const pm = new THREE.PMREMGenerator(ren), t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t;
}
