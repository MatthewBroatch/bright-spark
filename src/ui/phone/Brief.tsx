import { useEffect, useRef } from 'react';
import './phone.css';
import type { Level } from '../../shared/types';
import { sound } from '../audio/sound';
import { useGame } from '../state/game';
import { Back, Star } from '../common/icons';
import { MuteButton } from '../common/ui';
import { person } from '../job/Chat';
import { aimsOf } from './aims';
import { Front, Strip } from './Doorstep';

/** Before a job on a phone: whose door, what you'll learn, what it takes. One card, one button. */
export function Brief({ level, done }: { level: Level; done: () => void }) {
  const best = useGame(g => g.save.levels[level.id]?.stars ?? 0), go = useGame(g => g.go), btn = useRef<HTMLButtonElement>(null), aims = aimsOf(level), who = level.client && person(level.client).name;
  useEffect(() => { btn.current?.focus({ preventScroll: true }); }, []);
  return <div className="phonecard brief" role="dialog" aria-label={level.title}>
    <div className="hero"><Front level={level} /><button className="icon" aria-label="Back to the street" onClick={() => go({ at: 'street' })}><Back /></button><span className="mute"><MuteButton /></span>
      <div className="herotext"><small>{level.address}{who && `, for ${who}`}</small><h1>{level.title}</h1></div></div>
    <div className="phonescroll">
      <Strip lines={level.intro} />
      <section><h2>You’ll learn</h2><p className="learnt">{level.learn}</p></section>
      <section><h2>The job</h2><ul className="aims">{aims.map((a, i) => <li key={i}><i aria-hidden="true" /><span>{a.text}{a.extra && <em>For an extra star</em>}</span></li>)}</ul></section>
      {best > 0 && <p className="best"><span className="stars" role="img" aria-label={`Best so far: ${best} of 3 stars`}>{[0, 1, 2].map(i => <Star key={i} on={best > i} />)}</span>Your best so far</p>}
    </div>
    <div className="phonefoot"><button ref={btn} className="btn go big" onClick={() => { sound.pick(); done(); }}>Start the job</button></div>
  </div>;
}
