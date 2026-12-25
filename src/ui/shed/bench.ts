/** The Shed's bench as data: what's in the bin, starting layouts, saving and loading. No React. */
import { engine } from '../engine';
import { TERMINALS, terminalsOf } from '../../shared/devices';
import type { Csa, DeviceSpec, Installation, LoadSpec, WireColour, WireSpec, WiringLevel } from '../../shared/types';
import { isOrigin } from '../board/edit';
import { layoutOf, terminalPos } from '../board/layout';

export const BENCH = { w: 2000, h: 1200 };
export const REEL_COLOURS: WireColour[] = ['brown', 'blue', 'green-yellow', 'black', 'grey', 'bench-red'];
export const SIZES: Csa[] = [1, 1.5, 2.5, 6, 10, 16];
export const LOADS: LoadSpec[] = [
  { name: 'Kettle', watts: 2800, art: 'kettle', fuse: 13 }, { name: 'Toaster', watts: 900, art: 'toaster', fuse: 5 }, { name: 'Lamp', watts: 40, art: 'lamp', classI: false, fuse: 3 },
  { name: 'Telly', watts: 120, art: 'telly', classI: false, fuse: 5 }, { name: 'Fan heater', watts: 3000, art: 'heater', fuse: 13 },
];
export const FIXED: LoadSpec[] = [
  { name: 'Shower', watts: 9500, art: 'shower' }, { name: 'Oven', watts: 3000, art: 'oven' }, { name: 'Hob', watts: 7000, art: 'hob' }, { name: 'Fan', watts: 30, art: 'fan', classI: false },
  { name: 'Immersion', watts: 3000, art: 'immersion' }, { name: 'Car charger', watts: 7200, art: 'ev' }, { name: 'Boiler', watts: 150, art: 'boiler' }, { name: 'Christmas tree', watts: 60, art: 'tree' },
];
export interface Part { id: string; name: string; group: string; spec: Omit<DeviceSpec, 'id' | 'x' | 'y'> }
const part = (group: string, id: string, name: string, type: DeviceSpec['type'], props: DeviceSpec['props'] = {}): Part => ({ id, name, group, spec: { type, props } });
const ways = [{ id: 'W1', label: 'Lights', kind: 'rcbo' as const, rating: 6 }, { id: 'W2', label: 'Sockets', kind: 'rcbo' as const, rating: 32 }, { id: 'W3', label: 'Extra', kind: 'mcb' as const, rating: 16 }].map(w => ({ ...w, ratingOptions: [6, 16, 20, 32, 40] }));
export const BIN: Part[] = [
  part('Where it comes from', 'supply', 'Meter and main fuse', 'supply'), part('Where it comes from', 'board', 'Consumer unit', 'consumer-unit', { ways }), part('Where it comes from', 'old-board', 'Board with one RCD', 'consumer-unit', { boardRcd: true, ways: ways.map(w => ({ ...w, kind: 'mcb' as const })) }), part('Where it comes from', 'met', 'Main earth terminal', 'met'), part('Where it comes from', 'plug', 'Plug', 'plug-13a', { fuse: 3, fuseOptions: [3, 5, 13] }),
  part('Lights', 'rose', 'Ceiling rose', 'ceiling-rose', { watts: 9 }), part('Lights', 'light', 'Light fitting', 'light', { watts: 60 }),
  part('Switches', 'sw1', 'Light switch', 'switch-1way'), part('Switches', 'sw2', 'Two-way switch', 'switch-2way'), part('Switches', 'swi', 'Intermediate', 'switch-intermediate'), part('Switches', 'smart', 'Smart switch', 'switch-smart'), part('Switches', 'pull', 'Pull cord', 'pull-cord'), part('Switches', 'dp', '20 A switch', 'dp-switch'), part('Switches', 'cooker', 'Cooker switch', 'cooker-switch'),
  part('Power', 'socket', 'Socket', 'socket', { load: LOADS[0] }), part('Power', 'double', 'Double socket', 'socket', { gangs: 2, load: LOADS[1] }), part('Power', 'fcu', 'Fused spur', 'fcu', { fuse: 3, fuseOptions: [3, 5, 13] }), part('Power', 'connector', 'Connector', 'connector'), part('Power', 'appliance', 'Fixed appliance', 'appliance', { load: FIXED[0] }), part('Power', 'pipe', 'Water pipe', 'pipe', { pipe: 'water' }),
  part('Bench', 'battery', 'Battery', 'battery', { volts: 6 }), part('Bench', 'bulb', 'Bench bulb', 'bulb-lv', { volts: 6, watts: 3 }), part('Bench', 'knife', 'Knife switch', 'switch-lv'), part('Bench', 'resistor', 'Resistor', 'resistor', { ohms: 12 }),
];
export function benchLevel(devices: DeviceSpec[] = [], wires: WireSpec[] = [], csa: Csa = 1.5): WiringLevel {
  return { id: 'shed', kind: 'wiring', chapter: '', title: 'The Shed', address: '', learn: 'Any parts, any wiring. See what happens.', intro: [], debrief: '', unlocks: [], pay: 0, board: { ...BENCH, scene: 'bench' }, devices, cables: [], wires, wirePalette: REEL_COLOURS.map(colour => ({ colour, csa })), instruments: ['voltage-indicator', 'continuity', 'clamp', 'socket-tester'], goals: [], hints: [], solution: {} };
}
export const place = (i: Installation, spec: DeviceSpec): Installation => ({ ...i, devices: { ...i.devices, [spec.id]: engine.createInstallation(benchLevel([spec])).devices[spec.id] } });
export function newId(i: Installation, base: string) { let n = 1; while (i.devices[`${base}${n}`]) n++; return `${base}${n}`; }
/** Room left round a part for its wires and whatever is plugged into it. */
const extent = (d: DeviceSpec) => { const l = layoutOf(d); return { x0: l.x0, x1: l.x1, y0: l.y0 - 60, y1: d.type === 'ceiling-rose' ? 290 : d.type === 'socket' ? l.y1 + 160 : l.y1 + 40 }; };
/** First clear space, nearest to where the player is looking. */
export function clearSpot(i: Installation, spec: Omit<DeviceSpec, 'x' | 'y'>, near: { x: number; y: number }): { x: number; y: number } {
  const me = extent({ ...spec, x: 0, y: 0 } as DeviceSpec), taken = Object.values(i.devices).map(d => { const e = extent(d.spec); return { x0: d.spec.x + e.x0, x1: d.spec.x + e.x1, y0: d.spec.y + e.y0, y1: d.spec.y + e.y1 }; });
  const runs = Object.values(i.wires).flatMap(w => { const a = terminalPos(i, w.from), b = terminalPos(i, w.to); return a && b ? [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map(t => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })) : []; });
  let best = near, cost = Infinity;
  for (let x = 160; x <= BENCH.w - 160; x += 40) for (let y = 160; y <= BENCH.h - 160; y += 40) {
    let k = Math.hypot(x - near.x, (y - near.y) * 1.2);
    for (const t of taken) { const ox = Math.min(x + me.x1, t.x1) - Math.max(x + me.x0, t.x0), oy = Math.min(y + me.y1, t.y1) - Math.max(y + me.y0, t.y0); if (ox > 0 && oy > 0) k += 800 + Math.min(ox, oy) * 6; }
    for (const p of runs) if (p.x > x + me.x0 && p.x < x + me.x1 && p.y > y + me.y0 && p.y < y + me.y1) k += 220;
    if (y + me.y1 > BENCH.h || y + me.y0 < 0 || x + me.x1 > BENCH.w || x + me.x0 < 0) k += 500;
    if (k < cost) { cost = k; best = { x, y }; }
  }
  return best;
}
export function bin(i: Installation, id: string): Installation {
  const devices = { ...i.devices }; delete devices[id];
  return { ...i, devices, wires: Object.fromEntries(Object.entries(i.wires).filter(([, w]) => !w.from.startsWith(`${id}.`) && !w.to.startsWith(`${id}.`))) };
}
/** Change what a part is (its load, its fault) without losing how it is set. */
export function tweak(i: Installation, id: string, props: DeviceSpec['props']): Installation {
  const d = i.devices[id]; return d ? { ...i, devices: { ...i.devices, [id]: { ...d, spec: { ...d.spec, props: { ...d.spec.props, ...props } } } } } : i;
}
export const move = (i: Installation, id: string, at: { x: number; y: number }): Installation => {
  const d = i.devices[id]; if (!d) return i; const l = layoutOf(d.spec), x = Math.max(-l.x0, Math.min(BENCH.w - l.x1, at.x)), y = Math.max(-l.y0, Math.min(BENCH.h - l.y1, at.y));
  return { ...i, devices: { ...i.devices, [id]: { ...d, spec: { ...d.spec, x, y } } } };
};

