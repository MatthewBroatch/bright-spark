import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import './street.css';
import { content } from '../../content';
import type { Level } from '../../shared/types';
import { callsOpen, finalJob, jobs, useGame } from '../state/game';
import { doneAt, isDone, isOpen, nextJob, sameAddress } from '../state/progress';
import { sound } from '../audio/sound';
import { Portrait } from '../portraits/Portrait';
import { person } from '../job/Chat';
import { MuteButton } from '../common/ui';
import { Book, Cog, Lock, Mug, Phone, Shed, Star, Van } from '../common/icons';
import { addressW, addressX, ADDRESSES, BULBS, FarRoofs, Garland, Ground, GROUND, House, Lamppost, Peek, POSTS, Pub, SCENE_H, Sky, Snow, StreetDefs, WORLD_W, Yard } from './houses';

export const bangWord = (n: number) => n === 0 ? 'Not a peep' : n < 4 ? 'A murmur' : n < 10 ? 'Curtains twitching' : n < 20 ? 'The dogs are up' : n < 40 ? 'Heard in the next town' : 'Known to the grid';
export function BangMeter({ n }: { n: number }) {
  const a = -115 + 230 * (1 - Math.exp(-n / 14));
  return <div className="bangs" title={`Bang-o-meter: ${n}. ${bangWord(n)}`}><svg viewBox="0 0 64 54" aria-hidden="true"><circle cx="32" cy="30" r="27" fill="#fbfcfe" stroke="#0a1228" strokeWidth="3" /><path d="M13 42a22 22 0 0 1 6-29" fill="none" stroke="#9fb0cf" strokeWidth="5" /><path d="M22 11a22 22 0 0 1 21 0" fill="none" stroke="#f5ea0a" strokeWidth="5" /><path d="M46 13a22 22 0 0 1 5 29" fill="none" stroke="#dc3127" strokeWidth="5" /><g style={{ transform: `rotate(${a}deg)`, transformOrigin: '32px 30px', transition: 'transform .8s cubic-bezier(.2,1.6,.4,1)' }}><path d="M32 33V13" stroke="#14203a" strokeWidth="3.500" strokeLinecap="round" /></g><circle cx="32" cy="30" r="4.500" fill="#14203a" /></svg><span><b>{n}</b><small>{n === 1 ? 'bang' : 'bangs'}</small></span></div>;
}
interface Plot { i: number; name: string; levels: Level[]; done: boolean; open?: Level }

