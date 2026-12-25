/** The five kinds of thing Mo's bench can teach. Each one answers every touch straight away. */
import { useEffect, useRef, useState } from 'react';
import type { LabStep, Mood } from '../../shared/types';
import { MAINS, ampsFrom } from '../../shared/lab';
import { sound } from '../audio/sound';
import { ApplianceArt } from '../board/appliances';
import { Plate, Rocker } from '../board/bits';
import { Notebook } from '../job/Notebook';
import { CALC0, dialMax, dropIn, flexWord, heatFor, judgeAmps, judgeFuse, newRig, niceMax, press, readings, stepRig, tidy, work, type Calc, type Pick } from './logic';
import { FlowPicture, FuseArt, Knob, Meter, PlugRig, RatingPlate } from './parts';

export type Kind<K extends LabStep['kind']> = Extract<LabStep, { kind: K }>;
export interface StepProps<K extends LabStep['kind']> { step: Kind<K>; done: boolean; /** the idea has landed. `last` is Mo's word on the final thing you did, kept above the lesson so nobody misses it */ win: (last?: string) => void; /** a sum or a fuse got wrong */ miss: () => void; /** Mo says something about what just happened */ say: (t: string | null, mood?: Mood) => void }

const NAMES = { volts: ['Volts', 'the push', 'V'], amps: ['Amps', 'the flow', 'A'], watts: ['Watts', 'heat and light', 'W'] } as const;

export function Dials({ step, done, win }: StepProps<'dials'>) {
  const [volts, setV] = useState(step.volts.start), [ohms, setO] = useState(step.ohms.start), [touched, setT] = useState(false);
  const r = readings(volts, ohms), top = dialMax(step.volts, step.ohms), t = step.target, inBand = r[t.read] >= t.from - 1e-6 && r[t.read] <= t.to + 1e-6, bright = t.read === 'watts' ? (t.from + t.to) / 2 : top.watts * 0.6;
  // Hold it there a moment: sweeping past the mark doesn't count.
  useEffect(() => { if (done || !inBand || !touched) return; const h = setTimeout(() => win(), 750); return () => clearTimeout(h); }, [inBand, done, touched, volts, ohms]); // eslint-disable-line
  const shut = (k: 'volts' | 'ohms') => !!step.lock?.includes(k), span = step.ohms.max - step.ohms.min, show = (['volts', 'amps', 'watts'] as const).filter(k => step.show.includes(k) || k === t.read);
  return <div className="lab-dials">
    <FlowPicture volts={r.volts} amps={r.amps} vMax={step.volts.max} aMax={top.amps} squeeze={span ? (ohms - step.ohms.min) / span : 0.35} level={(r.watts / bright) ** 0.75} />
    <div className="meters">{show.map(k => <Meter key={k} name={NAMES[k][0]} sub={NAMES[k][1]} unit={NAMES[k][2]} value={r[k]} max={top[k]} band={k === t.read ? [t.from, t.to] : undefined} />)}</div>
    <div className="knobs"><Knob name="Volts" sub="how hard it pushes" unit="V" range={step.volts} value={volts} set={v => { setT(true); setV(v); }} locked={shut('volts')} /><Knob name="Ohms" sub="how tight the squeeze" unit="Ω" range={step.ohms} value={ohms} set={v => { setT(true); setO(v); }} locked={shut('ohms')} /></div>
  </div>;
}

