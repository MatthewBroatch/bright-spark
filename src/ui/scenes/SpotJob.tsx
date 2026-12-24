import { useEffect, useMemo, useRef, useState } from 'react';
import './scenes.css';
import type { SpotLevel } from '../../shared/types';
import { sound } from '../audio/sound';
import { useGame, boss } from '../state/game';
import { Portrait } from '../portraits/Portrait';
import { Bar } from '../common/ui';
import { Tick } from '../common/icons';
import { Chat } from '../job/Chat';
import { Debrief } from '../job/Debrief';
import { Front, Room, ROOM, spotsFor } from './spots';

export function SpotJob({ level }: { level: SpotLevel }) {
  const [phase, setPhase] = useState<'chat' | 'look' | 'done'>(level.intro.length ? 'chat' : 'look'), go = useGame(g => g.go);
  const [found, setFound] = useState<string[]>([]), [cleared, setCleared] = useState<string[]>([]), [card, setCard] = useState<string | null>(null), [left, setLeft] = useState(level.timeLimitS), [hints, setHints] = useState(0), [hinted, setHinted] = useState<string | null>(null), [miss, setMiss] = useState<{ x: number; y: number; n: number } | null>(null);
  const spots = useMemo(() => spotsFor(level), [level]), all = found.length === level.hazards.length, scroller = useRef<HTMLDivElement>(null), missN = useRef(0);
  const reading = card !== null, over = left <= 0;
  // The clock stops while you read, and running out only costs a star.
  useEffect(() => { if (phase !== 'look' || reading || all || over) return; const t = setInterval(() => setLeft(v => { if (v <= 11 && v > 1) sound.tick(); return v - 1; }), 1000); return () => clearInterval(t); }, [phase, reading, all, over]);
  useEffect(() => { if (over) sound.tickBad(); }, [over]);
  useEffect(() => { const el = scroller.current; if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2; }, []);
  const tap = (id: string) => {
    if (reading) return; setHinted(null); const h = level.hazards.find(x => x.id === id);
    if (h) { if (!found.includes(id)) { sound.tickGood(); setFound([...found, id]); } else sound.tick(); setCard(id); }
    else { sound.tickBad(); if (!cleared.includes(id)) setCleared([...cleared, id]); setCard(id); }
  };
  const hint = () => { const h = level.hazards.find(x => !found.includes(x.id)); if (!h) return; sound.tick(); setHints(hints + 1); setHinted(h.id); const s = spots.find(x => x.id === h.id)!.spot, el = scroller.current; el?.scrollTo({ left: s.x / ROOM.w * el.scrollWidth - el.clientWidth / 2, behavior: 'smooth' }); };
  const again = () => { setFound([]); setCleared([]); setCard(null); setLeft(level.timeLimitS); setHints(0); setHinted(null); setPhase('look'); };
  const quick = !over && hints === 0, sharp = cleared.length === 0, stars = !quick ? 1 : sharp ? 3 : 2;
  const hz = level.hazards.find(h => h.id === card), rh = level.redHerrings.find(h => h.id === card), mm = Math.max(0, left);
  return <div className="screen spotjob"><Bar title={level.title} sub={level.address} onBack={() => go({ at: 'street' })}><span className={`clock${over ? ' over' : left <= 10 ? ' hurry' : ''}`} role="timer" aria-label={`${mm} seconds left`}>{over ? 'Take your time' : `${Math.floor(mm / 60)}:${String(mm % 60).padStart(2, '0')}`}</span></Bar>
    <div className="roomscroll" ref={scroller}><svg className="room" viewBox={`0 0 ${ROOM.w} ${ROOM.h}`} role="group" aria-label="The room. Find what’s dangerous." onClick={e => { const r = e.currentTarget.getBoundingClientRect(); if (reading) return; sound.drop(); setMiss({ x: (e.clientX - r.left) / r.width * ROOM.w, y: (e.clientY - r.top) / r.height * ROOM.h, n: ++missN.current }); }}>
      <Room scene={level.scene} /><Front scene={level.scene} />
      {spots.map(({ id, spot: s }) => <g key={id} transform={`translate(${s.x} ${s.y})`} aria-hidden="true">{s.draw()}</g>)}
      {/* small things on top, so tapping a plug never hits the telly behind it */}
      {[...spots].sort((a, b) => b.spot.w * b.spot.h - a.spot.w * a.spot.h).map(({ id, spot: s }) => { const got = found.includes(id), ok = cleared.includes(id); return <g key={id} role="button" tabIndex={0} aria-label={`${s.name}${got ? ', hazard found' : ok ? ', checked, fine' : ''}`} className={`spot${got ? ' got' : ok ? ' ok' : ''}${hinted === id ? ' hinted' : ''}`} transform={`translate(${s.x} ${s.y})`} onClick={e => { e.stopPropagation(); tap(id); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(id); } }}>
        <rect x={-s.w / 2} y={-s.h / 2} width={s.w} height={s.h} rx={16} className="spotbox" />
        {got && <><ellipse rx={s.w / 2 + 4} ry={s.h / 2 + 4} className="ringed" pathLength={100} /><g transform={`translate(${s.w / 2 - 12} ${-s.h / 2 + 12})`} className="star-in"><circle r={19} fill="#f5ea0a" stroke="#14203a" strokeWidth="3.5" /><path d="M0-9V2M0 8v1" stroke="#14203a" strokeWidth="5" strokeLinecap="round" /></g></>}
        {ok && <g transform={`translate(${s.w / 2 - 12} ${-s.h / 2 + 12})`}><circle r={17} fill="#fff" stroke="#14203a" strokeWidth="3.500" /><path d="M-7 0l5 5L8-6" stroke="#14203a" strokeWidth="4.500" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>}
      </g>; })}
      {miss && <g key={miss.n} transform={`translate(${miss.x} ${miss.y})`} className="miss" pointerEvents="none"><circle r={22} fill="none" stroke="#14203a" strokeWidth="4" /></g>}
    </svg></div>
    <div className="findbar"><div className="finds" role="status" aria-label={`${found.length} of ${level.hazards.length} found`}>{level.hazards.map((h, i) => <span key={h.id} className={i < found.length ? 'on' : ''}>{i < found.length && <Tick />}</span>)}</div><p>{all ? 'That’s the lot.' : `${level.hazards.length - found.length} still to find`}</p>{all ? <button className="btn go" autoFocus={!reading} onClick={() => setPhase('done')}>Write it up</button> : <button className="btn small" onClick={hint}>Point me at one</button>}</div>
    {(hz || rh) && <div className="veil lowveil" onClick={() => setCard(null)}><div className="card pad found" role="dialog" aria-label={hz ? hz.title : 'That one’s fine'} onClick={e => e.stopPropagation()}>
      <div className="face"><Portrait who={boss} mood={hz ? 'proud' : 'cheeky'} /></div><div><h2>{hz ? hz.title : 'That one’s fine'}</h2><p>{hz ? hz.why : rh!.why}</p>{hz && <p className="fixit"><b>Put it right:</b> {hz.fix}</p>}</div>
      <button className="btn go" autoFocus onClick={() => { sound.tick(); setCard(null); }}>{hz && all ? 'All done' : 'Keep looking'}</button></div></div>}
    {phase === 'chat' && <Chat lines={level.intro} title={level.title} sub={level.address} end="Have a look round" done={() => setPhase('look')} />}
    {phase === 'done' && <Debrief level={level} stars={stars as 1 | 2 | 3} hints={hints} again={again} reasons={['Found every hazard', quick ? 'Inside the time, no pointers' : 'Inside the time, without a pointer', 'Left the safe things alone']} />}
  </div>;
}
