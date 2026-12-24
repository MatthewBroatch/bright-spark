import type { WiringLevel } from '../../shared/types';
import { say } from '../kit';

export const firstLight: WiringLevel = {
  id: 'first-light', kind: 'wiring', chapter: 'yard', title: 'First Light', address: 'The Yard',
  learn: 'Electricity only flows round a complete loop.',
  intro: [
    say('mo', 'You’re the new apprentice, then. I’m Mo. That’s the kettle. You’ll be seeing a lot of each other.'),
    say('mo', 'Sixteen dark doors on Filament Row and a street party on Christmas Eve. But first, humour me.', 'thinking'),
    say('mo', 'Battery, switch, bulb. Get that bulb lit. Volts are how hard a battery pushes, and this one’s only six, so the worst it can hurt is your pride.', 'cheeky'),
  ],
  debrief: 'Electricity needs a **complete loop**: out of the battery, through the bulb and home again. Break it anywhere and everything stops, everywhere, at once. What flows round it is called **current**. A **switch** is just a gap you can open and close.',
  realLife: 'A lamp at home is the same loop. Instead of a battery there’s a substation, that humming box behind a fence down the road, and the push is 230 volts, not 6. That’s why we start here and not there.',
  outro: [say('mo', 'You’ve gone all proud. Good. It never quite wears off, that.', 'proud')],
  reactions: {
    bang: [
      say('mo', 'Straight from plus to minus, with nothing in the way. That’s a short circuit. The battery hated it.', 'cheeky'),
      say('mo', 'Everybody does that once. I did it on my first day, in front of my mother.', 'cheeky'),
      say('mo', 'Quickest way home isn’t always best. Go round by the bulb.', 'thinking'),
    ],
    works: [
      say('mo', 'And there was light.', 'happy'),
      say('mo', 'Somewhere, Joseph Swan is clapping. Look him up. He did it in Gateshead.', 'proud'),
    ],
  },
  unlocks: ['circuit'], pay: 15,
  board: { w: 1200, h: 760, scene: 'bench' },
  devices: [
    { id: 'bat', type: 'battery', x: 330, y: 540, props: { volts: 6 } },
    { id: 'sw', type: 'switch-lv', x: 580, y: 260 },
    { id: 'bulb', type: 'bulb-lv', x: 840, y: 510, props: { volts: 6, watts: 3 } },
  ],
  cables: [],
  wirePalette: [{ colour: 'bench-red', csa: 0.75 }, { colour: 'bench-black', csa: 0.75 }],
  goals: [
    { id: 'lit', text: 'The bulb lights', kind: 'works', device: 'bulb',
      hint: 'Follow it with a finger: out of the battery’s +, through the bulb and back to its −. If your finger has to jump a gap, so does the electricity, and it can’t.' },
    { id: 'switched', text: 'The switch turns it on and off', kind: 'truth-table',
      rows: [{ set: { sw: true }, working: ['bulb'] }, { set: { sw: false }, dead: ['bulb'] }],
      hint: 'The switch has to be part of the loop. Run battery + to the switch, then the switch to the bulb. If a wire goes straight to the bulb, the electricity never notices the switch.' },
  ],
  hints: [
    'Electricity needs a way out and a way back.',
    'Three wires make the loop: battery to switch, switch to bulb, bulb to battery.',
    'Battery + to the switch, the other side of the switch to the bulb, the other side of the bulb to battery −.',
  ],
  coach: [
    { text: 'Drag a wire from the battery’s + to the left side of the switch. Or tap one, then the other.', point: 'bat.+', until: { wired: ['bat.+', 'sw.A'] } },
    { text: 'Now carry on: right side of the switch to the bulb.', point: 'sw.B', until: { wired: ['sw.B', 'bulb.A'] } },
    { text: 'It’s got out. Now it has to get home. Other side of the bulb, back to battery −.', point: 'bulb.B', until: { wired: ['bulb.B', 'bat.-'] } },
    { text: 'That’s a loop. Connect it and see.', until: { action: 'power-on' } },
  ],
  solution: { wires: [
    { from: 'bat.+', to: 'sw.A', colour: 'bench-red', csa: 0.75 },
    { from: 'sw.B', to: 'bulb.A', colour: 'bench-red', csa: 0.75 },
    { from: 'bulb.B', to: 'bat.-', colour: 'bench-black', csa: 0.75 },
  ] },
};

