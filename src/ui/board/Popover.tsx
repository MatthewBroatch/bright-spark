import { useEffect, useRef } from 'react';
import type { Pt } from './layout';
import { sheathWidth } from './bits';
export interface Choice { label: string; on: boolean; size?: number; pick: () => void }
export function Popover({ at, size, title, choices, close }: { at: Pt; size: { w: number; h: number }; title: string; choices: Choice[]; close: () => void }) {
  const r = useRef<HTMLDivElement>(null);
  useEffect(() => { (r.current?.querySelector<HTMLElement>('button[aria-pressed=true]') ?? r.current)?.focus({ preventScroll: true }); }, []);
  const w = Math.min(size.w - 16, 300), below = at.y < size.h / 2;
  // With room to spare it opens beside the thing being changed, not on top of it. On a phone it goes above or below.
  const side = size.w < 620 ? null : at.x + 64 + w < size.w - 8 ? at.x + 64 : at.x - 64 - w > 8 ? at.x - 64 - w : null;
  return <div ref={r} data-ui tabIndex={-1} role="dialog" aria-label={title} className="popover" style={side !== null ? { width: w, left: side, top: Math.max(8, Math.min(at.y - 50, size.h - 220)) } : { width: w, left: Math.max(8, Math.min(size.w - w - 8, at.x - w / 2)), top: below ? Math.min(at.y + 30, size.h - 180) : undefined, bottom: below ? undefined : Math.min(size.h - at.y + 30, size.h - 180) }} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }}>
    <b>{title}</b><div>{choices.map(c => <button key={c.label} aria-pressed={c.on} onClick={() => { c.pick(); close(); }}>{c.size && <svg width="44" height="44" viewBox="-22 -22 44 44" aria-hidden="true"><ellipse rx={sheathWidth(c.size) * 0.55} ry={sheathWidth(c.size) * 0.36} fill="#c3c7cd" stroke="#59606c" strokeWidth="2" />{[-1, 0, 1].map(i => <circle key={i} cx={i * sheathWidth(c.size!) * 0.3} r={Math.sqrt(c.size!) * 1.35} fill={i ? 'url(#copper)' : '#d08a4e'} stroke="#6b3d1a" />)}</svg>}{c.label}</button>)}</div>
  </div>;
}
