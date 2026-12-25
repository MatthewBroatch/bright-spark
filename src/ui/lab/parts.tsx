/** Bench furniture: knobs, meters, plates, the running-current picture and the plug-and-flex rig. */
import { useEffect, useMemo, useRef, type KeyboardEvent, type PointerEvent as RPE } from 'react';
import type { LabRange, LoadSpec } from '../../shared/types';
import { MAINS } from '../../shared/lab';
import { sound } from '../audio/sound';
import { jobs, useGame, useReducedMotion } from '../state/game';
import { isDone } from '../state/progress';
import { ApplianceArt } from '../board/appliances';
import { clamp, snap, tidy } from './logic';

const INK = '#14203a';
const pt = (a: number, r: number, cx = 0, cy = 0) => ({ x: cx + Math.sin(a * Math.PI / 180) * r, y: cy - Math.cos(a * Math.PI / 180) * r });
const arc = (a0: number, a1: number, r: number, cx = 0, cy = 0) => { const p = pt(a0, r, cx, cy), q = pt(a1, r, cx, cy); return `M${p.x} ${p.y}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${q.x} ${q.y}`; };

/** Big chunky knob. Turn it round, or use the wheel, arrow keys or the two buttons. */
export function Knob({ name, sub, unit, range, value, set, locked, big }: { name: string; sub?: string; unit: string; range: LabRange; value: number; set: (v: number) => void; locked?: boolean; big?: boolean }) {
  const el = useRef<HTMLDivElement>(null), held = useRef<{ a: number; raw: number } | null>(null), now = useRef(value); now.current = value;
  const step = range.step ?? (range.max - range.min) / 100, leap = Math.max(step, (range.max - range.min) / 10), nudge = range.step ?? (range.max - range.min) / 20, f = (value - range.min) / (range.max - range.min || 1), a = -140 + 280 * f;
  const put = (raw: number) => { if (locked) return; const v = snap(raw, range); if (v !== now.current) { now.current = v; sound.hover(); set(v); } };
  const angle = (e: RPE) => { const r = el.current!.getBoundingClientRect(); return Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)) * 180 / Math.PI; };
  const down = (e: RPE) => { if (locked || e.button > 0) return; try { el.current!.setPointerCapture(e.pointerId); } catch { /* gone already */ } sound.pick(); held.current = { a: angle(e), raw: value }; };
  const move = (e: RPE) => { const h = held.current; if (!h) return; const n = angle(e); let d = n - h.a; if (d > 180) d -= 360; if (d < -180) d += 360; h.a = n; h.raw = clamp(h.raw + d / 280 * (range.max - range.min), range.min, range.max); put(h.raw); };
  const key = (e: KeyboardEvent) => { if (locked) return; const by = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step, PageUp: leap, PageDown: -leap }[e.key]; if (e.key === 'Home') put(range.min); else if (e.key === 'End') put(range.max); else if (by) put(value + by); else return; e.preventDefault(); };
  useEffect(() => { const n = el.current!; const w = (e: WheelEvent) => { if (locked) return; e.preventDefault(); put(now.current - Math.sign(e.deltaY) * step * 2); }; n.addEventListener('wheel', w, { passive: false }); return () => n.removeEventListener('wheel', w); }); // eslint-disable-line
  return <div className={`knob${big ? ' big' : ''}${locked ? ' taped' : ''}`}>
    <div className="knobname"><b>{name}</b>{sub && <span>{sub}</span>}</div>
    <div className="knobrow">
      <button className="knobstep" aria-label={`${name} down`} tabIndex={-1} disabled={locked || value <= range.min} onClick={() => put(value - nudge)}><svg viewBox="0 0 20 20"><path d="M4 10h12" /></svg></button>
      <div ref={el} className="knobdial" role="slider" tabIndex={locked ? -1 : 0} aria-label={name} aria-disabled={locked} aria-valuemin={range.min} aria-valuemax={range.max} aria-valuenow={value} aria-valuetext={`${tidy(value)} ${unit}`} onPointerDown={down} onPointerMove={move} onPointerUp={() => { held.current = null; }} onPointerCancel={() => { held.current = null; }} onKeyDown={key}>
        <svg viewBox="-100 -100 200 200" aria-hidden="true">
          <circle r={96} fill="#0c1530" opacity=".35" /><path d={arc(-140, 140, 86)} fill="none" stroke="#2a3a66" strokeWidth="11" strokeLinecap="round" />{f > 0.004 && <path d={arc(-140, a, 86)} fill="none" stroke="#f5ea0a" strokeWidth="11" strokeLinecap="round" />}
          <circle cy={6} r={70} fill="#070d1f" opacity=".5" /><g transform={`rotate(${a})`}>{Array.from({ length: 18 }, (_, i) => <rect key={i} x={-7} y={-72} width={14} height={16} rx={5} fill="#1b2233" transform={`rotate(${i * 20})`} />)}<circle r={65} fill="#1b2233" /><circle r={54} fill="#39425a" /><path d={arc(-60, 30, 46)} fill="none" stroke="#fff" strokeWidth="5" opacity=".16" strokeLinecap="round" /><path d="M0-62V-24" stroke="#fff" strokeWidth="11" strokeLinecap="round" /></g>
          {locked && <g transform="rotate(-24)"><rect x={-94} y={-17} width={188} height={34} fill="#e9e2cc" opacity=".96" /><path d="M-94-17l5 8-5 9 5 8-5 9M94-17l-5 8 5 9-5 8 5 9" stroke="#b9b09c" strokeWidth="2" fill="none" /><text y={9} fontSize={25} textAnchor="middle" fill={INK} fontFamily="Kalam, cursive">leave it! Mo</text></g>}
        </svg>
      </div>
      <button className="knobstep" aria-label={`${name} up`} tabIndex={-1} disabled={locked || value >= range.max} onClick={() => put(value + nudge)}><svg viewBox="0 0 20 20"><path d="M4 10h12M10 4v12" /></svg></button>
    </div>
    <output>{tidy(value)} <small>{unit}</small></output>
  </div>;
}

