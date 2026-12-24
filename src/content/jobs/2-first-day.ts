import type { SpotLevel, WiringLevel } from '../../shared/types';
import { deadCoach, ends, flex, inspected, isolate, on, say, twin, way } from '../kit';

export const plugTop: WiringLevel = {
  id: 'plug-top', kind: 'wiring', chapter: 'first-day', title: 'Nan’s Lamp', address: 'No. 1', client: 'nan',
  learn: 'What live, neutral and earth are for, and what the fuse in a plug protects.',
  intro: [
    say('nan', 'It was my mother’s lamp. It has survived two wars, a flood and my brother. Then the plug fell off.', 'worried'),
    say('mo', 'Solid brass, so it wants all three wires. Brown’s the live: it brings the power, and it’s the one that bites. Blue’s the neutral: it takes the power home. Green and yellow’s the earth. It does nothing at all, until the day it saves your life.', 'thinking'),
    say('mo', 'Each wire goes under a brass screw, called a terminal. L is for live. N is for neutral. The mark like an upside-down Christmas tree is earth. You’ll see those three everywhere.'),
    say('mo', 'Then the fuse. Somebody’s left a 13 in there. You know what to do: read the watts off the lamp, do the sum, and fit the smallest one that copes.', 'cheeky'),
    say('mo', 'When you’ve done, I go round it with my tester. I do that on every job from now on. That lamp would light just as nicely with no earth on it. Working is one thing. Safe is another.', 'thinking'),
  ],
  debrief: '**Brown brings the power, blue takes it home, and earth is there for the bad day.** Earth is joined to the metal. When power gets somewhere it shouldn’t, that’s a **fault**, and the earth gives it a fast way out that blows the fuse, instead of waiting for a hand. The **fuse** protects the flex: a small one blows before a thin flex can cook. Leave the earth off and the lamp still lights. That’s why Mo checks: **working isn’t the same as safe**.',
  realLife: 'Anyone may wire a plug, and it’s a good thing to know. Clamp the flex’s outer jacket in the plug’s cord grip, make every screw tight, and fit the fuse size the maker asks for. Some lamps have no earth wire. They’re **double insulated**, and wear a square inside a square to prove it. Rule books, and some testers, call the live wire **line**. Same wire.',
  outro: [
    say('nan', 'Look at that. She’d have wept. Then she’d have told me to turn it off, because it’s daytime.', 'proud'),
    say('mo', 'First real job. Take the biscuit.', 'proud'),
  ],
  reactions: {
    bang: [
      say('nan', 'Is it meant to do that?', 'shocked'),
      say('nan', 'Well, I’m awake now.', 'cheeky'),
      say('nan', 'My brother used to make that noise. We didn’t fix him, either.', 'shocked'),
    ],
    trip: [
      say('nan', 'It’s gone quiet. I don’t trust quiet.', 'worried'),
      say('nan', 'Shall I get the candles? I’ve got a tin for candles.', 'thinking'),
    ],
    works: [
      say('nan', 'Oh, there she is.', 'proud'),
      say('nan', 'You may have a biscuit from the good tin.', 'happy'),
      say('nan', 'Now I can see the dust. Take it away again.', 'cheeky'),
    ],
  },
  unlocks: ['plug', 'wire-colours', 'earthing', 'ac-230'], pay: 25,
  board: { w: 1200, h: 760, scene: 'bench' },
  devices: [
    { id: 'plug', type: 'plug-13a', x: 380, y: 290, props: { fuse: 13, fuseOptions: [3, 5, 13] } },
    { id: 'lamp', type: 'appliance', x: 850, y: 370, label: 'Brass lamp, 40 W', props: { load: { name: 'Brass lamp', watts: 40, art: 'lamp' } } },
  ],
  cables: [{
    id: 'flex', kind: 'flex', csa: 0.75, lengthM: 2, cores: flex, surface: true, path: [[380, 660], [620, 660], [620, 150], [850, 150]],
    ends: [{ x: 380, y: 500, angle: 270, tag: 'From the lamp' }, { x: 850, y: 215, angle: 90, landed: on('lamp'), locked: true }],
  }],
  goals: [
    { id: 'works', text: 'The lamp lights', kind: 'works', device: 'lamp',
      hint: 'The power needs a way in and a way out. Brown goes to L, bottom right by the fuse. Blue goes to N, bottom left.' },
    { id: 'polarity', text: 'Brown wire on L (live), blue wire on N (neutral)', kind: 'polarity', device: 'lamp',
      hint: 'Brown goes to L, bottom right by the fuse, and blue to N, bottom left. The fuse can only cut off the live if the live goes through it.' },
    { id: 'earth', text: 'The brass is earthed: green and yellow on the top pin', kind: 'earthed', device: 'lamp',
      hint: 'Green and yellow goes on the top pin, the long one. The lamp lights without it, but if a wire comes loose inside, the brass goes live and no fuse blows.' },
    { id: 'fuse', text: 'The right fuse for the lamp', kind: 'fuse-ok', device: 'plug', expect: 3,
      hint: 'The lamp says 40 watts, and 40 ÷ 230 is about 0.2 amps. Tap the fuse and fit the smallest there is. A bigger one would sit and watch the flex burn.' },
    inspected('Check all three wires are on their screws in the plug. If the brass isn’t earthed, or a live end is loose, it isn’t finished, however nicely it glows.'),
  ],
  hints: [
    'Every terminal in a plug is marked: L, N, and the upside-down tree for earth. The colours tell you the rest.',
    'BRown goes Bottom Right. BLue goes Bottom Left. The one with stripes takes the top. For the fuse, read the label on the lamp.',
    'Brown to L, blue to N, green and yellow to earth at the top. Then the fuse: 40 ÷ 230 is about 0.2 amps, so tap it and pick the smallest there is.',
  ],
  coach: [
    { text: 'Pick up the brown wire and drop it on the terminal marked L, next to the fuse. That’s the live: it brings the power in.', point: 'plug.L', until: { landed: 'flex:0:L' } },
    { text: 'Blue is neutral, the way home. Bottom left, marked N.', point: 'plug.N', until: { landed: 'flex:0:N' } },
    { text: 'Green and yellow is earth. Top pin. It’s the longest pin, so it goes in first and comes out last.', point: 'plug.E', until: { landed: 'flex:0:E' } },
    { text: 'Now the fuse. How many watts does the lamp’s label say? Divide by 230 for the amps. Then tap the fuse and pick the smallest that copes.', point: 'lamp', until: { goal: 'fuse' } },
    { text: 'That’s a plug. Put it in and see.', until: { action: 'power-on' } },
  ],
  solution: { landings: ends('flex', 0, on('plug')), fuses: { plug: 3 } },
};

