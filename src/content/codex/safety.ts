import type { CodexEntry } from '../../shared/types';

export const safety: CodexEntry[] = [
  {
    id: 'electric-shock', title: 'If someone gets a shock', group: 'Safety',
    oneLiner: 'Don’t touch them. Turn it off first.',
    body: [
      '**1. Don’t touch them** while they may still be touching the electricity. It will have you as well.',
      '**2. Turn it off.** At the plug, the breaker or the main switch, whichever is quickest.',
      '**3. If you can’t**, stand on something dry that doesn’t conduct, like a plastic mat or a thick book, and use something dry and wooden, like a broom handle, to push their arm or leg away from the source. Never do this with overhead lines or anything high voltage: stay well back and ring 999.',
      '**4. Then check** whether they’re responding and breathing. If they’re not, ring **999 or 112**, put it on speaker and start CPR. They’ll talk you through it.',
      'Get anyone who’s had a real shock checked by a doctor, even if they say they’re fine. Burns can be worse inside than they look, and a heart can be upset later.',
    ],
    related: ['main-switch', 'rcd', 'safe-isolation'],
  },
  {
    id: 'safe-isolation', title: 'Safe isolation', group: 'Safety',
    oneLiner: 'Off, lock, prove, test, prove.',
    body: [
      'Dead isn’t something you assume. It’s something you prove, in the same order every time.',
      '**Find** the right circuit and switch it **off**. **Lock** it, keep the key on you, and leave a sign. **Prove** your two-pole tester on a proving unit, or failing that on something you know is live. **Test** live to neutral, live to earth and neutral to earth. **Prove** the tester again.',
      'That last step feels silly. But a tester that died a minute ago says “dead” to everything.',
      'Watch for the traps: wrong labels, a second circuit in the same box, a neutral borrowed from next door. That’s why you test at the exact place you’re about to put your hands.',
    ],
    facts: [{ k: '1', v: 'Off' }, { k: '2', v: 'Lock' }, { k: '3', v: 'Prove' }, { k: '4', v: 'Test' }, { k: '5', v: 'Prove' }],
    myth: { claim: 'I turned it off, so it’s off', truth: 'You turned something off. Whether it was the right something is what the tester’s for.' },
    related: ['voltage-indicator', 'electric-shock', 'main-switch'],
  },
  {
    id: 'earthing', title: 'Earthing and the main earthing terminal', group: 'Safety',
    oneLiner: 'The wire that does nothing, until it does everything.',
    body: [
      'Every metal case is joined by a green and yellow wire back to the **main earthing terminal**, and from there to the supply’s earth. If a live wire comes loose and touches the case, a big current rushes down the earth and trips the breaker, or an RCD spots it first.',
      'Without that wire, nothing trips. The case just sits there at 230 volts, looking normal, until somebody touches it and becomes the earth wire.',
      'Some houses take their earth from the supply cable. Others, often in the country, have a **rod** in the ground and depend on an RCD.',
      'Things marked with a **square inside a square** are double insulated. They don’t need an earth, which is why some flexes have only two cores.',
    ],
    diagram: { art: 'met', pins: [{ id: 'E', label: 'Main earthing terminal', text: 'Circuit earths, bonding and the supply earth all meet here.' }] },
    myth: { claim: 'It works fine without the earth, so it can’t matter', truth: 'A seat belt doesn’t help the car drive, either.' },
    related: ['bonding', 'rcd', 'supply', 'loop-impedance'],
  },
  {
    id: 'bonding', title: 'Bonding', group: 'Safety',
    oneLiner: 'Making sure all the metal agrees.',
    body: [
      'You get a shock from a **difference** in voltage between two things you touch. **Main bonding** joins incoming metal pipes, such as gas and water, to the main earthing terminal, so in a fault they all rise and fall together.',
      'It’s that thick green and yellow cable clamped to the pipe by your meter, with a label that says not to remove it. Believe the label.',
      'Older bathrooms often have extra bonding between the pipes. Newer ones can often leave it out, if the RCDs and main bonding are all in order.',
    ],
    diagram: { art: 'pipe', pins: [{ id: 'E', label: 'Bonding clamp', text: 'On clean metal pipe, near where it comes in.' }] },
    related: ['earthing', 'bathroom-zones'],
  },
  {
    id: 'overloading', title: 'Overloading and overheating', group: 'Safety',
    oneLiner: 'Heat is how electricity tells you off.',
    body: [
      'Too many hungry things on one outlet make it hot. **Kettle, heater, washing machine, dryer:** plug those straight into a wall socket, one each. Never plug one extension lead into another.',
      'A loose connection gets hot too, even at normal current. No breaker sees it. You find it by brown marks, buzzing, a warm plate or a **fishy, burning smell**.',
      'Uncoil extension reels completely before use. If anything is scorched, stop using it and get it looked at.',
    ],
    related: ['mcb', 'fuse-types', 'afdd', 'cable-size'],
  },
  {
    id: 'bathroom-zones', title: 'Bathroom zones', group: 'Safety',
    oneLiner: 'The nearer the water, the stricter the rules.',
    body: [
      '**Zone 0** is inside the bath or shower tray. **Zone 1** is above it, up to 2.25 metres, or the shower head if that’s higher. **Zone 2** is the next 0.6 metres out.',
      'Zone 0 allows only special fittings at 12 volts or less. Zones 1 and 2 allow suitable fixed equipment, rated at least **IPX4**. Shaver units can go in zone 2 if they’re clear of spray.',
      'Ordinary **13 amp sockets** must be at least **2.5 metres** from zone 1. It used to be 3, so you’ll still see that in older books. Every circuit in the room needs 30 mA RCD protection.',
      'A wet room with no tray has its own version: zone 1 reaches 1.2 metres from the shower outlet, and there’s no zone 2.',
    ],
    diagram: { art: 'bathroom-zones', pins: [
      { id: 'zone-0', label: 'Zone 0', text: 'In the water. IPX7, 12 volts at most.' }, { id: 'zone-1', label: 'Zone 1', text: 'Straight above. IPX4 or better.' }, { id: 'zone-2', label: 'Zone 2', text: '0.6 metres further. IPX4 or better.' },
      { id: 'outside', label: 'Outside the zones', text: 'Ordinary fittings, if the damp won’t hurt them.' }, { id: 'height', label: '2.25 m', text: 'Where zones 1 and 2 stop.' }, { id: 'socket', label: 'Socket', text: '2.5 metres or more from zone 1.' },
    ] },
    related: ['ip-ratings', 'low-volts', 'rcd', 'bonding', 'part-p'],
  },
  {
    id: 'ip-ratings', title: 'IP ratings', group: 'Safety',
    oneLiner: 'Two numbers: one for fingers and dust, one for water.',
    body: [
      'IP stands for ingress protection. The **first** digit is how well it keeps out solid things, from hands to dust. The **second** is water. Higher is tougher, and an **X** just means that one isn’t stated.',
      'So **IPX4** shrugs off splashes from any direction. **IP65** is dust-tight and copes with jets. **IPX7** survives a short dunking.',
      'For water, higher is only tougher **up to 6**. 7 and 8 are about going under, and that’s a different test. An IPX7 light can sit in a bath and still not be fit for a hose. If it’s passed both, the label gives both, like **IP65/IP67**.',
    ],
    facts: [{ k: 'IPX4', v: 'Splashes' }, { k: 'IPX5', v: 'Water jets' }, { k: 'IPX7', v: 'Brief immersion' }],
    myth: { claim: 'IPX7 is better than IPX5 at everything', truth: 'It’s better at being sunk. It promises nothing about jets.' },
    related: ['bathroom-zones', 'low-volts'],
  },
  {
    id: 'low-volts', title: 'Wet skin, 12 volts and the transformer', group: 'Safety',
    oneLiner: 'You can’t dry the bath, so turn down the push.',
    body: [
      'What hurts you is the current that gets through you, and most of what holds it back is your **skin**. Water takes a lot of that away. The mains pushes just as hard as ever, there’s simply less in its way, so the same mistake does far more harm in a bathroom.',
      'So inside the bath or shower tray the most you’re allowed is **12 volts**. A push that small gets far less through, even through wet skin.',
      'The 12 volts comes from a **transformer**, a box that turns 230 into 12 and keeps the two sides apart. It has 230 volts going in, so it belongs **outside the zones**, not under the bath.',
      'A bathroom shaver socket has a transformer inside as well. That one’s there to keep you apart from the mains, which is why it can go closer to the water than an ordinary socket.',
    ],
    myth: { claim: '12 volts is safe, so any old 12 volt light can go in the bath', truth: 'It has to be the right kind of supply, and the light has to be made to go under water: IPX7 or better, and marked for zone 0.' },
    related: ['bathroom-zones', 'ip-ratings', 'electric-shock', 'volts-amps'],
  },
  {
    id: 'safe-zones-cables', title: 'Where cables hide in walls', group: 'Safety',
    oneLiner: 'Straight up, straight down, straight across.',
    body: [
      'Cables less than **50 mm** deep should only run where you’d expect them: **straight up, down or sideways** from a socket, switch or other fitting, or within **150 mm** of the ceiling or of a corner where two walls meet.',
      'So never drill in line with a fitting, above, below or beside it, nor within 150 mm of the ceiling or a corner. That goes for the other side of a thin wall, too.',
      'They normally need 30 mA RCD protection as well, or metal protection that’s earthed. That’s what saved Kit and the pigeons.',
      'Older houses, and people like Des, didn’t always follow the rules. Use a detector, and drill gently.',
    ],
    diagram: { art: 'safe-zones', pins: [
      { id: 'vertical', label: 'Up and down', text: 'From any fitting.' }, { id: 'horizontal', label: 'Side to side', text: 'From any fitting.' }, { id: 'ceiling-band', label: 'Top 150 mm', text: 'All the way along the top of the wall.' },
      { id: 'corner-band', label: 'Corner 150 mm', text: 'Either side of where two walls meet.' }, { id: 'diagonal', label: 'Diagonal', text: 'Never allowed at this depth. And yet.' },
    ] },
    related: ['rcd', 'twin-and-earth', 'insulation-resistance'],
  },
];
