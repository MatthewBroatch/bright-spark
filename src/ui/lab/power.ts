/** The rules behind the breaker, ring, sizing and water benches. No drawing in here; the sums live in shared/lab.ts. */
import { CARRIES, MAINS, ampsFrom, ringAmps, sizeUp, staysDry, type Sized } from '../../shared/lab';
import type { Csa, LabStep, LoadSpec, Water } from '../../shared/types';
import { clamp, tidy } from './logic';

type Of<K extends LabStep['kind']> = Extract<LabStep, { kind: K }>;

// ── one breaker
export type LeverAt = 'on' | 'off' | 'tripped';
/** What a push does. A tripped one won't hold until it's been right down. */
export function shove(at: LeverAt, way: 'up' | 'down'): LeverAt | 'wont-hold' {
  if (way === 'down') return 'off';
  return at === 'tripped' ? 'wont-hold' : 'on';
}
/** What to look at, in the order you'd read it. */
export const READS: Record<LeverAt, { lever: string; flag: string }> = { on: { lever: 'Up. It says ON', flag: 'Red flag' }, off: { lever: 'Down. It says OFF', flag: 'Green flag' }, tripped: { lever: 'Halfway. No word', flag: 'Green flag' } };
export const overloads = (s: Of<'breaker'>) => ampsFrom(s.load.watts + s.extra.watts, MAINS) > s.rating;

// ── a ring of sockets
export const loadAmps = (loads: LoadSpec[], on: boolean[]) => loads.map((l, i) => (on[i] ? ampsFrom(l.watts, MAINS) : 0));
/** Amps in every length. `gap` null = joined all the way round. */
export const lengths = (loads: LoadSpec[], on: boolean[], gap: number | null) => ringAmps(loadAmps(loads, on), gap);
/** Which lengths are fed from the far end. Going out, a length carries its socket's share and all that's beyond; once it can't cover its own socket, the rest comes the other way. */
export function runsHome(amps: number[], loads: number[], gap: number | null): boolean[] {
  if (gap !== null) return amps.map((_, i) => i > gap);
  let back = false; return amps.map((_, i) => { if (i && !back && amps[i - 1] < loads[i - 1]) back = true; return back; });
}
/** Where a cable's heat is heading: 0 cool, 1 as hot as we draw it. Only past what it carries. */
export const heatOf = (amps: number, csa: Csa) => { const c = CARRIES[csa] ?? 0; return amps <= c + 1e-6 ? 0 : clamp(0.55 + (amps / c - 1) * 1.5, 0, 1); };
export const warmTo = (h: number, goal: number, dt: number) => h + (goal - h) * (1 - Math.exp(-dt / (goal > h ? 1 : 0.8)));

// ── load, breaker, cable
/** What a fault pulls that the breaker would sit and watch. */
export const faultAmps = (breaker: number) => breaker;
export function sizedWords(watts: number, breaker: number, cable: Csa): { is: Sized; say: string } {
  const is = sizeUp(watts, breaker, cable), a = tidy(ampsFrom(watts, MAINS)), c = CARRIES[cable] ?? 0;
  return { is, say: is === 'trips' ? ampsFrom(watts, MAINS) > breaker * 1.1 ? `Click. It wants **${a} amps** and that breaker’s a ${breaker}. It’ll never hold.` : `It wants **${a} amps** and that breaker’s a ${breaker}. Only just over, but over’s over. It’ll let you down one day.`
    : is === 'cooks' ? `**${a} amps** in a cable that carries ${c}. The breaker’s a ${breaker}, so it’s happy to let it cook.`
      : is === 'unguarded' ? `It runs. But say something breaks, and it pulls ${faultAmps(breaker)} amps. The breaker allows that. **The cable only carries ${c}, so it slowly cooks.**` : '' };
}

/** Every wrong pick is worth seeing once: Mo often asks for it. Making the same one twice is a miss. */
export const repeated = (seen: string[], breaker: number, cable: number) => seen.includes(`${breaker}/${cable}`);

// ── water
export const WATER: Record<Water, { name: string; said: string }> = { drips: { name: 'Drips', said: 'drips' }, splash: { name: 'Splash', said: 'a splash' }, jet: { name: 'Jet', said: 'a jet' }, under: { name: 'Under water', said: 'a dunking' } };
/** "Bathroom light, IPX4" → "Bathroom light" */
export const plainName = (s: string) => s.split(',')[0];
export const nextSplash = (s: Of<'splash'>, done: number[]) => s.tries.findIndex((_, i) => !done.includes(i));
export function splashOn(s: Of<'splash'>, fitting: string, water: Water): { dry: boolean; try: number; say: string } {
  const f = s.fittings.find(x => x.id === fitting)!, dry = staysDry(f.ip, water), n = s.tries.findIndex(t => t.fitting === fitting && t.water === water);
  return { dry, try: n, say: n >= 0 ? s.tries[n].say : dry ? 'Shrugged that off.' : 'It wasn’t made for that much water.' };
}
