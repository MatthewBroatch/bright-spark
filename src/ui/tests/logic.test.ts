import { describe, expect, it } from 'vitest';
import hotspots from '../scenes/HOTSPOTS.md?raw';
import pinSheet from '../codex/PINS.md?raw';
import { content } from '../../content';
import { TERMINALS, terminalsOf } from '../../shared/devices';
import type { DeviceSpec, DeviceType, SpotLevel, WiringLevel } from '../../shared/types';
import { diagramFor, DIAGRAMS, pinAt, SIZE } from '../codex/diagrams';
import { engine } from '../engine';
import { endAt, landEnd, restoreWiring, setWay, addWire } from '../board/edit';
import { layoutOf } from '../board/layout';
import { buildModel, restingPlaces } from '../board/model';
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
  it('stars go in order, and any safe finish pays', () => {
    expect([starsFor({ requiredPass: false, clean: true, optionalPass: true }), starsFor({ requiredPass: true, clean: false, optionalPass: true }), starsFor({ requiredPass: true, clean: true, optionalPass: false }), starsFor({ requiredPass: true, clean: true, optionalPass: true })]).toEqual([0, 1, 2, 3]);
    expect(payFor(100, 0)).toBe(0); expect(payFor(100, 3)).toBe(100); expect(payFor(5, 1, 4)).toBeGreaterThan(0);
  });
  it('opens one job at a time and keeps finished ones open', () => {
    const s = freshSave(), first = nextJob(content, s)!; expect(isOpen(content, s, first.id)).toBe(true);
    s.levels[first.id] = { stars: 1, paid: 1 }; expect(isOpen(content, s, first.id)).toBe(true); expect(nextJob(content, s)?.id).not.toBe(first.id);
  });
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
    const level = wiring.find(l => l.cables.length)!, a = engine.createInstallation(level), end = Object.keys(a.landings).find(k => !a.landings[k])!, cu = Object.values(a.devices).find(d => d.spec.props?.ways?.length)!, way = cu.spec.props!.ways![0].id;
    const term = `${cu.spec.id}.${way}.L`, b = setWay(landEnd(a, end, term), cu.spec.id, way, { on: true }), c = restoreWiring(b, a);
    expect(endAt(b, end)).toBe(term); expect(endAt(c, end)).toBeNull(); expect(c.devices[cu.spec.id].state.ways[way].on).toBe(true);
  });
  it('pulling one end of a free wire off removes it', () => { const i = addWire(engine.createInstallation(wiring[0]), { from: 'a.x', to: 'b.y', colour: 'brown', csa: 1.5 }); expect(Object.keys(landEnd(i, 'w1#1', null).wires)).toEqual([]); });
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
