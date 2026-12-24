import { describe, expect, it } from 'vitest';
import type { Installation, WireColour, Csa } from '../../shared/types';
import { TERMINALS, terminalsOf } from '../../shared/devices';
import { engine } from '../engine';
import { addWire, energised, setDevice, setWay } from '../board/edit';
import { layoutOf } from '../board/layout';
import { BENCH, benchLevel, bin, BIN, clearSpot, FIXED, move, newId, pack, place, STARTERS, tweak, unpack } from '../shed/bench';
import { DARES } from '../shed/dares';

const starter = (id: string): Installation => { const t = STARTERS.find(x => x.id === id)!; return engine.createInstallation(benchLevel(t.devices, t.wires)); };
const add = (i: Installation, partId: string, props = {}) => { const p = BIN.find(b => b.id === partId)!, id = newId(i, partId); return { inst: place(i, { ...p.spec, id, x: 1500, y: 800, props: { ...p.spec.props, ...props } }), id }; };
const wire = (i: Installation, a: string, b: string, colour: WireColour = 'brown', csa: Csa = 2.5) => addWire(i, { from: a, to: b, colour, csa });
const live = (i: Installation) => {
  for (const { spec } of Object.values(i.devices)) {
    i = setDevice(i, spec.id, { on: true });
    for (const w of spec.props?.ways ?? []) i = setWay(i, spec.id, w.id, { on: true });
  }
  return engine.solve(i);
};
const met = (id: string, i: Installation) => DARES.find(d => d.id === id)!.met(live(i));

describe('the Shed', () => {
  it('stocks every type of device', () => expect([...new Set(BIN.map(p => p.spec.type))].sort()).toEqual([...new Set([...Object.keys(TERMINALS), 'consumer-unit'])].sort()));
  it.each(STARTERS.filter(s => s.wires.length).map(s => [s.id, s] as const))('starter "%s" only uses real terminals', (_, s) => {
    const terms = new Set(s.devices.flatMap(d => terminalsOf(d).map(t => `${d.id}.${t.id}`)));
    for (const w of s.wires) expect([w.from, w.to].filter(t => !terms.has(t))).toEqual([]);
  });
  it('the two mains starters work first time', () => {
    expect(live(starter('socket')).devices.socket1.working).toBe(true);
    expect(live(starter('light')).devices.rose1.working).toBe(true);
    expect(live(starter('socket')).events).toEqual([]);
  });
  it('a plug feeds whatever is wired to it, once it is pushed in', () => {
    let { inst, id } = add(starter('empty'), 'plug'); const l = add(inst, 'light'); inst = wire(wire(l.inst, `${id}.L`, `${l.id}.L`), `${id}.N`, `${l.id}.N`, 'blue');
    expect(engine.solve(inst).devices[l.id].working).toBe(false); expect(engine.solve(energised(inst)).devices[l.id].working).toBe(true);
  });
  it('finds clear space and keeps parts on the bench', () => {
    const i = starter('socket'), spec = { ...BIN.find(b => b.id === 'sw1')!.spec, id: 'n' }, at = clearSpot(i, spec, { x: 620, y: 560 }), l = layoutOf({ ...spec, ...at }), cu = i.devices.board1.spec, c = layoutOf(cu);
    const apart = at.x + l.x0 > cu.x + c.x1 || at.x + l.x1 < cu.x + c.x0 || at.y + l.y0 > cu.y + c.y1 || at.y + l.y1 < cu.y + c.y0;
    expect(apart).toBe(true);
    const far = move(i, 'board1', { x: 99999, y: -500 }).devices.board1.spec;
    expect(far.x).toBeLessThan(BENCH.w); expect(far.y).toBeGreaterThan(0);
  });
  it('binning a part takes its wires with it', () => { const i = bin(starter('socket'), 'socket1'); expect(Object.values(i.wires).some(w => `${w.from} ${w.to}`.includes('socket1'))).toBe(false); expect(Object.keys(i.wires)).toHaveLength(3); });
  it('saves and loads, and shrugs off rubbish', () => {
    const i = starter('light'), j = unpack(pack(i))!;
    expect(Object.keys(j.devices)).toEqual(Object.keys(i.devices)); expect(j.wires).toEqual(i.wires);
    expect(unpack('{oops')).toBeNull(); expect(unpack(null)).toBeNull();
    expect(Object.keys(unpack('{"devices":[{"id":"a","type":"flux-capacitor","x":1,"y":1},{"id":"b","type":"met","x":1,"y":1}],"wires":[{"id":"w","from":"a.L","to":"b.E"}]}')!.devices)).toEqual(['b']);
  });
});

describe('every dare can be done', () => {
  const base = starter('socket');
  it('works', () => expect(met('works', base)).toBe(true));
  it('bang', () => expect(met('bang', wire(base, 'board1.W1.L', 'board1.W1.N'))).toBe(true));
  it('over', () => { let { inst, id } = add(base, 'appliance', { load: FIXED.find(l => l.name === 'Shower') }); inst = wire(wire(wire(inst, 'board1.W3.L', `${id}.L`), 'board1.W3.N', `${id}.N`, 'blue'), 'board1.W3.E', `${id}.E`, 'green-yellow'); expect(met('over', inst)).toBe(true); });
  it('fuse', () => {
    let { inst, id } = add(base, 'fcu'); const f = id; ({ inst, id } = add(inst, 'appliance', { load: FIXED.find(l => l.name === 'Oven') }));
    inst = wire(wire(wire(wire(inst, 'board1.W2.L', `${f}.IN.L`), 'board1.W2.N', `${f}.IN.N`, 'blue'), `${f}.OUT.L`, `${id}.L`), `${f}.OUT.N`, `${id}.N`, 'blue');
    expect(met('fuse', inst)).toBe(true);
  });
  it('dim', () => { const i = starter('bench'); expect(met('dim', wire(wire(wire(i, 'knife1.B', 'bulb1.A'), 'bulb1.B', 'bulb2.A'), 'bulb2.B', 'battery1.-'))).toBe(true); });
  it('rcd', () => { let { inst, id } = add(base, 'light'); inst = wire(wire(inst, 'board1.W1.L', `${id}.L`), 'board1.W1.E', `${id}.N`, 'blue'); expect(met('rcd', inst)).toBe(true); });
  it('case', () => { const load = base.devices.socket1.spec.props!.load!, i = tweak(base, 'socket1', { load: { ...load, caseFault: true } }), wires = { ...i.wires }; for (const [k, w] of Object.entries(wires)) if (w.to === 'socket1.E') delete wires[k]; expect(met('case', { ...i, wires })).toBe(true); });
  it('hot', () => { let { inst, id } = add(tweak(base, 'socket1', { load: undefined }), 'appliance', { load: FIXED.find(l => l.name === 'Hob') }); inst = wire(wire(wire(inst, 'board1.W2.L', `${id}.L`, 'brown', 1), 'board1.W2.N', `${id}.N`, 'blue', 1), 'board1.W2.E', `${id}.E`, 'green-yellow', 1); expect(met('hot', inst)).toBe(true); });
});
