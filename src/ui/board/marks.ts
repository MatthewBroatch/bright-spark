/** Where the mark for each terminal is printed, and how big. Pure, so every device can be checked. */
import type { DeviceSpec, DeviceType } from '../../shared/types';
import { terminalsOf } from '../../shared/devices';
import { layoutOf, polar } from './layout';

export interface Mark { text: string; /** middle of the letters, from the middle of the screw */ x: number; y: number; size: number; /** white on a dark box, or ink on a light one */ dark: boolean }
const DARK_BOX = new Set<DeviceType>(['switch-1way', 'switch-2way', 'switch-intermediate', 'pull-cord', 'switch-smart', 'socket', 'fcu', 'dp-switch', 'cooker-switch', 'light', 'appliance', 'supply']);
/** On a big screen these rely on what's drawn on them, and on hovering. */
const PLAIN = new Set<DeviceType>(['consumer-unit', 'battery', 'connector', 'met', 'pipe', 'resistor', 'bulb-lv', 'switch-lv']);
type Spot = [x: number, y: number, max?: number];
/** Phones: clear of the wires, the screw next door and anything drawn there. Everything else sits just inside its screw. */
const SPOTS: Partial<Record<DeviceType, Record<string, Spot>>> = {
  'ceiling-rose': { E: [33, 0] }, 'plug-13a': { E: [-33, 0], L: [-33, 0] }, 'switch-1way': { COM: [-3, 35, 26] }, 'switch-2way': { COM: [-5, 35, 24], L1: [3, 35], L2: [2, 35] }, 'pull-cord': { COM: [-6, 35, 24], L1: [4, 35] }, 'switch-smart': { OUT: [0, 35, 24] },
  'connector': { C: [0, -29, 24] }, 'met': { E: [-38, 0] }, 'pipe': { E: [0, -36] }, 'switch-lv': { A: [0, 29], B: [0, 29] }, 'resistor': { A: [0, 25], B: [0, 25] },
};
const UNIT: Record<string, Spot> = { 'IN.L': [-11, 29, 26], 'IN.N': [11, 29, 26], 'IN.E': [0, 30, 26], E: [-4, 29, 26], N: [3, 29, 26], L: [0, 26, 26] };

/** Letters a phone can read however far out the job starts. */
export const markSize = (k: number) => Math.min(32, Math.max(24.7, 13.2 / k));
/** The mark for one terminal. `size` is the phone's lettering; leave it out on a big screen. */
export function markOf(d: DeviceSpec, id: string, size?: number): Mark | null {
  const p = layoutOf(d).terms[id], label = terminalsOf(d).find(t => t.id === id)?.label ?? ''; if (!p) return null;
  const text = d.type === 'connector' ? 'JOIN' : label.replace(/ (supply|load)$/, ''), dark = DARK_BOX.has(d.type);
  const side = d.type === 'switch-intermediate' && id !== 'E' ? { x: (p.x < 0 ? 1 : -1) * 30, y: 0 } : null;
  if (!size) return PLAIN.has(d.type) ? null : { text, dark, size: 19, ...(d.type === 'plug-13a' && id === 'L' ? { x: -31, y: 0 } : side ?? polar({ x: 0, y: 0 }, p.a + 180, 32)) };
  if (d.type === 'battery') return null;   // a big + and − are moulded into it
  const s = d.type === 'consumer-unit' ? UNIT[id] ?? UNIT[id.slice(id.lastIndexOf('.') + 1)] : SPOTS[d.type]?.[id];
  return { text, dark, size: Math.min(size, s?.[2] ?? 99), ...(s ? { x: s[0], y: s[1] } : side ? { x: side.x * 1.15, y: 0 } : polar({ x: 0, y: 0 }, p.a + 180, 35)) };
}
