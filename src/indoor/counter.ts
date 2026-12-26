/** Shops, the café, the wardrobe and the flat: what opens when you press E inside. */
import { sfx } from '../core/audio';
import { lessonDone, save, store } from '../core/save';
import type { Game } from '../game/game';
import { MISSIONS, PEOPLE, type Who } from '../game/story';
import { QUESTS } from '../game/quests';
import { button, el } from '../learn/kit';
import { LESSONS } from '../learn/content';
import { face, type UI } from '../ui/ui';
import { crystals, DISTRICTS, secrets } from '../world/layout';
import { OUTFITS } from './outfits';
const purse = (b: HTMLElement): void => { const t = el('div', 'seg tabs'); t.append(el('b', 'purse', '● ' + save.coins)); b.append(t); };
export function kiosk(ui: UI, g: Game): void {
  const b = ui.screen('מכולת 24/7', 'shop'); purse(b); const G = el('div', 'grid'); b.append(G); const A = g.arms;
  const L: [string, string, number, () => boolean, () => void][] = [
    ['פלאפל PING', 'ממלא את כל הכוח', 10, () => g.hp >= 100, () => { g.hp = 100; }], ['סודה LSA', 'ממלאת את הטורבו', 12, () => g.turbo >= 100, () => { g.turbo = 100; }], ['אפוד מגן', 'סופג רוב הפגיעה ברגל', 60, () => save.vest >= 100, () => { save.vest = 100; }],
    ['סוללות', 'טוענות את כל הכלים שלכם', 40, () => A.owned().length < 2, () => A.refill(0.6)], ['מגנט כיס', 'מטבעות באים אליכם', 25, () => A.pow.magnet > 0, () => A.power('magnet')], ['חטיף כוכב', 'לזמן קצר שום דבר לא פוגע', 45, () => A.pow.star > 0, () => A.power('star')], ['משקה כפול', 'הכלים חזקים פי שניים', 35, () => A.pow.double > 0, () => A.power('double')],
  ];
  for (const [n, d, c, full, f] of L) { const i = el('div', 'item'), no = full(); i.append(el('b', '', n), el('span', '', d), button('slot', no ? 'יש לכם' : '● ' + c, () => { if (full() || !ui.buy(c)) return; f(); store(); kiosk(ui, g); })); G.append(i); } b.append(el('p', 'lsub', 'ההשפעה מתחילה כשיוצאים לרחוב.'));
}
export function coffee(ui: UI, g: Game): void { if (save.coins < 8) { ui.toast('קפה עולה 8 מטבעות', 'bad'); sfx.nope(); return; } save.coins -= 8; g.hp = 100; g.turbo = 100; store(); sfx.power(); ui.toast('קפה חם. הכוח והטורבו מלאים', 'good'); }
export function jobs(ui: UI, g: Game, d: number): void {
  const b = ui.screen('לוח המשימות', 'jobs'); if (g.active) { b.append(el('p', 'stext', 'קודם סיימו את המשימה שבחוץ.')); return; }
  const mine = QUESTS.filter((q) => q.d === d), row = (title: string, about: string, who: Who, pay: number, state: string, go: (() => void) | null) => { const r = el('div', 'job'), f = el('div', 'face'); f.innerHTML = face(who); const m = el('div', 'jtext'); m.append(el('b', '', title), el('span', '', about), el('i', '', state || '● ' + pay)); r.append(f, m); if (go) r.append(button('slot big', 'יוצאים', () => { sfx.click(); ui.closeScreen(); go(); })); b.append(r); };
  for (const q of mine) { const done = save.quests.includes(q.id), shut = !!q.need && !lessonDone(q.need); row(q.title, q.about, q.who as Who, q.pay, done ? 'הושלם ✓' : shut ? 'נפתח אחרי שיעור ' + q.need!.slice(1) : '', done || shut ? null : () => void g.quest(q)); }
  row('עבודה מזדמנת', 'משלוח, מרוץ או ניקוי. בכל פעם משהו אחר.', 'tamar', 35 + d * 12, '', () => void g.inside.leave().then(() => g.phone())); const n = QUESTS.filter((q) => save.quests.includes(q.id)).length; b.append(el('p', 'lsub', `סיפורי צד: ${n}/${QUESTS.length}. בכל אי יש בית קפה עם סיפורים אחרים.`));
}
export function wardrobe(ui: UI, g: Game, home: boolean): void {
  const b = ui.screen(home ? 'ארון הבגדים' : 'המלתחה', 'shop'); purse(b); const G = el('div', 'grid'); b.append(G); for (const k in OUTFITS) { const o = OUTFITS[k], own = save.outfits.includes(k), on = save.outfit === k; if (home && !own) continue; const i = el('div', 'item' + (on ? ' on' : '')), s = el('div', 'swabs'); for (const c of [o.look.top ?? '#ff9a2e', o.look.top2 ?? '#f4f7ff', o.look.legs ?? '#27335f', o.look.shoe ?? '#f4f6fb']) { const q = el('i'); q.style.background = c; s.append(q); } i.append(s, el('b', '', o.n), el('span', '', o.d), button('slot' + (on ? '' : ' big'), on ? 'לבוש עכשיו' : own ? 'ללבוש' : '● ' + o.price, () => { if (on) return; if (!own) { if (!ui.buy(o.price)) return; save.outfits.push(k); } save.outfit = k; store(); sfx.card(); g.dress(); wardrobe(ui, g, home); })); G.append(i); } if (home) b.append(el('p', 'lsub', 'בגדים חדשים קונים במלתחה.'));
}
export async function rest(ui: UI, g: Game): Promise<void> { await ui.fade(() => { g.hp = 100; g.turbo = 100; g.arms.heat = 0; }); store(); sfx.win(); ui.card('נחתם', 'הכוח מלא, המשחק נשמר', 'win'); }
export function trophies(ui: UI): void {
  const b = ui.screen('מדף הגביעים', 'narrow'), row = (t: string, a: number, n: number) => { const r = el('div', 'trow'), i = el('i'); i.style.setProperty('--v', Math.min(100, a / n * 100) + '%'); r.append(el('b', '', t), i, el('span', '', `${a}/${n}`)); b.append(r); };
  row('משימות', Math.min(save.mission, MISSIONS.length), MISSIONS.length); row('בוסים', save.bosses.length, 5); row('סיפורי צד', save.quests.length, QUESTS.length); row('גבישים', save.found.length, crystals.length); row('מקומות סודיים', save.secrets.length, secrets.length); row('בגדים', save.outfits.length, Object.keys(OUTFITS).length); row('כלי רכב', save.cars.length, Math.max(save.cars.length, 20)); row('שיאי זהב בארקייד', ['snake', 'blocks', 'guard', 'bricks', 'cross'].filter((k) => save.paid['gold.' + k]).length, 5); void PEOPLE;
}
export function lessons(ui: UI, g: Game): void {
  const b = ui.screen('המחשב שלכם', 'narrow'); b.append(el('p', 'stext', 'שיעורים שסיימתם. אפשר לשחק שוב גם במשחקון.')); let any = false; for (const d of DISTRICTS.slice(0, 5)) if (lessonDone(d.lesson)) { any = true; b.append(button('slot wide', LESSONS[d.lesson].title, () => { sfx.click(); ui.closeScreen(); g.busy = true; void ui.lesson(d.lesson).then(() => { g.busy = false; }); })); } if (!any) b.append(el('p', 'lsub', 'עוד אין. השיעור הראשון מחכה במרכז הניתוב.'));
}
