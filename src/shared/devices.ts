/**
 * Device catalogue: which terminals exist, what they are called on the real thing,
 * and how many conductors each will take. Shared by engine, content and ui.
 * Internal electrical behaviour lives in engine/. Drawing lives in ui/.
 */
import type { DeviceSpec, DeviceType } from './types';

export interface TerminalInfo {
  id: string;
  /** As marked on the real accessory. */
  label: string;
  /** Plain-English explanation for hover / long-press. */
  tip: string;
  capacity: number;
}

const t = (id: string, label: string, tip: string, capacity = 2): TerminalInfo => ({ id, label, tip, capacity });

const L = (tip = 'Live: power comes in here. Brown goes here.', cap = 3) => t('L', 'L', tip, cap);
const N = (tip = 'Neutral: the return path. Blue goes here.', cap = 3) => t('N', 'N', tip, cap);
const E = (tip = 'Earth: the escape route if something goes wrong. Green and yellow.', cap = 4) => t('E', '⏚', tip, cap);

const IN_OUT = [
  t('IN.L', 'L supply', 'Live coming IN from the board.', 3),
  t('IN.N', 'N supply', 'Neutral coming IN from the board.', 3),
  t('OUT.L', 'L load', 'Switched live going OUT to the appliance.'),
  t('OUT.N', 'N load', 'Switched neutral going OUT to the appliance.'),
  E(),
];

export const TERMINALS: Record<Exclude<DeviceType, 'consumer-unit'>, TerminalInfo[]> = {
  'battery': [t('+', '+', 'Positive', 4), t('-', '−', 'Negative', 4)],
  'bulb-lv': [t('A', 'A', 'One side of the filament', 4), t('B', 'B', 'The other side of the filament', 4)],
  'switch-lv': [t('A', 'A', 'In', 4), t('B', 'B', 'Out', 4)],
  'resistor': [t('A', 'A', 'One end', 4), t('B', 'B', 'Other end', 4)],

  'supply': [
    t('L', 'L', 'Live from the meter', 1), t('N', 'N', 'Neutral from the meter', 1), t('E', '⏚', 'Earth from the supplier', 2),
  ],
  'met': [E('Main earthing terminal: every earth in the house meets here.', 8)],
  'pipe': [E('Clamp onto clean metal pipe, with its "do not remove" label.', 1)],

  'ceiling-rose': [
    t('LOOP', 'Loop', 'Permanent live: always on, even with the switch off. It loops the feed on to the next light and down to the switch.', 4),
    t('N', 'N', 'Neutral: all the blues, plus the lamp flex neutral.', 4),
    t('SL', 'L', 'Switched live: only live when the switch is on. Feeds the lamp.', 2),
    E(),
  ],
  'light': [L('Switched live', 2), N('Neutral', 3), E()],
  'switch-1way': [t('COM', 'COM', 'Common: the way in.'), t('L1', 'L1', 'The way out to the light.'), E('Earth terminal in the back box.')],
  'switch-2way': [
    t('COM', 'COM', 'Common: always connected to L1 or L2, never both.'),
    t('L1', 'L1', 'First strapper.'), t('L2', 'L2', 'Second strapper.'),
    E('Earth terminal in the back box.'),
  ],
  // Has electronics inside, so it needs a live AND a neutral of its own to wake up. No neutral, no switching.
  'switch-smart': [
    t('L', 'L', 'Live in: always on, straight from Loop.'), t('N', 'N', 'Neutral: the way home for the power the switch uses itself.'),
    t('OUT', 'OUT', 'The way out to the light. Only live when the switch is on.'),
    E('Earth terminal in the back box.'),
  ],
  'switch-intermediate': [
    t('A1', 'L1', 'Strapper in, side A'), t('A2', 'L2', 'Strapper in, side A'),
    t('B1', 'L1', 'Strapper out, side B'), t('B2', 'L2', 'Strapper out, side B'),
    E('Earth terminal in the back box.'),
  ],
  'pull-cord': [t('COM', 'COM', 'Common: the way in.'), t('L1', 'L1', 'The way out.'), E()],

  'plug-13a': [
    t('L', 'L', 'Live: brown, on the fuse side.', 1), t('N', 'N', 'Neutral: blue. BLue goes Bottom Left.', 1),
    t('E', '⏚', 'Earth: green and yellow, top pin.', 1),
  ],
  'socket': [L('Live: two browns here means a ring.'), N('Neutral: two blues here means a ring.'), E()],
  'fcu': IN_OUT,
  'dp-switch': IN_OUT,
  'cooker-switch': IN_OUT,
  'connector': [t('C', '', 'Joins every conductor pushed into it.', 5)],
  'appliance': [L('Live', 2), N('Neutral', 2), E()],
};

/** Consumer unit terminals depend on its ways: IN.L IN.N IN.E, then W1.L W1.N W1.E, ... */
export function terminalsOf(spec: DeviceSpec): TerminalInfo[] {
  if (spec.type !== 'consumer-unit') return TERMINALS[spec.type];
  const ways = (spec.props?.ways ?? []).filter(w => w.kind !== 'spare');
  return [
    t('IN.L', 'L', 'Main switch, live in from the meter.', 1),
    t('IN.N', 'N', 'Main switch, neutral in from the meter.', 1),
    t('IN.E', '⏚', 'Earth bar, back to the main earthing terminal.', 2),
    ...ways.flatMap(w => [
      t(`${w.id}.L`, 'L', `${w.label}: live out of the ${w.rating}A breaker.`, 2),
      t(`${w.id}.N`, 'N', `${w.label}: neutral.`, 2),
      t(`${w.id}.E`, '⏚', `${w.label}: earth.`, 2),
    ]),
  ];
}

/** 'on' semantics for switches: 1-way closed. 2-way: COM-L2 (off = COM-L1). Intermediate: crossed (off = straight). */
export const SWITCH_TYPES: DeviceType[] = [
  'switch-lv', 'switch-1way', 'switch-2way', 'switch-intermediate', 'pull-cord', 'switch-smart', 'fcu', 'dp-switch', 'cooker-switch', 'socket',
];
