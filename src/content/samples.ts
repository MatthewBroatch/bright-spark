import type { WiringLevel } from '../shared/types';

const te = (id: 'L' | 'N' | 'E') => ({ id, colour: id === 'L' ? 'brown' : id === 'N' ? 'blue' : 'bare' } as const);

const firstLight: WiringLevel = {
  id: 'first-light', kind: 'wiring', chapter: 'yard', title: 'First Light', address: 'The Yard',
  learn: 'Electricity only flows round a complete loop.',
  intro: [{ who: 'mo', text: 'Battery. Switch. Bulb. Make me a loop.', mood: 'happy' }],
  debrief: 'Current needs a complete loop, out and back. A switch is just a gap you can close.',
  unlocks: [], pay: 20,
  board: { w: 1200, h: 760, scene: 'bench' },
  devices: [
    { id: 'bat', type: 'battery', x: 300, y: 520, props: { volts: 6 } },
    { id: 'sw', type: 'switch-lv', x: 600, y: 220 },
    { id: 'bulb', type: 'bulb-lv', x: 900, y: 520, props: { volts: 6, watts: 3 } },
  ],
  cables: [],
  wirePalette: [{ colour: 'bench-red', csa: 0.75 }, { colour: 'bench-black', csa: 0.75 }],
  goals: [
    { id: 'lit', text: 'The switch controls the bulb', hint: 'Trace it with a finger: out of the battery, through the switch, through the bulb and home again. Any gap and nothing moves.',
      kind: 'truth-table', rows: [{ set: { sw: true }, working: ['bulb'] }, { set: { sw: false }, dead: ['bulb'] }] },
  ],
  hints: ['Electricity needs a way out and a way back.', 'Battery + to the switch, switch to the bulb, bulb to battery −.'],
  coach: [{ text: 'Drag from the battery + to one side of the switch.', point: 'bat.+', until: { wired: ['bat.+', 'sw.A'] } }],
  solution: { wires: [
    { from: 'bat.+', to: 'sw.A', colour: 'bench-red', csa: 0.75 },
    { from: 'sw.B', to: 'bulb.A', colour: 'bench-red', csa: 0.75 },
    { from: 'bulb.B', to: 'bat.-', colour: 'bench-black', csa: 0.75 },
  ] },
};

const oneWay: WiringLevel = {
  id: 'one-way', kind: 'wiring', chapter: 'lights', title: 'One Rose, One Switch', address: 'No. 5', client: 'nan',
  learn: 'What the four sets of terminals in a ceiling rose are for.',
  intro: [
    { who: 'nan', text: 'It has been dark in here since Tuesday.', mood: 'worried' },
    { who: 'mo', text: 'Two cables at the rose. One is the feed, one goes down to the switch and back.', mood: 'thinking' },
  ],
  debrief: 'The loop terminal is always live. It sends line down to the switch, and the switch sends it back as switched line.',
  realLife: 'Swapping a like-for-like fitting is not notifiable. A brand new circuit is.',
  unlocks: ['ceiling-rose'], pay: 80,
  board: { w: 1200, h: 760, scene: 'plaster-wall' },
  devices: [
    { id: 'cu', type: 'consumer-unit', x: 200, y: 570, props: { ways: [{ id: 'W1', label: 'Lights', kind: 'rcbo', rating: 6, curve: 'B' }] }, state: { on: true } },
    { id: 'rose', type: 'ceiling-rose', x: 600, y: 200, props: { watts: 9 } },
    { id: 'sw', type: 'switch-1way', x: 1000, y: 560 },
  ],
  cables: [
    { id: 'feed', kind: 'twin-earth', csa: 1.5, lengthM: 12, cores: [te('L'), te('N'), te('E')], surface: false,
      path: [[200, 120], [400, 120]],
      ends: [
        { x: 200, y: 440, angle: 90, landed: { L: 'cu.W1.L', N: 'cu.W1.N', E: 'cu.W1.E' }, locked: true },
        { x: 430, y: 200, angle: 0, tag: 'From consumer unit' },
      ] },
    { id: 'drop', kind: 'twin-earth', csa: 1.5, lengthM: 4, cores: [te('L'), te('N'), te('E')], surface: false,
      path: [[800, 120], [1000, 120]],
      ends: [
        { x: 770, y: 200, angle: 180, tag: 'To switch' },
        { x: 1000, y: 430, angle: 90, tag: 'From rose' },
      ] },
  ],
  sleevePalette: ['brown', 'green-yellow'],
  goals: [
    { id: 'works', text: 'The switch controls the light', hint: 'Follow the line: board, loop terminal, down to the switch, back up to the switched line terminal, through the lamp.',
      kind: 'truth-table', rows: [{ set: { sw: true }, working: ['rose'] }, { set: { sw: false }, dead: ['rose'] }] },
    { id: 'line', text: 'The switch is in the line, not the neutral', hint: 'A switch in the neutral turns the lamp off but leaves the lampholder live.', kind: 'switch-in-line', switch: 'sw' },
    { id: 'earth', text: 'Earth reaches the switch box', hint: 'Join the earths at the rose so the one going down to the switch does its job.', kind: 'earthed', device: 'sw' },
    { id: 'sleeve', text: 'Blue used as line is sleeved brown', hint: 'The blue in the switch cable is carrying line. Sleeve it so the next person knows.', kind: 'sleeved', coreEnd: 'drop:0:N', colour: 'brown', optional: true },
  ],
  hints: ['The feed goes in first: brown to Loop, blue to N.', 'The switch cable takes line down on brown and brings it back on blue.', 'Drop brown to Loop, drop blue to L (switched line).'],
  solution: {
    landings: {
      'feed:1:L': 'rose.LOOP', 'feed:1:N': 'rose.N', 'feed:1:E': 'rose.E',
      'drop:0:L': 'rose.LOOP', 'drop:0:N': 'rose.SL', 'drop:0:E': 'rose.E',
      'drop:1:L': 'sw.COM', 'drop:1:N': 'sw.L1', 'drop:1:E': 'sw.E',
    },
    sleeves: { 'drop:0:N': 'brown', 'drop:1:N': 'brown' },
  },
};

export const sampleLevels = [firstLight, oneWay];
