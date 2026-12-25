/** Player progress. Versioned, defensive: broken or missing storage must never stop play. */
import { freshCalls, sanitiseCalls, type CallsRecord } from './calls';

export const SAVE_KEY = 'bright-spark';
export const SAVE_VERSION = 1;

export interface LevelRecord { stars: 0 | 1 | 2 | 3; paid: number }
export interface Settings {
  volume: number;            // 0..1
  muted: boolean;
  ambience: boolean;
  motion: 'auto' | 'reduce' | 'full';
  wireLetters: boolean;
  wirePatterns: boolean;
}
export interface SaveData {
  version: number;
  levels: Record<string, LevelRecord>;
  bangs: number;
  shocks: number;
  money: number;
  upgrades: string[];
  livery: string;
  codexRead: string[];
  quizBest: number;
  finaleSeen: boolean;
  shed: string | null;       // JSON of the shed bench
  /** Call-outs, kept out of `levels` so the campaign's stars, next job and lights never move. */
  calls: CallsRecord;
  settings: Settings;
}

export const freshSave = (): SaveData => ({
  version: SAVE_VERSION, levels: {}, bangs: 0, shocks: 0, money: 0, upgrades: [], livery: 'ink',
  codexRead: [], quizBest: 0, finaleSeen: false, shed: null, calls: freshCalls(),
  settings: { volume: 0.7, muted: false, ambience: true, motion: 'auto', wireLetters: false, wirePatterns: false },
});

const num = (v: unknown, d: number, lo = 0, hi = 1e9) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);

/** Accept anything, return something valid. Unknown or damaged fields fall back one by one. */
export function sanitise(raw: unknown): SaveData {
  const f = freshSave();
  if (!raw || typeof raw !== 'object') return f;
  const r = raw as Record<string, unknown>;
  const levels: SaveData['levels'] = {};
  if (r.levels && typeof r.levels === 'object') {
    for (const [id, v] of Object.entries(r.levels as Record<string, unknown>)) {
      if (!v || typeof v !== 'object') continue;
      const q = v as Record<string, unknown>;
      levels[id] = { stars: Math.round(num(q.stars, 0, 0, 3)) as LevelRecord['stars'], paid: num(q.paid, 0) };
    }
  }
  const s = (r.settings && typeof r.settings === 'object' ? r.settings : {}) as Record<string, unknown>;
  return {
    version: SAVE_VERSION, levels,
    bangs: Math.round(num(r.bangs, 0)), shocks: Math.round(num(r.shocks, 0)), money: Math.round(num(r.money, 0)),
    upgrades: strs(r.upgrades), livery: typeof r.livery === 'string' ? r.livery : f.livery,
    codexRead: strs(r.codexRead), quizBest: Math.round(num(r.quizBest, 0)), finaleSeen: bool(r.finaleSeen, false),
    shed: typeof r.shed === 'string' ? r.shed : null, calls: sanitiseCalls(r.calls),
    settings: {
      volume: num(s.volume, f.settings.volume, 0, 1), muted: bool(s.muted, false), ambience: bool(s.ambience, true),
      motion: s.motion === 'reduce' || s.motion === 'full' ? s.motion : 'auto',
      wireLetters: bool(s.wireLetters, false), wirePatterns: bool(s.wirePatterns, false),
    },
  };
}

export function loadSave(): SaveData {
  try {
    const t = globalThis.localStorage?.getItem(SAVE_KEY);
    return t ? sanitise(JSON.parse(t)) : freshSave();
  } catch { return freshSave(); }
}
export function writeSave(d: SaveData): boolean {
  try { globalThis.localStorage.setItem(SAVE_KEY, JSON.stringify(d)); return true; } catch { return false; }
}
