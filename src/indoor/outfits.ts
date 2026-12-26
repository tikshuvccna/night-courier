/** Clothes from the wardrobe shop. Only the look changes, nothing is stronger. */
import { HERO, person, type Look, type Person } from '../world/people';
export interface Outfit { n: string; d: string; price: number; look: Partial<Look> }
export const OUTFITS: Record<string, Outfit> = {
  '': { n: 'מדי שליח', d: 'הלבוש המקורי', price: 0, look: {} },
  night: { n: 'שליח לילה', d: 'שחור וטורקיז', price: 80, look: { wear: 'hoodie', top: '#1f2438', top2: '#3ff0d0', legs: '#161a2a', shoe: '#3f8fd6', hatCol: '#3ff0d0' } },
  sport: { n: 'קבוצת הביט', d: 'אדום של אוהדים', price: 80, look: { wear: 'shirt', top: '#e8493f', top2: '#f4f7ff', legs: '#f4f7ff', shoe: '#e8493f', hatCol: '#f4f7ff' } },
  tech: { n: 'טכנאי רשת', d: 'אפוד וקסדה', price: 120, look: { wear: 'vest', top: '#ffd23d', top2: '#ff7a3a', legs: '#2f3b63', hat: 'hard', hatCol: '#f4f7ff', bag: 'side' } },
  forest: { n: 'מטיילת הגבעות', d: 'ירוק של IPv6', price: 120, look: { wear: 'jacket', top: '#3f8f5a', top2: '#c8ff9a', legs: '#5a4a3f', shoe: '#5a3b28', hat: 'beanie', hatCol: '#c8ff9a', bag: 'school' } },
  captain: { n: 'צוות הים', d: 'מעיל וכובע קפטן', price: 180, look: { wear: 'coat', top: '#24407e', top2: '#ffd23d', legs: '#f4f7ff', shoe: '#2a2c3a', hat: 'captain', hatCol: '#f4f7ff' } },
  neon: { n: 'כוכב הארקייד', d: 'ורוד בוהק ואוזניות', price: 220, look: { wear: 'hoodie', top: '#ff4fd8', top2: '#5fe0ff', legs: '#3a1f6b', shoe: '#5fe0ff', hat: '', phones: true, glasses: true } },
  gold: { n: 'מלך הצומת', d: 'זהב מכף רגל ועד ראש', price: 600, look: { wear: 'coat', top: '#f2b632', top2: '#fff3b0', legs: '#6b4a14', shoe: '#ffd23d', hat: 'cap', hatCol: '#ffd23d', glasses: true } },
};
export const dress = (look: 0 | 1, outfit: string): Person => person({ ...HERO[look], ...(OUTFITS[outfit] ?? OUTFITS['']).look }, 1.22, true);
