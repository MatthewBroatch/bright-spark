import type { CodexEntry } from '../../shared/types';

export const lighting: CodexEntry[] = [
  {
    id: 'ceiling-rose', title: 'Ceiling rose', group: 'Lighting',
    oneLiner: 'A junction box pretending to be a light fitting.',
    body: [
      'The round white thing your pendant hangs from. Inside, three or four cables meet: the feed in, the feed on to the next room, the switch cable, and the flex to the lamp.',
      'The clever bit is **Loop**, a set of terminals that’s live all the time. Power is picked up there, sent down to the switch, and comes back on a different terminal as **switched live**.',
      'It’s why changing a light fitting surprises people. You take the rose down and find a handful of wires, and two of the blues aren’t the same thing at all. Take a photo first.',
    ],
    diagram: { art: 'ceiling-rose', pins: [
      { id: 'LOOP', label: 'Loop', text: 'Always live. The switch makes no difference to it.' },
      { id: 'N', label: 'Neutral', text: 'The true blues, and the lamp’s way home.' },
      { id: 'SL', label: 'Switched live', text: 'Live only when the switch is on.' },
      { id: 'E', label: 'Earth', text: 'Every earth, joined together.' },
      { id: 'flex', label: 'Flex', text: 'Down to the lampholder.' },
      { id: 'cord-grip', label: 'Cord grip', text: 'Hooks that take the weight, so the terminals don’t have to.' },
    ] },
    myth: { claim: 'The light’s off at the switch, so the rose is dead', truth: 'Loop is still live. Off at the board, then prove it dead.' },
    related: ['lighting-circuit', 'one-way-switching', 'sleeving', 'safe-isolation'],
  },
  {
    id: 'lighting-circuit', title: 'Lighting circuit', group: 'Lighting',
    oneLiner: 'One cable, hopping from room to room.',
    body: [
      'A lighting circuit is a **radial**: it leaves the board, hops from light to light, and stops at the last one. A typical house has one for upstairs and one for down, often on a **6 amp** breaker.',
      'The usual way in Britain is **loop-in**: the hop happens at each ceiling rose. In plenty of newer homes it happens at the switches, which leaves a neutral there for smart switches.',
      'Lights need very little current now. Nine watts of LED does what a 60 watt bulb did.',
    ],
    related: ['ceiling-rose', 'radial', 'one-way-switching'],
  },
  {
    id: 'one-way-switching', title: 'One-way switch', group: 'Lighting',
    oneLiner: 'On, off, and always in the live.',
    body: [
      'The live goes in at **COM** and out at **L1**. The switch must cut the **live**, never the neutral. Cut the neutral and the light goes out, but the lampholder stays live for whoever changes the bulb.',
      'There’s normally no neutral at a British light switch. The blue there is the live coming back.',
    ],
    diagram: { art: 'switch-1way', pins: [
      { id: 'COM', label: 'COM', text: 'Common. The live comes in here.' }, { id: 'L1', label: 'L1', text: 'Switched live goes out.' }, { id: 'E', label: 'Earth', text: 'For the box, and for a metal plate if it has one.' },
    ] },
    related: ['two-way-switching', 'ceiling-rose', 'sleeving'],
  },
  {
    id: 'two-way-switching', title: 'Two-way switching', group: 'Lighting',
    oneLiner: 'Two roads, two gates, one light.',
    body: [
      'One light, two switches: stairs, landings, long rooms. Each switch joins its **COM** to **L1** or **L2**. There’s no off position, only this road or that one.',
      'Two wires called **strappers** link the switches. When both switches choose the same strapper, the path is complete.',
      'The other common way joins COM to COM, L1 to L1 and L2 to L2 between the switches, and brings the rose’s cable to L1 and L2 at one of them. Same result, no spare joint needed.',
    ],
    diagram: { art: 'two-way-switch', pins: [
      { id: 'feed', label: 'Live in', text: 'Arrives at the first COM.' },
      { id: 'com-1', label: 'First COM', text: 'Joins one strapper or the other.' },
      { id: 'strappers', label: 'Strappers', text: 'The two roads between the switches.' },
      { id: 'com-2', label: 'Second COM', text: 'Picks up whichever road it’s set to.' },
      { id: 'switched-line', label: 'Switched live', text: 'On to the lamp.' },
    ] },
    related: ['intermediate-switching', 'one-way-switching'],
  },
  {
    id: 'intermediate-switching', title: 'Intermediate switch', group: 'Lighting',
    oneLiner: 'It swaps the roads over.',
    body: [
      'For three switches or more. A two-way sits at each end and an **intermediate** goes in the middle, connected into both strappers. It passes them straight through, or crosses them.',
      'Need more? Add more intermediates. There’s no limit except the length of your hall.',
      'The terminals aren’t marked the same way on every make. Read the leaflet before you trust the letters.',
    ],
    diagram: { art: 'switch-intermediate', pins: [
      { id: 'A1', label: 'In 1', text: 'First strapper from one end.' }, { id: 'A2', label: 'In 2', text: 'Second strapper from the same end.' },
      { id: 'B1', label: 'Out 1', text: 'On to the other end.' }, { id: 'B2', label: 'Out 2', text: 'On to the other end.' },
    ] },
    related: ['two-way-switching', 'junction-box'],
  },
  {
    id: 'sleeving', title: 'Sleeving', group: 'Lighting',
    oneLiner: 'Two centimetres of honesty.',
    body: [
      'A short bit of coloured tube on the end of a wire. **Green and yellow** goes over the bare earth. **Brown** goes over any other colour that’s being used as a live.',
      'The blue in a switch cable is the famous one. It carries the live back from the switch, and without its brown sleeve it’s a lie waiting for the next person.',
    ],
    related: ['wire-colours', 'ceiling-rose', 'twin-and-earth'],
  },
  {
    id: 'smart-switches', title: 'Smart switches and the neutral', group: 'Lighting',
    oneLiner: 'It never sleeps, so it needs feeding.',
    body: [
      'An ordinary switch only breaks the **live**, so older wiring brings no neutral down to it. A smart switch has a small computer and a radio inside, awake all day. Most need a live to come in on and a **neutral** to go home on.',
      'If there’s a neutral behind the switch already, it’s an easy swap. If not, one way is to run a **three-core** down from the ceiling rose: live, neutral, switched live and earth, all in one coat.',
      'Some are made to work **without a neutral**. They let a trickle through the lamp to stay awake. Some LED lamps flicker or glow faintly with that, and the maker may sell a small part to fit at the lamp that cures it.',
    ],
    myth: { claim: 'No neutral? Just use the earth', truth: 'Never. The earth is for faults only. Borrow it and you put current on every bit of metal it’s meant to protect.' },
    related: ['one-way-switching', 'ceiling-rose', 'sleeving', 'cable-types'],
  },
];
