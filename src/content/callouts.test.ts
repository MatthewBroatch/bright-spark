import { describe, expect, it } from 'vitest';
import { callouts, engine } from '../engine';
import { checkCallOut } from '../engine/check-callout';
import type { Instrument } from '../shared/types';
import { content } from './index';

const { cases } = content.callouts!, find = (id: string) => cases.find(c => c.id === id)!;
const V = 'voltage-indicator', C = 'continuity', I = 'insulation';
const LIT = /^2[23]\d V$/, DARK = /^0(\.\d)? V$/, OL = /^OL$/, JOINED = /^0\.\d\d Ω$/, THOUSANDS = /^\d+(\.\d+)? kΩ$/, TOUCHING = /^0\.0\d MΩ$/;
type Claim = [string, string, Instrument, string, string, RegExp, Record<string, boolean>?];

/** Every reading a story says gave it away, taken for real. `set` = switches the story says are off (or on). */
const claims: Claim[] = [
  ['half-dead', 'blue', V, 'fcu.IN.L', 'fcu.E', LIT], ['half-dead', 'blue', V, 'fcu.IN.L', 'fcu.IN.N', DARK],
  ['half-dead', 'fuse', V, 'fcu.IN.L', 'fcu.IN.N', LIT], ['half-dead', 'fuse', V, 'fcu.OUT.L', 'fcu.OUT.N', DARK],
  ['half-dead', 'fuse', C, 'fcu.IN.L', 'fcu.OUT.L', OL, { s3: false, s4: false }], ['half-dead', 'fuse', C, 'fcu.IN.N', 'fcu.OUT.N', JOINED],
  ['half-dead', 'switch', C, 'fcu.IN.L', 'fcu.OUT.L', OL], ['half-dead', 'switch', C, 'fcu.IN.N', 'fcu.OUT.N', OL],
  ['half-dead', 'brown', V, 'fcu.OUT.L', 'fcu.E', LIT], ['half-dead', 'brown', V, 's3.L', 's3.E', DARK],
  ['half-dead', 'brown', C, 'fcu.OUT.L', 's3.L', OL, { s3: false, s4: false }], ['half-dead', 'brown', C, 's3.L', 's4.L', JOINED],
  ['half-dead', 'screw', C, 'fcu.OUT.L', 's3.L', THOUSANDS, { s3: false, s4: false }], ['half-dead', 'screw', C, 's3.L', 's4.L', THOUSANDS, { s3: false, s4: false }],
  ['kitchen-trips', 'nail', I, 's1.N', 's1.E', TOUCHING, { cu: false }], ['kitchen-trips', 'neutral', I, 's1.N', 's1.E', /^\d{3}(\.\d+)? MΩ$/, { cu: false }],
  ['daft-light', 'screw', C, 'sw1.L1', 'sw2.L1', THOUSANDS], ['daft-light', 'black', C, 'sw1.L2', 'sw2.L2', OL], ['daft-light', 'black', C, 'sw1.L1', 'sw2.L1', JOINED],
  ['daft-light', 'black', V, 'sw1.L2', 'sw1.E', LIT, { sw1: true }], ['daft-light', 'black', V, 'sw2.L2', 'sw2.E', DARK, { sw1: true }],
  ['daft-light', 'bottom', V, 'sw1.L1', 'sw1.E', LIT, { sw1: true }], ['daft-light', 'bottom', V, 'sw1.L1', 'sw1.E', LIT, { sw1: false }],
  ['one-room-dark', 'bulb', V, 'r2.SL', 'r2.N', LIT], ['one-room-dark', 'blue', V, 'r2.LOOP', 'r2.E', LIT], ['one-room-dark', 'blue', V, 'r2.LOOP', 'r2.N', DARK],
  ['one-room-dark', 'screw', C, 'r1.LOOP', 'r2.LOOP', THOUSANDS], ['one-room-dark', 'screw', C, 'r2.LOOP', 's2.COM', THOUSANDS],
  ['one-room-dark', 'return', V, 's2.L1', 's2.E', LIT], ['one-room-dark', 'return', V, 'r2.SL', 'r2.E', DARK], ['one-room-dark', 'return', C, 'r2.SL', 's2.L1', OL, { s2: false }],
  ['one-room-dark', 'plate', V, 's2.E', 'r2.E', LIT],
  ['cold-boiler', 'fuse', V, 'fcu.IN.L', 'fcu.IN.N', LIT], ['cold-boiler', 'fuse', V, 'fcu.OUT.L', 'fcu.OUT.N', DARK], ['cold-boiler', 'fuse', C, 'fcu.OUT.L', 'fcu.OUT.N', /^4\d\d Ω$/],
  ['cold-boiler', 'pump', C, 'fcu.OUT.L', 'fcu.OUT.N', JOINED], ['cold-boiler', 'blue', V, 'fcu.IN.L', 'fcu.E', LIT], ['cold-boiler', 'blue', V, 'fcu.IN.L', 'fcu.IN.N', DARK],
  ['cold-boiler', 'screw', C, 'sock.L', 'fcu.IN.L', THOUSANDS], ['cold-boiler', 'flex', V, 'fcu.OUT.L', 'fcu.E', LIT], ['cold-boiler', 'flex', V, 'boiler.L', 'boiler.E', DARK], ['cold-boiler', 'flex', C, 'fcu.OUT.L', 'boiler.L', OL, { fcu: false }],
  ['dead-shower', 'shower', V, 'shower.L', 'shower.N', LIT], ['dead-shower', 'shower', C, 'shower.L', 'shower.N', OL],
  ['dead-shower', 'isolator', V, 'iso.IN.L', 'iso.IN.N', LIT], ['dead-shower', 'isolator', V, 'iso.OUT.L', 'iso.OUT.N', DARK], ['dead-shower', 'isolator', C, 'iso.IN.L', 'iso.OUT.L', OL], ['dead-shower', 'isolator', C, 'iso.IN.N', 'iso.OUT.N', OL],
  ['dead-shower', 'screw', C, 'iso.OUT.L', 'shower.L', THOUSANDS], ['dead-shower', 'blue', V, 'iso.IN.L', 'iso.E', LIT], ['dead-shower', 'blue', V, 'iso.IN.L', 'iso.IN.N', DARK],
  ['dead-shower', 'damp', I, 'iso.OUT.L', 'iso.E', TOUCHING],
];
/** What the kitchen does with each thing tried by itself: which breakers drop. */
const kitchen: Array<[string, string, string]> = [['kettle', '', 'W1'], ['toaster', 'W1', ''], ['nail', 'W1', 'W1'], ['neutral', 'W1', 'W1'], ['breaker', '', 'W1']];

