/** The running city: player, traffic, wardens, pickups, navigation and the mission runner. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { engine, mood, sfx } from '../core/audio';
import { input } from '../core/input';
import { lessonDone, payOnce, save, store, up } from '../core/save';
import { clamp, dist, lerp, pick, turnTo, type V2 } from '../core/util';
import { bridgeOf, crystals, districtAt, DISTRICTS, doors, edges, fleet, isSolid, K, landOf, nearestNode, node, nodes, other, parks, place, racks, rampAt, route, secrets, solid, spots, T, tileAt, tunnel, W, type Edge } from '../world/layout';
import type { City } from '../world/city';
import { eye } from '../world/mesh';
import { clock, rainy } from '../world/mat';
import { nightEnv } from '../world/sky';
import { CARGEO, carModel, castOf, drone, PASSERS, prepareCar, riderOf, robot } from '../world/models';
import { CAST, dropLabel, label, PAINTS, ARM_COL, dizzyPose, person, plane, hold, repaint, walkPose, type DroneKind, type Person } from '../world/models';
import { bump, Car, openLand, wallHit, type Body } from './car';
import { beacon, Boss, dropBeacon, Foe, LETTERS, type Beacon } from './foes';
import { Hunt, LOSE, QUIET } from './hunt';
import { Arms, ARMS, type ArmId, type Power } from './arms';
import { Mates } from '../net/mates';
import { Inside } from '../indoor/inside';
import { dress } from '../indoor/outfits';
import type { Quest } from './quests';
import { ROOM_COL } from '../world/city';
import { dropModel, type DropKind } from './drops';
import { Folk, type Ped } from './folk';
import { Fx } from './fx';
import { floor, Loose } from './loose';
import { roadQ, type RoadQ, type Topic } from './roadq';
import { MISSIONS, missionOf, spot, type Line, type Step } from './story';

export interface GameUI {
  toast(t: string, cls?: string): void; panel(q: RoadQ | null, note?: string, arrows?: number[]): void; say(lines: Line[]): Promise<void>; task(t: string, sub?: string): void; prompt(t: string): void;
  card(title: string, sub: string, cls?: string): void; lesson(id: string): Promise<boolean>; shut(): void; nums0(): void; ending(): void; hud(g: Game): void; fade(f: () => void): Promise<void>; pop(x: number, y: number, z: number, n: number): void;
}
class Retry extends Error {}
class Quit extends Error {}
/** Last touch on the picture: more contrast and colour, a soft dark frame, and a violet tint while time is slow. */
const GRADE = { uniforms: { tDiffuse: { value: null }, slow: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform sampler2D tDiffuse; uniform float slow; varying vec2 u;
  void main(){ vec2 d=u-.5; float r=dot(d,d); vec3 c=slow>.01?vec3(texture2D(tDiffuse,u-d*r*.03*slow).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u+d*r*.03*slow).b):texture2D(tDiffuse,u).rgb;
  float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,1.16-.5*slow); c=mix(c,c*c*(3.-2.*c),.34); c*=mix(vec3(.93,.97,1.07),vec3(1.05,1.01,.95),smoothstep(.1,.75,l)); c=mix(c,c*vec3(.86,.8,1.25),slow*.7); c*=1.-r*(.62+.5*slow); gl_FragColor=vec4(c,1.); }` };
interface Drop { arm?: ArmId; rack?: number; kind: DropKind; x: number; z: number; t: number; m: THREE.Group; stay: boolean }
/** Eye height (on foot, in a car) and lean for the close, normal and far view. */
const VIEWS = [0, 0.42, 1], HIGH = [[11, 17], [23, 36], [58, 66]], LEAN = [0.95, 0.58, 0.03];
/** What drives where: harbour lorries, city buses, airport shuttles. */
const BASE = ['compact', 'compact', 'taxi', 'taxi', 'van', 'sport', 'scooter', 'pickup', 'bike', 'bus', 'cruiser', 'ambulance'], STREET: Record<number, string[]> = { 1: [...BASE, 'scooter', 'cruiser'], 2: [...BASE, 'truck', 'truck', 'truck', 'pickup', 'dirt', 'fire'], 3: [...BASE, 'bus', 'taxi', 'sport', 'bike'], 4: [...BASE, 'armored', 'jeep', 'unit', 'fire'], 5: [...BASE, 'bus', 'bus', 'taxi', 'van', 'jeep'], 6: [...BASE, 'dirt', 'dirt', 'pickup', 'jeep', 'scooter'], 7: [...BASE, 'sport', 'sport', 'taxi', 'bus'], 8: [...BASE, 'cruiser', 'cruiser', 'dirt', 'truck', 'bike'] };
/** Said once, on the first ride: keyboard, touch. */
const TIPS: Record<string, [string, string]> = { air: ['W ממריא. A ו-D מסובבים. E נוחת.', 'ג׳ויסטיק ממריא וטס. הכפתור הירוק: נחיתה.'], boat: ['סירה מחליקה: עזבו את W לפני הפנייה.', 'סירה מחליקה: האטו לפני פנייה.'], hover: ['הרחפת נוסעת על הכביש וגם על המים.', 'הרחפת נוסעת על הכביש וגם על המים.'], monster: ['המפלצת מעיפה כל רכב שבדרך.', 'המפלצת מעיפה כל רכב שבדרך.'], taxi: ['מונית: טלפון ירוק ייתן לכם נוסעים.', 'מונית: טלפון ירוק ייתן לכם נוסעים.'], bus: ['אוטובוס: טלפון ירוק ייתן לכם קו.', 'אוטובוס: טלפון ירוק ייתן לכם קו.'], ambulance: ['אמבולנס: טלפון ירוק ייתן לכם קריאה.', 'אמבולנס: טלפון ירוק ייתן לכם קריאה.'] };
/** FREE = seconds of roaming before the tow truck brings the player to the next task. */
const STEP = 1 / 60; export const FREE = 7 * 60;

export class Game {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(46, 1, 1, 260); ren: THREE.WebGLRenderer; comp: EffectComposer | null = null; city: City; fx: Fx;
  sun = new THREE.DirectionalLight('#b4c2ff', 1.9); hemi = new THREE.HemisphereLight('#8d97d2', '#4a3a48', 1.45);
  me: Body & { a: number } = { x: 0, z: 0, vx: 0, vz: 0, a: 0 }; body: Person; walk = 0; hp = 100; car: Car | null = null; cars: Car[] = []; foes: Foe[] = []; boss: Boss | null = null; folk = new Folk(this); hunt = new Hunt(this); inside = new Inside(this); mates = new Mates(this); loose: Loose; drops: Drop[] = [];
  wanted = 0; calmT = 0; caught = 0; natT = 0; natPort = 51000; pulseT = 0; turbo = 60; turboOn = false; hurtT = 0; safe = 0;
  closed = new Map<number, THREE.Object3D>(); path: number[] | null = null; navT = 0; target: V2 | null = null; marker: THREE.Mesh; arrow: THREE.Mesh; markTag: THREE.Sprite | null = null;
  arms = new Arms(this); cursor: V2 = { x: 0, z: 0 }; streetT = 0; private aimed = 0; private grade: ShaderPass | null = null; private trunks = new Map<number, { x: number; z: number; r: number }[]>(); private rampT = 0; private lens = save.opt.zoom; private ray = new THREE.Raycaster(); private late: { t: number; f: () => void }[] = []; nest: Foe | null = null; private calmNest = new Map<V2, number>();
  still: Person[] = []; running = false; busy = false; active = ''; job = false; title = ''; timer = -1; time = 0; wet = true; hold = -1; pack: THREE.Mesh | null = null; private waits: { f: () => boolean; ok: () => void; no: (e: Error) => void }[] = []; private kill: Error | null = null;
  private acc = 0; private h = 46; private look = { x: 0, z: 0 }; private gems = new Map<string, THREE.Mesh>(); private fps = 60; quality = 2; private dist = 0; private warned = false; private spawnT = 0; private parked = new Map<number, Car>(); private sirenT = 0;

  constructor(canvas: HTMLCanvasElement, public ui: GameUI, city: City) {
    this.ren = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.ren.shadowMap.type = THREE.PCFShadowMap; this.ren.toneMapping = THREE.ACESFilmicToneMapping; this.ren.toneMappingExposure = 1.25;
    this.scene.background = new THREE.Color('#0b1030'); this.scene.fog = new THREE.Fog('#0b1030', 95, 230); this.scene.environment = nightEnv(this.ren); this.scene.environmentIntensity = 0.5; this.city = city; this.scene.add(this.city.group, this.sun, this.sun.target, this.hemi); this.fx = new Fx(this.scene); this.loose = new Loose(this, this.city.loose); for (const t of this.city.trunks) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = (Math.floor(t.z / T) + a) * W + Math.floor(t.x / T) + b; let l = this.trunks.get(k); if (!l) this.trunks.set(k, l = []); l.push(t); }
    this.sun.shadow.mapSize.set(2048, 2048); const s = this.sun.shadow.camera; s.left = s.bottom = -62; s.right = s.top = 62; s.near = 10; s.far = 190; this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 0.25;
    this.body = dress(save.look, save.outfit); this.scene.add(this.body);
    this.marker = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 9, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd23d', transparent: true, opacity: 0.3, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); this.marker.visible = false; this.scene.add(this.marker);
    const sh = new THREE.Shape(); sh.moveTo(1.6, 0); sh.lineTo(-0.7, 1.1); sh.lineTo(-0.2, 0); sh.lineTo(-0.7, -1.1); this.arrow = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23d', depthTest: false, transparent: true })); this.arrow.renderOrder = 9; this.scene.add(this.arrow);
    const gem = new THREE.OctahedronGeometry(1), gm = new THREE.MeshBasicMaterial({ color: '#8dffea' }); for (const c of crystals) if (!save.found.includes(c.id)) { const m = new THREE.Mesh(gem, gm); m.position.set(c.x, 1.6, c.z); this.scene.add(m); this.gems.set(c.id, m); }
    for (const d of DISTRICTS) { const g = place['garage' + d.id], h = place['hub' + d.id]; for (const [x, z, n] of [[h.x + 6, h.z - 3, ['yona', 'shiraz', 'amit', 'levia', 'rami', 'levia', 'amit', 'shiraz'][d.id - 1]], [g.x - 13, g.z - 3, 'smith']] as const) { const m = person(CAST[n], 1.15, true); m.position.set(x, 0.12, z); m.rotation.y = -Math.PI / 2; this.scene.add(m); this.still.push(m); } const l = label('מוסך', '#b05a10', 0.8); l.position.set(g.x, 9, g.z - 10); this.scene.add(l); const t = label('מרכז הניתוב', '#123f8c', 1.05); t.position.set(h.x, 9.5, h.z - 10); this.scene.add(t); }
    for (const d of doors) if (d.kind !== 'garage') { const l = label(d.name, '#1c2448', 0.62, ROOM_COL[d.kind]); l.position.set(d.x, 6.3, d.z + 0.6); this.scene.add(l); }
    for (const k in place) if (k.startsWith('phone')) { const p = place[k], b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3, 1.5), new THREE.MeshStandardMaterial({ color: '#0f7a5a', emissive: '#0f7a5a', emissiveIntensity: 0.5 })); b.position.set(p.x, 1.5, p.z); b.castShadow = true; const t = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.3, 1.7), new THREE.MeshBasicMaterial({ color: '#a8ffd8' })); t.position.y = 1.6; b.add(t); this.scene.add(b); }
    for (let o = 2; o <= 6; o++) if (!this.bridgeOpen(o)) this.shut(bridgeOf(o));
    this.quality = save.opt.auto ?? (input.touch ? 1 : 2); this.setQuality(); canvas.addEventListener('webglcontextrestored', () => { store(); location.reload(); }); addEventListener('resize', () => this.resize()); this.resize(); this.home();
  }
  bridgeOpen(o: number): boolean { return o === 6 ? save.ended : save.bosses.includes(String(o - 1)); }
  setQuality(): void {
    const q = save.opt.quality === 3 ? this.quality : save.opt.quality; this.quality = q; this.ren.shadowMap.autoUpdate = true; this.ren.setPixelRatio(Math.min(devicePixelRatio, [0.75, 1, 1.5][q]) * this.res); this.ren.toneMapping = q > 1 ? THREE.ACESFilmicToneMapping : THREE.CustomToneMapping; this.loose.cone.visible = q > 0; this.ren.shadowMap.enabled = q > 0; this.sun.castShadow = q > 0; this.city.deco.forEach((m) => (m.visible = q > 0)); this.scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && 'needsUpdate' in m) m.needsUpdate = true; });
    this.comp?.dispose(); this.comp = null; if (q > 1) { this.comp = new EffectComposer(this.ren, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 })); this.comp.addPass(new RenderPass(this.scene, this.cam)); this.comp.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.55, 0.82)); this.comp.addPass(new OutputPass()); this.grade = new ShaderPass(GRADE); this.comp.addPass(this.grade); } this.fx.lamps.forEach((l) => (l.visible = q > 0)); this.resize();
  }
  /** How sharp the picture is right now, 0.6..1. Falls first when the device cannot keep up. */
  private res = 1; private pace: number[] = []; private late2 = 0; private pending: THREE.Mesh[] = []; private pendT = 0;
  private sharp(): void { this.ren.setPixelRatio(Math.min(devicePixelRatio, [0.75, 1, 1.5][this.quality]) * this.res); this.resize(); }
  /** Watches the real frame time. First a slightly softer picture, and only then fewer effects. Remembered for next time. */
  private keepPace(dt: number): void {
    if (save.opt.quality !== 3 || document.hidden || dt >= 0.1) return; this.pace.push(dt); if (this.pace.length < 45) return; const l = this.pace.sort((a, b) => a - b), t = l[22] * 0.5 + l[34] * 0.5; this.pace = [];
    if (t < 1 / 46) { this.late2 = 0; return; } if (++this.late2 < 2) return; this.late2 = 0;
    if (this.res > 0.66) { this.res *= 0.84; this.sharp(); } else if (t > 1 / 34 && this.quality > 0) { this.quality--; save.opt.auto = this.quality as 0; this.res = 0.84; this.ease(); store(); }
  }
  /** One level down in the middle of play. Only things that need no new shaders change here (building them freezes a weak device); the rest changes on the next loading. */
  private ease(): void { const q = this.quality; if (this.comp) this.comp.passes[1].enabled = false; if (!q) { this.loose.cone.visible = false; this.city.deco.forEach((m) => (m.visible = false)); this.ren.shadowMap.autoUpdate = false; } this.sharp(); }
  /** Before the first picture: every model, shader and nearby street is prepared, and the graphics level is measured. */
  async warm(rest: (part: number) => Promise<void>): Promise<void> {
    const kinds = [...CARGEO], n = kinds.length + PASSERS + 5; let k = 0; const step = async () => { k++; if (k % 3 === 0) await rest(k / n * 0.7); };
    for (const c of kinds) { prepareCar(c); await step(); } for (let i = 0; i < PASSERS; i++) { person(castOf(i)); await step(); } for (let i = 0; i < 5; i++) { person(riderOf(i), 1.05); await step(); }
    const stage = new THREE.Group(), put = (o: THREE.Object3D, i: number) => { o.position.set(this.look.x + (i % 6) * 5 - 12, 0.2, this.look.z - 6 + Math.floor(i / 6) * 6); stage.add(o); }, bot = robot('cop'), d = drone('noise'), cars = kinds.map((c, i) => carModel(c, PAINTS[i % PAINTS.length]));
    [...cars, ...Array.from({ length: PASSERS }, (_, i) => person(castOf(i))), ...[0, 1, 2, 3, 4].map((i) => person(riderOf(i), 1.05)), person({ ...castOf(0), umbrella: '#e8604c' }), bot, d, label('א'), dropModel('heart'), this.inside.warm()].forEach(put); this.scene.add(stage); this.fx.burst(this.look.x, this.look.z, '#fff', 3); this.fx.smoke(this.look.x, this.look.z); this.fx.flame(this.look.x, this.look.z); this.fx.ring(this.look.x, this.look.z, '#fff', 3, 9); this.fx.beam(this.look.x, this.look.z, 0, 3, '#fff', 0.1);
    const all: THREE.Object3D[] = []; this.pending = this.city.group.children.filter((o) => (o as THREE.Mesh).isMesh && !o.matrixAutoUpdate) as THREE.Mesh[]; const near = this.around(120); const far = new Set<THREE.Object3D>(this.pending.filter((o) => !near.includes(o))); this.scene.traverse((q) => { if (q.frustumCulled && !far.has(q)) { q.frustumCulled = false; all.push(q); } });
    const px = new Uint8Array(4), gl = this.ren.getContext(), draw = () => { const t = performance.now(); this.paint(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
    await rest(0.72); this.view(0); draw(); this.pending = this.pending.filter((o) => !near.includes(o)); await rest(0.88); all.forEach((q) => (q.frustumCulled = true));
    if (save.opt.quality === 3) for (;;) { draw(); const T = [0, 0, 0, 0, 0].map(draw).sort((a, b) => a - b)[2]; this.cost = T; if (T < 12 || !this.quality) break; this.quality--; save.opt.auto = this.quality as 0; this.setQuality(); await rest(0.92); /* a new level means new shaders, also for what is out of view now */ all.forEach((q) => (q.frustumCulled = false)); draw(); all.forEach((q) => (q.frustumCulled = true)); }
    stage.removeFromParent(); for (const c of cars) c.free(); await rest(1);
  }
  cost = 0;
  private around(r: number): THREE.Mesh[] { return this.pending.filter((o) => { const c = o.geometry.boundingSphere!.center; return Math.hypot(c.x - this.look.x, c.z - this.look.z) < r; }); }
  private airT = 0;
  /** Steam over the vents, and fireflies above dry grass. */
  private air(dt: number): void {
    if ((this.airT -= dt) > 0 || !this.running) return; this.airT = 0.13; for (const v of this.city.vents) if (Math.abs(v.x - this.look.x) < 42 && Math.abs(v.z - this.look.z) < 34 && Math.random() < 0.5) this.fx.steam(v.x, v.z);
    if (!this.wet) for (let i = 0; i < 3; i++) { const x = this.look.x + Math.random() * 60 - 30, z = this.look.z + Math.random() * 44 - 22; if (tileAt(x, z) === K.GRASS) this.fx.spark(x, z, Math.random() < 0.5 ? '#d8ff8a' : '#ffe27a'); }
  }
  /** One more street piece goes to the graphics card every frame, long before it comes into view. */
  private drip: THREE.Mesh[] = []; private last: THREE.Mesh | null = null;
  private stream(dt: number): void { if (this.last) { this.last.frustumCulled = true; this.last = null; } if (!this.pending.length) return; if ((this.pendT -= dt) < 0) { this.pendT = 1; this.drip = this.around(this.car ? 210 : 150).filter((o) => o.visible); } const o = this.drip.pop(); if (!o) return; o.frustumCulled = false; this.last = o; this.pending.splice(this.pending.indexOf(o), 1); }
  private odd = false;
  private paint(): void { const m = this.ren.shadowMap; if (!m.autoUpdate) m.needsUpdate = (this.odd = !this.odd); if (this.comp) this.comp.render(); else this.ren.render(this.scene, this.cam); }
  resize(): void { const w = innerWidth, h = innerHeight; this.ren.setSize(w, h, false); this.comp?.setPixelRatio(this.ren.getPixelRatio()); this.comp?.setSize(w, h); this.cam.aspect = w / h; this.cam.fov = w < h ? 62 : 46; this.cam.updateProjectionMatrix(); }

  // ---------- roads that open and close ----------
  private midTiles(e: Edge): [number, number][] { const a = nodes[e.a], b = nodes[e.b], x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, v = Math.abs(a.x - b.x) < 1, tx = Math.floor((v ? a.x : x) / T), tz = Math.floor((v ? z : a.z) / T); return v ? [[tx - 1, tz], [tx, tz]] : [[tx, tz - 1], [tx, tz]]; }
  shut(e: Edge): void {
    if (this.closed.has(e.id)) return; const g = new THREE.Group(), a = nodes[e.a], v = Math.abs(a.x - nodes[e.b].x) < 1; for (const [x, z] of this.midTiles(e)) { solid[z * W + x] = 1; const m = new THREE.Mesh(new THREE.BoxGeometry(v ? 5.8 : 1.2, 1.5, v ? 1.2 : 5.8), new THREE.MeshStandardMaterial({ color: '#e8493f', emissive: '#8a1a14' })), t = new THREE.Mesh(new THREE.BoxGeometry(v ? 5.8 : 1.4, 0.35, v ? 1.4 : 5.8), new THREE.MeshBasicMaterial({ color: '#ffe9c0' })); t.position.y = 0.3; m.position.set((x + 0.5) * T, 0.8, (z + 0.5) * T); m.add(t); g.add(m); }
    const [t0] = this.midTiles(e), l = label(e.bridge ? 'הגשר סגור' : 'חסום', '#a3231c', 0.9); l.position.set((t0[0] + (v ? 1 : 0.5)) * T, 5, (t0[1] + (v ? 0.5 : 1)) * T); g.add(l); this.scene.add(g); this.closed.set(e.id, g); this.navT = 0;
  }
  unshut(e: Edge): void { const g = this.closed.get(e.id); if (!g) return; g.removeFromParent(); this.closed.delete(e.id); for (const [x, z] of this.midTiles(e)) solid[z * W + x] = 0; this.navT = 0; }
  weight = (e: Edge): number => (this.closed.has(e.id) ? Infinity : e.cost + e.len / 600);

  // ---------- helpers ----------
  /** Puts the player at the start of the current mission. */
  home(): void { const m = MISSIONS[Math.min(save.mission, MISSIONS.length - 1)], n = save.mission === 0 ? node(1, 0, 0) : nearestNode(spot(m.at), m.d); this.put({ x: n.x + 3, z: n.z + 3 }); }
  put(p: V2, withCar = true): void { this.inside.close(true); if (this.car) this.leave(true); for (const f of this.foes) if (f.wild) f.die(true); Object.assign(this.me, { x: p.x, z: p.z, vx: 0, vz: 0 }); this.look = { x: p.x, z: p.z }; if (withCar) { const c = this.add(save.car, PAINTS[save.paint], p.x + 5, p.z, 0); this.enter(c); } this.navT = 0; this.safe = 2; this.jumped = this.time + 1.5; this.spawnT = 0; }
  private jumped = 0;
  get look2(): V2 { return this.look; }
  get peds(): Ped[] { return this.folk.list; }
  /** Does something a moment later, in game time. */
  after(t: number, f: () => void): void { this.late.push({ t, f }); }
  add(kind: string, color: string, x: number, z: number, a: number): Car { const c = new Car(kind, color, x, z, a); if (kind === save.car || c.role === 'player') c.hp *= 1 + up('armor') * 0.35; this.cars.push(c); this.scene.add(c.model); return c; }
  scrap(c: Car): void { c.model.removeFromParent(); c.model.free(); this.cars = this.cars.filter((q) => q !== c); for (const [k, v] of this.parked) if (v === c) this.parked.delete(k); }
  enter(c: Car): void { this.car = c; this.out = 0; c.role = 'player'; for (const [k, v] of this.parked) if (v === c) this.parked.delete(k); this.body.visible = false; sfx.door(); this.sync(); const tip = TIPS[c.kind] ?? TIPS[c.spec.mode ?? '']; if (tip && !this.told.has(tip) && this.running) { this.told.add(tip); this.ui.toast(input.touch ? tip[1] : tip[0], 'good'); } }
  private told = new Set<[string, string]>();
  /** Trees do not move. */
  private trunk(c: Car): void { const l = this.trunks.get(Math.floor(c.z / T) * W + Math.floor(c.x / T)); if (!l || c.y > 1.5) return; for (const t of l) for (const e of [-1, 1]) { const r = c.spec.w * 0.5, k = (c.spec.l * 0.5 - r) * e, dx = c.x + Math.cos(c.a) * k - t.x, dz = c.z + Math.sin(c.a) * k - t.z, d = Math.hypot(dx, dz), over = r + t.r - d; if (over <= 0 || d < 0.01) continue; const nx = dx / d, nz = dz / d, v = -(c.vx * nx + c.vz * nz); c.x += nx * over; c.z += nz * over; if (v <= 0) continue; c.vx += nx * v * 1.35; c.vz += nz * v * 1.35; c.spin += (Math.cos(c.a) * nz - Math.sin(c.a) * nx) * k * v * 0.05; if (v > 5) { this.fx.burst(t.x, t.z, '#5aa866', 14, 7, 3); sfx.crash(clamp(v / 30, 0, 1)); if (c === this.car) { this.fx.shake += v / 60; c.hp -= v * 0.25 * (save.opt.calm ? 0.5 : 1); if (c.hp <= 0) this.wreck(c); } } } }
  /** Seconds left of braking before the player steps out. */
  private out = 0;
  /** Asked to get out, at any speed: land, brake, or say why not. */
  private getOut(): void {
    const c = this.car; if (!c) return; if (c.spec.mode === 'air' && (c.lift || c.y > 0.5)) { this.land(c); return; }
    if (c.spec.mode && c.spec.mode !== 'air' && (c.spec.mode === 'boat' || tileAt(c.x, c.z) === K.WATER) && !this.shore(c, 7.5)) { this.ui.toast('התקרבו לרציף כדי לרדת', 'bad'); sfx.nope(); return; }
    if (c.speed < 1.5) this.leave(); else this.out = 4;
  }
  leave(quiet = false): void { const c = this.car; if (!c) return; this.out = 0; const wet = c.spec.mode && c.spec.mode !== 'air' ? this.shore(c, 7.5) : null; if (c.spec.mode === 'boat' && !wet && !quiet) return; this.car = null; c.role = 'parked'; if (c.spec.mode && (quiet || wet || tileAt(c.x, c.z) === K.WATER)) { const p = wet ?? this.shore(c, 900) ?? place['garage' + this.homeland()]; Object.assign(this.me, { x: p.x, z: p.z, vx: 0, vz: 0 }); this.body.visible = true; if (!quiet) sfx.door(); return; } const s = c.a - Math.PI / 2; let ok = false; for (const k of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) { const x = c.x + Math.cos(s + k) * 2.4, z = c.z + Math.sin(s + k) * 2.4; if (!isSolid(Math.floor(x / T), Math.floor(z / T))) { this.me.x = x; this.me.z = z; ok = true; break; } } if (!ok) { this.me.x = c.x; this.me.z = c.z; } this.me.vx = this.me.vz = 0; this.body.visible = true; if (!quiet) sfx.door(); }
  spawnFoe(k: DroneKind, x: number, z: number, wild = false): Foe { const f = new Foe(this, k, x, z, wild); this.foes.push(f); return f; }
  drop(kind: DropKind, x: number, z: number, stay = false, arm?: ArmId, rack?: number): void { if (this.drops.length > 60) return; const m = dropModel(kind, arm); m.position.set(x, 1.1, z); this.scene.add(m); this.drops.push({ kind, x, z, t: 0, m, stay, arm, rack }); }
  hurt(n: number, _x: number, _z: number): void {
    if (this.safe > 0 || this.busy || this.arms.immune) return; if (save.opt.calm) n *= 0.55; if (n > 4) { if (this.hurtT > 0) return; this.hurtT = 0.45; sfx.hurt(); this.fx.shake += 0.35; this.fx.burst(this.me.x, this.me.z, '#ff8a9a', 6, 8); } 
    if (this.car) { this.car.hp -= n * (1 - up('armor') * 0.14); if (this.car.hp <= 0) this.wreck(this.car); } else { const v = Math.min(save.vest, n * 0.65); save.vest -= v; this.hp -= n - v; if (this.hp <= 0) this.faint('נגמר הכוח. חוזרים לנסות.'); }
  }
  wreck(c: Car): void { if (c.dead) return; c.dead = 6; const was = c.role; repaint(c.model, '#1c1e26'); this.fx.boom(c.x, c.z, 6.5); this.fx.shake += 0.7 * Math.max(0.2, 1 - dist(c, this.me) / 70); sfx.boom();
    // the driver always gets out in time, and whatever stands close is hit a moment later
    if (was === 'traffic') this.folk.leaves(c.x, c.z, c.a, 5); c.fling((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, 8.5 * Math.max(0.6, c.spec.mass)); if (!c.spec.two) for (let i = 0; i < 2; i++) { const a = Math.random() * 7; this.loose.toss('tyre', c.x, c.z, Math.cos(a) * 9, 7 + Math.random() * 4, Math.sin(a) * 9); }
    this.late.push({ t: 0.16, f: () => { for (const q of [...this.cars]) if (q !== c && !q.dead && dist(q, c) < 7) { q.hp -= q === this.car ? 12 : 55; if (q.hp <= 0) this.wreck(q); } for (const f of [...this.foes]) if (dist(f, c) < 7) f.hurt(45, true); if (!this.car && dist(this.me, c) < 5.5) this.hurt(16, c.x, c.z); this.loose.blast(c.x, c.z, 6.5); this.folk.wave(c.x, c.z, 5.5, 14, false); } });
    if (c === this.car) { this.mates.down(); this.leave(true); this.safe = 1.6; this.ui.toast('הרכב כבה. קחו רכב אחר!', 'bad'); } }
  faint(msg: string): void { this.hp = 100; const duel = this.mates.down(), lost = duel ? 0 : Math.min(40, Math.floor(save.coins * 0.08)); save.coins -= lost; store(); this.safe = 3; this.wanted = 0; this.arms.heat = 0; this.ui.toast(msg + (lost ? ` (-${lost} מטבעות)` : ''), 'bad'); if (this.active) this.fail(); else { const g = place['garage' + this.homeland()]; void this.ui.fade(() => this.put(g)); } }
  /** The nearest district the story has already opened. */
  homeland(): number { const d = districtAt(this.me.x, this.me.z).id; return openLand(d) ? d : DISTRICTS.filter((q) => openLand(q.id)).sort((a, b) => dist(place['hub' + a.id], this.me) - dist(place['hub' + b.id], this.me))[0].id; }
  /** High in the air: out of reach of everything on the ground. */
  get high(): boolean { return this.car?.spec.mode === 'air' && this.car.y > 5; }
  /** The closest dry, open, unlocked ground, or null. */
  private shore(p: V2, reach: number): V2 | null { let best: V2 | null = null, bd = reach; const X = Math.floor(p.x / T), Z = Math.floor(p.z / T), n = Math.ceil(reach / T); for (let z = Z - n; z <= Z + n; z++) for (let x = X - n; x <= X + n; x++) { if (isSolid(x, z) || tileAt((x + 0.5) * T, (z + 0.5) * T) === K.BRIDGE || !openLand(landOf(x, z))) continue; const q = { x: clamp(p.x, x * T + 1, x * T + T - 1), z: clamp(p.z, z * T + 1, z * T + T - 1) }, d = dist(p, q); if (d < bd) { bd = d; best = q; } } return best; }
  goal(p: V2 | null, tag = '', color = '#ffd23d', r = 5): void { this.target = p; this.marker.visible = !!p; if (this.markTag) { dropLabel(this.markTag); this.markTag = null; } if (p) { this.marker.position.set(p.x, 4.4, p.z); this.marker.scale.set(r / 5, 1, r / 5); (this.marker.material as THREE.MeshBasicMaterial).color.set(color); if (tag) { this.markTag = label(tag, '#7a5a00', 0.95); this.markTag.position.set(p.x, 11, p.z); this.scene.add(this.markTag); } } this.navT = 0; }
  near = (p: V2, r = 6): boolean => dist(this.me, p) < r && !this.high;

  // ---------- mission runner: steps wait for things to become true ----------
  until(f: () => boolean): Promise<void> { return new Promise((ok, no) => this.waits.push({ f, ok, no })); }
  fail(): void { this.kill = new Retry(); }
  quit(): void { if (this.active) this.kill = new Quit(); }
  private checkWaits(): void { const k = this.kill; this.kill = null; const w = this.waits; this.waits = []; for (const q of w) { if (k) q.no(k); else if (q.f()) q.ok(); else this.waits.push(q); } }
  private clean(): void { this.goal(null); this.ui.panel(null); this.timer = -1; this.hold = -1; this.foes.forEach((f) => { if (!f.wild) f.die(true); }); this.boss?.end(true); this.boss = null; mood.danger = 0; this.wanted = 0; for (const e of edges) if (!e.bridge) this.unshut(e); this.beacons.forEach(dropBeacon); this.beacons = []; }
  private beacons: Beacon[] = [];
  async run(title: string, steps: Step[], isJob: boolean): Promise<boolean> {
    this.wanted = 0; this.arms.heat = 0; for (const f of this.foes) if (f.wild || f.law) f.die(true); this.nest = null; this.active = title; this.job = isJob; this.title = title; this.ui.card(title, isJob ? 'עבודת צד' : 'משימה', 'start');
    for (let i = 0; i < steps.length; i++) {
      const start = { x: this.me.x, z: this.me.z }; this.tries = 0;
      for (;;) {
        try { await this.step(steps[i]); break; }
        catch (e) { this.clean(); if (e instanceof Quit) { this.active = ''; this.ui.task(''); this.refresh(); return false; } if (!(e instanceof Retry)) throw e; this.hp = 100; this.tries++; await this.ui.fade(() => this.put(start)); this.ui.card('עוד ניסיון', title, 'bad'); }
      }
      this.clean(); this.pack?.removeFromParent(); this.pack = null;
    }
    this.active = ''; this.ui.task(''); return true;
  }
  private async step(s: Step): Promise<void> {
    const easy = (save.opt.calm ? 1.35 : 1) * (1 + Math.min(4, this.tries) * 0.12);
    if (s.t === 'say') { this.busy = true; await this.ui.say(s.lines); this.busy = false; return; }
    if (s.t === 'wait') { let n = 99; const at = { x: this.me.x, z: this.me.z }; await this.until(() => { const l = s.until(), k = Math.ceil(l), o = this.car ?? this.me; if (dist(o, at) > 3) { o.vx *= 0.8; o.vz *= 0.8; o.x += (at.x - o.x) * 0.1; o.z += (at.z - o.z) * 0.1; } if (k !== n) { n = k; this.ui.task(s.text, Math.max(0, k) + ' שניות'); if (k > 0 && k < 4) { this.ui.card(String(k), 'מוכנים?', 'start'); sfx.bit(); } } return l <= 0; }); this.ui.card('צאו!', '', 'win'); sfx.turbo(); return; }
    if (s.t === 'go') { const p = spot(s.at); this.goal(p, '', '#ffd23d', 7.5); this.ui.task(s.text); if (s.time) this.timer = s.time * easy; await this.until(() => this.near(p, 8)); sfx.card(); if (s.pack) this.ui.toast('החבילה אצלכם', 'good'); return; }
    if (s.t === 'race') { this.timer = s.time * easy; mood.danger = 1; for (let i = 0; i < s.pts.length; i++) { const p = spot(s.pts[i]); this.goal(p, `${i + 1}/${s.pts.length}`, '#5fe0ff', 8); this.ui.task(s.text); await this.until(() => this.near(p, 9)); sfx.bit(); this.turbo = Math.min(100, this.turbo + 20); this.fx.ring(p.x, p.z, '#5fe0ff', 12); } return; }
    if (s.t === 'drones') { const p = spot(s.at); this.ui.task(s.text); if (!this.near(p, 45)) { this.goal(p, 'רחפנים', '#ff5a6e', 7); await this.until(() => this.near(p, 40)); } this.goal(null); mood.danger = 1; const F = s.kinds.map((k, i) => this.spawnFoe(k, p.x + Math.cos(i * 2.1) * 9, p.z + Math.sin(i * 2.1) * 9)); await this.until(() => { const n = F.filter((f) => !f.gone).length; this.ui.task(s.text, 'נשארו ' + n); return n === 0; }); return; }
    if (s.t === 'chase') { const p = spot(s.from), f = this.spawnFoe('thief', p.x, p.z); f.hp = f.max = s.hp; mood.danger = 1; this.ui.task(s.text); this.goal(f, '', '#7dff9a', 3); await this.until(() => { this.marker.position.set(f.x, 4.4, f.z); return f.gone; }); return; }
    if (s.t === 'hold') { const p = spot(s.at); this.goal(p, 'ממסר', '#5fe0ff', 11); this.ui.task(s.text); await this.until(() => this.near(p, 11)); mood.danger = 1; let t = 0, k = 0, n = 0; const secs = s.secs * (save.opt.calm ? 0.8 : 1); await this.until(() => { if (this.near(p, 12)) t += STEP; k -= STEP; if (k <= 0 && this.foes.length < 5) { k = 6; const a = Math.random() * 7; this.spawnFoe(s.kinds[n++ % s.kinds.length], p.x + Math.cos(a) * 26, p.z + Math.sin(a) * 26); } this.hold = clamp(t / secs, 0, 1); return t >= secs; }); return; }
    if (s.t === 'evade') { this.wanted = s.stars; this.calmT = 0; this.lasted = 0; if (this.car) this.car.hp = Math.max(this.car.hp, this.car.spec.hp * (1 + up('armor') * 0.35)); mood.danger = 1; this.ui.task(s.text, s.swap ? 'המוסך מסומן במפה' : 'התרחקו עד שיאבדו אתכם'); if (s.swap) { const g = place['garage' + districtAt(this.me.x, this.me.z).id]; this.goal(g, 'NAT', '#ffb040', 7); this.swapOnly = true; } try { await this.until(() => this.wanted <= 0); } finally { this.swapOnly = false; } return; }
    if (s.t === 'signs') { await this.signs(s.n, s.topic, s.text, s.hard); return; }
    if (s.t === 'gates') {
      for (let ok = 0; ok < s.n;) {
        const q = roadQ(s.topics[ok % s.topics.length], s.hard ?? 1, 3), d = districtAt(this.me.x, this.me.z).id, near = nodes.filter((n) => n.d === d && dist(n, this.me) > 45 && dist(n, this.me) < 170).sort(() => Math.random() - 0.5), use: typeof near = []; for (const n of near) if (use.length < 3 && use.every((u) => dist(u, n) > 70)) use.push(n); for (const n of near) if (use.length < 3 && !use.includes(n)) use.push(n);
        this.beacons = q.rows.map((_, i) => beacon(this, use[i].x, use[i].z, i, LETTERS[i])); this.ui.panel(q, `${ok}/${s.n}`); this.ui.task(s.text, `${ok}/${s.n}`);
        let got = -1; await this.until(() => { const b = this.beacons.find((v) => this.near(v, 5.5)); if (b) got = b.i; return got >= 0; }); this.beacons.forEach(dropBeacon); this.beacons = []; const good = got === q.correct; this.verdict(q, good); if (good) ok++; else { const a = Math.random() * 7; for (const k of [0, 2]) this.spawnFoe(k ? 'spit' : 'noise', this.me.x + Math.cos(a + k) * 18, this.me.z + Math.sin(a + k) * 18); }
      } return;
    }
    if (s.t === 'cut') {
      this.ui.task(s.text); let cuts = 0;
      for (let i = 0; i < s.pts.length; i++) { const p = spot(s.pts[i]); this.goal(p, `${i + 1}/${s.pts.length}`); let last = nearestNode(this.me).id, moves = 0; await this.until(() => {
        const n = nearestNode(this.me).id; if (n !== last) { last = n; moves++; }
        if (moves >= 1 && cuts < (i + 1) * 2 && this.path && this.path.length > 3) { const a = this.path[1], b = this.path[2], e = edges.find((q) => !q.bridge && ((q.a === a && q.b === b) || (q.a === b && q.b === a))); if (e && !this.closed.has(e.id) && dist(this.me, { x: (nodes[a].x + nodes[b].x) / 2, z: (nodes[a].z + nodes[b].z) / 2 }) > 26) { this.shut(e); if (!route(n, nearestNode(p).id, this.weight) || this.weightSum(route(n, nearestNode(p).id, this.weight)!) === Infinity) this.unshut(e); else { cuts++; moves = 0; this.ui.toast('הקו נפל. OSPF מחשב מחדש.', 'bad'); sfx.radio(); } } }
        return this.near(p, 8); }); sfx.bit(); }
      return;
    }
    if (s.t === 'lesson') { if (lessonDone(s.id)) return; this.goal(place['hub' + DISTRICTS.find((d) => d.lesson === s.id)!.id], ''); this.busy = true; engine(false, 0, 0); const ok = await this.ui.lesson(s.id); this.busy = false; input.clear(); if (!ok) throw new Quit(); save.freeTime = 0; this.warned = false; store(); this.gifts(); return; }
    if (s.t === 'boss') { const p = place['arena' + s.n]; this.hp = 100; if (this.car) this.car.hp = this.car.spec.hp * (1 + up('armor') * 0.35); this.wanted = 0; mood.danger = 2; const b = (this.boss = new Boss(this, s.n, p.x, p.z)); this.ui.card(b.name, 'שומר האי', 'boss'); this.ui.task('הפילו את ' + b.name); await this.until(() => b.done); if (!save.bosses.includes(String(s.n))) save.bosses.push(String(s.n)); store(); if (s.n < 5) this.unshut(bridgeOf(s.n + 1)); return; }
    if (s.t === 'end') { save.ended = true; store(); this.unshut(bridgeOf(6)); this.busy = true; this.ui.ending(); }
  }
  /** Finished lessons hand over tools. */
  gifts(): void { for (const k of this.arms.gifts()) { this.arms.select(k); this.ui.card('כלי חדש: ' + ARMS[k].n, ARMS[k].d, 'win'); sfx.power(); } }
  private swapOnly = false; private lasted = 0;
  private weightSum(p: number[]): number { let s = 0; for (let i = 1; i < p.length; i++) { const e = edges.find((q) => (q.a === p[i] && q.b === p[i - 1]) || (q.b === p[i] && q.a === p[i - 1]))!; s += this.weight(e); } return s; }
  private verdict(q: RoadQ, good: boolean): void { this.ui.panel(null); this.ui.toast((good ? 'נכון! ' : 'לא. ') + q.why, good ? 'good' : 'bad'); if (good) { sfx.card(); save.coins += 6; this.fx.ring(this.me.x, this.me.z, '#7dffc0', 12); this.turbo = Math.min(100, this.turbo + 25); } else { sfx.nope(); this.fx.shake += 0.4; } }
  private async signs(n: number, topic: Topic, text: string, hard = 1): Promise<void> {
    const d = districtAt(this.me.x, this.me.z).id; let at = nearestNode(this.me, d), from = -1, ok = 0; const inner = nodes.filter((q) => q.d === d && q.i > 0 && q.i < 4 && q.j > 0 && q.j < 4); if (at.i === 0 || at.i === 4 || at.j === 0 || at.j === 4) at = inner.sort((a, b) => dist(a, this.me) - dist(b, this.me))[0];
    while (ok < n) {
      let ex = at.out.map((e) => edges[e]).filter((e) => !e.bridge).map((e) => nodes[other(e, at.id)]); const fwd = ex.filter((e) => e.id !== from); if (fwd.length > 1) ex = fwd;
      const q = roadQ(topic, hard, ex.length), dirs = ex.map((e) => Math.atan2(e.z - at.z, e.x - at.x)), here = at; this.goal(at, `${ok}/${n}`, '#5fe0ff', 7); this.ui.panel(q, 'הגיעו לצומת ובחרו יציאה', dirs); this.ui.task(text, `${ok}/${n}`);
      const tags = ex.map((_, i) => { const l = label(q.short[i], '#0a5c3c', 0.9); l.position.set(here.x + Math.cos(dirs[i]) * 15, 4, here.z + Math.sin(dirs[i]) * 13); this.scene.add(l); return l; });
      let inside = false, choice = -1; try { await this.until(() => { const r = dist(this.me, here); if (r < 9) inside = true; if (inside && r > 15) { const a = Math.atan2(this.me.z - here.z, this.me.x - here.x); choice = dirs.reduce((b, v, i) => (Math.abs(turnTo(v, a)) < Math.abs(turnTo(dirs[b], a)) ? i : b), 0); if (Math.abs(turnTo(dirs[choice], a)) > 0.75) { choice = -1; inside = false; } } return choice >= 0; }); } finally { tags.forEach(dropLabel); }
      const good = choice === q.correct; this.verdict(q, good); if (good) ok++; from = at.id; at = ex[choice];
    }
  }
  /** Shows the next story marker, or the phones once the story is over. */
  refresh(): void { if (this.active) return; const m = MISSIONS[save.mission]; if (!m) { this.goal(null); this.ui.task('הלילה שלכם', 'טלפונים, גבישים ושיאים מחכים'); return; } this.goal(spot(m.at), 'משימה'); this.ui.task(m.title, 'סעו אל הסימון'); }
  private async story(): Promise<void> {
    const i = save.mission, m = MISSIONS[i]; if (!(await this.run(m.title, m.steps, false))) { this.cool = 1.5; this.armed = false; return; } save.mission = i + 1; const paid = payOnce('m' + i, m.pay); save.freeTime = 0; this.warned = false; store(); this.ui.card('הושלם', m.title + (paid ? ` · +${paid} מטבעות` : ''), 'win'); sfx.win(); this.cool = 2.5; if (m.steps[m.steps.length - 1].t === 'end') return; this.refresh();
  }
  /** Height above the ground on foot, and the speed upwards. */
  hop = 0; private hopV = 0; private hopCool = 0; private hopT = -9;
  /** Space: the courier jumps; a car hops on its springs and pays with turbo. */
  private jump(dt: number): void {
    this.hopCool -= dt; const ask = input.hit('jump'), c = this.car;
    if (c) { this.hop = this.hopV = 0; if (!ask) return; if (c.spec.mode || c.up || c.y > 0.6 || this.hopCool > 0 || this.turbo < 12) { sfx.nope(); return; } this.hopCool = 1; this.hopT = this.time; this.turbo -= 12; c.vy = 9.4 / Math.sqrt(Math.max(0.7, c.spec.mass)); c.up = true; c.y += 0.05; c.from0 = { x: c.x, z: c.z }; c.vp += 0.7; sfx.boing(); this.fx.burst(c.x, c.z, '#cfd8f5', 8, 7, 0.3); return; }
    if (ask && this.hop <= 0 && this.hopCool <= 0) { this.hopV = 9.2; this.hop = 0.01; sfx.boing(); this.fx.burst(this.me.x, this.me.z, '#cfd8f5', 4, 4, 0.2); }
    if (this.hop <= 0) return; this.hopV -= 23 * dt; this.hop += this.hopV * dt;
    // coming down on a machine: it takes the hit, the courier bounces on
    if (this.hopV < 0 && this.hop < 2.3) for (const f of this.foes) if (f.on && f.kind !== 'heli' && dist(f, this.me) < f.r + 0.7) { f.hurt(32, true); this.hopV = 8.4; this.safe = Math.max(this.safe, 0.35); this.fx.ring(f.x, f.z, '#ffffff', 5, 0.3); sfx.boing(); break; }
    if (this.hop <= 0) { this.hop = this.hopV = 0; this.hopCool = 0.06; sfx.thud(); this.fx.burst(this.me.x, this.me.z, '#cfd8f5', 4, 4, 0.2); }
  }
  private cool = 0; private armed = true; private tries = 0;
  /** Taxi, bus, ambulance, army and rescue: the phone knows what you drive. */
  private shift(any: () => string, d: number): [string, Step[]] | null {
    const k = this.car?.kind, far = (a: string, b: V2) => dist(spot(a), b); if (k === 'taxi') { const a = any(), b = any(); return ['נוסע למונית', [{ t: 'go', at: a, text: 'אספו את הנוסע', time: 16 + far(a, this.me) / 8 }, { t: 'go', at: b, text: 'קחו אותו ליעד', time: 16 + far(b, spot(a)) / 8 }]]; }
    if (k === 'ambulance') { const a = any(); return ['קריאת חירום', [{ t: 'go', at: a, text: 'הגיעו אל המסוחרר', time: 14 + far(a, this.me) / 9 }, { t: 'go', at: 'hub' + d, text: 'למרכז, מהר ובעדינות', time: 14 + far('hub' + d, spot(a)) / 9 }]]; }
    if (k === 'bus' || k === 'ghost') { const pts = Array.from({ length: 4 }, any); let L = 0, p: V2 = this.me; for (const q of pts) { const s = spot(q); L += Math.abs(s.x - p.x) + Math.abs(s.z - p.z); p = s; } return [k === 'bus' ? 'קו עירוני' : 'קו 404', [{ t: 'race', pts, time: 22 + L / 10, text: 'עצרו בכל התחנות' }]]; }
    if (k === 'unit' || k === 'apc' || k === 'jeep' || k === 'armored') return ['מבצע לילה', [{ t: 'drones', at: any(), kinds: ['bot', 'bot', 'bot', 'spit', ...(d > 2 ? ['tank'] as const : [])], text: 'פזרו את הרובוטים הסוררים' }]];
    return null;
  }
  async phone(): Promise<void> {
    const d = districtAt(this.me.x, this.me.z).id, R = Math.random(), any = () => { const n = pick(nodes.filter((q) => q.d === d && dist(q, this.me) > 90)); return `${n.d}.${n.i}.${n.j}`; }, topics = (['lpm', 'ad', 'cost', 'acl', 'nat'] as const).filter((_, i) => lessonDone('l' + (36 + i))), hard = save.jobs > 8 ? 2 : 1; let title: string, steps: Step[];
    if (R < 0.28) { const a = any(); title = 'משלוח דחוף'; steps = [{ t: 'go', at: a, text: 'הגיעו לפני שהזמן נגמר', time: 12 + dist(spot(a), this.me) / 9 }]; } else if (R < 0.48) { title = 'מרוץ רחוב'; const pts = Array.from({ length: 5 }, any); let L = 0, p: V2 = this.me; for (const q of pts) { const s = spot(q); L += Math.abs(s.x - p.x) + Math.abs(s.z - p.z); p = s; } steps = [{ t: 'race', pts, time: 10 + L / 13.5, text: 'עברו בכל השערים' }]; } else if (R < 0.68 || !topics.length) { title = R < 0.58 ? 'ניקוי קן' : 'ניקוי צומת'; steps = R < 0.58 ? [{ t: 'drones', at: any(), kinds: ['bot', 'bot', 'bot', ...(d > 1 ? ['spit', 'bot'] as const : []), ...(d > 3 ? ['tank'] as const : [])], text: 'נטרלו את הרובוטים הסוררים' }] : [{ t: 'drones', at: any(), kinds: Array.from({ length: 3 + Math.min(4, d) }, () => pick(['noise', 'spit', 'loop', 'flap', 'tank'].slice(0, d + 1) as DroneKind[])), text: 'נטרלו את הרחפנים' }]; } else if (R < 0.86) { title = 'בדיקת עמודים'; steps = [{ t: 'gates', n: 3, topics: [pick(topics), pick(topics)], text: 'סעו אל העמוד הנכון', hard }]; } else { title = 'משלוח לפי לוחות'; steps = [{ t: 'signs', n: 4, topic: pick(topics.filter((t) => t !== 'acl')) ?? 'lpm', text: 'בחרו יציאה לפי הלוח', hard }]; }
    const job = this.shift(any, d); if (job) [title, steps] = job;
    sfx.phone(); if (await this.run(title, steps, true)) { save.jobs++; const pay = 35 + d * 12; save.coins += pay; store(); this.ui.card('שולם', `+${pay} מטבעות`, 'win'); sfx.win(); } this.cool = 2; this.refresh();
  }

  // ---------- frame ----------
  frame(dt: number): void {
    if (this.inside.on && this.running) { this.inside.time(Math.min(dt, 0.07)); if (!this.busy) this.inside.tick(Math.min(dt, 0.05)); else this.checkWaits(); }
    else if (this.running && !this.busy) { this.acc += Math.min(dt, 0.07); if (this.acc > 0.003) { /* the steps always end exactly at this picture, so nothing jitters on fast screens */ const n = Math.max(1, Math.ceil(this.acc / STEP - 0.15)), d = this.acc / n; this.acc = 0; for (let i = 0; i < n && !this.busy; i++) this.tick(d); } this.sync(); } else { engine(false, 0, 0); this.checkWaits(); }
    this.time += dt; this.view(dt); this.fps = lerp(this.fps, 1 / Math.max(dt, 0.001), 0.03); this.keepPace(dt);
  }
  private control(): { gas: number; steer: number; hand: boolean } {
    const s = input.stick, c = this.car!; if (s.on || save.opt.point) {
      let x = s.x, z = s.z; if (!s.on) { x = Number(input.held('right')) - Number(input.held('left')); z = Number(input.held('down')) - Number(input.held('up')); } const m = Math.min(1, Math.hypot(x, z)); if (m < 0.15) return { gas: 0, steer: 0, hand: input.held('brake') };
      const t = turnTo(c.a, Math.atan2(z, x)); if (Math.abs(t) > 2.5 && c.fwd < 5) return { gas: -m, steer: clamp(-turnTo(c.a + Math.PI, Math.atan2(z, x)) * -2, -1, 1), hand: false }; return { gas: Math.abs(t) > 1.7 ? (c.fwd > 9 ? -0.6 : 0.6) : m, steer: clamp(t * 2.3, -1, 1), hand: input.held('brake') };
    }
    return { gas: Number(input.held('up')) - Number(input.held('down')), steer: Number(input.held('right')) - Number(input.held('left')), hand: input.held('brake') };
  }
  private tick(dt: number): void {
    const me = this.me, D = districtAt(me.x, me.z); mood.district = D.id; mood.menu = false; this.hurtT -= dt; this.safe -= dt; this.pulseT -= dt; this.cool -= dt; this.natT -= dt; this.calmT += dt; if (this.wanted <= 0) this.arms.heat = Math.max(0, this.arms.heat - dt * 0.8); if (this.haven) this.safe = Math.max(this.safe, 0.1); this.late = this.late.filter((l) => { l.t -= dt; if (l.t > 0) return true; l.f(); return false; });
    if (this.timer >= 0) { this.timer -= dt; if (this.timer < 0) { this.ui.toast('נגמר הזמן', 'bad'); this.timer = -1; this.fail(); } }
    this.jump(dt); this.mates.tick();
    // player
    if (this.car) {
      const c = this.car, d = this.out > 0 ? { gas: 0, steer: 0, hand: false } : this.control(); if (this.out > 0) { this.out -= dt; const k = Math.exp(-3.4 * dt); c.vx *= k; c.vz *= k; } this.turboOn = input.held('turbo') && this.turbo > 0 && d.gas > 0; if (this.turboOn) { this.turbo -= dt * (34 - up('turbo') * 7); if (Math.random() < 0.5) this.fx.burst(c.x - Math.cos(c.a) * c.spec.l * 0.55, c.z - Math.sin(c.a) * c.spec.l * 0.55, '#5fe0ff', 1, 5, 0.6); } else this.turbo = Math.min(100, this.turbo + dt * (3 + c.slip * 16)); if (input.hit('turbo') && this.turboOn) sfx.turbo();
      const hit = c.step(dt, { ...d, turbo: this.turboOn }, (1 + up('engine') * 0.09) * (this.turboOn ? 1.38 : 1), 1 + up('grip') * 0.2); if (hit > 7) { sfx.crash(clamp(hit / 30, 0, 1)); this.fx.shake += hit / 60; this.fx.burst(c.x + Math.cos(c.a) * 2, c.z + Math.sin(c.a) * 2, '#ffd9a0', 7, 9); c.hp -= hit * 0.32 * (save.opt.calm ? 0.5 : 1); if (c.hp <= 0) this.wreck(c); } this.trunk(c); if (c.landed) this.touchdown(c);
      if (c.slip > 0.4 && !c.up && c.speed > 8) for (const s of [-1, 1]) this.fx.mark(c.x - Math.cos(c.a) * 1.3 - Math.sin(c.a) * s * 0.8, c.z - Math.sin(c.a) * 1.3 + Math.cos(c.a) * s * 0.8, c.a); if (this.car) { me.x = c.x; me.z = c.z; me.vx = c.vx; me.vz = c.vz; me.a = c.a; engine(true, clamp(c.speed / 40, 0, 1), c.speed > 8 ? c.slip : 0); this.fumes(c, dt); }
    } else {
      engine(false, 0, 0); let x = input.stick.on ? input.stick.x : Number(input.held('right')) - Number(input.held('left')), z = input.stick.on ? input.stick.z : Number(input.held('down')) - Number(input.held('up')); const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; } const run = input.held('turbo') ? 1.35 : 1, k = Math.min(1, dt * 12); me.vx += (x * 8.4 * run - me.vx) * k; me.vz += (z * 8.4 * run - me.vz) * k; me.x += me.vx * dt; me.z += me.vz * dt; wallHit(me, 0.6, 0, 0, 0); if (m > 0.1) me.a += turnTo(me.a, Math.atan2(z, x)) * Math.min(1, dt * 14); const v = Math.hypot(me.vx, me.vz); if (this.arms.aimT > 0) me.a += turnTo(me.a, this.arms.aim) * Math.min(1, dt * 24); this.aimed += ((this.arms.aimT > 0 ? 1 : 0) - this.aimed) * Math.min(1, dt * 16); this.walk += v * dt * 1.7 * (v > 1 && Math.abs(turnTo(me.a, Math.atan2(me.vz, me.vx))) > 1.7 ? -1 : 1); hold(this.body, this.arms.id); walkPose(this.body, this.walk, clamp(v / 8, 0, 1) * 0.85, this.aimed, this.time * 2); if (this.hop > 0) { const k = Math.min(1, this.hop * 2); this.body.legs.forEach((l, i) => (l.rotation.z = lerp(l.rotation.z, i ? 0.2 : 1.15, k))); this.body.shins.forEach((l, i) => (l.rotation.z = lerp(l.rotation.z, i ? -0.9 : -1.4, k))); if (this.aimed < 0.3) this.body.arms.forEach((l) => (l.rotation.z = lerp(l.rotation.z, 2.3, k))); } this.hp = Math.min(100, this.hp + dt * 1.5);
      if (this.hop < 1.1) for (const c of this.cars) { const d = dist(c, me), r = c.spec.w * 0.75; if (d < r + 0.5 && c.speed > 9 && !c.dead && c.y < 1.5 && this.hurtT <= 0) { this.hurt(c.speed * 0.7, c.x, c.z); me.vx = c.vx * 1.4; me.vz = c.vz * 1.4; me.x += c.vx * 0.05; me.z += c.vz * 0.05; } if (d < r && d > 0.01) { me.x += (me.x - c.x) / d * (r - d); me.z += (me.z - c.z) / d * (r - d); } }
    }
    if (this.boss && !this.boss.done) { const b = this.boss, o = this.car ?? me; if (Math.abs(o.x - b.cx) > 58) { o.x = b.cx + Math.sign(o.x - b.cx) * 58; o.vx *= -0.4; } if (Math.abs(o.z - b.cz) > 35) { o.z = b.cz + Math.sign(o.z - b.cz) * 35; o.vz *= -0.4; } }
    this.explore();
    // signal shots and pulse
    this.arms.step(dt); const wd = this.arms.slow > 0 ? dt * 0.34 : dt, wall = this.arms.wall > 0;
    if (input.hit('pulse')) { if (this.pulseT <= 0) { this.pulseT = 9 - up('pulse') * 1.8; const R = 15 + up('pulse') * 2; sfx.pulse(); this.fx.ring(me.x, me.z, '#8dffea', R); this.fx.shake += 0.3; this.fx.shots = this.fx.shots.filter((s) => s.mine || dist(s, me) > R); for (const f of [...this.foes]) if (dist(f, me) < R) { f.hurt(26 + up('pulse') * 8, true); } if (this.boss && dist(this.boss, me) < R) this.boss.hurt(30); for (const c of this.cars) if (c.role === 'guard' && dist(c, me) < R) { c.stuck = -2.5; c.vx *= 0.1; c.vz *= 0.1; } } else sfx.nope(); }
    // shots
    this.fx.shots = this.fx.shots.filter((s) => { const q = s.mine ? dt : wd; s.t += q; s.x += s.vx * q; s.z += s.vz * q; const bang = () => { if (s.by && s.blast) { this.fx.boom(s.x, s.z, s.blast); if (dist(s, me) < s.blast * 0.7 && this.mates.open) { this.mates.hurtBy(s.by); this.hurt(s.dmg, s.x, s.z); } } else if (s.blast) this.arms.blast(s.x, s.z, s.blast, s.dmg, true); else if (s.mine && s.bounce >= 0 && s.c === ARM_COL.echo) this.arms.wave(s.x, s.z); return false; }; if (s.t > s.life) return bang(); if (isSolid(Math.floor(s.x / T), Math.floor(s.z / T)) && tileAt(s.x, s.z) !== K.WATER) { if (s.bounce > 0) { const px = s.x - s.vx * dt, pz = s.z - s.vz * dt; if (isSolid(Math.floor(s.x / T), Math.floor(pz / T))) s.vx *= -1; if (isSolid(Math.floor(px / T), Math.floor(s.z / T))) s.vz *= -1; s.x = px; s.z = pz; s.bounce--; s.t = Math.min(s.t, s.life - 0.5); sfx.bounce(); this.fx.burst(px, pz, s.c, 6, 6); return true; } this.fx.burst(s.x - s.vx * dt, s.z - s.vz * dt, s.c, 3, 6); return bang(); } const area = s.blast || s.c === ARM_COL.echo; if (s.mine) { if (!area && this.loose.shot(s)) return false; if (this.mates.on && this.mates.stops(s)) { this.fx.burst(s.x, s.z, s.c, 5, 7); return area ? bang() : false; } for (const p of this.peds) if (!p.out && Math.abs(p.x - s.x) < 1 && dist(p, s) < 0.95) { if (area) return bang(); this.folk.hit(p, s.vx, s.vz, s.dmg > 8.5 ? 8 : 4, true); return false; } for (const p of this.still) if (Math.hypot(p.position.x - s.x, p.position.z - s.z) < 0.95) { this.daze.set(p, 2.4); sfx.dizzy(); return area ? bang() : false; } for (const f of this.foes) if (f.on && dist(f, s) < f.r + 0.5) { if (area) return bang(); f.hurt(s.dmg); return false; } for (const c of this.cars) if (c !== this.car && !c.dead && dist(c, s) < c.spec.w * 0.72 && (c.role === 'guard' || !this.active || input.mouse.on)) { if (area) return bang(); c.vx += s.vx * 0.006 * s.dmg / c.spec.mass; c.vz += s.vz * 0.006 * s.dmg / c.spec.mass; c.vr += (Math.random() - 0.5) * 0.8; this.arms.hitCar(c, s.dmg); return false; } const b = this.boss; if (b && !b.done && dist(b, s) < b.r + (b.shield ? 3 : 0.4)) { if (area) return bang(); b.hurt(s.dmg); return false; } } else if (this.hop > 1 && !this.car) return true; else if (wall && dist(s, me) < 4.6) { this.fx.burst(s.x, s.z, '#ff9a5c', 4, 7); return false; } else if (dist(s, me) < (this.car ? this.car.spec.w * 0.62 : 0.7) + s.r) { if (s.by) { if (!this.mates.open) return false; if (s.blast) return bang(); this.mates.hurtBy(s.by); } this.hurt(s.dmg, s.x, s.z); return false; } return true; });
    for (const f of [...this.foes]) f.step(wd); this.foes = this.foes.filter((f) => !f.gone); this.boss?.step(wd);
    this.traffic(wd); this.folk.step(wd); this.loose.step(dt);
    // pickups
    const reach = this.car ? 3.4 : 2.2, mag = this.arms.pow.magnet > 0 ? 24 : up('magnet') ? 13 : 5.5; this.drops = this.drops.filter((d) => { d.t += dt; const r = dist(d, me) + (this.high ? 99 : 0); if (r < mag && (!d.stay || r < 5)) { d.x += (me.x - d.x) * dt * 7; d.z += (me.z - d.z) * dt * 7; } d.m.position.set(d.x, 1.1 + Math.sin(d.t * 4) * 0.2, d.z); d.m.rotation.y = d.t * 4; if (r < reach) { d.m.removeFromParent(); if (d.kind === 'coin') { save.coins += 2; sfx.coin(); } else if (d.kind === 'heart') { this.hp = 100; if (this.car) this.car.hp = Math.min(this.car.spec.hp * 1.4, this.car.hp + 45); sfx.card(); } else if (d.kind === 'turbo') { this.turbo = 100; sfx.turbo(); } else if (d.kind === 'ammo') { this.arms.refill(0.5); this.ui.toast('הכלים נטענו', 'good'); sfx.power(); } else if (d.kind === 'armor') { save.vest = Math.min(100, save.vest + 50); this.ui.toast('אפוד מגן +50', 'good'); sfx.power(); } else if (d.kind === 'tool') this.pickTool(d.arm!, d.rack); else { this.arms.power(d.kind as Power); sfx.power(); } if (d.kind !== 'coin') this.fx.ring(me.x, me.z, '#ffffff', 5, 0.35); return false; } if (d.stay ? r > 170 : d.t > 30) { d.m.removeFromParent(); return false; } return true; });
    for (const c of crystals) { const m = this.gems.get(c.id); if (!m) continue; m.rotation.y += dt * 2; m.position.y = 1.7 + Math.sin(this.time * 2 + c.x) * 0.25; if (!this.high && dist(c, me) < reach + 0.6) { m.removeFromParent(); this.gems.delete(c.id); save.found.push(c.id); save.coins += 15; const n = save.found.filter((f) => f.startsWith(c.d + '.')).length; if (n === 8) save.coins += 150; store(); sfx.card(); this.fx.burst(c.x, c.z, '#8dffea', 20, 10); this.ui.toast(n === 8 ? 'כל גבישי האי! +150 מטבעות' : `גביש נתונים ${n}/8 · +15`, 'good'); } }
    this.wardens(dt);
    // navigation
    this.navT -= dt; if (this.navT <= 0) { this.navT = 0.5; this.path = this.target && lessonDone('l38') ? this.findPath(this.target) : null; }
    // roaming limit: learning first
    this.roaming(dt);
    this.interact(); this.checkWaits(); this.spawnT -= dt; if (this.spawnT <= 0) { this.spawnT = 0.5; this.populate(); }
  }
  /** Seven minutes without a mission, on the street or in a building, and the tow truck comes. */
  roaming(dt: number): void {
    const nl = ['l36', 'l37', 'l38', 'l39', 'l40'].find((l) => !lessonDone(l)); this.roam = nl ? Math.max(0, FREE - save.freeTime) : -1; if (nl && (!this.active || this.job)) { save.freeTime += dt; if (save.freeTime > FREE - 60 && !this.warned) { this.warned = true; this.ui.toast('עוד דקה הגרר לוקח אתכם למשימה', 'bad'); sfx.phone(); store(); } if (save.freeTime > FREE && !this.active) { save.freeTime = 0; this.warned = false; store(); this.ui.shut(); const mi = missionOf(nl), go = save.mission >= mi ? spot(MISSIONS[mi].at) : spot(MISSIONS[save.mission].at); this.ui.card('הגרר הגיע', 'קופצים למשימה הבאה', 'bad'); void this.ui.fade(() => { this.put({ x: go.x, z: go.z + 3 }, false); this.armed = true; this.cool = 0.6; }); } }
  }
  findPath(p: V2): number[] | null { const a = nearestNode(this.me), b = nearestNode(p), r = a === b ? [a.id] : route(a.id, b.id, this.weight); if (!r) return null; if (r.length > 1) { const n0 = nodes[r[0]], n1 = nodes[r[1]]; if (dist(this.me, n1) < dist(n0, n1) - 4) r.shift(); } return r; }
  private interact(): void {
    const me = this.me, d = districtAt(me.x, me.z).id, slow = !this.car || this.car.speed < 5; let text = '', act: (() => void) | null = null; if (!this.active && this.mates.invite > 0) { text = `להצטרף למרוץ (${Math.ceil(this.mates.invite)})`; act = () => void this.mates.enterRace(); }
    if (!text && !this.active && !this.high) { const m = MISSIONS[save.mission]; if (m) { const r = dist(me, spot(m.at)); if (r > 11) this.armed = true; if (this.cool <= 0 && r < 6) { if (this.armed) { void this.story(); return; } text = 'להתחיל את המשימה'; act = () => void this.story(); } } }
    if (!text && !this.active && slow) {
      for (const k of ['a', 'b', 'c']) if (dist(me, place['phone' + d + k]) < 7) { text = 'לענות לטלפון'; act = () => void this.phone(); }
      const L = DISTRICTS[d - 1].lesson; if (lessonDone(L) && dist(me, place['hub' + d]) < 8) { text = 'חזרה על השיעור'; act = () => { this.busy = true; void this.ui.lesson(L).then(() => { this.busy = false; input.clear(); }); }; }
    }
    if (!text && slow && !this.boss && dist(me, place['garage' + d]) < 9 && this.wanted === 0) { text = 'להיכנס למוסך'; act = () => void this.inside.enter(doors.find((q) => q.id === 'garage' + d)!); }
    const door = !text && !this.car && this.hop <= 0 && (!this.active || (this.wanted > 0 && !this.swapOnly && this.timer < 0)) && !this.boss ? this.inside.at(me) : null; if (door) { text = 'להיכנס: ' + door.name; act = () => void this.inside.enter(door); }
    if (!text && this.car?.spec.mode === 'air' && (this.car.lift || this.car.y > 0.5)) { const c = this.car; text = c.lift < 0 ? 'נוחתים...' : 'לנחות'; act = () => this.land(c); } else if (!text && this.car?.spec.mode === 'boat') { if (this.car.speed < 7 && this.shore(this.car, 7.5)) { text = 'לרדת לרציף'; act = () => this.leave(); } }
    if (!text && !this.high && !this.active) for (const i of [0, 1]) if (dist(me, tunnel[i]) < 3.4) { text = 'להיכנס למנהרת ה-VPN'; act = () => { const o = tunnel[1 - i], k = this.car; this.busy = true; sfx.turbo(); void this.ui.fade(() => { this.put({ x: o.x, z: o.z + 5 }, !!k); }).then(() => { this.busy = false; }); }; }
    if (!text && !(this.car?.spec.mode === 'boat') && !this.high && !this.car?.lift) { if (this.car) { text = this.car.speed < 1.5 ? 'לצאת מהרכב' : ''; act = () => this.getOut(); } else { let c: Car | null = null, b = 4.6; for (const q of this.cars) { if (q.dead || q.role === 'guard') continue; const r = dist(q, me) - Math.max(0, q.spec.l / 2 - 2.4) - (q.spec.mode === 'boat' ? 2.4 : 0); if (r < b) { b = r; c = q; } } if (c) { const q = c; text = (q.spec.mode === 'air' ? 'לטוס: ' : q.spec.mode ? 'להפליג: ' : 'לנהוג: ') + q.spec.name; act = () => { if (q.role === 'traffic') { this.ui.toast('הנהג שמח לחלוק: "קחו, אני ברגל!"'); this.folk.leaves(q.x, q.z, q.a, 0); } this.enter(q); }; } } }
    this.ui.prompt(text); if (input.hit('use')) act?.(); if (input.hit('exit')) this.getOut(); if (this.out > 0 && this.car && this.car.speed < 1.5 && this.car.y < 0.6) this.getOut();
  }
  // ---------- traffic ----------
  /** A point in the inner (0) or outer (1) lane, just after or just before a junction. */
  private lane(a: number, b: number, end: boolean, n = 1): V2 { const A = nodes[a], B = nodes[b], L = dist(A, B) || 1, dx = (B.x - A.x) / L, dz = (B.z - A.z) / L, k = end ? L - 12 : 11, w = n ? 4.05 : 1.45; return { x: A.x + dx * k - dz * w, z: A.z + dz * k + dx * w }; }
  private free(x: number, z: number, r = 9): boolean { return this.cars.every((c) => Math.hypot(c.x - x, c.z - z) > r) && Math.hypot(this.me.x - x, this.me.z - z) > r; }
  private populate(): void {
    const me = this.me, max = [9, 15, 23][this.quality], view = 62; for (const c of [...this.cars]) { if (c === this.car) continue; const r = dist(c, me); if ((c.role !== 'parked' && r > 150) || (c.role === 'parked' && r > 170) || (c.dead && r > 60)) this.scrap(c); }
    const n = this.cars.filter((c) => c.role === 'traffic').length; if (n < max && !this.boss) for (let k = 0; k < 8; k++) { const e = pick(edges); if (this.closed.has(e.id)) continue; const [a, b] = Math.random() < 0.5 ? [e.a, e.b] : [e.b, e.a], p = this.lane(a, b, false), r = dist(p, me); if (r < view || r > 130 || !this.free(p.x, p.z, 14)) continue; const c = this.add(pick(STREET[nodes[a].d]), pick(PAINTS), p.x, p.z, Math.atan2(nodes[b].z - nodes[a].z, nodes[b].x - nodes[a].x)); if (c.kind === 'taxi') { c.color = '#f2b632'; } c.role = 'traffic'; c.from = a; c.to = b; c.phase = 1; c.lane = c.spec.l > 7 || Math.random() < 0.5 ? 1 : 0; const w = this.lane(a, b, false, c.lane); c.x = w.x; c.z = w.z; const q = this.lane(a, b, true, c.lane); c.tx = q.x; c.tz = q.z; break; }
    fleet.forEach((s, i) => { const k = 1000 + i; if (this.parked.has(k)) return; const r = dist(s, me); const now = this.jumped > this.time; if (r > (now ? 2.5 : 45) && r < 160 && this.free(s.x, s.z, now ? 2.5 : 5)) { const c = this.add(s.k, s.c, s.x, s.z, s.a); if (c.spec.mode === 'boat') c.y = -2.05; this.parked.set(k, c); } });
    spots.forEach((s, i) => { if (this.parked.has(i)) return; const r = dist(s, me); if (r > 60 && r < 140 && this.free(s.x, s.z, 5)) { const c = this.add((['sport', 'pickup', 'cruiser', 'bike', 'taxi', 'scooter', 'ambulance', 'dirt', 'jeep', 'compact', 'fire'] as const)[i % 11], PAINTS[i % 8], s.x, s.z, s.a); this.parked.set(i, c); } });
    const wild = this.foes.filter((f) => f.wild && f.kind !== 'raider').length; if (!this.active && wild < 3 && save.mission > 1 && Math.random() < 0.05) { const q = pick(nodes.filter((o) => dist(o, me) > 60 && dist(o, me) < 120)); if (q) this.spawnFoe(pick(['noise', 'spit', 'loop', 'flap', 'tank'].slice(0, q.d + 1) as DroneKind[]), q.x, q.z, true); } for (const f of this.foes) if (f.wild && dist(f, me) > 170) f.die(true);
    this.street(); this.nests(); this.armory();
    this.folk.fill([14, 26, 38][this.quality]);
  }
  /** Seconds left of roaming before the tow truck comes; -1 when every lesson is done. */
  roam = -1;
  private taken = new Map<number, number>();
  private pickTool(k: ArmId, rack?: number): void { const fresh = save.arms[k] === undefined; this.arms.give(k, Math.ceil(ARMS[k].pack[0] * (fresh ? 1 : 0.6))); if (rack !== undefined) this.taken.set(rack, this.time + 120); if (fresh) { this.arms.select(k); this.ui.card('מצאתם כלי: ' + ARMS[k].n, ARMS[k].d, 'win'); } else this.ui.toast(ARMS[k].n + ': עוד טעינה', 'good'); store(); sfx.power(); }
  /** Tools on the pavement, and raiders who carry them. */
  private armory(): void {
    if (this.boss) return; racks.forEach((r, i) => { const d = dist(r, this.me); if (d < 9 || d > 150 || (this.taken.get(i) ?? 0) > this.time || this.drops.some((q) => q.rack === i)) return; this.drop('tool', r.x, r.z, true, r.k as ArmId, i); });
    if (this.active || this.haven || save.mission < 1 || Math.random() > 0.035 || this.foes.some((f) => f.kind === 'raider')) return; const n = pick(nodes.filter((o) => openLand(o.d) && dist(o, this.me) > 48 && dist(o, this.me) < 105)); if (!n) return;
    const many = save.mission < 6 ? 2 : 3; for (let i = 0; i < many; i++) this.spawnFoe('raider', n.x + 8.6 + i * 1.7, n.z - 8.6 + (i % 2) * 1.2, true);
  }
  /** Power-ups wait at the roadside: a few around the player at any time. */
  private street(): void {
    if (this.boss || this.drops.filter((d) => d.stay).length >= 5) return; const e = pick(edges); if (e.bridge || this.closed.has(e.id)) return; const [a, b] = Math.random() < 0.5 ? [e.a, e.b] : [e.b, e.a], p = this.lane(a, b, false), A = nodes[a], B = nodes[b], k = Math.random() * 0.7, x = p.x + (B.x - A.x) * k * 0.7, z = p.z + (B.z - A.z) * k * 0.7, r = Math.hypot(x - this.me.x, z - this.me.z); if (r < 38 || r > 130) return;
    const L: DropKind[] = ['heart', 'turbo', 'armor', 'magnet', 'star', 'double']; if (this.arms.owned().length > 1) L.push('ammo', 'ammo', 'ammo'); if (this.wanted > 0) L.push('ghost', 'ghost'); this.drop(pick(L), x, z, true);
  }
  /** Rogue nests in the parks: a core that keeps sending bots until it is shut down. */
  private nests(): void {
    if (this.nest && (this.nest.gone || dist(this.nest, this.me) > 175)) { if (!this.nest.gone) this.nest.die(true); this.nest = null; } if (this.active || this.nest || save.mission < 2) return;
    for (const p of parks) { const r = dist(p, this.me); if (r < 42 || r > 135 || (this.calmNest.get(p) ?? -1) > this.time) continue; this.nest = this.spawnFoe('core', p.x, p.z, true); for (let i = 0; i < 3; i++) this.spawnFoe('bot', p.x + Math.cos(i * 2.1) * 7, p.z + Math.sin(i * 2.1) * 7, true); return; }
  }
  nestDown(f: Foe): void { const p = parks.find((q) => dist(q, f) < 4); if (p) this.calmNest.set(p, this.time + 420); save.nests++; const pay = 90 + 25 * districtAt(f.x, f.z).id; save.coins += pay; store(); this.ui.card('הקן נוקה', `+${pay} מטבעות`, 'win'); sfx.win(); if (save.arms.echo === undefined) { this.arms.give('echo', 16); this.arms.select('echo'); this.after(2.8, () => this.ui.card('כלי חדש: ' + ARMS.echo.n, ARMS.echo.d, 'win')); store(); } this.drop('ammo', f.x + 2, f.z, true); this.drop('armor', f.x - 2, f.z, true); this.nest = null; }
  /** Quiet ground: no fighting next to the routing centre and the workshop. */
  get haven(): boolean { if (this.active || this.boss || this.wanted > 0) return false; const d = districtAt(this.me.x, this.me.z).id; return dist(this.me, place['hub' + d]) < 15 || dist(this.me, place['garage' + d]) < 14; }
  private traffic(dt: number): void {
    for (const c of this.cars) {
      if (c === this.car) continue; if (c.landed) { c.landed = 0; if (dist(c, this.me) < 60) { sfx.land(0.5); this.fx.shake += 0.08; this.fx.burst(c.x, c.z, '#cfd8f5', 5, 6, 0.3); } } if (!c.dead) { this.fumes(c, dt); if (c.role === 'guard') this.trunk(c); if (c.hp < c.spec.hp * 0.2) { c.hp -= dt * 6; if (c.hp <= 0) { this.wreck(c); continue; } } } if (c.dead) { c.dead -= dt; c.step(dt, { gas: 0, steer: 0, hand: true, turbo: false }); if (Math.random() < dt * 6) this.fx.smoke(c.x, c.z); if (c.dead > 2.4 && Math.random() < dt * 22) this.fx.flame(c.x, c.z); if (c.dead <= 0) c.dead = 0.01; continue; }
      if (c.role === 'parked') { if (c.spec.mode === 'air' && c.y > 0.2) c.lift = -1; if (c.speed > 0.05 || c.up || c.lift || Math.abs(c.vp) + Math.abs(c.vr) > 0.02) c.step(dt, { gas: 0, steer: 0, hand: true, turbo: false }); continue; }
      if (c.role === 'traffic') {
        if (Math.hypot(c.tx - c.x, c.tz - c.z) < 4.6) { if (c.phase === 1) { const n = nodes[c.to], o = n.out.map((e) => edges[e]).filter((e) => !this.closed.has(e.id)).map((e) => other(e, n.id)).filter((v) => v !== c.from), side = (v: number) => { const a = nodes[c.from], b = nodes[v]; return Math.sign((n.x - a.x) * (b.z - n.z) - (n.z - a.z) * (b.x - n.x)); }, fit = o.filter((v) => side(v) !== (c.lane ? -1 : 1)), v = fit.length ? pick(fit) : o.length ? pick(o) : c.from; c.from = n.id; c.to = v; c.phase = 0; } else c.phase = 1; const p = this.lane(c.from, c.to, c.phase === 1, c.lane); c.tx = p.x; c.tz = p.z; }
        const cs = Math.cos(c.a), sn = Math.sin(c.a), look = 5 + c.speed * 0.75; let block = false; const test = (x: number, z: number, w: number) => { const dx = x - c.x, dz = z - c.z, f = dx * cs + dz * sn, s = Math.abs(-dx * sn + dz * cs); if (f > 0 && f < look + c.spec.l / 2 && s < w) block = true; }; for (const o of this.cars) if (o !== c) test(o.x, o.z, (c.spec.w + o.spec.w) / 2 - 0.15); if (!this.car) test(this.me.x, this.me.z, 1.9); for (const p of this.peds) if (p.dodge <= 0 && !p.out) test(p.x, p.z, 1.3);
        if (block && c.skip <= 0) { c.wait += dt; if (c.wait > 2.6) { c.skip = 1.4; c.wait = 0; } } else c.wait = Math.max(0, c.wait - dt); c.skip -= dt; const d = c.seek(c.tx, c.tz, c.phase ? 12.5 : 7.5); if (block && c.skip <= 0) { d.gas = c.fwd > 0.6 ? -1 : 0; } if (c.speed < 1 && !block) c.stuck += dt; else c.stuck = Math.max(0, c.stuck - dt); if (c.stuck > 3 && dist(c, this.me) > 55) c.x = 1e5; else if (c.stuck > 2.4) { d.gas = -1; d.steer = -d.steer; if (c.stuck > 3.6) c.stuck = 0; } c.step(dt, d);
      } else if (c.role === 'guard') {
        c.stuck += dt * (c.speed < 1.5 ? 1 : -1); if (c.stuck < 0 && c.stuck > -9 && c.speed < 1.5) { if (c.stuck < -0.1) { c.step(dt, { gas: 0, steer: 0, hand: true, turbo: false }); continue; } } c.stuck = Math.max(c.stuck, 0);
        const prey = this.hunt.prey(c), hot = this.hunt.seen ? 0.35 : 0, r = dist(c, prey); let tx = prey.x + this.me.vx * hot, tz = prey.z + this.me.vz * hot; if (r > 26) { c.skip -= dt; if (c.skip <= 0) { c.skip = 0.6; const a = nearestNode(c), b = nearestNode(prey), p = a === b ? null : route(a.id, b.id, (e) => (this.closed.has(e.id) ? Infinity : e.len)); if (p && p.length > 1) { const near = dist(c, nodes[p[0]]) < 12 || dist(c, nodes[p[1]]) < dist(nodes[p[0]], nodes[p[1]]); const n = nodes[near ? p[1] : p[0]]; c.tx = n.x; c.tz = n.z; } else { c.tx = tx; c.tz = tz; } } tx = c.tx; tz = c.tz; }
        const d = c.seek(tx, tz, ((save.opt.calm ? 15 : 18) + this.wanted * 1.2) * (this.hunt.seen ? 1 : 0.7)); if (c.stuck > 1.1 && r > 6) { d.gas = -1; d.steer *= -1; if (c.stuck > 2.1) c.stuck = 0; } c.step(dt, d); if (this.wanted <= 0) { c.role = 'traffic'; const a = nearestNode(c); c.from = a.id; c.to = other(edges[a.out[0]], a.id); c.phase = 1; const p = this.lane(c.from, c.to, true, c.lane); c.tx = p.x; c.tz = p.z; }
      }
    }
    for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) { const a = this.cars[i], b = this.cars[j]; if (a.role === 'parked' && b.role === 'parked') continue; const h = bump(a, b); if (h > 4 && (a === this.car || b === this.car)) { const o = a === this.car ? b : a; sfx.crash(clamp(h / 28, 0, 1)); this.fx.shake += h / 70; this.fx.burst((a.x + b.x) / 2, (a.z + b.z) / 2, '#ffd9a0', 8, 9); const me = this.car!, w = clamp(me.spec.mass / o.spec.mass, 0.35, 5); me.hp -= h * (o.role === 'guard' ? 0.11 : 0.18) * (save.opt.calm ? 0.5 : 1) / Math.max(0.6, w); o.hp -= h * 1.1 * Math.max(0.6, w); if (w > 2.4 && h > 6) o.fling(me.vx * 0.35, me.vz * 0.35, 4); if (o.hp <= 0) this.wreck(o); if (me.hp <= 0) this.wreck(me); if (h > 11 && o.role !== 'parked' && (o.role !== 'guard' || me.speed > o.speed + 3)) this.arms.addHeat(o.role === 'guard' ? 6 : this.wanted ? 2 : 4.5); } }
  }
  private wardens(dt: number): void {
    const G = this.cars.filter((c) => c.role === 'guard' && !c.dead); if (this.wanted <= 0) { this.caught = 0; this.hunt.reset(); for (const f of this.foes) if (f.law) { this.fx.ring(f.x, f.z, '#6fc4ff', 3, 0.3); f.die(true); } return; }
    if ((this.hunt.seen || !G.length) && G.length < [0, 1, 2, 2, 3, 3][Math.min(5, this.wanted)] && Math.random() < dt * (this.hunt.quiet > 6 ? 0.12 : G.length ? 0.35 : 1.2)) { const q = pick(nodes.filter((n) => dist(n, this.me) > 55 && dist(n, this.me) < 120 && this.hunt.behind(n) && this.free(n.x, n.z))); if (q) { const w = this.wanted, c = this.add(this.active || w < 4 ? 'guard' : w > 4 && Math.random() < 0.5 ? pick(['jeep', 'apc']) : Math.random() < 0.55 ? 'unit' : 'guard', '#f2f4fa', q.x, q.z, Math.atan2(this.me.z - q.z, this.me.x - q.x)); c.role = 'guard'; } }
    for (const f of this.foes) if (f.law && dist(f, this.me) > 105) f.die(true); const law = this.foes.filter((f) => f.law); this.hunt.step(dt, [...G, ...law.map((f) => ({ x: f.x, z: f.z, high: f.kind === 'heli' }))]); if (!this.active && this.hunt.seen && Math.random() < dt * (this.hunt.quiet > 6 ? 0.12 : 0.5)) { const w = this.wanted, n = (k: string) => law.filter((f) => f.kind === k).length, k = w > 4 && !n('heli') ? 'heli' : w > 3 && n('heavy') < w - 3 ? 'heavy' : n('cop') < Math.min(3, w - 1) ? 'cop' : ''; if (k) { const q = pick(nodes.filter((o) => dist(o, this.me) > 40 && dist(o, this.me) < 90 && this.hunt.behind(o))); if (q) this.spawnFoe(k as DroneKind, q.x + 8, q.z + 8).law = true; } }
    this.sirenT -= dt; const near = Math.min(1e9, ...G.map((c) => dist(c, this.me)), ...law.map((c) => dist(c, this.me))); if (this.sirenT <= 0 && near < 80) { this.sirenT = 1.4; sfx.siren(); }
    if (!this.swapOnly && this.active) this.lasted += dt; const kd = save.opt.calm ? 0.75 : 1; if ((this.calmT > LOSE * kd || this.hunt.quiet > QUIET * kd || this.lasted > 18 * kd) && !this.swapOnly) { this.wanted--; this.hunt.crime(); this.arms.cooled(this.wanted); this.calmT = 0; this.lasted = 0; this.ui.toast(this.wanted ? 'ירד כוכב. נשארו ' + this.wanted : 'הם איבדו אתכם!', 'good'); }
    const v = Math.hypot(this.me.vx, this.me.vz); if (near < 4.6 && v < 3 && !this.high && this.hunt.seen) { this.caught += dt; if (this.caught > 2.6) { this.caught = 0; for (const c of G) this.scrap(c); for (const f of law) f.die(true); this.faint('הפקחים תפסו אתכם.'); } } else this.caught = Math.max(0, this.caught - dt);
    const ga = place['garage' + districtAt(this.me.x, this.me.z).id]; if (lessonDone('l40') && dist(this.me, ga) < 8) { this.wanted = 0; this.arms.heat = 0; this.natT = 60; this.natPort++; sfx.win(); this.fx.ring(this.me.x, this.me.z, '#5fe0ff', 14); this.ui.toast(`NAT: הלוחית הוחלפה ל-212.55.48.3:${this.natPort}`, 'good'); if (this.car) { save.paint = (save.paint + 1) % PAINTS.length; const c = this.car, n = this.add(c.kind, PAINTS[save.paint], c.x, c.z, c.a); n.hp = Math.max(c.hp, n.hp); this.scrap(c); this.car = null; this.enter(n); } }
  }
  get plate(): string { return this.natT > 0 ? `212.55.48.3:${this.natPort}` : `192.168.${districtAt(this.me.x, this.me.z).id}.10`; }
  // ---------- drawing ----------
  private daze = new Map<Person, number>(); private sky = 0;
  /** A helicopter comes down only on open ground of a district that is already open. */
  private land(c: Car): void { if (c.lift < 0) return; const X = Math.floor(c.x / T), Z = Math.floor(c.z / T); if (tileAt(c.x, c.z) === K.WATER || isSolid(X, Z)) { this.ui.toast('אי אפשר לנחות כאן. חפשו קרקע פתוחה.', 'bad'); sfx.nope(); return; } if (!openLand(landOf(X, Z))) { this.ui.toast('שדה הנחיתה של הרובע הזה עוד סגור', 'bad'); sfx.nope(); return; } c.lift = -1; sfx.radio(); }
  /** Hidden places: finding one pays once and hands over its machine. */
  private explore(): void {
    const c = this.car; if (c?.spec.mode && c.spec.mode !== 'air' && c.y < -1 && c.speed > 5 && Math.random() < 0.5) this.fx.burst(c.x - Math.cos(c.a) * c.spec.l * 0.5, c.z - Math.sin(c.a) * c.spec.l * 0.5, '#bfe4ff', 2, 3 + c.speed * 0.1, -1.4);
    if (this.high || this.busy) return; for (const s of secrets) { if (save.secrets.includes(s.id) || dist(s, this.me) > s.r) continue; save.secrets.push(s.id); save.coins += 120; if (s.car && !save.cars.includes(s.car)) save.cars.push(s.car); store(); const n = save.secrets.length; if (n === secrets.length) save.coins += 500; this.ui.card(s.name, `מקום סודי ${n}/${secrets.length} · +${n === secrets.length ? 620 : 120}`, 'win'); this.ui.toast(s.gift, 'good'); sfx.win(); this.fx.ring(this.me.x, this.me.z, '#ffd23d', 14, 0.7); }
  }
  /** Smoke when a car is hurt, fire when it is nearly gone. */
  private fumes(c: Car, dt: number): void { const k = c.hp / c.spec.hp; if (k < 0.38 && Math.random() < dt * 9) this.fx.smoke(c.x + Math.cos(c.a) * c.spec.l * 0.3, c.z + Math.sin(c.a) * c.spec.l * 0.3, c.y + 1.1); if (k < 0.2 && Math.random() < dt * 20) this.fx.flame(c.x + Math.cos(c.a) * c.spec.l * 0.32, c.z + Math.sin(c.a) * c.spec.l * 0.32, c.y + 0.9); }
  /** The courier's car comes down: a long flight pays. */
  private touchdown(c: Car): void { const hit = c.landed, far = c.jumped; c.landed = 0; if (hit < 2) return; sfx.land(clamp(hit / 14, 0, 1)); this.fx.shake += Math.min(0.5, hit * 0.035); for (const s of [-1, 1]) this.fx.burst(c.x - Math.sin(c.a) * s, c.z + Math.cos(c.a) * s, '#cfd8f5', 5, 7, 0.3); if (far < 9 || this.time < this.rampT || this.time - this.hopT < 3) return; this.rampT = this.time + 6; const best = far > save.jump, pay = Math.round(far / 2) + (best ? 10 : 0); save.jump = Math.max(save.jump, Math.round(far * 10) / 10); save.coins += pay; store(); this.turbo = Math.min(100, this.turbo + 35); this.ui.toast(`קפיצה של ${Math.round(far)} מטר! +${pay}${best ? ' · שיא חדש' : ''}`, 'good'); sfx.card(); }
  private sync(): void { this.loose.sync(); for (const c of this.cars) c.sync(); const m = this.me; if (!this.car) { this.body.position.set(m.x, (rampAt(m.x, m.z) || floor(m.x, m.z)) + this.hop, m.z); this.body.rotation.y = -m.a; } }
  private view(dt: number): void {
    if (this.inside.on && this.running) { this.inside.view(dt); return; }
    const m = this.me, v = Math.hypot(m.vx, m.vz), D = districtAt(m.x, m.z); this.city.sea.uniforms.t.value += dt; clock.value += dt; rainy.value += ((this.wet ? 1 : 0) - rainy.value) * Math.min(1, dt * 0.4); this.city.beacons.forEach((b, i) => ((b.material as THREE.MeshBasicMaterial).opacity = 0.12 + Math.sin(this.time * 1.5 + i) * 0.04));
    if (this.running && !this.busy) { const o = save.opt; let z = o.zoom + input.zoom; if (input.held('zin')) z -= dt * 0.7; if (input.held('zout')) z += dt * 0.7; if (input.hit('view')) { const i = z < 0.2 ? 1 : z < 0.75 ? 2 : 0; z = VIEWS[i]; this.ui.toast('מבט ' + ['קרוב', 'רגיל', 'מלמעלה'][i]); } o.zoom = clamp(z, 0, 1); } input.zoom = 0; this.lens += ((this.running ? save.opt.zoom : 0.42) - this.lens) * Math.min(1, dt * 6);
    const Z = this.lens, q0 = Z < VIEWS[1] ? 0 : 1, qk = clamp((Z - VIEWS[q0]) / (VIEWS[q0 + 1] - VIEWS[q0]), 0, 1), side = this.car ? 1 : 0, tilt = lerp(LEAN[q0], LEAN[q0 + 1], qk); let want = lerp(HIGH[q0][side], HIGH[q0 + 1][side], qk) + v * lerp(0.28, 0.46, Z); if (this.boss) want = Math.max(want, 54); if (!this.running) want = 62; this.h += (want - this.h) * Math.min(1, dt * (Math.abs(want - this.h) > 14 ? 3.4 : 1.8)); if (!this.running) { const q = place['hub' + (1 + Math.floor(this.time / 14) % 5)]; this.look.x += (q.x + Math.cos(this.time * 0.12) * 30 - this.look.x) * dt * 0.5; this.look.z += (q.z + Math.sin(this.time * 0.12) * 24 - this.look.z) * dt * 0.5; if (Math.hypot(q.x - this.look.x, q.z - this.look.z) > 160) { this.look.x = q.x; this.look.z = q.z; } } else { /* the exact answer for a moving target: the car stays put on the screen even when frames are uneven */ const K = 4.5, e = Math.exp(-K * dt), go = (l: number, p: number, w: number, a: number) => { const t = p + w * a; return t - w / K + (l - (t - w * dt) + w / K) * e; }; this.look.x = go(this.look.x, m.x, m.vx, 0.42); this.look.z = go(this.look.z, m.z, m.vz, 0.36); }
    this.sky += ((this.car?.spec.mode === 'air' ? this.car.y : 0) - this.sky) * Math.min(1, dt * 5); const s = save.opt.shake ? Math.min(1, this.fx.shake) * 1.2 : 0, sx = (Math.random() - 0.5) * s, sz = (Math.random() - 0.5) * s; this.cam.position.set(this.look.x + sx, this.h + this.sky, this.look.z + this.h * tilt + sz); this.cam.lookAt(this.look.x + sx, this.sky, this.look.z - 1 + sz); eye.value.set(this.running ? m.x : 1e5, 1, m.z); this.aimAt(); const on = Math.floor(this.time * 1.6) % 2 === 0; this.city.blink.forEach((b) => (b.visible = on)); this.still.forEach((p, i) => { if (dist({ x: p.position.x, z: p.position.z }, m) < 70) { const z = this.daze.get(p) ?? 0; if (z > 0) { this.daze.set(p, z - dt); dizzyPose(p, this.time, false); this.fx.stars.push([p.position.x, 2.35, p.position.z, this.time]); } else walkPose(p, 0, 0, 0, this.time * 1.8 + i); } });
    this.sun.target.position.set(this.look.x, 0, this.look.z); this.sun.position.set(this.look.x - 34, 88, this.look.z + 22); const tint = new THREE.Color(D.tint); this.hemi.color.set('#929dd4').lerp(tint, 0.2); this.wet = Math.sin(this.time * 0.021 + 1) > -0.1;
    if (this.marker.visible) { this.marker.rotation.y += dt; const mt = this.marker.material as THREE.MeshBasicMaterial; mt.opacity = 0.24 + Math.sin(this.time * 5) * 0.08; }
    // the arrow: straight to the goal, or along the live route once OSPF is learned
    this.quests(dt); const T0 = this.target, show = !!T0 && this.running && dist(T0, m) > 13; this.arrow.visible = show; if (show) { let q: V2 = T0; if (this.path && this.path.length > 1) { q = nodes[this.path[0]]; if (dist(q, m) < 13) q = nodes[this.path[1]]; } else if (this.path && this.path.length === 1 && dist(nodes[this.path[0]], m) > 14 && dist(nodes[this.path[0]], T0) < dist(m, T0)) q = nodes[this.path[0]]; const a = Math.atan2(q.z - m.z, q.x - m.x), r = this.car ? 5.6 : 3; this.arrow.position.set(m.x + Math.cos(a) * r, 2.4, m.z + Math.sin(a) * r); this.arrow.rotation.y = -a; (this.arrow.material as THREE.MeshBasicMaterial).color.set(this.path ? '#5fe0ff' : '#ffd23d'); }
    this.drawPath(); this.aura(dt); this.fx.step(this.busy ? 0 : dt, this.look.x, this.look.z, this.wet && this.quality > 0, this.cam.quaternion); this.dist = v; if (this.grade) { const u = this.grade.uniforms.slow; u.value += ((this.arms.slow > 0 ? 1 : 0) - u.value) * Math.min(1, dt * 6); } this.mates.draw(dt); this.stream(dt); this.air(this.busy ? 0 : dt); this.paint();
  }
  private line: THREE.Mesh[] = []; way: V2[] = [];
  /** The route as straight pieces that stay on the road: corners are added where two points are not in line. */
  private lay(): void {
    const P: V2[] = [this.me], add = (b: V2) => { const a = P[P.length - 1], dx = Math.abs(a.x - b.x), dz = Math.abs(a.z - b.z); if (dx > 7 && dz > 7) { const road = (q: V2) => { let n = 0; for (let i = 1; i < 6; i++) for (const [u, v] of [[a, q], [q, b]]) if ([K.ROAD, K.BRIDGE].includes(tileAt(lerp(u.x, v.x, i / 6), lerp(u.z, v.z, i / 6)))) n++; return n; }, c1 = { x: a.x, z: b.z }, c2 = { x: b.x, z: a.z }; P.push(road(c1) >= road(c2) ? c1 : c2); } P.push(b); };
    if (this.running && this.path && this.target) { for (const n of this.path) add(nodes[n]); const e = P[P.length - 1]; if (dist(e, this.target) > 4) add(this.target); } this.way = P.length > 1 ? P : [];
  }
  private drawPath(): void { this.lay(); const n = Math.min(10, this.way.length - 1); while (this.line.length < 10) { const m = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ color: '#35c8ff', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); m.renderOrder = 3; this.scene.add(m); this.line.push(m); } this.line.forEach((m, i) => { m.visible = i < n; if (i >= n) return; const a = this.way[i], b = this.way[i + 1], L = dist(a, b); m.position.set((a.x + b.x) / 2, 0.2, (a.z + b.z) / 2); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); m.scale.set(L, 1, 0.9); }); }
  private quests(dt: number): void { for (const f of this.foes) for (const p of f.m.spin) p.rotation.y += dt * 38; }
  private bubble: THREE.Mesh | null = null;
  /** The firewall dome, the star's glow and the bars of damaged machines. */
  private aura(dt: number): void {
    const A = this.arms, m = this.me; this.bubble ??= (() => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), new THREE.MeshBasicMaterial({ color: '#ff9a5c', wireframe: true, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false })); this.scene.add(b); return b; })();
    const b = this.bubble, w = A.wall > 0; b.visible = this.running && (w || A.pow.star > 0); if (b.visible) { b.position.set(m.x, 1, m.z); b.scale.setScalar(this.car ? 4.4 : 2.6); b.rotation.y += dt * 1.4; (b.material as THREE.MeshBasicMaterial).color.set(w ? '#ff9a5c' : '#fff07a'); }
    if (this.running && A.pow.ghost > 0 && Math.random() < 0.25) this.fx.burst(m.x, m.z, '#c9a5ff', 1, 3); if (this.running && A.pow.double > 0 && Math.random() < 0.2) this.fx.burst(m.x, m.z, '#ff7a3a', 1, 3);
    for (const f of this.foes) if (f.hp < f.max && f.on) this.fx.bars.push([f.x, f.top, f.z, Math.max(0, f.hp / f.max), f.law ? '#3f9ae8' : '#f01f45']); for (const c of this.cars) if (c !== this.car && !c.dead && c.role !== 'parked' && c.hp < c.spec.hp) this.fx.bars.push([c.x, 3.4, c.z, c.hp / c.spec.hp, '#ffd23d']);
  }
  /** The ground point under the mouse. */
  private aimAt(): void { this.cam.updateMatrixWorld(); this.ray.setFromCamera(new THREE.Vector2(input.mouse.x / innerWidth * 2 - 1, 1 - input.mouse.y / innerHeight * 2), this.cam); const o = this.ray.ray.origin, d = this.ray.ray.direction, t = (1.2 - o.y) / (d.y || -1); this.cursor.x = o.x + d.x * t; this.cursor.z = o.z + d.z * t; }
  get speed(): number { return this.dist; }
  get beaconsView(): Beacon[] { return this.beacons; }
  /** After a new game: a new courier at the first junction. */
  /** The street again: the picture jumps to the player. */
  settle(): void { this.look = { x: this.me.x, z: this.me.z }; this.safe = 2; if (!this.car) this.sync(); }
  dress(): void { const v = this.body.visible; this.body.removeFromParent(); this.body = dress(save.look, save.outfit); this.body.visible = v; this.scene.add(this.body); }
  /** Things the rooms need from the city's own clockwork. */
  waiting(): void { this.checkWaits(); }
  show(): void { this.paint(); }
  async quest(q: Quest): Promise<void> { await this.inside.leave(); if (this.active) return; if (await this.run(q.title, q.steps(), true)) { if (!save.quests.includes(q.id)) { save.quests.push(q.id); save.coins += q.pay; } save.jobs++; store(); this.ui.card('הסיפור הושלם', `${q.title} · +${q.pay} מטבעות`, 'win'); sfx.win(); } this.cool = 2; this.refresh(); }
  renew(): void { this.inside.close(true); this.dress(); for (let o = 2; o <= 6; o++) if (!this.bridgeOpen(o)) this.shut(bridgeOf(o)); for (const c of crystals) if (!this.gems.has(c.id)) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: '#8dffea' })); m.position.set(c.x, 1.6, c.z); this.scene.add(m); this.gems.set(c.id, m); } for (const c of [...this.cars]) this.scrap(c); this.car = null; this.home(); }
  unstick(): void { const n = nearestNode(this.me); this.put({ x: n.x + 3, z: n.z + 3 }); }
  /** The workshop hands over the chosen car. */
  swapCar(): void { if (this.inside.on && !this.car) { this.inside.fresh = true; return; } const c = this.car, p = c ? { x: c.x, z: c.z, a: c.a } : { x: this.me.x + 4, z: this.me.z + 2, a: 0 }; if (c) { this.car = null; this.scrap(c); } const n = this.add(save.car, PAINTS[save.paint], p.x, p.z, p.a); if (c) this.enter(n); }
}
