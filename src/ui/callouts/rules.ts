/** The thinking behind a call-out: who sits where, what a reading was, what to do next. Pure, and it never says who did it. */
import type { Action, CallOut, Cause, Clue, Installation, Instrument, IsolationReport, Solution, TerminalRef, WiringLevel } from '../../shared/types';
import { SWITCH_TYPES, terminalsOf } from '../../shared/devices';
import { callouts, engine } from '../engine';
import { WIRE } from '../board/bits';
import type { Tip } from '../board/clear';
import { parseEnd, splitRef } from '../board/layout';
import { termWords } from '../board/termWords';

// ───────── suspects and where they are

const owner = (ref: string) => ref.split(/[.:]/)[0];
export const causeOf = (call: CallOut, id: string) => call.causes.find(c => c.id === id)!;
/** Everybody on the list who lives on this device or cable. */
export const suspectsAt = (call: CallOut, id: string, gone: ReadonlySet<string> = new Set()) => call.causes.filter(c => owner(c.at) === id && !gone.has(c.id));
/** The breaker a suspect is about, if it is one: "cu.W1". */
export function breakerOf(c: Cause): string | null {
  for (const [d, s] of Object.entries(c.state ?? {})) { const way = Object.keys(s.ratings ?? {})[0]; if (way) return `${d}.${way}`; } return null;
}
/** Where to put the ring for a suspect. */
export const spotOf = (c: Cause) => { const w = breakerOf(c); return w ? `${w}.L` : c.at; };
export type Kind = 'screw' | 'cable' | 'wires' | 'part';
/** What sort of job mending it is, for the picture and the noise. */
export const kindOf = (call: CallOut, c: Cause): Kind => c.landings ? 'wires' : c.faults?.some(f => f.kind === 'loose-terminal') ? 'screw' : call.circuit.cables.some(x => x.id === c.at) ? 'cable' : 'part';

/** Everywhere hands go for this one. If any of it is live, it bites. */
export function handsIn(call: CallOut, inst: Installation, c: Cause): TerminalRef[] {
  const cable = inst.cables[c.at]; if (cable) return Object.keys(inst.landings).filter(e => parseEnd(e).cable === c.at).flatMap(e => [e, ...(inst.landings[e] ? [inst.landings[e]!] : [])]);
  const [id, t] = c.at.includes('.') ? splitRef(c.at) : [c.at, ''], d = inst.devices[id]; if (!d) return [];
  const way = breakerOf(c) ?? (d.spec.type === 'consumer-unit' ? `${id}.${t.split('.')[0]}` : null); void call;
  return way ? ['L', 'N'].map(x => `${way}.${x}`) : terminalsOf(d.spec).map(x => `${id}.${x.id}`);
}

/** The breakers the suspects are behind, and the first thing on the way round with a live, a neutral and an earth to test. */
export function circuitOf(call: CallOut): { ways: string[]; board: string; test: [L: string, N: string, E: string] } {
  const { devices, cables } = call.circuit, cu = devices.find(d => d.type === 'consumer-unit')!, want = new Set(call.causes.map(c => owner(c.at)));
  const ways: string[] = []; let test: [string, string, string] | null = null;
  for (const w of cu.props?.ways ?? []) {
    const seen = new Set<string>(), line = [`${cu.id}.${w.id}`]; let hit = call.causes.some(c => c.at.startsWith(`${cu.id}.${w.id}.`)); const round: string[] = [];
    while (line.length) { const at = line.shift()!;
      for (const c of cables) { if (seen.has(c.id)) continue; const ends = c.ends.map(e => Object.values(e.landed ?? {})), i = ends.findIndex(l => l.some(t => t && (at.includes('.') ? t.startsWith(`${at}.`) : splitRef(t)[0] === at))); if (i < 0) continue;
        seen.add(c.id); if (want.has(c.id)) hit = true; for (const t of ends[1 - i]) { const d = t && splitRef(t)[0]; if (d && d !== cu.id && !round.includes(d)) { round.push(d); line.push(d); if (want.has(d)) hit = true; } } } }
    if (!hit) continue; ways.push(`${cu.id}.${w.id}`);
    for (const d of round) if (!test) { const has = new Set(terminalsOf(devices.find(x => x.id === d)!).map(t => t.id)), l = ['L', 'IN.L', 'LOOP'].find(t => has.has(t)), n = ['N', 'IN.N'].find(t => has.has(t)); if (l && n && has.has('E')) test = [`${d}.${l}`, `${d}.${n}`, `${d}.E`]; }
  }
  const w = ways[0] ?? `${cu.id}.${cu.props!.ways![0].id}`; return { ways, board: cu.id, test: test ?? [`${w}.L`, `${w}.N`, `${w}.E`] };
}

