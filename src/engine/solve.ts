import type { DeviceResult, Installation, SimEvent, Solution, TerminalRef } from '../shared/types';
import { build, earthTerminal, hasMetalCase, isSmart, type Circuit } from './circuit';
import { cloneInstallation } from './installation';
import { GROUND } from './net';
import { capacityFor } from './tables';

const MAIN_FUSE = 100;
const RCD_AMPS = 0.03;
/** Touch voltage taken as dangerous. */
export const DANGER_VOLTS = 50;
const inBand = (volts: number, rated: number) => volts >= 0.85 * rated && volts <= 1.15 * rated;

interface Trip { seconds: number; events: SimEvent[]; act: (i: Installation) => void }

/** Seconds for a breaker to open, or Infinity if it never would. */
export function breakerSeconds(amps: number, rating: number, curve: 'B' | 'C'): number {
  const x = amps / rating;
  if (x >= (curve === 'C' ? 10 : 5)) return 0.01;
  return x > 1.13 ? 30 * (2.55 / x) ** 8 : Infinity;
}
/** BS 1362 plug-top fuse. */
export function fuseSeconds(amps: number, rating: number): number {
  const x = amps / rating;
  return x > 1.6 ? 3 / x ** 2 + 100 * (1.6 / x) ** 8 : Infinity;
}
function mainFuseSeconds(amps: number): number {
  const x = amps / MAIN_FUSE;
  return x > 1.6 ? 3 * (6.57 / x) ** 5 : Infinity;
}

/**
 * Follow the biggest current from a branch until it gets back to where it came from, then point at the spot
 * where "out" turns into "back": either a known fault, or the terminal half way round by cable length.
 */
function faultPoint(c: Circuit, v: Float64Array, inst: Installation, start: number): { at: TerminalRef; cable?: string } {
  const { net } = c;
  const forwards = net.amps(v, start) >= 0 ? 1 : -1;
  const owner = (n: number) => net.names[n].split(/[.~:]/)[0];
  const isOrigin = (n: number) => {
    const type = inst.devices[owner(n)]?.spec.type;
    return n === GROUND || type === 'consumer-unit' || type === 'supply' || type === 'battery';
  };
  const near: number[][] = net.names.map(() => []);
  net.branches.forEach((br, i) => { near[br.a].push(i); near[br.b].push(i); });

  let node = net.branches[start].b;
  const home = owner(net.branches[start].a);
  const seen = new Set([start]);
  const path = [{ node, metres: 0 }];
  let metres = 0;
  for (let hop = 0; hop < net.names.length; hop++) {
    let best = -1, bestAmps = 1e-6;
    for (const i of near[node]) {
      if (seen.has(i)) continue;
      const amps = net.amps(v, i) * (net.branches[i].a === node ? 1 : -1) * forwards;
      if (amps > bestAmps) { bestAmps = amps; best = i; }
    }
    if (best < 0) break;
    seen.add(best);
    const known = c.faults.get(best);
    if (known) return known;
    const br = net.branches[best];
    node = br.a === node ? br.b : br.a;
    metres += br.metres;
    path.push({ node, metres });
    // Through the board on the way out is fine; arriving back at the start's own box means we are home.
    if (node === GROUND || (owner(node) === home && isOrigin(node))) break;
  }
  const landed = new Map<string, number>();
  for (const t of [...Object.values(inst.landings), ...Object.values(inst.wires).flatMap(w => [w.from, w.to])]) {
    if (t) landed.set(t, (landed.get(t) ?? 0) + 1);
  }
  let at = '', score = Infinity;
  for (const p of path) {
    const name = net.names[p.node];
    if (!/^[^.~:]+\./.test(name)) continue;
    const s = Math.abs(p.metres - metres / 2) - 0.001 * (landed.get(name) ?? 0);
    if (s < score) { score = s; at = name; }
  }
  return { at: at || net.names[net.branches[start].b] };
}

