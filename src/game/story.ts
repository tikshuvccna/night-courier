/** The story: people, missions and short lines. Places are names from the layout, or "d.i.j" for a junction. */
import { node, place } from '../world/layout';
import type { V2 } from '../core/util';
import type { DroneKind } from '../world/models';
import type { Topic } from './roadq';
export type Who = 'tamar' | 'yona' | 'shiraz' | 'amit' | 'levia' | 'rami' | 'zero' | 'me';
export const PEOPLE: Record<Who, { name: string; skin: string; hair: string; shirt: string; look: string }> = {
  tamar: { name: 'תמר, מוקד השליחים', skin: '#e2ab84', hair: '#4a2a1c', shirt: '#ff8a3d', look: 'long headset' }, yona: { name: 'סבא יונה, צייר השלטים', skin: '#e8bd98', hair: '#e8e8ee', shirt: '#6d8f5a', look: 'cap beard' },
  shiraz: { name: 'קפטן שירז', skin: '#c98d62', hair: '#1f1a20', shirt: '#2a4a8a', look: 'captain long' }, amit: { name: 'עמית, חדר המפות', skin: '#e2ab84', hair: '#c9763a', shirt: '#8a5be0', look: 'glasses' },
  levia: { name: 'לביאה, שומרת השער', skin: '#a8714a', hair: '#241812', shirt: '#b8433a', look: 'curly' }, rami: { name: 'רמי, מוסך הלוחיות', skin: '#d79c70', hair: '#332a2a', shirt: '#3a7a9a', look: 'cap mustache' },
  zero: { name: 'אפס', skin: '#7ab8ff', hair: '#dfe8ff', shirt: '#1a2550', look: 'zero' }, me: { name: 'אתם', skin: '#e2ab84', hair: '#2a1d18', shirt: '#ffb52e', look: 'cap' },
};
export type Line = [Who, string];
export type Step =
  | { t: 'say'; lines: Line[] } | { t: 'go'; at: string; text: string; time?: number; pack?: boolean } | { t: 'signs'; n: number; topic: Topic; text: string; hard?: number }
  | { t: 'gates'; n: number; topics: Topic[]; text: string; hard?: number } | { t: 'drones'; at: string; kinds: DroneKind[]; text: string } | { t: 'race'; pts: string[]; time: number; text: string }
  | { t: 'chase'; from: string; hp: number; text: string } | { t: 'hold'; at: string; secs: number; kinds: DroneKind[]; text: string } | { t: 'evade'; stars: number; text: string; swap?: boolean }
  | { t: 'cut'; pts: string[]; text: string } | { t: 'wait'; until: () => number; text: string } | { t: 'lesson'; id: string } | { t: 'boss'; n: number } | { t: 'end' };
