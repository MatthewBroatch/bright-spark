import { useCallback, useEffect, useMemo, useState } from 'react';
import './shed.css';
import type { Csa, DeviceSpec, Installation } from '../../shared/types';
import { sound } from '../audio/sound';
import { Board } from '../board/Board';
import { board, useBoard } from '../board/boardStore';
import { DeviceArt } from '../board/devices';
import { layoutOf } from '../board/layout';
import { useGame } from '../state/game';
import { Bar } from '../common/ui';
import { Bin, Shed as ShedIcon, Tick } from '../common/icons';
import { EditButtons, MoBubble, PowerButton, Tester, Tools } from '../job/Hud';
import { DARES } from './dares';
import { benchLevel, bin, BIN, clearSpot, FIXED, LOADS, move, newId, pack, place, SIZES, STARTERS, tweak, unpack, type Part } from './bench';

const Thumb = ({ p }: { p: Part }) => { const spec = { ...p.spec, id: 'x', x: 0, y: 0 } as DeviceSpec, l = layoutOf(spec), y1 = spec.type === 'ceiling-rose' ? 270 : l.y1 + 8; return <svg viewBox={`${l.x0 - 8} ${l.y0 - 8} ${l.x1 - l.x0 + 16} ${y1 - l.y0 + 8}`} aria-hidden="true"><DeviceArt spec={{ ...spec, props: { ...spec.props, load: spec.type === 'appliance' ? spec.props?.load : undefined } }} state={{ on: false, ways: {}, blown: false, fuse: 13, ratings: {}, boardRcdTripped: false }} /></svg>; };

