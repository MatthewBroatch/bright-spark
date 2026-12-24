import type { WiringLevel } from '../../shared/types';
import { ends, inspected, on, say, three, twin, way } from '../kit';

const lights = { id: 'W1', label: 'Lights', kind: 'rcbo' as const, rating: 6, curve: 'B' as const };

export const oneWay: WiringLevel = {
  id: 'one-way', kind: 'wiring', chapter: 'light', title: 'Dark Since Tuesday', address: 'No. 5', client: 'walt',
  learn: 'What each terminal in a ceiling rose is for.',
  intro: [
    say('walt', 'It went dark on Tuesday, with eleven pages to go. I’ve had to guess the murderer.', 'worried'),
    say('mo', 'See the round thing the light hangs from? That’s a ceiling rose. Really it’s a junction box, a place where cables meet. Power arrives, pops down to the switch, and comes back as something new.', 'thinking'),
    say('mo', 'Read the tags. The feed brings power from the board. Its brown goes on Loop, the terminal that’s live all the time, light on or off. From there the other cable takes the power down to the switch.'),
    say('mo', 'At the switch, COM is the way in and L1 is the way out. What comes back is the switched live: only live when the switch is on. It comes back on a blue wire, but don’t be fooled. It’s no neutral. It goes on L.', 'thinking'),
  ],
  debrief: '**Loop is always live, even with the light switched off.** Brown takes power from Loop down to the switch, and blue brings it back as **switched live**. That lands on **L**, goes through the lamp, and goes home on **neutral**. That blue isn’t a neutral at all, which is why it gets a brown sleeve.',
  realLife: 'With the switch off, the Loop terminal in a real rose is still live. That’s what catches people changing a light fitting. The light switch doesn’t make it safe. Turn the circuit off at the board and prove it dead. The bare earths get green and yellow sleeves, too. Swapping a fitting like for like isn’t notifiable work in England; adding a new circuit is.',
  outro: [
    say('walt', 'It was the vicar! Page two hundred and nine. I had the dog down for it.', 'shocked'),
    say('mo', 'Come on. Before he tells you the next one.', 'cheeky'),
  ],
  reactions: {
    bang: [
      say('walt', 'That’s how chapter four ends.', 'shocked'),
      say('walt', 'In the book, that’s when the butler comes in.', 'thinking'),
      say('walt', 'I’ve lived through louder. Not much louder.', 'cheeky'),
    ],
    trip: [
      say('walt', 'Dark again. I can wait. I’m eighty-six, but I can wait.', 'thinking'),
      say('walt', 'I’d just got to the bit with the gun.', 'worried'),
    ],
    works: [
      say('walt', 'Nobody say a word until I’ve finished this page.', 'happy'),
      say('walt', 'It was the vicar! I knew it was the vicar!', 'proud'),
    ],
  },
  unlocks: ['ceiling-rose', 'one-way-switching', 'sleeving'], pay: 40,
  board: { w: 1200, h: 760, scene: 'plaster-wall' },
  devices: [
    { id: 'cu', type: 'consumer-unit', x: 190, y: 550, props: { ways: [lights] } },
    { id: 'rose', type: 'ceiling-rose', x: 610, y: 210, props: { watts: 9 } },
    { id: 'sw', type: 'switch-1way', x: 1020, y: 550 },
  ],
  cables: [
    { id: 'feed', kind: 'twin-earth', csa: 1.5, lengthM: 12, cores: twin, surface: false, path: [[190, 210]],
      ends: [{ x: 190, y: 390, angle: 90, landed: way('W1'), locked: true }, { x: 440, y: 210, angle: 0, tag: 'Feed from the board' }] },
    { id: 'drop', kind: 'twin-earth', csa: 1.5, lengthM: 4, cores: twin, surface: false, path: [[1020, 210]],
      ends: [{ x: 780, y: 210, angle: 180, tag: 'To the switch' }, { x: 1020, y: 390, angle: 90, tag: 'From the rose' }] },
  ],
  sleevePalette: ['brown', 'green-yellow'],
  goals: [
    { id: 'switched', text: 'The switch turns the light on and off', kind: 'truth-table',
      rows: [{ set: { sw: true }, working: ['rose'] }, { set: { sw: false }, dead: ['rose'] }],
      hint: 'At the rose, both browns go on Loop. At the switch, brown goes on COM and blue on L1, and that same blue goes on L back at the rose. If the light won’t go off, the power is dodging the switch.' },
    { id: 'line', text: 'The switch cuts the live, not the neutral', kind: 'switch-in-line', switch: 'sw',
      hint: 'At the rose, both browns go on Loop, the feed’s blue on N and the switch cable’s blue on L. Switch the neutral instead and the light goes out, but the bit you screw the bulb into stays live for whoever changes the bulb.' },
    { id: 'sleeve', text: 'Put a brown sleeve (a bit of coloured tube) on the switch cable’s blue, at the rose', kind: 'sleeved', coreEnd: 'drop:0:N', colour: 'brown', optional: true,
      hint: 'A sleeve is a short coloured tube that slips over a wire. Pick the brown one and tap that blue at the rose. It’s really a live, and the next person deserves to know.' },
    { id: 'sleeve2', text: 'And another on that blue at the switch', kind: 'sleeved', coreEnd: 'drop:1:N', colour: 'brown', optional: true,
      hint: 'Same blue wire, other end: tap it at the switch with the brown sleeve. The next person might only open one of them.' },
    inspected('Look at the bare wires. Two go on the rose’s earth terminal, the upside-down tree, and one on the switch’s. The light works without them, so nobody would ever notice. Nothing left loose, either.'),
  ],
  hints: [
    'Follow the current, not the colours. Board, rose, switch, rose, lamp, home.',
    'Both browns meet at Loop. The feed’s blue is a real neutral. The switch cable’s blue is not: it’s the live coming back.',
    'Feed: brown to Loop, blue to N. Switch cable: brown to Loop, blue to L. At the switch: brown to COM, blue to L1. All bare wires to earth.',
  ],
  coach: [
    { text: 'Start with the feed. Its brown goes to Loop, the terminal that’s always live.', point: 'rose.LOOP', until: { landed: 'feed:1:L' } },
    { text: 'The feed’s blue is a true neutral, so it goes to N.', point: 'rose.N', until: { landed: 'feed:1:N' } },
    { text: 'Now the switch cable. Its brown goes to Loop as well, to carry power down to the switch.', point: 'rose.LOOP', until: { landed: 'drop:0:L' } },
    { text: 'And its blue comes back from the switch. Not neutral! That’s the switched live, so it goes on L.', point: 'rose.SL', until: { landed: 'drop:0:N' } },
    { text: 'Both bare wires go on the upside-down tree, same as ever.', until: { land: [['feed:1:E', 'rose.E'], ['drop:0:E', 'rose.E']] } },
    { text: 'Now the switch. Brown in on COM, blue out on L1, and the bare one on its tree.', until: { land: [['drop:1:L', 'sw.COM'], ['drop:1:N', 'sw.L1'], ['drop:1:E', 'sw.E']] } },
    { text: 'That’s every wire home. There’s a star in sleeving those blues brown. Then power on.', until: { action: 'power-on' } },
  ],
  solution: {
    landings: { ...ends('feed', 1, on('rose', 'LOOP')), ...ends('drop', 0, on('rose', 'LOOP', 'SL')), ...ends('drop', 1, on('sw', 'COM', 'L1')) },
    sleeves: { 'drop:0:N': 'brown', 'drop:1:N': 'brown' },
  },
};

