/** Everything that is kept between visits. */
export interface LessonState { quiz: boolean; medal: number }
export interface SaveData {
  name: string; nick: string; room: string; look: 0 | 1; started: boolean;
  coins: number; lessons: Record<string, LessonState>;
  mission: number; bosses: string[]; paid: Record<string, true>;
  found: string[]; secrets: string[]; up: Record<string, number>; car: string; cars: string[]; paint: number;
  outfit: string; outfits: string[]; quests: string[]; casino: { plays: number; won: number; lost: number };
  arms: Record<string, number>; arm: string; gifts: string[]; vest: number; kills: number; nests: number; dizzy: number; jump: number; jobs: number; best: Record<string, number>; ended: boolean; admin: boolean; freeTime: number;
  opt: { music: number; sfx: number; quality: 0 | 1 | 2 | 3; point: boolean; shake: boolean; calm: boolean; zoom: number; duel: boolean; auto?: 0 | 1 | 2 };
}
const KEY = 'night-courier.v1';
export const ADMIN_CODE = '1234';
const fresh = (): SaveData => ({
  name: '', nick: '', room: '', look: 0, started: false, coins: 0, lessons: {}, mission: 0, bosses: [], paid: {}, found: [], secrets: [], up: {}, car: 'compact', cars: ['compact'], paint: 0,
  outfit: '', outfits: [''], quests: [], casino: { plays: 0, won: 0, lost: 0 },
  arms: { signal: 1 }, arm: 'signal', gifts: [], vest: 0, kills: 0, nests: 0, dizzy: 0, jump: 0, jobs: 0, best: {}, ended: false, admin: false, freeTime: 0,
  opt: { music: 0.6, sfx: 0.8, quality: 3, point: false, shake: true, calm: false, zoom: 0.42, duel: true },
});
const read = (): SaveData => {
  const f = fresh();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null') as Partial<SaveData> | null;
    if (raw && typeof raw === 'object') return { ...f, ...raw, opt: { ...f.opt, ...raw.opt } };
  } catch { /* a broken save starts fresh */ }
  return f;
};
export const save: SaveData = read();
export const store = (): void => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode */ } };
export const reset = (): void => { const o = save.opt, { nick, room } = save; Object.assign(save, fresh(), { opt: o, nick, room }); store(); };
export const lesson = (id: string): LessonState => (save.lessons[id] ??= { quiz: false, medal: 0 });
export const lessonDone = (id: string): boolean => save.admin || (!!save.lessons[id]?.quiz && save.lessons[id].medal > 0);
export const allLessons = (): boolean => ['l36', 'l37', 'l38', 'l39', 'l40'].every((l) => save.lessons[l]?.quiz && save.lessons[l].medal > 0);
export const up = (id: string): number => save.up[id] ?? 0;
/** Pays a prize once only. Returns what was paid now. */
export const payOnce = (id: string, coins: number): number => { if (save.paid[id]) return 0; save.paid[id] = true; save.coins += coins; store(); return coins; };
