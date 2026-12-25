import type { Action, CoreEndRef, DeviceSpec, DeviceState, Installation, TerminalRef, WireSpec, WiringLevel } from '../shared/types';
import { isolation } from './isolation';

function initialState(spec: DeviceSpec, startsLive: boolean): DeviceState {
  const given = spec.state ?? {};
  // "Mains already on when the player arrives" covers the origin only. Light switches stay as drawn.
  const origin = spec.type === 'supply' || spec.type === 'consumer-unit';
  const on = startsLive && origin;
  const ways: DeviceState['ways'] = {};
  const ratings: Record<string, number> = {};
  for (const w of spec.props?.ways ?? []) {
    ways[w.id] = { on: on && w.kind !== 'spare', ...given.ways?.[w.id] };
    ratings[w.id] = given.ratings?.[w.id] ?? w.rating;
  }
  return {
    on: given.on ?? on,
    ways,
    blown: given.blown ?? false,
    fuse: given.fuse ?? spec.props?.fuse ?? spec.props?.load?.fuse ?? 13,
    ratings,
    boardRcdTripped: given.boardRcdTripped ?? false,
  };
}

export function createInstallation(level: WiringLevel): Installation {
  const inst: Installation = { devices: {}, cables: {}, landings: {}, sleeves: {}, wires: {}, faults: structuredClone(level.faults ?? []), ...(level.callOut && { culprit: level.callOut.guilty }) };
  for (const spec of level.devices) {
    inst.devices[spec.id] = { spec: structuredClone(spec), state: initialState(spec, level.startsLive ?? false) };
  }
  for (const spec of level.cables) {
    inst.cables[spec.id] = { spec: structuredClone(spec), csa: spec.csa };
    spec.ends.forEach((end, e) => {
      for (const core of spec.cores) inst.landings[`${spec.id}:${e}:${core.id}`] = end.landed?.[core.id] ?? null;
    });
  }
  for (const wire of level.wires ?? []) inst.wires[wire.id] = { ...wire };
  return inst;
}

/** Copy that is safe to change. Specs are shared: the engine never writes to them. */
export function cloneInstallation(inst: Installation): Installation {
  const devices: Installation['devices'] = {};
  for (const [id, d] of Object.entries(inst.devices)) {
    const ways: DeviceState['ways'] = {};
    for (const [w, s] of Object.entries(d.state.ways ?? {})) ways[w] = { ...s };
    devices[id] = { spec: d.spec, state: { ...d.state, ways, ratings: { ...d.state.ratings } } };
  }
  const cables: Installation['cables'] = {};
  for (const [id, c] of Object.entries(inst.cables)) cables[id] = { ...c };
  return { devices, cables, landings: { ...inst.landings }, sleeves: { ...inst.sleeves }, wires: { ...inst.wires }, faults: [...inst.faults], ...(inst.culprit !== undefined && { culprit: inst.culprit }) };
}

export function applySolution(level: WiringLevel, before: Installation): { inst: Installation; log: Action[] } {
  const inst = cloneInstallation(before);
  const s = level.solution;
  const touches: Action[] = [];

  for (const id of s.removeWires ?? []) {
    delete inst.wires[id];
    touches.push({ t: 'touch', ref: id });
  }
  for (const [end, terminal] of Object.entries(s.landings ?? {}) as Array<[CoreEndRef, TerminalRef]>) {
    if (inst.landings[end] === terminal) continue;
    inst.landings[end] = terminal;
    touches.push({ t: 'touch', ref: end });
  }
  Object.assign(inst.sleeves, s.sleeves);

  const same = (a: Omit<WireSpec, 'id'>, b: WireSpec) =>
    (a.from === b.from && a.to === b.to) || (a.from === b.to && a.to === b.from);
  let n = 0;
  for (const wire of s.wires ?? []) {
    if (Object.values(inst.wires).some(w => same(wire, w))) continue;
    do n++; while (inst.wires[`answer-${n}`]);
    inst.wires[`answer-${n}`] = { ...wire, id: `answer-${n}` };
    touches.push({ t: 'touch', ref: wire.from });
  }

  for (const [cable, csa] of Object.entries(s.csa ?? {})) if (inst.cables[cable]) inst.cables[cable].csa = csa;
  for (const [ref, amps] of Object.entries(s.ratings ?? {})) {
    const dot = ref.indexOf('.');
    const device = inst.devices[ref.slice(0, dot)];
    if (device) device.state.ratings[ref.slice(dot + 1)] = amps;
  }
  for (const [id, amps] of Object.entries(s.fuses ?? {})) {
    const device = inst.devices[id];
    if (device) Object.assign(device.state, { fuse: amps, blown: false });
  }

  // The wiring goes in as soon as the job is safely isolated, or first thing if it never needed isolating.
  const log = [...(s.log ?? [])];
  if (!log.some(a => a.t === 'touch') && touches.length) {
    let at = 0;
    for (let i = 1; i <= log.length; i++) if (isolation(level, log.slice(0, i)).complete) { at = i; break; }
    log.splice(at, 0, ...touches);
  }
  if (!log.some(a => a.t === 'power-on')) log.push({ t: 'power-on' });
  return { inst, log };
}