export const theBoard: WiringLevel = {
  id: 'the-board', kind: 'wiring', chapter: 'first-day', title: 'The Board', address: 'No. 2', client: 'gethin',
  learn: 'What a fuse box does, and why a house is split into circuits.',
  intro: [
    say('gethin', 'Every time all eleven trombones plug in their fairy lights, the whole house goes dark. One fuse, see. For everything.', 'worried'),
    say('mo', 'So he’s having a proper board. Switchboard, fuse box, fuse board, consumer unit: four names, one box. It takes one big supply and splits it into circuits. A circuit’s a loop of its own: one for the lights, one for the sockets.', 'thinking'),
    say('mo', 'See the two fat wires from the electricity meter? They’re the meter tails, and they feed the whole house. Brown brings the power in, so it goes to L on the big red main switch. Blue takes it back, so it goes to N.'),
    say('mo', 'The thick stripy one’s the main earth. It goes on the earth bar, that’s the brass strip with the upside-down tree. The cables in the walls have a bare copper wire instead of stripes. That’s earth too. Same strip.'),
    say('mo', 'Each circuit gets its own breaker: a fuse you can switch back on. When it switches itself off, we say it’s tripped. Brown goes on the breaker, blue on the N screw just above it. Never the one next door.'),
    say('mo', 'Why not? Because these are the clever sort, called RCBOs. They count the current going out and coming back. If some’s gone missing, maybe through a person, they trip. Borrow next door’s blue and the sums are wrong.', 'thinking'),
  ],
  debrief: '**One big supply, split into small circuits, each with its own breaker.** The **main switch** turns off the lot. Each **breaker** guards one cable: big enough for what’s plugged in, but never bigger than the cable can carry. Here each circuit’s **neutral goes on its own breaker**, because an **RCBO** counts the current out and counts it back. The part that counts is an **RCD**. A plain breaker that can’t count is an **MCB**. One fault now costs you one circuit, not the whole house.',
  realLife: 'Fitting or replacing a consumer unit is **notifiable** in England and Wales: building control has to know about it. The tails also stay live with the main switch off, so it’s always a job for a registered electrician. They slip a green and yellow tube over every bare earth where it leaves the cable. We leave those off to keep the picture clear.',
  outro: [
    say('gethin', 'So if the trombones trip it now…', 'thinking'),
    say('mo', 'You lose the sockets and keep the lights. You’ll be able to see who did it.', 'cheeky'),
  ],
  reactions: {
    bang: [
      say('gethin', 'B flat, that was. Lovely tone.', 'shocked'),
      say('gethin', 'Thirty years on the buses and I never heard a bang like it. Well. Once. Swansea.', 'shocked'),
      say('gethin', 'From the top, then. And a bit quieter.', 'cheeky'),
    ],
    trip: [
      say('gethin', 'And there it goes again. Like old times.', 'worried'),
      say('gethin', 'That’ll be the trombones. It’s always the trombones.', 'thinking'),
    ],
    works: [
      say('gethin', 'Lights AND sockets! At the same time! There’s posh.', 'proud'),
      say('gethin', 'Four names for one box, and now I’ve got one of all of them.', 'happy'),
    ],
  },
  unlocks: ['consumer-unit', 'main-switch', 'mcb', 'rcbo'], pay: 35,
  board: { w: 1340, h: 820, scene: 'cupboard' },
  devices: [
    { id: 'meter', type: 'supply', x: 140, y: 210, label: 'Meter and main fuse', props: {} },
    { id: 'cu', type: 'consumer-unit', x: 590, y: 610, props: { ways: [
      { id: 'W1', label: 'Lights', kind: 'rcbo', rating: 6, curve: 'B' },
      { id: 'W2', label: 'Sockets', kind: 'rcbo', rating: 6, ratingOptions: [6, 16, 20, 32], curve: 'B' },
      { id: 'W3', label: 'Spare', kind: 'spare', rating: 0 },
    ] } },
    { id: 'hall', type: 'light', x: 1140, y: 240, label: 'Hall light', props: { watts: 9 } },
    { id: 'sock', type: 'socket', x: 1140, y: 660, label: 'Sockets, with a 2,800 W kettle', props: { load: { name: 'Kettle', watts: 2800, art: 'kettle', fuse: 13 } }, state: { on: true } },
  ],
  cables: [
    { id: 'tails', kind: 'tails', csa: 25, lengthM: 1.5, cores: [{ id: 'L', colour: 'brown' }, { id: 'N', colour: 'blue' }], path: [[115, 450], [330, 450], [330, 330]],
      ends: [{ x: 115, y: 385, angle: 270, landed: { L: 'meter.L', N: 'meter.N' }, locked: true }, { x: 450, y: 370, angle: 90, tag: 'Tails from the meter' }] },
    { id: 'main', kind: 'single', csa: 16, lengthM: 1.5, cores: [{ id: 'E', colour: 'green-yellow' }], path: [[192, 420], [250, 420], [250, 600]],
      ends: [{ x: 192, y: 380, angle: 270, landed: { E: 'meter.E' }, locked: true }, { x: 300, y: 600, angle: 0, tag: 'Main earth' }] },
    { id: 'lights', kind: 'twin-earth', csa: 1.5, lengthM: 12, cores: twin, surface: false, path: [[705, 40], [1140, 40]],
      ends: [{ x: 705, y: 340, angle: 90, tag: 'To hall light' }, { x: 1140, y: 75, angle: 90, landed: on('hall'), locked: true }] },
    { id: 'power', kind: 'twin-earth', csa: 2.5, lengthM: 10, cores: twin, surface: false, path: [[1140, 450]],
      ends: [{ x: 890, y: 450, angle: 180, tag: 'To sockets' }, { x: 1140, y: 510, angle: 90, tag: '2.5 mm², carries 27 A', landed: on('sock'), locked: true }] },
  ],
  goals: [
    { id: 'main', text: 'Meter tails to the main switch: brown to L, blue to N', kind: 'polarity', device: 'cu',
      hint: 'The tails are the two fat wires from the electricity meter. On the red main switch, brown goes to L on the left, blue to N on the right. The whole house is fed through these two.' },
    { id: 'earth', text: 'The main earth is on the earth bar', kind: 'earthed', device: 'cu',
      hint: 'Look for the thick green and yellow wire tagged Main earth. It goes on the top brass strip, marked with an upside-down tree. Without it, every earth in the house leads nowhere.' },
    { id: 'lights', text: 'The Lights breaker runs the hall light', kind: 'truth-table',
      rows: [{ set: {}, working: ['hall'] }, { set: { 'cu.W1': false }, dead: ['hall'], working: ['sock'] }],
      hint: 'Take the cable tagged To hall light. Brown goes on the Lights breaker, blue on the N screw just above it, bare wire on the earth bar. Its own breaker means its own off switch.' },
    { id: 'power', text: 'The Sockets breaker suits the kettle and its cable', kind: 'rating-ok', device: 'cu', way: 'W2', circuit: ['power'],
      hint: 'The kettle takes 2,800 ÷ 230, about 12 amps, so a 6 switches off before the tea’s brewed. The cable’s tag says it can carry 27, so a 32 would let it cook. Tap the number on the Sockets breaker and pick one in between.' },
    { id: 'quiet', text: 'Nothing trips (no breaker switches itself off)', kind: 'no-trip',
      hint: 'These breakers count the current going out and coming back. Check each blue is on the N screw above its own breaker. On next door’s, neither can make its sums add up, so off they go.' },
    inspected('It all works, but look at the bare wires. Each one goes on the earth bar, the top brass strip, and no end stays loose. A kettle boils perfectly well with live metal on the outside.'),
  ],
  hints: [
    'Follow the power: meter, main switch, breaker, room. And every earth goes to the earth bar.',
    'Read the tags. The two thick tails go to the main switch, on the left of the board. Each circuit keeps its brown, blue and bare wires together at one breaker.',
    'The two fat meter tails: brown to L on the red main switch, blue to N. Main earth to the earth bar on the left. Hall light to the Lights breaker, sockets to the Sockets breaker: brown L, blue N, bare wire to earth. Then make the Sockets one a 20.',
  ],
  coach: [
    { text: 'Meter tails first: the two fat wires from the meter. Brown goes here, on L. That’s the power coming in.', point: 'cu.IN.L', until: { landed: 'tails:1:L' } },
    { text: 'And blue beside it, on N. That’s the way back. Everything in the house runs through these two.', point: 'cu.IN.N', until: { landed: 'tails:1:N' } },
    { text: 'Now the thick stripy one, tagged Main earth. It goes on the earth bar, the brass strip with the upside-down tree.', point: 'cu.IN.E', until: { landed: 'main:1:E' } },
    { text: 'Hall light next. Brown on the Lights breaker, blue on the N screw just above it, bare wire on the earth bar.', until: { land: [['lights:0:L', 'cu.W1.L'], ['lights:0:N', 'cu.W1.N'], ['lights:0:E', 'cu.W1.E']] } },
    { text: 'Sockets the same way, on the breaker marked Sockets. Brown, then blue just above it, then the bare wire.', until: { land: [['power:0:L', 'cu.W2.L'], ['power:0:N', 'cu.W2.N'], ['power:0:E', 'cu.W2.E']] } },
    { text: 'Now that breaker’s number. Enough amps for the kettle’s 2,800 watts, but no more than its cable’s tag says. The 2.5 mm² is how thick the copper is. Tap the number.', point: 'cu.W2.L', until: { goal: 'power' } },
    { text: 'That’s a whole house on one board. Power on.', until: { action: 'power-on' } },
  ],
  solution: {
    landings: { 'tails:1:L': 'cu.IN.L', 'tails:1:N': 'cu.IN.N', 'main:1:E': 'cu.IN.E', ...ends('lights', 0, way('W1')), ...ends('power', 0, way('W2')) },
    ratings: { 'cu.W2': 20 },
  },
};

