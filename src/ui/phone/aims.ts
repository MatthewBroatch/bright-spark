import type { LabStep, Level } from '../../shared/types';

const BENCH: Record<LabStep['kind'], [one: string, more: string]> = {
  'dials': ['Turn the knobs and watch the bulb', 'Turn the knobs and watch the bulb'],
  'compare': ['Plug things in and compare them', 'Plug things in and compare them'],
  'work-out': ['Do one quick sum', 'Do a few quick sums'],
  'fuse-or-flex': ['See which gives up first, fuse or flex', 'See which gives up first, fuse or flex'],
  'pick-fuse': ['Pick the right fuse', 'Pick the right fuses'],
};
/** What finishing this job takes, as a short checklist, whatever kind of job it is. */
export function aimsOf(l: Level): Array<{ text: string; extra?: boolean }> {
  switch (l.kind) {
    case 'wiring': return l.goals.map(g => ({ text: g.text, extra: g.optional }));
    case 'lab': return [...new Set(l.steps.map(s => s.kind))].map(k => ({ text: BENCH[k][l.steps.filter(s => s.kind === k).length > 1 ? 1 : 0] }));
    case 'spot': return [{ text: `Find all ${l.hazards.length} dangers in the room` }, { text: `Beat the clock, ${Math.floor(l.timeLimitS / 60)}:${String(l.timeLimitS % 60).padStart(2, '0')}, with no pointers`, extra: true }, { text: 'Leave the safe things alone', extra: true }];
    case 'place': return [{ text: `Put all ${l.items.length} things where they belong` }, { text: 'Get every one right first time', extra: true }];
  }
}
/** The idea in one sentence, and the rest for anyone who wants it. */
export function firstSentence(t: string): [string, string] {
  const m = /^([\s\S]+?[.!?](?:\*\*)?)\s+([\s\S]+)$/.exec(t); return m ? [m[1], m[2]] : [t, ''];
}
