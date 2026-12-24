import type { PlaceLevel, WiringLevel } from '../../shared/types';
import { ends, flex, inspected, on, say, twin, way } from '../kit';

export const ringMain: WiringLevel = {
  id: 'ring-main', kind: 'wiring', chapter: 'ring', title: 'Ring Ring', address: 'No. 9', client: 'gethin',
  learn: 'What a ring is, and why Britain wires its sockets that way.',
  intro: [
    say('gethin', 'Number nine’s been empty since the summer, so the band rehearses here. Three sockets. Heater, kettle, and the big amplifier for the quiet bits.', 'happy'),
    say('mo', 'Then we’ll want a ring. The cable leaves the board, visits every socket and comes home again. So every socket is fed from both directions.', 'thinking'),
    say('mo', 'My mate’s done as far as the second socket. The tag on each loose end says where the cable goes next, not where to plug it in. Finish the loop. And I mean finish it.'),
  ],
  debrief: '**A ring has to come all the way home.** Each socket is then fed two ways round, so the current splits and shares. That’s how **2.5 mm²** cable rated around 27 amps can sit safely behind a **32 amp** breaker. Leave the ring open and every socket still works, but one leg can end up carrying far more than its share. Nothing tells you. Only a test does.',
  realLife: 'Britain took to rings after the war. Copper was short, a lot of homes needed building, and one loop used less cable than a separate run to every socket. A new ring is a new circuit, so it’s notifiable in England. An electrician tests all three loops, line, neutral and earth, from the board before switching on.',
  outro: [
    say('gethin', 'From the top, boys! “Silent Night”! With feeling!', 'proud'),
    say('mo', 'Van. Now. Go.', 'shocked'),
  ],
  reactions: {
    bang: [
      say('gethin', 'Who gave Glyn the cymbals?', 'shocked'),
      say('gethin', 'That’s our big finish sorted.', 'cheeky'),
      say('gethin', 'Mind the uniforms! They’re hired!', 'shocked'),
    ],
    trip: [
      say('gethin', 'Never mind, lads. We do most of our best work in the dark.', 'happy'),
      say('gethin', 'That’s eleven cold teas, and I’m the one who has to tell them.', 'worried'),
    ],
    works: [
      say('gethin', 'Kettle’s on! Tea for eleven!', 'happy'),
      say('gethin', 'Round and home again. Like the number nine, only it’s on time.', 'proud'),
    ],
  },
  unlocks: ['ring-final', 'socket', 'cable-size'], pay: 65,
  board: { w: 1360, h: 920, scene: 'plaster-wall' },
  devices: [
    { id: 'cu', type: 'consumer-unit', x: 200, y: 740, props: { ways: [{ id: 'W1', label: 'Sockets', kind: 'rcbo', rating: 32, curve: 'B' }] } },
    { id: 's1', type: 'socket', x: 520, y: 270, label: 'Socket 1', state: { on: true }, props: { load: { name: 'Fan heater', watts: 2800, art: 'heater', fuse: 13 } } },
    { id: 's2', type: 'socket', x: 960, y: 270, label: 'Socket 2', state: { on: true }, props: { load: { name: 'Kettle', watts: 2600, art: 'kettle', fuse: 13 } } },
    { id: 's3', type: 'socket', x: 960, y: 750, label: 'Socket 3', state: { on: true }, props: { load: { name: 'Amplifier', watts: 400, art: 'radio', fuse: 3 } } },
  ],
  cables: [
    { id: 'c1', kind: 'twin-earth', csa: 2.5, lengthM: 8, cores: twin, surface: false, path: [[170, 60], [480, 60]],
      ends: [{ x: 170, y: 580, angle: 90, landed: way('W1'), locked: true }, { x: 480, y: 110, angle: 90, landed: on('s1'), locked: true }] },
    { id: 'c2', kind: 'twin-earth', csa: 2.5, lengthM: 5, cores: twin, surface: false, path: [[570, 60], [920, 60]],
      ends: [{ x: 570, y: 110, angle: 90, landed: on('s1'), locked: true }, { x: 920, y: 110, angle: 90, landed: on('s2'), locked: true }] },
    { id: 'c3', kind: 'twin-earth', csa: 2.5, lengthM: 6, cores: twin, surface: false, path: [[1260, 160], [1260, 640]],
      ends: [{ x: 1120, y: 160, angle: 180, tag: 'To socket 3' }, { x: 1120, y: 640, angle: 180, tag: 'From socket 2' }] },
    { id: 'c4', kind: 'twin-earth', csa: 2.5, lengthM: 8, cores: twin, surface: false, path: [],
      ends: [{ x: 800, y: 600, angle: 0, tag: 'Back to the board' }, { x: 410, y: 600, angle: 180, tag: 'From socket 3' }] },
  ],
  goals: [
    { id: 'works', text: 'Socket 3 works', kind: 'works', device: 's3',
      hint: 'Trace it back: socket 3 needs line and neutral from somewhere. Socket 2 is its nearest neighbour.' },
    { id: 'polarity', text: 'Brown to L, blue to N at socket 3', kind: 'polarity', device: 's3',
      hint: 'Two browns on L, two blues on N. A pair swapped at one socket shorts the ring, or turns everything after it back to front.' },
    { id: 'ring', text: 'Line, neutral and earth all make a complete ring', kind: 'ring', cables: ['c1', 'c2', 'c3', 'c4'],
      hint: 'It all works, so it looks finished. But a ring has to come home. Check the last cable is landed at the board as well as at the socket, all three cores.' },
    { id: 'quiet', text: 'Nothing trips with everything running', kind: 'no-trip',
      hint: 'If it goes bang, a brown and a blue have met. If it trips quietly, look for a core on the wrong terminal.' },
    inspected('The earths make a ring too, and every socket needs one. The amplifier will play all night without it. That’s what makes it dangerous.'),
  ],
  hints: [
    'You should be able to walk your finger along the cable from the board, through every socket and back to the board.',
    'Two loose ends at socket 3, one at socket 2, and one at the board. The one at the board is the one people forget.',
    'Every end the same: brown to L, blue to N, bare to earth. At the board they share the Sockets terminals with the cable that’s already there.',
  ],
  solution: { landings: { ...ends('c3', 0, on('s2')), ...ends('c3', 1, on('s3')), ...ends('c4', 0, on('s3')), ...ends('c4', 1, way('W1')) } },
};

