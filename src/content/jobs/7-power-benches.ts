/** Mo's last three benches: what a ring shares, how thick copper has to be, and what water does. */
import type { BenchMeter, LabLevel, LoadSpec } from '../../shared/types';
import { say } from '../kit';

const tester: BenchMeter = { id: 'tester', instrument: 'voltage-indicator', name: 'Voltage tester' };

const heater: LoadSpec = { name: 'Fan heater', watts: 2800, art: 'heater' }, kettle: LoadSpec = { name: 'Kettle', watts: 2600, art: 'kettle' }, toaster: LoadSpec = { name: 'Toaster', watts: 1700, art: 'toaster' };
/** 31 amps between them: more than the cable carries one way, less than the breaker minds. */
const hungry = [heater, kettle, toaster], row = { sockets: ['Socket 1', 'Socket 2', 'Socket 3'], loads: hungry, csa: 2.5 as const, breaker: 32 };

export const ringBench: LabLevel = {
  id: 'ring-bench', kind: 'lab', chapter: 'ring', title: 'There and Back', address: 'The Yard',
  learn: 'Why socket cable goes round in a loop, and why a broken one is so hard to spot.',
  intro: [
    say('mo', 'Gethin’s lot want sockets, and they want everything on at once. Before we wire a single one, come and see what that does to a cable.'),
    say('mo', 'A whole floor of sockets often shares one breaker. That’s fine for lamps. It’s less fine for tea for eleven.', 'cheeky'),
  ],
  steps: [
    { id: 'hungry', kind: 'compare', loads: hungry, tryAtLeast: 3,
      ask: 'Three hungry things. Plug each one in and see how many amps it takes. Keep count, because in a minute they’ll all be on together.',
      learned: '**12, 11 and 7. That’s about 31 amps in all.** These sockets are on a 32 amp breaker, so it won’t say a word. Remember both of those numbers.',
      hint: 'Plug in the heater, then the kettle, then the toaster, and read the amps for each.' },
    { id: 'one-way', kind: 'ring', goal: 'one-way', ...row,
      ask: 'Three sockets in a row, fed from one end. The cable’s 2.5 mm², good for 27 amps, and the breaker’s a 32. Plug in the lot, and watch the first length.',
      learned: '**That first length carries all 31 amps, and it’s only good for 27.** But 31 is less than 32, so the breaker’s perfectly happy. Nothing trips. The cable just cooks, inside your wall.',
      hint: 'Plug in all three. Then read the amps on each length of cable, and find the biggest.' },
    { id: 'home', kind: 'ring', goal: 'bring-home', ...row,
      ask: 'It’s still cooking. See the spare length by the last socket? Run it home to the board, and keep an eye on the amps.',
      learned: '**That’s a ring: the cable leaves the board, visits every socket and comes home again.** Every socket’s fed from both ends, so the two sides share. The busiest length drops from 31 amps to 17.',
      hint: 'Join the loose end of the last length to the board. It goes on the same breaker as the first one.' },
    { id: 'gap', kind: 'ring', goal: 'gap', ...row,
      ask: 'Here’s a full ring with everything running. Now snip it, anywhere you like. I’ve got more cable. Then tell me which sockets stop.',
      learned: '**None of them stop. That’s the danger.** Snip it by the board and one side carries all 31 amps again. No bang, no trip, and every kettle boils. It just gets hot where nobody’s looking.',
      hint: 'Tap any length of cable to snip it. Then look at the sockets, and at the amps in what’s left.' },
    { id: 'which', kind: 'tag', how: 'paper', tags: ['Good', 'Gap in it', 'Never came home'],
      ask: 'So a boiling kettle proves nothing. Here’s what somebody found at three houses, with a meter and the power off. Tag what each one is.',
      learned: '**All three will boil a kettle, and two of them could cook a cable.** That’s why an electrician tests a ring all the way round, instead of plugging something in and hoping.',
      hint: 'Count the ends that come back to the board. Then ask if it’s joined up all the way between them.',
      wires: [
        { id: 'a', colour: 'brown', job: 'Two ends at the board, joined all the way', live: false, want: 'Good', why: 'Out, round and home, with no breaks. That one shares.' },
        { id: 'b', colour: 'brown', job: 'Two ends at the board, a break between them', live: false, want: 'Gap in it', why: 'Both ends look right at the board, but there’s a break in the middle. Only a test finds that.' },
        { id: 'c', colour: 'brown', job: 'One end at the board, stops at the last socket', live: false, want: 'Never came home', why: 'It goes out and never comes back, so the first length does all the work.' },
      ] },
    { id: 'spur', kind: 'tag', how: 'paper', tags: ['Ring', 'Spur'],
      ask: 'One more word. A spur is a branch off the ring: one cable that leaves a socket, feeds one thing, and stops. Which of these is the spur?',
      learned: '**The ring has two ways home. A spur’s only got one.** Its cable does all the work by itself, so it doesn’t get much to do: one socket, or one thing that’s wired in.',
      hint: 'Three of these are part of the loop. One leaves it and doesn’t come back.',
      wires: [
        { id: 'a', colour: 'brown', job: 'From the board to socket 1', live: false, want: 'Ring', why: 'That’s the start of the loop.' },
        { id: 'b', colour: 'brown', job: 'From socket 1 to socket 2', live: false, want: 'Ring', why: 'Still on its way round, so it’s part of the ring.' },
        { id: 'c', colour: 'brown', job: 'From socket 2 to a boiler, and stops', live: false, want: 'Spur', why: 'It leaves the loop, feeds one thing and stops. That’s a spur.' },
        { id: 'd', colour: 'brown', job: 'From socket 3 home to the board', live: false, want: 'Ring', why: 'That’s the length that brings it home. The one people forget.' },
      ] },
  ],
  debrief: '**A ring shares the work, because every socket is fed from both ends.** That’s how cable that’s good for 27 amps can sit behind a **32 amp** breaker. Leave a gap and every socket still works, but one length can end up carrying far too much. The breaker won’t notice, and nor will you. A **spur** is a branch off the ring: one cable, with one thing on the end.',
  realLife: 'The bench did the snipping, and showed you amps you’d never see at home. Nobody cuts a cable to find out, and nobody checks a ring by plugging things in to see if it gets hot: a broken one gives no warning. Testing one properly means the power off and the wires out at the board, so that’s for an electrician.',
  outro: [
    say('mo', 'Thirty-one amps, and not a peep out of that breaker. Hold on to that.', 'thinking'),
    say('mo', 'Right. Number nine. I’ve packed the ear defenders.', 'cheeky'),
  ],
  unlocks: ['ring-final', 'spur'], pay: 20,
};

