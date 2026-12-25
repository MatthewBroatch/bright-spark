import type { CodexEntry } from '../../shared/types';

export const basics: CodexEntry[] = [
  {
    id: 'circuit', title: 'Circuit', group: 'Basics',
    oneLiner: 'A loop. No loop, no light.',
    body: [
      'Electricity only flows when it has a complete path: out from the supply, through something useful, and all the way back again. Cut the loop anywhere and everything on it stops.',
      'A **switch** is a gap you can open and close. A **short circuit** is a loop that skips the useful bit, so nothing limits the current. That’s when you get the bang.',
    ],
    diagram: { art: 'circuit', pins: [
      { id: 'battery', label: 'Battery', text: 'The push. In a house this is the mains supply.' },
      { id: 'out', label: 'Way out', text: 'Takes current to the lamp. At home this wire is called the live.' },
      { id: 'switch', label: 'Switch', text: 'A gap in the loop, on purpose.' },
      { id: 'lamp', label: 'Lamp', text: 'The useful bit. It turns current into light.' },
      { id: 'back', label: 'Way back', text: 'Without it, nothing moves. At home this is neutral.' },
    ] },
    myth: { claim: 'Electricity gets used up on its way round', truth: 'The same current goes home as came out. What gets used is the energy it was carrying. That’s how an RCD spots trouble: it counts both ways.' },
    related: ['volts-amps', 'series-parallel', 'ac-230'],
  },
  {
    id: 'volts-amps', title: 'Volts, amps, ohms and watts', group: 'Basics',
    oneLiner: 'Push, flow, resistance and work done.',
    body: [
      'Think of water in a hose. **Volts** are the pressure. **Amps** are how much is flowing. **Ohms** are how narrow the hose is. **Watts** are how fast the job gets done. A kilowatt, **kW**, is 1,000 of them.',
      'One sum does most of the work at home: **amps = watts ÷ volts**. The volts are always 230, so find the watts on the rating plate and divide. In your head, every 1,000 watts is **a bit over 4 amps**.',
      'That number then picks the fuse, the breaker and the cable. The other useful sum, amps = volts ÷ ohms, explains why a short circuit goes bang: hardly any ohms, so a flood of amps.',
      'Volts push the current, but it’s the current through you that does the harm. At mains voltage, a tiny fraction of an amp is enough.',
    ],
    facts: [
      { k: 'LED lamp, 9 W', v: '0.04 A' }, { k: 'Telly, 100 W', v: '0.4 A' }, { k: 'Kettle, 2,800 W', v: '12 A' }, { k: 'Shower, 9,500 W', v: '41 A' },
    ],
    related: ['circuit', 'fuse-types', 'cable-size', 'overloading'],
  },
  {
    id: 'series-parallel', title: 'Series and parallel', group: 'Basics',
    oneLiner: 'In a queue, or side by side.',
    body: [
      'In **series**, things sit one after another in a single loop. They share the volts, and if one fails they all stop. Two bulbs in a row are both dim.',
      'In **parallel**, each thing has its own way out and back, so each gets the full voltage and can be switched alone. Everything in a house is connected this way.',
      'Switches, fuses and breakers go in series on purpose, because you want them to stop everything that comes after them.',
    ],
    related: ['circuit', 'volts-amps'],
  },
  {
    id: 'ac-230', title: 'AC and 230 volts', group: 'Basics',
    oneLiner: 'Mains changes its mind a hundred times a second.',
    body: [
      'A battery pushes one way: direct current, **DC**. The mains pushes, then pulls, then pushes again: alternating current, **AC**. In Britain it does the whole cycle 50 times every second.',
      'AC won because it’s easy to change its voltage with a transformer. It crosses the country at up to 400,000 volts, which wastes less on the way, and gets stepped down to 230 volts by the time it reaches your street.',
      '**Live** is the one that swings 230 volts above and below. **Neutral** is tied to earth at the supply, so it sits close to zero. Close to zero isn’t the same as safe.',
    ],
    facts: [{ k: 'Mains voltage', v: '230 V AC' }, { k: 'Frequency', v: '50 Hz' }],
    myth: { claim: 'Neutral is safe to touch', truth: 'If the neutral is broken somewhere, everything past the break can sit at full mains voltage. So treat it as if it’s live.' },
    related: ['volts-amps', 'supply', 'electric-shock'],
  },
  {
    id: 'wire-colours', title: 'Wire colours, new and old', group: 'Basics',
    oneLiner: 'Brown brings it, blue takes it back, stripes save your life.',
    body: [
      'Today: **brown** is live, **blue** is neutral, **green and yellow** is earth. Rule books say **line** where the rest of us say live. In three-core cable you’ll also meet **black** and **grey**, which are usually lives and should be marked.',
      'Older fixed wiring used **red** for live and **black** for neutral. The new colours came in during 2004 and all new work had to use them after March 2006. Plenty of houses have both.',
      'So black is the trap. In old cable it’s neutral. In new cable it’s usually live. Colours tell you what somebody meant. Only a tester tells you what is.',
    ],
    diagram: { art: 'wire-colours', pins: [
      { id: 'brown', label: 'Brown: live', text: 'Carries the supply in.' },
      { id: 'blue', label: 'Blue: neutral', text: 'Takes it back.' },
      { id: 'green-yellow', label: 'Green and yellow: earth', text: 'Never used for anything else. Ever.' },
      { id: 'red', label: 'Old red: live', text: 'Fixed wiring from before the change.' },
      { id: 'black', label: 'Old black: neutral', text: 'Easily confused with the new black, which is usually a live.' },
    ] },
    related: ['sleeving', 'twin-and-earth', 'plug'],
  },
  {
    id: 'twin-and-earth', title: 'Twin and earth', group: 'Basics',
    oneLiner: 'The flat grey cable inside almost every British wall.',
    body: [
      'Two insulated cores, brown and blue, with a bare earth wire between them, all inside one flat sheath. The bare one gets a **green and yellow sleeve** wherever it comes out to be connected.',
      'The size is the area of copper in square millimetres. Lighting is usually 1 or 1.5, sockets 2.5, cookers and showers 6 or 10. The earth is usually a bit thinner than the other two.',
      'It’s for fixed wiring. Anything that moves, like a lamp or a kettle, needs **flex**, which is made of many fine strands so it can bend.',
    ],
    diagram: { art: 'twin-and-earth', pins: [
      { id: 'sheath', label: 'Sheath', text: 'Tough outer jacket. It should run right inside the back box, so no single cores show.' },
      { id: 'line', label: 'Live', text: 'Brown insulation.' },
      { id: 'neutral', label: 'Neutral', text: 'Blue insulation.' },
      { id: 'cpc', label: 'Earth', text: 'Bare in the cable. Electricians call it the circuit protective conductor.' },
      { id: 'sleeving', label: 'Sleeving', text: 'Slipped on at each end, so nothing bare can touch a live terminal.' },
      { id: 'size', label: 'Size', text: 'Printed along the sheath, in mm².' },
    ] },
    related: ['wire-colours', 'cable-types', 'cable-size', 'safe-zones-cables'],
  },
  {
    id: 'cable-types', title: 'Four cables to know', group: 'Basics',
    oneLiner: 'The job picks the cable.',
    body: [
      '**Grey cable**, or twin and earth, is for inside walls: brown, blue and a bare earth. It’s named after its coat. There’s no grey wire in it.',
      '**Three-core and earth** has a grey coat too, with brown, black and grey inside, plus the bare earth. The black and grey have no fixed job, so they get a sleeve to say what they’re doing. You’ll find it between two-way switches, and going down to smart switches.',
      '**Flex** is for things that move. Its copper is lots of fine strands, so it bends without breaking.',
      '**Meter tails** are the fat pair from the electricity meter to the main switch. Everything in the house runs through them, and switching the main switch off doesn’t make them dead.',
    ],
    facts: [{ k: 'In a wall', v: 'Grey cable' }, { k: 'Gets moved', v: 'Flex' }, { k: 'One wire more', v: 'Three-core' }, { k: 'Whole house', v: 'Meter tails' }],
    related: ['twin-and-earth', 'wire-colours', 'supply', 'smart-switches'],
  },
];
