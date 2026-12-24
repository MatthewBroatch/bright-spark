import { memo, useLayoutEffect, useRef } from 'react';
import type { WireColour } from '../../shared/types';
import { coreWidth, WIRE } from './bits';
import { strands, type StrandTarget } from './strands';

export interface StrandProps extends StrandTarget {
  id: string; colour: WireColour; csa: number;
  sleeve0?: WireColour; sleeve1?: WireColour;
  bare0?: boolean; bare1?: boolean;
  picked?: boolean; faded?: boolean; hot?: boolean;
  /** amps from p to q; undefined hides the flow */
  amps?: number;
  letters?: boolean; patterns?: boolean;
  /** where along the wire its letters sit, 0 to 1 */
  at?: number;
}
/** Seconds for one gap of the marching dots: more amps, quicker. */
export const flowPeriod = (amps: number) => Math.max(0.16, 1.5 - 0.36 * Math.log10(1 + Math.abs(amps) * 60));
export const flowWidth = (amps: number) => Math.min(10, 5.5 + Math.log10(1 + Math.abs(amps) * 10) * 1.6);

export function FlowPaths({ amps, d, refs }: { amps: number; d?: string; refs?: (e: SVGPathElement | null) => void }) {
  if (Math.abs(amps) < 0.0005) return null;
  const w = flowWidth(amps), style = { animationDuration: `${flowPeriod(amps)}s`, animationDirection: amps < 0 ? 'reverse' as const : undefined };
  return <><path ref={refs} d={d} className="flow" style={style} stroke="#14203a" strokeWidth={w + 4} strokeDasharray="0.1 24" /><path ref={refs} d={d} className="flow" style={style} stroke="#fff94a" strokeWidth={w} strokeDasharray="0.1 24" /></>;
}

export const Strand = memo(function Strand(s: StrandProps) {
  const g = useRef<SVGGElement>(null);
  const loose = s.bare0 || s.bare1, w = coreWidth(s.csa) * (loose ? 1.3 : 1), c = WIRE[s.colour];
  useLayoutEffect(() => {
    const r = g.current!;
    strands.mount(s.id, { p: s.p, pa: s.pa, q: s.q, qa: s.qa, droop: s.droop }, {
      full: [...r.querySelectorAll<SVGPathElement>('path:not([data-tail])')],
      tails: [...r.querySelectorAll<SVGPathElement>('path[data-tail]')].map(el => ({ el, len: Number(el.dataset.tail), end: el.dataset.end === '1' ? 1 : 0 })),
      mid: r.querySelector<SVGGElement>('g.mid'), at: s.at,
    });
  });
  useLayoutEffect(() => { const id = s.id; return () => strands.unmount(id); }, [s.id]);
  const tail = (end: 0 | 1, len: number, stroke: string, width: number, key: string) => <path key={key} data-tail={len} data-end={end} stroke={stroke} strokeWidth={width} strokeLinecap="butt" />;
  const sleeve = (end: 0 | 1, col: WireColour) => { const k = WIRE[col]; return [tail(end, 44, k.dark, w + 8, `a${end}`), tail(end, 42.5, k.base, w + 5, `b${end}`), ...(k.stripe ? [tail(end, 42.5, k.stripe, (w + 5) * 0.36, `c${end}`)] : [])]; };
  const tip = (end: 0 | 1) => [tail(end, 20, '#6b3d1a', w * 0.62 + 3.5, `d${end}`), tail(end, 19, '#f0b988', w * 0.62, `e${end}`)];
  return (
    <g ref={g} fill="none" strokeLinecap="round" opacity={s.faded ? 0.45 : 1} data-strand={s.id} pointerEvents="none">
      <path stroke="#3b1c13" strokeWidth={w + 2} opacity=".22" transform="translate(4 8)" />
      {loose && !s.picked && <path stroke="#fff" strokeWidth={w + 9} opacity=".8" />}
      {s.hot && !s.picked && <path stroke="#fff94a" strokeWidth={w + 13} opacity=".9" />}
      {s.picked && <path stroke="#fff94a" strokeWidth={w + 13} className="pickglow" />}
      <path stroke={c.dark} strokeWidth={w + 3} />
      <path stroke={c.base} strokeWidth={w} />
      {c.stripe && <path stroke={c.stripe} strokeWidth={w * 0.36} />}
      {s.patterns && c.dash && <path stroke="#fff" strokeWidth={w * 0.42} strokeDasharray={c.dash} opacity=".95" />}
      <path stroke="#fff" strokeWidth={w * 0.2} opacity={s.colour === 'bare' ? 0.5 : 0.3} transform={`translate(${-w * 0.16} ${-w * 0.2})`} />
      {s.bare0 && tip(0)}{s.bare1 && tip(1)}
      {s.sleeve0 && sleeve(0, s.sleeve0)}{s.sleeve1 && sleeve(1, s.sleeve1)}
      {s.amps !== undefined && <FlowPaths amps={s.amps} />}
      <g className="mid">{s.letters && <><rect x={-17} y={-11} width={34} height={22} rx={6} fill="#fff" stroke={c.dark} strokeWidth="2.5" /><text y={6} fontSize={16} fontWeight={800} textAnchor="middle" fill="#14203a">{c.letters}</text></>}</g>
    </g>
  );
});
