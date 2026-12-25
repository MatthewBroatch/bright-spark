/** One big breaker to learn on: off, on, too much, tripped, and back down before it goes up. And picking a breaker and a cable to suit a load. */
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as RPE } from 'react';
import type { Csa } from '../../shared/types';
import { CARRIES, MAINS, ampsFrom } from '../../shared/lab';
import { sound } from '../audio/sound';
import { ApplianceArt } from '../board/appliances';
import { WIRE } from '../board/bits';
import { Breaker } from '../board/devices';
import { SHEATH } from '../board/tools';
import { Notebook } from '../job/Notebook';
import { lower, useLater } from './doing';
import { tidy } from './logic';
import { RatingPlate } from './parts';
import { faultAmps, READS, repeated, shove, sizedWords, type LeverAt } from './power';
import type { StepProps } from './steps';
import { isSquat, useTall } from './testing';

const INK = '#14203a', [GREY, EDGE] = SHEATH['twin-earth'];
/** Grey cable, warm or not, with the current running along it. Everything on these benches is wired with it. */
export function Sheath({ d, w = 14, amps = 0, heat = 0, cooked, back }: { d: string; w?: number; amps?: number; heat?: number; cooked?: boolean; back?: boolean }) {
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round" pointerEvents="none">
    {heat > 0.05 && <path d={d} stroke="#ff5a1f" strokeWidth={w + 8 + 20 * heat} opacity={Math.min(0.7, heat)} filter="url(#soft)" />}
    <path d={d} stroke={cooked ? '#1b1210' : EDGE} strokeWidth={w + 4} /><path d={d} stroke={cooked ? '#4a362c' : GREY} strokeWidth={w} />
    {heat > 0.05 && <path d={d} stroke={heat > 0.75 ? '#ffb04a' : '#ff7a2a'} strokeWidth={w} opacity={Math.min(1, heat * 1.15)} className={heat > 0.5 ? 'glowbar' : ''} />}{cooked && <path d={d} stroke="#1b1210" strokeWidth={w} strokeDasharray="13 15" strokeLinecap="butt" opacity=".85" />}
    <path d={d} stroke="#fff" strokeWidth={w * .2} opacity=".45" transform={`translate(${-w * .16} ${-w * .2})`} />
    {amps > 0.05 && <><path d={d} stroke={INK} strokeWidth={5 + Math.min(5, amps * .14)} strokeDasharray="0.1 24" className="flow" style={{ animationDirection: back ? 'reverse' : undefined }} /><path d={d} stroke="#fff94a" strokeWidth={2.5 + Math.min(5, amps * .14)} strokeDasharray="0.1 24" className="flow" style={{ animationDirection: back ? 'reverse' : undefined }} /></>}
  </g>;
}
export const Smoke = ({ at, k = 1 }: { at: Array<[number, number]>; k?: number }) => <g pointerEvents="none">{at.map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><circle r={15 * k} className="labsmoke" style={{ animationDelay: `${i * -0.55}s` }} /></g>)}</g>;
export const Flames = ({ at }: { at: Array<[number, number, number]> }) => <g pointerEvents="none">{at.map(([x, y, k], i) => <g key={i} transform={`translate(${x} ${y}) scale(${k})`}><path className="flame" style={{ animationDelay: `${i * 0.09}s` }} d="M0 8Q-24 6-20-16-16-28-8-34-10-18 0-20-2-44 10-56 8-36 18-24 28-2 0 8Z" fill="url(#heat)" stroke="#8c1c08" strokeWidth="3" /><path className="flame" d="M0 5Q-11 3-8-9-4-16 2-24 4-14 9-8 12 3 0 5Z" fill="#fff3a8" /></g>)}</g>;
/** Mo's finger: a label off to the side with a line to the thing it's about. */
const Point = ({ x, y, to, ty = y, t, w, n = 0 }: { x: number; y: number; to: number; ty?: number; t: string; w: number; n?: number }) => <g className="pointin" style={{ animationDelay: `${n * .35}s` }} pointerEvents="none"><path d={`M${x} ${y}H${x - 12}L${to + 8} ${ty}`} fill="none" stroke="#fff94a" strokeWidth="5" strokeLinecap="round" /><circle cx={to + 5} cy={ty} r={7} fill="#fff94a" stroke={INK} strokeWidth="3" /><rect x={x} y={y - 19} width={w} height={38} rx={10} fill="#fff" stroke={INK} strokeWidth="3" /><text x={x + w / 2} y={y + 6} fontSize={19} fontWeight={700} textAnchor="middle" fill={INK} className="nosel">{t}</text></g>;

