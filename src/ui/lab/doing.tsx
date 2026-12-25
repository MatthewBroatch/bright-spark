/** Benches you do with your hands: strip a cable, pass Mo a tool, tag loose wires. */
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import type { CableSpec, WireColour } from '../../shared/types';
import { sound } from '../audio/sound';
import { coreWidth, WIRE, wrapText } from '../board/bits';
import { SHEATH, SnipsShape, StillWire, ToolArt } from '../board/tools';
import { sleeveColour } from './hands';
import type { StepProps } from './steps';


/** Makes a drawing press like a button: mouse, touch, Enter and Space. */
export const presses = (label: string, go: () => void, off = false) => off ? { 'aria-hidden': true as const } : { role: 'button', tabIndex: 0, 'aria-label': label, className: 'hit', onClick: go, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } } };
/** Timers that die with the bench. */
export function useLater() { const ts = useRef<ReturnType<typeof setTimeout>[]>([]); useEffect(() => () => ts.current.forEach(clearTimeout), []); return { later: (ms: number, f: () => void) => { ts.current.push(setTimeout(f, ms)); }, drop: () => { ts.current.forEach(clearTimeout); ts.current = []; } }; }
export const Lines = ({ t, x, y, size = 17, max = 12, lines = 2, fill = '#14203a', up }: { t: string; x: number; y: number; size?: number; max?: number; lines?: number; fill?: string; /** grow upwards from y */ up?: boolean }) => { const l = wrapText(t, max, lines), y0 = up ? y - (l.length - 1) * size * 1.12 : y; return <text x={x} y={y0} fontSize={size} fontWeight={700} textAnchor="middle" fill={fill} className="nosel">{l.map((s, i) => <tspan key={i} x={x} dy={i ? size * 1.12 : 0}>{s}</tspan>)}</text>; };

// ── strip a cable
const COAT: Record<CableSpec['kind'], number> = { 'twin-earth': 116, 'three-core-earth': 148, 'flex': 84, 'tails': 58, 'single': 50 };
export function Strip({ step, done, win, say }: StepProps<'strip'>) {
  const [open, setOpen] = useState(false), [seen, setSeen] = useState<string[]>([]), [now, setNow] = useState<string | null>(null), { later } = useLater();
  const n = step.cores.length, W = 400, gap = Math.min(110, 376 / n), x = (i: number) => W / 2 + (i - (n - 1) / 2) * gap, pair = step.cable === 'tails', coat = COAT[step.cable], [base, dark] = SHEATH[step.cable], inner = (i: number) => pair ? x(i) : W / 2 + (i - (n - 1) / 2) * (coat - 34) / Math.max(1, n - 1 || 1) * (n > 1 ? 1 : 0), fat = pair ? 34 : 22;
  const strip = () => { if (open) return; sound.snip(); later(180, () => sound.sleeve()); setOpen(true); };
  const tap = (i: number) => {
    const c = step.cores[i]; sound.pick(); setNow(c.id); if (done) { return; }
    const all = seen.includes(c.id) ? seen : [...seen, c.id]; setSeen(all); say(`**${c.name}.** ${c.says}`, 'happy');
    if (all.length === n && !seen.includes(c.id)) later(700, () => win(`**${c.name}.** ${c.says}`));
  };
  const coats = pair ? step.cores.map((_, i) => x(i)) : [W / 2], cut = 118;
  return <div className="lab-strip"><svg viewBox={`0 0 ${W} 430`} role="group" aria-label={step.name}>
    <g {...presses(`${step.name}. Strip it`, strip, open)} className={open ? undefined : 'hit'}>
      {/* the wires, tucked inside until the coat comes off */}
      <g className={`cores${open ? ' out' : ''}`}>{step.cores.map((c, i) => { const a = inner(i), b = x(i), thin = c.colour === 'bare', w = thin ? fat * 0.55 : fat, d = `M${a} ${cut - 14}C${a} ${cut + 70} ${b} ${cut + 60} ${b} 292`, on = seen.includes(c.id); return <g key={c.id} {...(open ? presses(on ? `${c.name}. Hear it again` : `Wire ${i + 1} of ${n}. What is it?`, () => tap(i)) : {})} data-core={c.id}>
        <path d={d} fill="none" stroke="transparent" strokeWidth={Math.min(gap - 4, 80)} /><rect x={b - gap / 2 + 2} y={250} width={gap - 4} height={172} fill="transparent" />
        <StillWire d={d} c={c.colour} w={w} tip={`M${b} 288V318`} glow={now === c.id} />
        <g className={on ? 'plateon' : undefined}><rect x={b - gap / 2 + 4} y={336} width={gap - 8} height={62} rx={10} fill={on ? '#fff' : '#14203a'} stroke={now === c.id ? '#fff94a' : '#14203a'} strokeWidth={now === c.id ? 5 : 3} />{on ? <Lines t={c.name} x={b} y={wrapText(c.name, 10, 2).length > 1 ? 361 : 373} size={gap > 95 ? 20 : 18} max={10} /> : <text x={b} y={379} fontSize={34} fontWeight={800} textAnchor="middle" fill="#fff" className="nosel">?</text>}</g>
      </g>; })}</g>
      {/* what's left of the coat */}
      {coats.map((cx, i) => <g key={i}><path d={`M${cx - coat / 2} -10V${cut}H${cx + coat / 2}V-10Z`} fill={base} stroke={dark} strokeWidth="4" /><path d={`M${cx - coat * .3} -10V${cut - 6}`} stroke="#fff" strokeWidth={coat * .1} opacity=".5" />{open && <path d={`M${cx - coat / 2} ${cut}l${coat / 6} 7 ${coat / 6}-7 ${coat / 6} 6 ${coat / 6}-6 ${coat / 6} 7 ${coat / 6}-7`} fill={dark} />}</g>)}
      {/* the bit that comes off */}
      {coats.map((cx, i) => <g key={`off${i}`} className={`coat${open ? ' gone' : ''}`} style={{ '--way': i % 2 ? 1 : -1 } as CSSProperties}><path d={`M${cx - coat / 2} ${cut}V404Q${cx} 416 ${cx + coat / 2} 404V${cut}Z`} fill={base} stroke={dark} strokeWidth="4" /><path d={`M${cx - coat * .3} ${cut + 4}V398`} stroke="#fff" strokeWidth={coat * .1} opacity=".5" /><path d={`M${cx - coat / 2} ${cut}H${cx + coat / 2}`} stroke={dark} strokeWidth="4" /></g>)}
      {!open && <g pointerEvents="none"><path d={`M${Math.min(...coats) - coat / 2 - 26} ${cut}H${Math.max(...coats) + coat / 2 + 26}`} stroke="#14203a" strokeWidth="9" strokeDasharray="15 11" strokeLinecap="round" /><path d={`M${Math.min(...coats) - coat / 2 - 26} ${cut}H${Math.max(...coats) + coat / 2 + 26}`} stroke="#fff94a" strokeWidth="5" strokeDasharray="15 11" strokeLinecap="round" /><g className="snipsat" transform={`translate(${Math.max(...coats) + coat / 2 + 14} ${cut + 38}) rotate(-52) scale(2.6) translate(-17 -14)`}><SnipsShape /></g></g>}
    </g></svg>
    {!open ? <button className="btn go" onClick={strip}>Strip it</button> : <p className="benchnote" aria-live="polite">{seen.length < n ? seen.length ? `${n - seen.length} more to tap` : 'Tap each wire' : step.name}</p>}
  </div>;
}