export const deadCertain: WiringLevel = {
  id: 'dead-certain', kind: 'wiring', chapter: 'first-day', title: 'Dead Certain', address: 'No. 3', client: 'priya', startsLive: true,
  learn: 'How to be certain a circuit is dead before you touch it.',
  intro: [
    say('priya', 'The socket’s cracked right across. I’ve put a chair in front of it. I see people who didn’t.', 'worried'),
    say('mo', 'No jokes for this one. Live means there’s power in it. Dead means there isn’t. They look exactly the same, and mains doesn’t give second chances. So we never think a thing is dead. We prove it.', 'thinking'),
    say('mo', 'Off. Lock. Prove the tester works. Test it dead. Prove the tester again. Do all that and it’s isolated. Then, and only then, your hands go in.', 'thinking'),
    say('mo', 'The board says that breaker’s the front room. Boards say a lot of things.', 'worried'),
  ],
  debrief: '**It was the test that kept you safe, not the label.** So: off, lock, prove, test, prove. Switch it off. Lock it so nobody can switch it back. Prove your tester on a **proving unit**, a battery box with its own test voltage, or failing that on something you know is live. Test all three pairs: live to neutral, live to earth, neutral to earth. Then prove the tester again, in case it died halfway.',
  realLife: 'This is how every good electrician works, every time. In England, swapping a damaged socket like for like isn’t notifiable, but it still has to be done safely and tested after. If you haven’t got a lock, a two-probe tester and a way to prove it, you haven’t got the job. A plug-in socket tester, or one of those pens that beeps, is not proof that anything is dead.',
  outro: [
    say('priya', 'I wish everybody did it like that. I’d have a quieter Saturday.', 'proud'),
    say('mo', 'I’ve known two people who skipped a step. We’ll do it the same way every time, you and me.', 'thinking'),
  ],
  reactions: {
    bang: [
      say('priya', 'I’ll get my bag. Nobody move. Is everyone all right?', 'shocked'),
      say('priya', 'I’m off duty. Please let me stay off duty.', 'worried'),
    ],
    trip: [
      say('priya', 'It cut itself off? Good. I like a thing that knows when to stop.', 'thinking'),
      say('priya', 'Is that the breaker doing its job? I wish more people would.', 'cheeky'),
    ],
    works: [
      say('priya', 'Thank you. The chair can go back in the kitchen.', 'happy'),
      say('priya', 'You checked it three times. You’d be good in theatre.', 'proud'),
    ],
  },
  unlocks: ['safe-isolation', 'voltage-indicator', 'electric-shock'], pay: 40,
  board: { w: 1240, h: 780, scene: 'plaster-wall' },
  devices: [
    { id: 'cu', type: 'consumer-unit', x: 220, y: 530, props: { ways: [
      { id: 'W1', label: 'Kitchen', kind: 'rcbo', rating: 20, curve: 'B' },
      { id: 'W2', label: 'Front room', kind: 'rcbo', rating: 20, curve: 'B' },
      { id: 'W3', label: 'Lights', kind: 'rcbo', rating: 6, curve: 'B' },
    ] } },
    { id: 'old', type: 'socket', x: 640, y: 460, label: 'Cracked: out' },
    { id: 'new', type: 'socket', x: 1060, y: 460, label: 'New: in', state: { on: true } },
  ],
  cables: [
    { id: 'feed', kind: 'twin-earth', csa: 2.5, lengthM: 9, cores: twin, surface: false, path: [[206, 170], [850, 170]],
      ends: [{ x: 206, y: 370, angle: 90, landed: way('W1'), locked: true }, { x: 850, y: 260, angle: 90, tag: 'From the board', landed: on('old') }] },
  ],
  instruments: ['voltage-indicator', 'proving-unit'],
  goals: [
    { id: 'isolated', text: 'Isolated before any wire was touched: off, locked, proved dead', kind: 'isolated-first',
      hint: 'At the board, switch off the breaker that really feeds this socket, and padlock it. Press Prove it on the tester, test L to N, L to earth and N to earth, then press Prove it again. Labels lie, and live looks just like dead.' },
    { id: 'works', text: 'The new socket works', kind: 'works', device: 'new',
      hint: 'Move all three wires across from the cracked socket to the same marks on the new one: brown to L, blue to N, bare to earth. It needs a way in and a way back.' },
    { id: 'polarity', text: 'The new socket has brown on L and blue on N', kind: 'polarity', device: 'new',
      hint: 'On the new socket, brown goes to L and blue to N. Then the switches and fuses in whatever’s plugged in cut the live, which is the one that bites.' },
    inspected('The bare wire goes on the new socket’s earth, the upside-down tree. A lamp would run without it, and nobody would know until the bad day. And nothing gets left loose.'),
  ],
  hints: [
    'Don’t touch the socket yet. Everything starts at the consumer unit, and finishes with the tester.',
    'Choose a breaker, switch it off, padlock it. Press Prove it on the voltage tester, then test the socket. If any light comes on, that was the wrong breaker.',
    'It’s the Kitchen breaker. Off, padlock, Prove it, then test L to N, L to earth, N to earth, then Prove it again. Now move the three wires across: brown to L, blue to N, bare to earth.',
  ],
  coach: [
    { text: 'Hands in pockets. Start at the board. Which breaker do you think feeds this room? Switch it off.', until: { action: 'way' } },
    { text: 'Off isn’t enough. Somebody comes home and switches it on. Take the padlock and lock that breaker off.', until: { action: 'lock' } },
    { text: 'Take the voltage tester and press Prove it. That tries it on a proving unit, a little battery box that makes its own 230 volts. So it lights up even with the whole house off, and you know it works.', until: { isolation: 'prove-before' } },
    { text: 'Test the old socket with the two pointed probes: one on L, one on N. Lit? It’s live, and that label’s a liar. Switch breakers off one at a time until it goes dark.', point: 'old.L', until: { isolation: 'off' } },
    { text: 'Padlock the breaker that made the socket go dark. Not sure which? Main switch on, then try them one at a time. That tester may have just saved your life.', until: { isolation: 'lock' } },
    ...deadCoach('old'),
    { text: 'That’s proved dead. Now, and only now, hands in. Move all three wires to the new socket: brown to L, blue to N, bare to earth.', until: { land: [['feed:1:L', 'new.L'], ['feed:1:N', 'new.N'], ['feed:1:E', 'new.E']] } },
    { text: 'All three across. Now switch on and test it.', until: { action: 'power-on' } },
  ],
  solution: { landings: ends('feed', 1, on('new')), log: isolate('W1', 'old') },
};

