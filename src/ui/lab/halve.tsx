/** A long run of joints with a break hiding in it. Every test clears one side; start in the middle and it clears half. */
import { useState } from 'react';
import { sound } from '../audio/sound';
import { Text } from '../board/bits';
import { ApplianceArt } from '../board/appliances';
import { hide, testJoint, type Hunt } from './hands';
import { presses, useLater } from './doing';
import type { StepProps } from './steps';
import { useTall } from './testing';

const INK = '#14203a';
let last = 0;
/** Where each joint sits, up and down the rows like a snake, and the cable into, between and out of them. */
export function runPlan(n: number, tall: boolean) {
  const cols = tall ? 4 : 6, W = tall ? 364 : 1040, cell = W / cols, step = tall ? 104 : 150, top = tall ? 82 : 104, r = tall ? 33 : 46;
  const at = Array.from({ length: n }, (_, i) => { const row = Math.floor(i / cols), c = i % cols; return { x: cell * ((row % 2 ? cols - 1 - c : c) + .5), y: top + row * step }; }), end = at[n - 1], H = end.y + (tall ? 118 : 150);
  const runs = [`M${at[0].x} 0V${at[0].y}`, ...at.slice(1).map((p, i) => `M${at[i].x} ${at[i].y}L${p.x} ${p.y}`), `M${end.x} ${end.y}V${H - 62}`];
  return { W, H, r, at, runs, lamp: { x: end.x, y: H - (tall ? 38 : 48) } };
}
export function Halve({ step, done, win, say }: StepProps<'halve'>) {
  const tall = useTall(), p = runPlan(step.joints, tall), { later } = useLater(), [h, setH] = useState<Hunt>(() => ({ lo: 0, hi: step.joints + 1, tests: 0, at: null })), [gap] = useState(() => (last = hide(step.joints, last))), found = h.hi - h.lo === 1;
  const tap = (i: number) => {
    if (found || done) return; if (i <= h.lo || i >= h.hi) { sound.tick(); say(`You already know about joint ${i}. ${i <= h.lo ? 'Power gets that far.' : 'It’s dead that far along.'}`, 'thinking'); return; }
    const n = testJoint(h, gap, i), lit = n.lo === i; setH(n); if (lit) sound.lightOn(); else sound.relay();
    if (n.hi - n.lo > 1) { say(lit ? `Joint ${i} lights. Power gets this far, so it’s further on.` : `Joint ${i} is dark. The break’s somewhere before it.`, 'happy'); return; }
    say(`Joint ${n.lo} lights, and joint ${n.hi} is dark. Got it: it’s between those two.`, 'proud'); later(700, () => sound.crackle()); later(2600, () => win(`${n.tests} ${n.tests === 1 ? 'test' : 'tests'}. ${n.tests <= step.par ? step.says.quick : step.says.slow}`));
  };
  const mid = found && { x: (p.at[h.lo - 1].x + p.at[h.lo].x) / 2, y: (p.at[h.lo - 1].y + p.at[h.lo].y) / 2, turn: p.at[h.lo - 1].x === p.at[h.lo].x ? 90 : 0 }, t = tall ? 1 : 1.35;
  return <div className="lab-halve">
    <svg viewBox={`0 0 ${p.W} ${p.H}`} role="group" aria-label="A long run of joints, with a break in it somewhere">
      {p.runs.map((d, i) => { const off = i < h.lo || i >= h.hi; return <g key={i} className="halfway" opacity={off && !done ? .3 : 1} fill="none"><path d={d} stroke="#5b626f" strokeWidth={16 * t} /><path d={d} stroke="#c3c8d1" strokeWidth={12 * t} /></g>; })}
      {mid && <g transform={`translate(${mid.x} ${mid.y}) rotate(${mid.turn}) scale(${t})`} className="foundit">{done ? <><rect x={-13} y={-13} width={26} height={26} rx={5} fill="#f5a623" stroke={INK} strokeWidth="2.5" /><path d="M-7-4H7M-7 4H7" stroke={INK} strokeWidth="2.5" /></> : <><path d="M-8-12L6-5-5 2 8 12" stroke="#1b2a55" strokeWidth="9" fill="none" /><path d="M-8-12L6-5-5 2 8 12" stroke="#fff94a" strokeWidth="4" fill="none" strokeLinejoin="round" /></>}</g>}
      <g transform={`translate(${p.at[0].x + 14 * t} ${18 * t})`}><Text x={4} y={2} size={tall ? 15 : 21} anchor="start">Power in</Text></g>
      <g transform={`translate(${p.lamp.x} ${p.lamp.y}) scale(${tall ? .62 : .8})`}><ApplianceArt art="lamp" name="Lamp at the far end" on={done} level={done ? 1 : 0} /></g>
      {p.at.map((a, k) => { const i = k + 1, lit = i <= h.lo, dark = i >= h.hi, tried = lit || dark; return <g key={i} {...presses(`Joint ${i}${lit ? ', power gets this far' : dark ? ', dead' : ''}`, () => tap(i), found || done)} transform={`translate(${a.x} ${a.y})`} data-joint={i}>
        <circle r={p.r + 6} fill="transparent" /><circle r={p.r} fill="#3a2c22" />{h.at === i && !done && <circle r={p.r + 6} fill="none" stroke="#fff" strokeWidth="4" />}
        <g opacity={tried && !done && h.at !== i && !(found && (i === h.lo || i === h.hi)) ? .42 : 1}><circle cy={4} r={p.r} fill="#0a1228" opacity=".45" /><circle r={p.r} fill={lit || done ? '#fff94a' : dark ? '#4b5468' : '#f4efe2'} stroke={INK} strokeWidth="3" /><circle r={p.r - 7} fill="none" stroke={INK} strokeWidth="1.5" opacity=".3" />
          <Text x={0} y={tried ? 2 : 9 * t} size={tall ? 23 : 32} fill={dark && !done ? '#fff' : INK}>{i}</Text>{tried && !done && <Text x={0} y={tall ? 19 : 26} size={tall ? 14 : 19} fill={dark ? '#fff' : INK}>{lit ? 'lit' : 'dark'}</Text>}</g>
      </g>; })}
    </svg>
    <p className="benchnote">{found ? `Between joint ${h.lo} and joint ${h.hi}` : h.tests ? <>{h.tests} {h.tests === 1 ? 'test' : 'tests'} so far. {h.hi - h.lo - 1 === 1 ? 'One joint' : `${h.hi - h.lo - 1} joints`} left to try</> : 'The lamp at the far end is dead. Tap a joint to test it'}</p>
  </div>;
}