export function Compare({ step, done, win }: StepProps<'compare'>) {
  const [plug, setPlug] = useState<number | null>(null), [tried, setTried] = useState<number[]>([]), load = plug === null ? null : step.loads[plug], amps = load ? ampsFrom(load.watts, MAINS) : 0;
  const most = Math.max(...step.loads.map(l => l.watts)), max = niceMax(ampsFrom(most, MAINS)), need = Math.min(step.tryAtLeast, step.loads.length);
  const put = (i: number) => { if (plug === i) { sound.rocker(); setPlug(null); return; } sound.relay(); setTimeout(() => sound.clunk(), 90); setPlug(i); if (!tried.includes(i)) setTried([...tried, i]); };
  useEffect(() => { if (done || tried.length < need) return; const t = setTimeout(() => win(), 1100); return () => clearTimeout(t); }, [tried.length, done]); // eslint-disable-line
  const list = [...tried].sort((a, b) => step.loads[a].watts - step.loads[b].watts);
  return <div className="lab-compare">
    <div className="plugin"><svg viewBox="0 0 400 300" role="img" aria-label={load ? `${load.name} plugged in, taking ${tidy(amps)} amps` : 'An empty socket'}>
      {load && <path d="M106 150C150 236 176 96 214 214" fill="none" stroke="#14203a" strokeWidth="15" strokeLinecap="round" />}{load && <path d="M106 150C150 236 176 96 214 214" fill="none" stroke="#f1ece0" strokeWidth="9" strokeLinecap="round" />}
      {load && <path d="M106 150C150 236 176 96 214 214" fill="none" stroke="#fff94a" strokeWidth={2 + 6 * amps / max} strokeDasharray="1 13" strokeLinecap="round" className="zip" style={{ animationDuration: `${1.4 - 1.15 * amps / max}s` }} />}
      <g transform="translate(104 118)"><rect x={-78} y={-72} width={164} height={164} rx={16} fill="#070d1f" opacity=".35" /><Plate x={-82} y={-82} w={164} h={164} /><rect x={-7} y={-30} width={14} height={28} rx={2} fill="#1d1a14" /><rect x={-38} y={22} width={28} height={13} rx={2} fill="#1d1a14" /><rect x={10} y={22} width={28} height={13} rx={2} fill="#1d1a14" /><Rocker x={56} y={-50} w={28} h={32} on={!!load} mark />
        {load && <g className="plugpop"><rect x={-50} y={-30} width={100} height={78} rx={18} fill="url(#black)" stroke="#0b0c0f" strokeWidth="3" /><path d="M-34-19H34" stroke="#fff" strokeWidth="5" opacity=".25" strokeLinecap="round" /></g>}</g>
      {load ? <g transform="translate(286 196) scale(1.28)" key={plug}><g className="plugpop"><ApplianceArt art={load.art} name={load.name} on level={1} /></g></g> : <text x={294} y={206} fontSize={28} fontWeight={700} textAnchor="middle" fill="#fff" stroke="#14203a" strokeWidth="6" paintOrder="stroke"><tspan x={294}>Plug something</tspan><tspan x={294} dy={33}>in</tspan></text>}
    </svg><Meter big name="Amps" sub="what it takes" unit="A" value={amps} max={max} /></div>
    <div className="shelf" role="group" aria-label="Things to plug in">{step.loads.map((l, i) => <button key={l.name} aria-pressed={plug === i} onClick={() => put(i)}><svg viewBox="-84 -84 168 156" aria-hidden="true"><ApplianceArt art={l.art} name={l.name} on={plug === i} level={1} /></svg><b>{l.name}</b><span>{tidy(l.watts)} W</span></button>)}</div>
    <div className="tally" aria-live="polite"><div className="tallyhead"><b>Watts</b><b>Amps</b></div>{list.map(i => { const l = step.loads[i], a = ampsFrom(l.watts, MAINS); return <div key={i} className={`tallyrow${plug === i ? ' now' : ''}`}><span>{l.name}</span><i><u style={{ width: `${Math.max(2, l.watts / most * 100)}%` }} /></i><b>{tidy(l.watts)} W</b><i className="am"><u style={{ width: `${Math.max(2, l.watts / most * 100)}%` }} /></i><b>{tidy(a)} A</b></div>; })}
      {tried.length < need && <p>{tried.length ? `${need - tried.length} more to try` : `Try ${need} of them`}</p>}</div>
  </div>;
}

