import { describe, expect, it } from 'vitest';
import hotspots from '../scenes/HOTSPOTS.md?raw';
import pinSheet from '../codex/PINS.md?raw';
import { content } from '../../content';
import { TERMINALS, terminalsOf } from '../../shared/devices';
import type { DeviceSpec, DeviceType, SpotLevel, WiringLevel } from '../../shared/types';
import { diagramFor, DIAGRAMS, pinAt, SIZE } from '../codex/diagrams';
import { engine } from '../engine';
import { endAt, landEnd, restoreWiring, setWay, addWire } from '../board/edit';
import { layoutOf, looseTips, polar, splitCurve, wireCurve } from '../board/layout';
import { buildModel, coreWord, frameFor, restingPlaces, tagPlaces } from '../board/model';
import { momentOf } from '../board/boardStore';
import { moOnResults } from '../board/moSays';
import { parseLook } from '../portraits/look';
import { deal } from '../quiz/Quiz';
import { LIB, spotsFor } from '../scenes/spots';
import { isOpen, nextJob, payFor, starsFor } from '../state/progress';
import { freshSave, sanitise } from '../state/save';

const wiring = content.levels.filter((l): l is WiringLevel => l.kind === 'wiring');
const spec = (type: DeviceType, props = {}): DeviceSpec => ({ id: 'd', type, x: 0, y: 0, props });

