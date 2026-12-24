/** One installation under judgement: every switch position is solved once and remembered. */
import type { Action, Installation, Positions, SimEvent, WiringLevel } from '../shared/types';
import { build, isMultiway, type BuildOptions, type Circuit } from './circuit';
import { cloneInstallation } from './installation';
import { deviceResults, settle, type Settled } from './solve';

export const GOOD_JOINT = 5;                 // ohms: above this a "connection" isn't one
const TROUBLE: SimEvent['kind'][] = ['mcb-trip', 'rcd-trip', 'fuse-blown', 'main-fuse-blown', 'bang', 'bulb-blown'];
export const UNPOWERED: BuildOptions = { powered: false, originLinked: false, loads: false };

export interface Run extends Settled { trouble: boolean; working: Set<string>; level: (id: string) => number }

export class Judge {
  private runs = new Map<string, Run>();
  private multiways: string[];
  constructor(readonly level: WiringLevel, readonly inst: Installation, readonly log: Action[]) {
    this.multiways = Object.values(inst.devices).filter(d => isMultiway(d.spec.type)).map(d => d.spec.id);
  }

  /** The player's wiring with everything switched on, padlocks off, trips reset, then `set` applied. */
  positioned(set: Positions): Installation {
    const inst = cloneInstallation(this.inst);
    for (const { spec, state } of Object.values(inst.devices)) {
      state.on = true;
      state.boardRcdTripped = false;
      state.blown = state.blown && spec.state?.blown === true;     // blown today: judge the wiring, not the bang
      for (const w of Object.keys(state.ways)) state.ways[w] = { on: true };
    }
    for (const [ref, on] of Object.entries(set)) {
      const device = inst.devices[ref];
      const dot = ref.indexOf('.');
      if (device) device.state.on = on;
      else if (dot > 0) {
        const way = inst.devices[ref.slice(0, dot)]?.state.ways[ref.slice(dot + 1)];
        if (way) way.on = on;
      }
    }
    return inst;
  }

  run(set: Positions = {}): Run {
    const key = JSON.stringify(Object.entries(set).sort());
    let run = this.runs.get(key);
    if (!run) {
      const s = settle(this.positioned(set));
      const results = deviceResults(s.circuit, s.v, s.settled);
      const batteryShort = s.circuit.batteries.some(b => Math.abs(s.circuit.net.amps(s.v, b.branch)) > 20);
      run = {
        ...s,
        trouble: batteryShort || s.events.some(e => TROUBLE.includes(e.kind)),
        working: new Set(Object.keys(results).filter(id => results[id].working)),
        level: id => results[id]?.level ?? 0,
      };
      this.runs.set(key, run);
    }
    return run;
  }

  /** Every combination of the named switches (capped, since each one is a full solve). */
  combos(ids: string[]): Positions[] {
    const few = ids.slice(0, 6);
    return Array.from({ length: 1 << few.length }, (_, bits) => Object.fromEntries(few.map((id, i) => [id, !((bits >> i) & 1)])));
  }

  /** "Everything on" has several versions once two-way switches are involved. */
  everythingOn(except: string[] = []): Positions[] { return this.combos(this.multiways.filter(id => !except.includes(id))); }

  busiest(): Positions {
    return this.everythingOn().reduce((a, b) => (this.run(b).working.size > this.run(a).working.size ? b : a));
  }

  passive(set: Positions, options: BuildOptions = {}): { c: Circuit; group: Int32Array; same: (a: string | number, b: string | number) => boolean } {
    const c = build(this.positioned(set), { ...UNPOWERED, ...options });
    const group = c.net.groups(GOOD_JOINT);
    const id = (x: string | number) => (typeof x === 'number' ? x : c.net.index.get(x));
    return {
      c, group,
      same: (a, b) => {
        const [i, j] = [id(a), id(b)];
        return i !== undefined && j !== undefined && group[i] === group[j];
      },
    };
  }
}