const found = (id: string, cause: string, set: Record<string, boolean> = {}, dead = false) => {
  const inst = engine.createInstallation(callouts.level(find(id), cause));
  for (const [d, on] of Object.entries(set)) inst.devices[d].state.on = on;
  if (dead) inst.devices.cu.state.ways.W1 = { on: false, locked: true };
  return inst;
};

describe('call-outs', () => {
  it.each(cases.map(c => [c.id, c] as const))('%s is fair', (_, c) => expect(checkCallOut(c)).toEqual([]), 60_000);
  it.each(claims)('%s, %s: the story’s %s reading from %s to %s is what you’d get', (id, cause, ins, a, b, want, set) => {
    const r = engine.measure(engine.solve(found(id, cause, set, ins !== V)).settled, ins, a, b);
    expect(r.hazard).toBeFalsy(); expect(r.display).toMatch(want);
  });
  it('every suspect has a reading, or a trip, behind the story', () => expect(cases.flatMap(c => c.causes.map(x => `${c.id}/${x.id}`)).filter(k => !claims.some(([c, x]) => k === `${c}/${x}`) && !k.startsWith('kitchen') && !/daft-light\/(top|block)/.test(k))).toEqual([]));
  it.each(kitchen)('kitchen, %s: toaster alone trips “%s”, kettle alone trips “%s”, and nothing bangs', (cause, toaster, kettle) => {
    for (const [sock, want] of [['s1', toaster], ['s2', kettle]]) {
      const s = engine.solve(found('kitchen-trips', cause, { [sock]: true }));
      expect(s.events.filter(e => e.kind === 'bang' || e.kind === 'fuse-blown')).toEqual([]);
      expect(Object.entries(s.settled.devices.cu.state.ways).filter(([, w]) => w.tripped).map(([w]) => w).join(' '), sock).toBe(want);
    }
  });
  it('a seized pump takes the fuse with it, and a new fuse goes the same way', () => {
    const s = engine.solve(found('cold-boiler', 'pump')); expect(s.settled.devices.fcu.state.blown).toBe(true);
    const again = engine.solve(callouts.mend(find('cold-boiler'), s.settled, 'fuse')); expect(again.settled.devices.fcu.state.blown).toBe(true);
  });
  it('a customer’s extra clue is there for some suspects, not all', () => { for (const c of cases) { const n = c.causes.filter(x => x.says).length; expect(n, c.id).toBeGreaterThanOrEqual(2); expect(n, c.id).toBeLessThan(c.causes.length); } });
});
