import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { aimsOf, firstSentence } from '../phone/aims';

const jobs = content.chapters.flatMap(c => content.levels.filter(l => l.chapter === c.id));
describe('phone briefing and results', () => {
  it.each(jobs.map(l => [l.id, l] as const))('%s: says what the job takes', (_, l) => {
    const a = aimsOf(l); expect(a.length).toBeGreaterThan(0); expect(a.some(x => !x.extra)).toBe(true); expect(new Set(a.map(x => x.text)).size).toBe(a.length);
    for (const x of a) expect(x.text).not.toMatch(/undefined|NaN|—/);
  });
  it.each(jobs.map(l => [l.id, l.debrief] as const))('%s: the lesson splits without losing words or breaking bold', (_, d) => {
    const [a, b] = firstSentence(d); expect([a, b].filter(Boolean).join(' ')).toBe(d.replace(/\s+/g, ' ')); expect(a.length).toBeLessThan(170); expect(a.split('**').length % 2).toBe(1);
  });
});
