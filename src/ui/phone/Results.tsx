import { useEffect, useRef, useState } from 'react';
import './phone.css';
import { content } from '../../content';
import type { Level } from '../../shared/types';
import { sound } from '../audio/sound';
import { boss, finalJob, isCallBench, recordOf, reducedMotion, useGame } from '../state/game';
import { nextJob, payFor } from '../state/progress';
import { Portrait } from '../portraits/Portrait';
import { Star } from '../common/icons';
import { Rich } from '../common/ui';
import { firstSentence } from './aims';
import { Front, Strip } from './Doorstep';

export interface ResultsProps {
  level: Level; stars: 1 | 2 | 3; hints: number; reasons: [string, string, string]; met?: [boolean, boolean, boolean]; again: () => void;
  /** Play the power run again. Nothing is paid twice. */ replay?: () => Promise<unknown>;
  /** Back to the board as it stands, to add the extras. */ tidy?: () => void;
}
/** After a job on a phone: stars, pay, what you learned, what's next. */
export function Results({ level, stars, hints, reasons, met, again, replay, tidy }: ResultsProps) {
  const { finish, go, play, ring, save } = useGame(), calls = isCallBench(level), calm = reducedMotion();
  const [wasDone] = useState(() => (recordOf(save, level)?.stars ?? 0) > 0), [earned, setEarned] = useState(0), [pay, setPay] = useState(0), [shown, setShown] = useState(0), [lit, setLit] = useState(false), [more, setMore] = useState(false), [away, setAway] = useState(false), main = useRef<HTMLButtonElement>(null), timer = useRef<number>(0);
  useEffect(() => {
    const got = finish(level, stars, payFor(level.pay, stars, hints)), t: Array<ReturnType<typeof setTimeout>> = []; setEarned(got);
    t.push(setTimeout(() => { setLit(true); sound.lightOn(); }, calm ? 0 : 260));
    for (let i = 0; i < stars; i++) t.push(setTimeout(() => { setShown(i + 1); sound.star(i); }, calm ? 60 : 620 + i * 460));
    // The till rolls up, then the coins land.
    const at = calm ? 100 : 720 + stars * 460; t.push(setTimeout(() => {
      if (!got) return; const t0 = performance.now(), ms = calm ? 1 : 750, tick = () => { const f = Math.min(1, (performance.now() - t0) / ms); setPay(Math.round(got * (1 - (1 - f) ** 2))); if (f < 1) timer.current = window.setTimeout(tick, 40); else sound.coin(); }; tick();
    }, at));
    main.current?.focus({ preventScroll: true });
    return () => { t.forEach(clearTimeout); clearTimeout(timer.current); };
  }, []); // eslint-disable-line
  const next = nextJob(content, save), final = level.id === finalJob?.id, pages = level.unlocks.map(id => content.codex.find(c => c.id === id)).filter(x => !!x), [idea, rest] = firstSentence(level.debrief);
  const [works] = useState(() => { const l = level.reactions?.works ?? []; return l[Math.floor(Math.random() * l.length)]; }), talk = level.outro?.length ? level.outro : works ? [works] : [];
  return <div className="phonecard results" role="dialog" aria-label="Job done" hidden={away}>
    <div className="hero"><Front level={level} lit={lit} /><div className="herotext"><small>{level.address}: {level.title}</small><h1>{final ? 'You lit the street' : wasDone ? 'Still got it' : 'Job done'}</h1></div></div>
    <div className="starrow" role="img" aria-label={`${stars} out of 3 stars`}>{[0, 1, 2].map(i => <span key={i}><Star on={false} />{shown > i && <Star on className="star-in" />}</span>)}</div>
    <div className="phonescroll">
      <p className="till" aria-label={earned ? `Paid ${earned} pounds. ${save.money} pounds in the tin` : `Already paid. ${save.money} pounds in the tin`}>{earned ? <><b>£{pay}</b> earned</> : 'Already paid for this one'}<span>£{save.money} in the tin</span></p>
      <div className="learned"><div className="face"><Portrait who={boss} mood="proud" /></div><div><p><Rich text={idea} /></p>
        {more ? <><p><Rich text={rest} /></p>{level.realLife && <><h2>In real life</h2><p><Rich text={level.realLife} /></p></>}</> : (rest || level.realLife) && <button className="again" onClick={() => { sound.tick(); setMore(true); }}>Tell me more</button>}</div></div>
      {pages.length > 0 && <div className="newpages"><span>New in your Sparkopedia</span>{pages.map(p => <button key={p.id} className="btn small" onClick={() => go({ at: 'codex', entry: p.id, back: { at: 'street' } })}>{p.title}</button>)}</div>}
      <Strip lines={talk} />
      <ul className="whys">{reasons.map((r, i) => <li key={i} className={(met?.[i] ?? stars > i) ? 'on' : ''}><Star on={met?.[i] ?? stars > i} /><span>{r}{met?.[i] && stars <= i ? ', but it needs a clean run to count' : ''}</span></li>)}</ul>
      <div className="lesser">{tidy && <button className="btn small" onClick={() => { sound.tick(); tidy(); }}>Go back and add the extras</button>}<button className="btn small" onClick={again}>Start this job again</button></div>
    </div>
    <div className="phonefoot">
      {final ? <button ref={main} className="btn go big" onClick={() => go({ at: 'finale' })}>Throw the big switch</button> : calls ? <button ref={main} className="btn go big" onClick={() => ring()}><small>It’s ringing</small>Answer the phone</button> : next && next.id !== level.id ? <button ref={main} className="btn go big" onClick={() => { sound.door(); play(next); }}><small>Next job</small>{next.title}</button> : null}
      <div className="pair">{replay && <button className="btn" onClick={async () => { setAway(true); await replay(); setAway(false); }}>Watch it again</button>}<button className="btn" onClick={() => go({ at: 'street' })}>Back to the street</button></div>
    </div>
  </div>;
}
