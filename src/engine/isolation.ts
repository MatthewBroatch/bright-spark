import type { Action, Installation, IsolationReport, WiringLevel } from '../shared/types';
import { build } from './circuit';
import { createInstallation } from './installation';
import { isEarthColour } from './tables';
import { soundVersion } from './trouble';

type StepId = IsolationReport['steps'][number]['id'];
const ORDER: StepId[] = ['off', 'lock', 'prove-before', 'dead-ln', 'dead-le', 'dead-ne', 'prove-after'];
/** Anything under this counts as a dead reading. */
const DEAD_VOLTS = 12;
/** A reading this high shows the tester works, just as a proving unit does. */
const LIVE_VOLTS = 200;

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
export function feeds(inst: Installation): Map<string, Set<string>> {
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

/** The circuits this job is about: those feeding anything the player is free to move. */
function workedOn(level: WiringLevel, fed: Map<string, Set<string>>): Set<string> {
  const out = new Set<string>();
  const add = (owner: string) => { for (const w of fed.get(owner) ?? []) out.add(w); };
  for (const cable of level.cables) if (cable.ends.some(e => !e.locked)) add(cable.id);
  for (const wire of level.wires ?? []) if (!wire.locked) { add(ownerOf(wire.from)); add(ownerOf(wire.to)); }
  return out;
}

/** What this action puts hands on, if anything. Mending a part on a call-out is hands-on work, whichever part it is. */
export function handsOn(level: WiringLevel, a: Action): string | null {
  if (a.t === 'touch') return a.ref;
  if (a.t !== 'accuse' || a.fault === null) return null;
  return level.callOut?.call.causes.find(c => c.id === a.fault)?.at ?? null;
}

export function isolation(level: WiringLevel, log: Action[]): IsolationReport {
  return isolationStory(level, log).report;
}

/**
 * Each circuit is judged by itself. Hands going in before it is proved dead is a slip: the breaker and padlock are
 * still where they were, but the proving and testing start again. Isolating fully after a slip counts, late.
 */
export function isolationStory(level: WiringLevel, log: Action[]): { report: IsolationReport; slipped: boolean } {
  const hands = (a: Action) => handsOn(level, a);
  const start = createInstallation(level);
  // Switches closed, so a light behind its switch still counts as part of the circuit. On a call-out, go by the circuit as
  // it should be: a socket past a broken wire still belongs to its breaker.
  const inst = createInstallation(soundVersion(level));
  for (const d of Object.values(inst.devices)) d.state.on = true;
  const fed = feeds(inst);

  const circuitOf = (ref: string): Set<string> | undefined => {
    const direct = fed.get(ownerOf(ref));
    if (direct) return direct;
    // A breaker's own terminals at the board: "cu.W1.L" → cu.W1.
    const way = ref.slice(0, ref.lastIndexOf('.'));
    if (ways.includes(way)) return new Set([way]);
    // A loose core or wire: go by what it was landed on when the job began.
    const wire = start.wires[ref];
    return wire && (fed.get(ownerOf(wire.from)) ?? fed.get(ownerOf(wire.to)));
  };

  const wiredAtStart = new Set([...Object.values(start.landings), ...Object.values(start.wires).flatMap(w => [w.from, w.to])]);
  const passive = build(inst, { powered: false, originLinked: false, loads: false });
  const joined = passive.net.groups(5);
  const earthed = (ref: string) => { const n = passive.net.index.get(ref); return n !== undefined && passive.earths.some(e => joined[e] === joined[n]); };

  const ways = Object.values(start.devices).flatMap(d => (d.spec.props?.ways ?? []).filter(w => w.kind !== 'spare').map(w => `${d.spec.id}.${w.id}`));

  const judge = (key: string | null): { done: Set<StepId>; slipped: boolean } => {
    const done = new Set<StepId>();
    let slipped = false;
    /** Which kinds of core on this circuit have been moved. The log doesn't say where they went. */
    const moved = new Set<string>();
    /** A terminal that began empty can only have a wire in it if one has been moved. (`measure` answers null for one that has been emptied.) */
    const lift = (ref: string) => {
      moved.add(role(ref, inst));
      // Black and grey can be anything the electrician says they are, neutral included.
      const colour = ref.includes(':') && inst.cables[ownerOf(ref)]?.spec.cores.find(c => c.id === ref.split(':')[2])?.colour;
      if (colour === 'black' || colour === 'grey') moved.add('N');
    };
    const hasWire = (ref: string) => ref.includes(':') || wiredAtStart.has(ref) || moved.has(role(ref, inst));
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
    for (const a of log) {
      const complete = ORDER.every(s => done.has(s));
      if (complete && slipped) break;
      const touching = a.t === 'shock' ? a.at : hands(a);
      if (touching !== null) {
        const circuits = circuitOf(touching);
        if (key && circuits && !circuits.has(key)) continue;
        if (a.t === 'touch') lift(a.ref);
        if (complete) break;
        slipped = true;
        for (const s of ORDER) if (s !== 'off' && s !== 'lock') done.delete(s);
      } else if (a.t === 'main' && a.device === device) { mainOff = !a.on; refresh(); }
      else if (a.t === 'way' && a.device === device && a.way === way) { wayOff = !a.on; if (a.on) locked = false; refresh(); }
      else if (a.t === 'power-on') { if (!locked) { mainOff = wayOff = false; } refresh(); }
      else if (a.t === 'lock' && a.device === device && (a.way === way || a.way === 'main')) {
        if (!done.has('off')) continue;       // you can't padlock a breaker that is still on
        locked = true;
        if (a.way === way) wayOff = true;
        refresh();
      } else if (a.t === 'prove' || (a.t === 'measure' && a.instrument === 'voltage-indicator' && Math.abs(a.value ?? 0) >= LIVE_VOLTS)) {
        // A known live source proves a tester as well as a proving unit does.
        if (done.has('dead-ln') && done.has('dead-le') && done.has('dead-ne')) done.add('prove-after');
        else done.add('prove-before');
      } else if (a.t === 'measure' && a.instrument === 'voltage-indicator') {
        if (!done.has('lock') || !done.has('prove-before') || a.value === null || Math.abs(a.value) >= DEAD_VOLTS) continue;
        // Testing a different circuit, or something not wired to anything, proves nothing about this one.
        // With the main switch off the board is dead as a whole, so any of its terminals will do.
        // Any earth that is part of the installation is a fair place for the earth probe.
        const counts = (ref: string) => {
          const on = circuitOf(ref), atBoard = ownerOf(ref) === device;
          if (atBoard && role(ref, inst) === 'E' && (!on || on.has(key!) || mainOff)) return true;
          if (!hasWire(ref)) return false;
          if (on?.has(key!) || (atBoard && mainOff)) return true;
          return !on && !atBoard && (earthed(ref) || start.devices[ownerOf(ref)]?.spec.type === 'met' || !wiredAtStart.has(ref) && !ref.includes(':'));
        };
        if (key && ![a.a, a.b].every(counts)) continue;
        const pair = [role(a.a, inst), role(a.b, inst)].sort().join('');
        if (pair === 'LN') done.add('dead-ln');
        if (pair === 'EL') done.add('dead-le');
        if (pair === 'EN') done.add('dead-ne');
      }
    }
    return { done, slipped };
  };

  // Judge the circuits actually touched. Until then, report on whichever one this job is about is furthest along.
  const touched = new Set<string>();
  for (const a of log) { const ref = hands(a); if (ref !== null) for (const w of circuitOf(ref) ?? []) touched.add(w); }
  let stories: ReturnType<typeof judge>[];
  if (touched.size) stories = [...touched].map(judge);
  else {
    const job = workedOn(level, fed);
    const candidates = job.size ? [...job] : ways;
    stories = [(candidates.length ? candidates.map(judge) : [judge(null)]).reduce((a, b) => (b.done.size > a.done.size ? b : a))];
  }
  const steps = ORDER.map(id => ({ id, done: stories.every(s => s.done.has(id)) }));
  return { report: { complete: steps.every(s => s.done), steps }, slipped: stories.some(s => s.slipped) };
}
