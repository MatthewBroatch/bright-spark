/** Call-outs on lights and the big one: a landing light with a mind of its own, one dark room, and a dead shower. */
import type { CallOut, WaySpec } from '../../shared/types';
import { on, say, three, twin, way } from '../kit';
import { LOOSE } from './1-sockets';

const lights: WaySpec = { id: 'W1', label: 'Lights', kind: 'rcbo', rating: 6, curve: 'B' };

export const daftLight: CallOut = {
  id: 'daft-light', title: 'It Depends Who Used It Last', address: 'No. 7', client: 'harjit',
  learn: 'Two switches make four positions. Try all four, and you know which road is broken.',
  ring: [
    say('harjit', 'It’s the landing light. Sometimes I press the switch and it works. Sometimes I press it and nothing happens at all. It depends who used it last.', 'worried'),
    say('mo', 'It’s two-way, so there are two roads between those switches. If only one of them’s any good, the light works when both switches happen to pick it. Try all four ways round. That tells you which road to look at.', 'thinking'),
    say('harjit', 'Quietly, though. She’s only just gone off.', 'worried'),
  ],
  circuit: {
    board: { w: 1360, h: 800, scene: 'plaster-wall' },
    devices: [
      { id: 'cu', type: 'consumer-unit', x: 180, y: 640, props: { ways: [lights] } },
      { id: 'rose', type: 'ceiling-rose', x: 440, y: 200, label: 'Landing light', props: { watts: 9 } },
      { id: 'sw1', type: 'switch-2way', x: 720, y: 640, label: 'Bottom of the stairs', state: { on: false } },
      { id: 'sw2', type: 'switch-2way', x: 1190, y: 540, label: 'Top of the stairs', state: { on: true } },
      { id: 'join', type: 'connector', x: 750, y: 390, label: 'Connector' },
    ],
    cables: [
      { id: 'feed', kind: 'twin-earth', csa: 1.5, lengthM: 9, cores: twin, surface: false, path: [[180, 200]],
        ends: [{ x: 180, y: 480, angle: 90, landed: way('W1') }, { x: 292, y: 200, angle: 0, landed: on('rose', 'LOOP') }] },
      { id: 'drop', kind: 'twin-earth', csa: 1.5, lengthM: 5, cores: twin, surface: false, path: [[610, 200], [610, 340], [530, 340], [530, 500]],
        ends: [{ x: 588, y: 200, angle: 180, landed: on('rose', 'LOOP', 'SL') }, { x: 570, y: 500, angle: 0, tag: 'From the rose', landed: { L: 'sw1.COM', N: 'join.C', E: 'sw1.E' } }] },
      { id: 'strap', kind: 'three-core-earth', csa: 1.5, lengthM: 6, cores: three, surface: false, path: [[990, 500], [990, 250], [1190, 250]],
        ends: [{ x: 930, y: 500, angle: 180, tag: 'To the top switch', landed: { B: 'sw1.L1', K: 'sw1.L2', G: 'join.C', E: 'sw1.E' } },
          { x: 1190, y: 340, angle: 90, tag: 'From the bottom switch', landed: { B: 'sw2.L1', K: 'sw2.L2', G: 'sw2.COM', E: 'sw2.E' } }] },
    ],
    goals: [
      { id: 'either', text: 'Either switch turns the light on or off, always', kind: 'truth-table',
        rows: [
          { set: { sw1: false, sw2: false }, working: ['rose'] },
          { set: { sw1: true, sw2: false }, dead: ['rose'] },
          { set: { sw1: true, sw2: true }, working: ['rose'] },
          { set: { sw1: false, sw2: true }, dead: ['rose'] },
        ],
        hint: 'The light should come on whenever both switches pick the same road, L1 or L2. Find the pair that lets you down, set both switches that way, then follow the live along that road until it stops.' },
    ],
  },
  instruments: ['voltage-indicator', 'proving-unit', 'continuity', 'insulation'],
  causes: [
    { id: 'screw', name: 'The L1 screw in the bottom switch', at: 'sw1.L1', faults: [{ id: 'screw', kind: 'loose-terminal', terminal: 'sw1.L1', ohms: LOOSE }], mend: 'Tighten the screw', cost: 0,
      says: say('harjit', 'It flickered for a week first. I thought that was my eyes.', 'thinking'),
      told: 'A loose screw at the bottom. The L1 road read thousands of ohms from switch to switch, where it should be next to nothing. A snapped wire would have said OL. This was still touching, just.' },
    { id: 'black', name: 'The cable between the switches', at: 'strap', faults: [{ id: 'black', kind: 'open-core', cable: 'strap', core: 'K' }], mend: 'Fit a new three-core cable', cost: 38,
      says: say('harjit', 'I put a stair gate up. Two big screws, right by the top switch. It’s not going anywhere.', 'proud'),
      told: 'The black had snapped, so the L2 road was gone. Live set off from L2 at the bottom and never reached L2 at the top, and with the power off it read OL. The brown road was fine, so half the time it worked.' },
    { id: 'top', name: 'The wires in the top switch', at: 'sw2', landings: { 'strap:1:K': 'sw2.COM', 'strap:1:G': 'sw2.L2' }, mend: 'Put the wires back where they belong', cost: 0,
      says: say('harjit', 'We painted the landing. I took the top switch off the wall, and I put it back myself. I drew a diagram. The baby ate it.', 'worried'),
      told: 'Black and grey, swapped over in the top switch. The grey takes the power back to the light, so it belongs on COM. A road on COM means the light only works when the other switch lets it. The wires were sound. They were just in the wrong holes.' },
    { id: 'bottom', name: 'The wires in the bottom switch', at: 'sw1', landings: { 'drop:1:L': 'sw1.L1', 'strap:0:B': 'sw1.COM' }, mend: 'Put the wires back where they belong', cost: 0,
      told: 'Two browns, swapped over in the bottom switch. L1 was live whichever way you pressed it, and that’s the giveaway: the one that’s always live belongs on COM. Two browns look the same. That’s what tags are for.' },
    { id: 'block', name: 'The wires in the connector', at: 'join', landings: { 'strap:0:K': 'join.C' }, mend: 'Put the black back on L2', cost: 0,
      told: 'The black was in the connector, with the wires that go back to the light. So L2 in the bottom switch had nothing on it at all, and that road went nowhere. Whatever’s in a joint is joined to everything in it.' },
  ],
  reactions: {
    bang: [say('harjit', 'That’s her awake. That’s all of us awake.', 'shocked'), say('harjit', 'The one noise I asked you not to make.', 'shocked')],
    trip: [say('harjit', 'Dark AND quiet? Don’t fix it for an hour.', 'cheeky'), say('harjit', 'I’ve got a torch. I’ve always got a torch.', 'thinking')],
    works: [say('harjit', 'On. Off. On. Off. I could do this all night. I probably will.', 'happy'), say('harjit', 'It doesn’t matter who used it last. I’m going to frame that.', 'proud')],
  },
  outro: [say('harjit', 'She slept through the whole thing. I didn’t, but she did.', 'proud')],
  realLife: 'Before anyone takes a switch off the wall, even just to paint round it, the circuit gets switched off, locked and proved dead. Then photograph it, and tag every wire. If a light gets odd after decorating, that’s a good first guess. If it’s flickering or buzzing, leave it switched off and ring a registered electrician.',
  pay: 55,
};

