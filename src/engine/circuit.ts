/** Turns an installation into a resistor network: what is inside every accessory lives here. */
import type { DeviceSpec, DeviceType, Installation, TerminalRef } from '../shared/types';
import { SWITCH_TYPES, terminalsOf } from '../shared/devices';
import { coreOhms, MILLIOHM_PER_M } from './tables';
import { GROUND, Net } from './net';

export const MAINS_VOLTS = 230;
const DEFAULT_ZE = 0.35;
const JOINT = 0.002;            // a tight terminal screw
const CONTACT = 0.005;          // a closed switch or breaker
const BOLTED = 0.0005;          // factory joints inside an accessory
const DEAD_SHORT = 0.02;
const CASE_FAULT = 0.2;         // live core resting on a metal case
const SMART_WATTS = 1;          // what a smart switch uses to stay awake
const NOTIONAL_CIRCUIT = 0.2;   // the socket circuit a plug is pushed into, each leg

export interface BuildOptions {
  /** Mains and battery volts present. Off = same copper, nothing pushing. */
  powered?: boolean;
  /** Join neutral to earth at the origin, as a real supply does. Off = L, N and E can be told apart by continuity. */
  originLinked?: boolean;
  loads?: boolean;
  /** Treat every breaker as open, so circuits can be told apart. */
  waysOpen?: boolean;
  /** Treat every switch and fused spur as open. */
  switchesOpen?: boolean;
  /** Leave the fused spurs open, so "protected by the breaker" and "protected by the spur" can be told apart. */
  spursOpen?: boolean;
  /** Take every circuit's neutral off the board's neutral bar, so it shows whose neutral is whose. */
  neutralsOpen?: boolean;
  /**
   * Smart switches with no power for their electronics: their contact is open, whatever `on` says. `settle` works out
   * which. Left out, they are all taken as awake, which is right for reading the copper: it shows every path there could be.
   */
  asleep?: ReadonlySet<string> | 'all';
}

export interface Load {
  a: number; b: number;
  watts: number; volts: number;
  /** Branch index, or -1 when built without loads or when the load is broken. */
  branch: number;
}

export interface Circuit {
  net: Net;
  /** "cable:core" or wire id → a branch carrying its current from end 0 to end 1. */
  cores: Map<string, { branch: number; id: string; core?: string }>;
  ways: Array<{ device: string; way: string; rating: number; curve: 'B' | 'C'; rcd: boolean; line: number; neutral: number }>;
  boardRcds: Array<{ device: string; line: number; neutral: number }>;
  /** Fuses in plugs and spurs. */
  fuses: Array<{ device: string; branch: number; rating: number }>;
  /** The supplier's 100 A fuse. `device` is the supply, or the board when the supply is implied. */
  mainFuses: Array<{ device: string; branch: number }>;
  /** The healthy house circuit a plug is pushed into. */
  notional: Array<{ device: string; line: number; neutral: number }>;
  batteries: Array<{ device: string; branch: number }>;
  loads: Map<string, Load>;
  /** Where to look to see if a device with no load of its own has a proper supply. */
  outlets: Map<string, { a: number; b: number; branch: number }>;
  /** Branches that ARE a fault, and where the sparks should appear. */
  faults: Map<number, { at: TerminalRef; cable?: string }>;
  lines: number[];
  neutrals: number[];
  earths: number[];
  asleep: ReadonlySet<string>;
}

export const isMultiway = (t: DeviceType) => t === 'switch-2way' || t === 'switch-intermediate';
export const isSwitch = (t: DeviceType) => SWITCH_TYPES.includes(t);
/** Has electronics that need a live and a neutral before it will switch anything. */
export const isSmart = (t: DeviceType) => t === 'switch-smart';
const hasOwnSwitch = (t: DeviceType) => t === 'fcu' || t === 'dp-switch' || t === 'cooker-switch';

/** Exposed metal the player could touch. */
export function hasMetalCase(spec: DeviceSpec): boolean {
  const p = spec.props ?? {};
  if (spec.type === 'pipe' || spec.type === 'met' || spec.type === 'consumer-unit' || p.metalPlate) return true;
  return !!p.load && p.load.classI !== false;
}