// ───────── plain words

const titled = (s: string) => /^\S+ [A-Z]/.test(s) || /^\d/.test(s), low = (s: string) => (titled(s) || !/^[A-Z][a-z]/.test(s) ? s : s[0].toLowerCase() + s.slice(1));
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** A suspect's name as it sounds in the middle of a sentence. */
export const inWords = (c: Pick<Cause, 'name'>) => (/^(The|A|An) /.test(c.name) ? c.name[0].toLowerCase() + c.name.slice(1) : low(c.name));
/** A thing on the board, as Mo would say it: "socket 3", "the landing light", "the switch at the top of the stairs". */
export function placeOf(inst: Installation, id: string): string {
  const d = inst.devices[id]?.spec; if (!d) return 'there'; const l = (d.label ?? '').split(',')[0].trim(), n = low(l);
  if (d.type === 'consumer-unit') return 'the board'; if (d.type === 'connector') return 'the connector';
  if (d.type === 'ceiling-rose' || d.type === 'light') return !l ? 'the light' : /light/i.test(l) ? `the ${n}` : `the ${n} light`;
  if (d.type.startsWith('switch') || d.type === 'pull-cord') return !l ? 'the switch' : /switch/i.test(l) ? `the ${n}` : `the switch at the ${n}`;
  if (!l) return d.type === 'socket' ? 'the socket' : `the ${(d.props?.load?.name ?? 'spur').toLowerCase()}`; return /\d$/.test(l) ? n : `the ${n}`;
}
const wayOf = (inst: Installation, ref: string) => { const [id, t] = splitRef(ref), d = inst.devices[id]?.spec; return d?.type === 'consumer-unit' ? d.props?.ways?.find(w => w.id === t.split('.')[0]) : undefined; };
export const breakerName = (inst: Installation, way: string) => { const w = wayOf(inst, `${way}.L`); return `the ${w?.label ?? ''} breaker`; };
/** One screw, without the place: "L", "the supply L", "Loop", "earth". */
function screw(inst: Installation, ref: TerminalRef): string {
  if (ref.includes(':')) { const { cable, core } = parseEnd(ref), c = inst.cables[cable]?.spec.cores.find(x => x.id === core)?.colour; return `the loose ${c ? WIRE[c].name : ''} wire`; }
  const s = termWords(inst, ref).name.split(/[:,]/)[0]; return /^Earth/.test(s) ? 'earth' : /^(Supply|Load) /.test(s) ? low(s) : s;
}
const home = (inst: Installation, ref: TerminalRef): string => {
  if (ref.includes(':')) { const { cable, end } = parseEnd(ref), e = inst.cables[cable]?.spec.ends[end], near = Object.entries(inst.landings).find(([k, t]) => t && k.startsWith(`${cable}:${end}:`))?.[1] ?? Object.values(e?.landed ?? {}).find(Boolean); return near ? ` by ${placeOf(inst, splitRef(near)[0])}` : ''; }
  const w = wayOf(inst, ref); return w ? ` on ${breakerName(inst, `${splitRef(ref)[0]}.${w.id}`)}` : ` at ${placeOf(inst, splitRef(ref)[0])}`;
};
export const oneScrew = (inst: Installation, ref: TerminalRef) => `${screw(inst, ref)}${home(inst, ref)}`;
/** "L to N at socket 3", or "L at socket 2 to L at socket 3". */
export function pairOf(inst: Installation, a: TerminalRef, b: TerminalRef): string {
  if (a === b) return oneScrew(inst, a); const [x, y] = [home(inst, a), home(inst, b)];
  return x === y ? `${screw(inst, a)} to ${screw(inst, b)}${x}` : `${screw(inst, a)}${x} to ${screw(inst, b)}${y}`;
}
export const METER: Record<Instrument, string> = { 'voltage-indicator': 'voltage tester', continuity: 'continuity tester', insulation: 'insulation tester', clamp: 'clamp', 'socket-tester': 'socket tester', 'proving-unit': 'proving unit' };
/** What each button in the tray says. */
export const TOOL: Record<Instrument, string> = { 'voltage-indicator': 'Voltage', continuity: 'Continuity', insulation: 'Insulation', clamp: 'Clamp', 'socket-tester': 'Socket tester', 'proving-unit': 'Proving unit' };
export const list = (xs: string[]) => (xs.length < 2 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']; export const count = (n: number) => WORD[n] ?? String(n);

/** What a reading said, for the notes and for Mo. */
export const readingWords = (inst: Installation, i: Instrument, a: TerminalRef, b: TerminalRef, display: string) => `${cap(pairOf(inst, a, b))} read ${display}.`;
/** What anyone in the room could see, with things switched as they are. */
export function sightWords(inst: Installation, sol: Solution | null): string {
  const ds = Object.values(inst.devices), loads = ds.filter(d => d.spec.props?.load || ['ceiling-rose', 'light'].includes(d.spec.type)), name = (d: typeof ds[number]) => (d.spec.props?.load ? `the ${d.spec.props.load.name.toLowerCase()}` : placeOf(inst, d.spec.id));
  const down = ds.flatMap(d => Object.entries(d.state.ways).filter(([, w]) => w.tripped).map(([w]) => breakerName(inst, `${d.spec.id}.${w}`)));
  const runs = loads.filter(d => (sol?.devices[d.spec.id]?.level ?? 0) > 0.35), on = loads.filter(d => !SWITCH_TYPES.includes(d.spec.type) || d.state.on);
  if (down.length) { const taps = ds.filter(d => SWITCH_TYPES.includes(d.spec.type) && !['consumer-unit', 'switch-2way', 'switch-intermediate'].includes(d.spec.type)), by = taps.filter(d => d.state.on); return `${cap(down[0])} tripped${by.length && (by.length < taps.length || taps.length === 1) ? ` with ${list(by.map(name))} on` : by.length || !taps.length ? '' : ' with everything off'}.`; }
  // With light switches about, what you saw only means something next to how they were set.
  const set = ds.filter(d => d.spec.type.startsWith('switch')).map(d => `${placeOf(inst, d.spec.id).replace(/^the switch at the /, 'the ')} ${/switch/i.test(d.spec.label ?? '') ? '' : 'switch '}${d.state.on ? 'down' : 'up'}`), start = set.length ? `With ${list(set)}, ` : '', first = (t: string) => (start ? t : cap(t));
  const dead = on.filter(d => !runs.includes(d)); return `${start}${runs.length ? `${first(list(runs.map(name)))} came on` : first('nothing came on')}${runs.length && dead.length ? `, ${list(dead.map(name))} didn’t,` : ''} and nothing tripped.`;
}
/** Why it can't be this one. */
export interface Why { how: 'test' | 'look' | 'mended'; says: string; /** what this one would have done instead, if that can be put in words */ instead?: string }
/** `told`: they've just been told what was seen, so don't say it again. */
export const because = (w: Why, c: Cause | null, told = '') => w.how === 'mended' ? 'You changed it, and the trouble’s still there.' : `${w.says === told ? '' : `${w.says} `}If it were ${c ? inWords(c) : 'any of these'}, ${w.instead ? w.instead : w.how === 'test' ? 'that would have read differently.' : 'you’d have seen something else.'}`;
/** Suspects cleared by the same thing for the same reason get crossed off in one breath. */
export function together(call: CallOut, cleared: Record<string, Why>, ids: string[]): Array<{ ids: string[]; why: string }> {
  const by = new Map<string, string[]>(); for (const id of ids) { const w = cleared[id], k = `${w.how}|${w.says}|${w.instead ?? ''}`; by.set(k, [...(by.get(k) ?? []), id]); }
  return [...by.values()].map(xs => ({ ids: xs, why: because(cleared[xs[0]], xs.length > 1 ? null : causeOf(call, xs[0])) }));
}
/** The same board, switched and wired as it is now, with somebody else to blame. What would it have done? */
export function instead(call: CallOut, inst: Installation, guilty: string, id: string, test?: { i: Instrument; a: TerminalRef; b: TerminalRef }): string | undefined {
  const c = causeOf(call, id), h = callouts.mend(call, inst, guilty); h.faults = [...h.faults, ...(c.faults ?? [])]; Object.assign(h.landings, c.landings);
  for (const [d, st] of Object.entries(c.state ?? {})) Object.assign(h.devices[d].state, st); for (const d of Object.values(h.devices)) for (const w of Object.keys(d.state.ways)) if (d.state.ways[w].tripped) d.state.ways[w] = { on: true };
  const sol = engine.solve(h); if (!test) { const was = sightWords(inst, engine.solve(inst)), now = sightWords(sol.settled, sol); return now === was ? undefined : `you’d have seen this instead: ${now[0].toLowerCase()}${now.slice(1)}`; }
  const r = engine.measure(sol.settled, test.i, test.a, test.b), was = engine.measure(inst, test.i, test.a, test.b); if (r.hazard || r.display === was.display) return undefined;
  return r.display === '---' ? 'the tester would have stayed dark.' : `it would have read ${r.display}.`;
}
/** The next test in one line: "Voltage tester, L to N at socket 3, power on." */
export const clueWords = (inst: Installation, c: Clue) => { const set = Object.entries(c.set ?? {}).filter(([k]) => inst.devices[k] && inst.devices[k].spec.type !== 'consumer-unit').map(([k, on]) => `${placeOf(inst, k)} switched ${on ? 'on' : 'off'}`); return `${METER[c.instrument]}, ${pairOf(inst, c.a, c.b)}, with the power ${c.power}${set.length ? ` and ${list(set)}` : ''}`; };

/** Afterwards. Interest, not a score. */
export function testsLine(used: number, par: number): string {
  const n = (k: number) => `${cap(count(k))} test${k === 1 ? '' : 's'}`, did = used === 0 ? 'You didn’t use a single test.' : `You used ${count(used)} test${used === 1 ? '' : 's'}.`;
  if (par === 0) return used === 0 ? `${did} Watching the board was enough.` : `${did} Watching the board would have been enough.`;
  if (used === 0) return `${did} ${n(par)} would have proved it.`;
  return used > par ? `${did} ${cap(count(par))} would do it.` : used === par ? `${did} You can’t do it in fewer.` : `${did} Most people would need ${count(par)}.`;
}
export const callPay = (pay: number, waste: number) => Math.max(0, pay - waste);
/** A dark voltage tester on a circuit that's switched off is proving it dead, not looking for the fault. */
export const isSleuthing = (call: CallOut, inst: Installation, i: Instrument) => i !== 'proving-unit' && (i !== 'voltage-indicator' || !isOff(call, inst));
export const isOff = (call: CallOut, inst: Installation) => circuitOf(call).ways.every(w => { const [d, id] = splitRef(w), s = inst.devices[d].state; return !s.on || !s.ways[id]?.on; });

// ───────── hints, one move at a time

const copy = (i: Installation): Installation => structuredClone(i);
/** The board as a test wants it: switches moved, wires moved, power on or off. */
export function arrange(call: CallOut, inst: Installation, c: Clue): Installation {
  const next = copy(inst), boards = Object.values(next.devices).filter(d => d.spec.type === 'consumer-unit' || d.spec.type === 'supply');
  if (c.power === 'on') for (const { state } of boards) { state.on = true; state.boardRcdTripped = false; for (const w of Object.keys(state.ways)) state.ways[w] = { on: true }; }
  else if (!isOff(call, inst)) for (const w of circuitOf(call).ways) { const [d, id] = splitRef(w); next.devices[d].state.ways[id] = { on: false, locked: true }; }
  for (const [ref, on] of Object.entries(c.set ?? {})) { if (next.devices[ref]) next.devices[ref].state.on = on; else { const [d, id] = splitRef(ref); if (next.devices[d]) next.devices[d].state.ways[id] = { on }; } }
  Object.assign(next.landings, c.land); return c.power === 'on' ? engine.solve(next).settled : next;
}

export type Aim = { kind: 'test'; clue: Clue } | { kind: 'mend'; cause: string } | { kind: 'tidy' };
/** One thing to do next. `tool` is the button in the tray it needs. Null = nothing left to do for this aim. */
export type Move = Tip & { tool?: string };
export interface Scene { call: CallOut; level: WiringLevel; inst: Installation; /** as the player found it */ found: Record<string, TerminalRef | null>; report: IsolationReport; instrument: Instrument | null; probes: { a: TerminalRef | null; b: TerminalRef | null } }

const ACT = (t: Action['t']) => ({ action: t });
/** Off, locked and proved dead, one step at a time. */
function makeSafe({ call, inst, report, instrument, probes }: Scene, mainToo: boolean): Move | null {
  const { ways, board, test: [l, n, e] } = circuitOf(call), done = (id: string) => report.steps.find(s => s.id === id)?.done;
  for (const w of ways) { const [d, id] = splitRef(w), s = inst.devices[d].state.ways[id];
    if (s?.on || s?.tripped) return { text: `Make it safe first. Switch ${breakerName(inst, w)} off.`, point: `${w}.L`, until: { isolation: 'off' }, tool: 'Hand' };
    if (!s?.locked) return { text: `Padlock ${breakerName(inst, w)}, so it stays off.`, point: `${w}.L`, until: { isolation: 'lock' } }; }
  if (mainToo && inst.devices[board].state.on) return { text: 'Main switch off as well, for this one.', point: `${board}.main`, until: ACT('main'), tool: 'Hand' };
  if (!done('prove-before')) return { text: 'Voltage tester out, and press “Prove it”. Make sure it works before you trust it.', until: { isolation: 'prove-before' } };
  for (const [id, a, b] of [['dead-ln', l, n], ['dead-le', l, e], ['dead-ne', n, e]] as const) if (!done(id)) {
    const on = instrument === 'voltage-indicator' ? [probes.a, probes.b] : [], point = on.includes(a) && !on.includes(b) ? b : on.includes(b) && !on.includes(a) ? a : a;
    return { text: `Prove it’s dead: ${pairOf(inst, a, b)}.`, point, until: { isolation: id } }; }
  return done('prove-after') ? null : { text: 'All dark. Press “Prove it” once more, to be sure the tester didn’t die on you.', until: { isolation: 'prove-after' } };
}
/** Where the sound circuit has every wire. */
export const proper = (call: CallOut): Record<string, TerminalRef | null> => Object.fromEntries(call.circuit.cables.flatMap(c => c.ends.flatMap((end, i) => c.cores.map(({ id }) => [`${c.id}:${i}:${id}`, end.landed?.[id] ?? null] as const))));
/** What a switch or a spur works, if it's wired straight to something: "boiler". */
export const works = (call: CallOut, id: string) => { for (const c of call.circuit.cables) { const ends = c.ends.map(e => Object.values(e.landed ?? {}).filter(t => !!t).map(t => splitRef(t!)[0])); if (!ends.some(e => e.includes(id))) continue; const d = call.circuit.devices.find(x => x.id !== id && x.type === 'appliance' && ends.some(e => e.includes(x.id))); if (d) return low(d.props?.load?.name ?? 'light'); } return null; };
/** Is the real trouble gone, whoever put it right and however? The engine's own check knows about faults, not about wires on the wrong screws. */
export const cured = (call: CallOut, inst: Installation, guilty: string) => { const c = causeOf(call, guilty), right = proper(call); return !c.faults?.some(f => inst.faults.some(x => x.id === f.id)) && Object.keys(c.landings ?? {}).every(e => (inst.landings[e] ?? null) === right[e]) && !Object.entries(c.state ?? {}).some(([d, st]) => st.blown && inst.devices[d].state.blown); };
/** Wires the player has moved that are neither as they were found nor where they belong. */
export const strays = (call: CallOut, inst: Installation, found: Record<string, TerminalRef | null>) => { const right = proper(call); return Object.keys(right).filter(e => { const now = inst.landings[e] ?? null; return now !== (found[e] ?? null) && now !== right[e]; }); };
/** Put back a wire, or take one off. */
function moveWire(inst: Installation, end: string, to: TerminalRef | null): Move {
  const { cable, core } = parseEnd(end), c = inst.cables[cable].spec.cores.find(x => x.id === core)!, name = WIRE[c.colour].name, now = inst.landings[end];
  return to ? { text: `Put the ${name} wire back on ${oneScrew(inst, to)}.`, point: to, until: { land: [[end, to]] }, tool: 'Hand' } : { text: `Take the ${name} wire off ${now ? oneScrew(inst, now) : 'its screw'}, so it’s on its own.`, point: end, until: ACT('touch'), tool: 'Hand' };
}
export function nextMove(s: Scene, aim: Aim): Move | null {
  const { call, inst } = s;
  if (aim.kind !== 'test') {
    // Every wire back where it was found, or the switch-on can't work whoever did it.
    const own = aim.kind === 'mend' ? causeOf(call, aim.cause) : null, stray = strays(call, inst, s.found)[0], main = !!own && !!breakerOf(own);
    if (!stray && !own) return null; const safe = makeSafe(s, main); if (safe) return safe;
    if (stray) return moveWire(inst, stray, s.found[stray] ?? null);
    return { text: `Only one left: ${inWords(own!)}. Press “That’s it!”, then tap it.`, point: spotOf(own!), until: ACT('accuse'), tool: 'That’s it!' };
  }
  const { clue } = aim, want = arrange(call, inst, clue), mainOff = clue.set?.[circuitOf(call).board] === false;
  const wire = Object.entries(clue.land ?? {}).find(([e, t]) => (inst.landings[e] ?? null) !== t);
  if (wire) return makeSafe(s, mainOff) ?? moveWire(inst, wire[0], wire[1]);
  // Things at the wall first, so a breaker that has to go back on isn't fed into the same trouble.
  for (const [id, d] of Object.entries(want.devices)) if (d.spec.type !== 'consumer-unit' && SWITCH_TYPES.includes(d.spec.type) && d.state.on !== inst.devices[id].state.on) return { text: `Switch ${placeOf(inst, id)} ${d.state.on ? 'on' : 'off'}.`, point: id, until: { switched: id }, tool: 'Hand' };
  if (clue.power === 'off') { const safe = makeSafe(s, mainOff); if (safe) return safe; }
  else for (const [id, d] of Object.entries(want.devices)) if (d.spec.type === 'consumer-unit') {
    const now = inst.devices[id].state, up = Object.keys(d.state.ways).find(w => d.state.ways[w].on && !now.ways[w]?.on), off = Object.keys(d.state.ways).find(w => !d.state.ways[w].on && !d.state.ways[w].tripped && now.ways[w]?.on);
    if ((d.state.on && !now.on) || up) return { text: 'This test needs the power on. Press “Switch it on”, and the breakers go back up.', until: ACT('power-on'), tool: 'power' };
    if (off) return { text: `Switch ${breakerName(inst, `${id}.${off}`)} off.`, point: `${id}.${off}.L`, until: ACT('way'), tool: 'Hand' };
    if (!d.state.on && now.on) return { text: 'Main switch off.', point: `${id}.main`, until: ACT('main'), tool: 'Hand' };
  }
  const { a, b } = clue, name = METER[clue.instrument], both = `${cap(pairOf(inst, a, b))}`, { probes } = s;
  if (s.instrument !== clue.instrument) return { text: `Next test: ${clueWords(inst, clue)}. Get the ${name} out.`, until: ACT('measure'), tool: TOOL[clue.instrument] };
  if (a === b) return { text: `${cap(name)} on ${oneScrew(inst, a)}.`, point: a, until: ACT('measure') };
  const other = probes.a && probes.b ? null : probes.a ?? probes.b, point = other === a ? b : a; return { text: `${both}. ${other === a || other === b ? 'Now the other probe.' : 'One probe on each.'}`, point, until: ACT('measure') };
}
export const isClue = (c: Clue, i: Instrument, a: string, b: string) => c.instrument === i && ((c.a === a && c.b === b) || (c.a === b && c.b === a));

/** Nothing had cleared this one yet. What test would have? Works it through the way Mo would, so it never points at who did it. */
export function wouldClear(call: CallOut, inst: Installation, id: string, left: string[]): string | null {
  let now = inst, still = left.includes(id) ? left : [...left, id];
  for (let go = 0; go < 8; go++) {
    const clue = callouts.nextTest(call, now, still); if (!clue) return null; now = arrange(call, now, clue);
    if (clue.power === 'on' && callouts.clearedByLooking(call, now).includes(id)) return `Switch on and watch: ${sightWords(now, engine.solve(now)).replace(/\.$/, '')}. That alone would have cleared it.`;
    const out = callouts.clearedByTest(call, now, clue.instrument, clue.a, clue.b); if (out.includes(id)) return `This would have told you: ${clueWords(now, clue)}.`;
    const rest = still.filter(x => !out.includes(x)); if (rest.length === still.length) return null; still = rest;
  }
  return null;
}