function nextTrip(c: Circuit, v: Float64Array, inst: Installation): Trip | null {
  const { net } = c;
  const amps = (i: number) => Math.abs(net.amps(v, i));
  let first: Trip | null = null;
  // Checked from the load end back towards the street, so a dead heat goes to the device nearest the trouble.
  const offer = (seconds: number, make: () => Omit<Trip, 'seconds'>) => {
    if (seconds < (first?.seconds ?? Infinity)) first = { seconds, ...make() };
  };
  const bang = (branch: number): SimEvent => ({ kind: 'bang', ...faultPoint(c, v, inst, branch), amps: amps(branch) });
  const leak = (line: number, neutral: number) => Math.abs(net.amps(v, line) + net.amps(v, neutral));

  for (const [device, load] of c.loads) {
    const { spec } = inst.devices[device];
    if (load.branch < 0 || spec.type === 'socket' || spec.type === 'plug-13a' || spec.type === 'appliance' || isSmart(spec.type)) continue;
    if (Math.abs(v[load.a] - v[load.b]) > 1.4 * load.volts) {
      offer(0.5, () => ({ events: [{ kind: 'bulb-blown', device }], act: i => { i.devices[device].state.blown = true; } }));
    }
  }
  for (const f of c.fuses) {
    const a = amps(f.branch);
    offer(fuseSeconds(a, f.rating), () => ({
      events: [...(a > 10 * f.rating || a > 150 ? [bang(f.branch)] : []), { kind: 'fuse-blown', device: f.device, amps: a }],
      act: i => { i.devices[f.device].state.blown = true; },
    }));
  }
  for (const w of c.ways) {
    const a = amps(w.line);
    const trip = (i: Installation) => { i.devices[w.device].state.ways[w.way] = { on: false, tripped: true }; };
    const magnetic = a >= w.rating * (w.curve === 'C' ? 10 : 5);
    offer(breakerSeconds(a, w.rating, w.curve), () => ({
      events: [
        ...(magnetic ? [bang(w.line)] : []),
        { kind: 'mcb-trip', device: w.device, way: w.way, reason: magnetic ? 'short-circuit' : 'overload', amps: a },
      ],
      act: trip,
    }));
    const residual = leak(w.line, w.neutral);
    // The neutral branch runs busbar to terminal, so load current shows up with the opposite sign.
    if (w.rcd && residual > RCD_AMPS) {
      offer(residual > 0.15 ? 0.03 : 0.2, () => ({
        events: [{ kind: 'rcd-trip', device: w.device, way: w.way, leakageMa: residual * 1000 }], act: trip,
      }));
    }
  }
  for (const r of c.boardRcds) {
    const residual = leak(r.line, r.neutral);
    if (residual > RCD_AMPS) {
      offer(residual > 0.15 ? 0.035 : 0.25, () => ({
        events: [{ kind: 'rcd-trip', device: r.device, leakageMa: residual * 1000 }],
        act: i => { i.devices[r.device].state.boardRcdTripped = true; },
      }));
    }
  }
  for (const h of c.notional) {
    const residual = leak(h.line, h.neutral);
    if (residual > RCD_AMPS) {
      offer(0.03, () => ({
        events: [{ kind: 'rcd-trip', device: h.device, leakageMa: residual * 1000 }],
        act: i => { i.devices[h.device].state.boardRcdTripped = true; },
      }));
    }
  }
  for (const m of c.mainFuses) {
    const a = amps(m.branch);
    offer(mainFuseSeconds(a), () => ({
      events: [...(a > 300 ? [bang(m.branch)] : []), { kind: 'main-fuse-blown', device: m.device, amps: a }],
      act: i => { i.devices[m.device].state.blown = true; },
    }));
  }
  return first;
}

/** Locked ways are off, and a way switched back on is no longer tripped. */
function tidy(inst: Installation): Installation {
  const next = cloneInstallation(inst);
  for (const { state } of Object.values(next.devices)) {
    for (const s of Object.values(state.ways)) {
      if (s.locked) s.on = false;
      if (s.on) delete s.tripped;
    }
  }
  return next;
}

export interface Settled { circuit: Circuit; v: Float64Array; events: SimEvent[]; settled: Installation }

/**
 * Solve, let the quickest protective device act, repeat until nothing else would.
 *
 * Smart switches start asleep and wake one round at a time, as they do when the breaker goes on. Protection always
 * acts before one can doze off, so a switch that closes onto a short bangs. One that loses its own supply by
 * switching (its neutral is its own way out) stays asleep: a real one would click on and off for ever.
 * `protect: false` shows what would flow if nothing tripped.
 */
export function settle(inst: Installation, { protect = true } = {}): Settled {
  const settled = tidy(inst);
  const events: SimEvent[] = [];
  const smart = Object.keys(settled.devices).filter(id => isSmart(settled.devices[id].spec.type));
  const asleep = new Set(smart), givenUp = new Set<string>();
  // Every trip opens something that never closes again, and a switch wakes once at most, so this ends. The cap is a seat belt.
  for (let i = 0; ; i++) {
    const circuit = build(settled, { asleep: new Set(asleep) });
    const v = circuit.net.solve();
    const trip = protect && i < 500 ? nextTrip(circuit, v, settled) : null;
    if (trip) {
      events.push(...trip.events);
      trip.act(settled);
      continue;
    }
    const powered = (id: string) => { const l = circuit.loads.get(id)!; return l.branch >= 0 && inBand(Math.abs(v[l.a] - v[l.b]), l.volts); };
    const woken = smart.filter(id => asleep.has(id) && !givenUp.has(id) && powered(id));
    const lost = woken.length ? [] : smart.filter(id => !asleep.has(id) && !powered(id));
    if (!woken.length && !lost.length) return { circuit, v, events, settled };
    for (const id of woken) asleep.delete(id);
    for (const id of lost) { asleep.add(id); givenUp.add(id); }
  }
}

