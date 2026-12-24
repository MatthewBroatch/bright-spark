/** Safe isolation, said out loud: which step is next, and why a dark reading didn't count. */
import type { Action, Installation, IsolationReport, TerminalRef, WiringLevel } from '../../shared/types';
import { splitRef } from '../board/layout';
import { isolationNow } from './isolationNow';

export type Step = IsolationReport['steps'][number]['id'];
/** Short names, for the strip on the tester. */
export const STEP: Record<Step, string> = { off: 'Off', lock: 'Locked', 'prove-before': 'Proved', 'dead-ln': 'L to N', 'dead-le': 'L to earth', 'dead-ne': 'N to earth', 'prove-after': 'Proved again' };
export const wantsIsolation = (l: WiringLevel) => !!l.startsLive || l.goals.some(g => g.kind === 'isolated-first');

/** `short` sits on the tester every time. `mo` is said once. */
export interface Why { key: string; short: string; mo: string }
const WHY = {
  nowhere: { short: 'Dark, but nothing is wired to that yet. Test the one with wires in it.', mo: 'Of course that’s dark. It isn’t wired to anything yet, so it can’t tell you a thing. Test the one with the wires in it.' },
  'n-earth': { short: 'Doesn’t count yet. N to earth is dark even when it’s live. Test L to N first.', mo: 'Careful. N to earth is nearly always dark, even with the power on. Get L to N dark first: that’s how you find the right breaker.' },
  off: { short: 'Dark, but its breaker isn’t switched off yet. Do that first, then test again.', mo: 'Dark, but the breaker for this job isn’t switched off yet. Switch it off and lock it, then test again.' },
  lock: { short: 'Dark, but it isn’t locked off yet. Lock it, then test again.', mo: 'Dark, so that’s the right breaker. It doesn’t count yet, though: anybody could switch it back on. Padlock it, then test again.' },
  prove: { short: 'Dark, but the tester isn’t proved. Press Prove it, then test again.', mo: 'Is that dead, or is the tester broken? They look the same. Press Prove it first, then test again.' },
  same: { short: 'Those two are the same kind. Try L to N, L to earth, then N to earth.', mo: 'Both probes are on the same kind of wire, so there’s nothing to find between them. Pick two different ones: L, N or earth.' },
  elsewhere: { short: 'Dark, but that isn’t the circuit you’re working on. Test that one.', mo: 'That’s dark, but it isn’t the circuit you’re working on. Put the probes on the one your hands are going into.' },
} satisfies Record<string, Omit<Why, 'key'>>;
const because = (key: keyof typeof WHY): Why => ({ key, ...WHY[key] });

/** Is anything at all joined to this device? */
const wired = (inst: Installation, id: string) => Object.values(inst.landings).some(t => t && splitRef(t)[0] === id) || Object.values(inst.wires).some(w => splitRef(w.from)[0] === id || splitRef(w.to)[0] === id);
function letter(inst: Installation, ref: TerminalRef): 'L' | 'N' | 'E' {
  if (!ref.includes(':')) { const t = ref.slice(ref.lastIndexOf('.') + 1); return t === 'N' || t === 'E' ? t : 'L'; }
  const [cable, , core] = ref.split(':'), c = inst.cables[cable]?.spec.cores.find(x => x.id === core)?.colour ?? '';
  return c === 'green-yellow' || c === 'bare' ? 'E' : c === 'blue' || c === 'old-black' ? 'N' : 'L';
}
const PAIR: Record<string, Step> = { LN: 'dead-ln', EL: 'dead-le', EN: 'dead-ne' };

/** The last thing in the log was a dark reading. If it moved nothing on, say why. Null when it counted, or was already ticked. */
export function whyNot(level: WiringLevel, inst: Installation, log: Action[]): Why | null {
  const m = log[log.length - 1]; if (m?.t !== 'measure' || m.instrument !== 'voltage-indicator' || m.value === null || Math.abs(m.value) >= 12) return null;
  const { report } = isolationNow(level, log), done = (s: Step) => !!report.steps.find(x => x.id === s)?.done; if (report.complete) return null;
  const pair = [letter(inst, m.a), letter(inst, m.b)].sort().join('');
  if ([m.a, m.b].some(r => !r.includes(':') && inst.devices[splitRef(r)[0]] && !wired(inst, splitRef(r)[0]))) return because('nowhere');
  if (!done('off')) return because(pair === 'EN' ? 'n-earth' : 'off');
  if (!done('lock')) return because('lock');
  if (!done('prove-before')) return because('prove');
  if (!PAIR[pair]) return because('same');
  return done(PAIR[pair]) ? null : because('elsewhere');
}
