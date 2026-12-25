import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Instrument, WiringLevel } from '../../shared/types';
import { engine } from '../engine';
import { boss, hasUpgrade, reducedMotion } from '../state/game';
import { board, tipNow, useBoard } from '../board/boardStore';
import { toolFor } from '../board/edit';
import { MO_ASK } from '../board/moSays';
import { Whole } from '../board/Board';
import { rig } from '../board/camera';
import { clearView } from '../board/clear';
import { WIRE } from '../board/bits';
import { ProvingArt, SnipsShape } from '../board/tools';
import { sound } from '../audio/sound';
import { Portrait } from '../portraits/Portrait';
import { person } from './Chat';
import { Flow, Hand, Lever, Lock, Point, Redo, Reset, Tick, Undo } from '../common/icons';
import { isPhone } from '../phone/phone';
import { isolationNow } from './isolationNow';
import { STEP, wantsIsolation } from './isolationTalk';

export function MoBubble() {
  const s = useBoard(), { said, level, coach, quiet, guide, log, ask, phase, shocks, toast } = s, step = useMemo(() => tipNow({ level, log, coach, quiet, guide }), [level, log, coach, quiet, guide]), hushed = !step && !!level.coach?.[coach] && !said && !ask && phase !== 'sequence' && phase !== 'results';
  const show = ask ? { text: MO_ASK, mood: 'worried' as const } : phase === 'sequence' ? said : said ?? (step ? { text: step.text, mood: 'happy' as const } : null);
  const serious = said && shocks > 0 && said.mood === 'shocked' && said.text.startsWith('Stop.');
  return <>
    {show && <div className="mo" key={show.text} role="status"><div className="face"><Portrait who={boss} mood={show.mood} /></div><div className={`bubble${serious ? ' serious' : ''}`} data-ui>{show.text}
      {ask ? <div className="row"><button className="btn small go" onClick={() => board.stay()}>Leave it locked</button><button className="btn small ghost" onClick={() => void board.powerOn(true)}>Switch on anyway</button></div> : said ? phase !== 'sequence' && <div className="row"><button className="btn small" onClick={() => board.hush()}>Got it</button></div> : step && <div className="row">{step.until === 'tap' && <button className="btn small go" onClick={() => board.coachNext()}>Next</button>}<button className="btn small ghost" onClick={() => board.coachSkip()}>I’ve got this</button></div>}
    </div></div>}
    {hushed && <button className="moask" data-ui onClick={() => board.coachAsk()}><span className="face"><Portrait who={boss} mood="happy" /></span>Ask Mo</button>}
    {toast && <div className="toast" key={toast.n} role="status">{toast.text}</div>}
  </>;
}
/** The customer, bottom left, for one line. */
export function Guest() {
  const g = useBoard(s => s.guest); if (!g) return null; const p = person(g.who);
  return <div className="guest" key={g.text} role="status"><div className="face"><Portrait who={p} mood={g.mood ?? 'shocked'} /></div><div className="bubble"><b>{p.name}</b>{g.text}</div></div>;
}
/** After a bang, somebody over the road comes to the window. */
export function Neighbour() {
  const n = useBoard(s => s.peek), bangs = useBoard(s => s.bangs); if (!n) return null; const cat = bangs % 3 === 0;
  return <div className="nosy" key={n} aria-hidden="true"><svg viewBox="0 0 150 170"><rect x={4} y={4} width={142} height={146} rx={8} fill="#e8ecf5" stroke="#0a1228" strokeWidth="5" /><rect x={16} y={16} width={118} height={122} fill="#ffd986" stroke="#0a1228" strokeWidth="3" />
    <clipPath id="pane"><rect x={16} y={16} width={118} height={122} /></clipPath><g clipPath="url(#pane)"><g className="nosyhead">{cat
      ? <g><path d="M42 140V78L50 56 64 72H86L100 56 108 78V140Z" fill="#2c3350" stroke="#0a1228" strokeWidth="3" strokeLinejoin="round" /><path d="M72 104h6l-3 4z" fill="#ff8f87" /><path d="M50 106l-16-3M50 110l-16 4M100 106l16-3M100 110l16 4" stroke="#0a1228" strokeWidth="2" /></g>
      : <g><path d="M30 140Q34 112 75 112T120 140Z" fill={bangs % 2 ? '#c0392b' : '#3d7f6b'} stroke="#0a1228" strokeWidth="3" /><ellipse cx={75} cy={88} rx={29} ry={32} fill={bangs % 2 ? '#a4683f' : '#f0c4a0'} stroke="#0a1228" strokeWidth="3" />{bangs % 2 ? <path d="M44 76Q46 44 78 44 110 46 122 82L108 78Q98 66 75 66T44 76Z" fill="#7aa7e0" stroke="#0a1228" strokeWidth="3" strokeLinejoin="round" /> : <g fill="#d9a441" stroke="#0a1228" strokeWidth="2.5">{[[48, 66], [62, 54], [80, 52], [96, 60], [104, 76]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={11} />)}</g>}<ellipse cx={75} cy={108} rx={6} ry={5} fill="#5c2230" /></g>}
      <g fill={cat ? '#f5ea0a' : '#fff'} stroke="#0a1228" strokeWidth="2.5"><circle cx={63} cy={88} r={9} /><circle cx={87} cy={88} r={9} /></g><g className="nosyeyes" fill="#0a1228"><circle cx={63} cy={89} r={4.5} /><circle cx={87} cy={89} r={4.5} /></g></g></g>
    <path className="nosyl" d="M16 16H76Q70 80 76 138H16Z" fill="#b04a6a" stroke="#0a1228" strokeWidth="3" /><path className="nosyr" d="M134 16H74Q80 80 74 138H134Z" fill="#b04a6a" stroke="#0a1228" strokeWidth="3" /><path d="M8 14H142" stroke="#0a1228" strokeWidth="6" strokeLinecap="round" /><rect x={0} y={146} width={150} height={16} rx={5} fill="#fff" stroke="#0a1228" strokeWidth="4" /></svg></div>;
}
const Reel = ({ c }: { c: string }) => <svg viewBox="0 0 34 30" aria-hidden="true"><rect x="8" y="6" width="18" height="18" fill={c} stroke="#0a1228" strokeWidth="1.500" /><path d="M8 11h18M8 15.500h18M8 20h18" stroke="#fff" strokeWidth="1.500" opacity=".45" /><rect x="4" y="2" width="6" height="26" rx="3" fill="#e8ecf3" stroke="#0a1228" strokeWidth="1.500" /><rect x="24" y="2" width="6" height="26" rx="3" fill="#e8ecf3" stroke="#0a1228" strokeWidth="1.500" /></svg>;
const Tube = ({ c, s }: { c: string; s?: string }) => <svg viewBox="0 0 34 30" aria-hidden="true"><path d="M2 15h30" stroke="#e8ecf3" strokeWidth="5" strokeLinecap="round" /><rect x="7" y="7" width="20" height="16" rx="4" fill={c} stroke="#0a1228" strokeWidth="1.500" />{s && <rect x="7" y="12.500" width="20" height="5" fill={s} />}</svg>;
const SnipsArt = () => <svg viewBox="-1 -3 36 36" aria-hidden="true"><SnipsShape /></svg>;
export const TOOL_NAMES: Record<Instrument, string> = { 'voltage-indicator': 'Voltage', 'continuity': 'Continuity', 'insulation': 'Insulation', 'clamp': 'Clamp', 'socket-tester': 'Socket tester', 'proving-unit': 'Proving unit' };
const Gauge = ({ k }: { k: Instrument }) => <svg viewBox="0 0 34 30" aria-hidden="true"><rect x="8" y="2" width="18" height="26" rx="4" fill={k === 'voltage-indicator' ? '#dc3127' : '#f5ea0a'} stroke="#0a1228" strokeWidth="1.500" /><rect x="11" y="5" width="12" height="8" rx="1.500" fill="#cfd8c6" stroke="#0a1228" /><text x="17" y="24" fontSize="10" fontWeight="800" textAnchor="middle" fill="#0a1228">{({ 'voltage-indicator': 'V', continuity: 'Ω', insulation: 'MΩ', clamp: 'A', 'socket-tester': '3P', 'proving-unit': '✓' } as const)[k]}</text></svg>;