export function Street() {
  const { save, go, play, ring, early, justLit, litBy, gossip, clearLit } = useGame(), sc = useRef<HTMLDivElement>(null), far = useRef<SVGGElement>(null);
  const [card, setCard] = useState<Plot | null>(null), [note, setNote] = useState<{ t: string; n: number } | null>(null), [h, setH] = useState(800), [lighting, setLighting] = useState(justLit && doneAt(jobs, save, justLit) === 1 ? justLit : null), [heard] = useState(gossip), [thanks, setThanks] = useState(false);
  const next = nextJob(content, save), calls = callsOpen({ save, early }), ringing = calls && !next && save.finaleSeen, answer = () => { if (dr.current?.moved) return; if (save.calls.bench) ring(); else { sound.door(); play(content.callouts!.bench); } };
  const plots = useMemo<Plot[]>(() => ADDRESSES.map((name, i) => { const levels = jobs.filter(l => sameAddress(l.address, name)); return { i, name, levels, done: levels.length > 0 && levels.every(l => isDone(save, l.id)), open: levels.find(l => l.id === next?.id) ?? levels.find(l => !isDone(save, l.id) && isOpen(content, save, l.id)) }; }), [save, next]);
  // Jobs at addresses the drawing doesn't know still need a door: they share the Yard.
  const strays = jobs.filter(l => !ADDRESSES.some(a => sameAddress(a, l.address))); if (strays.length && !plots[0].levels.includes(strays[0])) { plots[0].levels = [...plots[0].levels, ...strays]; plots[0].open ??= strays.find(l => l.id === next?.id); }
  const k = h / SCENE_H, centre = (i: number) => (addressX(i) + addressW(i) / 2 - (i === 0 ? 86 : 0)) * k;
  useLayoutEffect(() => { const el = sc.current!; const m = () => setH(Math.max(360, el.clientHeight)); m(); const ro = new ResizeObserver(m); ro.observe(el); return () => ro.disconnect(); }, []);
  useLayoutEffect(() => { const el = sc.current!; const at = plots.find(p => justLit && sameAddress(p.name, justLit)) ?? plots.find(p => p.open) ?? plots[ringing ? 0 : plots.length - 1]; el.scrollLeft = centre(at.i) - el.clientWidth / 2; }, [h]); // eslint-disable-line
  useEffect(() => {
    if (ringing && !justLit) { sound.ring(); const t = setInterval(sound.ring, 9000), u = heard ? setTimeout(clearLit, 200) : undefined; return () => { clearInterval(t); clearTimeout(u); }; }
    if (!justLit) { if (heard) { sound.door(); const t = setTimeout(clearLit, 200); return () => clearTimeout(t); } return; }
    const t1 = setTimeout(() => { if (lighting) sound.lightOn(); setLighting(null); }, 900), bench = jobs.find(l => l.id === litBy)?.kind === 'lab', t3 = bench ? undefined : setTimeout(() => { setThanks(true); sound.success(); }, 1700); // nobody to thank you for an hour in Mo's shed
    const t2 = setTimeout(() => { setThanks(false); clearLit(); const p = plots.find(x => x.open); if (p) sc.current?.scrollTo({ left: centre(p.i) - sc.current.clientWidth / 2, behavior: 'smooth' }); }, bench ? 1500 : 5400);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []); // eslint-disable-line
  useEffect(() => { const el = sc.current!; const f = () => far.current?.setAttribute('transform', `translate(${el.scrollLeft / k * .45} 0)`); f(); el.addEventListener('scroll', f, { passive: true }); const w = (e: WheelEvent) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) el.scrollLeft += e.deltaY; }; el.addEventListener('wheel', w, { passive: true }); return () => { el.removeEventListener('scroll', f); el.removeEventListener('wheel', w); }; }, [k]);
  // Drag the street along with a mouse; touch scrolls natively.
  const dr = useRef<{ x: number; s: number; moved: boolean } | null>(null);
  const tap = (p: Plot) => {
    if (dr.current?.moved) return;
    if (!p.levels.length) { setNote({ t: `${p.name}: nobody’s in. Try another door.`, n: Date.now() }); sound.door(); return; }
    if (!p.levels.some(l => isOpen(content, save, l.id))) { setNote({ t: next ? `Not yet. ${next.address} is waiting on you first.` : 'All done here.', n: Date.now() }); sound.tickBad(); return; }
    sound.door(); setCard(p);
  };
  const stars = Object.values(save.levels).reduce((a, l) => a + l.stars, 0), allDone = !next && jobs.length > 0, fresh = justLit ? plots.find(p => sameAddress(p.name, justLit)) : undefined, near = fresh?.i ?? plots.find(p => p.open)?.i ?? 1, by = litBy ? jobs.find(l => l.id === litBy) : undefined, lit = (p: Plot) => (p.done || doneAt(p.levels, save, p.name) > 0) && !(lighting && sameAddress(p.name, lighting));
  return <div className="screen street">
    <Sky />
    <div className="streetscroll" ref={sc} tabIndex={-1} onPointerDown={e => { if (e.pointerType === 'mouse') dr.current = { x: e.clientX, s: sc.current!.scrollLeft, moved: false }; else dr.current = null; }} onPointerMove={e => { const d = dr.current; if (d && e.buttons) { if (Math.abs(e.clientX - d.x) > 6) d.moved = true; if (d.moved) sc.current!.scrollLeft = d.s - (e.clientX - d.x); } }} onPointerUp={() => setTimeout(() => { if (dr.current) dr.current.moved = false; }, 0)}>
      <svg width={WORLD_W * k} height={h} viewBox={`0 0 ${WORLD_W} ${SCENE_H}`} role="group" aria-label="Filament Row">
        <StreetDefs /><g ref={far}><FarRoofs x={0} /></g><Ground />
        {plots.map(p => {
          const w = addressW(p.i), on = lit(p), status = p.done ? 'finished' : p.open ? 'job waiting' : p.levels.length ? 'locked' : 'nobody in';
          return <g key={p.name} transform={`translate(${addressX(p.i)} 0)`} role="button" tabIndex={0} className={`plot${p.open ? ' waiting' : ''}`} aria-label={`${p.name}, ${status}${p.open ? `: ${p.open.title}` : ''}`} onClick={() => tap(p)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(p); } }} onFocus={e => { if (e.currentTarget.matches(':focus-visible')) sc.current?.scrollTo({ left: centre(p.i) - sc.current.clientWidth / 2, behavior: 'smooth' }); }}>
            {p.i === 0 ? <Yard lit={on} livery={save.livery} upgrades={save.upgrades} /> : p.i === 14 ? <Pub lit={on} /> : <House n={p.i} lit={on} />}
            <rect className="focusbox" x={4} y={220} width={w - 8} height={GROUND - 210} rx={14} fill="transparent" />
          </g>;
        })}
        {POSTS.map((x, i) => <Lamppost key={x} x={x} lit={i === 0 || plots.filter(lit).length > i * 1.4} />)}
        <g pointerEvents="none"><Garland on={save.finaleSeen ? BULBS : 0} /></g>
        {heard > 0 && plots.filter(p => p.i > 0 && p.i < 14 && !lit(p) && p !== fresh && Math.abs(p.i - near) <= 2).map(p => <g key={`peek${p.i}`} transform={`translate(${addressX(p.i)} 0)`}><Peek n={p.i} late={0.5 + Math.abs(p.i - near) * 0.35} /></g>)}
        {thanks && fresh && (() => { const l = by ?? [...fresh.levels].reverse().find(x => isDone(save, x.id) && x.client) ?? fresh.levels[0], who = l?.client ?? l?.intro[0]?.who, said = l?.reactions?.works?.find(r => r.who === who) ?? l?.reactions?.works?.[0]; if (!who) return null; return <foreignObject x={addressX(fresh.i) + addressW(fresh.i) / 2 - 190} y={90} width={380} height={230} pointerEvents="none"><div className="thanks"><div className="face"><Portrait who={person(said?.who ?? who)} mood={said?.mood ?? 'happy'} /></div><p>{said?.text ?? 'Would you look at that. It works.'}</p></div></foreignObject>; })()}
        {plots.filter(p => p.open && !justLit).map(p => { const x = addressX(p.i) + addressW(p.i) / 2 - (p.i === 0 ? 86 : 0), who = p.open!.client ?? p.open!.intro[0]?.who; return <g key={p.name} transform={`translate(${x} 176)`} aria-hidden="true" style={{ cursor: 'pointer' }} onClick={() => tap(p)}><g className="ticket"><path d="M-14 84L0 108 14 84Z" fill="#f5ea0a" stroke="#0a1228" strokeWidth="4" /><rect x={-104} y={-32} width={208} height={118} rx={16} fill="#f5ea0a" stroke="#0a1228" strokeWidth="4" /><clipPath id="tk"><rect x={-94} y={-20} width={62} height={62} rx={12} /></clipPath>{who && <foreignObject x={-94} y={-20} width={62} height={62}><div style={{ borderRadius: 12, overflow: 'hidden', width: 62, height: 62 }}><Portrait who={person(who)} mood={p.open!.intro.find(l => l.who === who)?.mood ?? "worried"} /></div></foreignObject>}<text x={-22} y={2} fontSize={Math.min(16, 218 / p.open!.address.length)} fontWeight={700} fill="#14203a">{p.open!.address}</text><text x={-22} y={26} fontSize={19} fontWeight={800} fill="#14203a">Job waiting</text><text x={0} y={70} fontSize={Math.min(20, 400 / p.open!.title.length)} fontWeight={800} textAnchor="middle" fill="#14203a" fontFamily="Sansita, sans-serif" fontStyle="italic">{p.open!.title}</text></g></g>; })}
        {ringing && !justLit && <g transform={`translate(${addressX(0) + addressW(0) / 2 - 86} 176)`} aria-hidden="true" style={{ cursor: 'pointer' }} onClick={answer}><g className="ticket"><path d="M-14 84L0 108 14 84Z" fill="#f5ea0a" stroke="#0a1228" strokeWidth="4" /><rect x={-104} y={-32} width={208} height={118} rx={16} fill="#f5ea0a" stroke="#0a1228" strokeWidth="4" /><g transform="translate(-62 20)"><g className="jangle"><rect x={-30} y={-30} width={60} height={60} rx={14} fill="#14203a" /><g transform="translate(-20 -20) scale(1.68)" color="#f5ea0a"><path d="M6.500 3.500h3l1.700 4.600-2.300 1.700a12 12 0 0 0 5.300 5.300l1.700-2.300 4.600 1.700v3a2.500 2.500 0 0 1-2.800 2.500A16.500 16.500 0 0 1 4 6.300 2.500 2.500 0 0 1 6.500 3.500z" fill="#f5ea0a" /></g></g></g><text x={-20} y={12} fontSize={22} fontWeight={800} fill="#14203a">Ring ring</text><text x={-20} y={36} fontSize={16} fontWeight={700} fill="#14203a">It’s for you</text><text x={0} y={72} fontSize={19} fontWeight={800} textAnchor="middle" fill="#14203a" fontFamily="Sansita, sans-serif" fontStyle="italic">Somebody’s in trouble</text></g></g>}
      </svg>
    </div>
    <Snow />
    <header className="streettop"><div className="logo"><h1>Bright Spark</h1><small>Filament Row, Christmas Eve</small></div>
      <div className="stats"><span className="stat" aria-label={`${stars} stars`}><Star on /> <b>{stars}</b><small>of {jobs.length * 3}</small></span><BangMeter n={save.bangs} /><span className="stat" aria-label={`${save.money} pounds`}><b>£{save.money}</b></span></div>
      <div className="topbtns"><MuteButton /><button className="icon" aria-label="Settings" onClick={() => go({ at: 'settings' })}><Cog /></button></div></header>
    <nav className={`streetnav${calls ? ' withcalls' : ''}`} aria-label="Places">
      <button onClick={() => go({ at: 'codex' })}><Book />Sparkopedia</button><button onClick={() => go({ at: 'quiz' })}><Mug />Tea break</button><button onClick={() => go({ at: 'shed' })}><Shed />The Shed</button><button onClick={() => go({ at: 'van' })}><Van />The van</button>
      {next ? <button className="nextjob" onClick={() => { sound.door(); play(next); }}><small>{next.address}</small>{save.levels[jobs[0]?.id] ? 'Next job' : 'First job'}</button> : ringing ? <button className="nextjob" onClick={answer}><small><i className="jangle"><Phone /></i>It’s ringing</small>Answer the phone</button> : allDone && <button className="nextjob" onClick={() => go({ at: 'finale' })}><small>{finalJob.address}</small>Light the street</button>}
      {calls && <button className="side" onClick={() => go({ at: 'casebook' })}><Phone />{ringing ? 'Casebook' : 'Call-outs'}</button>}{ringing && <button className="side" onClick={() => go({ at: 'finale' })}><Star on />Light the street</button>}
    </nav>
    {note && <div className="toast streettoast" key={note.n} role="status">{note.t}</div>}
    {card && <div className="veil" onClick={() => setCard(null)} onKeyDown={e => e.key === 'Escape' && setCard(null)}><div className="card doorcard" role="dialog" aria-label={card.name} onClick={e => e.stopPropagation()}><div className="stripe" /><div className="pad"><h2>{card.name}</h2>
      {card.levels.map((l, i) => { const open = isOpen(content, save, l.id), r = save.levels[l.id], first = card.levels.findIndex(x => isOpen(content, save, x.id) && !isDone(save, x.id)); return <div key={l.id} className={`jobrow${open ? '' : ' shut'}`}>{l.client && open && <div className="face"><Portrait who={person(l.client)} mood={r ? 'happy' : 'worried'} /></div>}<div className="grow"><h3>{l.title}</h3><p>{open ? l.learn : 'Finish the job before this one.'}</p><span className="ministars" aria-label={`${r?.stars ?? 0} stars`}>{[1, 2, 3].map(n => <Star key={n} on={(r?.stars ?? 0) >= n} />)}</span></div>{open ? <button className={`btn${r ? '' : ' go'}`} autoFocus={i === Math.max(0, first)} onClick={() => play(l)}>{r ? 'Again' : 'Take the job'}</button> : <span className="lock"><Lock /></span>}</div>; })}
      <button className="btn ghost small" style={{ marginTop: 14 }} onClick={() => setCard(null)}>Leave it</button></div></div></div>}
  </div>;
}
