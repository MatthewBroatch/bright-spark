import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { TERMINALS, terminalsOf } from '../../shared/devices';
import type { DeviceSpec, DeviceType, Installation, WiringLevel } from '../../shared/types';
import { engine } from '../engine';
import { layoutOf, wireCurve, splitCurve } from '../board/layout';
import { markOf, markSize } from '../board/marks';
import { termWords } from '../board/termWords';

const ways = [6, 20, 32].map((rating, i) => ({ id: `W${i + 1}`, label: `Way ${i + 1}`, kind: 'rcbo' as const, rating }));
const all: DeviceSpec[] = [...(Object.keys(TERMINALS) as DeviceType[]), 'consumer-unit' as const].map(type => ({ id: 'd', type, x: 0, y: 0, props: type === 'consumer-unit' ? { ways } : {} }));
const wiring = content.levels.filter((l): l is WiringLevel => l.kind === 'wiring');

describe('what a terminal is called', () => {
  it.each(all.map(d => [d.type, d] as const))('%s: every one has a name and a short line', (_, d) => {
    const inst = { devices: { d: { spec: d, state: { ratings: {}, ways: {} } } }, cables: {}, landings: {}, sleeves: {}, wires: {}, faults: [] } as unknown as Installation;
    const names = terminalsOf(d).map(t => { const w = termWords(inst, `d.${t.id}`); expect(w.name.length, t.id).toBeGreaterThan(3); expect(w.name.length, w.name).toBeLessThan(40); expect(w.text.length, t.id).toBeGreaterThan(8); expect(w.text.length, w.text).toBeLessThan(95); expect(w.name + w.text).not.toMatch(/—|\bstrapper/); return w.name; });
    expect(new Set(names).size).toBe(names.length);
  });
  it('says the breaker that is fitted, and never names a cable of the job', () => {
    for (const l of wiring) { const inst = engine.createInstallation(l), tags = l.cables.flatMap(c => c.ends.flatMap(e => (e.tag ? [e.tag] : [])));
      for (const d of Object.values(inst.devices)) for (const t of terminalsOf(d.spec)) { const w = termWords(inst, `${d.spec.id}.${t.id}`); expect(w.name, `${l.id} ${t.id}`).not.toBe(''); for (const g of tags) expect(w.text).not.toContain(g); } }
  });
});
describe('marks on a phone', () => {
  it.each([0.41, 0.44, 0.49, 0.62])('can be read at zoom %f, and none covers another or a screw', k => {
    expect(markSize(k) * k).toBeGreaterThanOrEqual(13);
    for (const d of all) {
      const l = layoutOf(d), boxes: Array<{ id: string; x0: number; x1: number; y0: number; y1: number }> = [];
      for (const [id, p] of Object.entries(l.terms)) {
        const m = markOf(d, id, markSize(k)); if (d.type === 'battery') { expect(m).toBeNull(); continue; }
        expect(m?.text, `${d.type} ${id}`).toBeTruthy(); expect(m!.size * k, `${d.type} ${id}`).toBeGreaterThan(m!.text.length > 2 ? k * 23.9 : 10.5); // COM and JOIN are long words in a small gap
        const w = m!.size * (m!.text === '⏚' || m!.text.length === 1 ? 0.7 : 0.6 * m!.text.length), h = m!.size * 0.72;
        boxes.push({ id, x0: p.x + m!.x - w / 2, x1: p.x + m!.x + w / 2, y0: p.y + m!.y - h / 2, y1: p.y + m!.y + h / 2 });
      }
      for (const a of boxes) {
        for (const [id, p] of Object.entries(l.terms)) { const dx = Math.max(a.x0 - p.x, 0, p.x - a.x1), dy = Math.max(a.y0 - p.y, 0, p.y - a.y1); expect(Math.hypot(dx, dy), `${d.type} ${a.id} on the screw of ${id}`).toBeGreaterThan(9); }
        for (const b of boxes) if (a.id < b.id) expect(a.x0 < b.x1 - 3 && a.x1 > b.x0 + 3 && a.y0 < b.y1 - 2 && a.y1 > b.y0 + 2, `${d.type} ${a.id} and ${b.id} overlap`).toBe(false);
      }
    }
  });
  it('sits where its own wires do not go', () => {
    for (const d of all) for (const [id, p] of Object.entries(layoutOf(d).terms)) {
      const m = markOf(d, id, 26); if (!m || d.type === 'connector') continue;
      const c = wireCurve({ x: p.x + Math.cos(p.a * Math.PI / 180) * 160, y: p.y + Math.sin(p.a * Math.PI / 180) * 160 }, p.a + 180, p, p.a, undefined, 0.55);
      for (let i = 1; i < 10; i++) { const q = splitCurve(c, i / 10)[0].d; expect(Math.hypot(q.x - p.x - m.x, q.y - p.y - m.y), `${d.type} ${id}`).toBeGreaterThan(13); }
    }
  });
});
