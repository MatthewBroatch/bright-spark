/** Water, on purpose: throw some at a light and see, then find the zones round Des's bath. */
import { useRef, useState } from 'react';
import type { Water } from '../../shared/types';
import { sound } from '../audio/sound';
import { wrapText } from '../board/bits';
import { Arcs, FxLayer } from '../board/FxLayer';
import { Tick } from '../common/icons';
import { BathroomBack, BathroomDims, ItemArt, STAGE, ZONES } from '../scenes/zones';
import { lower, presses, useLater } from './doing';
import { plainName, splashOn, WATER } from './power';
import type { StepProps } from './steps';
import { useTall } from './testing';

const INK = '#14203a', BLUE = '#5cb8e6', DEEP = '#1f6f9e';
const DROP = 'M0-11Q9 3 0 9Q-9 3 0-11Z', ORDER: Water[] = ['drips', 'splash', 'jet', 'under'];
const Icon = ({ w }: { w: Water }) => <svg viewBox="-32 -24 64 48" aria-hidden="true"><g fill={BLUE} stroke={INK} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">{w === 'drips' ? <>{[[-16, -4], [2, 8], [18, -6]].map(([x, y]) => <path key={x} d={DROP} transform={`translate(${x} ${y})`} />)}</> : w === 'splash' ? <><path d="M-22 14Q-26 2-14 2-18-14-4-6-2-22 8-8 20-14 16 2 28 4 22 14Z" />{[[-24, -10], [24, -12]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={4} />)}</> : w === 'jet' ? <><path d="M-6-5L30-13V13L-6 5Z" /><path d="M-30-8H-8V8H-30Z" fill="#8d94a0" /></> : <><path d="M-28-6Q-20-13-12-6T4-6 20-6 28-6V20H-28Z" />{[[-8, 8], [8, 2]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={3.5} fill="#fff" stroke="none" />)}</>}</g></svg>;

