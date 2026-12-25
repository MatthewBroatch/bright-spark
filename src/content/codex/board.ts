import type { CodexEntry } from '../../shared/types';

export const board: CodexEntry[] = [
  {
    id: 'consumer-unit', title: 'Consumer unit (switchboard, fuse box, fuse board)', group: 'At the board',
    oneLiner: 'Four names, one box. Where one big supply becomes lots of small ones.',
    body: [
      'People call it the **fuse box**, the **fuse board**, the **switchboard** or just “the board”. On paper, in a home, it’s the **consumer unit**. It does three jobs: turns everything off, splits the supply into circuits, and cuts off any circuit that goes wrong.',
      'Splitting matters. Each circuit has its own cable and a breaker to suit it. A fault in the kitchen shouldn’t put the stairs in the dark.',
      'Since January 2016, new ones in homes have had to be non-combustible, which mostly means metal. An older plastic one isn’t automatically unsafe, but it’s worth having it checked.',
    ],
    diagram: { art: 'consumer-unit', pins: [
      { id: 'tails', label: 'Meter tails', text: 'Two thick cables bringing the supply in. Still live with the main switch off.' },
      { id: 'main-switch', label: 'Main switch', text: 'Cuts live and neutral to every circuit at once.' },
      { id: 'busbar', label: 'Busbar', text: 'A copper comb feeding live to every breaker.' },
      { id: 'rcbo', label: 'RCBO', text: 'One circuit’s breaker and RCD in one body.' },
      { id: 'neutral-bar', label: 'Neutral bar', text: 'Where the neutrals come home. With RCBOs, each circuit’s neutral goes through its own RCBO first.' },
      { id: 'earth-bar', label: 'Earth bar', text: 'Every circuit’s earth meets here, then goes to the main earth.' },
      { id: 'blank', label: 'Blank', text: 'Fills an unused gap, so nobody can touch what’s behind.' },
    ] },
    myth: { claim: 'With the main switch off, everything in the box is dead', truth: 'The tails coming in, and the top of the main switch, are still live. Only the supplier’s fuse stops those.' },
    related: ['main-switch', 'mcb', 'rcd', 'rcbo', 'spd', 'supply', 'part-p'],
  },
  {
    id: 'supply', title: 'The supply: main fuse, meter and tails', group: 'At the board',
    oneLiner: 'The bit that isn’t yours.',
    body: [
      'A cable comes in from the street to the **main fuse**, in a sealed block called the cut-out. Then come the **meter** and two thick **tails** to your consumer unit.',
      'The fuse and the incoming cable belong to the network operator. The meter belongs to your energy supplier. From the consumer unit onwards it’s yours.',
      'Never break those seals or pull that fuse, even if it looks easy. If anything here is hot, buzzing, scorched or damaged, stay clear and ring your network operator. In England, Scotland and Wales that’s **105**, free. In Northern Ireland it’s NIE Networks on **03457 643 643**.',
    ],
    diagram: { art: 'supply', pins: [
      { id: 'L', label: 'Live tail', text: 'Live all the time.' }, { id: 'N', label: 'Neutral tail', text: 'The way back to the street.' }, { id: 'E', label: 'Supply earth', text: 'Goes to the main earthing terminal.' },
    ] },
    related: ['consumer-unit', 'earthing', 'main-switch'],
  },
  {
    id: 'main-switch', title: 'Main switch', group: 'At the board',
    oneLiner: 'The big one. Know where yours is.',
    body: [
      'It cuts live and neutral to every circuit in the house in one go. In an emergency it’s the quickest way to make most things safe.',
      'Find yours today, in daylight, and make sure everyone at home can reach it. It’s no help behind the Christmas decorations.',
      'It’s a switch, not a protective device. It never trips by itself. If something in the board has turned itself off, that’s a breaker or an RCD.',
    ],
    diagram: { art: 'consumer-unit', pins: [
      { id: 'main-switch', label: 'Main switch', text: 'Usually the widest switch, at one end, often red.' }, { id: 'tails', label: 'Tails', text: 'These stay live whatever the switch says.' },
    ] },
    related: ['consumer-unit', 'safe-isolation'],
  },
  {
    id: 'mcb', title: 'MCB (circuit breaker)', group: 'At the board',
    oneLiner: 'A fuse you can switch back on.',
    body: [
      'A **miniature circuit breaker** protects the **cable**. It trips two ways. A bimetal strip bends as it warms, for a slow overload. A magnetic coil snaps it open at once for a short circuit.',
      'The number on it, like **B32**, means type B, 32 amps. The letter is how big a surge it forgives before the fast trip. Homes nearly always use B.',
      'It does **not** protect you from a shock. The current that can stop a heart is hundreds of times too small for it to notice. That’s an RCD’s job.',
    ],
    diagram: { art: 'mcb', pins: [
      { id: 'lever', label: 'Lever', text: 'Up is on, down is off. If it won’t stay up, there’s still a fault.' },
      { id: 'bimetal', label: 'Bimetal strip', text: 'Bends slowly with heat: too many heaters.' },
      { id: 'coil', label: 'Coil', text: 'Snaps instantly on a huge current: a short.' },
      { id: 'contacts', label: 'Contacts', text: 'The gap that opens.' },
      { id: 'arc-chute', label: 'Arc chute', text: 'Chops the spark into little pieces and puts it out.' },
    ] },
    myth: { claim: 'If it keeps tripping, fit a bigger one', truth: 'Then the cable becomes the fuse, and it’s inside your wall. A breaker that keeps tripping is doing its job. Find out why.' },
    related: ['breaker-lever', 'rcd', 'rcbo', 'overloading', 'cable-size'],
  },
  {
    id: 'breaker-lever', title: 'Reading a breaker: on, off or tripped?', group: 'At the board',
    oneLiner: 'Up is on. Down is off. Partway means something happened.',
    body: [
      'On a modern breaker, **lever up is on** and **lever down is off**. British light switches are the other way round, down for on, so it’s no surprise people hesitate. Some old main switches go down for on as well. When in doubt, read the words printed on it.',
      'Many breakers have a little coloured **flag**, moved by the metal parts inside. It’s usually **red for on** and **green for off**. That feels backwards if you’re thinking of traffic lights. But red here means danger: there’s power past this point. Not every maker does it the same way, and some only show the green.',
      'A **tripped** breaker often stops partway, but some makers’ drop right down to off. To put one back: unplug what upset it, push the lever **all the way down to off**, then up. If it trips again, leave it off and get it looked at.',
      'A flag is a good clue. It isn’t proof that a wire’s dead. The wrong breaker can be off, and so can the right one with something else still feeding the wires. Only a proved tester settles it.',
    ],
    diagram: { art: 'mcb', pins: [
      { id: 'lever', label: 'Lever', text: 'Up for on, down for off. Partway usually means tripped.' }, { id: 'contacts', label: 'Contacts', text: 'The gap that opens. The flag follows these.' },
    ] },
    facts: [{ k: 'Lever up', v: 'On' }, { k: 'Lever down', v: 'Off' }, { k: 'Lever partway', v: 'Tripped' }, { k: 'Red flag, usually', v: 'On' }, { k: 'Green flag, usually', v: 'Off' }],
    myth: { claim: 'Green means go', truth: 'Not on a breaker. Green usually means it’s open and nothing’s getting past. Red is the one to respect.' },
    related: ['mcb', 'main-switch', 'lock-off', 'voltage-indicator'],
  },
  {
    id: 'rcd', title: 'RCD', group: 'At the board',
    oneLiner: 'It counts the current out and counts it back in.',
    body: [
      'A **residual current device** compares live with neutral. In a healthy circuit they match exactly. If some is missing, it’s leaking to earth, perhaps through a person, so it switches off in a fraction of a second.',
      'The usual one at home trips at **30 milliamps**, less than a thousandth of what a power shower draws. New sockets and new lighting circuits in homes need one.',
      'It has a **test button**. Press it as often as its label says. If it doesn’t trip, get an electrician.',
    ],
    diagram: { art: 'consumer-unit', pins: [
      { id: 'rcd', label: 'RCD', text: 'On some boards one RCD looks after a whole group of circuits, so one fault takes out all of them.' },
    ] },
    myth: { claim: 'With an RCD you can’t get a shock', truth: 'You’ll still get one. It just stops it quickly. And if you hold live in one hand and neutral in the other, the sums balance and it won’t trip at all.' },
    related: ['rcbo', 'mcb', 'electric-shock', 'rcd-test'],
  },
  {
    id: 'rcbo', title: 'RCBO', group: 'At the board',
    oneLiner: 'Breaker and RCD in one body, one per circuit.',
    body: [
      'It does both jobs: trips for overloads and shorts like an MCB, and for leakage like an RCD.',
      'Because every circuit has its own, a leaky kettle takes out the sockets and leaves you the lights. That’s why most new boards are full of them.',
      'Each one watches its **own** neutral. Put a circuit’s neutral on the RCBO next door and the sums don’t match, so both trip.',
    ],
    diagram: { art: 'rcbo', pins: [
      { id: 'toroid', label: 'Sensing ring', text: 'Live and neutral both pass through. If they don’t match, it knows.' },
      { id: 'electronics', label: 'Electronics', text: 'Decides when a mismatch is too much.' },
      { id: 'bimetal', label: 'Bimetal strip', text: 'For slow overloads.' },
      { id: 'coil', label: 'Coil', text: 'For short circuits.' },
      { id: 'test-button', label: 'Test button', text: 'Creates a small pretend leak, to prove it works.' },
    ] },
    related: ['mcb', 'rcd', 'consumer-unit'],
  },
  {
    id: 'afdd', title: 'AFDD', group: 'At the board',
    oneLiner: 'It listens for sparks.',
    body: [
      'An **arc fault detection device** spots the ragged electrical noise of a loose joint or damaged flex arcing. That can start a fire without ever drawing enough current to trip a breaker, or leaking anything for an RCD to see.',
      'The wiring rules require them on ordinary socket circuits in some higher-risk homes, such as certain tall residential buildings, shared houses, student blocks and care homes. Elsewhere they’re recommended rather than required.',
    ],
    related: ['rcbo', 'overloading', 'bs7671'],
  },
  {
    id: 'spd', title: 'SPD (surge protection)', group: 'At the board',
    oneLiner: 'A pressure relief valve for lightning.',
    body: [
      'A **surge protective device** sits in the consumer unit and gives sudden spikes, from lightning or switching on the network, an easy way to earth before they reach your telly.',
      'New installations normally get one. It’s required where a surge could cause serious injury or major loss. Otherwise the owner can turn it down, if they’ll accept the risk of damage.',
      'Many have a small window that changes colour when they’re worn out. They give their lives, quietly, and need replacing.',
    ],
    related: ['consumer-unit', 'supply', 'bs7671'],
  },
];
