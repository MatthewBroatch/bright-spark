/** What Mo says when things happen. Dry, warm, brief. */
import type { GoalResult, Installation, SimEvent } from '../../shared/types';

export type Said = { text: string; mood: 'happy' | 'thinking' | 'worried' | 'proud' | 'shocked' | 'cheeky' };
let n = 0;
const pick = (a: string[]) => a[n++ % a.length];

export function moOnEvents(events: SimEvent[], inst: Installation): Said | null {
  const has = (k: SimEvent['kind']) => events.some(e => e.kind === k);
  const trip = events.find(e => e.kind === 'mcb-trip');
  if (has('main-fuse-blown')) return { text: 'That was the main fuse. The one belonging to the network. The whole house is out, and they send a man with a form.', mood: 'shocked' };
  if (trip && trip.kind === 'mcb-trip' && trip.reason === 'short-circuit') return { text: pick(['Well, the breaker works. That’s one thing tested.', 'The street heard that. Line met something it shouldn’t have, and the breaker stepped in.', 'Dead short. The breaker had it off before you could blink. That’s what it’s for.']), mood: 'shocked' };
  if (trip) return { text: 'Too much asked of one circuit. It got warm, the breaker noticed, off it went.', mood: 'thinking' };
  if (has('rcd-trip')) return { text: pick(['That’s the RCD. Some of the current went out and didn’t come home the way it left.', 'RCD’s off. It counts current out and counts it back in, and the sums were wrong.']), mood: 'worried' };
  if (has('fuse-blown')) return { text: 'Fuse has gone. Better a few pence of fuse than a flex on fire.', mood: 'thinking' };
  if (has('bulb-blown')) return { text: 'Too many volts. Very bright, very briefly.', mood: 'cheeky' };
  if (has('case-live')) return { text: 'It’s on. Lovely. Now touch the case. Actually, don’t.', mood: 'worried' };
  if (has('cable-overheat')) return { text: 'Smell that? That’s a cable carrying more than it was made for. Nothing tripped, and that’s the frightening part.', mood: 'worried' };
  if (has('bang')) return { text: pick(['Bang. Everybody gets one. Let’s have a look.', 'That was loud. Switch off, breathe, trace it.']), mood: 'shocked' };
  void inst; return null;
}
export function moOnResults(results: GoalResult[], optional: Set<string>, clean: boolean): Said {
  const bad = results.filter(r => !r.pass && !optional.has(r.id)), neat = results.filter(r => !r.pass && optional.has(r.id));
  if (!bad.length && !neat.length) return clean
    ? { text: pick(['Neat. I’d sign my name to that.', 'That’s a proper job. Have a biscuit.', 'Right first time. Don’t let it go to your head.']), mood: 'proud' }
    : { text: pick(['Got there. The scorch mark’s character.', 'Works, and it’s safe. We’ll say no more about the bang.']), mood: 'happy' };
  if (!bad.length) return { text: 'Works, and it’s safe. There’s a tidier finish in it if you fancy one.', mood: 'happy' };
  if (bad.length === results.filter(r => !optional.has(r.id)).length) return { text: pick(['Not yet. Take the first one on the sheet and trace it with a finger.', 'Nothing doing so far. Start at the supply and follow it round.', 'None of it yet, and that’s fine. One thing at a time, from the top.']), mood: 'thinking' };
  return { text: pick(bad.length === 1 ? ['Nearly there. One thing to put right, and the job sheet says what.', 'So close. Only one thing left, and it’s on the job sheet.'] : [`Nearly there. ${bad.length} things to put right. Take the first one on the job sheet.`]), mood: 'thinking' };
}
export const moOnShock = (): Said => ({ text: 'Stop. That was live. In a real house that can kill you, and it doesn’t give warnings. Off, lock it, prove it dead. Every time.', mood: 'shocked' });