export function Tools({ sandbox }: { sandbox?: boolean }) {
  const { level, tool, instrument, powered, phase, flow, inst, told, log, coach, quiet, guide } = useBoard(), asked = useMemo(() => guide ? guide.tool ?? toolFor(guide.until) : toolFor(tipNow({ level, log, coach, quiet, guide })?.until), [level, log, coach, quiet, guide]);
  const reels = level.wirePalette ?? [], sleeves = level.sleevePalette ?? [], ins = (level.instruments ?? []).filter(i => i !== 'proving-unit'), live = !!level.startsLive, off = phase === 'sequence' || (powered && !live);
  const T = ({ on, name, pick, children, dis, tip, nudge, first }: { on: boolean; name: string; pick: () => void; children: React.ReactNode; dis?: boolean; tip?: string; nudge?: boolean; first?: boolean }) => <button data-name={name} className={`tool${nudge || ((more || guide) && name === asked && name !== 'Hand' && !on) ? ' beckon' : ''}${name === 'Show current' ? ' showflow' : ''}${first ? ' firston' : ''}`} title={tip} aria-pressed={on} disabled={dis} onClick={pick}>{children}{name}</button>;
  const lockable = level.instruments?.length && Object.values(inst.devices).some(d => d.spec.type === 'consumer-unit');
  // More tools than room: fade the end that has more, so it's plain there's something to slide to.
  const strip = useRef<HTMLDivElement>(null), [more, setMore] = useState('');
  const look = () => { const e = strip.current; if (e) setMore(`${e.scrollLeft > 4 ? ' moreleft' : ''}${e.scrollLeft + e.clientWidth < e.scrollWidth - 4 ? ' moreright' : ''}${e.scrollTop + e.clientHeight < e.scrollHeight - 4 ? ' morebelow' : ''}`); };
  useEffect(() => { look(); const ro = new ResizeObserver(look); ro.observe(strip.current!); return () => ro.disconnect(); }, [level, powered, phase]);
  // Power on: the one tool that matters now is at the front on a phone, so slide back to it. Jobs that start live keep the tester and padlock up front instead.
  useEffect(() => { if (powered && phase !== 'sequence') strip.current?.scrollTo({ left: 0, top: 0 }); }, [powered, phase]);
  // What Mo asks for may be past the end of the strip. Slide to it.
  useEffect(() => { const e = strip.current, b = asked && phase !== 'sequence' ? e?.querySelector<HTMLElement>(`[data-name="${asked}"]`) : null; if (!e || !b) return; const s = e.getBoundingClientRect(), r = b.getBoundingClientRect(), gap = 48; if (r.left < s.left + 4 || r.right > s.right - 4) e.scrollTo({ left: Math.max(0, e.scrollLeft + (r.left < s.left + 4 ? r.left - s.left - gap : r.right - s.right + gap)), behavior: reducedMotion() ? 'auto' : 'smooth' }); }, [asked, phase, level]);
  return <div ref={strip} onScroll={look} className={`tools${sandbox ? ' many' : ''}${more}`} role="toolbar" aria-label="Tools">
    <T on={tool.t === 'hand' && !instrument} name="Hand" dis={off} pick={() => { board.setTool({ t: 'hand' }); board.instrument(null); }}><Hand /></T>
    <T on={tool.t === 'snips' && !instrument} name="Snips" dis={off} tip="Click a wire to cut it, or swipe across a few. With the hand, right-click cuts too." pick={() => { board.instrument(null); board.setTool({ t: 'snips' }); }}><SnipsArt /></T>
    {reels.map((r, i) => <T key={i} dis={off} on={tool.t === 'reel' && tool.i === i && !instrument} name={`${r.max ? `${Math.max(0, r.max - board.used(i))} ` : ''}${WIRE[r.colour].name === 'green and yellow' ? 'G/Y' : WIRE[r.colour].name}`} pick={() => { board.instrument(null); board.setTool({ t: 'reel', i }); }}><Reel c={WIRE[r.colour].base} /></T>)}
    {sleeves.map(c => <T key={c} dis={off} on={tool.t === 'sleeve' && tool.colour === c && !instrument} name={`${c === 'green-yellow' ? 'G/Y' : WIRE[c].name} sleeve`} pick={() => { board.instrument(null); board.setTool({ t: 'sleeve', colour: c }); }}><Tube c={WIRE[c].base} s={WIRE[c].stripe} /></T>)}
    {ins.length > 0 && <span className="sep" />}
    {ins.map(i => <T key={i} dis={phase === 'sequence'} on={instrument === i} name={TOOL_NAMES[i]} pick={() => { if (tool.t !== 'hand') board.setTool({ t: 'hand' }); board.instrument(instrument === i ? null : i); }}><Gauge k={i} /></T>)}
    {lockable ? <T on={tool.t === 'lock'} name="Padlock" dis={phase === 'sequence'} pick={() => { board.instrument(null); board.setTool(tool.t === 'lock' ? { t: 'hand' } : { t: 'lock' }); }}><Lock /></T> : null}
    {level.faults?.length || level.callOut ? <T on={tool.t === 'accuse'} name="That’s it!" nudge={!level.callOut && told.has('point') && !log.some(a => a.t === 'accuse')} dis={phase === 'sequence'} pick={() => { board.instrument(null); board.setTool(tool.t === 'accuse' ? { t: 'hand' } : { t: 'accuse' }); if (tool.t !== 'accuse') board.toast(level.callOut ? 'Now tap the one you blame. A cable, a switch, anything on the list.' : 'Now tap the cable, or the thing, you think is bad.'); }}><Point /></T> : null}
    {/* On a call-out it would draw the fault for you. */}
    {powered && phase !== 'sequence' && !level.callOut && <T on={flow} name="Show current" first={!live} pick={() => board.toggleFlow()}><Flow /></T>}
  </div>;
}
export function EditButtons({ phone }: { phone?: boolean }) {
  const { undo, redo, phase, powered, level, animating } = useBoard(), off = phase === 'sequence' || animating || (powered && !level.startsLive), [sure, setSure] = useState(false);
  useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(false), 2600); return () => clearTimeout(t); }, [sure]);
  return <div className="traybtns"><button className="icon" aria-label="Undo" disabled={off || !undo.length} style={{ opacity: off || !undo.length ? 0.4 : 1 }} onClick={() => board.undo()}><Undo /></button><button className="icon" aria-label="Redo" disabled={off || !redo.length} style={{ opacity: off || !redo.length ? 0.4 : 1 }} onClick={() => board.redo()}><Redo /></button>
    {phone ? <button className="icon" aria-label="See the whole job" onClick={() => { sound.tick(); rig.now?.overview(); }}><Whole /></button> : level.callOut ? null : sure ? <button className="btn small go" autoFocus onClick={() => { setSure(false); board.reset(); }}>Strip it all out?</button> : <button className="icon" aria-label="Start this job again" onClick={() => setSure(true)}><Reset /></button>}</div>;
}
export function PowerButton() {
  const { powered, phase, animating, level, inst, guide } = useBoard(), bench = !Object.values(inst.devices).some(({ spec: d }) => d.type === 'consumer-unit' || d.type === 'supply'), plug = bench && Object.values(inst.devices).some(({ spec: d }) => d.type === 'plug-13a'), on = powered && (!level.startsLive || phase === 'results' || phase === 'sequence');
  return <button className={`power${on ? ' off' : ''}${guide?.tool === 'power' ? ' beckon' : ''}`} disabled={phase === 'sequence' || animating} onClick={() => (on ? board.powerOff() : void board.powerOn())}><Lever on={on} />{on ? (level.startsLive ? 'Back to it' : plug ? 'Pull it out' : 'Switch off') : level.callOut ? 'Switch it on' : level.startsLive ? 'Switch on, test' : plug ? 'Plug it in' : bench ? 'Connect it' : 'Power on'}</button>;
}
const ISO: Record<string, string> = { off: 'Switch the circuit off', lock: 'Padlock and tag it', 'prove-before': 'Prove the tester works', 'dead-ln': 'Test live to neutral', 'dead-le': 'Test live to earth', 'dead-ne': 'Test neutral to earth', 'prove-after': 'Prove the tester again' };
export function Isolation() {
  const { level, log } = useBoard(); if (!wantsIsolation(level)) return null;
  const { report: r, again } = isolationNow(level, log);
  return <div className="iso"><b>{again && !r.complete ? 'It’s been switched on since. Isolate it again before you touch it.' : 'Safe isolation'}</b><ol>{r.steps.map(s => <li key={s.id} className={s.done ? 'done' : ''}><i>{s.done ? '✓' : ''}</i>{ISO[s.id]}</li>)}</ol></div>;
}
/** On a big screen the meter goes to whichever corner covers the fewest terminals, and stays there while it's out. */
function useCorner(instrument: Instrument | null, level: WiringLevel) {
  const [corner, setCorner] = useState('');
  useLayoutEffect(() => {
    const r = rig.now, side = isPhone(); if (!instrument || !r || (side ? r.size().w < r.size().h : r.size().w < 700)) { setCorner(''); return; }
    const { w, h } = r.size(), v = r.view(), at = r.model().terms.map(t => ({ x: (t.at.x - v.cx) * v.k + w / 2, y: (t.at.y - v.cy) * v.k + h / 2 })), W = side ? 250 : 292, iso = instrument === 'voltage-indicator', H = side ? (iso ? 262 : 212) : 300;
    const spots: Array<[string, number, number]> = [['', w - W, 0], ['low', w - W - (side ? 0 : 54), h - H], ['left low', 0, h - H], ['left', 0, 0]];
    // On a big screen the board makes room for the tester, so take the corner that needs the smallest move.
    const all = r.model().terms.filter(t => level.devices.find(d => d.id === t.ref.split('.')[0])?.type !== 'supply').map(t => t.at);
    const shift = (x: number, y: number) => { if (side) return 0; const c = clearView(v, all, { w, h }, [{ x, y, w: W, h: H }], level.board, Math.max(0.3, v.k * 0.8), 18); return c ? (1 - c.k / v.k) * 100 + Math.hypot(c.cx - v.cx, c.cy - v.cy) / 1000 : 100; };
    setCorner(spots.map(([name, x, y], i) => ({ name, n: shift(x, y) + at.filter(p => p.x > x && p.x < x + W && p.y > y && p.y < y + H).length + i * 0.1 + (name === 'left' ? 0.9 : 0) })).reduce((a, b) => (b.n < a.n ? b : a)).name);
  }, [instrument]);
  return corner;
}
const ProvingUnit = () => <svg className="punit" viewBox="0 0 220 104" aria-hidden="true"><ProvingArt probes /></svg>;
export function Tester() {
  const { instrument, reading, proved, probes, powered, note, level, log } = useBoard(), corner = useCorner(instrument, level);
  const iso = useMemo(() => { const r = instrument === 'voltage-indicator' && wantsIsolation(level) ? isolationNow(level, log).report : null; return level.callOut && !r?.steps.find(x => x.id === 'off')?.done ? null : r; }, [instrument, level, log]); if (!instrument) return null;
  const next = iso?.steps.find(x => !x.done)?.id, prove = next === 'prove-before' || next === 'prove-after';
  const single = instrument === 'clamp' || instrument === 'socket-tester', leds = proved ? [true, true, true, true, true] : reading?.lamps ?? (instrument === 'voltage-indicator' ? [false, false, false, false, false] : instrument === 'socket-tester' ? [false, false, false] : null);
  const need = single ? (instrument === 'clamp' ? 'Tap a wire or cable, or drag the clamp on.' : 'Tap a socket to plug it in.') : !probes.a && !probes.b ? iso?.complete ? 'Put the tester away, then start work.' : 'Tap a terminal, or drag a probe to it.' : 'Now the other probe.';
  return <div className={`tester ${corner}${iso ? ' isolating' : ''}`} data-ui>
    {leds && <div className="leds" aria-hidden="true">{leds.map((on, i) => <span key={i}><i className={on ? 'on' : ''} />{leds.length === 5 ? [12, 24, 50, 120, 230][i] : ['L-N', 'L-E', 'N-E'][i]}</span>)}</div>}
    <div className="lcd" aria-live="polite">{proved ? '230 V' : reading?.display ?? '- - -'}</div>{proved ? <><ProvingUnit /><p className="proving">230 V from the proving unit, a little battery box. Not from the house.</p></> : <p>{note ?? reading?.meaning ?? need}</p>}
    <div className="row">{instrument === 'voltage-indicator' && <button className={`btn small${prove && !proved ? ' dark' : ''}`} onClick={() => board.prove()}>Prove it</button>}<button className={`btn small${prove && !proved ? '' : ' dark'}`} onClick={() => board.instrument(null)}>Put away</button></div>
    {iso && !proved && (iso.complete ? <div className="provendead" role="status"><Tick />Proved dead and safe</div> : <ol className="isosteps" aria-label="Safe isolation">{iso.steps.map(x => <li key={x.id} className={x.done ? 'done' : ''} aria-current={x.id === next ? 'step' : undefined}><i>{x.done ? '✓' : ''}</i>{STEP[x.id]}{x.done && <span className="sr"> done</span>}</li>)}</ol>)}
    {!powered && instrument === 'voltage-indicator' && <span className="sr">The power is off.</span>}
  </div>;
}
export function JobSheet({ open, close, finish, phone }: { phone?: boolean; open: boolean; close: () => void; finish: () => void }) {
  const { level, log, results, shown, phase, hints, showedMe, animating, danger } = useBoard(), [sure, setSure] = useState(false), [strip, setStrip] = useState(false), [why, setWhy] = useState<string[]>([]);
  useEffect(() => setWhy([]), [results]);
  const opt = new Set(level.goals.filter(g => g.optional).map(g => g.id)), done = phase === 'results' && results && shown >= results.length, ok = done && results.every(r => r.pass || opt.has(r.id));
  // One thing at a time: only the first job not done yet explains itself, the rest wait to be asked.
  const seen = (results ?? []).slice(0, shown).filter(r => !r.pass), first = (seen.find(r => !opt.has(r.id)) ?? seen[0])?.id;
  const free = hasUpgrade('flask'), left = level.hints.length - hints;
  return <aside className="sheet" data-open={open} aria-label="Job sheet">
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><h2>Job sheet</h2><button className="btn small sheetchip" onClick={close}>Close</button></div><p className="learn">{level.learn}</p>
    <ul className="goals">{level.goals.map((g, i) => { const r = results && i < shown ? results.find(x => x.id === g.id) : null; return <li key={g.id} className={r ? (r.pass ? 'pass' : 'fail') : ''}><span className="box">{r && (r.pass ? <Tick /> : <i className="notyet" />)}</span><div>{g.text}{g.optional && <em> (neat extra)</em>}{r?.pass && <span className="sr"> Passed</span>}{r && !r.pass && <span className="yet"><b className={g.kind === 'safe' && danger ? 'grave' : undefined}>{g.kind === 'safe' && danger ? 'Dangerous' : 'Not yet'}</b>{g.id !== first && !why.includes(g.id) && <button onClick={() => { sound.tick(); setWhy([...why, g.id]); if (r.at) board.point(r.at); }}>Why?<span className="sr"> {g.text}</span></button>}</span>}{r && !r.pass && (g.id === first || why.includes(g.id)) && <p className="hint">{g.kind === 'isolated-first' && !log.some(a => a.t === 'touch') && engine.isolation(level, log).complete ? 'It’s safely dead, well done. Now switch off again and do the work.' : r.hint ?? g.hint}</p>}</div></li>; })}</ul>
    {done && <div className="actions">{ok && <button className="btn go" autoFocus onClick={finish}>Finish the job</button>}<button className="btn" onClick={() => { close(); board.powerOff(); }}>{ok ? 'Tidy it up some more' : level.startsLive ? 'Back to it' : 'Switch off and fix it'}</button></div>}
    <Isolation />
    {phase !== 'sequence' && !ok && <div className="hints"><h3>Stuck?</h3>{level.hints.slice(0, hints).map((h, i) => <p key={i} className="note">{h}</p>)}
      {left > 0 && <button className="btn" onClick={() => board.hint()}>{hints ? 'Another hint' : 'Ask for a hint'}</button>}{hints === 0 && <p className="learn" style={{ margin: 0 }}>{free ? 'First one’s free: the flask keeps Mo sweet.' : 'A hint costs a star and a couple of quid.'}</p>}
      {(left <= 0 || sure) && !showedMe && <button className="btn" disabled={animating} onClick={() => { close(); void board.showMe(); }}>Show me, Mo</button>}{left > 0 && !sure && !showedMe && <button className="btn ghost small" onClick={() => setSure(true)}>Just show me</button>}</div>}
    {phone && <button className="btn small ghost" style={{ marginTop: 18, minHeight: 44 }} onClick={() => { if (!strip) { setStrip(true); return; } setStrip(false); close(); board.reset(); }}>{strip ? 'Sure? Strip it all out' : 'Start this job again'}</button>}
  </aside>;
}
