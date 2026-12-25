import type { GameContent, Level } from '../../shared/types';
import type { SaveData } from './save';

/** Jobs in campaign order: chapter by chapter, then anything no chapter mentions. */
export function campaign(c: GameContent): Level[] {
  const byId = new Map(c.levels.map(l => [l.id, l]));
  const out: Level[] = [];
  for (const ch of c.chapters) for (const id of ch.levels) { const l = byId.get(id); if (l) { out.push(l); byId.delete(id); } }
  return [...out, ...byId.values()];
}
export const isDone = (s: SaveData, id: string) => (s.levels[id]?.stars ?? 0) > 0;
/** The first job not finished yet, or undefined when the street is done. */
export const nextJob = (c: GameContent, s: SaveData) => campaign(c).find(l => !isDone(s, l.id));
/**
 * Open = everything up to one past the furthest job finished. A job slotted in behind the player's back
 * opens straight away, and nothing they had already reached gets locked again.
 */
export function isOpen(c: GameContent, s: SaveData, id: string): boolean {
  const all = campaign(c), i = all.findIndex(l => l.id === id); let far = -1;
  all.forEach((l, n) => { if (isDone(s, l.id)) far = n; });
  return isDone(s, id) || (i >= 0 && i <= far + 1);
}

export interface Tally { requiredPass: boolean; clean: boolean; optionalPass: boolean }
/** 1 = works and safe. 2 = and no bangs, shocks or hints. 3 = and the neat extras. */
export function starsFor(t: Tally): 0 | 1 | 2 | 3 {
  if (!t.requiredPass) return 0;
  if (!t.clean) return 1;
  return t.optionalPass ? 3 : 2;
}
export const payFor = (pay: number, stars: number, hints = 0) =>
  stars === 0 ? 0 : Math.max(5, Math.round(pay * [0, 0.6, 0.8, 1][stars]) - Math.min(hints, 4) * 2);

const norm = (a: string) => a.toLowerCase().replace(/^no\.?\s*/, 'no ').trim();
export const sameAddress = (a: string, b: string) => norm(a) === norm(b);
/** How many jobs are finished at an address. One is enough to have its lights on, and a second visit never puts them out. */
export const doneAt = (levels: Level[], s: SaveData, address: string, except?: string) => levels.filter(l => l.id !== except && sameAddress(l.address, address) && isDone(s, l.id)).length;