export const loopAlong: WiringLevel = {
  id: 'loop-along', kind: 'wiring', chapter: 'light', title: 'Room for One More', address: 'No. 6', client: 'ottoline',
  learn: 'How one lighting circuit hops from room to room.',
  intro: [
    say('ottoline', 'The Blue Room works beautifully. The Other Blue Room has been candlelit since spring. I’ve been charging extra for it.', 'cheeky'),
    say('mo', 'Lighting circuits hop from rose to rose. Board to the first one, first one to the second, and on down the house. We need the next hop.', 'thinking'),
    say('mo', 'Think about which terminal has power whether or not the first room’s switch is on. The guest in the Blue Room goes to bed at eight.'),
  ],
  debrief: 'The feed **loops** from rose to rose: Loop to Loop, N to N, earth to earth. Each room runs its own switch cable from its own rose. Pick the feed up from **switched live** instead and the second room only works when the first room’s light is on. That’s a real fault, and a common one.',
  realLife: 'Not every house does it at the rose. Plenty of newer homes loop at the switches instead, so there’s a neutral waiting there for smart switches. Same circuit, different place to join it. Never assume: open up, isolate, test, look.',
  outro: [
    say('ottoline', 'Admiral approves. He’s sat in it. Four stars.', 'proud'),
    say('mo', 'What happened to the fifth?', 'thinking'),
    say('ottoline', 'He is a cat, dear.', 'cheeky'),
  ],
  reactions: {
    bang: [
      say('ottoline', 'Admiral has gone up the curtains.', 'shocked'),
      say('ottoline', 'That will be in the review. He’s writing it now.', 'worried'),
      say('ottoline', 'We advertise this as a quiet house.', 'shocked'),
    ],
    trip: [
      say('ottoline', 'More candles, then?', 'thinking'),
      say('ottoline', 'My guest has asked if this is part of the experience. I’ve said yes.', 'cheeky'),
    ],
    works: [
      say('ottoline', 'Good heavens, the wallpaper. Was it always that colour?', 'shocked'),
      say('ottoline', 'Admiral is purring. That’s three stars. He has never given four.', 'proud'),
    ],
  },
  unlocks: ['lighting-circuit', 'junction-box'], pay: 45,
  board: { w: 1360, h: 800, scene: 'plaster-wall' },
  devices: [
    { id: 'cu', type: 'consumer-unit', x: 180, y: 640, props: { ways: [lights] } },
    { id: 'r1', type: 'ceiling-rose', x: 460, y: 200, label: 'Blue Room', props: { watts: 9 } },
    { id: 'r2', type: 'ceiling-rose', x: 1030, y: 200, label: 'Other Blue Room', props: { watts: 9 } },
    { id: 's1', type: 'switch-1way', x: 660, y: 640, label: 'Blue Room switch' },
    { id: 's2', type: 'switch-1way', x: 1220, y: 640, label: 'Other Blue Room switch' },
  ],
  cables: [
    { id: 'feed', kind: 'twin-earth', csa: 1.5, lengthM: 9, cores: twin, surface: false, path: [[180, 200]],
      ends: [{ x: 180, y: 480, angle: 90, landed: way('W1'), locked: true }, { x: 312, y: 200, angle: 0, landed: on('r1', 'LOOP'), locked: true }] },
    { id: 'd1', kind: 'twin-earth', csa: 1.5, lengthM: 4, cores: twin, surface: false, path: [[340, 345], [340, 440], [660, 440]],
      ends: [{ x: 375, y: 345, angle: 0, landed: on('r1', 'LOOP', 'SL'), locked: true }, { x: 660, y: 495, angle: 90, landed: on('s1', 'COM', 'L1'), locked: true }] },
    { id: 'loop', kind: 'twin-earth', csa: 1.5, lengthM: 6, cores: twin, surface: false, path: [],
      ends: [{ x: 612, y: 200, angle: 180, tag: 'To the next rose' }, { x: 875, y: 200, angle: 0, tag: 'From the Blue Room' }] },
    { id: 'd2', kind: 'twin-earth', csa: 1.5, lengthM: 4, cores: twin, surface: false, path: [[1290, 200], [1290, 440], [1220, 440]],
      ends: [{ x: 1190, y: 200, angle: 180, tag: 'To its switch' }, { x: 1220, y: 495, angle: 90, landed: on('s2', 'COM', 'L1'), locked: true }] },
  ],
  sleevePalette: ['brown', 'green-yellow'],
  goals: [
    { id: 'rooms', text: 'Each switch works its own room, and only its own', kind: 'truth-table',
      rows: [
        { set: { s1: false, s2: true }, working: ['r2'], dead: ['r1'] },
        { set: { s1: true, s2: false }, working: ['r1'], dead: ['r2'] },
        { set: { s1: true, s2: true }, working: ['r1', 'r2'] },
        { set: { s1: false, s2: false }, dead: ['r1', 'r2'] },
      ],
      hint: 'If the second room only works when the first one’s on, its brown is on L in the first rose, after the switch. Move it to Loop, which is live all the time. Then neither room waits for the other.' },
    { id: 'line', text: 'The new switch cuts the live, not the neutral', kind: 'switch-in-line', switch: 's2',
      hint: 'In the new rose, both browns go on Loop, the first room’s blue on N and the switch cable’s blue on L. Then it’s dead where the bulb goes when the light’s off, and nobody gets a surprise changing one.' },
    { id: 'sleeve', text: 'Put a brown sleeve on the switch cable’s blue, at the new rose', kind: 'sleeved', coreEnd: 'd2:0:N', colour: 'brown', optional: true,
      hint: 'The blue that comes back from the switch is really a live. Slip a brown sleeve over it at the new rose, so nobody takes it for a neutral.' },
    inspected('Earth hops along with everything else. Every bare wire goes on the earth terminal, the upside-down tree, at both roses. Miss one and the far switch has no earth at all.'),
  ],
  hints: [
    'The first rose already has everything the second one needs. Which terminals are always ready, switch or no switch?',
    'Hop like for like: Loop to Loop, N to N, earth to earth. Then the second rose gets its switch exactly as No. 5 did.',
    'Loop cable: brown to Loop and blue to N at both roses. Switch cable at the new rose: brown to Loop, blue to L. Bare wires to earth.',
  ],
  solution: {
    landings: { ...ends('loop', 0, on('r1', 'LOOP')), ...ends('loop', 1, on('r2', 'LOOP')), ...ends('d2', 0, on('r2', 'LOOP', 'SL')) },
    sleeves: { 'd2:0:N': 'brown' },
  },
};

