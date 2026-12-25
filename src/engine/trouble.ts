/** A call-out's circuit as it should be, what each cause does to it, and whether that is still there. */
import type { CallOut, Cause, DeviceState, Installation, WiringLevel } from '../shared/types';
import { createInstallation } from './installation';

/** The sound circuit as an ordinary job. Its goals are the call-out's own, without the shared ones. */
export function soundLevel(call: CallOut): WiringLevel {
  return {
    id: call.id, kind: 'wiring', chapter: 'call-outs', title: call.title, address: call.address, client: call.client, learn: call.learn,
    intro: call.ring, debrief: '', realLife: call.realLife, unlocks: [], pay: call.pay,
    ...(call.outro && { outro: call.outro }), ...(call.reactions && { reactions: call.reactions }),
    ...call.circuit, instruments: call.instruments, startsLive: true, hints: [], solution: {},
  };
}

/** What to compare the player's wiring with. On a call-out the job starts broken, so go by the sound circuit. */
export const soundVersion = (level: WiringLevel): WiringLevel => (level.callOut ? soundLevel(level.callOut.call) : level);

const sounds = new WeakMap<CallOut, Installation>();
/** The sound circuit, switched as the customer had it. Shared: never write to it. */
export function soundInstallation(call: CallOut): Installation {
  let inst = sounds.get(call);
  if (!inst) sounds.set(call, inst = createInstallation(soundLevel(call)));
  return inst;
}

export const causeOf = (call: CallOut, id: string | null | undefined): Cause | undefined => call.causes.find(c => c.id === id);

/** One bit of state a cause sets. A breaker is a bit of its own. */
type Item = { device: string; value: unknown } & ({ key: 'on' | 'blown' | 'fuse' | 'boardRcdTripped' } | { key: 'ways' | 'ratings'; way: string });
export function stateOf(cause: Cause): Item[] {
  return Object.entries(cause.state ?? {}).flatMap(([device, s]) => (Object.entries(s) as Array<[keyof DeviceState, unknown]>).flatMap(([key, value]): Item[] => (
    key === 'ways' || key === 'ratings'
      ? Object.entries(value as object).map(([way, v]: [string, unknown]) => ({ device, key, way, value: v }))
      : [{ device, key, value }])));
}
const flat = (v: unknown) => (v && typeof v === 'object' ? !!(v as { on?: boolean }).on : v);
export const same = (a: unknown, b: unknown) => flat(a) === flat(b);
export function readState(inst: Installation, i: Item): unknown {
  const s = inst.devices[i.device]?.state;
  return s && ('way' in i ? s[i.key][i.way] : s[i.key]);
}
/** Writes to `inst`, which must be a copy. */
export function writeState(inst: Installation, i: Item, value: unknown): void {
  const s = inst.devices[i.device]?.state as unknown as Record<string, unknown> | undefined;
  if (!s) return;
  if ('way' in i) (s[i.key] as Record<string, unknown>)[i.way] = value && typeof value === 'object' ? { ...value } : value;
  else s[i.key] = value;
}

/** A broken part is still in there: a damaged cable, a loose screw, a dud appliance, a dead or wrong fuse. */
export function brokenStill(call: CallOut, inst: Installation, id: string): boolean {
  const cause = causeOf(call, id);
  if (!cause) return false;
  const mine = new Set(cause.faults?.map(f => f.id));
  if (inst.faults.some(f => mine.has(f.id))) return true;
  const sound = soundInstallation(call);
  // Positions of switches and breakers are the player's to move. A part is not.
  return stateOf(cause).some(i => (i.key === 'blown' || i.key === 'fuse' || i.key === 'ratings') && !same(readState(sound, i), i.value) && same(readState(inst, i), i.value));
}

/** Nothing broken and every wire it had moved is home. A wire the player has only taken off is not home yet. */
export function putRight(call: CallOut, inst: Installation, id: string): boolean {
  const ends = Object.keys(causeOf(call, id)?.landings ?? {}), sound = soundInstallation(call);
  return !troubleStill(call, inst, id) && ends.every(end => (inst.landings[end] ?? null) === (sound.landings[end] ?? null));
}

/** That, or a wire still sitting where it shouldn't, or a switch still where somebody left it. */
export function troubleStill(call: CallOut, inst: Installation, id: string): boolean {
  const cause = causeOf(call, id), sound = soundInstallation(call);
  if (!cause) return false;
  return brokenStill(call, inst, id)
    || Object.entries(cause.landings ?? {}).some(([end, t]) => (inst.landings[end] ?? null) === t && (sound.landings[end] ?? null) !== t)
    || stateOf(cause).some(i => !same(readState(sound, i), i.value) && same(readState(inst, i), i.value));
}
