import '@fontsource-variable/heebo';
import './style.css';
import './learn/learn.css';
import { wake } from './core/audio';
import { bindMouse, bindTouch, input } from './core/input';
import { lesson, save, store } from './core/save';
import { Game } from './game/game';
import { buildCity } from './world/city';
import { MISSIONS } from './game/story';
import { UI } from './ui/ui';

const ui = new UI();
async function boot(): Promise<void> {
  await new Promise((r) => setTimeout(r, 60));
  try { await document.fonts.load('900 60px "Heebo Variable"', 'אבג ABC'); } catch { /* the fallback font is fine */ }
  // Test hooks: ?m=<mission>&cheat&play starts anywhere. They write to the current save, so use an isolated profile.
  const q = new URLSearchParams(location.search);
  if (q.has('m')) { save.mission = Number(q.get('m')); save.started = true; save.name ||= 'בודק'; save.bosses = MISSIONS.slice(0, save.mission).filter((m) => m.at.startsWith('arena')).map((m) => String(m.d)); if (q.has('cheat')) for (const m of MISSIONS.slice(0, save.mission)) for (const s of m.steps) if (s.t === 'lesson') Object.assign(lesson(s.id), { quiz: true, medal: 1 }); if (q.has('calm')) save.opt.calm = true; if (q.has('q')) save.opt.quality = Number(q.get('q')) as 0; store(); }
  const t0 = performance.now(), bar = document.querySelector<HTMLElement>('#wait i')!, note = document.querySelector<HTMLElement>('#wait span')!;
  const show = (from: number, to: number) => (part: number) => { bar.style.width = Math.round((from + (to - from) * part) * 100) + '%'; return new Promise<void>((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => ok(); requestAnimationFrame(() => c.port2.postMessage(0)); setTimeout(ok, 120); }); };
  const city = await buildCity(show(0.04, 0.62)); note.textContent = 'מדליקים את האורות...'; const g = new Game(document.getElementById('view') as HTMLCanvasElement, ui, city); await g.warm(show(0.66, 1)); Object.assign(window, { __boot: performance.now() - t0 }); ui.g = g; bindTouch(); bindMouse(document.getElementById('view')!);
  document.getElementById('bMenu')!.onclick = () => ui.pause();
  document.getElementById('wait')!.remove();
  if (q.has('play')) ui.start(); else ui.title();
  let last = performance.now();
  const loop = (now: number) => {
    requestAnimationFrame(loop); const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
    if (g.running && !g.busy && document.body.classList.contains('playing')) { if (input.hit('menu')) ui.pause(); else if (input.hit('map')) ui.map(); }
    else if (g.running && g.busy && !document.getElementById('screen')!.classList.contains('hide') && (input.hit('menu') || (ui.mapOpen && input.hit('map'))) && !document.getElementById('screen')!.className.includes('ending')) ui.closeScreen();
    g.frame(dt); if (g.running) { ui.hud(g); ui.over(g, dt); } if (g.busy || !g.running) input.endFrame();
  };
  requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => { if (document.hidden && g.running && !g.busy) ui.pause(); });
  addEventListener('pointerdown', wake); addEventListener('keydown', wake); addEventListener('pagehide', store);
  Object.assign(window, { __nc: { g, ui, save, input } });
}
void boot();
