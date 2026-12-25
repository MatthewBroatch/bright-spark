import type { CodexEntry } from '../../shared/types';

export const power: CodexEntry[] = [
  {
    id: 'plug', title: 'The British plug', group: 'Sockets & power',
    oneLiner: 'Over-engineered, unlovely, brilliant.',
    body: [
      'It has its own **fuse**. The earth pin is longer, so it connects first and opens the shutters for the other two. The live pins are half insulated. And if the flex is yanked, a well-wired plug loses its earth last.',
      'Wiring one: brown to the fuse side, bottom right. Blue bottom left. Green and yellow on top. Outer sheath held in the cord grip, screws tight, no whiskers.',
      'It’s also the most painful thing in the house to stand on.',
    ],
    diagram: { art: 'plug-13a', pins: [
      { id: 'L', label: 'Live', text: 'Brown. Goes through the fuse first.' },
      { id: 'N', label: 'Neutral', text: 'Blue. BLue, Bottom Left.' },
      { id: 'E', label: 'Earth', text: 'Green and yellow, with a little slack so it’s the last to pull out.' },
      { id: 'fuse', label: 'Fuse', text: '3 A or 13 A. It protects the flex.' },
      { id: 'cord-grip', label: 'Cord grip', text: 'Must hold the outer sheath, not the coloured cores.' },
    ] },
    related: ['fuse-types', 'socket', 'wire-colours'],
  },
  {
    id: 'fuse-types', title: 'Plug fuses: 3 amp or 13 amp?', group: 'Sockets & power',
    oneLiner: 'The fuse is there for the flex.',
    body: [
      'A plug fuse is a thin wire that melts before the flex does. As a guide, use **3 amps (red)** up to about 700 watts, and **13 amps (brown)** from there to 3,000.',
      'That’s just the sum backwards: 3 amps × 230 volts is 690 watts. So read the watts, divide by 230, and take the smallest fuse that carries the answer.',
      'Always check the rating plate or the instructions, and replace like with like. Some older things use a 5 amp fuse.',
      'A blown fuse blew for a reason. If the new one goes too, stop feeding it fuses.',
    ],
    facts: [{ k: 'Lamp, telly, phone charger', v: '3 A' }, { k: 'Kettle, toaster, heater, iron', v: '13 A' }, { k: 'Standard', v: 'BS 1362' }],
    myth: { claim: 'A 13 amp fuse suits everything', truth: 'Put one on a thin lamp flex and the flex can melt while the fuse looks on, unbothered.' },
    related: ['volts-amps', 'plug', 'fcu', 'overloading'],
  },
  {
    id: 'socket', title: 'Socket', group: 'Sockets & power',
    oneLiner: 'Three slots, two shutters, thirteen amps.',
    body: [
      'Spring-loaded **shutters** cover the live slots until a plug’s earth pin pushes them open. That’s why you don’t need plastic socket covers. They can hold the shutters open, and make a safe socket less safe.',
      'A single socket gives up to **13 amps**. A double isn’t made to give 26, so don’t run two heaters off one.',
      'Two cables behind it usually means it’s on a ring, or part way along a radial. One cable means a spur or the end of the line.',
    ],
    diagram: { art: 'socket', pins: [
      { id: 'L', label: 'Live', text: 'Brown.' }, { id: 'N', label: 'Neutral', text: 'Blue.' }, { id: 'E', label: 'Earth', text: 'Often with a link to the metal back box.' },
      { id: 'shutters', label: 'Shutters', text: 'Closed until the earth pin arrives.' }, { id: 'back-box', label: 'Back box', text: 'Holds the socket and protects the joints.' },
    ] },
    myth: { claim: 'Plastic socket covers keep children safe', truth: 'British sockets already have shutters. Covers can defeat them. Leave them in the shop.' },
    related: ['plug', 'ring-final', 'radial', 'overloading'],
  },
  {
    id: 'ring-final', title: 'Ring final circuit (ring main)', group: 'Sockets & power',
    oneLiner: 'It leaves the board, visits everyone, and comes home.',
    body: [
      'Both ends of the cable go to the **same 32 amp breaker**. Every socket is fed from two directions, so the current shares itself out and **2.5 mm²** cable can do the job of something fatter.',
      'It’s a British habit from the 1940s, when copper was short and homes were needed in a hurry. Together with a fuse in every plug, it let one circuit serve a whole floor.',
      'The snag: break the ring and nothing seems wrong. Every socket still works, but part of the cable may now be overloaded. That’s why rings get tested end to end.',
    ],
    diagram: { art: 'ring-final', pins: [
      { id: 'breaker', label: '32 A breaker', text: 'Both legs share it.' }, { id: 'leg-1', label: 'One leg', text: 'Out to the first socket.' }, { id: 'leg-2', label: 'The other leg', text: 'Home from the last one.' },
      { id: 'spur', label: 'Spur', text: 'A single branch off the ring.' }, { id: 'far-point', label: 'Far side', text: 'Fed about equally from both directions.' },
    ] },
    facts: [{ k: 'Breaker', v: '32 A' }, { k: 'Cable', v: '2.5 mm²' }, { k: 'Floor area, rule of thumb', v: 'Up to 100 m²' }],
    related: ['radial', 'spur', 'continuity', 'cable-size'],
  },
  {
    id: 'radial', title: 'Radial circuit', group: 'Sockets & power',
    oneLiner: 'Out, along, and stop.',
    body: [
      'The cable leaves the board, visits each point in turn, and ends at the last. Lighting, cookers and showers are all radials. Sockets can be too, and that’s how most of the world does it.',
      'It’s simpler to test than a ring. The catch is that all the current goes one way down one cable, so a **2.5 mm²** socket radial usually has a **20 amp** breaker, not a 32.',
    ],
    related: ['ring-final', 'cable-size', 'lighting-circuit'],
  },
  {
    id: 'spur', title: 'Spur', group: 'Sockets & power',
    oneLiner: 'A side street off the ring.',
    body: [
      'A single cable branching off a ring, from a socket or a joint, to one more point. Without a fuse, one spur may feed **one** single or double socket, or one fixed appliance. No spurs off spurs.',
      'Why? The branch only has one cable, but the breaker is still 32 amps. One double socket is about as much as that cable can be trusted with.',
      'Put a fused connection unit at the start and its 13 amp fuse limits the lot, so more sockets can follow it.',
    ],
    related: ['fcu', 'ring-final', 'cable-size'],
  },
  {
    id: 'fcu', title: 'Fused connection unit (fused spur)', group: 'Sockets & power',
    oneLiner: 'A plug and socket that got married.',
    body: [
      'For things that are wired in for good: boilers, extractor fans, towel rails. It has a fuse like a plug, and usually a switch and a neon.',
      '**Supply** is from the house, **load** goes to the appliance. Switched off, the load side is dead. The supply side behind the plate is **still live**, so opening one means isolating the circuit at the board and proving it.',
    ],
    diagram: { art: 'fcu', pins: [
      { id: 'supply', label: 'Supply', text: 'From the circuit. Live even when it’s switched off.' }, { id: 'load', label: 'Load', text: 'To the appliance, through the switch and fuse.' },
      { id: 'fuse', label: 'Fuse', text: 'In a little drawer at the front.' }, { id: 'switch', label: 'Switch', text: 'Cuts live and neutral together on most units.' }, { id: 'E', label: 'Earth', text: 'Both earths, joined. Never switched.' },
    ] },
    related: ['spur', 'fuse-types', 'plug'],
  },
  {
    id: 'cooker-shower', title: 'Cooker and shower circuits', group: 'Sockets & power',
    oneLiner: 'The heavyweights. One circuit each.',
    body: [
      'Anything that makes a lot of heat in a hurry gets a circuit to itself, with thick cable and a big breaker. A 9.5 kW shower takes about **41 amps**, more than a whole ring of sockets is allowed.',
      'Each has a big switch, or a pull cord, so it can be cut off completely. Look for the red one on the kitchen wall or the thick cord in the bathroom.',
      'Cookers get a discount. The oven, grill and all four rings are hardly ever flat out together, so the sums allow for that. Showers get no discount. They’re all or nothing.',
    ],
    facts: [{ k: '8.5 kW shower', v: '37 A' }, { k: '9.5 kW shower', v: '41 A' }, { k: '10.5 kW shower', v: '46 A' }],
    myth: { claim: 'A bigger shower just swaps in', truth: 'A bigger shower draws more amps. The old cable and breaker may not be up to it, and that needs working out first.' },
    related: ['isolator', 'cable-size', 'mcb', 'bathroom-zones'],
  },
  {
    id: 'isolator', title: 'Isolator', group: 'Sockets & power',
    oneLiner: 'A big switch with one job: cutting one thing off.',
    body: [
      'Showers, cookers and other big things get a switch of their own, so they can be cut off without turning off the house. At home it breaks **live and neutral** together. Look for a big square switch with a neon, or a thick pull cord.',
      'It isn’t a breaker. It doesn’t count amps, it doesn’t trip, and it won’t save the cable. That’s all done at the board.',
      '**Supply** comes from the board, **load** goes to the shower. Switched off, the load side is cut off, but the **supply side is still live** behind the plate. So opening an isolator starts at the board, with the breaker off, locked, and everything proved dead.',
    ],
    myth: { claim: 'The isolator’s off, so it’s safe to take its cover off', truth: 'The supply side doesn’t know the switch is off. It’s live until the breaker’s off, and you’ve proved it.' },
    related: ['cooker-shower', 'fcu', 'safe-isolation', 'mcb'],
  },
  {
    id: 'cable-size', title: 'Choosing cable size', group: 'Sockets & power',
    oneLiner: 'Load, breaker, cable. Smallest first.',
    body: [
      'Every cable warms up as it works. Its rating is the most it can carry without getting hot enough to harm its insulation.',
      'The rule in one line: the **load** is no more than the **breaker**, and the breaker is no more than the **cable**. On paper that’s Ib ≤ In ≤ Iz.',
      'The figures here are for cable clipped to a wall or buried in plaster. Wrap it in insulation, bunch it with others or run it somewhere hot, and it can carry a good deal less. Long runs lose volts, too.',
    ],
    facts: [{ k: '1.5 mm²', v: '20 A' }, { k: '2.5 mm²', v: '27 A' }, { k: '4 mm²', v: '37 A' }, { k: '6 mm²', v: '47 A' }, { k: '10 mm²', v: '64 A' }],
    related: ['mcb', 'cooker-shower', 'overloading', 'ring-final'],
  },
  {
    id: 'junction-box', title: 'Junction boxes and connectors', group: 'Sockets & power',
    oneLiner: 'Every joint in a box, every box findable.',
    body: [
      'Where cables have to join, they join inside an enclosure, in a proper connector, with the sheath held firmly. Not twisted. Not taped. Not tucked behind the plasterboard with a prayer.',
      'Joints with **screws** must stay reachable, so they can be checked and tightened. Certain **maintenance-free** boxes, with spring connectors, are made to be sealed in.',
      'Lever connectors have mostly taken over from screw blocks. They’re quicker, and they don’t work loose.',
    ],
    diagram: { art: 'connector', pins: [{ id: 'C', label: 'Connector', text: 'Every wire pushed in here is joined to all the others.' }] },
    related: ['intermediate-switching', 'overloading'],
  },
];
