/** Lesson 36. The control tower: every packet goes to the line a router would choose, or to the bin. */
import { roadQ } from '../../game/roadq';
import { pick } from '../kit';
import { quick, type Item } from './quick';
import type { MiniGame } from './types';
export const tower: MiniGame = (lv, host, done) => quick(host, done, [8, 10, 12][lv], [16, 13, 10][lv], (n): Item => {
  const drop = lv > 0 && n % 4 === 2, ad = lv === 2 && !drop && n % 3 === 1, q = roadQ(ad ? 'ad' : 'lpm', lv > 1 ? 2 : 1, lv > 1 ? 4 : 3);
  let rows = q.rows, correct = q.correct, why = q.why; if (drop) { const a = pick([91, 77, 45]); const goal = `${a}.${pick([1, 2, 3])}.8.${pick([4, 5, 6])}`; q.goal = goal; rows = [`O ${a}.9.0.0/16 [110/4]`, `S ${a + 1}.0.0.0/8 [1/0]`, `O 172.16.8.0/24 [110/7]`]; correct = 3; why = 'אף שורה לא מתאימה, ואין ברירת מחדל. זורקים.'; }
  return { ask: ad ? 'שני מקורות מכירים את אותה רשת. מי נכנס לטבלה?' : 'לאיזה שער שולחים את המשאית?', plate: q.goal, options: [...rows.map((t) => ({ t, ltr: true })), ...(ad ? [] : [{ t: 'זריקה: אין שורה מתאימה', bin: true }])], correct, why };
}, 'כל חבילה יצאה בדיוק לאן שצריך.');