export function earthTerminal(spec: DeviceSpec): TerminalRef | null {
  if (spec.type === 'consumer-unit') return `${spec.id}.IN.E`;
  return terminalsOf(spec).some(t => t.id === 'E') ? `${spec.id}.E` : null;
}

/** Terminals that should be line and neutral on a correctly wired accessory. */
export function poles(spec: DeviceSpec): { line: string[]; neutral: string[] } | null {
  switch (spec.type) {
    case 'ceiling-rose': return { line: ['SL'], neutral: ['N'] };
    case 'light': case 'socket': case 'plug-13a': case 'appliance': case 'supply': case 'switch-smart': return { line: ['L'], neutral: ['N'] };
    case 'fcu': case 'dp-switch': case 'cooker-switch': return { line: ['IN.L'], neutral: ['IN.N'] };
    case 'consumer-unit': return { line: ['IN.L'], neutral: ['IN.N'] };
    default: return null;
  }
}

/** The terminals a switch makes and breaks in the line. */
export function switchedTerminals(type: DeviceType): string[] {
  switch (type) {
    case 'switch-lv': return ['A', 'B'];
    case 'switch-1way': case 'pull-cord': return ['COM', 'L1'];
    case 'switch-smart': return ['L', 'OUT'];
    case 'switch-2way': return ['COM', 'L1', 'L2'];
    case 'switch-intermediate': return ['A1', 'A2', 'B1', 'B2'];
    case 'fcu': case 'dp-switch': case 'cooker-switch': return ['IN.L', 'OUT.L'];
    case 'socket': return ['L'];
    default: return [];
  }
}