export function BreakerBench({ step, done, win, say }: StepProps<'breaker'>) {
  const upright = useTall(), tall = upright || isSquat(), { later, drop } = useLater(), [at, setAt] = useState<LeverAt>('on'), [more, setMore] = useState(false), [did, setDid] = useState({ off: false, on: false, trip: false }), [spring, setSpring] = useState(0), [touched, setTouched] = useState(false), grab = useRef<{ y: number; at: LeverAt } | null>(null), ate = useRef(0);
  const a1 = ampsFrom(step.load.watts, MAINS), a2 = ampsFrom(step.extra.watts, MAINS), amps = at === 'on' ? a1 + (more ? a2 : 0) : 0, over = amps > step.rating, x = lower(step.extra.name), free = did.on;
  useEffect(() => {
    if (!over || done) return; const h = setTimeout(() => { sound.trip(); setAt('tripped'); setTouched(true); say(did.trip ? `Gone again. The ${x}’s still plugged in, so it’s still too much.` : step.says.tripped, did.trip ? 'thinking' : 'shocked'); setDid(d => ({ ...d, trip: true })); }, 2100);
    return () => clearTimeout(h);
  }, [over, done]); // eslint-disable-line
  const push = (way: 'up' | 'down') => {
    if (done || spring) return; const to = shove(at, way); if (to === at) { sound.tick(); return; } setTouched(true);
    if (to === 'wont-hold') { sound.relay(); setSpring(1); later(170, () => { sound.tickBad(); setSpring(0); }); say('Won’t hold, will it? A tripped one has to go **right down to off** first.', 'thinking'); return; }
    sound.clunk(); setAt(to);
    if (to === 'off' && !did.off) { setDid({ ...did, off: true }); say(step.says.off, 'happy'); }
    else if (to === 'on' && did.off && !did.on) { setDid({ ...did, on: true }); say(step.says.on, 'happy'); }
    else if (to === 'on' && did.trip && !more) { drop(); later(900, () => win(step.says.reset)); }
    else if (did.trip) say(to === 'off' ? more ? `That’s off. Unplug the ${x} before it goes back up.` : 'Right down. Now it’ll take.' : null, 'happy');
  };
  const plug = () => { if (done || !free) return; if (more) sound.rocker(); else { sound.relay(); later(90, () => sound.clunk()); } setMore(!more); if (!did.trip) say(null); };
  const key = (e: KeyboardEvent) => { const w = e.key === 'ArrowUp' ? 'up' : e.key === 'ArrowDown' ? 'down' : e.key === 'Enter' || e.key === ' ' ? at === 'on' ? 'down' : 'up' : null; if (!w) return; e.preventDefault(); push(w); };
  // Drag the lever, or tap it. A tripped one goes whichever way you tapped: top half up, bottom half down.
  const down = (e: RPE) => { if (e.button > 0) return; grab.current = { y: e.clientY, at }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* gone already */ } };
  const move = (e: RPE) => { const g = grab.current; if (!g || Math.abs(e.clientY - g.y) < 16) return; grab.current = null; ate.current = performance.now(); push(e.clientY < g.y ? 'up' : 'down'); };
  const tap = (e: { clientY: number; currentTarget: Element }) => { grab.current = null; if (performance.now() - ate.current < 350) return; const r = e.currentTarget.getBoundingClientRect(); push(at === 'on' ? 'down' : at === 'off' ? 'up' : e.clientY < r.top + r.height / 2 ? 'up' : 'down'); };
  const W = tall ? 360 : 800, H = tall ? 374 : 412, k = tall ? 2.2 : 2.5, bx = tall ? 84 : 200, by = tall ? 150 : 162, ly = by + (at === 'on' ? -5 : at === 'off' ? 44 : 20) * k, fy = by + 58.5 * k, px = tall ? 178 : 330, pw = tall ? 180 : 206, l1 = tall ? { x: 214, y: 76, k: .56 } : { x: 596, y: 128, k: .95 }, l2 = tall ? { x: 312, y: 76, k: .56 } : { x: 732, y: 128, k: .95 }, r = READS[at], top = by - 48 * k;
  const note = over ? `${tidy(amps)} amps in a ${step.rating} amp breaker. Speeded up: a real one can take minutes.` : !did.off ? 'Push the lever down' : !did.on ? 'Now push it up' : !did.trip ? `Taking ${tidy(amps)} amps. This breaker carries ${step.rating}.` : more ? at === 'off' ? `Unplug the ${x} first` : `Unplug the ${x}, and push the lever right down` : at === 'tripped' ? 'Now get that lever right down' : 'Now push it up';
  return <div className="lab-breaker lab-fill"><svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`A ${step.rating} amp breaker feeding ${lower(step.load.name)}`}>
    <Sheath d={`M${bx} ${top + 12}V14H${l1.x}V${l1.y - 34}`} amps={amps} />{more && <Sheath d={`M${l1.x} 14H${l2.x}V${l2.y - 34}`} amps={at === 'on' ? a2 : 0} />}{!more && <Sheath d={`M${l1.x} 14H${l2.x}V22`} />}
    {([[step.load, l1, true], [step.extra, l2, more]] as const).map(([l, p, inn], i) => <g key={i} transform={`translate(${p.x} ${p.y})`} opacity={inn ? 1 : .6}><g transform={`scale(${p.k})`}><ApplianceArt art={l.art} name={l.name} on={inn && at === 'on'} level={1} /></g><text y={tall ? 52 : 86} fontSize={tall ? 21 : 18} fontWeight={700} textAnchor="middle" fill="#fff" stroke={INK} strokeWidth="5" paintOrder="stroke" className="nosel">{tidy(ampsFrom(l.watts, MAINS))} {tall ? 'A' : 'amps'}</text></g>)}
    <g transform={`translate(${bx} ${by}) scale(${k})`} className={spring ? 'springs' : undefined}><rect x={-29} y={-48} width={58} height={136} rx={4} fill="#070d1f" opacity=".4" transform="translate(2 3)" /><Breaker x={0} on={spring ? true : at === 'on'} tripped={!spring && at === 'tripped'} label={`B${step.rating}`} /></g>
    <g role="button" tabIndex={0} className="hit lever-hit" aria-label={`${step.label} breaker, ${at}. Arrow keys push it up or down`} onKeyDown={key} onPointerDown={down} onPointerMove={move} onPointerCancel={() => { grab.current = null; }} onClick={tap} style={{ touchAction: 'none' }} data-breaker={at}><rect x={bx - 34 * k} y={by - 16 * k} width={68 * k} height={72 * k} rx={12} fill="transparent" /></g>
    {over && <circle cx={bx} cy={by + 20 * k} r={64 * k / 2} fill="none" stroke="#ff7a2a" strokeWidth="6" className="wantring" />}
    {touched && !spring && <g key={at}><Point x={px} y={Math.max(ly, tall ? 162 : 60)} to={bx + 27 * k} t={r.lever} w={pw} /><Point x={px} y={Math.max(fy, Math.max(ly, tall ? 162 : 60) + 46)} ty={fy} to={bx + 17 * k} t={r.flag} w={tall ? 124 : 140} n={1} /></g>}
    <g transform={`translate(${bx} ${by + 88 * k + 15})`}><rect x={-70} y={-14} width={140} height={28} rx={4} fill="#fff" stroke={INK} strokeWidth="2" /><text y={7} fontSize={20} fontWeight={700} textAnchor="middle" fill={INK} className="nosel">{step.label}</text></g>
  </svg>{!done && <p className={`benchnote${over ? ' grave' : ''}`} aria-live="polite">{note}</p>}
    {!done && <div className="pushes"><button className="btn" disabled={done} onClick={() => push('up')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16l8-9 8 9" /></svg>Push up</button><button className="btn" disabled={done} onClick={() => push('down')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8l8 9 8-9" /></svg>Push down</button><button className={`btn plugin2${free && !done && ((!did.trip && !more) || (did.trip && more)) ? ' go beckon' : ''}`} disabled={!free || done} aria-pressed={more} onClick={plug}>{more ? `Unplug the ${x}` : `Plug in the ${x}`}</button></div>}
  </div>;
}

