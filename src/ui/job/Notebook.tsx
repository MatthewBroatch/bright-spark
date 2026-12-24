import { useEffect, useRef, useState } from 'react';
import './notebook.css';
import { MAINS, ampsFrom } from '../../shared/lab';
import type { Csa, WiringLevel } from '../../shared/types';
import { engine } from '../engine';
import { tidy } from '../lab/logic';
import { sound } from '../audio/sound';

export interface Pages { fuse?: boolean; breaker?: boolean; sizes?: Csa[] }
/** Which pages a job wants open, or null when there's nothing to size. */
export function pagesFor(level: WiringLevel): Pages | null {
  const many = (a?: unknown[]) => (a?.length ?? 0) > 1, fuse = level.devices.some(d => many(d.props?.fuseOptions)), breaker = level.devices.some(d => d.props?.ways?.some(w => many(w.ratingOptions)));
  const sizes = [...new Set(level.cables.flatMap(c => many(c.csaOptions) ? c.csaOptions! : []))].sort((a, b) => a - b);
  return fuse || breaker || sizes.length ? { fuse, breaker, sizes: sizes.length ? sizes : undefined } : null;
}
const read = (t: string) => { const n = Number(t.replace(/[,\s]/g, '')); return t.trim() && Number.isFinite(n) && n >= 0 ? n : null; };
const clean = (t: string) => t.replace(/[^\d.,]/g, '').slice(0, 7);

/** Mo's scruffy notebook. Does the sum, says what to do with it, and never which one to pick. */
export function Notebook({ pages, className = '' }: { pages: Pages; className?: string }) {
  const [open, setOpen] = useState(false), [w, setW] = useState(''), [v, setV] = useState(String(MAINS)), first = useRef<HTMLInputElement>(null), btn = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (open && matchMedia?.('(pointer: fine)').matches) first.current?.focus({ preventScroll: true }); }, [open]);
  const watts = read(w), volts = read(v), amps = watts !== null && volts ? ampsFrom(watts, volts) : null, close = () => { sound.tick(); setOpen(false); btn.current?.focus({ preventScroll: true }); };
  return <>
    <button ref={btn} data-ui className={`notebtn ${className}`} aria-expanded={open} aria-label="Mo’s notebook" onClick={() => { sound.sleeve(); setOpen(!open); }}><svg viewBox="0 0 44 44" aria-hidden="true"><rect x="8" y="4" width="30" height="36" rx="4" fill="#d4342c" stroke="#14203a" strokeWidth="2.5" /><rect x="14" y="10" width="18" height="11" rx="1.5" fill="#fffdf4" stroke="#14203a" strokeWidth="1.5" /><path d="M17 14h12M17 17.5h7" stroke="#14203a" strokeWidth="1.6" /><path d="M5 11h6M5 18h6M5 25h6M5 32h6" stroke="#dfe3ea" strokeWidth="3" strokeLinecap="round" /><path d="M33 26l5 5-10 9-6 1 2-6z" fill="#f5ea0a" stroke="#14203a" strokeWidth="1.8" strokeLinejoin="round" /></svg><span>Notebook</span></button>
    {open && <section data-ui className={`notebook ${className}`} role="dialog" aria-label="Mo’s notebook" onKeyDown={e => { e.stopPropagation(); if (e.key === 'Escape') close(); }}>
      <button className="noteshut" aria-label="Close the notebook" onClick={close}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg></button>
      <h2>How many amps?</h2>
      <div className="sum"><label><input ref={first} inputMode="decimal" autoComplete="off" value={w} placeholder="?" onChange={e => setW(clean(e.target.value))} /><span>watts</span></label><b>÷</b><label><input inputMode="decimal" autoComplete="off" value={v} onChange={e => setV(clean(e.target.value))} /><span>volts</span></label><b>=</b><output aria-live="polite" className={amps === null ? '' : 'got'}><u>{amps === null ? '?' : tidy(amps)}</u><span>amps</span></output></div>
      <p className="scrawl">Watts are on the plate. {className ? '' : 'Tap the appliance. '}<i>1 kW is 1,000 watts!</i></p>
      <h3>Then what?</h3>
      <ul>{pages.fuse && <li><b>Fuse:</b> next size up from your amps. Not the biggest in the tin!</li>}{pages.breaker && <li><b>Breaker:</b> no smaller than your amps.</li>}{pages.sizes && <li><b>Cable:</b> has to carry {pages.breaker ? 'at least what the breaker says' : 'at least your amps'}.</li>}{pages.breaker && !pages.sizes && <li>And never bigger than the cable can carry.</li>}</ul>
      {pages.sizes && <table><caption>Twin and earth, clipped up or in plaster</caption><tbody><tr><th scope="row">Cable</th>{pages.sizes.map(s => <td key={s}>{s} mm²</td>)}</tr><tr><th scope="row">Carries</th>{pages.sizes.map(s => <td key={s}>{engine.cableCapacity(s)} A</td>)}</tr></tbody></table>}
    </section>}
  </>;
}