export function build(inst: Installation, options: BuildOptions = {}): Circuit {
  const { powered = true, originLinked = true, loads = true, waysOpen = false, switchesOpen = false, spursOpen = false, neutralsOpen = false } = options;
  const asleep = options.asleep === 'all' ? new Set(Object.keys(inst.devices).filter(id => isSmart(inst.devices[id].spec.type))) : options.asleep ?? new Set<string>();
  const net = new Net();
  const c: Circuit = {
    net, cores: new Map(), ways: [], boardRcds: [], fuses: [], mainFuses: [], notional: [], batteries: [],
    loads: new Map(), outlets: new Map(), faults: new Map(), lines: [], neutrals: [], earths: [], asleep,
  };
  const devices = Object.values(inst.devices);
  const hasSupply = devices.some(d => d.spec.type === 'supply');
  const deviceFault = (id: string, mode: string) => inst.faults.some(f => f.kind === 'device' && f.device === id && f.mode === mode);

  /** The supplier's transformer and cable, ending at three nodes. Neutral and earth are one conductor in the street (TN-C-S). */
  const origin = (key: string, l: string, n: string, e: string, ze: number, intact: boolean, extra = 0): number => {
    const service = net.node(`${key}~service`);
    c.lines.push(net.node(l));
    c.neutrals.push(net.node(n));
    c.earths.push(net.node(e));
    const separateEarth = ze > 0.8;     // a house with its own earth rod
    const lineOhms = (separateEarth ? 0.25 : ze * 0.7) + extra;
    const neutralOhms = separateEarth ? 0.1 : ze * 0.3;
    if (originLinked) {
      net.join(service, GROUND, lineOhms, powered ? MAINS_VOLTS : 0);
      const star = net.node(`${key}~star`);
      net.join(star, GROUND, neutralOhms);
      net.join(n, star, BOLTED + extra);
      if (separateEarth) net.join(e, GROUND, ze - 0.25);
      else net.join(e, star, BOLTED + extra);
    }
    return intact ? net.join(service, l, BOLTED) : -1;
  };

  for (const { spec, state } of devices) {
    const id = spec.id;
    const p = spec.props ?? {};
    const at = (t: string) => `${id}.${t}`;
    for (const t of terminalsOf(spec)) net.node(at(t.id));
    const open = deviceFault(id, 'open');
    const short = deviceFault(id, 'short');
    const closed = !switchesOpen && !open && (state.on || short);

    const attach = (a: string, b: string, watts: number, volts: number) => {
      const na = net.node(a), nb = net.node(b);
      const dead = open || state.blown || watts <= 0;
      const branch = loads && !dead ? net.join(na, nb, (volts * volts) / watts) : -1;
      c.loads.set(id, { a: na, b: nb, watts, volts, branch });
      if (short) c.faults.set(net.join(na, nb, DEAD_SHORT), { at: at(poles(spec)?.line[0] ?? 'A') });
    };
    const toCase = (node: string, terminal: string, ohms: number) => {
      const e = earthTerminal(spec);
      if (e) c.faults.set(net.join(node, e, ohms), { at: at(terminal) });
    };
    const earthed = deviceFault(id, 'line-to-earth') || !!p.load?.caseFault;
    // Line on the metal, or only a leak: damp in a kettle's element.
    const leaky = inst.faults.find(f => f.kind === 'device' && f.device === id && f.mode === 'line-to-earth');
    const caseOhms = leaky?.kind === 'device' && !p.load?.caseFault ? Math.max(DEAD_SHORT, leaky.ohms ?? CASE_FAULT) : CASE_FAULT;

    switch (spec.type) {
      case 'battery': {
        if (!open) c.batteries.push({ device: id, branch: net.join(at('+'), at('-'), 0.1, powered ? p.volts ?? 6 : 0) });
        // A battery floats; this very weak tie makes its minus end read as zero.
        if (powered) net.join(at('-'), GROUND, 1e6);
        c.lines.push(net.node(at('+')));
        c.neutrals.push(net.node(at('-')));
        break;
      }
      case 'bulb-lv': attach(at('A'), at('B'), p.watts ?? 3, p.volts ?? 6); break;
      case 'resistor':
        if (!open && loads) net.join(at('A'), at('B'), short ? DEAD_SHORT : p.ohms ?? 10);
        c.outlets.set(id, { a: net.node(at('A')), b: net.node(at('B')), branch: -1 });
        break;
      case 'switch-lv': if (closed) net.join(at('A'), at('B'), CONTACT); break;

      case 'supply': {
        const main = origin(id, at('L'), at('N'), at('E'), p.ze ?? DEFAULT_ZE, state.on && !state.blown && !open);
        if (main >= 0) c.mainFuses.push({ device: id, branch: main });
        c.outlets.set(id, { a: net.node(at('L')), b: net.node(at('N')), branch: main });
        break;
      }
      case 'consumer-unit': {
        if (!hasSupply) {
          const main = origin(id, at('IN.L'), at('IN.N'), at('IN.E'), DEFAULT_ZE, !state.blown);
          if (main >= 0) c.mainFuses.push({ device: id, branch: main });
        }
        let line = `${id}~line`, neutral = `${id}~neutral`;
        let through = -1;
        if (state.on && !open) {
          through = net.join(at('IN.L'), line, CONTACT);
          net.join(at('IN.N'), neutral, CONTACT);
        }
        c.outlets.set(id, { a: net.node(line), b: net.node(neutral), branch: through });
        if (p.boardRcd) {
          const busL = `${id}~rcdline`, busN = `${id}~rcdneutral`;
          if (!state.boardRcdTripped) {
            c.boardRcds.push({ device: id, line: net.join(line, busL, CONTACT), neutral: net.join(neutral, busN, CONTACT) });
          }
          line = busL; neutral = busN;
        }
        if (earthed) toCase(line, 'IN.L', caseOhms);
        for (const w of p.ways ?? []) {
          if (w.kind === 'spare') continue;
          const s = state.ways[w.id];
          net.join(at(`${w.id}.E`), at('IN.E'), BOLTED);
          const nBranch = net.join(neutralsOpen ? `${id}~${w.id}~neutral` : neutral, at(`${w.id}.N`), CONTACT);
          if (!waysOpen && s?.on && !s.locked) {
            c.ways.push({
              device: id, way: w.id, rating: state.ratings[w.id] ?? w.rating, curve: w.curve ?? 'B', rcd: w.kind === 'rcbo',
              line: net.join(line, at(`${w.id}.L`), CONTACT), neutral: nBranch,
            });
          }
        }
        break;
      }

      case 'ceiling-rose': case 'light': {
        const line = spec.type === 'light' ? 'L' : 'SL';
        attach(at(line), at('N'), p.watts ?? p.load?.watts ?? 9, p.volts ?? MAINS_VOLTS);
        if (earthed) toCase(at(line), line, caseOhms);
        break;
      }
      case 'switch-1way': case 'pull-cord': if (closed) net.join(at('COM'), at('L1'), CONTACT); break;
      case 'switch-smart': {
        // The electronics sit across L and N the whole time. That is how it hears it has been given power.
        const branch = loads && !open ? net.join(at('L'), at('N'), MAINS_VOLTS ** 2 / SMART_WATTS) : -1;
        c.loads.set(id, { a: net.node(at('L')), b: net.node(at('N')), watts: SMART_WATTS, volts: MAINS_VOLTS, branch });
        if (closed && (short || !asleep.has(id))) net.join(at('L'), at('OUT'), CONTACT);
        break;
      }
      case 'switch-2way':
        if (open || switchesOpen) break;
        if (state.on || short) net.join(at('COM'), at('L2'), CONTACT);
        if (!state.on || short) net.join(at('COM'), at('L1'), CONTACT);
        break;
      case 'switch-intermediate':
        if (open || switchesOpen) break;
        net.join(at('A1'), at(state.on ? 'B2' : 'B1'), CONTACT);
        net.join(at('A2'), at(state.on ? 'B1' : 'B2'), CONTACT);
        break;

      case 'plug-13a': {
        // Pushed into a sound socket on someone else's healthy circuit: pins on one side, our terminals on the other.
        const pinL = `${id}~pinL`, pinN = `${id}~pinN`, pinE = `${id}~pinE`;
        const live = state.on && !state.boardRcdTripped && !open;
        const line = origin(id, `${id}~houseL`, `${id}~houseN`, `${id}~houseE`, DEFAULT_ZE, true, NOTIONAL_CIRCUIT);
        net.join(`${id}~houseE`, pinE, CONTACT);
        if (live) {
          net.join(`${id}~houseL`, pinL, CONTACT);
          c.notional.push({ device: id, line, neutral: net.join(`${id}~houseN`, pinN, CONTACT) });
        }
        net.join(pinN, at('N'), CONTACT);
        net.join(pinE, at('E'), CONTACT);
        if (!state.blown) c.fuses.push({ device: id, branch: net.join(pinL, at('L'), CONTACT), rating: state.fuse });
        if (p.load) attach(at('L'), at('N'), p.load.watts, p.volts ?? MAINS_VOLTS);
        else c.outlets.set(id, { a: net.node(at('L')), b: net.node(at('N')), branch: c.fuses.length && !state.blown ? c.fuses[c.fuses.length - 1].branch : -1 });
        if (earthed) toCase(at('L'), 'L', caseOhms);
        break;
      }
      case 'socket': {
        const out = `${id}~out`;
        net.node(out);
        const through = closed ? net.join(at('L'), out, CONTACT) : -1;
        if (!p.load) {
          c.outlets.set(id, { a: net.node(out), b: net.node(at('N')), branch: through });
          if (short) c.faults.set(net.join(at('L'), at('N'), DEAD_SHORT), { at: at('L') });
          if (earthed) toCase(at('L'), 'L', caseOhms);
          break;
        }
        const inside = `${id}~load`;
        net.node(inside);
        if (!state.blown) c.fuses.push({ device: id, branch: net.join(out, inside, CONTACT), rating: state.fuse });
        attachPlugged(inside);
        break;
      }
      case 'fcu': case 'dp-switch': case 'cooker-switch': {
        const made = closed && !(spursOpen && spec.type === 'fcu') && !state.blown;
        let through = -1;
        if (made) {
          through = net.join(at('IN.L'), at('OUT.L'), CONTACT);
          if (spec.type === 'fcu') c.fuses.push({ device: id, branch: through, rating: state.fuse });
        }
        // The neutral contact still closes when only the fuse has gone.
        if (closed && !(spursOpen && spec.type === 'fcu')) net.join(at('IN.N'), at('OUT.N'), CONTACT);
        c.outlets.set(id, { a: net.node(at('OUT.L')), b: net.node(at('OUT.N')), branch: through });
        if (earthed) toCase(at('OUT.L'), 'OUT.L', caseOhms);
        break;
      }
      case 'appliance':
        if (p.load) attach(at('L'), at('N'), p.load.watts, p.volts ?? MAINS_VOLTS);
        else c.outlets.set(id, { a: net.node(at('L')), b: net.node(at('N')), branch: -1 });
        if (earthed) toCase(at('L'), 'L', caseOhms);
        break;
      case 'met': case 'pipe': case 'connector': break;
    }
    if (earthed && isSwitch(spec.type) && !hasOwnSwitch(spec.type) && spec.type !== 'socket') {
      const first = switchedTerminals(spec.type)[0];
      toCase(at(first), first, caseOhms);
    }

    function attachPlugged(inside: string) {
      // Inside a socket's plug the fuse has already been passed; blown means the fuse, not the load.
      const load = p.load!;
      const na = net.node(inside), nb = net.node(at('N'));
      const branch = loads && !open && load.watts > 0 ? net.join(na, nb, MAINS_VOLTS ** 2 / load.watts) : -1;
      c.loads.set(id, { a: na, b: nb, watts: load.watts, volts: MAINS_VOLTS, branch });
      if (short) c.faults.set(net.join(na, nb, DEAD_SHORT), { at: at('L') });
      if (earthed) toCase(inside, 'L', caseOhms);
    }
  }

  // ── Copper ──
  const loose = new Map<TerminalRef, number>();
  for (const f of inst.faults) if (f.kind === 'loose-terminal') loose.set(f.terminal, Math.max(0, f.ohms) + (loose.get(f.terminal) ?? 0));
  const joint = (t: TerminalRef) => JOINT + (loose.get(t) ?? 0);

  for (const [cid, { spec, csa }] of Object.entries(inst.cables)) {
    for (const core of spec.cores) {
      const [e0, mid, e1] = [`${cid}:0:${core.id}`, `${cid}~${core.id}`, `${cid}:1:${core.id}`];
      const ohms = coreOhms(spec, csa, core.colour);
      const broken = inst.faults.some(f => f.kind === 'open-core' && f.cable === cid && f.core === core.id);
      // Each core is two halves, so a nail can go through the middle. A snapped core is missing its far half.
      const first = net.join(e0, mid, ohms / 2, 0, spec.lengthM / 2);
      if (broken) net.node(e1); else net.join(mid, e1, ohms / 2, 0, spec.lengthM / 2);
      c.cores.set(`${cid}:${core.id}`, { branch: first, id: cid, core: core.id });
      for (const end of [e0, e1]) {
        const t = inst.landings[end];
        if (t) net.join(end, t, joint(t));
      }
    }
  }
  for (const [id, w] of Object.entries(inst.wires)) {
    const metres = w.lengthM ?? 0.5;
    const ohms = (MILLIOHM_PER_M[w.csa] * metres) / 1000 + joint(w.from) + joint(w.to);
    c.cores.set(id, { branch: net.join(w.from, w.to, ohms, 0, metres), id });
  }
  for (const f of inst.faults) {
    if (f.kind !== 'core-to-core') continue;
    const [x, y] = f.cores;
    const cable = inst.cables[f.cable];
    if (!cable || x === y || ![x, y].every(k => cable.spec.cores.some(core => core.id === k))) continue;
    const near = [0, 1].flatMap(e => [x, y].map(k => inst.landings[`${f.cable}:${e}:${k}`])).find(Boolean);
    c.faults.set(net.join(`${f.cable}~${x}`, `${f.cable}~${y}`, Math.max(f.ohms, DEAD_SHORT)), { at: near ?? `${f.cable}:0:${x}`, cable: f.cable });
  }

  // With no supply in the job at all, the main earthing terminal is as far back as earth goes.
  if (!c.earths.length) for (const { spec } of devices) if (spec.type === 'met') c.earths.push(net.node(`${spec.id}.E`));
  return c;
}
