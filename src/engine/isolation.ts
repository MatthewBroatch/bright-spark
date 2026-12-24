import type { Action, Installation, IsolationReport, WiringLevel } from '../shared/types';
import { build } from './circuit';
import { createInstallation } from './installation';
import { isEarthColour } from './tables';

type StepId = IsolationReport['steps'][number]['id'];
const ORDER: StepId[] = ['off', 'lock', 'prove-before', 'dead-ln', 'dead-le', 'dead-ne', 'prove-after'];
/** Anything under this counts as a dead reading. */
const DEAD_VOLTS = 12;

function role(ref: string, inst: Installation): 'L' | 'N' | 'E' {
  if (ref.includes(':')) {
    const [cable, , core] = ref.split(':');
    const colour = inst.cables[cable]?.spec.cores.find(c => c.id === core)?.colour ?? '';
    return isEarthColour(colour) ? 'E' : colour === 'blue' || colour === 'old-black' || colour === 'bench-black' ? 'N' : 'L';
  }
  const last = ref.slice(ref.lastIndexOf('.') + 1);
  return last === 'N' || last === 'E' ? last : 'L';
}

/** Everything the player can point at that belongs to a device or cable: "sock.L" → sock, "feed:1:L" → feed. */
const ownerOf = (ref: string) => ref.split(/[.:]/)[0];

/** Which breakers feed which devices and cables, as the job starts. */
function feeds(inst: Installation): Map<string, Set<string>> {
  const c = build(inst, { powered: false, originLinked: false, loads: false, waysOpen: true });
  const group = c.net.groups(5);
  const out = new Map<string, Set<string>>();
  for (const { spec } of Object.values(inst.devices)) {
    for (const w of spec.props?.ways ?? []) {
      const line = c.net.index.get(`${spec.id}.${w.id}.L`);
      if (line === undefined) continue;
      c.net.names.forEach((name, i) => {
        if (group[i] !== group[line] || name.includes('~')) return;
        const owner = ownerOf(name);
        if (owner === spec.id) return;
        (out.get(owner) ?? out.set(owner, new Set()).get(owner)!).add(`${spec.id}.${w.id}`);
      });
    }
  }
  return out;
}

export function isolation(level: WiringLevel, log: Action[]): IsolationReport {
  const inst = createInstallation(level);
  // Switches closed, so a light behind its switch still counts as part of the circuit.
  for (const d of Object.values(inst.devices)) d.state.on = true;
  const fed = feeds(inst);
  const start = createInstallation(level);

  const firstTouch = log.findIndex(a => a.t === 'touch');
  const before = firstTouch < 0 ? log : log.slice(0, firstTouch);
  const circuitOf = (ref: string): Set<string> | undefined => {
    const direct = fed.get(ownerOf(ref));
    if (direct) return direct;
    // A loose core or wire: go by what it was landed on when the job began.
    const wire = start.wires[ref];
    return wire && (fed.get(ownerOf(wire.from)) ?? fed.get(ownerOf(wire.to)));
  };

  const judge = (key: string | null): Set<StepId> => {
    const done = new Set<StepId>();
    const [device, way] = key ? [key.slice(0, key.indexOf('.')), key.slice(key.indexOf('.') + 1)] : ['', ''];
    const state = start.devices[device]?.state;
    let mainOff = state ? !state.on : false;
    let wayOff = state ? !state.ways[way]?.on || !!state.ways[way]?.locked : false;
    let locked = !!state?.ways[way]?.locked;
    const refresh = () => {
      if (mainOff || wayOff) { done.add('off'); if (locked) done.add('lock'); }
      else { locked = false; for (const s of ORDER) if (s !== 'prove-before') done.delete(s); }
    };
    refresh();
    for (const a of before) {
      if (a.t === 'main' && a.device === device) { mainOff = !a.on; refresh(); }
      else if (a.t === 'way' && a.device === device && a.way === way) { wayOff = !a.on; if (a.on) locked = false; refresh(); }
      else if (a.t === 'power-on') { if (!locked) { mainOff = wayOff = false; } refresh(); }
      else if (a.t === 'lock' && a.device === device && (a.way === way || a.way === 'main')) {
        if (!done.has('off')) continue;       // you can't padlock a breaker that is still on
        locked = true;
        if (a.way === way) wayOff = true;
        refresh();
      } else if (a.t === 'prove') {
        if (done.has('dead-ln') && done.has('dead-le') && done.has('dead-ne')) done.add('prove-after');
        else done.add('prove-before');
      } else if (a.t === 'measure' && a.instrument === 'voltage-indicator') {
        if (!done.has('lock') || !done.has('prove-before') || a.value === null || Math.abs(a.value) >= DEAD_VOLTS) continue;
        // Testing a different circuit proves nothing about this one.
        const circuits = [circuitOf(a.a), circuitOf(a.b)];
        if (key && circuits.some(c => c && !c.has(key))) continue;
        const pair = [role(a.a, inst), role(a.b, inst)].sort().join('');
        if (pair === 'LN') done.add('dead-ln');
        if (pair === 'EL') done.add('dead-le');
        if (pair === 'EN') done.add('dead-ne');
      }
    }
    return done;
  };

  // Judge the circuits actually worked on. Before any work starts, report on whichever is furthest along.
  const touched = new Set<string>();
  for (const a of log) if (a.t === 'touch') for (const w of circuitOf(a.ref) ?? []) touched.add(w);
  const all = Object.values(start.devices).flatMap(d => (d.spec.props?.ways ?? []).filter(w => w.kind !== 'spare').map(w => `${d.spec.id}.${w.id}`));
  let steps: Set<StepId>;
  if (touched.size) {
    const each = [...touched].map(judge);
    steps = new Set(ORDER.filter(s => each.every(e => e.has(s))));
  } else {
    steps = (all.length ? all.map(judge) : [judge(null)]).reduce((a, b) => (b.size > a.size ? b : a));
  }
  return { complete: ORDER.every(s => steps.has(s)), steps: ORDER.map(id => ({ id, done: steps.has(id) })) };
}