export function Splash({ step, done, win, say }: StepProps<'splash'>) {
  const tall = useTall(), { later, drop } = useLater(), [pick, setPick] = useState<string | null>(null), [wet, setWet] = useState<{ w: Water; n: number } | null>(null), [end, setEnd] = useState<'dry' | 'bang' | null>(null), [tried, setTried] = useState<number[]>([]), n = useRef(0), f = step.fittings.find(x => x.id === pick), busy = !!wet && !end;
  const water = ORDER.filter(w => step.tries.some(t => t.water === w)), next = step.tries.findIndex((_, i) => !tried.includes(i));
  const choose = (id: string) => { if (busy) return; drop(); sound.pick(); setPick(id); setWet(null); setEnd(null); if (!done) say(step.fittings.find(x => x.id === id)!.says, 'happy'); };
  const pour = (w: Water) => {
    if (busy) return; if (!pick) { say('Pick a light first, then the water.', 'thinking'); return; } drop(); const out = splashOn(step, pick, w); setEnd(null); setWet({ w, n: ++n.current }); sound.drop(); if (w === 'jet' || w === 'under') sound.sleeve();
    later(w === 'under' ? 1300 : 900, () => {
      setEnd(out.dry ? 'dry' : 'bang'); if (out.dry) sound.tickGood(); else { sound.bang(); later(90, () => sound.crackle()); }
      const all = out.try >= 0 && !tried.includes(out.try) ? [...tried, out.try] : tried; setTried(all);
      if (!done) { say(out.say, out.dry ? 'happy' : 'shocked'); if (all.length === step.tries.length && tried.length < all.length) later(1900, () => win(out.say)); }
    });
  };
  const W = tall ? 360 : 560, H = tall ? 250 : 330, cx = W / 2, cy = tall ? 118 : 158, k = tall ? 1.12 : 1.75, w = wet?.w;
  return <div className={`lab-splash lab-fill${done ? ' done' : ''}`}>
    <ol className="tries" aria-label="Things to try">{step.tries.map((t, i) => <li key={i} className={tried.includes(i) ? 'ticked' : i === next ? 'next' : ''}><i>{tried.includes(i) && <Tick />}</i><span>{plainName(step.fittings.find(x => x.id === t.fitting)?.name ?? '')}, <b>{lower(WATER[t.water].name)}</b></span></li>)}</ol>
    <div className={`teststage${end === 'bang' ? ' jolted' : ''}`} key={wet?.n ?? 0}><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={!f ? 'An empty wet bay' : `${f.name}. ${end === 'dry' ? 'Wet, and still working.' : end === 'bang' ? 'Gone bang.' : w ? `Getting ${WATER[w].said}.` : 'Dry, and lit.'}`}>
      <rect x={cx - 150 * k} y={4} width={300 * k} height={H - 8} rx={16} fill="#24324f" stroke={INK} strokeWidth="4" /><rect x={cx - 150 * k + 7} y={11} width={300 * k - 14} height={H - 22} rx={11} fill="url(#tiles)" opacity=".92" /><path d={`M${cx - 150 * k + 7} ${H - 28}H${cx + 150 * k - 7}V${H - 20}q0 9-9 9H${cx - 150 * k + 16}q-9 0-9-9Z`} fill="#8fa3ad" />
      {f && <path d={`M${cx} 11V${cy - 40 * k}`} stroke={INK} strokeWidth={7 * k} />}<clipPath id="bay"><rect x={cx - 150 * k + 7} y={11} width={300 * k - 14} height={H - 22} rx={11} /></clipPath>
      {f ? <g transform={`translate(${cx} ${cy}) scale(${k * (tall ? 1.4 : 1.18)})`}><g className={end === 'bang' ? 'burnt' : undefined}><ItemArt art={f.art} name={f.name} /></g>{end === 'bang' && <g fill="#1b1210" opacity=".75"><path d="M-26 10q14-26 24-6 20-14 22 10 10 22-14 22-22 10-32-6-8-10 0-20z" /></g>}</g> : <text x={cx} y={cy + 8} fontSize={tall ? 36 : 30} fontWeight={700} textAnchor="middle" fill={INK} className="nosel">Pick a light</text>}
      {f && w && <g clipPath="url(#bay)" pointerEvents="none" fill={BLUE} stroke={DEEP} strokeWidth="2.5" strokeLinejoin="round">
        {w === 'drips' && [-34, -8, 16, 38].map((x, i) => <g key={x} transform={`translate(${cx + x * k} 0)`}><path d={DROP} className="dripfall" style={{ animationDelay: `${i * .16}s` }} /></g>)}
        {w === 'splash' && Array.from({ length: 13 }, (_, i) => <g key={i} transform={`translate(${cx} ${cy}) rotate(${i * 9 - 58})`}><path d={DROP} className="thrown" style={{ animationDelay: `${(i % 5) * .05}s` }} transform="scale(1.5)" /></g>)}
        {w === 'jet' && <g className="hosed"><path d={`M${cx - 132 * k} ${cy - 5 * k}L${cx - 34 * k} ${cy - 15 * k}V${cy + 15 * k}L${cx - 132 * k} ${cy + 5 * k}Z`} />{[-62, -34, 34, 62].map(a => <path key={a} d={`M${cx - 34 * k} ${cy}L${cx - 34 * k - Math.cos(a * Math.PI / 180) * 46 * k} ${cy + Math.sin(a * Math.PI / 180) * 60 * k}`} stroke={BLUE} strokeWidth="6" strokeLinecap="round" fill="none" />)}<path d={`M${cx - 148 * k} ${cy - 11 * k}h${22 * k}v${22 * k}h${-22 * k}z`} fill="#8d94a0" stroke={INK} /></g>}
        {w === 'under' && <g className="filling"><path d={`M${cx - 150 * k + 8} 34q${12 * k}-14 ${23.6 * k} 0t${23.6 * k} 0 ${23.6 * k} 0 ${23.6 * k} 0 ${23.6 * k} 0 ${23.6 * k} 0 ${23.6 * k} 0 ${23.6 * k} 0 ${23.6 * k} 0 ${23.6 * k} 0 ${23.6 * k} 0 ${23.6 * k} 0V${H - 12}H${cx - 150 * k + 8}Z`} fillOpacity=".5" /></g>}
        {end && w !== 'under' && [-44, 0, 40].map((x, i) => <ellipse key={x} cx={cx + x * k} cy={H - 21} rx={(20 + i * 5) * k * .7} ry={5} stroke="none" opacity=".85" />)}</g>}
      {end === 'bang' && <><g transform={`translate(${cx} ${cy})`}><Arcs r={62 * k} /></g><g transform={`translate(${cx} ${cy}) scale(${k * .8})`}><FxLayer fx={[{ id: 1, kind: 'bang', at: { x: 0, y: 0 } }]} /></g></>}
      {end && <g transform={`translate(${cx + 98 * k} ${tall ? 32 : 46})`}><g className="stampin"><rect x={-50 * k} y={-18} width={100 * k} height={38} rx={8} fill={end === 'dry' ? '#1d7a45' : '#b3231b'} stroke="#fff" strokeWidth="3" /><text y={9} fontSize={22} fontWeight={800} textAnchor="middle" fill="#fff" className="nosel">{end === 'dry' ? 'Still lit' : 'Dead'}</text></g></g>}
    </svg></div>
    <div className="lights" role="group" aria-label="Lights" data-n={step.fittings.length}>{step.fittings.map(x => { const [name, mark] = [plainName(x.name), x.name.split(',')[1]?.trim()]; return <button key={x.id} data-fitting={x.id} aria-pressed={pick === x.id} aria-label={`${x.name}${mark ? '' : ', no number'}`} disabled={busy} onClick={() => choose(x.id)}><svg viewBox="-70 -70 140 140" aria-hidden="true"><ItemArt art={x.art} name={x.name} /></svg><b>{name}</b><em>{mark ?? 'No number'}</em></button>; })}</div>
    <div className={`waters${pick && !end && !busy ? ' ready' : ''}`} role="group" aria-label="Water">{water.map(x => <button key={x} data-water={x} disabled={busy} onClick={() => pour(x)}><Icon w={x} /><b>{WATER[x].name}</b></button>)}</div>
  </div>;
}