const monster: LoadSpec = { name: 'Monster shower', watts: 10500, art: 'shower' };

export const bigAmps: LabLevel = {
  id: 'big-amps', kind: 'lab', chapter: 'ring', title: 'The Thick and the Thin', address: 'The Yard',
  learn: 'How to choose a breaker and a cable that suit each other.',
  intro: [
    say('mo', 'There’s a very big shower waiting for us at number eleven. A plug only ever gives you 13 amps. A shower wants three times that and more.', 'thinking'),
    say('mo', 'So it matters how thick your copper is, and which breaker’s guarding it. We’ll start small.'),
  ],
  steps: [
    { id: 'thick', kind: 'size-up', load: { name: 'Small hob', watts: 5000, art: 'hob' }, breakers: [25], cables: [1.5, 2.5],
      ask: 'The number on a cable is how thick its copper is. 1.5 mm² is thin, and 2.5 is fatter. This hob takes 22 amps. Try the thin one first, then the other.',
      learned: '**Thicker copper carries more.** 1.5 mm² is good for 20 amps, and this wanted 22, so it cooked. 2.5 is good for 27. Same hob, same breaker. Only the copper’s different.',
      hint: 'Pick a cable and switch on. If it glows, it’s too thin, so go up a size.' },
    { id: 'guard', kind: 'size-up', load: { name: 'Big hob', watts: 7000, art: 'hob' }, breakers: [20, 32, 45], cables: [4],
      ask: 'Bigger hob: 7,000 watts. The cable’s in already, 4 mm², and that’s good for 37 amps. You choose the breaker. One’s too small, and one’s too big.',
      learned: '**Too small, and it trips. Too big, and it lets the cable cook.** The hob takes 30 amps and the cable’s good for 37, so a 32 sits nicely in between.',
      hint: '7,000 ÷ 230 is about 30. The breaker has to carry that, and still let go before the cable’s 37.' },
    { id: 'sum', kind: 'work-out', load: monster, tolerance: 1,
      ask: 'Now a monster. This shower’s 10.5 kilowatts, and that’s 10,500 watts. How many amps?',
      learned: '**Nearly 46 amps, for one wash.** It’s the sum you did for the washing machine, with a bigger number in it. It always starts here: how many amps does it want?',
      hint: 'Watts first: 10,500. Then divide by 230. Your answer should be a bit over 45.' },
    { id: 'order', kind: 'size-up', load: monster, breakers: [40, 45, 50], cables: [6, 10],
      ask: 'The load is whatever you’re running, so that’s 46 amps. Pick a breaker at least that big, then a cable at least as big as the breaker. 6 mm² is good for 47 amps, and 10 for 64.',
      learned: '**Load, then breaker, then cable: each at least as big as the last.** 46, 50, 64. The 6 very nearly did it. A cable that’s nearly big enough isn’t big enough.',
      hint: '46 amps rules out the 40 and the 45. Then find a cable that can carry more than the breaker you’re left with.' },
    { id: 'isolator', kind: 'test', inOrder: true,
      ask: 'This is an isolator: a big switch that cuts one thing off completely. A shower gets one of its own. It’s switched off. Test the load side, then the supply side.',
      learned: '**Off at the isolator, the shower’s cut off. The supply side isn’t.** Like the boiler’s spur, power’s still waiting behind the plate. Opening that up starts at the board: off, locked, proved dead.',
      hint: 'Tap the load side first, where the shower’s wires go. Then the supply side, where the board’s cable comes in.',
      meters: [tester],
      spots: [{ id: 'load', name: 'Load side', art: 'cable', live: false }, { id: 'supply', name: 'Supply side', art: 'cable', live: true }],
      tries: [
        { meter: 'tester', spot: 'load', say: 'Dark. Nothing’s getting out to the shower.' },
        { meter: 'tester', spot: 'supply', say: 'Lights on! That’s the cable from the board, and it doesn’t care what the switch says.' },
      ] },
    { id: 'sides', kind: 'tag', how: 'paper', tags: ['Supply', 'Load'],
      ask: 'So which wire goes on which side? Four of them, two from each cable. Tag them all.',
      learned: '**Board on supply, shower on load. Both wires, both times.** Get one on the wrong side and part of the shower stays joined up when you think you’ve cut it off.',
      hint: 'Does it bring power in, or take it out to the shower? A brown and its blue always stay together.',
      wires: [
        { id: 'a', colour: 'brown', job: 'Brown, from the board', live: true, want: 'Supply', why: 'It comes from the board, so it’s live whatever the switch does. Supply.' },
        { id: 'b', colour: 'brown', job: 'Brown, to the shower', live: false, want: 'Load', why: 'It feeds the shower, so the switch has to be able to cut it off. Load.' },
        { id: 'c', colour: 'blue', job: 'Blue, from the board', live: false, want: 'Supply', why: 'It stays with its brown. Same cable, same side.' },
        { id: 'd', colour: 'blue', job: 'Blue, to the shower', live: false, want: 'Load', why: 'An isolator cuts the blue as well as the brown, so this goes beside the shower’s brown.' },
      ] },
  ],
  debrief: '**The breaker has to carry the load, and the cable has to outlast the breaker.** So go in order: **load**, then **breaker**, then **cable**, each at least as big as the last. The number on a cable, in **mm²**, is how thick its copper is, and thicker carries more. An **isolator** cuts one thing off completely, but its supply side stays live.',
  realLife: 'Our figures are for a cable clipped to a wall or buried in plaster. Wrap it in loft insulation, bunch it up with others or run it a long way, and it needs to be fatter. A real breaker also puts up with an amp or two too many for a long time, so ours is quicker off the mark. Cables really do cook slowly and out of sight: ours are speeded up. Putting in a new circuit is notifiable in England and Wales, so this is sizing for a registered electrician.',
  outro: [
    say('mo', 'Nobody ever got into trouble for fitting a cable that was too thick. They just went through a lot of drill bits.', 'cheeky'),
    say('mo', 'Come on. Number eleven. Bring the big cable.'),
  ],
  unlocks: ['cable-size', 'isolator'], pay: 20,
};

