/** Keyboard (by key position, so a Hebrew layout works), touch stick and buttons. */
export type Act = 'up' | 'down' | 'left' | 'right' | 'fire' | 'pulse' | 'use' | 'turbo' | 'brake' | 'map' | 'menu' | 'next' | 'wall' | 'ping' | 'zin' | 'zout' | 'view' | 'w1' | 'w2' | 'w3' | 'w4' | 'w5' | 'w6' | 'w7' | 'slow' | 'exit' | 'jump';
const KEYS: Record<string, Act> = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  Space: 'jump', KeyJ: 'fire', KeyK: 'pulse', KeyQ: 'pulse', KeyE: 'use', Enter: 'use', KeyF: 'turbo', KeyL: 'turbo', KeyC: 'brake', KeyX: 'brake', KeyM: 'map', Escape: 'menu', KeyP: 'menu',
  Tab: 'next', KeyG: 'next', KeyR: 'wall', KeyT: 'ping', KeyV: 'view', Equal: 'zin', NumpadAdd: 'zin', Minus: 'zout', NumpadSubtract: 'zout',
  Digit1: 'w1', Digit2: 'w2', Digit3: 'w3', Digit4: 'w4', Digit5: 'w5', Digit6: 'w6', Digit7: 'w7', KeyZ: 'slow', KeyB: 'slow',
};
const held = new Set<Act>();
const hits = new Set<Act>();
export const input = {
  stick: { x: 0, z: 0, on: false },
  /** `on` = the mouse was used lately, so it does the aiming. */
  mouse: { x: 0, y: 0, down: false, on: false, tap: false },
  /** Wheel and pinch: how much the player asked to zoom since the last frame. */
  zoom: 0,
  touch: matchMedia('(pointer: coarse)').matches,
  held: (a: Act): boolean => held.has(a),
  /** True once per press. */
  hit: (a: Act): boolean => hits.delete(a),
  press(a: Act): void { if (!held.has(a)) hits.add(a); held.add(a); },
  release(a: Act): void { held.delete(a); },
  clear(): void { held.clear(); hits.clear(); input.stick.on = false; input.stick.x = input.stick.z = 0; input.mouse.down = input.mouse.tap = false; },
  endFrame(): void { hits.clear(); },
};
const typing = (e: Event): boolean => e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
addEventListener('keydown', (e) => {
  const a = KEYS[e.code];
  if (!a || typing(e) || e.ctrlKey || e.altKey || e.metaKey) return;
  if (document.body.classList.contains('playing')) e.preventDefault();
  if (!e.repeat) input.press(a);
});
addEventListener('keyup', (e) => { const a = KEYS[e.code]; if (a) input.release(a); });
addEventListener('blur', () => input.clear());
addEventListener('touchstart', () => { input.touch = true; document.body.classList.add('touch'); }, { once: true, passive: true });
if (input.touch) document.body.classList.add('touch');

export function bindMouse(view: HTMLElement): void {
  let still = 0; const live = () => { input.mouse.on = true; clearTimeout(still); still = window.setTimeout(() => { if (!input.mouse.down) input.mouse.on = false; }, 2600); };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; input.mouse.x = e.clientX; input.mouse.y = e.clientY; if (Math.abs(e.movementX) + Math.abs(e.movementY) > 1) live(); });
  view.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || !document.body.classList.contains('playing')) return; input.mouse.x = e.clientX; input.mouse.y = e.clientY; live(); if (e.button === 0) input.mouse.down = input.mouse.tap = true; else if (e.button === 2) input.press('pulse'); });
  addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') return; if (e.button === 0) input.mouse.down = false; else input.release('pulse'); live(); }); view.addEventListener('contextmenu', (e) => e.preventDefault());
  view.addEventListener('wheel', (e) => { e.preventDefault(); input.zoom += Math.sign(e.deltaY) * 0.07; }, { passive: false });
  const P = new Map<number, [number, number]>(); let gap = 0; const spread = () => { const [a, b] = [...P.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  view.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') return; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) gap = spread(); }); view.addEventListener('pointermove', (e) => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const d = spread(); input.zoom += (gap - d) * 0.0032; gap = d; } }); for (const n of ['pointerup', 'pointercancel', 'pointerleave'] as const) view.addEventListener(n, (e) => { P.delete((e as PointerEvent).pointerId); });
}
export function bindTouch(): void {
  const base = document.getElementById('stick')!, knob = base.firstElementChild as HTMLElement;
  let id = -1;
  const move = (e: PointerEvent) => {
    const r = base.getBoundingClientRect(), R = r.width / 2;
    let x = (e.clientX - r.left - R) / R, z = (e.clientY - r.top - R) / R;
    const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; }
    input.stick.x = x; input.stick.z = z; input.stick.on = m > 0.18;
    knob.style.transform = `translate(${x * R * 0.6}px, ${z * R * 0.6}px)`;
  };
  base.addEventListener('pointerdown', (e) => { id = e.pointerId; base.setPointerCapture(id); move(e); });
  base.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
  const end = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; input.stick.on = false; input.stick.x = input.stick.z = 0; knob.style.transform = ''; };
  base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end);
  // the hint looks like a button, so it is one
  document.getElementById('prompt')!.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); input.press('use'); input.release('use'); });
  document.querySelectorAll<HTMLElement>('#pads [data-k]').forEach((b) => {
    const a = b.dataset.k as Act;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); input.press(a === 'use' && b.dataset.out ? 'exit' : a); b.setPointerCapture(e.pointerId); });
    for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { input.release(a); if (a === 'use') input.release('exit'); });
  });
}