export const spur: WiringLevel = {
  id: 'spur', kind: 'wiring', chapter: 'ring', title: 'Nan’s Sister’s Boiler', address: 'No. 10', client: 'nan',
  learn: 'What a fused spur is for, and which side is which.',
  intro: [
    say('nan', 'My sister Comfort is in Accra for the winter. She has asked me to mind her new boiler. She has left nine pages of notes.', 'happy'),
    say('mo', 'A boiler’s wired in, not plugged in, so it wants a fused connection unit. Think of it as a plug and socket that got married. A switch and a fuse, and nobody can unplug it.', 'thinking'),
    say('mo', 'Two sides. Supply is from the house, load is to the boiler. The switch only kills the load side. Supply stays live behind that plate, on or off, so nothing of the boiler’s goes there.', 'thinking'),
    say('mo', 'And there’s a fuse to choose, same as a plug. The boiler has its watts on it. You know the sum.', 'cheeky'),
  ],
  debrief: '**Switched off isn’t dead: a spur’s supply side is always live.** The switch only kills the **load** side, which is where the boiler belongs. A **spur** is a branch off the ring, and the **fused connection unit** gives one fixed appliance a switch and a small fuse of its own. That fuse is there for the thin flex. The 32 amp breaker would let it melt without so much as a flicker.',
  realLife: 'One cable off a ring socket may feed one single or double socket, or one fixed appliance. Don’t string more on the end. Follow the boiler maker’s instructions for the fuse: most ask for 3 amps. Nobody opens a spur because its switch is off: isolate the circuit at the board and prove it dead. Adding one isn’t notifiable in England outside a bathroom’s zones, but Wales is stricter about kitchens. The gas side is for a Gas Safe engineer, always.',
  outro: [
    say('nan', 'Page seven says to thank the electrician and offer a biscuit.', 'happy'),
    say('mo', 'What’s page eight?', 'thinking'),
    say('nan', 'Count the biscuits.', 'cheeky'),
  ],
  reactions: {
    bang: [
      say('nan', 'That is not in the notes.', 'shocked'),
      say('nan', 'I’m not putting that in the photograph.', 'worried'),
      say('nan', 'Nine pages, and not one word about a bang.', 'shocked'),
    ],
    trip: [
      say('nan', 'Page four. “If it goes quiet, ring me.” It’s midnight there. I’ll ring.', 'thinking'),
      say('nan', 'If it’s broken, it was like that when I got here.', 'cheeky'),
    ],
    works: [
      say('nan', 'Warm! I shall send her a photograph of the radiator.', 'proud'),
      say('nan', 'Hear that? That’s the sound of my sister having nothing to complain about.', 'cheeky'),
    ],
  },
  unlocks: ['fcu', 'spur', 'fuse-types'], pay: 55,
  board: { w: 1380, h: 820, scene: 'kitchen' },
  devices: [
    { id: 'cu', type: 'consumer-unit', x: 180, y: 640, props: { ways: [{ id: 'W1', label: 'Sockets', kind: 'rcbo', rating: 32, curve: 'B' }] } },
    { id: 'sock', type: 'socket', x: 500, y: 330, label: 'Ring socket' },
    { id: 'fcu', type: 'fcu', x: 1050, y: 330, label: 'Fused spur', props: { fuse: 13, fuseOptions: [3, 13] } },
    { id: 'boiler', type: 'appliance', x: 760, y: 660, label: 'Boiler, 120 W', props: { load: { name: 'Boiler', watts: 120, art: 'boiler' } } },
  ],
  cables: [
    { id: 'r1', kind: 'twin-earth', csa: 2.5, lengthM: 8, cores: twin, surface: false, path: [[150, 100], [455, 100]],
      ends: [{ x: 150, y: 480, angle: 90, landed: way('W1'), locked: true }, { x: 455, y: 175, angle: 90, landed: on('sock'), locked: true }] },
    { id: 'r2', kind: 'twin-earth', csa: 2.5, lengthM: 14, cores: twin, surface: false, path: [[545, 50], [215, 50]],
      ends: [{ x: 545, y: 175, angle: 90, landed: on('sock'), locked: true }, { x: 215, y: 480, angle: 90, landed: way('W1'), locked: true }] },
    { id: 'spur', kind: 'twin-earth', csa: 2.5, lengthM: 3, cores: twin, surface: false, path: [],
      ends: [{ x: 650, y: 230, angle: 180, tag: 'To the fused spur' }, { x: 895, y: 230, angle: 0, tag: 'From the ring socket' }] },
    { id: 'tail', kind: 'flex', csa: 0.75, lengthM: 1.5, cores: flex, surface: true, path: [[1290, 230], [1290, 490], [760, 490]],
      ends: [{ x: 1205, y: 230, angle: 180, tag: 'To the boiler' }, { x: 760, y: 505, angle: 90, landed: on('boiler'), locked: true }] },
  ],
  goals: [
    { id: 'works', text: 'The boiler runs', kind: 'works', device: 'boiler',
      hint: 'Power goes in on the supply side, through the switch and fuse, and out on the load side to the flex.' },
    { id: 'isolated', text: 'Spur switched off, the boiler is completely dead', kind: 'isolated-by', device: 'boiler', switch: 'fcu',
      hint: 'Something still reaches the boiler with the spur switched off. Its brown and its blue both belong on the load side. Whatever sits on supply stays live, and dodges the fuse as well.' },
    { id: 'side', text: 'The house feeds the supply side', kind: 'joined', a: 'sock.L', b: 'fcu.IN.L',
      hint: 'It works either way round, so this one hides. Supply is from the house, and it’s always live. Swap the two sides and the little fuse can stay live with the switch off, waiting for whoever comes to change it.' },
    { id: 'polarity', text: 'Line and neutral the right way round', kind: 'polarity', device: 'boiler',
      hint: 'Brown to an L, blue to an N, at both sides of the spur.' },
    { id: 'fuse', text: 'A fuse to suit the boiler', kind: 'fuse-ok', device: 'fcu', expect: 3,
      hint: '120 ÷ 230 is about half an amp, and it’s on thin flex. Which of the two fuses copes with that, and still gives up before the flex does? Tap the fuse carrier.' },
    inspected('Bare wire from the ring and green and yellow from the flex, both on the spur’s earth terminal. And don’t forget the bare one at the socket. The boiler won’t complain. It’ll just wait.'),
  ],
  hints: [
    'Start at the socket: the spur takes its power from the same terminals the ring uses.',
    'Solid cable from the socket to the supply side, flex from the load side to the boiler. Then look at the fuse.',
    'At the socket: brown L, blue N, bare earth. At the spur: supply L and N from the socket, load L and N to the flex, both earths together. The boiler takes about half an amp, so it’s the smaller fuse.',
  ],
  solution: {
    landings: { ...ends('spur', 0, on('sock')), ...ends('spur', 1, on('fcu', 'IN.L', 'IN.N')), ...ends('tail', 0, on('fcu', 'OUT.L', 'OUT.N')) },
    fuses: { fcu: 3 },
  },
};

