import type { BenchMeter, LabLevel } from '../../shared/types';
import { say } from '../kit';

const ohms: BenchMeter = { id: 'cont', instrument: 'continuity', name: 'Continuity tester' }, megger: BenchMeter = { id: 'ins', instrument: 'insulation', name: 'Insulation tester' };

/** How to hunt: what each fault looks like on a meter, halving, and crossing off. Nothing here the campaign hasn't used. */
export const usualSuspects: LabLevel = {
  id: 'usual-suspects', kind: 'lab', chapter: 'call-outs', title: 'The Usual Suspects', address: 'The Yard',
  learn: 'How to find a fault you can’t see, without guessing.',
  intro: [
    say('mo', 'The street’s lit, and the phone hasn’t stopped. People don’t ring to say what’s wrong. They ring to say what’s stopped.', 'happy'),
    say('mo', 'So we work it out. There are only a few ways for a wire to go wrong, and each one leaves its own mark. Learn the marks first.', 'thinking'),
  ],
  steps: [
    { id: 'traces', kind: 'test',
      ask: 'Two bad cables, both proved dead. One wire’s snapped, and in the other two wires are touching. Put both meters on both cables, and see which meter notices what.',
      learned: '**A break shows on the continuity tester. A touch shows on the insulation tester.** Each meter thinks the other one’s cable is fine. So one good reading isn’t the end of it.',
      hint: 'Pick a meter, then tap a cable. Four goes and you’ve done the lot.',
      meters: [ohms, megger],
      spots: [{ id: 'snap', name: 'Snapped cable', art: 'cable', live: false, wiring: 'cut' }, { id: 'touch', name: 'Nailed cable', art: 'cable', live: false, wiring: 'nailed' }],
      tries: [
        { meter: 'cont', spot: 'snap', say: 'OL. It can’t get to the other end. That’s a break.' },
        { meter: 'ins', spot: 'snap', say: 'A huge number. It’s snapped in half, and this meter thinks it’s perfect.' },
        { meter: 'cont', spot: 'touch', say: 'Joined up, end to end. This meter can’t see anything wrong.' },
        { meter: 'ins', spot: 'touch', say: 'A tiny number. Two wires are touching in there. That’s your nail.' },
      ] },
    { id: 'loose', kind: 'dials',
      ask: 'Now a loose screw. Make one with the ohms knob: the wire’s still touching, but only just. The push is a gentle 12 volts, and it stays put. Turn the ohms right up and watch the bulb.',
      learned: '**A loose screw is joined up, but only just.** Too many ohms, so things go dim or stop. Your meter reads thousands, where it should read next to none. With a lot of amps about, that screw gets hot.',
      hint: 'Turn the ohms knob all the way up, and leave it there a moment.',
      volts: { min: 0, max: 12, start: 12, step: 1 }, ohms: { min: 12, max: 240, start: 12, step: 4 }, lock: ['volts'], show: ['volts', 'amps'],
      target: { read: 'amps', from: 0.04, to: 0.06 } },
    { id: 'marks', kind: 'tag', how: 'paper', tags: ['Break', 'Touch', 'Loose screw'],
      ask: 'That’s all three. So here are some readings, off three different jobs. No pictures. What’s wrong with each one?',
      learned: '**OL is a break. Thousands of ohms, end to end, is a loose screw. A tiny number from L to earth is a touch.** Switch everything off at the wall before you test, or the meter finds its way round through the kettle.',
      hint: 'The first two are about one wire, end to end. The last one’s about two wires that should be strangers.',
      wires: [
        { id: 'a', colour: 'brown', job: 'L to L, end to end: OL', live: false, want: 'Break', why: 'OL means no way through at all. It’s snapped somewhere along there.' },
        { id: 'b', colour: 'brown', job: 'L to L, end to end: 45,000 ohms', live: false, want: 'Loose screw', why: 'It does get through, but it’s a struggle. That’s a screw that’s barely holding.' },
        { id: 'c', colour: 'brown', job: 'L to earth: 0.01 MΩ', live: false, want: 'Touch', why: 'L and earth should be miles apart. A tiny number means they’ve met.' },
      ] },
    { id: 'home', kind: 'tag', how: 'paper', tags: ['Fine', 'Broken blue', 'Broken brown'],
      ask: 'Three sockets, power on, voltage tester. Nothing works in two of them. But look at L to earth as well as L to N. What’s wrong with each?',
      learned: '**Test L to earth as well.** With a broken blue, the power gets in and can’t get home. L to N stays dark, so it looks dead, and it’s still live. That’s the one that catches people.',
      hint: 'If L to earth lights up, the brown’s doing its job. So if L to N is dark, whose fault is that?',
      wires: [
        { id: 'a', colour: 'brown', job: 'L to N: lit. L to earth: lit', live: true, want: 'Fine', why: 'Power in, and a way home. Nothing wrong with that one.' },
        { id: 'b', colour: 'brown', job: 'L to N: dark. L to earth: lit', live: true, want: 'Broken blue', why: 'The live’s there, or L to earth would be dark. It’s the way home that’s missing.' },
        { id: 'c', colour: 'brown', job: 'L to N: dark. L to earth: dark', live: false, want: 'Broken brown', why: 'Nothing lights on L, whatever you try it with. The live never got here.' },
      ] },
    { id: 'halve', kind: 'halve', joints: 12, par: 4,
      ask: 'A long run of joints, and one break hiding in it. Tap a joint: if the tester lights, power gets that far. Find the two joints it’s hiding between. You could start at one end. Or you could start in the middle.',
      learned: '**Start in the middle, and every test clears half of what’s left.** Lit means the trouble’s further on. Dark means it’s behind you. Twelve joints, about four tests. A hundred would only take about seven.',
      hint: 'Try one in the middle. If it lights, forget everything before it. If it’s dark, forget everything after it. Then do the middle of what’s left.',
      says: { quick: 'Straight to it. You let each test do half the work.', slow: 'Got there, and it’s the right answer. Next time, test the middle of what’s left. It saves your knees.' } },
    { id: 'list', kind: 'tag', how: 'paper', tags: ['Still on the list', 'Crossed off'],
      ask: 'Last thing: a list of suspects. One room’s light is dead, and next door’s is fine. The dark room’s switch is on. Here’s what the tester says, wire by wire. Who can you cross off?',
      learned: '**If it were guilty, would that reading have been different? Then cross it off.** Keep testing till there’s one name left. Then, and only then, buy the part.',
      hint: 'If a wire’s live, everything before it has done its job. The trouble is after the last lamp that’s lit.',
      wires: [
        { id: 'a', colour: 'brown', job: 'The breaker: brown going out', live: true, want: 'Crossed off', why: 'It’s live going out, and next door’s light is on. The breaker’s fine.' },
        { id: 'b', colour: 'brown', job: 'The brown from next door: coming in', live: true, want: 'Crossed off', why: 'It’s live at this end. If that brown were snapped, it couldn’t be.' },
        { id: 'c', colour: 'blue', job: 'The switch: blue coming out', live: false, want: 'Still on the list', why: 'The switch is on, and nothing comes out of it. That’s your best suspect. It stays.' },
        { id: 'd', colour: 'brown', job: 'The bulb: brown going in', live: false, want: 'Still on the list', why: 'Nothing has reached the bulb, so you can’t say it’s good. Not cleared means it stays.' },
      ] },
  ],
  debrief: '**Don’t guess: cross off.** Ask what still works, and clear everything that needs. Test in the middle, and clear half of what’s left. **OL** is a break, **thousands of ohms** is a loose screw, and a **tiny number** between two wires is a touch. When there’s one suspect left, mend that. And if a fuse blew or a breaker tripped, ask why before you put it back.',
  realLife: 'At home you can do the first half of this safely: see what’s off and what’s still on, look at the board, and unplug things one at a time. Stop there if there’s a burning or fishy smell, a crackle, a warm switch, a tingle, or a breaker that won’t stay on. Turn it off at the board and ring a registered electrician. Finding faults behind the plates is a skilled job, done with proper test gear.',
  outro: [
    say('mo', 'My mother used to say the fault always tells you where it is. You just have to ask it politely, and not with a hammer.', 'proud'),
    say('mo', 'There’s the phone.', 'cheeky'),
  ],
  unlocks: ['fault-finding'], pay: 20,
};
