/** Meters on the bench: touch one to a spot and read it. The wrong one on something live goes off in your hand. */
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { BenchMeter, BenchSpot, Instrument } from '../../shared/types';
import { benchRead, type BenchReading } from '../../shared/lab';
import { sound } from '../audio/sound';
import { boss, useGame, useReducedMotion } from '../state/game';
import { Portrait } from '../portraits/Portrait';
import { Rocker, Screw } from '../board/bits';
import { Bulb, RoseBody } from '../board/devices';
import { Arcs, FxLayer } from '../board/FxLayer';
import { LEADS, MeterFace, Probe, ProvingArt, SHEATH, StillWire } from '../board/tools';
import { behindScreen, isRose, nextTry, pinsOf, tryMet, tryWords, type Pin } from './hands';
import { lower, Lines, presses, useLater } from './doing';
import type { StepProps } from './steps';

export interface Pt { x: number; y: number }
type Box = Pt & { w: number; h: number };
/** Where everything on the bench goes, in drawing units. Upright for phones, side by side for anything wider. `short`: a phone with no height to spare, so three things share a row. */
export function benchPlan(spots: BenchSpot[], lightSwitch: boolean, tall: boolean, short = false) {
  const loose = spots.filter(s => !isRose(s)), roses = spots.filter(isRose), rose = roses.length > 0, kit = lightSwitch;
  const at: Record<string, Box> = {}; let y = tall ? 6 : 14; const W = tall ? 360 : 940, area = tall ? 360 : 610;
  const plan: { rose?: Pt & { k: number }; lamp?: Pt; rocker?: Pt } = {};
  if (rose || kit) {
    const k = tall ? 1.02 : 1.28, r = 111 * k, top = rose ? (tall ? 50 : 56) : 0;
    if (rose) {
      plan.rose = { x: kit ? r + 8 : area / 2, y: y + top + r, k };
      for (const s of roses) { const dx = s.art === 'rose-loop' ? 0 : s.art === 'rose-live' ? 68 : -68; at[s.id] = { x: plan.rose.x + dx * k, y: plan.rose.y + (dx ? -8 : -26) * k, w: 66 * k, h: 74 * k }; }
    }
    if (kit) { const x = rose ? (plan.rose!.x + r + area) / 2 : area / 2, h = rose ? top + 2 * r : 150; plan.lamp = rose ? { x, y: y + (tall ? 62 : 82) } : { x: x - (tall ? 70 : 100), y: y + 74 }; plan.rocker = rose ? { x, y: y + h - (tall ? 58 : 74) } : { x: x + (tall ? 70 : 100), y: y + 74 }; }
    y += (rose ? top + 2 * r : 146) + (tall ? 10 : 14);
  }
  const row3 = tall && short && loose.length === 3, up = row3 ? 45 : tall ? 60 : 82, mid = row3 ? 67 : tall ? 82 : 108;
  const per = row3 ? 3 : tall ? 2 : Math.min(3, Math.max(1, loose.length <= 4 && loose.length !== 3 ? 2 : 3)), cw = area / Math.min(per, Math.max(1, loose.length)), ch = row3 ? 112 : tall ? 132 : 176;
  loose.forEach((s, i) => { const row = Math.floor(i / per), inRow = Math.min(per, loose.length - row * per), col = i % per; at[s.id] = { x: area / 2 + (col - (inRow - 1) / 2) * Math.min(cw, tall ? 176 : 290), y: y + row * ch + mid, w: Math.min(cw, tall ? 176 : 290) - 8, h: ch - 6 }; });
  y += Math.ceil(loose.length / per) * ch;
  // A little bench with one thing on it still gets a big meter.
  if (!tall && y < 430) { const d = (430 - y) / 2; for (const b of Object.values(at)) b.y += d; for (const p of [plan.rose, plan.lamp, plan.rocker]) if (p) p.y += d; y = 430; }
  const meter = tall ? { x: 122, y: y + 96, k: 0.98 } : { x: 772, y: y / 2 - 42, k: 1.32 };
  return { W, H: tall ? y + 192 : y, at, ...plan, meter, up, tile: row3 ? 0.69 : tall ? 1 : 1.42 };
}
/** The three holes in a socket, from its middle: earth at the top, live bottom right, neutral bottom left. */
const HOLES: Record<Pin, Pt> = { E: { x: -2, y: -6 }, L: { x: 14, y: 19 }, N: { x: -18, y: 19 } };
/** Where the two probes land on each thing, from its middle. Dead-wire meters go end to end, or wire to wire. */
function touches(s: BenchSpot, kind: Instrument): [Pt, Pt] {
  if (isRose(s)) return [{ x: 0, y: 0 }, s.art === 'rose-loop' ? { x: 0, y: 88 } : { x: s.art === 'rose-live' ? -68 : 68, y: 70 }];
  if (s.art === 'proving-unit') return [{ x: -31, y: -1 }, { x: 31, y: -1 }];
  if (s.art === 'socket') { const [a, b] = pinsOf(s.name) ?? ['L', 'N']; return [HOLES[a], HOLES[b]]; }
  return kind === 'continuity' ? [{ x: -68, y: -20 }, { x: 68, y: -20 }] : [{ x: 68, y: -20 }, { x: 68, y: 22 }];
}
const Cable = ({ show }: { show?: 'nailed' | 'cut' | 'good' }) => <g>
  {([-1, 1] as const).map(s => <g key={s} transform={`scale(${s} 1)`}>{(['brown', 'bare', 'blue'] as const).map((c, i) => { const y = [-20, 22, 1][i] ; return <StillWire key={c} c={c} w={c === 'bare' ? 5 : 8} d={`M36 ${(i === 2 ? 0 : i ? 7 : -7)}Q48 ${y * .7} 58 ${y}`} tip={`M56 ${y}H70`} />; })}</g>)}
  <rect x={-42} y={-17} width={84} height={34} rx={7} fill={SHEATH['twin-earth'][0]} stroke={SHEATH['twin-earth'][1]} strokeWidth="3" /><path d="M-34-8H34" stroke="#fff" strokeWidth="4" opacity=".5" />
  {(show === 'nailed' || show === 'cut') && <g className="xray"><rect x={-26} y={-15} width={52} height={30} rx={5} fill="#14203a" /><StillWire c="blue" w={4.500} d="M-24 1H24" />{show === 'cut' ? <><StillWire c="brown" w={5} d="M-24-8H-7" tip="M-8-8L-3-5" /><StillWire c="brown" w={5} d="M24-8H7" tip="M8-8L3-11" /><StillWire c="bare" w={4} d="M-24 10H24" /></> : <><StillWire c="brown" w={5} d="M-24-8H24" /><StillWire c="bare" w={4} d="M-24 10H24" /><path d="M-2-32H4V9L1 17L-2 9Z" fill="#c9ced6" stroke="#14203a" strokeWidth="2" /><path d="M-9-33H11" stroke="#14203a" strokeWidth="7" strokeLinecap="round" /><path d="M-8-33H10" stroke="#c9ced6" strokeWidth="3" strokeLinecap="round" /></>}</g>}