export interface Mission { d: number; title: string; at: string; pay: number; steps: Step[] }
export const spot = (s: string): V2 => { if (place[s]) return place[s]; const [d, i, j] = s.split('.').map(Number), n = node(d, i, j); return { x: n.x, z: n.z }; };
const say = (...lines: Line[]): Step => ({ t: 'say', lines });
export const MISSIONS: Mission[] = [
  { d: 1, title: 'משמרת ראשונה', at: '1.1.0', pay: 40, steps: [
    say(['tamar', 'ערב טוב. חבילה אחת, רחוב אחד. קל.'], ['tamar', 'קחו כל רכב שיתופי. הם של כולם.']),
    { t: 'go', at: 'phone1a', text: 'אספו את החבילה ליד הטלפון', pack: true }, { t: 'go', at: '1.4.1', text: 'הביאו את החבילה לסמטה המזרחית' }, say(['tamar', 'יפה. מוזר, שאר השליחים לא חזרו.'])] },
  { d: 1, title: 'רעש בסמטה', at: '1.3.1', pay: 60, steps: [
    say(['tamar', 'רחפנים חוסמים את הצומת. תנו להם אות.']), { t: 'drones', at: '1.2.1', kinds: ['noise', 'noise', 'noise', 'spit'], text: 'נטרלו את הרחפנים' }, { t: 'go', at: 'hub1', text: 'סעו אל מרכז הניתוב' },
    say(['yona', 'ציירתי כאן כל שלט. הלילה כולם נמחקו.'], ['yona', 'בואו פנימה. אלמד אתכם לקרוא טבלה.'])] },
  { d: 1, title: 'טבלת הניתוב', at: 'hub1', pay: 100, steps: [{ t: 'lesson', id: 'l36' }, say(['yona', 'עכשיו הלוחות בצמתים ידברו אליכם.'])] },
  { d: 1, title: 'הלוחות חזרו', at: '1.2.2', pay: 120, steps: [say(['tamar', 'הכתובת על החבילה. הלוח מראה לאן.']), { t: 'signs', n: 5, topic: 'lpm', text: 'בכל צומת בחרו יציאה לפי הלוח' }, say(['yona', 'ההתאמה הארוכה. תמיד.'])] },
  { d: 1, title: 'גנב החבילות', at: 'phone1b', pay: 140, steps: [say(['tamar', 'רחפן גנב חבילה! אחריו!']), { t: 'chase', from: '1.2.3', hp: 130, text: 'תפסו את הרחפן הגנב' }, { t: 'go', at: '1.0.2', text: 'החזירו את החבילה', time: 40, pack: true }, say(['zero', 'כל דבר בלי נתיב, שייך לי.'], ['tamar', 'מי זה היה?!'])] },
  { d: 1, title: 'הלולאה', at: 'arena1', pay: 200, steps: [say(['yona', 'היא מסובבת חבילות בלי סוף.'], ['yona', 'המגן נופל רק בעמוד הנכון.']), { t: 'boss', n: 1 }, say(['tamar', 'הגשר לנמל נפתח!'])] },

  { d: 2, title: 'ריח של ים', at: '2.0.2', pay: 80, steps: [say(['shiraz', 'שליחים חדשים? תראו לי מהירות.']), { t: 'race', pts: ['2.1.2', '2.1.0', '2.4.0', '2.4.3', '2.2.3', '2.2.1'], time: 80, text: 'עברו בכל השערים בזמן' }, say(['shiraz', 'לא רע. הסירה שלי מהירה יותר.'])] },
  { d: 2, title: 'המנוף השותק', at: '2.3.4', pay: 110, steps: [say(['shiraz', 'מפעילים את הממסר ידנית. שמרו עליו.']), { t: 'hold', at: '2.2.4', secs: 40, kinds: ['noise', 'spit', 'noise', 'loop'], text: 'הישארו בעיגול עד שהממסר נטען' }, { t: 'go', at: 'hub2', text: 'סעו אל מרכז הניתוב של הנמל' }] },
  { d: 2, title: 'נתיב ביד', at: 'hub2', pay: 120, steps: [say(['shiraz', 'האי מבודד. נכתוב נתיב בעצמנו.']), { t: 'lesson', id: 'l37' }] },
  { d: 2, title: 'סוללים דרך', at: '2.3.2', pay: 140, steps: [{ t: 'signs', n: 4, topic: 'ad', text: 'בחרו את המקור שנכנס לטבלה' }, { t: 'gates', n: 3, topics: ['static'], text: 'סעו אל העמוד הנכון' }, say(['shiraz', 'גיבוי טוב הוא גיבוי שמחכה.'])] },
  { d: 2, title: 'מכולה בורחת', at: 'phone2b', pay: 160, steps: [say(['tamar', 'עוד גנב. הפעם מהיר.']), { t: 'chase', from: '2.3.1', hp: 190, text: 'תפסו את הרחפן הגנב' }, { t: 'drones', at: '2.1.3', kinds: ['loop', 'loop', 'spit', 'spit', 'noise'], text: 'נקו את הרציף' }] },
  { d: 2, title: 'המנוף', at: 'arena2', pay: 260, steps: [say(['zero', 'כל החבילות זורמות אליי. נוח, לא?']), { t: 'boss', n: 2 }, say(['shiraz', 'הגשר למרכז פתוח. רוח גבית!'])] },

  { d: 3, title: 'אורות גדולים', at: '3.0.2', pay: 110, steps: [say(['amit', 'אני עמית. המפה שלי מתה.'], ['amit', 'יש רחפנים שמהבהבים. חכו שיידלקו.']), { t: 'drones', at: '3.1.1', kinds: ['flap', 'flap', 'flap', 'spit'], text: 'נטרלו את המהבהבים' }, { t: 'go', at: 'hub3', text: 'סעו אל חדר המפות' }] },
  { d: 3, title: 'שכנים טובים', at: 'hub3', pay: 140, steps: [say(['amit', 'הנתבים ילמדו לבד, אם יהיו שכנים.']), { t: 'lesson', id: 'l38' }, say(['amit', 'הניווט חי! הקו מחשב את הדרך הזולה.'])] },
  { d: 3, title: 'הדרך מתחלפת', at: '3.2.2', pay: 180, steps: [say(['amit', 'רחובות ייחסמו. הניווט יתעדכן לבד.']), { t: 'cut', pts: ['3.4.0', '3.0.4', '3.4.4', '3.0.0'], text: 'עקבו אחרי קו הניווט' }, say(['amit', 'זה OSPF. קו נופל, מפה חדשה.'])] },
  { d: 3, title: 'ספירת קולות', at: 'phone3a', pay: 180, steps: [say(['amit', 'מישהו מתחזה למלך הצומת. נבדוק.']), { t: 'gates', n: 4, topics: ['cost', 'dr', 'nbr', 'wild'], text: 'סעו אל העמוד הנכון' }, { t: 'hold', at: '3.1.3', secs: 45, kinds: ['flap', 'spit', 'loop', 'noise', 'noise'], text: 'שמרו על הקלפי עד סוף הספירה' }] },
  { d: 3, title: 'המלך המזויף', at: 'arena3', pay: 320, steps: [say(['zero', 'בחרתי את עצמי. פה אחד.']), { t: 'boss', n: 3 }, say(['amit', 'גשר הדרום פתוח. לביאה מחכה.'])] },

  { d: 4, title: 'לוחית לא מוכרת', at: '4.2.0', pay: 140, steps: [say(['levia', 'כתובת לא ברשימה. עצרו!']), { t: 'evade', stars: 2, text: 'התחמקו מהפקחים' }, say(['levia', 'נהיגה טובה. הרשימות שלי השתגעו.'])] },
  { d: 4, title: 'משוריינים', at: '4.1.2', pay: 160, steps: [say(['levia', 'רחפנים כבדים. נגיחה עוזרת.']), { t: 'drones', at: '4.0.3', kinds: ['tank', 'tank', 'spit', 'noise', 'noise'], text: 'נטרלו את המשוריינים' }, { t: 'go', at: 'hub4', text: 'סעו אל חדר הרשימות' }] },
  { d: 4, title: 'מי עובר?', at: 'hub4', pay: 160, steps: [say(['levia', 'רשימה טובה עוצרת רק את מי שצריך.']), { t: 'lesson', id: 'l39' }] },
  { d: 4, title: 'מחסומים', at: '4.2.2', pay: 200, steps: [say(['levia', 'הלוחית שלכם היא כתובת המקור.']), { t: 'gates', n: 4, topics: ['acl'], text: 'עברו רק במחסום שמתיר אתכם' }, { t: 'evade', stars: 3, text: 'הפקחים התבלבלו שוב. התחמקו!' }] },
  { d: 4, title: 'משמרת לילה', at: 'phone4b', pay: 210, steps: [{ t: 'hold', at: '4.3.1', secs: 50, kinds: ['tank', 'spit', 'flap', 'loop', 'noise'], text: 'הגנו על שער הרשימות' }, { t: 'race', pts: ['4.4.1', '4.4.4', '4.2.4', '4.2.2', '4.0.2', '4.0.0'], time: 74, text: 'רוצו להפעיל את השערים' }] },
  { d: 4, title: 'החומה', at: 'arena4', pay: 380, steps: [say(['zero', 'deny any. בלי יוצא מן הכלל.']), { t: 'boss', n: 4 }, say(['levia', 'השער לנמל התעופה פתוח.'])] },

  { d: 5, title: 'מחוץ לעיר', at: '5.4.2', pay: 170, steps: [say(['rami', 'עם לוחית פרטית? לא תצאו מכאן.']), { t: 'evade', stars: 3, text: 'התחמקו מהפקחים' }, { t: 'go', at: 'hub5', text: 'סעו אל המגדל של נמל התעופה' }] },
  { d: 5, title: 'לוחית חדשה', at: 'hub5', pay: 180, steps: [say(['rami', 'NAT, חברים. כתובת אחת לכולם.']), { t: 'lesson', id: 'l40' }, say(['rami', 'המוסך שלי מחליף לוחיות. בכל אי.'])] },
  { d: 5, title: 'החלפה מהירה', at: '5.2.2', pay: 230, steps: [{ t: 'evade', stars: 4, text: 'היכנסו למוסך והחליפו לוחית', swap: true }, { t: 'gates', n: 4, topics: ['nat'], text: 'סעו אל המחשב שמחכה לתשובה' }, say(['rami', 'הטבלה זוכרת. בלי שורה, אין כניסה.'])] },
  { d: 5, title: 'הלילה הארוך', at: 'phone5a', pay: 260, steps: [say(['tamar', 'כל האיים מחוברים. הוא יודע.']), { t: 'gates', n: 4, topics: ['lpm', 'ad', 'acl', 'cost'], text: 'חברו את חמשת האיים', hard: 2 }, { t: 'drones', at: '5.3.2', kinds: ['tank', 'flap', 'flap', 'loop', 'spit', 'spit'], text: 'פנו את הדרך אל המסלול' }] },
  { d: 5, title: 'אפס', at: 'arena5', pay: 600, steps: [say(['zero', '0.0.0.0/0. אני מתאים לכולם.'], ['me', 'נכון. אבל תמיד אחרון.']), { t: 'boss', n: 5 }, { t: 'end' }] },
];
export const missionOf = (lesson: string): number => MISSIONS.findIndex((m) => m.steps.some((s) => s.t === 'lesson' && s.id === lesson));
export const BOSSES = [
  { name: '', topics: [] as Topic[], hp: 0 }, { name: 'הלולאה', topics: ['lpm'] as Topic[], hp: 540 }, { name: 'המנוף', topics: ['static', 'ad'] as Topic[], hp: 740 },
  { name: 'המלך המזויף', topics: ['dr', 'cost', 'nbr'] as Topic[], hp: 900 }, { name: 'החומה', topics: ['acl'] as Topic[], hp: 1080 }, { name: 'אפס', topics: ['lpm', 'nat', 'acl', 'dr'] as Topic[], hp: 1450 },
];
