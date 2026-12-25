/** What the player has done on call-outs, kept apart from the campaign, and how the next call is picked. */
import type { CallOut } from '../../shared/types';

export interface CallsRecord {
  /** Mo's bench, before the first call. Null until it's done. */
  bench: { stars: 1 | 2 | 3; paid: number } | null;
  /** "case/cause" → best stars and how many times. */
  found: Record<string, { stars: 1 | 2 | 3; times: number }>;
  /** "case/cause" of the last call answered, finished or not. */
  last: string | null;
}
export const freshCalls = (): CallsRecord => ({ bench: null, found: {}, last: null });
export const caseKey = (call: string, cause: string) => `${call}/${cause}`;

const whole = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : lo);
const obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : null);
/** Accept anything. A save from before call-outs has none of this, and that's fine. */
export function sanitiseCalls(raw: unknown): CallsRecord {
  const r = obj(raw), out = freshCalls(); if (!r) return out;
  const b = obj(r.bench); if (b) out.bench = { stars: whole(b.stars, 1, 3) as 1 | 2 | 3, paid: whole(b.paid, 0, 1e6) };
  for (const [k, v] of Object.entries(obj(r.found) ?? {})) { const q = obj(v); if (q && /^[^/]+\/[^/]+$/.test(k)) out.found[k] = { stars: whole(q.stars, 1, 3) as 1 | 2 | 3, times: whole(q.times, 1, 1e6) }; }
  if (typeof r.last === 'string') out.last = r.last;
  return out;
}

/** How many times likelier a fault not in the casebook yet is than one that is. */
const FRESH = 8;
/** Who rings next, and what's really wrong. Never the last fault again, and a different customer if there is one. */
export function pickCall(cases: CallOut[], r: Pick<CallsRecord, 'found' | 'last'>, rand: () => number = Math.random): { call: CallOut; guilty: string } | null {
  const all = cases.flatMap(call => call.causes.map(c => ({ call, guilty: c.id, key: caseKey(call.id, c.id) }))); if (!all.length) return null;
  const was = r.last?.split('/')[0], others = all.filter(x => x.call.id !== was), pool = others.length ? others : all.length > 1 ? all.filter(x => x.key !== r.last) : all;
  const weigh = pool.map(x => (r.found[x.key] ? 1 : FRESH)); let at = rand() * weigh.reduce((a, b) => a + b, 0);
  const hit = pool[Math.max(0, weigh.findIndex(w => (at -= w) < 0))]; return { call: hit.call, guilty: hit.guilty };
}
/** Only faults that still exist count, in case one is ever renamed. */
export const tally = (cases: CallOut[], r: CallsRecord) => ({ found: cases.reduce((n, c) => n + c.causes.filter(x => r.found[caseKey(c.id, x.id)]).length, 0), of: cases.reduce((n, c) => n + c.causes.length, 0) });