describe('saves', () => {
  it.each([null, 7, 'x', [], { levels: 4, money: 'lots', settings: null }])('survives %j', raw => expect(sanitise(raw)).toEqual(freshSave()));
  it('keeps the good parts of a damaged save', () => {
    const s = sanitise({ money: 40, levels: { a: { stars: 9, paid: -3 }, b: null }, upgrades: ['torch', 5], settings: { volume: 4, muted: true } });
    expect(s.money).toBe(40); expect(s.levels).toEqual({ a: { stars: 3, paid: 0 } }); expect(s.upgrades).toEqual(['torch']); expect(s.settings).toMatchObject({ volume: 1, muted: true, motion: 'auto' });
  });
});
describe('progress', () => {
  it('a job slotted in before finished ones opens, and locks nothing', () => {
    const lv = (id: string) => ({ ...content.levels[0], id }), at = (ids: string[]) => ({ ...content, levels: ids.map(lv), chapters: [{ ...content.chapters[0], levels: ids }] });
    const before = at(['a', 'b', 'c', 'd', 'e']), after = at(['a', 'b', 'new', 'c', 'd', 'e']), s = freshSave();
    for (const id of ['a', 'b', 'c']) s.levels[id] = { stars: 2, paid: 10 };
    const was = before.levels.filter(l => isOpen(before, s, l.id)).map(l => l.id); expect(was).toEqual(['a', 'b', 'c', 'd']);
    expect(after.levels.filter(l => isOpen(after, s, l.id)).map(l => l.id)).toEqual(['a', 'b', 'new', 'c', 'd']);
    expect(nextJob(after, s)?.id).toBe('new'); s.levels.new = { stars: 1, paid: 5 }; expect(nextJob(after, s)?.id).toBe('d');
  });
  it('a brand new player has exactly one job', () => expect(content.levels.filter(l => isOpen(content, freshSave(), l.id))).toHaveLength(1));
  it('stars go in order, and any safe finish pays', () => {
    expect([starsFor({ requiredPass: false, clean: true, optionalPass: true }), starsFor({ requiredPass: true, clean: false, optionalPass: true }), starsFor({ requiredPass: true, clean: true, optionalPass: false }), starsFor({ requiredPass: true, clean: true, optionalPass: true })]).toEqual([0, 1, 2, 3]);
    expect(payFor(100, 0)).toBe(0); expect(payFor(100, 3)).toBe(100); expect(payFor(5, 1, 4)).toBeGreaterThan(0);
  });
  it('opens one job at a time and keeps finished ones open', () => {
    const s = freshSave(), first = nextJob(content, s)!; expect(isOpen(content, s, first.id)).toBe(true);
    s.levels[first.id] = { stars: 1, paid: 1 }; expect(isOpen(content, s, first.id)).toBe(true); expect(nextJob(content, s)?.id).not.toBe(first.id);
  });
});
const ANGLES = Array.from({ length: 24 }, (_, i) => i * 15);
describe('loose cores', () => {
  const room = { board: { w: 1200, h: 760, scene: 'bench' as const } };
  const fan = (n: number, angle: number, at = { x: 600, y: 380 }, devices: DeviceSpec[] = []) => { const end = { ...at, angle }, ids = ['a', 'b', 'c', 'd'].slice(0, n), t = looseTips(room, devices, end, ids); return ids.map((id, i) => ({ tip: t[id], curve: wireCurve(polar(end, angle + 90, (i - (n - 1) / 2) * 7), angle, t[id], null, undefined, 0) })); };
  it.each([2, 3, 4].flatMap(n => ANGLES.map(a => [n, a] as const)))('%i cores at %i degrees keep apart', (n, a) => {
    const f = fan(n, a);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      expect(Math.hypot(f[i].tip.x - f[j].tip.x, f[i].tip.y - f[j].tip.y)).toBeGreaterThanOrEqual(88);
      // Outer half of each wire stays clear of the next one, casing and all.
      for (let p = 6; p <= 12; p++) for (let q = 6; q <= 12; q++) { const u = splitCurve(f[i].curve, p / 12)[0].d, v = splitCurve(f[j].curve, q / 12)[0].d; expect(Math.hypot(u.x - v.x, u.y - v.y)).toBeGreaterThan(24); }
    }
  });
  it.each([2, 3, 4])('%i cores above a socket end up off the front of it', n => { const s = { ...spec('socket'), x: 600, y: 400 }, l = layoutOf(s); for (const { tip } of fan(n, 90, { x: 600, y: 400 + l.y0 - 35 }, [s])) expect(tip.y < 400 + l.y0 || tip.x < 600 + l.x0 || tip.x > 600 + l.x1).toBe(true); });
  it('names a core by colour and job', () => {
    expect([coreWord('brown'), coreWord('bare'), coreWord('blue', { kind: 'flex', switching: true }), coreWord('blue', { kind: 'twin-earth', switching: true }), coreWord('blue', { sleeve: 'brown' }), coreWord('bench-red', { bench: true })])
      .toEqual(['Brown: live', 'Bare copper: earth', 'Blue: neutral', 'Blue: usually neutral', 'Blue, sleeved brown: live', 'Red: plus side']);
  });
});
describe('what people say', () => {
  const r = (...p: number[]) => p.map((x, i) => ({ id: `g${i}`, pass: !!x }));
  it('Mo never says part of it is right when none of it is', () => {
    for (let i = 0; i < 6; i++) { expect(moOnResults(r(0, 0, 0), new Set(), true).text).not.toMatch(/part|some|close/i); expect(moOnResults(r(0, 0, 1), new Set(['g2']), true).text).not.toMatch(/part|some|close/i); }
    expect(moOnResults(r(1, 0), new Set(), true).text).toMatch(/one line|one, and/i);
  });
  it('the customer reacts to the worst of it, and only to a bang or a trip', () => {
    expect(momentOf([])).toBeNull();
    expect(momentOf([{ kind: 'mcb-trip', device: 'cu', way: 'W1', reason: 'overload', amps: 40 }])).toBe('trip');
    expect(momentOf([{ kind: 'bang', at: 'a.L', amps: 900 }, { kind: 'mcb-trip', device: 'cu', way: 'W1', reason: 'short-circuit', amps: 900 }])).toBe('bang');
  });
});
describe('opening view', () => {
  const small = { x0: 400, y0: 200, x1: 800, y1: 600 }, wide = { x0: 50, y0: 100, x1: 1150, y1: 600 }, phone = { w: 390, h: 560 };
  it('fills the screen with a small job', () => { const v = frameFor(small, phone, null); expect(v.k).toBeGreaterThan(0.85); expect(v.cx).toBe(600); });
  it('keeps cores finger sized on a phone, starting at the work', () => { const v = frameFor(wide, phone, { x: 200, y: 300 }); expect(v.k * 90).toBeGreaterThanOrEqual(44); expect(v.cx).toBeLessThan(500); });
  it('can still show the whole job', () => expect(frameFor(wide, phone, null, true).k * 1100).toBeLessThanOrEqual(390));
});
describe('board', () => {
  it.each(Object.keys(TERMINALS) as DeviceType[])('%s has a place for every terminal, inside its outline', type => {
    const s = spec(type), l = layoutOf(s);
    for (const t of terminalsOf(s)) { const p = l.terms[t.id]; expect(p, t.id).toBeTruthy(); expect(p.x).toBeGreaterThanOrEqual(l.x0); expect(p.x).toBeLessThanOrEqual(l.x1); }
  });
  it.each([1, 3, 8])('a board with %i ways lays out every way', n => { const s = spec('consumer-unit', { ways: Array.from({ length: n }, (_, i) => ({ id: `W${i}`, label: `${i}`, kind: 'mcb', rating: 6 })) }), l = layoutOf(s); for (const t of terminalsOf(s)) expect(l.terms[t.id], t.id).toBeTruthy(); });
  it.each(wiring.map(l => [l.id, l] as const))('%s: loose cores rest apart, on the board and clear of terminals', (_, level) => {
    const rest = [...restingPlaces(level).values()], m = buildModel(level, engine.createInstallation(level), restingPlaces(level));
    rest.forEach((p, i) => { expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(level.board.w); for (const q of rest.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(20); for (const t of m.terms) expect(Math.hypot(p.x - t.at.x, p.y - t.at.y)).toBeGreaterThan(18); });
  });
  it('undo restores wiring but not breakers', () => {
    const level = wiring.find(l => l.cables.some(c => c.ends.some(e => !e.locked)) && l.devices.some(d => d.props?.ways?.length) && Object.values(engine.createInstallation(l).landings).includes(null))!, a = engine.createInstallation(level), end = Object.keys(a.landings).find(k => !a.landings[k])!, cu = Object.values(a.devices).find(d => d.spec.props?.ways?.length)!, way = cu.spec.props!.ways![0].id;
    const term = `${cu.spec.id}.${way}.L`, b = setWay(landEnd(a, end, term), cu.spec.id, way, { on: true }), c = restoreWiring(b, a);
    expect(endAt(b, end)).toBe(term); expect(endAt(c, end)).toBeNull(); expect(c.devices[cu.spec.id].state.ways[way].on).toBe(true);
  });
  it('pulling one end of a free wire off removes it', () => { const i = addWire(engine.createInstallation(wiring[0]), { from: 'a.x', to: 'b.y', colour: 'brown', csa: 1.5 }); expect(Object.keys(landEnd(i, 'w1#1', null).wires)).toEqual([]); });
});
describe('paper tags', () => {
  it.each([1, 1.4])('never lie on top of each other, at size %d', scale => {
    for (const l of wiring) {
      const { tags } = tagPlaces(l, buildModel(l, engine.createInstallation(l), restingPlaces(l)), scale);
      tags.forEach((a, i) => tags.slice(i + 1).forEach(b => expect(Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < 30 * scale, `${l.id}: ${a.text} on ${b.text}`).toBe(false)));
    }
  });
});
describe('pictures', () => {
  it('every pin is on its drawing', () => { for (const [id, d] of Object.entries(DIAGRAMS)) for (const p of Object.keys(d.pins)) { const [x, y] = pinAt(d, p)!; expect(x > 0 && x < SIZE.w && y > 0 && y < SIZE.h, `${id}.${p}`).toBe(true); } });
  it('unknown drawings and pins fall back quietly', () => { expect(diagramFor('perpetual-motion')).toBeNull(); expect(pinAt(DIAGRAMS.socket, 'nope')).toBeNull(); });
  it('a hotspot nobody drew can still be found', () => {
    const base = { id: 't', kind: 'spot', scene: 'dodgy-kitchen', hazards: [{ id: 'never-drawn', title: 'Mystery', why: '', fix: '' }, { id: Object.keys(LIB['dodgy-kitchen'])[0], title: 'Real', why: '', fix: '' }], redHerrings: [] } as unknown as SpotLevel;
    expect(spotsFor(base).map(s => s.id)).toEqual(expect.arrayContaining(['never-drawn', base.hazards[1].id]));
  });
  it('draws a person from any description', () => { for (const l of ['', 'Seventies, orange headscarf, round glasses', '???', 'tall']) expect(parseLook(l, 'x')).toBeTruthy(); expect(parseLook('round glasses')).toEqual(parseLook('round glasses')); });
});
describe('tea break', () => {
  const q = (n: number) => ({ id: `q${n}`, topic: `t${n % 4}`, q: '?', options: ['a', 'b', 'RIGHT', 'c'], answer: 2, why: '' });
  it('deals six different questions and tracks the shuffled answer', () => { const r = deal(Array.from({ length: 20 }, (_, i) => q(i))); expect(new Set(r.map(x => x.id)).size).toBe(6); for (const x of r) expect(x.options[x.answer]).toBe('RIGHT'); expect(new Set(r.map(x => x.topic)).size).toBe(4); });
  it('copes with a short list', () => expect(deal([q(1)])).toHaveLength(1));
});
describe('reference sheets for level writers', () => {
  it('HOTSPOTS.md lists everything drawn', () => { const t = hotspots; for (const lib of Object.values(LIB)) for (const id of Object.keys(lib)) expect(t).toContain(`\`${id}\``); });
  it('PINS.md lists every pin', () => { const t = pinSheet; for (const [id, d] of Object.entries(DIAGRAMS)) { const part = t.split(`## ${id}\n`)[1]?.split('\n## ')[0] ?? ''; for (const p of Object.keys(d.pins)) expect(part, id).toContain(`\`${p}\``); } });
});