export const splashTest: LabLevel = {
  id: 'splash-test', kind: 'lab', chapter: 'ring', title: 'Making a Splash', address: 'The Yard',
  learn: 'Why water makes a shock so much worse, and what the numbers on a bathroom light mean.',
  intro: [
    say('mo', 'Bathrooms next. The first part of this is serious, so no jokes till we’re through it.', 'thinking'),
    say('mo', 'Any shock is dangerous. In a bathroom it’s far worse, and people think that’s because water is full of electricity. It isn’t. It’s what water does to skin.', 'thinking'),
  ],
  steps: [
    { id: 'skin', kind: 'dials',
      ask: 'This is a bulb, not a person. The push is 230 volts, and you can’t turn it. Dry skin puts a lot of ohms in the way. Wet skin puts far fewer. Turn the ohms right down, and watch the amps.',
      learned: '**Wet skin lets far more current through.** The push never changed. There was just less in its way. And it only takes a tiny part of an amp to stop a heart.',
      hint: 'Turn the ohms knob all the way down, and leave it there a moment.',
      volts: { min: 0, max: 230, start: 230, step: 1 }, ohms: { min: 1000, max: 6000, start: 6000, step: 100 }, lock: ['volts'], show: ['volts', 'amps'],
      target: { read: 'amps', from: 0.19, to: 0.235 } },
    { id: 'twelve', kind: 'dials',
      ask: 'You can’t change what water does to skin. So change the push. The ohms are stuck low, where wet skin leaves them. Turn the volts down to 12.',
      learned: '**Fewer volts, a much smaller push, so far less gets through.** That’s why 12 is the most you’re allowed in the bath. The box that turns 230 into 12 is a transformer, and it stays well away from the water.',
      hint: 'Turn the volts knob all the way down. It stops at 12.',
      volts: { min: 12, max: 230, start: 230, step: 2 }, ohms: { min: 1000, max: 6000, start: 1000, step: 100 }, lock: ['ohms'], show: ['volts', 'amps'],
      target: { read: 'volts', from: 12, to: 14 } },
    { id: 'splash', kind: 'splash',
      ask: 'That’s the serious part done. Now we throw water at things. See the number on each label? The last figure says how much water it can take. IP44 or IPX4, that 4 shrugs off splashes. Work down the list.',
      learned: '**The last figure is for water: 4 is splashes, 5 is a hose.** The one before it is for dust and fingers, and an X there just means they’re not saying. No number? Keep it dry.',
      hint: 'The list says which light comes next, and what to throw at it.',
      fittings: [
        { id: 'plain', name: 'Ordinary light', art: 'pendant', ip: 0, says: 'No number on it at all. It’s for a dry room.' },
        { id: 'four', name: 'Bathroom light, IP44', art: 'light', ip: 4, says: 'That last 4 says splashes, from any side.' },
        { id: 'five', name: 'Sealed light, IP65', art: 'downlight', ip: 5, says: 'The 6 is for dust. The 5 is for water: jets, from a hose.' },
      ],
      tries: [
        { fitting: 'plain', water: 'splash', say: 'Bang. No number, no promises. That one’s for a dry room.' },
        { fitting: 'four', water: 'splash', say: 'Still lit. Splashes are what it’s made for.' },
        { fitting: 'four', water: 'jet', say: 'Bang. It said splashes. Nobody mentioned a hose.' },
        { fitting: 'five', water: 'jet', say: 'Still lit. That’s what the 5 gets you.' },
      ] },
    { id: 'soak', kind: 'splash',
      ask: 'So is a 7 just a better 5? Put them both right under the water. Then turn the hose on the 7.',
      learned: '**7 means it can go under water, not that you can hose it.** Up to 6, bigger is tougher. After that it’s a different test. If a light can take both, its label says both.',
      hint: 'Sink the sealed light, then the bath light. Then the hose, on the bath light.',
      fittings: [
        { id: 'five', name: 'Sealed light, IP65', art: 'downlight', ip: 5, says: 'The 5 is for jets of water. It says nothing about sitting in a bath.' },
        { id: 'seven', name: 'Bath light, IPX7', art: 'bath-light', ip: 7, says: 'The 7 says it can go under water for a while.' },
      ],
      tries: [
        { fitting: 'five', water: 'under', say: 'Bang. It’ll take a hose, but nobody said it could swim.' },
        { fitting: 'seven', water: 'under', say: 'Still lit, down there with the rubber duck. That’s the 7.' },
        { fitting: 'seven', water: 'jet', say: 'Bang. It was promised a bath, and it got a hose.' },
      ] },
    { id: 'zones', kind: 'zones',
      ask: 'Now the room itself. It’s cut into zones. The closer to the water, the tougher the rules. Tap about till you’ve found all five places.',
      learned: '**Zone 0 is in the bath, 1 is over it, 2 is just beside it.** After that it’s ordinary things, except a plug socket. That waits till you’re 2.5 metres clear of zone 1.',
      hint: 'Start in the bath. Then go up, then out to the side, and keep going till you reach the door.',
      places: [
        { slot: 'zone-0', name: 'Zone 0', says: 'In the bath itself. 12 volts at most, and made to go under water: IPX7.' },
        { slot: 'zone-1', name: 'Zone 1', says: 'Straight above the bath, up to 2.25 metres. Only things that are fixed in place and made for it: IPX4 or tougher.' },
        { slot: 'zone-2', name: 'Zone 2', says: 'The next 0.6 metres. Splashes still reach it, so it’s IPX4 or tougher here as well.' },
        { slot: 'outside', name: 'Outside the zones', says: 'Ordinary lights and switches can live out here. Not a plug socket, though. Not yet.' },
        { slot: 'beyond', name: '2.5 metres clear', says: 'Two and a half metres from the edge of zone 1. Now you can have an ordinary socket.' },
      ] },
  ],
  debrief: '**Wet skin lets far more current through, so a bathroom gets rules of its own.** In the bath, **12 volts** at most, from a **transformer** that stays outside the zones. The last figure of the **IP** number is water: 4 for splashes, 5 for jets, 7 for going under. And the closer to the water, the tougher the rules: **zone 0** in the bath, **zone 1** above it, **zone 2** beside it.',
  realLife: 'The knobs show the idea, not a measurement: skin varies from person to person and from minute to minute. Lights get their IP numbers in a test lab, not in a shed with a bucket. At home, never let water near anything electrical, and never carry a hairdryer, a heater or a mains radio into the bathroom. Buying a light? Look for the number, and check the maker says which zones it’s for.',
  outro: [
    say('mo', 'You can put the hose down now.', 'cheeky'),
    say('mo', 'Des has been drawing up plans for his bathroom. There’s a chandelier in them.', 'worried'),
  ],
  unlocks: ['ip-ratings', 'low-volts', 'bathroom-zones'], pay: 20,
};
