/** What Mo says when things happen. Dry, warm, brief. */
import type { GoalResult, Installation, SimEvent } from '../../shared/types';

export type Said = { text: string; mood: 'happy' | 'thinking' | 'worried' | 'proud' | 'shocked' | 'cheeky' };
let n = 0;
const pick = (a: string[]) => a[n++ % a.length];

export function moOnEvents(events: SimEvent[], inst: Installation): Said | null {
  const has = (k: SimEvent['kind']) => events.some(e => e.kind === k);
  const trip = events.find(e => e.kind === 'mcb-trip');
  if (has('main-fuse-blown')) return { text: 'That was the main fuse. The one belonging to the network. The whole house is out, and they send a man with a form.', mood: 'shocked' };
  if (trip && trip.kind === 'mcb-trip' && trip.reason === 'short-circuit') return { text: pick(['Well, the breaker works. That’s one thing tested.', 'The street heard that. Live met something it shouldn’t have, and the breaker stepped in.', 'Dead short. The breaker had it off before you could blink. That’s what it’s for.']), mood: 'shocked' };
  if (trip) return { text: 'Too much asked of one circuit. It got warm, the breaker noticed, off it went.', mood: 'thinking' };
  if (has('rcd-trip')) return { text: pick(['That’s the RCD. Some of the current went out and didn’t come home the way it left.', 'RCD’s off. It counts current out and counts it back in, and the sums were wrong.']), mood: 'worried' };
  if (has('fuse-blown')) return { text: 'Fuse has gone. Better a few pence of fuse than a flex on fire.', mood: 'thinking' };
  if (has('bulb-blown')) return { text: 'Too many volts. Very bright, very briefly.', mood: 'cheeky' };
  if (has('case-live')) return { text: 'It’s on. Lovely. Now touch the case. Actually, don’t.', mood: 'worried' };
  if (has('cable-overheat')) return { text: 'Smell that? That’s a cable carrying more than it was made for. Nothing tripped, and that’s the frightening part.', mood: 'worried' };
  if (has('bang')) return { text: pick(['Bang. Everybody gets one. Let’s have a look.', 'That was loud. Switch off, breathe, trace it.']), mood: 'shocked' };
  void inst; return null;
}
/** On a call-out nobody says what sort of trouble it was, only that it happened. */
export function moOnCall(events: SimEvent[]): Said | null {
  if (events.some(e => e.kind === 'fuse-blown')) return { text: 'And there goes a good fuse. They don’t do that for fun.', mood: 'thinking' };
  if (events.some(e => e.kind === 'mcb-trip' || e.kind === 'rcd-trip')) return { text: pick(['Down it goes. What was on when it did?', 'Tripped. Now, what did you touch just before that?']), mood: 'thinking' };
  return null;
}
/** How the go went: something was lit, how many bangs or shocks so far, and how many times it has been switched on. */
export interface Went { lit?: boolean; bangs?: number; tries?: number; /** it would hurt somebody. `live`: something can be touched that has power in it. `works`: everything but the inspection passes. `dark`: it doesn't do its job, and nothing's lit. */ danger?: { live: boolean; works: boolean; dark: boolean } | null }
export function moOnResults(results: GoalResult[], optional: Set<string>, clean: boolean, { lit = false, bangs = 0, tries = 1, danger = null }: Went = {}): Said {
  const bad = results.filter(r => !r.pass && !optional.has(r.id)), neat = results.filter(r => !r.pass && optional.has(r.id));
  if (!bad.length && !neat.length) return clean
    ? { text: pick(tries > 1 ? ['Neat. I’d sign my name to that.', 'You looked, you found it, you fixed it. That’s the job.'] : ['Neat. I’d sign my name to that.', 'That’s a proper job. Have a biscuit.', 'Right first time. Don’t let it go to your head.']), mood: 'proud' }
    : { text: pick(bangs ? ['Got there. The scorch mark’s character.', 'Works, and it’s safe. We’ll say no more about the bang.'] : ['Got there, and it’s safe. That’s what counts.', 'Works, and it’s safe. Next time without the stabilisers.']), mood: 'happy' };
  if (danger) return { text: danger.works ? 'Don’t touch it. It’s working, and it’s dangerous. That’s the worst kind, because it looks fine.' : `Don’t touch it. It’s not ${danger.dark ? 'working' : 'right'} yet, and ${danger.live ? 'something’s live that shouldn’t be' : 'the way it’s wired could hurt somebody'}.`, mood: 'worried' };
  if (!bad.length) return { text: 'Works, and it’s safe. There’s a tidier finish in it if you fancy one.', mood: 'happy' };
  if (bad.length === results.filter(r => !optional.has(r.id)).length) return { text: lit ? 'It’s on, but not the way the job wants it. Take the first one on the job sheet.' : pick(['Not yet. Take the first one on the sheet and trace it with a finger.', 'Nothing doing so far. Start at the supply and follow it round.', 'None of it yet, and that’s fine. One thing at a time, from the top.']), mood: 'thinking' };
  // One line left on the sheet can still be most of the job, so count, don't guess how close it is.
  return { text: pick(bad.length === 1 ? ['One line on the job sheet isn’t ticked yet. It says what to look at.', 'All ticked bar one, and the job sheet says what that one needs.'] : [`${bad.length} things to put right. Take the first one on the job sheet.`]), mood: 'thinking' };
}
/** Hands went in before it was proved dead, and got away with it. `again`: it was safe once, but has been switched on since. */
export const moOnSlip = (again: boolean): Said => ({ text: again ? 'Hands out. It’s been switched on since you proved it dead. Off, locked and tested again before you touch it.' : 'Hands out. You hadn’t proved that dead, and you got lucky. Go down the Safe isolation list now and the job still counts, but the clean star’s gone.', mood: 'worried' });
/** Testing has started, so say how to name the culprit. */
export const MO_POINT: Said = { text: 'Good, keep testing. When your readings point at one cable, press “That’s it!” and then tap that cable.', mood: 'thinking' };
/** Switching on in the middle of a live job undoes the making safe. Said before, and again after. */
export const MO_ASK = 'Hold on, we’re not finished. Switch on now and the padlocks come off, so you’d be making it safe all over again.';
export const MO_RELIVE: Said = { text: 'That put it all back on, and the padlocks are off. It’s live. Switch off, lock it and prove it dead again before you touch anything.', mood: 'worried' };
/** Right thing, wrong screw. */
export const moOnScrew = (on: string, want: string): Said => ({ text: `Not that screw. You’re on ${on}. This wire goes on ${want}, where the ring is.`, mood: 'thinking' });
/** All seven steps done, and nobody else about to say what comes next. */
export const MO_DEAD: Said = { text: 'That’s proved dead, and locked so it stays dead. Put the tester away. Now, and only now, your hands can go in.', mood: 'proud' };
export const moOnShock = (): Said => ({ text: 'Stop. That was live. In a real house that can kill you, and it doesn’t give warnings. Off, lock it, prove it dead. Every time.', mood: 'shocked' });