/** Old analogue meter. The needle overshoots a touch, like a real one. */
export function Meter({ unit, name, sub, value, max, band, big }: { unit: string; name: string; sub?: string; value: number; max: number; band?: [number, number]; big?: boolean }) {
  const A = 52, at = (v: number) => -A + 2 * A * clamp(v / max, 0, 1.04), hit = band && value >= band[0] - 1e-6 && value <= band[1] + 1e-6;
  return <figure className={`meter${big ? ' big' : ''}${hit ? ' hit' : ''}`} role="img" aria-label={`${name}: ${tidy(value)} ${unit}${band ? `. Aim for ${tidy(band[0])} to ${tidy(band[1])}` : ''}`}>
    <svg viewBox="0 0 200 148" aria-hidden="true">
      <rect x={3} y={3} width={194} height={142} rx={20} fill="#1b2233" stroke="#0a1228" strokeWidth="5" /><rect x={14} y={13} width={172} height={104} rx={10} fill="#fbf7ea" /><path d="M14 23q0-10 10-10H176q10 0 10 10V34Q100 22 14 40Z" fill="#fff" />
      {band && <path d={arc(at(band[0]) - 1.5, at(band[1]) + 1.5, 84, 100, 122)} fill="none" stroke={INK} strokeWidth="19" />}{band && <path d={arc(at(band[0]), at(band[1]), 84, 100, 122)} fill="none" stroke="#f5ea0a" strokeWidth="14" />}
      <path d={arc(-A, A, 76, 100, 122)} fill="none" stroke={INK} strokeWidth="2.5" />{Array.from({ length: 11 }, (_, i) => { const a = -A + 2 * A * i / 10, p = pt(a, 76, 100, 122), q = pt(a, i % 5 ? 84 : 90, 100, 122); return <path key={i} d={`M${p.x} ${p.y}L${q.x} ${q.y}`} stroke={INK} strokeWidth={i % 5 ? 2 : 4} />; })}
      <text x={33} y={100} fontSize={19} fontWeight={700} textAnchor="middle" fill={INK}>0</text><text x={180} y={100} fontSize={19} fontWeight={700} textAnchor="end" fill={INK}>{tidy(max)}</text><text x={100} y={92} fontSize={34} fontWeight={800} textAnchor="middle" fill={INK} opacity=".82">{unit}</text>
      <g className="needle" style={{ transform: `rotate(${at(value)}deg)`, transformOrigin: '100px 122px' }}><path d="M97 122L99 44h2L103 122Z" fill="#d9281e" stroke="#7b110b" strokeWidth="1" /></g>
      <path d="M14 117H186V124q0 12-12 12H26q-12 0-12-12Z" fill="#2c364f" /><circle cx={100} cy={122} r={13} fill="#0a1228" /><circle cx={100} cy={122} r={5} fill="#8d94a0" />
    </svg>
    <figcaption><b>{tidy(value)} {unit}</b><span>{name}{sub && <i>{sub}</i>}</span></figcaption>
  </figure>;
}

