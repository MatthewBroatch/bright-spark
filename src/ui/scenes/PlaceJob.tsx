import { useRef, useState, type PointerEvent as RPE } from 'react';
import './scenes.css';
import type { PlaceLevel } from '../../shared/types';
import { sound } from '../audio/sound';
import { boss, useGame } from '../state/game';
import { Portrait } from '../portraits/Portrait';
import { Bar } from '../common/ui';
import { wrapText } from '../board/bits';
import { Intro } from '../job/Intro';
import { Debrief } from '../job/Debrief';
import { BACK, ItemArt, STAGE, ZONES } from './zones';

const Art = ({ item }: { item: PlaceLevel['items'][number] }) => <svg viewBox="-75 -66 150 134" aria-hidden="true"><ItemArt art={item.art} name={item.label} /></svg>;

export function PlaceJob({ level }: { level: PlaceLevel }) {
  const go = useGame(g => g.go), [phase, setPhase] = useState<'chat' | 'work' | 'done'>(level.intro.length ? 'chat' : 'work');
  const [placed, setPlaced] = useState<Record<string, string>>({}), [sel, setSel] = useState<string | null>(null), [slips, setSlips] = useState<Record<string, number>>({}), [ghost, setGhost] = useState<{ id: string; x: number; y: number } | null>(null), [over, setOver] = useState<string | null>(null);
  const [say, setSay] = useState<{ text: string; mood: 'happy' | 'thinking' | 'proud'; n: number }>({ text: 'Drag each one to where it belongs. Or tap it, then tap the spot.', mood: 'happy', n: 0 });
  // Drawn in the scene's own order, whatever order the job lists them in: zone 0 sits inside zone 1 and has to be on top.
  const zones = ZONES[level.scene], scene = BACK[level.scene], order = Object.keys(zones), known = level.slots.filter(s => zones[s.id]).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)), extra = level.slots.filter(s => !zones[s.id]);
  const drag = useRef<{ id: string; x: number; y: number; on: boolean; pid: number } | null>(null), left = level.items.filter(i => !placed[i.id]), done = !left.length;
  const label = (id: string) => level.slots.find(s => s.id === id)?.label ?? id;
  const put = (id: string, slot: string) => {
    const it = level.items.find(i => i.id === id); if (!it || placed[id]) return;
    if (it.allowed.includes(slot)) { sound.nip(); setTimeout(() => sound.tickGood(), 120); setPlaced({ ...placed, [id]: slot }); setSel(null); setSay({ text: it.why, mood: 'proud', n: say.n + 1 }); }
    else { const n = (slips[id] ?? 0) + 1; sound.crackle(); setSlips({ ...slips, [id]: n }); setSel(id); setSay({ text: n > 1 ? `Still no. Here’s the thinking: ${it.why}` : `${it.label}: not there. ${level.scene === 'bathroom-zones' ? 'How wet could that spot get?' : 'Could someone work out that a cable runs there?'}`, mood: 'thinking', n: say.n + 1 }); }
  };
  const zoneAt = (x: number, y: number) => document.elementsFromPoint(x, y).map(e => (e as HTMLElement).closest?.('[data-slot]')?.getAttribute('data-slot')).find(Boolean) ?? null;
  const down = (e: RPE, id: string) => { if (placed[id]) return; drag.current = { id, x: e.clientX, y: e.clientY, on: false, pid: e.pointerId }; };
  const move = (e: RPE) => {
    const d = drag.current; if (!d || d.pid !== e.pointerId) return;
    // Sideways on a phone scrolls the tray; anything upwards picks the thing up.
    if (!d.on) { const dx = Math.abs(e.clientX - d.x), dy = Math.abs(e.clientY - d.y); if (Math.hypot(dx, dy) < 8 || (e.pointerType !== 'mouse' && dx > dy * 1.4 && getComputedStyle(e.currentTarget).touchAction !== 'none')) return; d.on = true; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* that finger has already gone */ } sound.pick(); setSel(d.id); }
    setGhost({ id: d.id, x: e.clientX, y: e.clientY }); setOver(zoneAt(e.clientX, e.clientY));
  };
  const up = (e: RPE) => { const d = drag.current; drag.current = null; setGhost(null); setOver(null); if (!d?.on || e.type === 'pointercancel') return; swallow.current = true; setTimeout(() => { swallow.current = false; }, 0); const z = zoneAt(e.clientX, e.clientY); if (z) put(d.id, z); else sound.drop(); };
  const swallow = useRef(false);
  const tapZone = (id: string) => { if (sel) put(sel, id); else { sound.tick(); setSay({ text: `${label(id)}. Pick something up first.`, mood: 'thinking', n: say.n + 1 }); } };
  const total = Object.values(slips).reduce((a, b) => a + b, 0), stars = total === 0 ? 3 : total <= 2 ? 2 : 1, count: Record<string, number> = {};
  const small = typeof innerWidth === 'number' && innerWidth < 600, fs = small ? 40 : 28;
  // Narrow zones can't fit their whole name on a phone: show "Zone 1" there, and say the rest when it's tapped.
  const zoneLines = (text: string, wrap: number) => small && wrap < 10 && text.includes(':') ? wrapText(text.split(':')[0], wrap - 3, 2) : wrapText(text, wrap, 4);
  const G = ghost && level.items.find(i => i.id === ghost.id);
  const Back = scene.back, Dims = scene.dims;
  return <div className="screen placejob"><Bar title={level.title} sub={level.address} onBack={() => go({ at: 'street' })} />
    <div className="stage"><div className="placewrap"><svg viewBox={`0 0 ${STAGE.w} ${STAGE.h}`} role="group" aria-label={level.learn}>
      <Back />
      {known.map(s => { const z = zones[s.id]; return <g key={s.id} data-slot={s.id} role="button" tabIndex={0} aria-label={s.label} className={`zone${over === s.id ? ' over' : ''}`} onClick={() => tapZone(s.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapZone(s.id); } }}>
        <path d={z.d} fill={z.fill} fillOpacity={z.o ?? .4} className="wash" /><path d={z.d} fill="none" stroke="#14203a" strokeWidth="3.500" strokeDasharray="12 9" className="edge" /></g>; })}
      <g pointerEvents="none"><Dims /></g>
      <g pointerEvents="none">{level.items.filter(i => placed[i.id] && zones[placed[i.id]]).map(i => { const z = zones[placed[i.id]], n = count[placed[i.id]] = (count[placed[i.id]] ?? -1) + 1; return <g key={i.id} transform={`translate(${z.at[0] + z.step[0] * n} ${z.at[1] + z.step[1] * n}) scale(.68)`}><g className="pinned"><ItemArt art={i.art} name={i.label} /></g></g>; })}</g>
      {/* The zone names are the lesson, so they go on last and nothing covers them. */}
      <g pointerEvents="none" aria-hidden="true">{known.map(s => { const z = zones[s.id]; return zoneLines(s.label, z.wrap).map((t, i) => <text key={s.id + i} x={z.label[0]} y={z.label[1] + i * fs * 1.04} fontSize={fs} fontWeight={800} textAnchor="middle" fill="#14203a" stroke="#fff" strokeWidth="7" paintOrder="stroke" strokeLinejoin="round">{t}</text>); })}</g>
    </svg></div>
      {extra.length > 0 && <div className="parts" style={{ paddingBottom: 0 }}>{extra.map(s => <button key={s.id} data-slot={s.id} className="btn small" onClick={() => tapZone(s.id)}>{s.label}{level.items.filter(i => placed[i.id] === s.id).map(i => ` ✓ ${i.label}`)}</button>)}</div>}
    </div>
    <div className="verdict" role="status"><div className="face"><Portrait who={boss} mood={say.mood} /></div><p key={say.n} className={say.mood === 'thinking' ? 'nope' : ''}>{say.text}</p>{done && <button className="btn go" autoFocus onClick={() => setPhase('done')}>Job done</button>}</div>
    {!done && <div className="parts" role="group" aria-label="Things to place">{left.map(i => <button key={i.id} className={`part${ghost?.id === i.id ? ' dragging' : ''}`} aria-pressed={sel === i.id} onPointerDown={e => down(e, i.id)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={() => { if (swallow.current) return; sound.pick(); setSel(sel === i.id ? null : i.id); }}><Art item={i} />{i.label}</button>)}</div>}
    {G && <div className="dragghost" style={{ left: ghost!.x, top: ghost!.y }}><Art item={G} /></div>}
    {phase === 'chat' && <Intro level={level} end="Let’s have a look" done={() => setPhase('work')} />}
    {phase === 'done' && <Debrief level={level} stars={stars as 1 | 2 | 3} hints={0} again={() => { setPlaced({}); setSlips({}); setSel(null); setPhase('work'); }} reasons={['Everything where it belongs', 'Two slips at most', 'Right first time, every time']} />}
  </div>;
}
