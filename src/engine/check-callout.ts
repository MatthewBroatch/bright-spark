/**
 * Is this call-out fair? For tests only: nothing in the game imports it.
 *
 *   import { checkCallOut } from '../../engine/check-callout';
 *   test('half the sockets dead', () => expect(checkCallOut(call)).toEqual([]));
 *
 * Each line it returns names the cause and says what is wrong. `tellCallOut(call)` prints how each hunt goes.
 */
import type { Action, CallOut, Cause, Clue, Goal, Installation, TerminalRef, WiringLevel } from '../shared/types';
import { SWITCH_TYPES, terminalsOf } from '../shared/devices';
import { callouts, follow, hunt } from './callouts';
import { poles } from './circuit';
import { checkGoals } from './goals';
import { cloneInstallation, createInstallation } from './installation';
import { measure } from './instruments';
import { isolation } from './isolation';
import { settle } from './solve';
import { soundInstallation, soundLevel, stateOf } from './trouble';

/** Goals about how the player went about it, and "is it still broken?", which is true of any guilty cause. */
const PAPERWORK: Array<Goal['kind']> = ['fault-found', 'no-waste', 'mended', 'isolated-first', 'measure'];

export function checkCallOut(call: CallOut): string[] {
  const slips = spelling(call);
  if (slips.length) return slips;              // the rest would only blow up or repeat it
  return [...soundness(call), ...call.causes.flatMap(c => [...justice(call, c), ...solvable(call, c)]), ...lookalikes(call)];
}

// ───────────────────────── Does it all refer to something? ─────────────────────────

function spelling(call: CallOut): string[] {
  const out: string[] = [];
  const devices = new Map(call.circuit.devices.map(d => [d.id, d])), cables = new Map(call.circuit.cables.map(c => [c.id, c]));
  const terminals = new Set(call.circuit.devices.flatMap(d => terminalsOf(d).map(t => `${d.id}.${t.id}`)));
  const ends = new Set(call.circuit.cables.flatMap(c => [0, 1].flatMap(e => c.cores.map(k => `${c.id}:${e}:${k.id}`))));
  const twice = (ids: string[]) => ids.filter((id, i) => ids.indexOf(id) !== i);
  for (const id of twice(call.causes.map(c => c.id))) out.push(`Two causes are called “${id}”. Give each its own id.`);
  for (const id of twice(call.causes.flatMap(c => c.faults?.map(f => f.id) ?? []))) out.push(`Two faults are called “${id}”. Fault ids must be different across the whole call-out.`);
  if (call.causes.length < 4 || call.causes.length > 6) out.push(`There are ${call.causes.length} suspects. A call-out has four to six.`);
  for (const [end, t] of Object.entries(soundInstallation(call).landings)) if (t && !terminals.has(t)) out.push(`Sound circuit: ${end} is landed on ${t}, which doesn’t exist.`);
  for (const c of call.causes) {
    const bad = (what: string) => out.push(`${c.id}: ${what}`);
    if (!devices.has(c.at) && !cables.has(c.at) && !terminals.has(c.at)) bad(`at “${c.at}” isn’t a device, cable or terminal.`);
    if (!c.faults?.length && !Object.keys(c.landings ?? {}).length && !stateOf(c).length) bad('has nothing wrong with it. It needs a fault, a landing or a state.');
    for (const f of c.faults ?? []) {
      if (f.kind === 'device') { if (!devices.has(f.device)) bad(`fault ${f.id} is on “${f.device}”, which doesn’t exist.`); }
      else if (f.kind === 'loose-terminal') { if (!terminals.has(f.terminal)) bad(`fault ${f.id} is at “${f.terminal}”, which doesn’t exist.`); }
      else {
        const cable = cables.get(f.cable);
        if (!cable) bad(`fault ${f.id} is in cable “${f.cable}”, which doesn’t exist.`);
        else for (const k of f.kind === 'open-core' ? [f.core] : f.cores) if (!cable.cores.some(x => x.id === k)) bad(`fault ${f.id}: cable ${f.cable} has no core “${k}”.`);
      }
    }
    for (const [end, t] of Object.entries(c.landings ?? {})) {
      if (!ends.has(end)) bad(`landing “${end}” isn’t a core end. They look like "cable:0:L".`);
      else if (t !== null && !terminals.has(t)) bad(`landing ${end} goes to “${t}”, which doesn’t exist.`);
      else if ((soundInstallation(call).landings[end] ?? null) === t) bad(`landing ${end} is where the sound circuit already has it.`);
    }
    for (const id of Object.keys(c.state ?? {})) if (!devices.has(id)) bad(`state is for “${id}”, which doesn’t exist.`);
  }
  return out;
}

// ───────────────────────── Goals ─────────────────────────

const required = (goals: Goal[]) => goals.filter(g => !g.optional);
const failing = (lvl: WiringLevel, inst: Installation, log: Action[], goals: Goal[]) => {
  const results = new Map(checkGoals(lvl, inst, log).map(r => [r.id, r]));
  return goals.filter(g => !results.get(g.id)!.pass).map(g => `${g.id} (${results.get(g.id)!.hint ?? g.kind})`);
};

function soundness(call: CallOut): string[] {
  const lvl: WiringLevel = { ...soundLevel(call), goals: callouts.level(call, call.causes[0].id).goals.filter(g => !PAPERWORK.includes(g.kind)) };
  const inst = createInstallation(lvl);
  const out = failing(lvl, inst, [], lvl.goals).map(f => `Sound circuit: with nothing wrong, it still fails ${f}`);
  const { events } = settle(inst);
  if (events.length) out.push(`Sound circuit: switched as it starts, with nothing wrong, there is a ${events[0].kind}.`);
  return out;
}