/** The plate off the back of an appliance. Figures can be tapped to drop them in a calculator. */
/** Once a job has handed over that page of the Sparkopedia, plates can use its words. */
const useKnows = (page: string) => useGame(g => jobs.some(l => l.unlocks.includes(page) && isDone(g.save, l.id)));
export function RatingPlate({ load, pick, small }: { load: LoadSpec; pick?: (n: number) => void; small?: boolean }) {
  const earth = useKnows('earthing'), hz = useKnows('ac-230');
  const N = ({ n, u, t }: { n: number; u: string; t: string }) => { const inner = <><b>{tidy(n)}<i>{u}</i></b><small>{t}</small></>; return pick ? <button className="fig" onClick={() => pick(n)} aria-label={`${tidy(n)} ${t}. Put it in the calculator`}>{inner}</button> : <span className="fig">{inner}</span>; };
  return <div className={`plate${small ? ' small' : ''}${load.watts >= 10000 ? ' long' : ''}`}><i className="rivet" /><i className="rivet" /><i className="rivet" /><i className="rivet" />
    <h3>{load.name}</h3><div className="figs"><N n={load.watts} u="W" t="watts" /><N n={MAINS} u="V" t="volts" /></div>
    {(earth || hz) && <p>{earth && (load.classI === false ? <><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 2h20v20H2zM7 7h10v10H7z" fill="none" stroke="currentColor" strokeWidth="2.4" /></svg>Double insulated</> : 'Must be earthed')}{hz && <span>50 Hz</span>}</p>}</div>;
}

// ── the picture of current going round
const R = 50, Y0 = 115, X0 = 92, X1 = 500, STRAIGHT = X1 - X0, TURN = Math.PI * R, TOTAL = STRAIGHT * 2 + TURN + R * 2, DOTS = 44;
const smooth = (t: number) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };
/** Point and outward normal at a distance round the loop. */
function along(s: number): { x: number; y: number; nx: number; ny: number; pinch: number } {
  const d = ((s % TOTAL) + TOTAL) % TOTAL;
  if (d < STRAIGHT) return { x: X0 + d, y: Y0, nx: 0, ny: -1, pinch: smooth((d - STRAIGHT + 14) / 40) };
  if (d < STRAIGHT + TURN) { const a = (d - STRAIGHT) / R; return { x: X1 + Math.sin(a) * R, y: Y0 + R - Math.cos(a) * R, nx: Math.sin(a), ny: -Math.cos(a), pinch: Math.min(smooth((d - STRAIGHT + 14) / 40), smooth((STRAIGHT + TURN + 14 - d) / 40)) }; }
  if (d < STRAIGHT * 2 + TURN) { const e = d - STRAIGHT - TURN; return { x: X1 - e, y: Y0 + R * 2, nx: 0, ny: 1, pinch: smooth((14 - e) / 40) }; }
  return { x: X0, y: Y0 + R * 2 - (d - STRAIGHT * 2 - TURN), nx: -1, ny: 0, pinch: 0 };
}
const order = Array.from({ length: DOTS }, (_, i) => { let r = 0; for (let b = 0; b < 6; b++) if (i & (1 << b)) r |= 1 << (5 - b); return r / 64; });
/** Volts shove, amps go round, and the tight bit in the bulb is where it turns into heat and light. */
export function FlowPicture({ volts, amps, vMax, aMax, squeeze, level }: { volts: number; amps: number; vMax: number; aMax: number; /** 0 wide open, 1 tightest */ squeeze: number; level: number }) {
  const g = useRef<SVGGElement>(null), calm = useReducedMotion(), hw = 17 - 11.5 * clamp(squeeze, 0, 1), fa = Math.sqrt(clamp(amps / aMax, 0, 1)), fv = clamp(volts / vMax, 0, 1), live = useRef({ fa, hw }); live.current = { fa, hw };
  const tube = useMemo(() => { const N = 120, out: string[] = [], back: string[] = []; for (let i = 0; i <= N; i++) { const p = along((STRAIGHT * 2 + TURN - 0.01) * i / N), w = 20 + (hw - 20) * p.pinch; out.push(`${(p.x + p.nx * w).toFixed(1)} ${(p.y + p.ny * w).toFixed(1)}`); back.unshift(`${(p.x - p.nx * w).toFixed(1)} ${(p.y - p.ny * w).toFixed(1)}`); } return `M${out.join('L')}L${back.join('L')}Z`; }, [hw]);
  useEffect(() => {
    let id = 0, last = performance.now(), run = 0;
    const paint = (now: number) => {
      const { fa: f, hw: w } = live.current, dt = Math.min(0.05, (now - last) / 1000); last = now; run += dt * (f > 0.01 ? 26 + 250 * f : 0);
      const n = f > 0.01 ? Math.round(5 + (DOTS - 5) * f) : 0, kids = g.current?.children; if (!kids) return;
      for (let i = 0; i < DOTS; i++) { const p = along(order[i] * TOTAL + run), lane = ((i * 7) % 5 - 2) / 2, off = lane * (12 + (Math.max(1, w - 6) - 12) * p.pinch), c = kids[i] as SVGCircleElement; c.setAttribute('cx', (p.x + p.nx * off).toFixed(1)); c.setAttribute('cy', (p.y + p.ny * off).toFixed(1)); c.setAttribute('opacity', i < n ? '1' : '0'); }
      if (!calm) id = requestAnimationFrame(paint);
    };
    paint(performance.now()); return () => cancelAnimationFrame(id);
  }, [calm, calm ? fa : 0, calm ? hw : 0]);
  const lv = clamp(level, 0, 1.5), lit = lv > 0.03, bx = X1 + 26, by = Y0 + R, shoves = Math.round(fv * 5);
  return <svg className="flowpic" viewBox="0 0 660 330" role="img" aria-label={`A power pack pushing current round to a bulb. ${tidy(volts)} volts, ${tidy(amps)} amps. The bulb is ${!lit ? 'dark' : lv < 0.4 ? 'dim' : lv < 0.95 ? 'glowing' : 'bright'}.`}>
    <circle cx={bx} cy={by} r={80 + 250 * lv} fill="url(#glow)" opacity={Math.min(1, lv * 1.1)} className="ease" />
    {lit && <g stroke="#fff3a8" strokeWidth="7" strokeLinecap="round" opacity={Math.min(1, 0.25 + lv)}>{[-70, -45, -20, 5, 30, 55, 80].map(d => { const a = (90 + d) , p = pt(a, 118, bx, by), q = pt(a, 122 + 26 * lv, bx, by); return <path key={d} d={`M${p.x} ${p.y}L${q.x} ${q.y}`} />; })}</g>}
    <circle cx={bx} cy={by} r={102} fill={lit ? 'url(#bulbOn)' : 'url(#bulbOff)'} opacity={lit ? 0.35 + Math.min(0.5, lv * 0.5) : 0.75} className="ease" />
    <path d={tube} fill="#33230a" transform="translate(3 6)" opacity=".45" /><path d={tube} fill="#c97b41" stroke="#5b2f12" strokeWidth="4" strokeLinejoin="round" /><path d={`M${X0} ${Y0 - 11}H${X1 - 20}M${X1 - 20} ${Y0 + 2 * R + 9}H${X0}`} stroke="#ffd9b0" strokeWidth="4" opacity=".55" strokeLinecap="round" />
    {lit && <path d={`M${X1 + 14} ${Y0 + 3}A${R} ${R} 0 0 1 ${X1 + 14} ${Y0 + 2 * R - 3}`} fill="none" stroke={lv > 0.7 ? '#fffbe0' : '#ffb347'} strokeWidth={hw * 2 - 3} opacity={Math.min(1, 0.25 + lv)} />}
    <g ref={g} fill="#fff94a" stroke={INK} strokeWidth="2">{order.map((_, i) => <circle key={i} r={6} opacity={0} />)}</g>
    <circle cx={bx} cy={by} r={102} fill="none" stroke={INK} strokeWidth="5" /><path d={`M${bx - 60} ${by - 68}q18-20 44-24`} stroke="#fff" strokeWidth="8" opacity=".75" fill="none" strokeLinecap="round" />
    <rect x={X1 - 104} y={by - 66} width={42} height={132} rx={8} fill="url(#brass)" stroke={INK} strokeWidth="4" /><path d={`M${X1 - 92} ${by - 62}V${by + 62}M${X1 - 80} ${by - 62}V${by + 62}`} stroke="#6b4c17" strokeWidth="4" />
    <g><rect x={14} y={42} width={150} height={248} rx={18} fill="#070d1f" opacity=".4" transform="translate(5 9)" /><rect x={14} y={42} width={150} height={248} rx={18} fill="url(#black)" stroke="#0a1228" strokeWidth="5" /><rect x={26} y={54} width={126} height={40} rx={9} fill="url(#hivis)" /><text x={89} y={83} fontSize={28} fontWeight={800} textAnchor="middle" fill={INK}>PUSH</text>
      {[0, 1, 2, 3, 4].map(i => { const on = i < shoves, y = 252 - i * 33; return <path key={i} d={`M48 ${y + 14}L89 ${y - 8}L130 ${y + 14}`} fill="none" stroke={on ? '#fff94a' : '#454b5a'} strokeWidth={on ? 13 : 9} strokeLinecap="round" strokeLinejoin="round" className={on ? 'shove' : ''} style={{ animationDuration: `${1.5 - fv * 1.1}s`, animationDelay: `${i * 0.08}s` }} />; })}</g>
    <g fontSize={25} fontWeight={700} fill="#fff" stroke={INK} strokeWidth="6" paintOrder="stroke" textAnchor="middle"><text x={272} y={80}>{amps > 0 ? 'Flow' : 'Nothing moving'}</text><text x={272} y={268}>and back again</text></g>
  </svg>;
}

// ── plug, thin flex, appliance
export const FUSE_COL = (f: number) => f <= 3 ? '#d4342c' : f <= 5 ? '#3d3f46' : '#8a5a34';
const FLEX = 'M150 150C150 196 62 176 66 224S238 232 232 276 150 286 150 318';
export function FuseArt({ f, blown, w = 104, h = 40 }: { f: number; blown?: boolean; w?: number; h?: number }) {
  return <g><rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h * 0.2} fill="#f4efe2" stroke={INK} strokeWidth="3" /><rect x={-w * 0.3} y={-h / 2 + 1.5} width={w * 0.6} height={h - 3} fill={blown ? '#2a2420' : FUSE_COL(f)} />{[-1, 1].map(s => <rect key={s} x={s < 0 ? -w / 2 : w / 2 - w * 0.2} y={-h / 2} width={w * 0.2} height={h} rx={h * 0.16} fill="url(#steel)" stroke={INK} strokeWidth="2.5" />)}{blown && <path d={`M${-w * 0.24} ${-h * 0.36}L${w * 0.24} ${h * 0.36}M${w * 0.24} ${-h * 0.36}L${-w * 0.24} ${h * 0.36}`} stroke="#ff6a55" strokeWidth="5" />}<text y={h * 0.2} fontSize={h * 0.6} fontWeight={800} textAnchor="middle" fill="#fff" stroke={blown ? '#2a2420' : 'none'} strokeWidth="6" paintOrder="stroke">{f} A</text></g>;
}
export function PlugRig({ fuse, popped, heat = 0, cooked, on, load, title }: { fuse: number | null; popped?: boolean; heat?: number; cooked?: boolean; on: boolean; load: { art: string; name: string }; title: string }) {
  const smoke = heat > 0.22 || cooked, fire = cooked || heat > 0.72;
  return <svg className={`rig${popped ? ' popped' : ''}`} viewBox="34 6 232 426" role="img" aria-label={title}>
    <path d="M96 16H204Q240 18 244 54L250 118Q250 146 214 152H86Q50 146 50 118L56 54Q60 18 96 16Z" fill="#070d1f" opacity=".35" transform="translate(4 9)" /><path d="M96 16H204Q240 18 244 54L250 118Q250 146 214 152H86Q50 146 50 118L56 54Q60 18 96 16Z" fill="url(#ivory)" stroke={INK} strokeWidth="4" /><path d="M70 44H230V112H70Z" fill="#b9b09c" stroke="#8d8674" strokeWidth="3" />
    {[74, 206].map(x => <rect key={x} x={x} y={56} width={20} height={44} rx={4} fill="url(#brass)" stroke="#6b4c17" strokeWidth="2.5" />)}
    <g transform="translate(150 78)">{fuse ? <g key={fuse} className="fusein"><FuseArt f={fuse} blown={popped} w={128} h={44} /></g> : <g><rect x={-64} y={-22} width={128} height={44} rx={8} fill="none" stroke={INK} strokeWidth="3" strokeDasharray="9 7" /><text y={8} fontSize={21} fontWeight={700} textAnchor="middle" fill={INK}>no fuse</text></g>}</g><text x={150} y={139} fontSize={20} fontWeight={700} textAnchor="middle" fill="#5d5747">PLUG</text>
    <path d={FLEX} fill="none" stroke="#070d1f" strokeWidth="20" opacity=".3" transform="translate(4 8)" /><path d={FLEX} fill="none" stroke={INK} strokeWidth="19" strokeLinecap="round" /><path d={FLEX} fill="none" stroke={cooked ? '#3a2a22' : '#f1ece0'} strokeWidth="13" strokeLinecap="round" />
    {heat > 0.03 && <><path d={FLEX} fill="none" stroke="#ff5a1f" strokeWidth={18 + 26 * heat} opacity={Math.min(0.75, heat)} filter="url(#soft)" strokeLinecap="round" /><path d={FLEX} fill="none" stroke={heat > 0.66 ? '#ffd27a' : '#ff7a2a'} strokeWidth="12" opacity={Math.min(1, heat * 1.3)} strokeLinecap="round" className={heat > 0.5 ? 'glowbar' : ''} />{cooked && <path d={FLEX} fill="none" stroke="#1b1210" strokeWidth="13" strokeDasharray="16 13" opacity=".8" />}</>}
    <g transform="translate(150 372) scale(.92)"><ApplianceArt art={load.art} name={load.name} on={on} level={on ? 1 : 0} /></g>
    {fire && <g>{[[70, 226, 1], [150, 250, 1.35], [231, 272, .9]].map(([x, y, k], i) => <g key={i} transform={`translate(${x} ${y}) scale(${k})`}><path className="flame" style={{ animationDelay: `${i * 0.09}s` }} d="M0 8Q-24 6-20-16-16-28-8-34-10-18 0-20-2-44 10-56 8-36 18-24 28-2 0 8Z" fill="url(#heat)" stroke="#8c1c08" strokeWidth="3" /><path className="flame" d="M0 5Q-11 3-8-9-4-16 2-24 4-14 9-8 12 3 0 5Z" fill="#fff3a8" /></g>)}</g>}
    {smoke && <g>{[[74, 210], [150, 240], [226, 262], [110, 214], [190, 244]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><circle r={cooked ? 26 : 13 + 14 * heat} className="labsmoke" style={{ animationDelay: `${i * -0.47}s` }} /></g>)}</g>}
    {popped && <g transform="translate(150 78)" key="pop"><circle r={140} fill="url(#flash)" className="fx-flash" />{Array.from({ length: 10 }, (_, i) => <g key={i} transform={`rotate(${i * 36})`}><path d="M34 0h30" stroke="#fff" strokeWidth="7" strokeLinecap="round" className="fx-ray" /></g>)}<g><circle r={26} fill="#5d6370" className="fx-smoke" /></g></g>}
  </svg>;
}