</g>;
const Loose = ({ s, show, read }: { s: BenchSpot; show?: boolean; /** smallest type that can be read, in its own units */ read: number }) => s.art === 'proving-unit' ? <g transform="translate(-94.600 -44) scale(.86)"><ProvingArt /></g>
  : s.art === 'socket' ? <g><rect x={-52} y={-45} width={104} height={98} rx={10} fill="#070d1f" opacity=".35" /><rect x={-54} y={-50} width={104} height={98} rx={10} fill="url(#ivory)" stroke="#a89f8c" strokeWidth="2" /><g transform="translate(-2 0)"><rect x={-5} y={-18} width={10} height={20} rx={2} fill="#1d1a14" /><rect x={-26} y={14} width={20} height={9} rx={2} fill="#1d1a14" /><rect x={6} y={14} width={20} height={9} rx={2} fill="#1d1a14" /><Rocker x={34} y={-28} w={17} h={18} on mark />{pinsOf(s.name) && ([['E', 0, -24], ['N', -39, 24], ['L', 36, 24]] as const).map(([t, x, y]) => <text key={t} x={x} y={y} fontSize={Math.max(14, read)} fontWeight={800} textAnchor="middle" fill="#14203a" className="nosel">{t}</text>)}</g></g>
  : <g transform="scale(1.06)"><Cable show={show ? s.wiring ?? 'good' : undefined} /></g>;