const KEYS = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', 'C', '0', '.', '<', '='];
const SAY: Record<string, string> = { '÷': 'divide', '×': 'times', 'C': 'clear', '<': 'rub out one', '=': 'equals' };
export function Calculator({ c, set }: { c: Calc; set: (f: (c: Calc) => Calc) => void }) {
  const hit = (k: string) => { sound.tick(); set(x => press(x, k)); };
  useEffect(() => { const f = (e: globalThis.KeyboardEvent) => { if (e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest?.('input,select')) return; const k = e.key === '/' ? '÷' : e.key === '*' ? '×' : e.key === 'Backspace' ? '<' : e.key === 'Delete' ? 'C' : e.key === 'Enter' ? '=' : e.key; if (!KEYS.includes(k) || (e.key === 'Enter' && (e.target as Element).closest?.('button'))) return; e.preventDefault(); hit(k); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, []); // eslint-disable-line
  return <div className="calc" role="group" aria-label="Calculator"><div className="calcout" aria-live="polite">{c.expr.replace(/([÷×])/g, ' $1 ') || '0'}</div>{KEYS.map(k => <button key={k} className={'÷×'.includes(k) ? 'op' : k === '=' ? 'eq' : 'C<'.includes(k) ? 'cl' : ''} aria-label={SAY[k]} onClick={() => hit(k)}>{k === '<' ? '⌫' : k}</button>)}</div>;
}
export function WorkOut({ step, done, win, miss, say }: StepProps<'work-out'>) {
  const [c, setC] = useState<Calc>(CALC0), right = ampsFrom(step.load.watts, MAINS), v = work(c.expr);
  const answer = () => { if (v === null) return; const j = judgeAmps(step.load, v, step.tolerance); if (j.ok) { say(null); sound.clunk(); win(); } else { sound.tickBad(); miss(); say(j.say); } };
  return <div className={`lab-sum${done ? ' done' : ''}`}>
    <div className="sumleft"><div className="onshow"><svg viewBox="-100 -92 200 170" aria-hidden="true"><ApplianceArt art={step.load.art} name={step.load.name} on={done} level={1} /></svg>{done && <Meter name="Amps" sub="told you" unit="A" value={right} max={niceMax(right * 1.25)} />}</div>
      <RatingPlate load={step.load} pick={done ? undefined : n => { sound.pick(); say(null); setC(x => dropIn(x, n)); }} /></div>
    {!done && <div className="sumright"><Calculator c={c} set={f => { say(null); setC(f); }} /><button className="btn go answer" disabled={v === null} onClick={answer}>{v === null ? 'How many amps?' : `It takes ${tidy(v)} amps`}</button></div>}
  </div>;
}

/** Runs a set of rigs in real time against one current. */
function useRigs(fuses: number[], amps: number, flexAmps: number, maxAmps: number, on: boolean) {
  const [rigs, set] = useState(() => fuses.map(newRig)), a = useRef(amps); a.current = amps;
  useEffect(() => { if (!on) return; let last = performance.now(); const id = setInterval(() => { const now = performance.now(), dt = Math.min(0.12, (now - last) / 1000); last = now; set(rs => rs.map(r => stepRig(r, a.current, flexAmps, maxAmps, dt))); }, 50); return () => clearInterval(id); }, [on, flexAmps, maxAmps]);
  return [rigs, set] as const;
}
export function FuseOrFlex({ step, done, win, say }: StepProps<'fuse-or-flex'>) {
  const [amps, setAmps] = useState(step.amps.start), [rigs, setRigs] = useRigs(step.fuses, amps, step.flexAmps, step.amps.max, true), was = useRef(rigs), smoked = useRef(false);
  const all = rigs.every(r => r.end), popped = rigs.filter(r => r.end === 'popped'), hottest = Math.max(...rigs.map(r => r.heat));
  useEffect(() => {
    rigs.forEach((r, i) => { if (r.end && !was.current[i].end) { if (r.end === 'popped') { sound.fuse(); setTimeout(() => sound.bang(), 40); } if (r.end === 'cooked') { sound.crackle(); sound.sizzle(); } } });
    if (hottest > 0.35 && !smoked.current) { smoked.current = true; sound.sizzle(); } was.current = rigs;
  }, [rigs]); // eslint-disable-line
  const news = popped.length && !all ? `The ${popped[0].fuse} amp fuse has gone. The other one hasn’t noticed. Keep it there and watch that flex.` : hottest > 0.3 && !all ? 'Smell that? That’s the flex.' : null;
  useEffect(() => { say(done ? null : news); }, [news, done]); // eslint-disable-line
  useEffect(() => { if (!all || done) return; const t = setTimeout(() => win(), 2000); return () => clearTimeout(t); }, [all, done]); // eslint-disable-line
  const again = () => { sound.relay(); smoked.current = false; setRigs(step.fuses.map(newRig)); setAmps(step.amps.start); };
  return <div className="lab-versus">
    <div className="rigs">{rigs.map((r, i) => <figure key={i} className={r.end ?? ''}><PlugRig fuse={r.fuse} popped={r.end === 'popped'} cooked={r.end === 'cooked'} heat={r.heat} on={r.end !== 'popped' && amps > 0} load={{ art: 'heater', name: 'Heater' }} title={`${r.fuse} amp fuse on thin flex. Fuse ${r.end === 'popped' ? 'blown' : 'holding'}, flex ${r.end === 'popped' ? 'saved' : flexWord(r.heat)}.`} />
      <figcaption><b>{r.fuse} amp fuse</b><span aria-live="polite">{r.end === 'popped' ? 'Popped. Flex saved.' : r.end === 'cooked' ? 'Flex on fire. Fuse fine.' : `Flex ${flexWord(r.heat)}`}</span></figcaption></figure>)}</div>
    <div className="versusfoot"><Meter name="Amps" sub={`flex is rated ${tidy(step.flexAmps)} A`} unit="A" value={amps} max={niceMax(step.amps.max)} /><Knob big name="Turn it up" unit="A" range={step.amps} value={amps} set={setAmps} />{rigs.some(r => r.end) && <button className="btn small again" onClick={again}>New fuses, new flex</button>}</div>
  </div>;
}

export function PickFuse({ step, done, win, miss, say }: StepProps<'pick-fuse'>) {
  const [fuse, setFuse] = useState<number | null>(null), [run, setRun] = useState<Pick | null>(null), [what, setWhat] = useState<'off' | 'on' | 'fault' | 'popped'>('off'), [heat, setHeat] = useState(0), ts = useRef<ReturnType<typeof setTimeout>[]>([]);
  const amps = ampsFrom(step.load.watts, MAINS), max = niceMax(Math.max(amps, ...step.options)), fault = Math.round((fuse ?? 13) * 0.92), hottest = heatFor(fault, 3, 12), later = (ms: number, f: () => void) => { ts.current.push(setTimeout(f, ms)); };
  useEffect(() => () => ts.current.forEach(clearTimeout), []);
  useEffect(() => { if (what !== 'fault') return; const id = setInterval(() => setHeat(h => Math.min(hottest, h + 0.035)), 60); return () => clearInterval(id); }, [what, hottest]);
  const clear = () => { ts.current.forEach(clearTimeout); ts.current = []; setRun(null); setWhat('off'); setHeat(0); say(null); };
  const choose = (f: number) => { if (done || (run && what === 'on')) return; clear(); sound.nip(); setFuse(f); };
  const go = () => {
    if (!fuse) return; const j = judgeFuse(step.load.watts, fuse, step.expect); clear(); setRun(j); setWhat('on'); sound.clunk();
    if (j === 'right') { later(900, () => win()); return; }
    miss();
    if (j === 'too-big') { later(1400, () => { setWhat('fault'); sound.sizzle(); say(`It runs. But now say something breaks inside and it pulls ${tidy(fault)} amps. That fuse just sits there. Look at that flex.`); }); return; }
    if (j === 'strained') say(`It’s holding, but it’s past what a ${fuse} amp fuse is meant to carry. Give it a minute.`);
    later(j === 'pops' ? 750 : 3200, () => { sound.fuse(); setTimeout(() => sound.bang(), 40); setWhat('popped'); say(j === 'pops' ? `Pop. It wants far more than ${fuse} amps, so that fuse goes every time. Try another.` : `And there it goes. It wants more than ${fuse} amps. Try another.`); });
  };
  const now = what === 'fault' ? fault : what === 'on' ? amps : 0, busy = what === 'on' && !done;
  return <div className="lab-pick">
    <PlugRig fuse={fuse} popped={what === 'popped'} heat={heat} on={what === 'on' || what === 'fault'} load={step.load} title={`${step.load.name} with ${fuse ? `a ${fuse} amp fuse` : 'no fuse'}. ${what === 'popped' ? 'The fuse has blown.' : what === 'fault' ? 'The flex is smoking.' : what === 'on' ? 'Running.' : 'Off.'}`} />
    <div className="pickside"><RatingPlate load={step.load} /><Notebook pages={{ fuse: true }} className="onbench" /><Meter name="Amps" sub="what it’s pulling" unit="A" value={now} max={max} />
      <div className="fuses" role="group" aria-label="Fuses">{step.options.map(f => <button key={f} aria-pressed={fuse === f} disabled={done || busy} aria-label={`${f} amp fuse`} onClick={() => choose(f)}><svg viewBox="-60 -26 120 52" aria-hidden="true"><FuseArt f={f} /></svg></button>)}</div>
      {what === 'popped' || what === 'fault' ? <button className="btn go" onClick={() => { sound.rocker(); clear(); setFuse(null); }}>Pull the plug</button> : <button className="btn go" disabled={!fuse || busy || done} onClick={go}>{done ? 'Running nicely' : fuse ? 'Switch it on' : 'Pick a fuse first'}</button>}
    </div>
  </div>;
}