export const showerPower: WiringLevel = {
  id: 'shower-power', kind: 'wiring', chapter: 'ring', title: 'Power Shower', address: 'No. 11', client: 'kwame',
  learn: 'How to choose a cable and a breaker for a big load.',
  intro: [
    say('kwame', 'Nine and a half kilowatts. It said “monsoon” on the box. Last bloke ran it off the sockets and the cable got so hot it smelled of toast.', 'happy'),
    say('mo', 'Because nobody did the sum. You will. It’s the one from the shed, just bigger: watts, over 230, gives you amps.', 'thinking'),
    say('mo', 'A fuse had to carry the load and save the flex. A breaker has to carry the load and save the cable. So: amps first, then the breaker, then the cable. Each one at least as big as the last.', 'thinking'),
  ],
  debrief: '**Load, then breaker, then cable: each at least as big as the last.** Amps are **watts over volts**: 9,500 ÷ 230 is about 41. Forty-one, forty-five, forty-seven. The breaker is there to protect the cable. It couldn’t care less about the shower. And that isolator cuts off the shower, but the side fed from the board is **always live** behind the plate.',
  realLife: 'Real cable sizing also allows for insulation, other cables alongside, heat and length. Cable buried in loft insulation can lose half its rating, which is why many showers end up on 10 mm². A new shower circuit is always notifiable in England and Wales, and it needs a 30 mA RCD.',
  outro: [
    say('kwame', 'Mate. MATE. It’s like being shouted at by a cloud.', 'proud'),
    say('mo', 'I’ll take that as a yes.', 'cheeky'),
  ],
  reactions: {
    bang: [
      say('kwame', 'Referee!', 'shocked'),
      say('kwame', 'I felt that in my mouthguard.', 'shocked'),
      say('kwame', 'Scrum down. Try again. We go again.', 'worried'),
    ],
    trip: [
      say('kwame', 'Cold. Cold cold cold.', 'shocked'),
      say('kwame', 'I’ve got shampoo in. I’ve got shampoo in BOTH EYES.', 'worried'),
      say('kwame', 'Is it half time?', 'thinking'),
    ],
    works: [
      say('kwame', 'Monsoon! MONSOON!', 'proud'),
      say('kwame', 'I’m never getting out. Tell the under-tens I love them.', 'happy'),
    ],
  },
  unlocks: ['cooker-shower', 'cable-size', 'overloading'], pay: 75,
  board: { w: 1260, h: 820, scene: 'plaster-wall' },
  devices: [
    { id: 'cu', type: 'consumer-unit', x: 220, y: 640, props: { ways: [{ id: 'W1', label: 'Shower', kind: 'rcbo', rating: 32, ratingOptions: [32, 40, 45], curve: 'B' }] } },
    { id: 'iso', type: 'cooker-switch', x: 640, y: 290, label: '45 A isolator, on the landing' },
    { id: 'shower', type: 'appliance', x: 1060, y: 640, label: 'Shower, 9.5 kW', props: { load: { name: 'Shower', watts: 9500, art: 'shower' } } },
  ],
  cables: [
    { id: 'c1', kind: 'twin-earth', csa: 2.5, csaOptions: [2.5, 4, 6, 10], lengthM: 9, cores: twin, surface: false, path: [[220, 190]],
      ends: [{ x: 220, y: 465, angle: 90, tag: 'To the isolator' }, { x: 480, y: 190, angle: 0, tag: 'From the board' }] },
    { id: 'c2', kind: 'twin-earth', csa: 2.5, csaOptions: [2.5, 4, 6, 10], lengthM: 4, cores: twin, surface: false, path: [[1060, 190]],
      ends: [{ x: 800, y: 190, angle: 180, tag: 'To the shower' }, { x: 1060, y: 485, angle: 90, landed: on('shower'), locked: true }] },
  ],
  goals: [
    { id: 'works', text: 'The shower runs, and stays running', kind: 'works', device: 'shower',
      hint: 'If it trips after a moment, the breaker is smaller than the load. 9,500 ÷ 230 is about 41 amps, and that doesn’t fit through a 32.' },
    { id: 'size', text: 'The breaker and the cable both suit the shower', kind: 'rating-ok', device: 'cu', way: 'W1', circuit: ['c1', 'c2'],
      hint: 'Load, breaker, cable: 41.3, then something bigger, then something bigger again. Check both lengths of cable, because the weakest one decides.' },
    { id: 'polarity', text: 'Line and neutral the right way round', kind: 'polarity', device: 'shower',
      hint: 'Brown on L and blue on N, into the supply side of the isolator and out of the load side.' },
    { id: 'isolated', text: 'Isolator off, the shower is completely dead', kind: 'isolated-by', device: 'shower', switch: 'iso',
      hint: 'Something still reaches the shower with the isolator off. Its brown and its blue both belong on the load side. The side wired to the board is live whether the switch is on or off.' },
    { id: 'side', text: 'The board’s cable is on the side marked supply', kind: 'joined', a: 'cu.W1.L', b: 'iso.IN.L', optional: true,
      hint: 'This switch cuts both wires, so it does its job either way round. But whichever side the board feeds stays live, and the next person will trust the marks to say which. Tell them the truth.' },
    inspected('Water, metal and 41 amps. Of all the earths on the street, not this one. Both bare wires on the isolator’s earth, one at the board, and nothing left loose.'),
  ],
  hints: [
    '9.5 kilowatts is 9,500 watts. Divide by 230 for the amps. Then pick a breaker, then the cable. Always in that order.',
    '41.3 amps rules out a 32 and a 40. Now find a cable that can carry more than the breaker you’re left with.',
    '45 A breaker, 6 mm² for both cables (10 mm² is fine too). Board to supply side, load side to shower: brown L, blue N, bare earth.',
  ],
  coach: [
    { text: 'Sum first. 9.5 kilowatts is 9,500 watts. How many amps is that at 230 volts? Then tap the breaker’s number and pick one that carries it.', point: 'cu', until: 'tap' },
    { text: 'Now the cable. It has to carry at least what the breaker does. My notebook says what each size is good for. Tap a cable to swap it, and do both lengths.', point: 'c1', until: { goal: 'size' } },
  ],
  solution: {
    landings: { ...ends('c1', 0, way('W1')), ...ends('c1', 1, on('iso', 'IN.L', 'IN.N')), ...ends('c2', 0, on('iso', 'OUT.L', 'OUT.N')) },
    csa: { c1: 6, c2: 6 }, ratings: { 'cu.W1': 45 },
  },
};

