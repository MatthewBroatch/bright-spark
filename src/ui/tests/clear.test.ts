import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import type { WiringLevel } from '../../shared/types';
import { pointOf } from '../board/Board';
import { clearBest, isClear, needsOf, placeCard, type Rect } from '../board/clear';
import { coachPoint } from '../board/edit';
import { engine } from '../engine';
import { buildModel, clampView, restingPlaces } from '../board/model';

/** The board at each window size, with Mo's longest tip and the tester where the CSS puts them. `__spark.check()` tries the same thing for real in the browser. */
const SIZES: Array<[string, { w: number; h: number }, number, (tester: boolean) => Rect[]]> = [
  ['360x740', { w: 360, h: 521 }, 0.4, t => (t ? [{ x: 8, y: 8, w: 344, h: 165 }, { x: 8, y: 306, w: 290, h: 207 }] : [{ x: 10, y: 10, w: 340, h: 205 }])],
  ['390x844', { w: 390, h: 625 }, 0.4, t => (t ? [{ x: 8, y: 8, w: 374, h: 150 }, { x: 8, y: 410, w: 320, h: 207 }] : [{ x: 10, y: 10, w: 370, h: 190 }])],
  ['844x390', { w: 844, h: 260 }, 0.4, t => [{ x: 8, y: 8, w: 280, h: 240 }, ...(t ? [{ x: 600, y: 8, w: 236, h: 244 }] : [])]],
  ['1280x800', { w: 950, h: 652 }, 0.42, t => [{ x: 10, y: 10, w: 480, h: 120 }, { x: 890, y: 490, w: 60, h: 160 }, ...(t ? [{ x: 682, y: 10, w: 258, h: 297 }] : [])]],
  ['1366x768', { w: 1036, h: 620 }, 0.42, t => [{ x: 10, y: 10, w: 480, h: 120 }, { x: 976, y: 460, w: 60, h: 160 }, ...(t ? [{ x: 768, y: 10, w: 258, h: 297 }] : [])]],
];
const jobs = content.levels.filter((l): l is WiringLevel => l.kind === 'wiring' && !!l.coach?.length);

describe.each(SIZES)('%s: nothing covers what Mo is asking for', (_, size, minK, over) => {
  it.each(jobs.map(l => [l.id, l] as const))('%s', (__, l) => {
    const inst = engine.createInstallation(l), rest = restingPlaces(l);
    for (const [i, c] of l.coach!.entries()) {
      const u = c.until, wires = typeof u === 'object' && 'land' in u ? u.land : [null], testing = typeof u === 'object' && (('isolation' in u && u.isolation !== 'lock') || ('goal' in u && u.goal === 'tested'));
      for (const w of wires) {
        const m = buildModel(l, inst, rest), ps = needsOf(c, pointOf(coachPoint(c, inst), m, inst.devices), inst, m), o = over(testing);
        for (const at of [0.2, 0.5, 0.8]) {
          const v = clearBest(clampView({ cx: l.board.w * at, cy: l.board.h / 2, k: size.w < size.h ? 0.62 : 0.6 }, size.w, size.h, l.board.w, l.board.h), ps, size, o, l.board, minK), n = ps.findIndex((__, k) => !isClear(ps.slice(0, k + 1), v, size, o, 10));
          expect(n < 0 ? 'clear' : `${n}: ${JSON.stringify(ps)}`, `step ${i} ${w?.[0] ?? ''}`).toBe('clear');
        }
        if (w) inst.landings[w[0]] = w[1];
      }
      if (typeof u === 'object' && 'landed' in u) inst.landings[u.landed] = l.solution.landings?.[u.landed] ?? null;
    }
  });
});

it('a tip card keeps off Mo, the tester and the screw it is about', () => {
  const size = { w: 360, h: 521 }, over = SIZES[0][3](true), card = { w: 180, h: 60 };
  for (let x = 30; x <= 330; x += 20) for (let y = 190; y <= 290; y += 10) { const c = placeCard({ x, y }, card, size, over, [], true); expect(x > c.x - 10 && x < c.x + card.w + 10 && y > c.y - 10 && y < c.y + card.h + 10).toBe(false); expect(c.x >= 0 && c.x + card.w <= size.w && c.y >= 0 && c.y + card.h <= size.h).toBe(true); }
});