export const oneRoomDark: CallOut = {
  id: 'one-room-dark', title: 'The Other Blue Room Is Dark', address: 'No. 6', client: 'ottoline',
  learn: 'What still works tells you what you needn’t test.',
  ring: [
    say('ottoline', 'I’ve had the Other Blue Room done up. New paper, new metal switch, new lampshade. And no light. The Blue Room next door is perfect.', 'worried'),
    say('mo', 'Then the board’s fine, and power gets as far as the first room. Whatever’s wrong is past there.', 'thinking'),
    say('mo', 'Somebody’s been in that room with tools, so trust nothing in there. Test the metal as well as the wires. And tell your guest to stay out till I say.', 'thinking'),
  ],
  circuit: {
    board: { w: 1360, h: 800, scene: 'plaster-wall' },
    devices: [
      { id: 'cu', type: 'consumer-unit', x: 180, y: 640, props: { ways: [lights] } },
      { id: 'r1', type: 'ceiling-rose', x: 460, y: 200, label: 'Blue Room', props: { watts: 9 } },
      { id: 'r2', type: 'ceiling-rose', x: 1030, y: 200, label: 'Other Blue Room', props: { watts: 9 } },
      { id: 's1', type: 'switch-1way', x: 660, y: 640, label: 'Blue Room switch', state: { on: true } },
      { id: 's2', type: 'switch-1way', x: 1220, y: 640, label: 'New metal switch', state: { on: true }, props: { metalPlate: true } },
    ],
    cables: [
      { id: 'feed', kind: 'twin-earth', csa: 1.5, lengthM: 9, cores: twin, surface: false, path: [[180, 200]],
        ends: [{ x: 180, y: 480, angle: 90, landed: way('W1') }, { x: 312, y: 200, angle: 0, landed: on('r1', 'LOOP') }] },
      { id: 'd1', kind: 'twin-earth', csa: 1.5, lengthM: 4, cores: twin, surface: false, path: [[340, 345], [340, 440], [660, 440]],
        ends: [{ x: 375, y: 345, angle: 0, landed: on('r1', 'LOOP', 'SL') }, { x: 660, y: 495, angle: 90, landed: on('s1', 'COM', 'L1') }] },
      { id: 'loop', kind: 'twin-earth', csa: 1.5, lengthM: 6, cores: twin, surface: false, path: [],
        ends: [{ x: 612, y: 200, angle: 180, tag: 'To the next rose', landed: on('r1', 'LOOP') }, { x: 875, y: 200, angle: 0, tag: 'From the Blue Room', landed: on('r2', 'LOOP') }] },
      { id: 'd2', kind: 'twin-earth', csa: 1.5, lengthM: 4, cores: twin, surface: false, path: [[1290, 200], [1290, 440], [1220, 440]],
        ends: [{ x: 1190, y: 200, angle: 180, tag: 'To its switch', landed: on('r2', 'LOOP', 'SL') }, { x: 1220, y: 495, angle: 90, tag: 'From the rose', landed: on('s2', 'COM', 'L1') }] },
    ],
    goals: [
      { id: 'rooms', text: 'Each switch works its own room, and only its own', kind: 'truth-table',
        rows: [
          { set: { s1: false, s2: true }, working: ['r2'], dead: ['r1'] },
          { set: { s1: true, s2: false }, working: ['r1'], dead: ['r2'] },
          { set: { s1: true, s2: true }, working: ['r1', 'r2'] },
          { set: { s1: false, s2: false }, dead: ['r1', 'r2'] },
        ],
        hint: 'Start at the dark room’s rose. Is there power from Loop to N, and from Loop to earth? If so, the way in is good and the trouble is between there, the switch and the bulb. If not, look back towards the Blue Room.' },
    ],
  },
  instruments: ['voltage-indicator', 'proving-unit', 'continuity', 'insulation'],
  causes: [
    { id: 'bulb', name: 'The bulb', at: 'r2', state: { r2: { blown: true } }, mend: 'Fit a new bulb', cost: 4,
      told: 'It was the bulb. There was 230 volts from L to N in that rose, right where the lamp is, and still no light. When everything has turned up for work and nothing happens, it’s the thing on the end.' },
    { id: 'blue', name: 'The cable between the two rooms', at: 'loop', faults: [{ id: 'blue', kind: 'open-core', cable: 'loop', core: 'N' }], mend: 'Fit a new cable', cost: 28,
      says: say('ottoline', 'We had a floorboard up on the landing, for the squeak. Two very long screws. It doesn’t squeak now.', 'happy'),
      told: 'A snapped blue between the rooms. In the dark rose, Loop to earth lit up and Loop to N didn’t. The power arrived and couldn’t get home. No light, and still live enough to hurt you.' },
    { id: 'screw', name: 'The Loop screw in the dark room’s rose', at: 'r2.LOOP', faults: [{ id: 'screw', kind: 'loose-terminal', terminal: 'r2.LOOP', ohms: LOOSE }], mend: 'Tighten the screw', cost: 0,
      says: say('ottoline', 'Before it stopped, it used to come and go when somebody walked about upstairs.', 'thinking'),
      told: 'The Loop screw had shaken loose. That rose read thousands of ohms back to the first room, and thousands to its own switch too. Two good cables, one bad screw. A light that comes and goes when the floor moves is nearly always a joint.' },
    { id: 'return', name: 'The cable from the rose to the new switch', at: 'd2', faults: [{ id: 'return', kind: 'open-core', cable: 'd2', core: 'N' }], mend: 'Fit a new cable', cost: 28,
      told: 'The blue coming back from the switch had snapped. L1 at the switch was live and L at the rose was dead, and those two ought to be the same bit of copper. With the power off, and that switch off too, it read OL.' },
    { id: 'plate', name: 'The wires in the new metal switch', at: 's2', landings: { 'd2:1:L': 's2.E', 'd2:1:E': null }, mend: 'Put the wires back where they belong', cost: 0,
      says: say('ottoline', 'My guest says the new switch gave them a tingle. I’ve shut the door, and nobody’s to go in.', 'worried'),
      told: 'The live was on the earth screw, and the earth wasn’t on anything. So the whole metal plate was live: 230 volts from the plate to a good earth. Nothing tripped, because the power had nowhere to go. It was waiting for a hand. A tingle is a warning. The next one can kill.' },
  ],
  reactions: {
    bang: [say('ottoline', 'The new paper! Mind the new paper!', 'shocked'), say('ottoline', 'Admiral has moved out. He’s taken the good cushion.', 'shocked')],
    trip: [say('ottoline', 'Now both rooms are the Other Blue Room.', 'worried'), say('ottoline', 'I did have ONE that worked.', 'thinking')],
    works: [say('ottoline', 'There’s the paper. Oh. I’ve hung it upside down.', 'shocked'), say('ottoline', 'Two rooms, two lights. I shall put the prices up.', 'cheeky')],
  },
  outro: [say('ottoline', 'You’ll be in the visitors’ book. Under “staff”.', 'proud')],
  realLife: 'A tingle from a switch, a tap or anything metal is not one to shrug off. Don’t touch it again. Turn off the circuit at the board, or the main switch if you’re not sure which, keep everyone away, and ring a registered electrician straight away. If anyone’s had a shock and feels unwell, get medical help. Metal switches must be earthed, so a new one isn’t only a matter of looks.',
  pay: 60,
};

