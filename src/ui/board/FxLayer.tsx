import { memo } from 'react';
import { coreWidth, WIRE } from './bits';
import type { Fx } from './boardStore';

const rays = (n: number, a: number, b: number, off = 0) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2 + off, u = t + Math.PI / n; return `${Math.cos(t) * a} ${Math.sin(t) * a} ${Math.cos(u) * b} ${Math.sin(u) * b}`; }).join(' ');
export const FxLayer = memo(function FxLayer({ fx }: { fx: Fx[] }) {
  return <g pointerEvents="none">{fx.map(f => {
    const t = `translate(${f.at.x} ${f.at.y})`;
    if (f.kind === 'bang') return <g key={f.id} transform={t}>
      <circle r={330} fill="url(#flash)" className="fx-flash" />
      <g className="fx-burst"><polygon points={rays(13, 128, 62)} fill="#fff94a" stroke="#14203a" strokeWidth="6" strokeLinejoin="round" /><polygon points={rays(11, 84, 40, 0.3)} fill="#fff" /><text y={17} fontSize={52} textAnchor="middle" fontFamily="Sansita, sans-serif" fontWeight={900} fontStyle="italic" fill="#14203a" transform="rotate(-9)">BANG</text></g>
      {Array.from({ length: 14 }, (_, i) => <g key={i} transform={`rotate(${i * 25.7 + (i % 3) * 9})`}><path d="M46 0h26" stroke={i % 2 ? '#ffd27a' : '#fff'} strokeWidth={i % 3 ? 5 : 8} strokeLinecap="round" className="fx-ray" style={{ animationDelay: `${(i % 4) * 0.03}s` }} /></g>)}
      {[[-30, 0], [18, .12], [-4, .28], [36, .4], [-44, .5]].map(([x, d], i) => <g key={i} transform={`translate(${x} -10)`}><circle r={34 + i * 4} fill={i % 2 ? '#5d6370' : '#3f4450'} className="fx-smoke" style={{ animationDelay: `${d}s` }} /></g>)}
    </g>;
    if (f.kind === 'smoke') return <g key={f.id} transform={t}>{[0, .4, .8, 1.2, 1.6, 2].map((d, i) => <g key={i} transform={`translate(${(i % 3) * 22 - 22} 0)`}><circle r={20 + i * 3} fill="#6b6f7a" className="fx-smoke" style={{ animationDelay: `${d}s` }} /></g>)}</g>;
    if (f.kind === 'pop') return <g key={f.id} transform={t}><circle r={120} fill="url(#flash)" className="fx-flash" />{Array.from({ length: 8 }, (_, i) => <g key={i} transform={`rotate(${i * 45})`}><path d="M24 0h18" stroke="#fff" strokeWidth="5" strokeLinecap="round" className="fx-ray" /></g>)}<circle r={18} fill="#5d6370" className="fx-smoke" /></g>;
    if (f.kind === 'shock') return <g key={f.id} transform={t}><circle r={150} fill="url(#flash)" className="fx-flash" /><path d="M-8-70 20-22 0-18 26 40-24-6-4-10-30-52z" fill="#fff" stroke="#14203a" strokeWidth="5" strokeLinejoin="round" className="fx-burst" /></g>;
    if (f.kind === 'arc') return <g key={f.id} transform={t}><Arcs r={120} /></g>;
    if (f.kind === 'cheer') return <g key={f.id} transform={t}>{Array.from({ length: 16 }, (_, i) => <g key={i} transform={`rotate(${i * 22.5 + (i % 3) * 5})`}><g className="fx-cheer" style={{ animationDelay: `${(i % 4) * 0.05}s` }}>{i % 3 ? <rect x={-7} y={-4} width={14} height={8} rx={2} fill={['#fff94a', '#ff8f87', '#fff', '#a9e6ff'][i % 4]} stroke="#14203a" strokeWidth="2" /> : <path d="M0-11 3-4 11-3 5 2 7 10 0 6-7 10-5 2-11-3-3-4Z" fill="#fff94a" stroke="#14203a" strokeWidth="2" strokeLinejoin="round" />}</g></g>)}</g>;
    if (f.kind === 'snip') return <g key={f.id}>
      {f.halves?.map((h, i) => { const w = coreWidth(h.csa), k = WIRE[h.colour]; return <g key={i} transform={`translate(${h.from.x} ${h.from.y})`}><g className={`fx-half${i ? ' other' : ''}`} fill="none" strokeLinecap="round"><path d={h.d} pathLength={1} stroke={k.dark} strokeWidth={w + 3} /><path d={h.d} pathLength={1} stroke={k.base} strokeWidth={w} />{k.stripe && <path d={h.d} pathLength={1} stroke={k.stripe} strokeWidth={w * 0.36} />}</g></g>; })}
      <g transform={t}>{[-70, -20, 25, 160, 205].map(a => <g key={a} transform={`rotate(${a})`}><path d="M12 0h11" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" className="fx-nick" /></g>)}</g></g>;
    if (f.kind === 'trip') return <g key={f.id} transform={t}><circle r={46} fill="none" stroke="#fff94a" strokeWidth="9" className="fx-ring" /></g>;
    return <g key={f.id} transform={t}><circle r={18} fill="none" stroke="#fff" strokeWidth="5" className="fx-ring small" /></g>;
  })}</g>;
});
/** Little lightning crawling over a live case. */
export const Arcs = ({ r }: { r: number }) => <g className="arcs" fill="none" strokeLinejoin="round">{[0, 72, 150, 215, 290].map((a, i) => <g key={a} transform={`rotate(${a}) translate(${r * 0.82} 0)`}><path d="M0-34 12-16-6-8 10 8-8 16 4 36" stroke="#14203a" strokeWidth="8" opacity=".55" style={{ animationDelay: `${i * 0.11}s` }} /><path d="M0-34 12-16-6-8 10 8-8 16 4 36" stroke="#e6f7ff" strokeWidth="4" style={{ animationDelay: `${i * 0.11}s` }} /></g>)}</g>;