/** Results for devices, given node voltages. */
export function deviceResults(c: Circuit, v: Float64Array, inst: Installation): Record<string, DeviceResult> {
  const { net } = c;
  const out: Record<string, DeviceResult> = {};
  for (const id of Object.keys(inst.devices)) out[id] = { volts: 0, amps: 0, watts: 0, level: 0, working: false };

  for (const [id, load] of c.loads) {
    if (load.branch < 0) continue;
    const volts = Math.abs(v[load.a] - v[load.b]);
    const amps = Math.abs(net.amps(v, load.branch));
    const dozing = c.asleep.has(id);
    out[id] = { volts, amps, watts: volts * amps, level: dozing ? 0 : (volts / load.volts) ** 2, working: !dozing && inBand(volts, load.volts) };
  }

  // Empty sockets, spurs and boards: they work if they could drive something. Try a tiny load on the likely ones.
  const likely: Array<[string, { a: number; b: number; branch: number }]> = [];
  for (const [id, o] of c.outlets) {
    const volts = Math.abs(v[o.a] - v[o.b]);
    const amps = o.branch >= 0 ? Math.abs(net.amps(v, o.branch)) : 0;
    const spec = inst.devices[id].spec;
    if (spec.type === 'resistor') {
      const through = volts / (spec.props?.ohms ?? 10);
      out[id] = { volts, amps: through, watts: volts * through, level: 0, working: through > 1e-3 };
      continue;
    }
    out[id] = { volts, amps, watts: volts * amps, level: 0, working: false };
    if (inBand(volts, 230)) likely.push([id, o]);
  }
  if (likely.length) {
    const count = net.branches.length;
    for (const [, o] of likely) net.join(o.a, o.b, 100_000);
    const probed = net.solve();
    net.branches.length = count;
    for (const [id, o] of likely) {
      if (inBand(Math.abs(probed[o.a] - probed[o.b]), 230)) Object.assign(out[id], { working: true, level: 1 });
      else out[id].volts = 0;
    }
  }
  for (const b of c.batteries) {
    const br = net.branches[b.branch];
    const volts = Math.abs(v[br.a] - v[br.b]);
    const amps = Math.abs(net.amps(v, b.branch));
    const rated = inst.devices[b.device].spec.props?.volts ?? 6;
    out[b.device] = { volts, amps, watts: volts * amps, level: 0, working: inBand(volts, rated) };
  }
  for (const [id, { spec }] of Object.entries(inst.devices)) {
    const e = earthTerminal(spec);
    if (e && hasMetalCase(spec) && Math.abs(v[net.node(e)]) > DANGER_VOLTS) out[id].caseLive = true;
  }
  return out;
}

export function solve(inst: Installation): Solution {
  const { circuit: c, v, events, settled } = settle(inst);
  const devices = deviceResults(c, v, settled);

  const volts: Solution['volts'] = {};
  c.net.names.forEach((name, i) => { if (/^[^~]+[.:][^~]+$/.test(name)) volts[name] = clean(v[i]); });

  const coreAmps: Solution['coreAmps'] = {};
  const hottest = new Map<string, number>();
  for (const [key, core] of c.cores) {
    const amps = clean(c.net.amps(v, core.branch));
    coreAmps[key] = amps;
    hottest.set(core.id, Math.max(hottest.get(core.id) ?? 0, Math.abs(amps)));
  }

  for (const b of c.batteries) {
    const amps = Math.abs(c.net.amps(v, b.branch));
    if (amps > 20) events.push({ kind: 'bang', ...faultPoint(c, v, settled, b.branch), amps });
  }
  for (const [id, amps] of hottest) {
    const cable = settled.cables[id];
    const capacity = cable ? capacityFor(cable.spec.kind, cable.csa) : capacityFor('single', settled.wires[id].csa);
    if (amps > capacity) events.push({ kind: 'cable-overheat', cable: id, amps, capacity });
  }
  for (const [id, r] of Object.entries(devices)) if (r.caseLive) events.push({ kind: 'case-live', device: id });

  return { volts, devices, coreAmps, events, settled };
}

/** Drop solver dust so the UI never shows 0.0000001 V. */
const clean = (x: number) => (Math.abs(x) < 1e-6 ? 0 : x);

/** Amps through a person standing on the ground and touching this node, or 0 when they would come to no harm. */
export function shockAt(c: Circuit, v: Float64Array, node: number): number {
  if (Math.abs(v[node]) <= DANGER_VOLTS) return 0;
  const count = c.net.branches.length;
  const body = c.net.join(node, GROUND, 2000);
  const amps = Math.abs(c.net.amps(c.net.solve(), body));
  c.net.branches.length = count;
  return amps > 0.005 ? amps : 0;
}

export function isLive(inst: Installation, terminal: TerminalRef): boolean {
  const { circuit, v } = settle(inst);
  const node = circuit.net.index.get(terminal);
  return node !== undefined && shockAt(circuit, v, node) > 0;
}
