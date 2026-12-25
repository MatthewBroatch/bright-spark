/** A row of sockets, with the amps written on every length of cable. Feed it one way, bring it home, then snip it. */
import { useEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import { CARRIES } from '../../shared/lab';
import { sound } from '../audio/sound';
import { ApplianceArt } from '../board/appliances';
import { Breaker } from '../board/devices';
import { StillWire } from '../board/tools';
import { ItemArt } from '../scenes/zones';
import { Flames, Sheath, Smoke } from './breaker';
import { Lines, lower, presses, useLater } from './doing';
import { tidy } from './logic';
import { heatOf, lengths, loadAmps, runsHome, warmTo } from './power';
import type { StepProps } from './steps';
import { isSquat, useTall } from './testing';

const INK = '#14203a';
/** Where the board, the sockets and every length go, in drawing units. Length 0 leaves the board; the last one comes home. */
export function ringPlan(n: number, tall: boolean) {
  const W = tall ? 360 : 960, H = tall ? 378 : 440, cell = (W - (tall ? 8 : 120)) / n, x = (i: number) => W / 2 + (i - (n - 1) / 2) * cell, row = tall ? 210 : 240, board = { x: W / 2, y: tall ? 73 : 82, w: tall ? 116 : 170, h: tall ? 142 : 156 }, run = board.y - (tall ? 18 : 24), r = 16;
  const out = `M${board.x - board.w / 2} ${run}H${x(0) + r}Q${x(0)} ${run} ${x(0)} ${run + r}V${row}`, home = `M${x(n - 1)} ${row}V${run + r}Q${x(n - 1)} ${run} ${x(n - 1) - r} ${run}H${board.x + board.w / 2}`;
  const loose = `M${x(n - 1)} ${row}V${run + 74}Q${x(n - 1)} ${run + 44} ${x(n - 1) - (tall ? 12 : 40)} ${run + 34}`, tip = { x: x(n - 1) - (tall ? 12 : 40), y: run + 34 };
  const paths = [out, ...Array.from({ length: n - 1 }, (_, i) => `M${x(i)} ${row}H${x(i + 1)}`), home];
  const chips = [{ x: x(0), y: run + (tall ? 62 : 80) }, ...Array.from({ length: n - 1 }, (_, i) => ({ x: (x(i) + x(i + 1)) / 2, y: row - (tall ? 46 : 58) })), { x: x(n - 1), y: run + (tall ? 62 : 80) }];
  return { W, H, cell, x, row, board, run, paths, chips, loose, tip };
}
export function RingBench({ step, done, win, say }: StepProps<'ring'>) {
  const n = step.sockets.length, tall = useTall(), big = !tall && isSquat(), p = ringPlan(n, tall), carry = CARRIES[step.csa] ?? 0, k = tall ? 1 : 1.32, { later } = useLater(), svg = useRef<SVGSVGElement>(null);
  const [on, setOn] = useState<boolean[]>(() => step.sockets.map((_, i) => step.goal !== 'one-way' && !!step.loads[i])), [gap, setGap] = useState<number | null>(step.goal === 'gap' ? null : n), [held, setHeld] = useState(false), [at, setAt] = useState<{ x: number; y: number } | null>(null), drag = useRef<{ x: number; y: number; moved: boolean } | null>(null), ate = useRef(0);
  const amps = lengths(step.loads, on, gap), [heat, setHeat] = useState<number[]>(() => amps.map(a => (step.goal === 'bring-home' ? heatOf(a, step.csa) : 0))), [cooked, setCooked] = useState(false), all = step.loads.every((_, i) => on[i]), total = amps[0] + (gap === n ? 0 : amps[n]), worst = amps.reduce((b, a, i) => (a > amps[b] ? i : b), 0), hot = amps[worst] > carry + 1e-6, now = useRef(amps), fizz = useRef(false), back = runsHome(amps, loadAmps(step.loads, on), gap); now.current = amps;
  useEffect(() => { let last = performance.now(); const id = setInterval(() => { const t = performance.now(), dt = Math.min(.15, (t - last) / 1000); last = t; setHeat(h => (h.every((v, i) => Math.abs(v - heatOf(now.current[i], step.csa)) < .004) ? h : h.map((v, i) => warmTo(v, heatOf(now.current[i], step.csa), dt)))); }, 60); return () => clearInterval(id); }, [step.csa]);
  useEffect(() => { if (hot && !fizz.current) { fizz.current = true; sound.sizzle(); } if (!hot) fizz.current = false; }, [hot]);
  // One way: everything's in, and the first length has had enough.
  useEffect(() => { if (step.goal !== 'one-way' || !all || cooked) return; const h = setTimeout(() => { setCooked(true); sound.crackle(); later(2000, () => win(`Speeded up, that. In a real wall it’s slower, and **nobody sees it happening**.`)); }, 3400); return () => clearTimeout(h); }, [all, cooked]); // eslint-disable-line
  const plug = (i: number) => { if (step.goal !== 'one-way' || cooked || done || !step.loads[i]) return; if (on[i]) sound.rocker(); else { sound.relay(); later(90, () => sound.clunk()); } setOn(on.map((v, j) => (j === i ? !v : v))); };
  const join = () => { setHeld(false); setAt(null); if (gap === null) return; sound.nip(); later(140, () => sound.clunk()); setGap(null); say(null); later(2800, () => win()); };
  const pick = () => { if (performance.now() - ate.current < 300 || gap !== n || done) return; sound.pick(); setHeld(!held); };
  const snip = (i: number) => { if (step.goal !== 'gap' || gap !== null) return; sound.snip(); setGap(i); if (!done) later(3200, () => win()); };
  const mend = () => { sound.nip(); setGap(null); };
  const down = (e: RPE) => { if (e.button > 0) return; drag.current = { x: e.clientX, y: e.clientY, moved: false }; };
  useEffect(() => {
    const local = (e: PointerEvent) => { const r = svg.current!.getBoundingClientRect(), s = Math.min(r.width / p.W, r.height / p.H); return { x: (e.clientX - r.left - (r.width - p.W * s) / 2) / s, y: (e.clientY - r.top - (r.height - p.H * s) / 2) / s }; };
    const mv = (e: PointerEvent) => { const d = drag.current; if (!d || (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 9)) return; if (!d.moved) sound.pick(); d.moved = true; setHeld(true); setAt(local(e)); };
    const up = (e: PointerEvent) => { const d = drag.current; drag.current = null; if (!d?.moved) return; ate.current = performance.now(); setAt(null); const q = local(e); if (e.type === 'pointerup' && Math.abs(q.x - p.board.x) < p.board.w * .8 && Math.abs(q.y - p.board.y) < p.board.h * .75) join(); else setHeld(false); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); return () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
  });
  const left = step.loads.filter((_, i) => !on[i]).length, home = step.goal === 'bring-home', loose = gap === n && step.goal !== 'gap', tip = at ?? p.tip, looseD = at ? `M${p.x(n - 1)} ${p.row}Q${p.x(n - 1)} ${(p.row + at.y) / 2} ${at.x} ${at.y}` : p.loose;
  const note = step.goal === 'one-way' ? cooked ? `Cooked. And the breaker never moved: ${tidy(total)} is less than ${step.breaker}.` : all ? `${tidy(amps[0])} amps in cable that carries ${carry}. The breaker says fine.` : left < step.loads.length ? `${left} more to plug in. This cable carries ${carry} amps.` : 'Tap a socket to plug something in'
    : home ? gap === null ? `${tidy(amps[worst])} amps at the most now, and it carries ${carry}` : held ? 'Now tap the empty screw on the board' : 'Tap the loose end' : gap === null ? 'Pick any length and snip it' : hot ? `All still on. But that’s ${tidy(amps[worst])} amps in cable that carries ${carry}.` : `Everything’s still on. Read the numbers: one way holds ${tidy(amps[worst])} amps.`;
  const mid = (i: number): [number, number] => (i === 0 || i === n ? [p.x(i ? n - 1 : 0), p.row - 60 * k] : [(p.x(i - 1) + p.x(i)) / 2, p.row]);
  return <div className={`lab-ring lab-fill${done ? ' done' : ''}`}><svg ref={svg} viewBox={`0 0 ${p.W} ${p.H}`} role="group" aria-label={`${n} sockets fed from a ${step.breaker} amp breaker`}>
    {p.paths.map((d, i) => (i === n && loose ? null : i === gap ? null : <Sheath key={i} d={d} w={13 * k} amps={amps[i]} heat={heat[i]} cooked={cooked && i === worst} back={back[i]} />))}
    {gap !== null && !loose && <Snipped d={p.paths[gap]} at={mid(gap)} up={gap === 0 || gap === n} w={13 * k} />}
    {loose && <g {...(home && !done ? presses(held ? 'The loose end, in your hand' : 'The loose end of the last length. Pick it up', pick) : {})} onPointerDown={home ? down : undefined} style={{ touchAction: home ? 'none' : undefined }} data-loose="1">
      {held && <path d={looseD} fill="none" stroke="#fff94a" strokeWidth={13 * k + 16} strokeLinecap="round" />}<Sheath d={looseD} w={13 * k} /><g transform={`translate(${tip.x} ${tip.y})`}>{(['brown', 'bare', 'blue'] as const).map((c, i) => <StillWire key={c} c={c} w={c === 'bare' ? 3.5 : 6} d={`M3 ${(i - 1) * 3}Q-8 ${(i - 1) * 6 - 3} -17 ${(i - 1) * 11 - 6}`} tip={`M-16 ${(i - 1) * 11 - 6}h-8`} />)}</g>
      <rect x={p.x(n - 1) - (tall ? 58 : 90)} y={p.run + 4} width={tall ? 88 : 130} height={p.row - p.run - (tall ? 42 : 60)} fill="transparent" /></g>}
    {p.paths.map((_, i) => { if (loose && i === n) return null; const h = heat[i]; return h > .4 || (cooked && i === worst) ? <g key={i}><Smoke at={[[mid(i)[0], mid(i)[1] - 8], [mid(i)[0] + 14, mid(i)[1] - 26], [mid(i)[0] - 10, mid(i)[1] + 14]]} k={k} />{cooked && i === worst && <Flames at={[[mid(i)[0], mid(i)[1] + 6, .62 * k], [mid(i)[0], mid(i)[1] - 34 * k, .5 * k]]} />}</g> : null; })}
    {/* the board */}
    <g transform={`translate(${p.board.x} ${p.board.y})`}><rect x={-p.board.w / 2} y={-p.board.h / 2} width={p.board.w} height={p.board.h} rx={9} fill="#070d1f" opacity=".4" transform="translate(3 6)" /><rect x={-p.board.w / 2} y={-p.board.h / 2} width={p.board.w} height={p.board.h} rx={9} fill="url(#metalCase)" stroke="#59606c" strokeWidth="2.5" />
      <g transform={`translate(0 ${(tall ? -18.5 : -13) * k}) scale(${(tall ? .92 : .82) * k})`}><Breaker x={0} on label={`B${step.breaker}`} /></g>
      {([-1, 1] as const).map(s => <circle key={s} cx={s * (p.board.w / 2 - 14)} cy={p.run - p.board.y} r={8 * k} fill="url(#brass)" stroke="#6b4c17" strokeWidth="2" />)}
      {home && gap !== null && held && <circle cx={p.board.w / 2 - 14} cy={p.run - p.board.y} r={17 * k} fill="none" stroke="#fff94a" strokeWidth="6" className="wantring" />}</g>
    {home && gap !== null && held && <g {...presses('The empty screw on the board', join)} data-home="1"><rect x={p.board.x - p.board.w / 2 - 6} y={p.board.y - p.board.h / 2} width={p.board.w + 12} height={p.board.h} fill="transparent" /></g>}
    {step.sockets.map((name, i) => { const l = step.loads[i], can = step.goal === 'one-way' && !!l && !cooked && !done; return <g key={i} {...(can ? presses(on[i] ? `${name}: unplug the ${lower(l.name)}` : `${name}: plug in the ${lower(l.name)}`, () => plug(i)) : {})} data-socket={i}><g transform={`translate(${p.x(i)} ${p.row})`}><rect x={-p.cell / 2 + 3} y={-34 * k} width={p.cell - 6} height={(tall ? 188 : 190)} rx={12} fill="transparent" />
      <g transform={`scale(${.62 * k})`}><ItemArt art="socket" name={name} /></g>{l && <g transform={`translate(0 ${72 * k})`} opacity={on[i] ? 1 : .55}>{on[i] && <path d={`M0 ${-66 * k}V${-34 * k}`} stroke={INK} strokeWidth={8 * k} strokeLinecap="round" />}{on[i] && <path d={`M0 ${-66 * k}V${-34 * k}`} stroke="#f1ece0" strokeWidth={4.5 * k} strokeLinecap="round" />}<g transform={`scale(${Math.min(.56 * k, p.cell / 150)})`}><ApplianceArt art={l.art} name={l.name} on={on[i]} level={1} /></g></g>}
      <Lines t={name} x={0} y={tall ? 132 : 164} size={big ? 28 : 18} max={Math.max(7, Math.floor(p.cell / (tall ? 8.4 : 10)))} fill="#fff" /></g></g>; })}
    {/* readings go on last, so nothing covers a number. In the snipping step they're what you tap. */}
    {p.chips.map((c, i) => { if (loose && i === n) return null; const over = amps[i] > carry + 1e-6, gone = i === gap, fs = big ? 28 : tall ? 18 : 20, t = gone ? 'Gap' : `${tidy(amps[i])} A`, w = Math.max(44, t.length * fs * .62 + 10), can = step.goal === 'gap' && gap === null; return <g key={i} {...(can ? presses(`Length ${i + 1} of ${n + 1}, ${tidy(amps[i])} amps. Snip it`, () => snip(i)) : {})} data-length={i}>{can && <><path d={p.paths[i]} fill="none" stroke="transparent" strokeWidth="44" /><rect x={c.x - 30} y={c.y - 24} width={60} height={48} fill="transparent" /></>}
      <g transform={`translate(${c.x} ${c.y})`}><rect x={-w / 2} y={-fs * .9} width={w} height={fs * 1.8} rx={8} fill={over ? '#fff94a' : gone ? '#b3231b' : INK} stroke={over ? '#b3231b' : '#fff'} strokeWidth={over ? 4 : 2.5} /><text y={fs * .36} fontSize={fs} fontWeight={800} textAnchor="middle" fill={over ? INK : '#fff'} className="nosel">{t}</text></g></g>; })}
  </svg><p className={`benchnote${hot || cooked ? ' grave' : ''}`} aria-live="polite">{note}</p>
    {step.goal === 'gap' && gap !== null && <button className="btn small mend" onClick={mend}>Mend it, and snip another</button>}
  </div>;
}
const Snipped = ({ d, at, up, w }: { d: string; at: [number, number]; up: boolean; w: number }) => <g><Sheath d={d} w={w} /><g transform={`translate(${at[0]} ${at[1]}) rotate(${up ? 90 : 0})`}><rect x={-13} y={-w / 2 - 4} width={26} height={w + 8} fill="#5a4030" />{[-1, 1].map(s => <path key={s} d={`M${s * 13} ${-w / 4}h${-s * 6}M${s * 13} ${w / 4}h${-s * 5}`} stroke="#f0b988" strokeWidth="3.5" strokeLinecap="round" />)}</g></g>;
