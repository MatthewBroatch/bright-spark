import { useEffect, useState } from 'react';
import type { Instrument } from '../../shared/types';
import { engine } from '../engine';
import { boss, hasUpgrade } from '../state/game';
import { board, useBoard } from '../board/boardStore';
import { WIRE } from '../board/bits';
import { Portrait } from '../portraits/Portrait';
import { Cross, Flow, Hand, Lever, Lock, Point, Redo, Reset, Tick, Undo } from '../common/icons';

export function MoBubble() {
  const { said, level, coach, phase, shocks, toast } = useBoard(), step = level.coach?.[coach], show = phase === 'sequence' ? said : said ?? (step ? { text: step.text, mood: 'happy' as const } : null);
  const serious = said && shocks > 0 && said.mood === 'shocked' && said.text.startsWith('Stop.');
  return <>
    {show && <div className="mo" key={show.text} role="status"><div className="face"><Portrait who={boss} mood={show.mood} /></div><div className={`bubble${serious ? ' serious' : ''}`} data-ui>{show.text}
      {said ? phase !== 'sequence' && <div className="row"><button className="btn small" onClick={() => board.hush()}>Got it</button></div> : step && <div className="row">{step.until === 'tap' && <button className="btn small go" onClick={() => board.coachNext()}>Next</button>}<button className="btn small ghost" onClick={() => board.coachSkip()}>I’ve got this</button></div>}
    </div></div>}
    {toast && <div className="toast" key={toast.n} role="status">{toast.text}</div>}
  </>;
}
const Reel = ({ c }: { c: string }) => <svg viewBox="0 0 34 30" aria-hidden="true"><rect x="8" y="6" width="18" height="18" fill={c} stroke="#0a1228" strokeWidth="1.500" /><path d="M8 11h18M8 15.500h18M8 20h18" stroke="#fff" strokeWidth="1.500" opacity=".45" /><rect x="4" y="2" width="6" height="26" rx="3" fill="#e8ecf3" stroke="#0a1228" strokeWidth="1.500" /><rect x="24" y="2" width="6" height="26" rx="3" fill="#e8ecf3" stroke="#0a1228" strokeWidth="1.500" /></svg>;
const Tube = ({ c, s }: { c: string; s?: string }) => <svg viewBox="0 0 34 30" aria-hidden="true"><path d="M2 15h30" stroke="#e8ecf3" strokeWidth="5" strokeLinecap="round" /><rect x="7" y="7" width="20" height="16" rx="4" fill={c} stroke="#0a1228" strokeWidth="1.500" />{s && <rect x="7" y="12.500" width="20" height="5" fill={s} />}</svg>;
export const TOOL_NAMES: Record<Instrument, string> = { 'voltage-indicator': 'Voltage', 'continuity': 'Continuity', 'insulation': 'Insulation', 'clamp': 'Clamp', 'socket-tester': 'Socket tester', 'proving-unit': 'Proving unit' };
const Gauge = ({ k }: { k: Instrument }) => <svg viewBox="0 0 34 30" aria-hidden="true"><rect x="8" y="2" width="18" height="26" rx="4" fill={k === 'voltage-indicator' ? '#dc3127' : '#f5ea0a'} stroke="#0a1228" strokeWidth="1.500" /><rect x="11" y="5" width="12" height="8" rx="1.500" fill="#cfd8c6" stroke="#0a1228" /><text x="17" y="24" fontSize="10" fontWeight="800" textAnchor="middle" fill="#0a1228">{({ 'voltage-indicator': 'V', continuity: 'Ω', insulation: 'MΩ', clamp: 'A', 'socket-tester': '3P', 'proving-unit': '✓' } as const)[k]}</text></svg>;