export const deadShower: CallOut = {
  id: 'dead-shower', title: 'Rain Stopped Play', address: 'No. 11', client: 'kwame',
  learn: 'On a circuit with only one thing on it, follow the power along and see where it stops.',
  ring: [
    say('kwame', 'Shower’s dead. Monsoon yesterday, nothing today. I’ve had to wash at the rugby club, and theirs is stone cold.', 'worried'),
    say('mo', 'One breaker, one cable, the isolator, another cable, one shower. It’s in there somewhere. Look at the board first, then follow the power along.', 'thinking'),
    say('mo', 'This one can pull 41 amps, so any bad joint in it gets hot. Go steady.', 'thinking'),
  ],
  circuit: {
    board: { w: 1260, h: 820, scene: 'plaster-wall' },
    devices: [
      { id: 'cu', type: 'consumer-unit', x: 220, y: 640, props: { ways: [{ id: 'W1', label: 'Shower', kind: 'rcbo', rating: 45, curve: 'B' }] } },
      { id: 'iso', type: 'cooker-switch', x: 640, y: 290, label: '45 A isolator, on the landing', state: { on: true } },
      { id: 'shower', type: 'appliance', x: 1060, y: 640, label: 'Shower, 9.5 kW', props: { load: { name: 'Shower', watts: 9500, art: 'shower' } } },
    ],
    cables: [
      { id: 'c1', kind: 'twin-earth', csa: 6, lengthM: 9, cores: twin, surface: false, path: [[220, 190]],
        ends: [{ x: 220, y: 465, angle: 90, tag: 'To the isolator', landed: way('W1') }, { x: 480, y: 190, angle: 0, tag: 'From the board', landed: on('iso', 'IN.L', 'IN.N') }] },
      { id: 'c2', kind: 'twin-earth', csa: 6, lengthM: 4, cores: twin, surface: false, path: [[1060, 190]],
        ends: [{ x: 800, y: 190, angle: 180, tag: 'To the shower', landed: on('iso', 'OUT.L', 'OUT.N') }, { x: 1060, y: 485, angle: 90, tag: 'From the isolator', landed: on('shower') }] },
    ],
    goals: [
      { id: 'shower', text: 'The shower runs, and stays running', kind: 'works', device: 'shower',
        hint: 'Is the breaker on, and will it stay on? If it won’t, something’s leaking. If it will, test the isolator’s supply side, then its load side, then the shower. The trouble is just before the lights go out.' },
      { id: 'quiet', text: 'Nothing trips', kind: 'no-trip',
        hint: 'If the breaker goes as soon as you switch it on, try it with the isolator off. If it holds then, the trouble’s past the isolator. If it still goes, it’s before it. That’s the job halved in one go.' },
    ],
  },
  instruments: ['voltage-indicator', 'proving-unit', 'insulation', 'continuity'],
  causes: [
    { id: 'shower', name: 'The shower itself', at: 'shower', faults: [{ id: 'shower', kind: 'device', device: 'shower', mode: 'open' }], mend: 'Fit a new shower', cost: 130,
      says: say('kwame', 'It’d been going lukewarm all week. I thought I was just getting tougher.', 'thinking'),
      told: 'The shower had worn out. There was 230 volts at its own terminals, L to N, and it did nothing with it. With the power off, L to N inside read OL. A good one that size reads about 5 or 6 ohms.' },
    { id: 'isolator', name: 'The isolator’s switch', at: 'iso', faults: [{ id: 'isolator', kind: 'device', device: 'iso', mode: 'open' }], mend: 'Fit a new isolator', cost: 18,
      told: 'The isolator had worn out inside. Live on the supply side, nothing on the load side, with the switch on. It cuts both wires, so both of them read OL straight across it.' },
    { id: 'screw', name: 'The load L screw in the isolator', at: 'iso.OUT.L', faults: [{ id: 'screw', kind: 'loose-terminal', terminal: 'iso.OUT.L', ohms: LOOSE }], mend: 'Cut back the wire, and tighten it', cost: 0,
      says: say('kwame', 'There’s been a smell on the landing. Like hot fish. I blamed my kit bag.', 'worried'),
      told: 'A loose screw, and it had cooked. From the isolator’s load L to the shower’s L read thousands of ohms, and that should be next to nothing. A loose joint and 41 amps makes a lot of heat. Hot plastic smells of fish. Smell that, switch off, and get help.' },
    { id: 'blue', name: 'The cable from the board to the isolator', at: 'c1', faults: [{ id: 'blue', kind: 'open-core', cable: 'c1', core: 'N' }], mend: 'Fit a new 6 mm² cable', cost: 55,
      told: 'A snapped blue, before it even got to the isolator. On the supply side, L to earth lit up and L to N didn’t. Half the circuit had turned up. Everything in there was live, and nothing would run.' },
    { id: 'damp', name: 'The cable from the isolator to the shower', at: 'c2', faults: [{ id: 'damp', kind: 'core-to-core', cable: 'c2', cores: ['L', 'E'], ohms: 2000 }], mend: 'Fit a new 6 mm² cable', cost: 40,
      says: say('kwame', 'There’s a cracked tile in there. Water’s been getting in behind it.', 'worried'),
      told: 'Water had got into the cable behind the tiles. The breaker held with the isolator off and tripped with it on, so it had to be past the isolator. L to earth on that length read next to nothing. Mend the tile as well, or it’ll be back.' },
  ],
  reactions: {
    bang: [say('kwame', 'RED CARD.', 'shocked'), say('kwame', 'That’s an injury to the shower.', 'shocked')],
    trip: [say('kwame', 'And we’re back in the changing room.', 'worried'), say('kwame', 'So it’s the cold one again. With the under-tens.', 'worried')],
    works: [say('kwame', 'MONSOON! She’s back! MONSOON!', 'proud'), say('kwame', 'I can feel my own elbows again.', 'happy')],
  },
  outro: [say('kwame', 'You’ve been made honorary waterboy. It comes with a hat.', 'proud')],
  realLife: 'Loose, overheated joints in shower switches are a very common call-out. A fishy or burning smell, a brown mark or a warm switch all mean the same thing: turn it off at the board, stop using it, and ring a registered electrician. If a shower keeps tripping its breaker, don’t keep trying it. There’s water in this one.',
  pay: 70,
};
