/** What every terminal is, in plain words. One source for hover, tap, dragging, the keyboard and screen readers. */
import type { DeviceSpec, DeviceState, DeviceType, Installation, TerminalRef } from '../../shared/types';
import { terminalsOf } from '../../shared/devices';
import { splitRef } from './layout';

export interface TermWords { /** "L: live in" */ name: string; /** what it does, never which wire this job wants */ text: string; /** the name strip of the thing it's on */ where: string }
type W = [name: string, text: string];
const EARTH: W = ['Earth', 'The way out for a fault. The earth goes here: green and yellow, or bare copper.'], BOX: W = ['Earth', 'In the back box. The way out for a fault.'];
const LIVE: W = ['L: live', 'Brings the power in. Brown goes here.'], NEUTRAL: W = ['N: neutral', 'The way home for the current. Blue goes here.'];
const isolator = (through: string): Record<string, W> => ({
  'IN.L': ['Supply L: live in', 'Power comes in here. Live even when this is switched off.'], 'IN.N': ['Supply N: neutral in', 'The way home to the board.'],
  'OUT.L': ['Load L: live out', `On to the appliance, through the ${through}.`], 'OUT.N': ['Load N: neutral out', 'On to the appliance, through the switch.'], E: EARTH,
});
const ROAD: W = ['', 'One of the two ways across to the other switch.'];
export const WORDS: Record<Exclude<DeviceType, 'consumer-unit'>, Record<string, W>> = {
  'battery': { '+': ['Plus side', 'Power sets off from here.'], '-': ['Minus side', 'Power comes home here.'] },
  'bulb-lv': { A: ['A: one side of the bulb', 'In one side, out the other. It works either way round.'], B: ['B: the other side of the bulb', 'In one side, out the other. It works either way round.'] },
  'switch-lv': { A: ['A: one side of the switch', 'Lever down joins A to B. Lever up is a gap.'], B: ['B: the other side of the switch', 'Lever down joins A to B. Lever up is a gap.'] },
  'resistor': { A: ['A: one end of the resistor', 'It works either way round.'], B: ['B: the other end of the resistor', 'It works either way round.'] },
  'supply': { L: ['L: live from the meter', 'Where power comes in from the street. Always on.'], N: ['N: neutral from the meter', 'Where the house’s current goes home.'], E: ['Earth from the supplier', 'Every earth in the house leads back here.'] },
  'met': { E: ['Main earth terminal', 'Every earth in the house meets here.'] },
  'pipe': { E: ['Earth clamp', 'Joins this pipe to the main earth.'] },
  'ceiling-rose': {
    LOOP: ['Loop: always live', 'Even with the switch off. It feeds the next light, and the way down to the switch.'], N: ['N: neutral', 'The way home. The lamp’s own blue is on it too.'],
    SL: ['L: switched live', 'Only live when the switch is on. It feeds the lamp.'], E: EARTH,
  },
  'light': { L: ['L: switched live', 'Feeds the lamp. Only live when the switch is on.'], N: ['N: neutral', 'The way home for the current.'], E: EARTH },
  'switch-1way': { COM: ['COM: common', 'The way in to the switch.'], L1: ['L1: way out', 'Joined to COM when the switch is on.'], E: BOX },
  'switch-2way': { COM: ['COM: common', 'Always joined to L1 or L2, never both.'], L1: ['L1: first road', ROAD[1]], L2: ['L2: second road', ROAD[1]], E: BOX },
  'switch-intermediate': {
    A1: ['L1: road in, left side', 'One pair of roads lands on the left.'], A2: ['L2: road in, left side', 'One pair of roads lands on the left.'],
    B1: ['L1: road out, right side', 'The other pair carries on from the right.'], B2: ['L2: road out, right side', 'The other pair carries on from the right.'], E: BOX,
  },
  'switch-smart': { L: ['L: live in', 'Always live. It runs the clever bit inside.'], N: ['N: neutral', 'The way home for the bit of power the switch uses itself.'], OUT: ['OUT: way out to the light', 'Only live when the switch is on.'], E: BOX },
  'pull-cord': { COM: ['COM: common', 'The way in to the switch.'], L1: ['L1: way out', 'Joined to COM when the switch is on.'], E: EARTH },
  'plug-13a': { L: ['L: live', 'The pin by the fuse. Brown goes here.'], N: ['N: neutral', 'BLue goes Bottom Left.'], E: ['Earth', 'The big top pin. Green and yellow goes here.'] },
  'socket': { L: LIVE, N: NEUTRAL, E: EARTH },
  'fcu': isolator('switch and the fuse'), 'dp-switch': isolator('switch'), 'cooker-switch': isolator('switch'),
  'connector': { C: ['Connector', 'Joins every wire you push in. Room for five.'] },
  'appliance': { L: LIVE, N: NEUTRAL, E: EARTH },
};
const unitWords = (d: DeviceSpec, state: DeviceState | undefined, id: string): W | null => {
  if (id === 'IN.L') return ['Main switch L: live in', 'Power from the meter arrives here.']; if (id === 'IN.N') return ['Main switch N: neutral in', 'The way home to the meter.']; if (id === 'IN.E') return ['Earth bar', 'Back to the main earth terminal.'];
  const i = id.lastIndexOf('.'), way = d.props?.ways?.find(w => w.id === id.slice(0, i)), t = id.slice(i + 1); if (!way) return null;
  return t === 'L' ? [`L: live out, ${way.label}`, `Out of the ${state?.ratings[way.id] ?? way.rating} A breaker to this circuit.`] : t === 'N' ? [`N: neutral, ${way.label}`, way.kind === 'rcbo' ? 'This circuit’s own way home. Not shared.' : 'This circuit’s way home.'] : [`Earth bar, ${way.label}`, 'This circuit’s earth goes here.'];
};
export function termWords(inst: Installation, ref: TerminalRef): TermWords {
  const [id, t] = splitRef(ref), dev = inst.devices[id]; if (!dev) return { name: '', text: '', where: '' };
  const d = dev.spec, info = terminalsOf(d).find(x => x.id === t), [name, text] = (d.type === 'consumer-unit' ? unitWords(d, dev.state, t) : WORDS[d.type][t]) ?? [info?.label ?? '', info?.tip ?? ''];
  return { name, text, where: d.label ?? '' };
}
/** The same screw as it sounds in a sentence: "the earth bar", "L on the Sockets breaker", "COM". */
export function screwName(inst: Installation, ref: TerminalRef): string {
  const [id, t] = splitRef(ref), dev = inst.devices[id], short = termWords(inst, ref).name.split(':')[0];
  if (dev?.spec.type !== 'consumer-unit') return short;
  const i = t.lastIndexOf('.'), part = t.slice(0, i), way = dev.spec.props?.ways?.find(w => w.id === part);
  return t.endsWith('.E') ? 'the earth bar' : way ? `${t.slice(i + 1)} on the ${way.label} breaker` : `${t.slice(i + 1)} on the main switch`;
}