// ── pass me the...
export function Fetch({ step, done, win, miss, say }: StepProps<'fetch'>) {
  const [n, setN] = useState(0), [given, setGiven] = useState<string[]>([]), [bad, setBad] = useState<{ id: string; n: number } | null>(null), { later } = useLater(), ask = step.asks[n], total = step.asks.length;
  const take = (id: string) => {
    const t = step.things.find(x => x.id === id)!; if (done || !ask) { sound.pick(); if (!done) return; say(null); return; }
    if (id === ask.want) { sound.tickGood(); setGiven([...given, id]); setBad(null); setN(n + 1); say(ask.why, 'proud'); if (n + 1 === total) later(900, () => win(ask.why)); return; }
    sound.tickBad(); miss(); setBad({ id, n: Date.now() }); say(`That’s the ${lower(t.name)}. ${t.says}`, 'thinking');
  };
  return <div className="lab-fetch">
    <div className="slip" aria-live="polite"><small>{ask ? `${n + 1} of ${total}` : 'All passed over'}</small><p key={n}>{ask ? ask.ask : 'That’s the lot. Ta.'}</p></div>
    <div className="things" data-n={step.things.length} role="group" aria-label="Things on the bench">{step.things.map(t => <button key={`${t.id}${bad?.id === t.id ? bad.n : ''}`} className={bad?.id === t.id ? 'nope' : given.includes(t.id) ? 'given' : ''} onClick={() => take(t.id)}><svg viewBox="-62 -52 124 104" aria-hidden="true"><ToolArt art={t.art} /></svg><b>{t.name}</b>{given.includes(t.id) && <i className="passed" aria-label="Passed to Mo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l5 5L20 7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg></i>}</button>)}</div>
  </div>;
}
export const lower = (s: string) => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;

// ── tags and sleeves
/** One loose end on the bench, tag or sleeve on it if it's got one, and a lamp to say if it's live. */
function LooseEnd({ colour, live, tag, sleeve }: { colour: WireColour; live: boolean; tag?: string; sleeve?: WireColour | null }) {
  const w = colour === 'bare' ? 8 : coreWidth(4);
  return <svg viewBox="0 0 210 84" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><StillWire c={colour} w={w} d="M-10 30C40 26 60 40 158 34" tip="M154 34L180 33" sleeve={sleeve ? { c: sleeve, d: 'M104 35.500Q130 35 156 34' } : undefined} />
    {live && <><circle cx={184} cy={33} r={22} fill="#ff4a2e" opacity=".28" /><path d="M184 8V0M203 16l6-6M208 34h8" stroke="#ff4a2e" strokeWidth="4" strokeLinecap="round" /></>}<circle cx={184} cy={33} r={12} fill={live ? '#ff4a2e' : '#5a2020'} stroke="#14203a" strokeWidth="3" className={live ? 'neon' : undefined} />
    {tag && <g className="tagon"><path d="M64 34Q56 46 52 52" stroke="#14203a" strokeWidth="2.500" fill="none" /><g transform="translate(14 48) rotate(-2)"><path d={`M10 0H${Math.max(60, tag.length * 9.5 + 24)}V30H10L0 15Z`} fill="#f7edcf" stroke="#14203a" strokeWidth="2.500" strokeLinejoin="round" /><circle cx={12} cy={15} r={3} fill="#14203a" /><text x={22} y={21} fontSize={17} fill="#14203a" fontFamily="Kalam, cursive">{tag}</text></g></g>}</svg>;
}
export function Tag({ step, done, win, miss, say }: StepProps<'tag'>) {
  const [tag, setTag] = useState<string | null>(null), [wire, setWire] = useState<string | null>(null), [on, setOn] = useState<Record<string, string>>({}), [bad, setBad] = useState<{ id: string; n: number } | null>(null), { later } = useLater();
  const tags = [...new Set(step.tags)], sleeves = step.how === 'sleeve', left = step.wires.filter(w => !on[w.id]).length;
  const put = (id: string, t: string) => {
    const w = step.wires.find(x => x.id === id)!; setTag(null); setWire(null);
    if (t !== w.want) { sound.tickBad(); miss(); setBad({ id, n: Date.now() }); say(`Not that one. ${w.why}`, 'thinking'); return; }
    if (sleeves) sound.sleeve(); else sound.nip(); const next = { ...on, [id]: t }; setOn(next); setBad(null); say(w.why, 'proud'); if (Object.keys(next).length === step.wires.length) later(900, () => win(w.why));
  };
  const pickTag = (t: string) => { if (done) return; sound.pick(); if (wire) put(wire, t); else setTag(tag === t ? null : t); };
  const pickWire = (id: string) => { if (done || on[id]) return; if (tag) put(id, tag); else { sound.pick(); setWire(wire === id ? null : id); } };
  return <div className="lab-tag">
    <div className="ends">{step.wires.map(w => <button key={`${w.id}${bad?.id === w.id ? bad.n : ''}`} className={`${bad?.id === w.id ? 'nope' : ''}${on[w.id] ? ' tagged' : tag ? ' waiting' : ''}`} aria-pressed={wire === w.id} onClick={() => pickWire(w.id)}>
      <LooseEnd colour={w.colour} live={w.live} tag={sleeves ? undefined : on[w.id]} sleeve={sleeves && on[w.id] ? sleeveColour(on[w.id]) : null} /><span className="grow"><b>{w.job}</b><em>{w.live ? 'Lamp lit: live' : 'Lamp out: not live'}</em>{on[w.id] && <><span className="sr">{on[w.id]} on it</span>{!sleeves && <i className="chip" aria-hidden="true">{on[w.id]}</i>}</>}</span></button>)}</div>
    <div className="tagbox"><p className="benchnote" aria-live="polite">{left === 0 ? 'All done' : tag ? `Now tap the wire for “${tag}”` : wire ? `Now tap a ${sleeves ? 'sleeve' : 'tag'}` : `Tap a ${sleeves ? 'sleeve' : 'tag'}, then its wire`}</p>
      <div className="tags" role="group" aria-label={sleeves ? 'Sleeves' : 'Paper tags'}>{tags.map(t => { const c = sleeves ? sleeveColour(t) : null; return <button key={t} className={sleeves ? 'tube' : 'paper'} aria-pressed={tag === t} disabled={done || !left} onClick={() => pickTag(t)}>{sleeves && <svg viewBox="0 0 70 26" aria-hidden="true"><SleeveArt c={c} /></svg>}<span>{t}</span></button>; })}</div></div>
  </div>;
}
const SleeveArt = ({ c }: { c: WireColour | null }) => { const k = c && WIRE[c]; return k ? <><rect x={3} y={4} width={60} height={18} rx={3} fill={k.base} stroke={k.dark} strokeWidth="2.500" />{k.stripe && <rect x={4} y={10} width={58} height={6} fill={k.stripe} />}<ellipse cx={63} cy={13} rx={4} ry={9} fill={k.dark} /><path d="M9 8H56" stroke="#fff" strokeWidth="2.500" opacity=".4" /></> : <path d="M6 13H64" stroke="#8d94a0" strokeWidth="4" strokeDasharray="7 6" strokeLinecap="round" />; };