export const wetZones: PlaceLevel = {
  id: 'wet-zones', kind: 'place', chapter: 'ring', title: 'Des’s Dream Bathroom', address: 'No. 12', client: 'des',
  learn: 'Where electrical things may go in a bathroom, and why the distances matter.',
  intro: [
    say('des', 'So I’m thinking: chandelier over the bath, telly at the tap end, and a socket by the soap. Luxury.', 'proud'),
    say('mo', 'Des, people do their dying in bathrooms like that.', 'shocked'),
    say('mo', 'Wet skin lets far more current through, and there’s bare metal everywhere. So the room’s cut into zones. The closer to the water, the tougher the rules.', 'thinking'),
    say('mo', 'In the bath, 12 volts and fully waterproof. Zones 1 and 2, fixed things that shrug off splashes: that’s IPX4 on the label, or a higher number. Ordinary switches stay outside the zones, and a normal socket stays two and a half metres clear.', 'thinking'),
    say('mo', 'You put things where they belong. I’ll hold Des.', 'cheeky'),
  ],
  debrief: '**The closer to the water, the tougher the rules.** **Zone 0** is inside the bath: 12 volts at most, and fully waterproof. **Zone 1** is above it, up to 2.25 metres. **Zone 2** is another 0.6 metres out. In both, only suitable fixed equipment rated at least **IPX4**. Ordinary **13 A sockets** stay at least **2.5 metres** from zone 1. And everything in the room is on a 30 mA **RCD**.',
  realLife: 'New work inside zones 0, 1 or 2 is notifiable in England, and Wales counts more besides. Swapping something like for like isn’t, but it still has to be safe. Older books say 3 metres for sockets: the distance came down to 2.5 in 2022. Always check the maker says the fitting suits the zone.',
  outro: [
    say('des', 'What if the chandelier was a very SMALL chandelier?', 'cheeky'),
    say('mo', 'No, Des.', 'thinking'),
    say('des', '…I’ll do it properly. I’m going to do all of them properly. Don’t look at me like that.', 'worried'),
  ],
  unlocks: ['bathroom-zones', 'ip-ratings', 'bonding'], pay: 60,
  scene: 'bathroom-zones',
  slots: [
    { id: 'zone-0', label: 'Zone 0: in the bath' },
    { id: 'zone-1', label: 'Zone 1: above the bath' },
    { id: 'zone-2', label: 'Zone 2: the next 0.6 m' },
    { id: 'outside', label: 'Outside the zones' },
    { id: 'beyond', label: '2.5 m or more from zone 1' },
  ],
  items: [
    { id: 'socket', label: '13 A socket', art: 'socket', allowed: ['beyond'], why: 'At least 2.5 metres from the edge of zone 1. Far enough that nothing plugged in there can end up in the bath with you.' },
    { id: 'shaver', label: 'Shaver socket', art: 'shaver', allowed: ['zone-2', 'outside', 'beyond'], why: 'It has a small isolating transformer inside, so it’s allowed as near as zone 2, if it’s out of the shower’s spray. Never above the bath.' },
    { id: 'bath-light', label: '12 V underwater light, IPX7', art: 'bath-light', allowed: ['zone-0'], why: 'Twelve volts, sealed for being underwater, with its transformer well outside the zones. It’s the only thing on this list that belongs in the bath.' },
    { id: 'downlight', label: 'Sealed downlight, IP65', art: 'downlight', allowed: ['zone-1', 'zone-2', 'outside', 'beyond'], why: 'IP65 shrugs off jets of water, so it beats the IPX4 that zones 1 and 2 ask for. As long as the maker says it’s suitable for the zone.' },
    { id: 'towel-rail', label: 'Towel rail, IPX4', art: 'towel-rail', allowed: ['zone-1', 'zone-2', 'outside', 'beyond'], why: 'Fixed, splashproof and made for bathrooms. Zone 1 allows a suitable one, though zone 2 or beyond keeps the towels drier.' },
    { id: 'chandelier', label: 'Des’s chandelier', art: 'pendant', allowed: ['outside', 'beyond'], why: 'No splash protection, and you could reach it standing in the bath. It stays outside the zones and out of reach, Des.' },
    { id: 'pull-cord', label: 'Pull-cord switch', art: 'pull-cord', allowed: ['outside', 'beyond'], why: 'The switch itself lives outside the zones. The cord is an insulator, so your wet hand never gets near the live bits.' },
    { id: 'spur', label: 'Fused spur for the towel rail', art: 'fused-spur', allowed: ['outside', 'beyond'], why: 'It’s a switch with mains behind it and no splash protection. Outside the zones, or better still outside the room.' },
  ],
};
