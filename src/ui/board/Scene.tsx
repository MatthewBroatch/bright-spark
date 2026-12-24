import { memo } from 'react';
import type { WiringLevel } from '../../shared/types';

const B = { x: -2000, y: -4000, width: 5200, height: 9400 };
/** The surface the job is on. Oversized, so panning never finds the edge of the world. */
export const Scene = memo(function Scene({ scene, w, h, drop = 0 }: { scene: WiringLevel['board']['scene']; w: number; h: number; /** how much further down the wall carries on, for tall screens */ drop?: number }) {
  const sweep = (o: number) => <g fill="none" stroke="#fff" strokeWidth="26" opacity={o} strokeLinecap="round"><path d="M-80 180Q240 40 520 210" /><path d="M380 520Q700 330 1080 520" /><path d="M820 90Q1050 10 1330 150" /><path d="M-60 690Q220 560 480 700" /><path d="M900 730Q1120 610 1380 740" /></g>;
  switch (scene) {
    case 'bench': return <g>
      <rect {...B} fill="#cfd4d6" /><g stroke="#b3babd" strokeWidth="3">{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M-2000 ${i * 150 - 200}H3200`} />)}</g>
      <g stroke="#dfe3e4" strokeWidth="5" fill="none" opacity=".9"><path d="M-300 60q400 22 800-6t900 10" /><path d="M-200 340q500-18 760 8t860-12" /><path d="M-100 640q420 16 900-8t700 8" /></g>
      <g opacity=".5"><circle cx={90} cy={110} r={34} fill="none" stroke="#a5866a" strokeWidth="6" /><path d="M1050 90l70 40M1062 74l60 34" stroke="#9aa2a6" strokeWidth="3" /></g>
      <g transform={`translate(${w - 150} ${h - 80}) rotate(-14)`} opacity=".9"><rect x={-90} y={-9} width={110} height={18} rx={9} fill="#dc3127" /><rect x={20} y={-4} width={86} height={8} fill="#8d94a0" /></g></g>;
    case 'ceiling': return <g><rect {...B} fill="#eceae6" />{[-300, 100, 500, 900, 1300, 1700].map(x => <path key={x} d={`M${x} -4000V5400`} stroke="#d8d4cc" strokeWidth="46" opacity=".7" />)}<rect {...B} fill="url(#stipple)" />{sweep(0.35)}</g>;
    case 'cupboard': return <g><rect {...B} fill="#8d8379" />{Array.from({ length: 26 }, (_, i) => <path key={i} d={`M${i * 150 - 1200} -4000V5400`} stroke="#6f665d" strokeWidth="5" />)}<rect x={-40} y={-30} width={w + 80} height={h + 60} rx={6} fill="#e6d3b3" stroke="#b79a6b" strokeWidth="5" /><g stroke="#d4bb91" strokeWidth="4" fill="none"><path d={`M0 90Q400 50 ${w} 110`} /><path d={`M0 330Q500 370 ${w} 300`} /><path d={`M0 600Q600 560 ${w} 640`} /></g>{[[0, 10], [w, 10], [0, h], [w, h]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={9} fill="#9aa1ac" stroke="#59606c" strokeWidth="2" />)}</g>;
    case 'kitchen': return <g><rect {...B} fill="#e8c1ae" /><rect {...B} fill="url(#stipple)" />{sweep(0.13)}<rect x={-2000} y={h - 210} width={5200} height={260 + drop} fill="url(#tiles)" /><rect x={-2000} y={h + 40 + drop} width={5200} height={36} fill="#5a4b45" /><rect x={-2000} y={h + 76 + drop} width={5200} height={3600} fill="#f0f1f3" /></g>;
    case 'bathroom': return <g><rect {...B} fill="url(#tiles)" /><rect x={-2000} y={-4000} width={5200} height={4230} fill="#e8c1ae" /><rect x={-2000} y={-4000} width={5200} height={4230} fill="url(#stipple)" /><path d="M-2000 230H3200" stroke="#fff" strokeWidth="12" /></g>;
    case 'outside': return <g><rect {...B} fill="#75514b" /><g opacity=".9"><rect {...B} fill="url(#brick)" transform="scale(1)" /></g><rect {...B} fill="#14203a" opacity=".12" /></g>;
    default: return <g><rect {...B} fill="#e6b9a4" /><rect {...B} fill="url(#stipple)" />{sweep(0.14)}<g stroke="#b98370" strokeWidth="2.5" fill="none" opacity=".5"><path d="M1130 20l-18 40 12 26-20 34" /><path d="M30 700l30-22 8-30" /></g><rect x={-2000} y={h + 44 + drop} width={5200} height={3600} fill="#7d6a62" /><rect x={-2000} y={h + 24 + drop} width={5200} height={70} fill="#f2f0ec" stroke="#cbbfb7" strokeWidth="3" /></g>;
  }
});