export const stairs: WiringLevel = {
  id: 'stairs', kind: 'wiring', chapter: 'light', title: 'Up the Wooden Hill', address: 'No. 7', client: 'harjit',
  learn: 'How two switches control one light.',
  intro: [
    say('harjit', 'I need the landing light off from the top and on from the bottom. And the other way round. In the dark. Holding a baby. In silence.', 'worried'),
    say('mo', 'Two-way switching. Picture two roads between the downstairs switch and the upstairs one. Each switch chooses a road. Same road, light on. Different roads, light off.', 'thinking'),
    say('mo', 'COM is where you join or leave the roads. L1 and L2 are the roads, and the two wires that make them are called strappers. The connector’s just a joint: whatever goes in is joined together.'),
    say('mo', 'Your new cable’s a three-core: brown, black and grey, plus the bare earth. Two of them are the strappers. The grey carries the power back from the top.'),
  ],
  debrief: '**A two-way switch has no off: it just picks a road.** It joins **COM** to **L1** or to **L2**, always one or the other. The two wires between the switches are called **strappers**. When both switches pick the same strapper the path is complete. Flick either one and it breaks.',
  realLife: 'There’s a second way to wire this, joining COM to COM, L1 to L1 and L2 to L2 between the switches, and you’ll meet it just as often. It passes here too. The black and grey in that three-core are lives, so on a real job they get brown sleeves too. We only ask you for the blue. Never pinch a neutral from another circuit to save cable: whoever switches off one circuit is left holding the other.',
  outro: [
    say('harjit', '…', 'happy'),
    say('mo', 'Asleep?'),
    say('harjit', 'Me or the baby?', 'cheeky'),
  ],
  reactions: {
    bang: [
      say('harjit', 'Forty minutes. Forty minutes it took to get her off.', 'shocked'),
      say('harjit', 'She slept through that? She wakes up when I BLINK.', 'shocked'),
      say('harjit', 'Was that the light, or have I finally snapped?', 'worried'),
    ],
    trip: [
      say('harjit', 'No light, no noise. Honestly, I’ll take it.', 'cheeky'),
      say('harjit', 'I’ll just stand here, in the dark. I’m used to it.', 'thinking'),
    ],
    works: [
      say('harjit', 'Nobody cheer.', 'happy'),
      say('harjit', 'On at the bottom, off at the top. I might cry. It’s been a long autumn.', 'proud'),
    ],
  },
  unlocks: ['two-way-switching'], pay: 55,
  board: { w: 1360, h: 800, scene: 'plaster-wall' },
  devices: [
    { id: 'cu', type: 'consumer-unit', x: 180, y: 640, props: { ways: [lights] } },
    { id: 'rose', type: 'ceiling-rose', x: 440, y: 200, label: 'Landing light', props: { watts: 9 } },
    { id: 'sw1', type: 'switch-2way', x: 720, y: 640, label: 'Bottom of the stairs' },
    { id: 'sw2', type: 'switch-2way', x: 1190, y: 540, label: 'Top of the stairs' },
    { id: 'join', type: 'connector', x: 750, y: 390, label: 'Connector' },
  ],
  cables: [
    { id: 'feed', kind: 'twin-earth', csa: 1.5, lengthM: 9, cores: twin, surface: false, path: [[180, 200]],
      ends: [{ x: 180, y: 480, angle: 90, landed: way('W1'), locked: true }, { x: 292, y: 200, angle: 0, landed: on('rose', 'LOOP'), locked: true }] },
    { id: 'drop', kind: 'twin-earth', csa: 1.5, lengthM: 5, cores: twin, surface: false, path: [[610, 200], [610, 340], [530, 340], [530, 500]],
      ends: [{ x: 588, y: 200, angle: 180, landed: on('rose', 'LOOP', 'SL'), locked: true }, { x: 570, y: 500, angle: 0, tag: 'From the rose' }] },
    { id: 'strap', kind: 'three-core-earth', csa: 1.5, lengthM: 6, cores: three, surface: false, path: [[990, 500], [990, 250], [1190, 250]],
      ends: [{ x: 930, y: 500, angle: 180, tag: 'To the top switch' }, { x: 1190, y: 340, angle: 90, tag: 'From the bottom switch' }] },
  ],
  sleevePalette: ['brown', 'green-yellow'],
  goals: [
    { id: 'either', text: 'Either switch turns the light on or off, always', kind: 'truth-table',
      rows: [
        { set: { sw1: false, sw2: false }, working: ['rose'] },
        { set: { sw1: true, sw2: false }, dead: ['rose'] },
        { set: { sw1: true, sw2: true }, working: ['rose'] },
        { set: { sw1: false, sw2: true }, dead: ['rose'] },
      ],
      hint: 'Brown and black are the strappers: L1 to L1 and L2 to L2. The rose’s brown goes on COM at the bottom, and grey on COM at the top. With a strapper on a COM, one switch only works when the other lets it.' },
    { id: 'sleeve', text: 'Put a brown sleeve on the blue that goes back to the rose', kind: 'sleeved', coreEnd: 'drop:1:N', colour: 'brown', optional: true,
      hint: 'That blue takes the switched live back to the lamp. It isn’t a neutral, so slip a brown sleeve over it by the connector and tell the next person the truth.' },
    inspected('Follow the bare wires: two on the bottom switch’s earth, and one on the top switch’s. The light won’t tell you if one’s missing. My tester will.'),
  ],
  hints: [
    'Two roads between the switches, and one way on and one way off. The ways on and off are the COMs.',
    'Brown from the rose goes on the bottom COM. Brown and black in the new cable are strappers. The third carries the power back down from the top COM, through the connector, to the blue.',
    'Bottom: rose brown to COM, three-core brown to L1, black to L2. Connector: grey and the rose’s blue. Top: brown to L1, black to L2, grey to COM. Bare wires to earth.',
  ],
  coach: [
    { text: 'Power comes down from the rose on brown. Put it on COM, where the roads begin.', point: 'sw1.COM', until: { landed: 'drop:1:L' } },
    { text: 'Now the two roads, still at the bottom switch. In the cable tagged To the top switch, brown goes on L1 and black on L2.', until: { land: [['strap:0:B', 'sw1.L1'], ['strap:0:K', 'sw1.L2']] } },
    { text: 'Up to the top switch, and the other end of that cable. Same again: brown on L1, black on L2.', until: { land: [['strap:1:B', 'sw2.L1'], ['strap:1:K', 'sw2.L2']] } },
    { text: 'Grey goes on COM up here. Whichever road the power took, this is where it comes out for the light.', until: { land: [['strap:1:G', 'sw2.COM']] } },
    { text: 'Grey brings it back down. Join its bottom end to the rose’s blue in the connector, the little block with orange levers.', until: { land: [['strap:0:G', 'join.C'], ['drop:1:N', 'join.C']] } },
    { text: 'Last, the bare wires, on the upside-down trees. Two at the bottom switch, one at the top.', until: { land: [['drop:1:E', 'sw1.E'], ['strap:0:E', 'sw1.E'], ['strap:1:E', 'sw2.E']] } },
    { text: 'That’s every wire home. There’s a star in sleeving that blue brown. Then power on.', until: { action: 'power-on' } },
  ],
  solution: {
    landings: {
      'drop:1:L': 'sw1.COM', 'drop:1:N': 'join.C', 'drop:1:E': 'sw1.E',
      'strap:0:B': 'sw1.L1', 'strap:0:K': 'sw1.L2', 'strap:0:G': 'join.C', 'strap:0:E': 'sw1.E',
      'strap:1:B': 'sw2.L1', 'strap:1:K': 'sw2.L2', 'strap:1:G': 'sw2.COM', 'strap:1:E': 'sw2.E',
    },
    sleeves: { 'drop:1:N': 'brown' },
  },
};

