import type { DeviceSpec, LabLevel, Level, WiringLevel } from '../../shared/types';
import { LIB } from '../scenes/spots';
/** Dev-only levels for looking at art and trying level kinds the real campaign does not have yet. */
const base = { chapter: 'dev', address: 'The Yard', learn: 'Dev level.', intro: [], debrief: 'Dev.', unlocks: [], pay: 10, goals: [], hints: ['One', 'Two'], solution: {} };
const d = (id: string, type: DeviceSpec['type'], x: number, y: number, props: DeviceSpec['props'] = {}, label?: string): DeviceSpec => ({ id, type, x, y, props, label });
const kettle = { name: 'Kettle', watts: 2800, art: 'kettle' }, lampL = { name: 'Lamp', watts: 40, art: 'lamp', classI: false };
const lab: LabLevel = {
  chapter: 'dev', address: 'The Yard', learn: 'Dev level.', intro: [], debrief: 'Dev.', unlocks: [], pay: 10, id: 'dev-lab', kind: 'lab', title: 'Watts What',
  steps: [
    { id: 'push', kind: 'dials', ask: 'Turn up the volts till the bulb is properly bright. Watch what comes round.', learned: '**Volts are the push.** Push harder and more comes round.', hint: 'Turn the volts knob clockwise till the needle sits on the yellow.', volts: { min: 0, max: 12, start: 2, step: 0.5 }, ohms: { min: 4, max: 24, start: 6, step: 1 }, lock: ['ohms'], show: ['volts', 'amps', 'watts'], target: { read: 'watts', from: 20, to: 24 } },
    { id: 'squeeze', kind: 'dials', ask: 'Now leave the volts be. Loosen the squeeze and get 2 amps going.', learned: '**Amps are how much is moving.** Less in the way, more gets through.', hint: 'Fewer ohms, more amps.', volts: { min: 0, max: 12, start: 12, step: 0.5 }, ohms: { min: 4, max: 24, start: 24, step: 1 }, lock: ['volts'], show: ['amps', 'watts'], target: { read: 'amps', from: 1.9, to: 2.1 } },
    { id: 'plug', kind: 'compare', ask: 'Mains now. Plug things in and see what each one takes.', learned: '**More watts, more amps.** Twice the watts, twice the amps, every time.', hint: 'Start with the lamp, then the kettle.', tryAtLeast: 4, loads: [lampL, kettle, { name: 'Telly', watts: 120, art: 'telly' }, { name: 'Toaster', watts: 900, art: 'toaster' }, { name: 'Fan heater', watts: 2000, art: 'heater' }] },
    { id: 'sum', kind: 'work-out', ask: 'No meter this time. Read the plate and tell me: how many amps?', learned: '**Watts ÷ volts = amps.** That’s the only sum you need.', hint: 'Watts first, then divide by the volts.', load: { name: 'Fan heater', watts: 2300, art: 'heater' }, tolerance: 0.5 },
    { id: 'burn', kind: 'fuse-or-flex', ask: 'Same thin flex, two fuses. Turn it up and see what gives first.', learned: '**The fuse is there to save the flex.** Too big a fuse and the flex goes first.', hint: 'Keep turning.', flexAmps: 3, fuses: [13, 3], amps: { min: 0, max: 12, start: 1, step: 0.5 } },
    { id: 'pick', kind: 'pick-fuse', ask: 'Your turn. Read the plate, pick a fuse, switch it on.', learned: 'Spot on. **Next size up from what it needs**, and no bigger.', hint: '40 divided by 230 is a lot less than 1.', load: lampL, options: [3, 5, 13], expect: 3 },
    { id: 'pick2', kind: 'pick-fuse', ask: 'Now the kettle.', learned: 'That’s the one.', hint: '2,800 divided by 230.', load: kettle, options: [3, 5, 13], expect: 13 },
  ],
};
const gallery: WiringLevel = {
  ...base, id: 'dev-gallery', kind: 'wiring', title: 'Gallery', board: { w: 2300, h: 1700, scene: 'plaster-wall' }, cables: [], wirePalette: [{ colour: 'brown', csa: 1.5 }, { colour: 'blue', csa: 1.5 }, { colour: 'green-yellow', csa: 1.5 }],
  devices: [
    d('rose', 'ceiling-rose', 150, 160, { watts: 9 }), d('light', 'light', 420, 190, { watts: 9 }, 'Porch'), d('s1', 'switch-1way', 680, 160), d('s2', 'switch-2way', 920, 160, {}, 'Landing'), d('si', 'switch-intermediate', 1160, 160), d('pc', 'pull-cord', 1390, 130), d('plug', 'plug-13a', 1630, 170, { fuseOptions: [3, 5, 13], load: { name: 'Lamp', watts: 40, art: 'lamp' } }), d('con', 'connector', 2050, 100), d('met', 'met', 2060, 260),
    d('so1', 'socket', 150, 620, { load: { name: 'Kettle', watts: 2800, art: 'kettle' } }), d('so2', 'socket', 480, 620, { gangs: 2, load: { name: 'Toaster', watts: 900, art: 'toaster' } }), d('fcu', 'fcu', 820, 620, { fuseOptions: [3, 13], fuse: 3 }), d('dp', 'dp-switch', 1110, 620), d('ck', 'cooker-switch', 1400, 620), d('pipe', 'pipe', 1620, 640, { pipe: 'gas' }), d('sup', 'supply', 1800, 620), d('steel', 'switch-1way', 2060, 620, { metalPlate: true }),
    d('cu', 'consumer-unit', 480, 1080, { boardRcd: true, ways: [{ id: 'W1', label: 'Lights up', kind: 'rcbo', rating: 6 }, { id: 'W2', label: 'Sockets', kind: 'mcb', rating: 32, ratingOptions: [16, 32] }, { id: 'W3', label: 'Shower', kind: 'rcbo', rating: 40 }, { id: 'W4', label: 'Spare', kind: 'spare', rating: 0 }] }),
    d('bat', 'battery', 1000, 1090, { volts: 6 }), d('bulb', 'bulb-lv', 1260, 1100, { volts: 6, watts: 3 }), d('swl', 'switch-lv', 1540, 1100), d('res', 'resistor', 1800, 1100, { ohms: 220 }),
    ...['oven', 'hob', 'shower', 'fan', 'ev', 'immersion', 'tree', 'boiler', 'mystery'].map((art, i) => d(`a${i}`, 'appliance', 140 + i * 240, 1500, { load: { name: art === 'mystery' ? 'Hot tub pump' : art, watts: 9500, art } })),
  ],
};
const te = (id: 'L' | 'N' | 'E') => ({ id, colour: id === 'L' ? 'brown' : id === 'N' ? 'blue' : 'bare' } as const);
const live: WiringLevel = {
  ...base, id: 'dev-live', kind: 'wiring', title: 'Live socket', startsLive: true, board: { w: 1200, h: 760, scene: 'kitchen' }, instruments: ['voltage-indicator', 'continuity', 'insulation', 'clamp', 'socket-tester', 'proving-unit'], sleevePalette: ['green-yellow'],
  devices: [d('cu', 'consumer-unit', 260, 540, { ways: [{ id: 'W1', label: 'Sockets', kind: 'rcbo', rating: 32, ratingOptions: [16, 20, 32] }, { id: 'W2', label: 'Lights', kind: 'rcbo', rating: 6 }] }), d('s', 'socket', 850, 480, { load: { name: 'Kettle', watts: 2800, art: 'kettle' } })],
  cables: [{ id: 'f', kind: 'twin-earth', csa: 2.5, csaOptions: [1.5, 2.5, 4], lengthM: 10, cores: [te('L'), te('N'), te('E')], surface: false, path: [[260, 120], [850, 120]], ends: [{ x: 260, y: 410, angle: 90, landed: { L: 'cu.W1.L', N: 'cu.W1.N', E: 'cu.W1.E' }, locked: true }, { x: 850, y: 300, angle: 90, tag: 'From the board', landed: { L: 's.L', N: 's.N', E: 's.E' } }] }],
  faults: [{ id: 'nail', kind: 'open-core', cable: 'f', core: 'E' }],
  goals: [{ id: 'iso', text: 'Isolate it safely first', hint: 'Off, lock, prove, test, prove.', kind: 'isolated-first' }, { id: 'w', text: 'The kettle boils', hint: 'Needs line and neutral.', kind: 'works', device: 's' }],
};
const plug: WiringLevel = {
  ...base, id: 'dev-plug', kind: 'wiring', title: 'Wire a plug', board: { w: 1200, h: 760, scene: 'bench' },
  devices: [d('p', 'plug-13a', 400, 330, { fuse: 13, fuseOptions: [3, 5, 13] }), d('l', 'appliance', 930, 420, { load: { name: 'Lamp', watts: 40, art: 'lamp' } })],
  cables: [{ id: 'fx', kind: 'flex', csa: 0.75, lengthM: 2, cores: [{ id: 'L', colour: 'brown' }, { id: 'N', colour: 'blue' }, { id: 'E', colour: 'green-yellow' }], surface: true, path: [[400, 700], [930, 700]], ends: [{ x: 400, y: 560, angle: 270, tag: 'Flex' }, { x: 930, y: 590, angle: 270, landed: { L: 'l.L', N: 'l.N', E: 'l.E' }, locked: true }] }],
  goals: [{ id: 'w', text: 'The lamp lights', hint: 'Brown to L, blue to N.', kind: 'works', device: 'l' }, { id: 'f', text: 'The right fuse', hint: '3 amps is plenty for a lamp.', kind: 'fuse-ok', device: 'p', expect: 3 }],
  solution: { landings: { 'fx:0:L': 'p.L', 'fx:0:N': 'p.N', 'fx:0:E': 'p.E' }, fuses: { p: 3 } },
};
/** Every hotspot the artist has drawn, so nothing goes unlooked at. */
const all = (scene: 'dodgy-kitchen' | 'dodgy-lounge') => { const e = Object.entries(LIB[scene]); return { scene, hazards: e.filter(([, s]) => s.hazard).map(([id, s]) => ({ id, title: s.name, why: 'Why it matters.', fix: 'How to fix it.' })), redHerrings: e.filter(([, s]) => !s.hazard).map(([id]) => ({ id, why: 'It’s fine.' })) }; };
const spot: Level = { ...base, id: 'dev-kitchen', kind: 'spot', title: 'Dodgy kitchen', timeLimitS: 90, ...all('dodgy-kitchen') };
const lounge: Level = { ...base, id: 'dev-lounge', kind: 'spot', title: 'Dodgy lounge', timeLimitS: 90, ...all('dodgy-lounge') };
const place: Level = {
  ...base, id: 'dev-bathroom', kind: 'place', title: 'Bathroom zones', scene: 'bathroom-zones',
  items: [{ id: 'fan', label: 'IPX4 fan', art: 'fan', allowed: ['zone-1', 'zone-2', 'outside'], why: 'Splashes reach here.' }, { id: 'socket', label: '13 A socket', art: 'socket', allowed: ['beyond'], why: 'Sockets stay at least 2.5 m from the edge of zone 1.' }, ...['shaver', 'downlight', 'light', 'pendant', 'pull-cord', 'switch', 'towel-rail', 'fused-spur', 'mirror', 'shower'].map(art => ({ id: art, label: art, art, allowed: ['zone-0', 'zone-1', 'zone-2', 'outside', 'beyond'], why: 'Dev item.' }))],
  slots: [{ id: 'zone-0', label: 'Zone 0' }, { id: 'zone-1', label: 'Zone 1' }, { id: 'zone-2', label: 'Zone 2' }, { id: 'outside', label: 'Outside the zones' }, { id: 'beyond', label: 'Over 2.5 m away' }],
};
const walls: Level = { ...place, id: 'dev-walls', title: 'Safe zones', scene: 'safe-zones', items: [{ id: 'up', label: 'Straight up from the socket', art: 'cable-vertical', allowed: ['vertical'], why: 'Cables run straight up or down from a fitting you can see.' }, { id: 'pic', label: 'Picture hook', art: 'picture', allowed: ['open-wall'], why: 'Clear of the zones.' }, ...['cable-horizontal', 'cable-diagonal', 'cable-top', 'cable-corner', 'cable-bend', 'nail', 'shelf', 'drill'].map(art => ({ id: art, label: art, art, allowed: ['vertical', 'horizontal', 'diagonal', 'ceiling-band', 'corner-band', 'open-wall', 'skirting'], why: 'Dev item.' }))], slots: [{ id: 'vertical', label: 'Straight up from the socket' }, { id: 'horizontal', label: 'Level with the socket' }, { id: 'diagonal', label: 'Diagonally across' }, { id: 'ceiling-band', label: 'Top 150 mm' }, { id: 'corner-band', label: '150 mm from the corner' }, { id: 'open-wall', label: 'Open wall' }, { id: 'skirting', label: 'Along the skirting' }] };
export const demoLevels: Level[] = [lab, plug, gallery, live, spot, lounge, place, walls];