/** Glides from where it was to where it's going. Straight there with motion off. */
function useGlide(to: number[], calm: boolean) {
  const [v, setV] = useState(to), from = useRef(to), key = to.map(n => Math.round(n)).join();
  useEffect(() => {
    if (calm) { from.current = to; setV(to); return; } const a = from.current, t0 = performance.now(); let id = 0;
    const go = () => { const f = Math.min(1, (performance.now() - t0) / 240), e = 1 - (1 - f) ** 3, n = to.map((x, i) => a[i] + (x - a[i]) * e); from.current = n; setV(n); if (f < 1) id = requestAnimationFrame(go); };
    id = requestAnimationFrame(go);
    const safe = setTimeout(() => { from.current = to; setV(to); }, 300); // a page nobody is watching doesn't animate
    return () => { cancelAnimationFrame(id); clearTimeout(safe); };
  }, [key, calm]); // eslint-disable-line
  return v;
}
/** Screen pixels per drawing unit, so names can stay readable however far the bench has shrunk. */
function useScale(el: RefObject<SVGSVGElement | null>, w: number, h: number) { const [k, set] = useState(1); useLayoutEffect(() => { const e = el.current; if (!e) return; const f = () => { const s = Math.min(e.clientWidth / w, e.clientHeight / h); if (s > 0) set(s); }; f(); const ro = new ResizeObserver(f); ro.observe(e); return () => ro.disconnect(); }); return k; }
/** The clear screen Mo stands you behind when something's about to go off. */
const Screen = ({ w, h, tall, sooty }: { w: number; h: number; tall: boolean; sooty: boolean }) => { const b = tall ? 9 : 14, pw = tall ? 116 : 168, ph = tall ? 24 : 34; return <g pointerEvents="none" aria-hidden="true" data-screen>
  <rect x={0} y={b / 2} width={w} height={h - b} rx={12} fill="#bfe3ff" opacity=".13" /><g fill="#fff" opacity=".13"><path d={`M${w * .1} 0H${w * .24}L${w * .06} ${h}H4V${h * .56}Z`} /><path d={`M${w * .62} 0H${w * .68}L${w * .5} ${h}H${w * .44}Z`} /></g>
  {sooty && <g fill="#17191f" opacity=".45">{[[.16, .2, 7], [.3, .1, 4], [.42, .3, 5], [.7, .16, 6], [.82, .34, 4], [.58, .44, 3], [.24, .46, 4]].map(([x, y, r]) => <ellipse key={x} cx={w * x} cy={h * y} rx={r * (tall ? 1 : 1.7)} ry={r * (tall ? 1.3 : 2.2)} />)}</g>}
  <rect x={0} y={b / 2} width={w} height={h - b} rx={12} fill="none" stroke="#14203a" strokeWidth={b + 5} /><rect x={0} y={b / 2} width={w} height={h - b} rx={12} fill="none" stroke="#aeb7c4" strokeWidth={b} />
  {[[1, b], [w - 1, b], [1, h - b], [w - 1, h - b]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={b * .42} fill="#5c6674" stroke="#14203a" strokeWidth="1.500" />)}
  <g transform={`translate(${w - pw - b} ${h - ph})`}><rect width={pw} height={ph} rx={6} fill="#f5ea0a" stroke="#14203a" strokeWidth="3" /><text x={pw / 2} y={ph * .69} fontSize={tall ? 15 : 21} fontWeight={800} textAnchor="middle" fill="#14203a">Safety screen</text></g>
</g>; };
const upright = typeof matchMedia === 'function' ? matchMedia('(max-width: 760px) and (orientation: portrait)') : null;
const squat = typeof matchMedia === 'function' ? matchMedia('(max-width: 760px) and (max-height: 700px) and (orientation: portrait)') : null;
/** A phone on its side: drawings get about 200px of height, so their words need to be drawn bigger. */
export const isSquat = () => typeof matchMedia === 'function' && matchMedia('(max-height: 500px) and (min-width: 600px)').matches;
export function useTall() { const [t, set] = useState(!!upright?.matches); useEffect(() => { const f = () => set(!!upright?.matches); upright?.addEventListener?.('change', f); return () => upright?.removeEventListener?.('change', f); }, []); return t; }