export const spotTheBodge: SpotLevel = {
  id: 'spot-the-bodge', kind: 'spot', chapter: 'first-day', title: 'Spot the Bodge', address: 'No. 4', client: 'des',
  learn: 'What danger looks like before it bites.',
  intro: [
    say('des', 'New tenants Monday. I’ve given the kitchen a once-over myself. Good as new.', 'cheeky'),
    say('mo', 'Des. There’s smoke coming out of the wall.', 'shocked'),
    say('des', 'That’s atmosphere, that is.', 'cheeky'),
    say('mo', 'Eight things in this kitchen could hurt someone. Find them. And don’t go condemning anything that’s fine, or he’ll charge me for it.', 'thinking'),
  ],
  debrief: '**Most electrical danger shows itself before it bites.** Look for scorch marks, damaged flex, broken covers, heat, buzzing, or a smell of fish or burning. And most of it is boring: too much on one socket, or a flex somebody meant to replace. Look with your eyes. Leave the screws alone.',
  realLife: 'If you find any of these at home, stop using it and switch the circuit off if you can do that safely. Then call a registered electrician. In England, Scotland and Wales, landlords have to have the electrics in a rented home inspected at least every five years.',
  outro: [
    say('des', 'All right, all right. How much?', 'worried'),
    say('mo', 'Less than a funeral, Des.', 'thinking'),
  ],
  unlocks: ['overloading', 'fuse-types', 'eicr'], pay: 30,
  scene: 'dodgy-kitchen', timeLimitS: 150,
  hazards: [
    { id: 'adaptor-stack', title: 'A tower of adaptors', why: 'Every one of these plugs draws its current through one socket. A socket is good for 13 amps in all, not each. The metal inside overheats long before anything trips.', fix: 'One plug per outlet. If there aren’t enough, have more sockets fitted.' },
    { id: 'taped-flex', title: 'Flex mended with tape', why: 'Tape isn’t insulation, the plastic coat that keeps the power in. It peels off with steam and handling, and there’s mains under there, on the thing you pick up with wet hands.', fix: 'Bin the kettle. A damaged flex is replaced whole, never joined and never taped.' },
    { id: 'fork-in-toaster', title: 'A fork in a plugged-in toaster', why: 'The glowing wires in a toaster are bare, live metal. The fork joins them to the hand.', fix: 'Unplug it, let it cool, and use wooden tongs. Turning it off at the toaster is not enough.' },
    { id: 'flex-in-sink', title: 'A radio flex trailing through the sink', why: 'Water, mains and bare hands. If that flex is nicked anywhere, the water is live too.', fix: 'Dry hands, socket off, unplug it. Then give the radio a home well away from the sink.' },
    { id: 'scorched-socket', title: 'Scorch marks round a socket', why: 'Brown marks mean something loose has been getting very hot. A breaker won’t trip for this, because the current is normal. It’s the loose connection that burns.', fix: 'Stop using it, switch the circuit off, and have the socket and its wiring looked at today.' },
    { id: 'open-board', title: 'A gap in the consumer unit', why: 'The cover’s missing from an unused slot, so a finger, or a child’s finger, can reach live metal. It also lets a fire out of the box.', fix: 'A proper blanking piece, fitted by an electrician. Cardboard doesn’t count, Des.' },
    { id: 'cracked-switch', title: 'A broken light switch', why: 'Behind that plate is live brass, and people find light switches in the dark, by feel.', fix: 'Isolate the circuit and change the switch. Until then, nobody uses it.' },
    { id: 'coiled-reel', title: 'A heater on a coiled extension reel', why: 'Wound up, the cable can’t lose its heat. A big heater can melt it into one lump.', fix: 'Unwind a reel fully before using it. Plug heaters straight into the wall.' },
  ],
  redHerrings: [
    { id: 'cooker-switch', why: 'Big, red and perfectly healthy. It cuts off the cooker so you can work on it, or stop it in a hurry.' },
    { id: 'fused-spur', why: 'It looks odd with a little fuse in the front, but it’s just a switch for one thing that’s wired in for good. You’ll fit one yourself at No. 10.' },
    { id: 'extractor', why: 'Greasy, yes. Dangerous, no. Des, wash your filter.' },
    { id: 'under-cupboard-lights', why: 'Properly fixed, properly fitted. Nice, even.' },
    { id: 'washing-machine', why: 'On its own socket, flex in good order. Leave it be.' },
    { id: 'fridge', why: 'Humming is what fridges do. It’s the sockets that shouldn’t.' },
  ],
};