export function Tools({ sandbox }: { sandbox?: boolean }) {
  const { level, tool, instrument, powered, phase, flow, inst } = useBoard();
  const reels = level.wirePalette ?? [], sleeves = level.sleevePalette ?? [], ins = (level.instruments ?? []).filter(i => i !== 'proving-unit'), live = !!level.startsLive, off = phase === 'sequence' || (powered && !live);
  const T = ({ on, name, pick, children, dis }: { on: boolean; name: string; pick: () => void; children: React.ReactNode; dis?: boolean }) => <button className="tool" aria-pressed={on} disabled={dis} onClick={pick}>{children}{name}</button>;
  const lockable = level.instruments?.length && Object.values(inst.devices).some(d => d.spec.type === 'consumer-unit');
  void sandbox;
  return <div className="tools" role="toolbar" aria-label="Tools">
    {(reels.length > 0 || sleeves.length > 0 || ins.length > 0) && <T on={tool.t === 'hand' && !instrument} name="Hand" dis={off} pick={() => { board.setTool({ t: 'hand' }); board.instrument(null); }}><Hand /></T>}
    {reels.map((r, i) => <T key={i} dis={off} on={tool.t === 'reel' && tool.i === i && !instrument} name={`${r.max ? `${Math.max(0, r.max - board.used(i))} ` : ''}${WIRE[r.colour].name === 'green and yellow' ? 'G/Y' : WIRE[r.colour].name}`} pick={() => { board.instrument(null); board.setTool({ t: 'reel', i }); }}><Reel c={WIRE[r.colour].base} /></T>)}
    {sleeves.map(c => <T key={c} dis={off} on={tool.t === 'sleeve' && tool.colour === c && !instrument} name={`${c === 'green-yellow' ? 'G/Y' : WIRE[c].name} sleeve`} pick={() => { board.instrument(null); board.setTool({ t: 'sleeve', colour: c }); }}><Tube c={WIRE[c].base} s={WIRE[c].stripe} /></T>)}
    {ins.length > 0 && <span className="sep" />}
    {ins.map(i => <T key={i} dis={phase === 'sequence'} on={instrument === i} name={TOOL_NAMES[i]} pick={() => { if (tool.t !== 'hand') board.setTool({ t: 'hand' }); board.instrument(instrument === i ? null : i); }}><Gauge k={i} /></T>)}
    {lockable ? <T on={tool.t === 'lock'} name="Padlock" dis={phase === 'sequence'} pick={() => { board.instrument(null); board.setTool(tool.t === 'lock' ? { t: 'hand' } : { t: 'lock' }); }}><Lock /></T> : null}
    {level.faults?.length ? <T on={tool.t === 'accuse'} name="That’s it!" dis={phase === 'sequence'} pick={() => { board.instrument(null); board.setTool(tool.t === 'accuse' ? { t: 'hand' } : { t: 'accuse' }); }}><Point /></T> : null}
    {powered && phase !== 'sequence' && <T on={flow} name="Show current" pick={() => board.toggleFlow()}><Flow /></T>}
  </div>;
}
export function EditButtons() {
  const { undo, redo, phase, powered, level, animating } = useBoard(), off = phase === 'sequence' || animating || (powered && !level.startsLive), [sure, setSure] = useState(false);
  useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(false), 2600); return () => clearTimeout(t); }, [sure]);
  return <div className="traybtns"><button className="icon" aria-label="Undo" disabled={off || !undo.length} style={{ opacity: off || !undo.length ? 0.4 : 1 }} onClick={() => board.undo()}><Undo /></button><button className="icon" aria-label="Redo" disabled={off || !redo.length} style={{ opacity: off || !redo.length ? 0.4 : 1 }} onClick={() => board.redo()}><Redo /></button>
    {sure ? <button className="btn small go" autoFocus onClick={() => { setSure(false); board.reset(); }}>Strip it all out?</button> : <button className="icon" aria-label="Start this job again" onClick={() => setSure(true)}><Reset /></button>}</div>;
}
export function PowerButton() {
  const { powered, phase, animating, level, inst } = useBoard(), bench = !Object.values(inst.devices).some(({ spec: d }) => d.type === 'consumer-unit' || d.type === 'supply'), plug = bench && Object.values(inst.devices).some(({ spec: d }) => d.type === 'plug-13a'), on = powered && (!level.startsLive || phase === 'results' || phase === 'sequence');
  return <button className={`power${on ? ' off' : ''}`} disabled={phase === 'sequence' || animating} onClick={() => (on ? board.powerOff() : void board.powerOn())}><Lever on={on} />{on ? (level.startsLive ? 'Back to it' : plug ? 'Pull it out' : 'Switch off') : level.startsLive ? 'Switch on, test' : plug ? 'Plug it in' : bench ? 'Connect it' : 'Power on'}</button>;
}
const ISO: Record<string, string> = { off: 'Switch the circuit off', lock: 'Padlock and tag it', 'prove-before': 'Prove the tester works', 'dead-ln': 'Test line to neutral', 'dead-le': 'Test line to earth', 'dead-ne': 'Test neutral to earth', 'prove-after': 'Prove the tester again' };
export function Isolation() {
  const { level, log } = useBoard(); if (!level.startsLive && !level.goals.some(g => g.kind === 'isolated-first')) return null;
  const r = engine.isolation(level, log);
  return <div className="iso"><b>Safe isolation</b><ol>{r.steps.map(s => <li key={s.id} className={s.done ? 'done' : ''}><i>{s.done ? '✓' : ''}</i>{ISO[s.id]}</li>)}</ol></div>;
}
export function Tester() {
  const { instrument, reading, proved, probes, powered } = useBoard(); if (!instrument) return null;
  const single = instrument === 'clamp' || instrument === 'socket-tester', leds = proved ? [true, true, true, true, true] : reading?.lamps ?? (instrument === 'voltage-indicator' ? [false, false, false, false, false] : instrument === 'socket-tester' ? [false, false, false] : null);
  const need = single ? (instrument === 'clamp' ? 'Tap a wire or cable, or drag the clamp on.' : 'Tap a socket to plug it in.') : !probes.a && !probes.b ? 'Tap a terminal, or drag a probe to it.' : 'Now the other probe.';
  return <div className="tester" data-ui>
    {leds && <div className="leds" aria-hidden="true">{leds.map((on, i) => <span key={i}><i className={on ? 'on' : ''} />{leds.length === 5 ? [12, 24, 50, 120, 230][i] : ['L-N', 'L-E', 'N-E'][i]}</span>)}</div>}
    <div className="lcd" aria-live="polite">{proved ? '230 V' : reading?.display ?? '- - -'}</div><p>{proved ? 'All lit. The tester works.' : reading?.meaning ?? need}</p>
    <div className="row">{instrument === 'voltage-indicator' && <button className="btn small" onClick={() => board.prove()}>Prove it</button>}<button className="btn small dark" onClick={() => board.instrument(null)}>Put away</button></div>
    {!powered && instrument === 'voltage-indicator' && <span className="sr">The power is off.</span>}
  </div>;
}
export function JobSheet({ open, close, finish }: { open: boolean; close: () => void; finish: () => void }) {
  const { level, log, results, shown, phase, hints, showedMe, animating } = useBoard(), [sure, setSure] = useState(false);
  const opt = new Set(level.goals.filter(g => g.optional).map(g => g.id)), done = phase === 'results' && results && shown >= results.length, ok = done && results.every(r => r.pass || opt.has(r.id));
  const free = hasUpgrade('flask'), left = level.hints.length - hints;
  return <aside className="sheet" data-open={open} aria-label="Job sheet">
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><h2>Job sheet</h2><button className="btn small sheetchip" onClick={close}>Close</button></div><p className="learn">{level.learn}</p>
    <ul className="goals">{level.goals.map((g, i) => { const r = results && i < shown ? results.find(x => x.id === g.id) : null; return <li key={g.id} className={r ? (r.pass ? 'pass' : 'fail') : ''}><span className="box">{r && (r.pass ? <Tick /> : <Cross />)}</span><div>{g.text}{g.optional && <em> (neat extra)</em>}<span className="sr">{r ? (r.pass ? ' Passed' : ' Not yet') : ''}</span>{r && !r.pass && <p className="hint">{g.kind === 'isolated-first' && !log.some(a => a.t === 'touch') && engine.isolation(level, log).complete ? 'It’s safely dead, well done. Now switch off again and do the work.' : r.hint ?? g.hint}</p>}</div></li>; })}</ul>
    {done && <div className="actions">{ok && <button className="btn go" autoFocus onClick={finish}>Finish the job</button>}<button className="btn" onClick={() => { close(); board.powerOff(); }}>{ok ? 'Tidy it up some more' : level.startsLive ? 'Back to it' : 'Switch off and fix it'}</button></div>}
    <Isolation />
    {phase !== 'sequence' && !ok && <div className="hints"><h3>Stuck?</h3>{level.hints.slice(0, hints).map((h, i) => <p key={i} className="note">{h}</p>)}
      {left > 0 && <button className="btn" onClick={() => board.hint()}>{hints ? 'Another hint' : 'Ask for a hint'}</button>}{hints === 0 && <p className="learn" style={{ margin: 0 }}>{free ? 'First one’s free: the flask keeps Mo sweet.' : 'A hint costs a star and a couple of quid.'}</p>}
      {(left <= 0 || sure) && !showedMe && <button className="btn" disabled={animating} onClick={() => { close(); void board.showMe(); }}>Show me, Mo</button>}{left > 0 && !sure && !showedMe && <button className="btn ghost small" onClick={() => setSure(true)}>Just show me</button>}</div>}
  </aside>;
}