export const longHall: WiringLevel = {
  id: 'long-hall', kind: 'wiring', chapter: 'light', title: 'The Long Hall', address: 'No. 8', client: 'des',
  learn: 'How to add a third switch, or a tenth.',
  intro: [
    say('des', 'Eighteen metres of hallway, three doors, and a tenant who says she’s fed up of walking back in the dark.', 'worried'),
    say('mo', 'You could have put a third switch in when you plastered it, Des.', 'thinking'),
    say('des', 'I put the box in! I just didn’t put anything in the box.', 'cheeky'),
    say('mo', 'Both ends are done already. The middle wants an intermediate: a switch with two wires in and two out. All it does is swap the two strappers over: straight, or crossed.', 'thinking'),
  ],
  debrief: '**An intermediate switch just swaps two wires: straight, or crossed.** It sits in the two strappers, so one flick anywhere changes the answer. Want a fourth switch? Add another intermediate. The switches at the two ends are always ordinary two-ways.',
  realLife: 'The grey wire has no business with the switch in the middle. It just needs a proper joint, in a connector inside a box. Twisted together and wrapped in tape is not a joint, Des. Changing a light switch is not notifiable work in England.',
  outro: [
    say('des', 'So I could have one of these every two metres?', 'happy'),
    say('mo', 'You could. Or you could fix the bathroom at number twelve.', 'thinking'),
    say('des', 'What’s wrong with the bathroom at number twelve?', 'worried'),
  ],
  reactions: {
    bang: [
      say('des', 'I didn’t touch it. I want that written down.', 'shocked'),
      say('des', 'Is that coming off my bill, or going on it?', 'worried'),
      say('des', 'Bit of tape on that. Good as new.', 'cheeky'),
    ],
    trip: [
      say('des', 'Can’t you just hold the switch in?', 'cheeky'),
      say('des', 'My last bloke would’ve had that running by now. On fire, but running.', 'thinking'),
    ],
    works: [
      say('des', 'I’m going to walk up and down for a bit.', 'happy'),
      say('des', 'Three switches, one light. I could put the rent up.', 'cheeky'),
    ],
  },
  unlocks: ['intermediate-switching'], pay: 60,
  board: { w: 1360, h: 820, scene: 'plaster-wall' },
  devices: [
    { id: 'cu', type: 'consumer-unit', x: 150, y: 200, props: { ways: [lights] } },
    { id: 'rose', type: 'ceiling-rose', x: 1010, y: 190, label: 'Hall lights', props: { watts: 36 } },
    { id: 'sw1', type: 'switch-2way', x: 220, y: 670, label: 'Front door' },
    { id: 'j1', type: 'connector', x: 100, y: 470, label: 'Connector' },
    { id: 'mid', type: 'switch-intermediate', x: 690, y: 680, label: 'Middle of the hall' },
    { id: 'j2', type: 'connector', x: 690, y: 440, label: 'Connector' },
    { id: 'sw2', type: 'switch-2way', x: 1220, y: 670, label: 'Back door' },
  ],
  cables: [
    { id: 'feed', kind: 'twin-earth', csa: 1.5, lengthM: 14, cores: twin, surface: false, path: [[150, 24], [1010, 24]],
      ends: [{ x: 150, y: 46, angle: 90, landed: way('W1'), locked: true }, { x: 1010, y: 44, angle: 90, landed: on('rose', 'LOOP'), locked: true }] },
    { id: 'drop', kind: 'twin-earth', csa: 1.5, lengthM: 6, cores: twin, surface: false, path: [[480, 190], [480, 370], [215, 370]],
      ends: [{ x: 862, y: 190, angle: 0, landed: on('rose', 'LOOP', 'SL'), locked: true }, { x: 215, y: 450, angle: 90, landed: { L: 'sw1.COM', N: 'j1.C', E: 'sw1.E' }, locked: true }] },
    { id: 's1', kind: 'three-core-earth', csa: 1.5, lengthM: 9, cores: three, surface: false, path: [[310, 420], [440, 420], [440, 550]],
      ends: [{ x: 310, y: 480, angle: 90, landed: { B: 'sw1.L1', K: 'sw1.L2', G: 'j1.C', E: 'sw1.E' }, locked: true }, { x: 490, y: 550, angle: 0, tag: 'From the front door' }] },
    { id: 's2', kind: 'three-core-earth', csa: 1.5, lengthM: 9, cores: three, surface: false, path: [[980, 550], [980, 480], [1220, 480]],
      ends: [{ x: 890, y: 550, angle: 180, tag: 'To the back door' }, { x: 1220, y: 520, angle: 90, landed: { B: 'sw2.L1', K: 'sw2.L2', G: 'sw2.COM', E: 'sw2.E' }, locked: true }] },
  ],
  goals: [
    { id: 'any', text: 'Any switch changes the light, whatever the others are doing', kind: 'truth-table',
      rows: [false, true].flatMap(sw1 => [false, true].flatMap(mid => [false, true].map(sw2 => {
        const odd = [sw1, mid, sw2].filter(Boolean).length % 2 === 1;
        return { set: { sw1, mid, sw2 }, ...(odd ? { dead: ['rose'] } : { working: ['rose'] }) };
      }))),
      hint: 'Brown and black from the front door go on the left of the middle switch, brown and black to the back door on the right. The two greys meet in the connector. Mix the sides and one switch will spoil another.' },
    inspected('Both bare wires go on the middle switch’s earth terminal, or the back door’s switch has no earth at all. And every spare end wants a home.'),
  ],
  hints: [
    'The middle switch only cares about two of the wires. The third is just passing through.',
    'Grey joins grey in the connector. Brown and black from the front go to one side of the switch, brown and black to the back go to the other side.',
    'Front cable: brown and black to L1 and L2 on the left. Back cable: brown and black to L1 and L2 on the right. Both greys in the connector, both bare wires to earth.',
  ],
  solution: {
    landings: {
      's1:1:B': 'mid.A1', 's1:1:K': 'mid.A2', 's1:1:G': 'j2.C', 's1:1:E': 'mid.E',
      's2:0:B': 'mid.B1', 's2:0:K': 'mid.B2', 's2:0:G': 'j2.C', 's2:0:E': 'mid.E',
    },
  },
};
