import { create } from 'zustand';
import { content } from '../../content';
import type { Level } from '../../shared/types';
import { freshSave, loadSave, writeSave, type SaveData, type Settings } from './save';
import { campaign } from './progress';
import { sound } from '../audio/sound';

export type Screen =
  | { at: 'title' } | { at: 'street' } | { at: 'job'; level: Level; key: number }
  | { at: 'codex'; entry?: string; back?: Screen } | { at: 'quiz' } | { at: 'shed' } | { at: 'van' } | { at: 'settings'; back?: Screen } | { at: 'finale' };

interface GameState {
  screen: Screen;
  save: SaveData;
  storageOk: boolean;
  /** address that has just been lit, so the street can make a fuss of it */
  justLit: string | null;
  /** The job that did it. */
  litBy: string | null;
  /** bangs since the player last looked at the street: the neighbours will have heard */
  gossip: number;
  go(s: Screen): void;
  play(level: Level): void;
  patch(p: Partial<SaveData>): void;
  setting(p: Partial<Settings>): void;
  finish(level: Level, stars: 1 | 2 | 3, pay: number): number;
  countBang(n?: number): void;
  countShock(): void;
  clearLit(): void;
  reset(): void;
}

let keySeq = 1;
export const useGame = create<GameState>((set, get) => {
  const commit = (save: SaveData) => { const ok = writeSave(save); set({ save, storageOk: ok }); };
  return {
    screen: { at: 'title' }, save: loadSave(), storageOk: true, justLit: null, litBy: null, gossip: 0,
    go: screen => { sound.tick(); set({ screen }); },
    play: level => set({ screen: { at: 'job', level, key: keySeq++ } }),
    patch: p => commit({ ...get().save, ...p }),
    setting: p => { const s = get().save; commit({ ...s, settings: { ...s.settings, ...p } }); sound.configure(get().save.settings); },
    finish: (level, stars, pay) => {
      const s = get().save, was = s.levels[level.id];
      const extra = Math.max(0, pay - (was?.paid ?? 0));
      commit({ ...s, money: s.money + extra, levels: { ...s.levels, [level.id]: { stars: Math.max(stars, was?.stars ?? 0) as 1 | 2 | 3, paid: Math.max(pay, was?.paid ?? 0) } } });
      if (!was?.stars) set({ justLit: level.address, litBy: level.id });
      return extra;
    },
    countBang: (n = 1) => { const s = get().save; commit({ ...s, bangs: s.bangs + n }); set({ gossip: get().gossip + n }); },
    countShock: () => { const s = get().save; commit({ ...s, shocks: s.shocks + 1 }); },
    clearLit: () => set({ justLit: null, litBy: null, gossip: 0 }),
    reset: () => { const keep = get().save.settings; commit({ ...freshSave(), settings: keep }); },
  };
});
sound.configure(useGame.getState().save.settings);

export const jobs = campaign(content);
export const finalJob = jobs[jobs.length - 1];
/** Whoever runs the firm does the talking on site. */
export const boss = content.characters.find(c => c.id === 'mo') ?? content.characters[0];

const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
export function reducedMotion(): boolean {
  const m = useGame.getState().save.settings.motion;
  return m === 'reduce' || (m === 'auto' && !!mq?.matches);
}
export function useReducedMotion(): boolean {
  const m = useGame(s => s.save.settings.motion);
  return m === 'reduce' || (m === 'auto' && !!mq?.matches);
}
export const hasUpgrade = (id: string) => useGame.getState().save.upgrades.includes(id);