/** Back to front, so the bath sits on top of the zone above it. */
const DEPTH = ['beyond', 'outside', 'zone-2', 'zone-1', 'zone-0'];
export function Zones({ step, done, win, say }: StepProps<'zones'>) {
  const tall = useTall(), { later } = useLater(), zones = ZONES['bathroom-zones'], [found, setFound] = useState<number[]>([]), [now, setNow] = useState<number | null>(null), n = step.places.length, all = found.length === n;
  const tap = (i: number) => { const p = step.places[i], more = found.includes(i) ? found : [...found, i]; if (found.includes(i)) sound.tick(); else { sound.pick(); sound.lightOn(); } setNow(i); setFound(more); const t = `**${p.name}.** ${p.says}`; if (done) return; say(t, 'happy'); if (more.length === n && !all) later(2200, () => win(t)); };
  const fs = tall ? 42 : 28, short = (s: string, wrap: number) => wrapText(s, tall ? (wrap < 9 ? 4 : wrap - 2) : wrap, 3), order = step.places.map((_, i) => i).sort((a, b) => DEPTH.indexOf(step.places[a].slot) - DEPTH.indexOf(step.places[b].slot));
  return <div className="lab-zones lab-fill"><svg viewBox={`0 0 ${STAGE.w} ${STAGE.h}`} role="group" aria-label="Des’s bathroom"><BathroomBack />
    {order.map(i => { const p = step.places[i], z = zones[p.slot], on = found.includes(i); return <g key={i} data-place={i} {...presses(on ? `${p.name}. Hear it again` : `Somewhere in the bathroom, ${i + 1} of ${n}. What zone is it?`, () => tap(i))}>
      <path d={z.d} fill={on ? z.fill : 'transparent'} fillOpacity={on ? (z.o ?? .4) + (now === i ? .18 : 0) : 0} className={on ? 'zonein' : undefined} stroke={now === i ? '#14203a' : INK} strokeWidth={now === i ? 8 : 3.5} strokeDasharray={now === i ? undefined : '12 9'} strokeOpacity={on ? 1 : .55} />{p.slot === 'zone-2' && tall && <rect x={180} y={140} width={145} height={450} fill="transparent" />}{p.slot === 'zone-0' && tall && <rect x={z.label[0] - 74} y={z.label[1] - 56} width={148} height={132} fill="transparent" />}</g>; })}
    {all && !tall && <g pointerEvents="none"><BathroomDims /></g>}
    <g pointerEvents="none" aria-hidden="true">{step.places.map((p, i) => { const z = zones[p.slot]; if (!found.includes(i)) return <g key={i} transform={`translate(${z.label[0]} ${z.label[1] + (p.slot === 'zone-0' ? -6 : 24)})`}><circle r={tall ? 40 : 27} fill={INK} stroke="#fff" strokeWidth="5" /><text y={tall ? 18 : 12} fontSize={tall ? 52 : 36} fontWeight={800} textAnchor="middle" fill="#fff">?</text></g>; return short(p.name, z.wrap).map((t, j) => <text key={`${i}${j}`} x={z.label[0]} y={z.label[1] + j * fs * 1.04} fontSize={fs} fontWeight={800} textAnchor="middle" fill={INK} stroke="#fff" strokeWidth="9" paintOrder="stroke" strokeLinejoin="round">{t}</text>); })}</g>
  </svg>
    <ul className="found" aria-label="Found so far">{step.places.map((p, i) => <li key={i} className={`${found.includes(i) ? 'got' : ''}${now === i ? ' now' : ''}`}><i style={found.includes(i) ? { background: zones[p.slot].fill } : undefined} />{found.includes(i) ? p.name : 'Not found yet'}</li>)}</ul>
    {!done && <p className="benchnote" aria-live="polite">{all ? 'That’s the whole room' : found.length ? `${n - found.length} to find` : 'Tap anywhere with a question mark'}</p>}
  </div>;
}