export function ShedScreen() {
  const s = useBoard(), go = useGame(g => g.go), patch = useGame(g => g.patch), [sel, setSel] = useState<string | null>(null), [open, setOpen] = useState(false), [csa, setCsa] = useState<Csa>(1.5), [done, setDone] = useState<Set<string>>(new Set()), [sure, setSure] = useState<string | null>(null), [setup, setSetup] = useState(0), ready = s.level.id === 'shed';
  const level = useMemo(() => benchLevel(), []);
  const load = useCallback((i: Installation) => { board.load(level, true, i); setSel(null); setSetup(n => n + 1); }, [level]);
  const starter = (id: string) => { const t = STARTERS.find(x => x.id === id)!; load(unpack(JSON.stringify({ devices: t.devices, wires: t.wires }))!); };
  useEffect(() => { const saved = unpack(useGame.getState().save.shed); if (saved && Object.keys(saved.devices).length) load(saved); else starter('socket'); return () => { keep(); board.unload(); }; }, []); // eslint-disable-line
  const keep = () => { const b = useBoard.getState(); if (b.level.id === 'shed') useGame.getState().patch({ shed: pack(b.inst) }); };
  // Save the bench a moment after it settles.
  useEffect(() => { if (!ready) return; const t = setTimeout(() => patch({ shed: pack(useBoard.getState().inst) }), 900); return () => clearTimeout(t); }, [s.inst.wires, s.inst.devices, ready]); // eslint-disable-line
  useEffect(() => { if (!s.sol || !ready) return; const hit = DARES.filter(d => !done.has(d.id) && d.met(s.sol!)); if (hit.length) { setDone(new Set([...done, ...hit.map(h => h.id)])); setTimeout(() => sound.tickGood(), 500); } }, [s.sol]); // eslint-disable-line
  if (!ready) return <div className="screen" />;
  const locked = s.powered || s.phase === 'sequence', d = sel ? s.inst.devices[sel] : undefined;
  const set = (i: Installation) => board.replace(i);
  const add = (p: Part) => {
    if (locked) { board.toast('Switch off before you change the bench.'); sound.tickBad(); return; }
    const i = useBoard.getState().inst, id = newId(i, p.id), at = clearSpot(i, { ...p.spec, id }, { x: 1000, y: 500 });
    sound.drop(); set(place(i, { ...p.spec, id, ...at })); setSel(id); setOpen(false);
  };
  const size = (v: Csa) => { setCsa(v); sound.tick(); board.replace(s.inst, { ...s.level, wirePalette: s.level.wirePalette!.map(w => ({ ...w, csa: v })) }); };
  const nudge = (x: number, y: number) => { if (d && sel) set(move(s.inst, sel, { x: d.spec.x + x * 40, y: d.spec.y + y * 40 })); };
  const options = d?.spec.type === 'appliance' ? FIXED : d?.spec.type === 'socket' ? LOADS : null, load1 = d?.spec.props?.load;
  return <div className="job shed">
    <Bar title="The Shed" sub="Any parts, any wiring. See what happens." onBack={() => go({ at: 'street' })}><button className="btn small sheetchip" aria-expanded={open} onClick={() => { sound.tick(); setOpen(!open); }}><ShedIcon /> Parts</button></Bar>
    <Board key={setup} onDeviceMove={(id, at) => { set(move(useBoard.getState().inst, id, at)); if (sel !== id) setSel(id); }} onDeviceTap={id => { setSel(id); if (id) sound.tick(); }} selectedDevice={sel}><MoBubble /><Tester />
      {d && !locked && !s.instrument && <div className="chosen" data-ui role="group" aria-label={`Selected: ${BIN.find(b => b.spec.type === d.spec.type)?.name ?? 'part'}`}>
        <b>{BIN.find(b => b.spec.type === d.spec.type && (b.spec.props?.gangs ?? 1) === (d.spec.props?.gangs ?? 1))?.name}</b>
        {options && <label><span className="sr">What’s on it</span><select value={load1?.name ?? ''} onChange={e => { const l = options.find(o => o.name === e.target.value); sound.relay(); set(tweak(s.inst, sel!, { load: l })); }}>{d.spec.type === 'socket' && <option value="">Nothing plugged in</option>}{options.map(o => <option key={o.name} value={o.name}>{o.name}, {o.watts >= 1000 ? `${o.watts / 1000} kW` : `${o.watts} W`}</option>)}</select></label>}
        {load1 && load1.classI !== false && <button className="btn small" aria-pressed={!!load1.caseFault} onClick={() => { sound.crackle(); set(tweak(s.inst, sel!, { load: { ...load1, caseFault: !load1.caseFault } })); }}>{load1.caseFault ? 'Mend it' : 'Break it inside'}</button>}
        <span className="nudge">{([['Left', -1, 0, 'M15 5l-7 7 7 7'], ['Up', 0, -1, 'M5 15l7-7 7 7'], ['Down', 0, 1, 'M5 9l7 7 7-7'], ['Right', 1, 0, 'M9 5l7 7-7 7']] as const).map(([n, x, y, p]) => <button key={n} aria-label={`Move ${n.toLowerCase()}`} onClick={() => nudge(x, y)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d={p} /></svg></button>)}</span>
        <button className="icon binit" aria-label="Bin it" onClick={() => { sound.snip(); set(bin(s.inst, sel!)); setSel(null); }}><Bin /></button></div>}
    </Board>
    <aside className="sheet" data-open={open} aria-label="Parts bin"><div style={{ display: 'flex', justifyContent: 'space-between' }}><h2>Parts bin</h2><button className="btn small sheetchip" onClick={() => setOpen(false)}>Close</button></div>
      {[...new Set(BIN.map(p => p.group))].map(g => <div key={g}><h3 className="bing">{g}</h3><div className="bin">{BIN.filter(p => p.group === g).map(p => <button key={p.id} onClick={() => add(p)}><Thumb p={p} />{p.name}</button>)}</div></div>)}
      <h3 className="bing">See if you can</h3><ul className="goals dares">{DARES.map(x => <li key={x.id} className={done.has(x.id) ? 'pass' : ''}><span className="box">{done.has(x.id) && <Tick />}</span><div>{x.text}{done.has(x.id) && <span className="sr"> Done</span>}</div></li>)}</ul>
      <h3 className="bing">Start from</h3><div className="starters">{STARTERS.map(t => <button key={t.id} className={`btn small${sure === t.id ? ' go' : ''}`} onClick={() => { if (locked) { board.toast('Switch off first.'); return; } if (sure !== t.id && Object.keys(s.inst.devices).length) { setSure(t.id); return; } setSure(null); starter(t.id); setOpen(false); sound.drop(); }}>{sure === t.id ? 'Clear the bench?' : t.name}</button>)}</div>
      {Object.keys(s.inst.devices).length > 0 && <><h3 className="bing">On the bench</h3><div className="starters">{Object.values(s.inst.devices).map(({ spec }) => <button key={spec.id} className="btn small ghost" aria-pressed={sel === spec.id} onClick={() => { setSel(spec.id); setOpen(false); sound.tick(); }}>{BIN.find(b => spec.id.startsWith(b.id))?.name ?? spec.type} {spec.id.match(/\d+$/)?.[0]}</button>)}</div></>}
    </aside>
    <div className="tray"><Tools sandbox /><label className="sizer"><span>Wire</span><select value={csa} disabled={locked} onChange={e => size(Number(e.target.value) as Csa)}>{SIZES.map(v => <option key={v} value={v}>{v} mm²</option>)}</select></label><EditButtons /><PowerButton /></div>
  </div>;
}