// ── size it up
/** Three coppers in a grey coat, end on. Every circle is to the same scale: twice the mm², twice the copper you can see. */
const EARTH: Partial<Record<Csa, number>> = { 1: 1, 1.5: 1, 2.5: 1.5, 4: 1.5, 6: 2.5, 10: 4, 16: 6 };
const endSize = (csa: Csa) => { const d = Math.sqrt(csa) * 6.4, e = Math.sqrt(EARTH[csa] ?? 1) * 6.4; return { d, e, w: d * 2 + e + 24, h: d + 14 }; };
export function CableEnd({ csa }: { csa: Csa }) { const { d, e, w, h } = endSize(csa); return <g><rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2.2} fill={GREY} stroke={EDGE} strokeWidth="2.5" />{([[WIRE.brown.base, -1], [WIRE.blue.base, 1]] as const).map(([c, s]) => <g key={s}><circle cx={s * (w / 2 - d / 2 - 6)} r={d / 2 + 3.2} fill={c} /><circle cx={s * (w / 2 - d / 2 - 6)} r={d / 2} fill="#f0b988" stroke="#6b3d1a" strokeWidth="1" /></g>)}<circle r={e / 2} fill="#f0b988" stroke="#6b3d1a" strokeWidth="1" /></g>; }
type Run = 'off' | 'on' | 'tripped' | 'cooking' | 'cooked';
export function SizeUp({ step, done, win, miss, say }: StepProps<'size-up'>) {
  const only = <T,>(l: T[]) => (l.length === 1 ? l[0] : null), tall = useTall(), { later, drop } = useLater(), [b, setB] = useState<number | null>(only(step.breakers)), [c, setC] = useState<Csa | null>(only(step.cables)), [run, setRun] = useState<Run>('off'), [heat, setHeat] = useState(0), [fault, setFault] = useState(false), seen = useRef<string[]>([]);
  const want = ampsFrom(step.load.watts, MAINS), busy = run === 'on' && !fault, amps = run === 'off' || run === 'tripped' ? 0 : fault ? faultAmps(b!) : want;
  useEffect(() => { if (run !== 'cooking' && run !== 'cooked') return; const id = setInterval(() => setHeat(h => Math.min(1, h + .035)), 60); return () => clearInterval(id); }, [run]);
  const clear = () => { drop(); setRun('off'); setHeat(0); setFault(false); say(null); };
  const go = () => {
    if (b === null || c === null) return; clear(); sound.clunk(); setRun('on'); const { is, say: words } = sizedWords(step.load.watts, b, c);
    if (is === 'right') { later(300, () => sound.lightOn()); later(1500, () => win()); return; }
    if (repeated(seen.current, b, c)) miss(); seen.current.push(`${b}/${c}`);
    if (is === 'trips') later(950, () => { sound.trip(); setRun('tripped'); say(words); });
    else later(is === 'unguarded' ? 1700 : 700, () => { if (is === 'unguarded') setFault(true); setRun('cooking'); sound.sizzle(); say(words); later(1900, () => { setRun('cooked'); sound.crackle(); }); });
  };
  const choose = (f: () => void) => { if (done || busy) return; if (run !== 'off') clear(); sound.nip(); f(); };
  const w = c ? 7 + Math.sqrt(c) * 7 : 12, fixed = (n: number) => n === 1, end = endSize(Math.max(...step.cables) as Csa);
  return <div className={`lab-size lab-fill${done ? ' done' : ''}`}><svg className="sizerig" viewBox="0 0 360 176" role="img" aria-label={`${step.load.name}, ${b ? `${b} amp breaker` : 'no breaker'}, ${c ? `${c} square millimetre cable` : 'no cable'}. ${run === 'tripped' ? 'The breaker has tripped.' : run === 'cooking' || run === 'cooked' ? 'The cable is burning. The breaker is still on.' : run === 'on' ? 'Running.' : 'Off.'}`}>
      <g transform="translate(0 6)">{c ? <Sheath d="M92 40V28Q92 20 100 20H262Q270 20 270 28V44" w={w} amps={amps} heat={run === 'cooking' || run === 'cooked' ? Math.max(.3, heat) : 0} cooked={run === 'cooked'} /> : <path d="M92 40V20H270V44" fill="none" stroke="#fff" strokeWidth="4" strokeDasharray="8 9" opacity=".7" />}
        <g transform="translate(92 80) scale(.98)">{b ? <Breaker x={0} on={run !== 'off' && run !== 'tripped'} tripped={run === 'tripped'} label={`B${b}`} /> : <g><rect x={-29} y={-48} width={58} height={136} rx={6} fill="#070d1f" fillOpacity=".4" stroke="#fff" strokeWidth="3" strokeDasharray="9 8" /><text y={34} fontSize={46} fontWeight={800} textAnchor="middle" fill="#fff">?</text></g>}</g>
        <g transform="translate(270 104) scale(.9)"><ApplianceArt art={step.load.art} name={step.load.name} on={run !== 'off' && run !== 'tripped'} level={1} /></g></g>
      {(run === 'cooking' || run === 'cooked') && <Smoke at={[[150, 22], [190, 20], [230, 24], [270, 34]]} />}{run === 'cooked' && <Flames at={[[160, 30, .5], [205, 30, .62], [246, 30, .46]]} />}
      {amps > 0 && <g transform={`translate(181 ${tall ? 66 : 58})`}><rect x={tall ? -52 : -42} y={tall ? -20 : -16} width={tall ? 104 : 84} height={tall ? 40 : 32} rx={9} fill={INK} stroke={heat ? '#ff7a2a' : '#fff'} strokeWidth="2.5" /><text y={tall ? 9 : 7} fontSize={tall ? 25 : 19} fontWeight={800} textAnchor="middle" fill="#fff">{tidy(amps)} A</text></g>}
    </svg>
    <div className="sizeside"><div className="sizeplate"><RatingPlate load={step.load} small={tall} /><Notebook pages={{ breaker: true, sizes: step.cables }} className="onbench" /></div>
      <div className={`picks${fixed(step.breakers.length) ? ' fixed' : ''}`} role="group" aria-label="Breakers"><b>{fixed(step.breakers.length) ? 'Breaker, already in' : 'Breaker'}</b><div>{step.breakers.map(n => <button key={n} data-breaker={n} aria-pressed={b === n} disabled={done || busy || fixed(step.breakers.length)} aria-label={`${n} amp breaker`} onClick={() => choose(() => setB(n))}>{n} A</button>)}</div></div>
      <div className={`picks${fixed(step.cables.length) ? ' fixed' : ''}`} role="group" aria-label="Cables"><b>{fixed(step.cables.length) ? 'Cable, already in' : 'Cable'}</b><div>{step.cables.map(n => <button key={n} data-cable={n} className="cab" aria-pressed={c === n} disabled={done || busy || fixed(step.cables.length)} aria-label={`${n} square millimetre cable, carries ${CARRIES[n]} amps`} onClick={() => choose(() => setC(n))}><svg viewBox={`${-end.w / 2 - 2} ${-end.h / 2 - 2} ${end.w + 4} ${end.h + 4}`} aria-hidden="true"><CableEnd csa={n} /></svg><span>{n} mm²</span><small>carries {CARRIES[n]} A</small></button>)}</div></div>
      {run === 'tripped' || run === 'cooking' || run === 'cooked' ? <button className="btn go" onClick={() => { sound.clunk(); clear(); }}>Switch it off, try again</button> : !done && <button className="btn go" disabled={!b || !c || busy} onClick={go}>{!b ? 'Pick a breaker' : !c ? 'Pick a cable' : 'Switch it on'}</button>}</div>
  </div>;
}