/** Off, lock, prove, test, prove, using real readings. Null if there is nowhere on the job to prove it dead. */
export function deadLog(call: CallOut, guilty: string, mended: string): Action[] | null {
  const lvl = callouts.level(call, guilty), inst = follow(call, createInstallation(lvl), { power: 'off' });
  const offs: Action[] = Object.values(inst.devices).flatMap(d => Object.entries(d.state.ways).filter(([, w]) => w.locked).flatMap(([way]): Action[] => [
    { t: 'way', device: d.spec.id, way, on: false }, { t: 'lock', device: d.spec.id, way }]));
  const last: Action[] = [{ t: 'prove' }, { t: 'accuse', fault: mended }, { t: 'power-on' }];
  const tests: Action[] = [];
  const done = () => { const all: Action[] = [...offs, { t: 'prove' }, ...tests, ...last]; return isolation(lvl, all).complete ? all : null; };
  const places: Array<[TerminalRef, TerminalRef, TerminalRef]> = Object.values(inst.devices).flatMap(({ spec }) => {
    const p = poles(spec);
    if (spec.type === 'consumer-unit') return (spec.props?.ways ?? []).filter(w => w.kind !== 'spare').map((w): [string, string, string] => [`${spec.id}.${w.id}.L`, `${spec.id}.${w.id}.N`, `${spec.id}.${w.id}.E`]);
    return p && terminalsOf(spec).some(t => t.id === 'E') ? [[`${spec.id}.${spec.type === 'ceiling-rose' ? 'LOOP' : p.line[0]}`, `${spec.id}.${p.neutral[0]}`, `${spec.id}.E`]] : [];
  });
  for (const [l, n, e] of places) {
    for (const [a, b] of [[l, n], [l, e], [n, e]]) {
      const value = measure(inst, 'voltage-indicator', a, b).value;
      if (value !== null && value < 12) tests.push({ t: 'measure', instrument: 'voltage-indicator', a, b, value });
    }
    const log = done();
    if (log) return log;
  }
  return null;
}

function justice(call: CallOut, cause: Cause): string[] {
  const out: string[] = [];
  const lvl = callouts.level(call, cause.id), inst = createInstallation(lvl);
  const symptoms = required(lvl.goals).filter(g => !PAPERWORK.includes(g.kind));
  if (!failing(lvl, inst, [], symptoms).length) out.push(`${cause.id}: when it’s guilty, every goal passes, so the customer has nothing to ring about. Add a goal it breaks, or make the fault worse.`);

  const log = deadLog(call, cause.id, cause.id);
  if (!log) out.push(`${cause.id}: there is nowhere to prove this job dead, so it can’t be isolated first.`);
  const mended = callouts.mend(call, inst, cause.id);
  for (const f of failing(lvl, mended, log ?? [], lvl.goals.filter(g => log || !PAPERWORK.includes(g.kind)))) out.push(`${cause.id}: mended, it still fails ${f}`);

  for (const other of call.causes) {
    if (other.id === cause.id) continue;
    const wrong = callouts.mend(call, inst, other.id);
    if (!failing(lvl, wrong, [], symptoms).length && failing(lvl, inst, [], symptoms).length) out.push(`${cause.id}: mending “${other.id}” instead puts it right, so there are two right answers.`);
  }
  return out;
}

// ───────────────────────── Can it be worked out? ─────────────────────────

const words = (c: Clue) => [
  ...Object.entries(c.set ?? {}).map(([id, on]) => `${id} ${on ? 'on' : 'off'}`),
  ...Object.entries(c.land ?? {}).map(([end, t]) => (t ? `${end} back to ${t}` : `${end} off`)),
  `${c.instrument} ${c.a === c.b ? c.a : `${c.a} to ${c.b}`}, power ${c.power}`,
].join(', ');

function solvable(call: CallOut, cause: Cause): string[] {
  const { left, clues } = hunt(call, cause.id);
  if (!left.includes(cause.id)) return [`${cause.id}: ENGINE BUG, tell Ohm. It was cleared while guilty, by: ${clues.map(words).join('; ')}`];
  return left.length > 1 ? [`${cause.id}: the tests run out with ${left.filter(id => id !== cause.id).map(id => `“${id}”`).join(' and ')} still in the running. After: ${clues.map(words).join('; ') || 'no tests at all'}.`] : [];
}

function lookalikes(call: CallOut): string[] {
  const out: string[] = [];
  const switches = call.circuit.devices.filter(d => SWITCH_TYPES.includes(d.type)).map(d => d.id);
  call.causes.forEach((x, i) => {
    for (const y of call.causes.slice(i + 1)) {
      const inst = createInstallation(callouts.level(call, x.id));
      const flicked = [inst, ...switches.map(id => { const next = cloneInstallation(inst); next.devices[id].state.on = !next.devices[id].state.on; return next; })];
      if (flicked.some(f => callouts.clearedByLooking(call, f).includes(y.id)) || callouts.nextTest(call, inst, [x.id, y.id])) continue;
      out.push(`${x.id} and ${y.id}: nothing in the van can tell these two apart. Move one, change what’s wrong with it, or allow another instrument (now: ${call.instruments.join(', ')}).`);
    }
  });
  return out;
}

/** How each hunt goes, in words: worth reading when writing a case. */
export function tellCallOut(call: CallOut): string {
  return call.causes.map(c => {
    const { looked, clues, left } = hunt(call, c.id);
    const seen = looked.length === 1 ? 'Looking and flicking switches gives it away: no test needed.' : `After looking: ${looked.join(', ')}.`;
    return [`${c.id} (${clues.length} tests) ${seen}`, ...clues.map((x, i) => `  ${i + 1}. ${words(x)}`), ...(left.length > 1 ? [`  STUCK on ${left.join(', ')}`] : [])].join('\n');
  }).join('\n');
}
