import type { CodexEntry } from '../../shared/types';

export const testing: CodexEntry[] = [
  {
    id: 'voltage-indicator', title: 'Voltage tester and proving unit', group: 'Tools',
    oneLiner: 'The one tool that decides whether you go home.',
    body: [
      'Two probes, a cable between them and a row of lights. In the catalogue it’s a **voltage indicator**. No settings to get wrong. And you never take its word for it: you prove it before and after on a **proving unit**, a little battery box that makes its own test voltage. So it lights up even when the whole house is off. A socket you know is live will do if you haven’t got one.',
      'Good probes have finger guards, and only a few millimetres of bare tip.',
      'A **volt pen** that beeps near a cable is handy for a first look. It is not proof of dead. Neither is a multimeter, which will happily read zero on the wrong setting.',
    ],
    myth: { claim: 'The neon screwdriver says it’s fine', truth: 'It works by passing a little current through you, and shows nothing if you’re well insulated. Use it for stirring paint.' },
    related: ['safe-isolation', 'lock-off', 'dead-testers'],
  },
  {
    id: 'multifunction-tester', title: 'Multifunction tester', group: 'Tools',
    oneLiner: 'A very expensive box that says “no”.',
    body: [
      'One instrument for most of the tests on a certificate: **continuity**, **insulation resistance**, **earth fault loop** and **RCD** times.',
      'The first two are done with the circuit **dead**, the last two with it **live**. The order matters: you don’t put mains into a circuit until the dead tests say it’s sound.',
    ],
    facts: [{ k: '1', v: 'Continuity' }, { k: '2', v: 'Insulation' }, { k: '3', v: 'Polarity' }, { k: '4', v: 'Loop, live' }, { k: '5', v: 'RCD, live' }],
    related: ['continuity', 'insulation-resistance', 'loop-impedance', 'rcd-test'],
  },
  {
    id: 'hand-tools', title: 'What’s in the van', group: 'Tools',
    oneLiner: 'Screwdrivers, strippers and a second flask.',
    body: [
      '**Insulated screwdrivers** marked 1000 V. Side cutters. **Wire strippers** set so they don’t nick the copper. A torch, a tape measure, a pencil that’s behind your ear.',
      'The insulated handle is a last line of defence. It isn’t permission to work live.',
    ],
    related: ['voltage-indicator', 'lock-off', 'joining-kit'],
  },
  {
    id: 'lock-off', title: 'Padlock and warning tag', group: 'Tools',
    oneLiner: 'Off is a wish. Locked off is a fact.',
    body: [
      'A small clip fits over a breaker so it can’t be pushed back on, and a **padlock** goes through the clip. The **tag** says who’s working, and not to switch it on.',
      'It’s there for people, not for electricity. Someone comes home, finds the telly dead and goes to the board to help. The lock stops them.',
      'One lock, one key, and the key stays in your pocket. It lives with the voltage tester. If you have one without the other, you’ve got half a tool.',
    ],
    myth: { claim: 'A bit of tape over the breaker will do', truth: 'Tape asks nicely. Anybody can peel it off, and somebody in a hurry will.' },
    related: ['safe-isolation', 'voltage-indicator', 'mcb'],
  },
  {
    id: 'dead-testers', title: 'Continuity and insulation testers', group: 'Tools',
    oneLiner: 'Two questions, one rule: dead wires only.',
    body: [
      'A **continuity tester** asks if a wire is joined up all the way. It sends a small current along and reads the ohms. Next to nothing is good. **OL** means it found no way through.',
      'An **insulation tester** asks if anything is getting through the coat. It pushes 500 volts and reads megohms. Here a big number is good.',
      'Both push their own power, so both are for **dead** wires. Meet mains coming the other way and a meter can fail, burst or burn you. A good one may refuse or beep, but you can’t tell by looking. Prove it dead first, every time.',
      'They’re often one box, with a knob to choose. Professionals carry them inside a **multifunction tester**.',
    ],
    facts: [{ k: 'Joined up', v: 'Next to no ohms' }, { k: 'Broken', v: 'OL' }, { k: 'Good coat', v: 'Hundreds of MΩ' }, { k: 'Bad coat', v: 'Under 1 MΩ' }],
    related: ['continuity', 'insulation-resistance', 'multifunction-tester', 'voltage-indicator'],
  },
  {
    id: 'joining-kit', title: 'Connectors and sleeves', group: 'Tools',
    oneLiner: 'The small stuff that lives in every pocket.',
    body: [
      'A **connector** makes a joint. Lift the lever, push the bare end in, close it. Everything in it is now one wire: make one live and they’re all live. Each hole takes one wire, and the box says what sizes it likes.',
      'A **sleeve** is a short bit of coloured tube that says what a wire is really doing. **Brown** for a live, **blue** for a neutral, **green and yellow** for an earth and nothing else.',
      'Neither takes the place of a proper box. A joint needs a lid over it.',
    ],
    related: ['junction-box', 'sleeving', 'labels'],
  },
  {
    id: 'labels', title: 'Tags and labels', group: 'Tools',
    oneLiner: 'Ten seconds now, or an hour later.',
    body: [
      'Two grey cables look the same from this end. So tag each one while you still know where it goes: **from the board**, **to the switch**, **to the next light**. A bit of tape and a pen will do.',
      'The board gets proper labels, one for every breaker, so anybody can find the right one in a hurry.',
      'But a label is only what somebody thought at the time. It tells you which breaker to try first. The **voltage tester** tells you if it was right.',
    ],
    related: ['consumer-unit', 'sleeving', 'safe-isolation'],
  },
  {
    id: 'fault-finding', title: 'Finding a fault', group: 'Testing',
    oneLiner: 'Cross off what it can’t be. Mend what’s left.',
    body: [
      'Start with what still works. If next door’s light is on, the breaker and everything on the way to that light are doing their jobs. That’s half the list gone, and you haven’t picked up a meter.',
      'Then **test in the middle**. If the middle’s good, the trouble is further on. If it’s bad, the trouble’s behind you. Keep halving what’s left. Sixteen suspects take four tests.',
      'Each kind of fault leaves its own mark. A **break** reads **OL** on the continuity tester. A **loose screw** gets through, but reads far more ohms than it should. A **touch**, from a nail or damp, reads tiny on the insulation tester. A **broken neutral** lights a voltage tester from L to earth but not from L to N, so it looks dead when it isn’t.',
      'One trap: anything still plugged in and switched on is a **way round**. A snapped wire can read a few hundred ohms, because the meter has gone the long way, through a kettle. Switch things off or unplug them before you trust a dead test.',
      'If a breaker trips only when something’s switched on, **unplug the lot and add one thing at a time**. If one appliance does it, that’s your culprit. If everything does it, look at the wiring they share.',
      'Then ask **why**. A fuse that blew because of the pump behind it will blow again. And don’t keep pushing a breaker back on: it’s telling you something.',
    ],
    facts: [{ k: 'Break', v: 'OL, end to end' }, { k: 'Loose screw', v: 'Too many ohms, end to end' }, { k: 'Touch', v: 'Tiny megohms, wire to wire' }, { k: 'Broken neutral', v: 'L to earth lit, L to N dark' }],
    myth: { claim: 'If it’s dead, change the socket', truth: 'A dead socket is usually the messenger. The trouble is often in the one before it.' },
    related: ['continuity', 'insulation-resistance', 'voltage-indicator', 'overloading', 'safe-isolation'],
  },
  {
    id: 'continuity', title: 'Continuity test', group: 'Testing',
    oneLiner: 'Is it really joined up all the way?',
    body: [
      'With the circuit dead, the tester sends a small current along a wire and measures the resistance. A good joint reads a fraction of an ohm. A break reads off the scale.',
      'Earth wires come first, because a broken one gives no other clue. On a **ring**, each of the three loops is measured end to end, to prove it really is a ring and not two long arms.',
    ],
    related: ['ring-final', 'earthing', 'multifunction-tester'],
  },
  {
    id: 'insulation-resistance', title: 'Insulation resistance test', group: 'Testing',
    oneLiner: 'Squeeze the cable and see if it leaks.',
    body: [
      'With the circuit dead and sensitive things unplugged, the tester pushes **500 volts DC** between the conductors and measures what gets through. Healthy cable lets almost nothing pass.',
      'The least the rules accept is **1 megohm**. New cable usually reads hundreds. Nails, damp and mice all bring it down.',
      'To find where, split the circuit in half and test each side. Repeat until there’s only one piece left to blame.',
    ],
    facts: [{ k: 'Test voltage', v: '500 V DC' }, { k: 'Minimum', v: '1 MΩ' }],
    related: ['safe-zones-cables', 'continuity', 'multifunction-tester'],
  },
  {
    id: 'loop-impedance', title: 'Earth fault loop (Zs)', group: 'Testing',
    oneLiner: 'If it all goes wrong, will enough current flow to trip it?',
    body: [
      'A breaker only trips fast if the fault current is big. That depends on the resistance of the whole loop: out along the live, through the fault, back down the earth, and all the way to the transformer in the street.',
      'Electricians call the total **Zs**. Lower is better. It’s measured with the power on, at the far end of the circuit, and compared with the limit for that breaker.',
    ],
    related: ['earthing', 'mcb', 'multifunction-tester'],
  },
  {
    id: 'rcd-test', title: 'RCD test', group: 'Testing',
    oneLiner: 'The button checks the works. The tester checks the time.',
    body: [
      'The **test button** proves the mechanism isn’t stuck. An electrician’s tester goes further: it leaks exactly the rated current and times the trip. A general type must be off within **300 milliseconds**.',
      'That’s less than a blink. For a person on the end of it, every bit of that matters.',
    ],
    facts: [{ k: 'Test current', v: '30 mA' }, { k: 'Longest allowed', v: '300 ms' }],
    related: ['rcd', 'rcbo', 'multifunction-tester'],
  },
  {
    id: 'bs7671', title: 'The wiring rules: BS 7671', group: 'Rules',
    oneLiner: 'The big book. It isn’t the law, but don’t argue with it.',
    body: [
      '**BS 7671**, the IET Wiring Regulations, is the national standard for electrical installations. We’re on the 18th Edition, with its latest changes published in 2026.',
      'It isn’t itself a law. But the law says the work must be safe, and following BS 7671 is the accepted way to show that it is.',
      'New editions don’t make your house illegal overnight. Work that was right when it was done isn’t automatically unsafe now. It just wouldn’t be done the same way today.',
    ],
    related: ['part-p', 'certificates', 'eicr'],
  },
  {
    id: 'part-p', title: 'Part P: who can do what', group: 'Rules',
    oneLiner: 'Some jobs have to be signed off. All jobs have to be safe.',
    body: [
      'In **England**, three kinds of job are **notifiable**: a new circuit, a replacement consumer unit, and additions or changes to circuits in the zones around a bath or shower, or in a room with a pool or sauna.',
      'Use an electrician registered with a **competent person scheme** and they’ll deal with it themselves. Otherwise you tell building control before you start, or have a registered certifier check it.',
      'Most other work isn’t notifiable, such as swapping a socket like for like. It must still be safe and properly tested.',
      '**Wales** has a longer list, including new wiring in kitchens and outdoors. **Scotland** uses its own building standards and warrants. **Northern Ireland** has no matching scheme, so a registered electrician is the sensible choice.',
    ],
    myth: { claim: 'It’s illegal to do your own electrics', truth: 'Not in England. But some jobs must be notified, all of it must be safe, and you’re the one responsible. Knowing which jobs aren’t for you is the skill.' },
    related: ['certificates', 'bs7671', 'bathroom-zones'],
  },
  {
    id: 'certificates', title: 'Certificates', group: 'Rules',
    oneLiner: 'If it isn’t written down, it wasn’t tested.',
    body: [
      'A new circuit or a new board comes with an **Electrical Installation Certificate**. Smaller jobs, like an added socket, get a **Minor Works** certificate. Both carry test results.',
      'Notifiable work also gets a **Building Regulations compliance certificate**, normally within 30 days. Keep them all. You’ll be asked for them when you sell.',
    ],
    related: ['part-p', 'eicr', 'multifunction-tester'],
  },
  {
    id: 'eicr', title: 'EICR: the electrical MOT', group: 'Rules',
    oneLiner: 'A health check for the wiring you can’t see.',
    body: [
      'An **Electrical Installation Condition Report** looks at the whole installation and tests a good part of it. Problems are coded: **C1** is danger now, **C2** is potentially dangerous, **C3** is improvement recommended. **FI** means look further.',
      'Every **10 years** is the usual advice for a home you own. In rented homes it’s at least every **5**. It’s a good idea before you buy, too.',
    ],
    facts: [{ k: 'Your own home', v: 'Every 10 years' }, { k: 'Rented', v: 'Every 5 years' }],
    related: ['certificates', 'bs7671', 'overloading'],
  },
];