const D = (id: string, p: string, x: number, y: number, props?: DeviceSpec['props']): DeviceSpec => { const b = BIN.find(q => q.id === p)!.spec; return { ...b, id, x, y, props: { ...b.props, ...props } }; };
const w = (from: string, to: string, colour: WireColour, csa: Csa = 1.5) => ({ from, to, colour, csa });
const feed = [w('supply1.L', 'board1.IN.L', 'brown', 16), w('supply1.N', 'board1.IN.N', 'blue', 16), w('supply1.E', 'board1.IN.E', 'green-yellow', 10)];
const ids = (ws: Array<Omit<WireSpec, 'id'>>): WireSpec[] => ws.map((x, n) => ({ ...x, id: `w${n + 1}` }));
export const STARTERS: Array<{ id: string; name: string; devices: DeviceSpec[]; wires: WireSpec[] }> = [
  { id: 'socket', name: 'Kettle on a socket', devices: [D('supply1', 'supply', 250, 320), D('board1', 'board', 620, 560), D('socket1', 'socket', 1150, 420)], wires: ids([...feed, w('board1.W2.L', 'socket1.L', 'brown', 2.5), w('board1.W2.N', 'socket1.N', 'blue', 2.5), w('board1.W2.E', 'socket1.E', 'green-yellow', 2.5)]) },
  { id: 'light', name: 'Light and a switch', devices: [D('supply1', 'supply', 250, 320), D('board1', 'board', 620, 640), D('rose1', 'rose', 1080, 280), D('sw11', 'sw1', 1500, 520)], wires: ids([...feed, w('board1.W1.L', 'rose1.LOOP', 'brown'), w('board1.W1.N', 'rose1.N', 'blue'), w('board1.W1.E', 'rose1.E', 'green-yellow'), w('rose1.LOOP', 'sw11.COM', 'brown'), w('sw11.L1', 'rose1.SL', 'brown'), w('rose1.E', 'sw11.E', 'green-yellow')]) },
  { id: 'bench', name: 'Battery and two bulbs', devices: [D('battery1', 'battery', 600, 720), D('knife1', 'knife', 900, 380), D('bulb1', 'bulb', 1250, 420), D('bulb2', 'bulb', 1250, 760)], wires: ids([w('battery1.+', 'knife1.A', 'bench-red')]) },
  { id: 'empty', name: 'Empty bench', devices: [], wires: [] },
];

export function pack(i: Installation): string {
  return JSON.stringify({ v: 1, devices: Object.values(i.devices).map(d => ({ ...d.spec, state: { on: isOrigin(d.spec.type) ? false : d.state.on, fuse: d.state.fuse, ratings: d.state.ratings } })), wires: Object.values(i.wires) });
}
/** Saved benches come from storage, so trust nothing: bad parts and dangling wires are dropped. */
export function unpack(text: string | null): Installation | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text) as { devices?: DeviceSpec[]; wires?: WireSpec[] };
    const devices = (o.devices ?? []).filter(d => d && typeof d.id === 'string' && Number.isFinite(d.x) && Number.isFinite(d.y) && (d.type in TERMINALS || d.type === 'consumer-unit'));
    const terms = new Set(devices.flatMap(d => terminalsOf(d).map(t => `${d.id}.${t.id}`)));
    const wires = (o.wires ?? []).filter(x => x && typeof x.id === 'string' && terms.has(x.from) && terms.has(x.to));
    return engine.createInstallation(benchLevel(devices, wires));
  } catch { return null; }
}