export function Test({ step, done, win, miss, say }: StepProps<'test'>) {
  const calm = useReducedMotion(), tall = useTall(), many = step.meters.length > 1;
  const [mid, setMid] = useState<string | null>(many ? null : step.meters[0].id), [sid, setSid] = useState<string | null>(null), [light, setLight] = useState(false), [seen, setSeen] = useState<(BenchReading & { n: number }) | null>(null), [burnt, setBurnt] = useState(false), [soot, setSoot] = useState<string[]>([]), [caught, setCaught] = useState(false), [known, setKnown] = useState<string[]>([]), [boom, setBoom] = useState<{ id: number; at: Pt } | null>(null), [tried, setTried] = useState<number[]>([]), [fresh, setFresh] = useState(0), [issue, setIssue] = useState(0);
  const { later, drop } = useLater(), log = useRef<number[]>([]), over = useRef(done); over.current = done;
  const meter = step.meters.find(m => m.id === mid) ?? null, spot = step.spots.find(s => s.id === sid) ?? null, p = benchPlan(step.spots, !!step.lightSwitch, tall, !!squat?.matches), kind = meter?.instrument ?? 'voltage-indicator', n = nextTry(step, tried), svg = useRef<SVGSVGElement>(null), read1 = 13.8 / useScale(svg, p.W, p.H);
  const spotAt = (s: BenchSpot) => ({ x: p.at[s.id].x, y: p.at[s.id].y, k: isRose(s) ? p.rose!.k : p.tile });

  // Every fresh touch is a fresh reading, and so is flicking the light while the probes are on.
  useEffect(() => {
    setSeen(null); setCaught(false); if (!meter || !spot || burnt) return;
    const t = setTimeout(() => {
      const r = benchRead(meter, spot, light), hit = tryMet(step, log.current, meter.id, spot.id, light), a = spotAt(spot);
      setSeen({ ...r, n: Date.now() }); if (!r.bang && !r.lie && !meter.broken) setKnown(k => k.includes(spot.id) ? k : [...k, spot.id]);
      if (r.bang) { setBurnt(true); setSoot(x => [...x, spot.id]); setBoom({ id: Date.now(), at: { x: a.x, y: a.y } }); sound.bang(); sound.crackle(); useGame.getState().countBang(); }
      else if (r.display === '230 V') sound.beep(); else if (meter.instrument === 'voltage-indicator') sound.tick(); else sound.relay();
      if (r.lie) { drop(); later(1500, () => { setCaught(true); sound.crackle(); }); }
      const wait = r.bang ? 1300 : r.lie ? 1700 : 350;
      if (over.current) return;
      if (hit < 0) { if (r.bang) { miss(); later(wait, () => say(`${r.means} Mind you, that’s how everybody learns it.`, 'worried')); } return; }
      log.current = [...log.current, hit]; setTried(log.current); const line = step.tries[hit].say, all = log.current.length === step.tries.length; if (!r.bang && !r.lie) sound.tickGood();
      later(wait, () => say(line, r.bang ? 'shocked' : r.lie ? 'worried' : 'happy')); if (all) later(wait + (r.bang || r.lie ? 1500 : 900), () => win(line));
    }, calm ? 60 : 330);
    return () => clearTimeout(t);
  }, [mid, sid, light, burnt, fresh]); // eslint-disable-line

  const take = (m: BenchMeter) => { if (burnt && m.id === mid) return; sound.pick(); setMid(m.id); setSid(null); setBurnt(false); setFresh(fresh + 1); };
  const another = () => { sound.pick(); setIssue(issue + 1); setBurnt(false); setSid(null); setFresh(fresh + 1); };
  const touch = (s: BenchSpot) => { if (!meter) { say('Pick up a meter first.', 'thinking'); return; } if (burnt) { say('That one’s had it. Take a new one.', 'thinking'); return; } sound.hover(); setSid(s.id); setFresh(fresh + 1); };
  const flick = () => { sound.rocker(); if (!light) later(60, () => sound.lightOn()); setLight(!light); };

  // Leads run from the meter to its probes, and the probes rest beside it until they're wanted.
  const ends = LEADS[kind].map(([x, y]) => ({ x: p.meter.x + x * p.meter.k, y: p.meter.y + y * p.meter.k })), rest = tall ? [{ x: 262, y: p.H - 178 }, { x: 304, y: p.H - 178 }] : [{ x: 640, y: p.H - 100 }, { x: 684, y: p.H - 100 }];
  const goal = meter && spot ? touches(spot, kind).map(q => { const a = spotAt(spot); return { x: a.x + q.x * a.k, y: a.y + q.y * a.k }; }) : rest;
  // In a socket the right-hand probe leans right, or they'd cross. The one in the earth hole comes in from the side, clear of the hole that isn't being tested.
  const lean = spot ? (tall ? [158, 202] : [118, 158]) : [180, 180]; if (spot?.art === 'socket') { const right = goal[0].x < goal[1].x; if (right) lean.reverse(); (pinsOf(spot.name) ?? []).forEach((pin, i) => { if (pin === 'E') lean[i] = right ? 108 : 252; }); }
  const [ax, ay, bx, by, wa, wb] = useGlide([goal[0].x, goal[0].y, goal[1].x, goal[1].y, lean[0], lean[1]], calm), pk = tall ? 0.86 : 1.05;
  const lead = (i: number, x: number, y: number, a: number) => { const r = (a - 90) * Math.PI / 180, tx = x + Math.cos(r) * 84 * pk, ty = y + Math.sin(r) * 84 * pk, e = ends[i]; return tall ? `M${tx} ${ty}C${tx + Math.cos(r) * 46} ${ty + Math.sin(r) * 46} ${e.x - 30} ${e.y + 26} ${e.x} ${e.y}` : `M${tx} ${ty}C${tx + Math.cos(r) * 60} ${Math.max(ty + 40, p.H - 20)} ${e.x - 110} ${p.H + 30 + i * 24} ${e.x} ${e.y}`; };
  const lit = seen && !seen.bang && !seen.lie && seen.display === '230 V', read = burnt ? '' : seen?.display ?? (spot ? '. . .' : '- - -');
  const means = burnt ? 'That meter’s finished.' : caught ? 'It said 0 V, and it was lying. That was live all along.' : seen?.means ?? (!meter ? 'Pick up a meter.' : spot ? 'Reading…' : 'Now touch it to something.');
  const about = (s: BenchSpot) => { const b = p.at[s.id], rose = isRose(s); return { b, rose, want: !!step.inOrder && !done && !burnt && n >= 0 && step.tries[n].spot === s.id && sid !== s.id && (!many || mid === step.tries[n].meter), top: rose ? p.rose!.y - 111 * p.rose!.k - 10 : b.y - p.up }; };
  return <div className={`lab-test${tall ? ' tall' : ''}`}>
    {many && <div className="metertray" role="group" aria-label="Meters">{step.meters.map(m => <button key={m.id} className={step.inOrder && !done && n >= 0 && step.tries[n].meter === m.id && mid !== m.id && !burnt ? 'beckon' : ''} aria-pressed={mid === m.id} onClick={() => take(m)}><svg viewBox="-126 -100 252 200" aria-hidden="true"><MeterFace kind={m.instrument} display="" /></svg><b>{m.name}</b></button>)}</div>}
    <p className="benchnote try" aria-live="polite">{n < 0 ? 'All tried. Poke about as long as you like.' : <><b>{tried.length + 1} of {step.tries.length}</b> {tryWords(step, n)}</>}</p>
    <div className={`teststage${boom && burnt ? ' jolted' : ''}`} key={boom ? `b${boom.id}` : 'calm'}>
      <svg ref={svg} viewBox={`0 0 ${p.W} ${p.H}`} role="group" aria-label="The bench">
        {step.lightSwitch && p.lamp && <g><path d={p.rose ? `M${p.rose.x + 68 * p.rose.k} ${p.rose.y + 10}Q${p.rose.x + 96 * p.rose.k} ${p.lamp.y - 60} ${p.lamp.x} ${p.lamp.y - 46}` : `M${p.lamp.x} ${p.lamp.y - 46}V0`} fill="none" stroke="#14203a" strokeWidth="10" strokeLinecap="round" /><path d={p.rose ? `M${p.rose.x + 68 * p.rose.k} ${p.rose.y + 10}Q${p.rose.x + 96 * p.rose.k} ${p.lamp.y - 60} ${p.lamp.x} ${p.lamp.y - 46}` : `M${p.lamp.x} ${p.lamp.y - 46}V0`} fill="none" stroke="#f1ece0" strokeWidth="6" strokeLinecap="round" />
          {light && <circle cx={p.lamp.x} cy={p.lamp.y} r={tall ? 84 : 130} fill="url(#glow)" />}<g transform={`translate(${p.lamp.x} ${p.lamp.y})`}><Bulb level={light ? 1 : 0} r={tall ? 27 : 36} /></g></g>}
        {p.rose && <g transform={`translate(${p.rose.x} ${p.rose.y}) scale(${p.rose.k})`}><RoseBody />{([[-68, -8], [0, -26], [68, -8], [0, 62]] as const).map(([x, y], i) => <Screw key={i} x={x} y={y} r={11} rot={i * 47 + 20} fill="url(#brass)" />)}</g>}
        {step.lightSwitch && p.rocker && <g transform={`translate(${p.rocker.x} ${p.rocker.y}) scale(${tall ? 1 : 1.3})`} {...presses(`Light switch, ${light ? 'on' : 'off'}. Flick it`, flick)}><rect x={-46} y={-54} width={92} height={108} fill="transparent" /><rect x={-40} y={-42} width={84} height={84} rx={9} fill="#070d1f" opacity=".35" /><rect x={-42} y={-46} width={84} height={84} rx={9} fill="url(#ivory)" stroke="#a89f8c" strokeWidth="2" /><Rocker x={0} y={-4} w={28} h={44} on={light} /><text y={56} fontSize={Math.max(15, read1 / (tall ? 1 : 1.3))} fontWeight={700} textAnchor="middle" fill="#fff" stroke="#14203a" strokeWidth="4" paintOrder="stroke" className="nosel">{light ? 'Light on' : 'Light off'}</text></g>}
        {step.spots.map(s => { const a = spotAt(s), { b, rose, want, top } = about(s);
          return <g key={s.id} {...presses(`${s.name}. Touch the probes to it`, () => touch(s))} data-spot={s.id}>
            {rose ? <rect x={b.x - b.w / 2} y={top - 40} width={b.w} height={a.y + 40 - top + 40} fill="transparent" /> : <rect x={b.x - b.w / 2} y={top - 22} width={b.w} height={b.h} rx={14} fill="#0a1228" opacity=".32" />}
            {!rose && <g transform={`translate(${a.x} ${a.y}) scale(${a.k})`}><Loose s={s} show={known.includes(s.id)} read={read1 / a.k} /></g>}
            {rose && <path d={`M${b.x} ${top + 5}V${a.y - 14 * a.k}`} stroke="#14203a" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" />}
            {(want || sid === s.id) && <circle cx={a.x} cy={a.y} r={rose ? 21 * a.k : 1} fill="none" stroke="#fff94a" strokeWidth={rose ? 6 : 0} className={want ? 'wantring' : undefined} />}
            {soot.includes(s.id) && <path transform={`translate(${a.x} ${a.y}) scale(${tall ? 1 : 1.4})`} d="M-26-6L-14-10-16-24-4-14 6-28 9-13 25-17 15-4 28 6 12 8 14 22 1 13-10 24-11 10-27 11-16 2Z" fill="#17191f" opacity=".6" pointerEvents="none" />}
          </g>; })}
        {/* leads go behind the meter, so they never cross what it says */}
        {meter && <g pointerEvents="none" fill="none" strokeLinecap="round">{([[0, ax, ay, wa, '#dc3127'], [1, bx, by, wb, '#2b3245']] as const).map(([i, x, y, a, c]) => <g key={i}><path d={lead(i, x, y, a)} stroke="#14203a" strokeWidth="8.500" /><path d={lead(i, x, y, a)} stroke={c} strokeWidth="5" /></g>)}</g>}
        {/* names sit on top of the leads, so a lead never hides the next thing to touch */}
        <g pointerEvents="none">{step.spots.map(s => { const { b, rose, want, top } = about(s); return <g key={s.id} className={want ? 'wantname' : undefined}><Lines t={s.name} x={b.x} y={top} size={Math.max(tall ? 15.500 : 20, read1)} max={rose ? 9 : tall ? 20 : 26} lines={rose ? 2 : 1} fill={want ? '#fff94a' : '#fff'} up /></g>; })}</g>
        {/* the meter in your hand */}
        {meter && <g key={`${mid}${issue}`} className="meterin"><g transform={`translate(${p.meter.x} ${p.meter.y}) scale(${p.meter.k})`}><MeterFace kind={kind} display={read} lamps={lit ? 5 : 0} hot={!!lit} burnt={burnt} /></g></g>}
        {burnt && <g transform={`translate(${p.meter.x} ${p.meter.y - 20})`}>{[-50, -10, 34, 62].map((x, i) => <g key={x} transform={`translate(${x} 0)`}><circle r={16 + i * 2} className="labsmoke" style={{ animationDelay: `${i * -0.55}s` }} /></g>)}</g>}
        {meter && <g pointerEvents="none" fill="none" strokeLinecap="round">{([[0, ax, ay, wa], [1, bx, by, wb]] as const).map(([i, x, y, a]) => <g key={i} transform={`translate(${x} ${y}) rotate(${a}) scale(${pk})`}><Probe c={i ? 'black' : 'red'} /></g>)}</g>}
        {lit && spot && <circle cx={spotAt(spot).x} cy={spotAt(spot).y} r={tall ? 46 : 66} fill="#ff4a2e" opacity=".22" pointerEvents="none" />}
        {caught && spot && (() => { const a = spotAt(spot), w = tall ? 1 : 1.35, y = a.y + (tall ? 44 : 60); return <g pointerEvents="none"><g transform={`translate(${a.x} ${a.y}) scale(${tall ? 0.56 : 0.8})`}><circle r={104} fill="#ff4a2e" opacity=".3" /><Arcs r={104} /></g><g className="stampin"><g transform={`translate(${Math.max(112 * w, Math.min(p.W - 112 * w, a.x))} ${y}) rotate(-4) scale(${w})`}><rect x={-106} y={-19} width={212} height={38} rx={8} fill="#b3231b" stroke="#fff" strokeWidth="3" /><text y={7} fontSize={20} fontWeight={800} textAnchor="middle" fill="#fff">LIVE ALL ALONG</text></g></g></g>; })()}
        {boom && burnt && <g transform={`translate(${Math.max(80, Math.min(p.W - 80, boom.at.x))} ${boom.at.y}) scale(${tall ? 0.72 : 1.05})`}><FxLayer fx={[{ id: boom.id, kind: 'bang', at: { x: 0, y: 0 } }]} /></g>}
        {behindScreen(step) && <Screen w={p.W} h={p.H} tall={tall} sooty={soot.length > 0} />}
      </svg>
      <div className="reads"><p aria-live="polite" className={caught || burnt ? 'grave' : ''}>{meter && !burnt && seen && !caught && <span className="sr">{meter.name} says {seen.display}. </span>}{means}</p>
        {burnt && <button className="btn go" onClick={another}><span className="face"><Portrait who={boss} mood="cheeky" /></span>Take a new one</button>}</div>
      {boom && burnt && <div className="flash" key={boom.id} />}
    </div>
    <span className="sr">{meter ? `${lower(meter.name)} in hand.` : ''}</span>
  </div>;
}