export const twoBulbs: WiringLevel = {
  id: 'two-bulbs', kind: 'wiring', chapter: 'yard', title: 'Two Bulbs, One Battery', address: 'The Yard',
  learn: 'Things in a row share the volts. Things side by side each get the lot.',
  intro: [
    say('mo', 'My last apprentice wired this up before leaving to become a falconer. Connect it and see what you think.', 'cheeky'),
    say('mo', 'I want both bulbs properly bright, off the one switch. Same battery. No, you can’t have a bigger battery.', 'thinking'),
    say('mo', 'To take a wire off, tap it and snip, or drag an end away.'),
  ],
  debrief: 'In a row (**in series**) the two bulbs split the 6 volts, three each, so both were dim. Side by side (**in parallel**) each one has its own way out and back, so each gets the full 6. **Every socket and light in your house is in parallel**, which is why the telly doesn’t dim when you boil the kettle.',
  realLife: 'Old Christmas lights really were wired in a row, dozens of little bulbs sharing 230 volts. One bulb failed, the loop broke, and the whole string went out on the 23rd of December.',
  outro: [say('mo', 'That’s the yard done. Tomorrow you meet Nan Okafor. Accept the first biscuit. Question the second.', 'cheeky')],
  reactions: {
    bang: [
      say('mo', 'You’ve left a shortcut in. Electricity loves a shortcut. Batteries don’t.', 'cheeky'),
      say('mo', 'That’s how the falconer left, too. In a hurry.', 'cheeky'),
    ],
    works: [
      say('mo', 'Look at that. Both of them, all the way up.', 'proud'),
      say('mo', 'That’s every house in Britain, that is. Just with more bulbs.', 'happy'),
    ],
  },
  unlocks: ['series-parallel'], pay: 20,
  board: { w: 1100, h: 760, scene: 'bench' },
  devices: [
    { id: 'bat', type: 'battery', x: 260, y: 560, props: { volts: 6 } },
    { id: 'sw', type: 'switch-lv', x: 300, y: 200 },
    { id: 'b1', type: 'bulb-lv', x: 580, y: 270, label: 'Bulb 1', props: { volts: 6, watts: 3 } },
    { id: 'b2', type: 'bulb-lv', x: 830, y: 510, label: 'Bulb 2', props: { volts: 6, watts: 3 } },
  ],
  cables: [],
  wires: [
    { id: 'a', from: 'bat.+', to: 'sw.A', colour: 'bench-red', csa: 0.75 },
    { id: 'b', from: 'sw.B', to: 'b1.A', colour: 'bench-red', csa: 0.75 },
    { id: 'c', from: 'b1.B', to: 'b2.A', colour: 'bench-red', csa: 0.75 },
    { id: 'd', from: 'b2.B', to: 'bat.-', colour: 'bench-black', csa: 0.75 },
  ],
  wirePalette: [{ colour: 'bench-red', csa: 0.75 }, { colour: 'bench-black', csa: 0.75 }],
  goals: [
    { id: 'one', text: 'Bulb 1 at full brightness', kind: 'works', device: 'b1',
      hint: 'A dim bulb is sharing. Give the right side of bulb 1 its own wire home to battery −, so nothing has to queue through bulb 2 to get back.' },
    { id: 'two', text: 'Bulb 2 at full brightness', kind: 'works', device: 'b2',
      hint: 'Bulb 2 needs its own wire out from the switch, same as bulb 1 has. Snip the wire between the bulbs first, or they’ll still be sharing.' },
    { id: 'both', text: 'One switch controls the pair', kind: 'truth-table',
      rows: [{ set: { sw: true }, working: ['b1', 'b2'] }, { set: { sw: false }, dead: ['b1', 'b2'] }],
      hint: 'Feed both bulbs from the right side of the switch, so switching off stops the pair. A wire straight from the battery to a bulb dodges it.' },
  ],
  hints: [
    'Connect it as it is first. Six volts, two bulbs in a queue. What does each one get?',
    'The wire between the two bulbs is the trouble. Lose it, and give each bulb a way out and a way back of its own.',
    'Snip the wire between the bulbs. Then switch to the left of bulb 2, and the right of bulb 1 to battery −.',
  ],
  solution: {
    removeWires: ['c'],
    wires: [
      { from: 'sw.B', to: 'b2.A', colour: 'bench-red', csa: 0.75 },
      { from: 'b1.B', to: 'bat.-', colour: 'bench-black', csa: 0.75 },
    ],
  },
};
