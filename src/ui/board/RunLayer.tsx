import { memo } from 'react';
import { FlowPaths } from './Strand';
import type { Trace } from './trace';

interface Els { fill: SVGPathElement[]; dots: SVGGElement; head: SVGGElement }
const els = new Map<string, Els>();
/** Show the run with the power this far along. Straight to the DOM, so the camera stays smooth. */
export function paintRuns(t: Trace, d: number, at: (key: string, f: number) => { x: number; y: number }) {
  for (const r of t.runs) {
    const e = els.get(r.key); if (!e) continue; const f = Math.max(0, Math.min(1, (d - r.t0) / Math.max(1, r.len))), on = d >= r.t0 && f > 0;
    for (const p of e.fill) { p.style.display = on ? '' : 'none'; p.style.strokeDashoffset = String(1 - f); }
    e.dots.style.display = f >= 1 ? '' : 'none'; e.head.style.display = on && f < 1 ? '' : 'none';
    if (on && f < 1) { const p = at(r.key, f); e.head.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`); }
  }
}
/** Every conductor on the route, waiting to fill. */
export const RunLayer = memo(function RunLayer({ trace }: { trace: Trace }) {
  return <g pointerEvents="none" fill="none" strokeLinecap="round" strokeLinejoin="round">{trace.runs.map(r => {
    const d = `M${r.pts.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`, dash = { strokeDasharray: '1 1.5' };
    return <g key={r.key} ref={g => { if (g) { const c = [...g.children] as SVGElement[]; els.set(r.key, { fill: c.slice(0, 2) as SVGPathElement[], dots: c[2] as SVGGElement, head: c[3] as SVGGElement }); } else els.delete(r.key); }}>
      <path d={d} pathLength={1} stroke="#fff94a" strokeWidth={24} opacity={r.amps ? .3 : .2} ref={hide} {...dash} /><path d={d} pathLength={1} stroke="#fffbd0" strokeWidth={r.amps ? 5 : 4} opacity=".85" ref={hide} {...dash} />
      <g ref={hide}><FlowPaths d={d} amps={r.amps} /></g><g ref={hide}><circle r={30} fill="#fff94a" opacity=".35" /><circle r={15} fill="#fffef0" stroke="#fff94a" strokeWidth="6" /></g>
    </g>;
  })}</g>;
});
const hide = (e: SVGElement | null) => { if (e && !e.dataset.seen) { e.dataset.seen = '1'; e.style.display = 'none'; } };
