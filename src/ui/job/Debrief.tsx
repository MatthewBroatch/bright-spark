import { useEffect, useState } from 'react';
import { content } from '../../content';
import type { Level } from '../../shared/types';
import { sound } from '../audio/sound';
import { boss, finalJob, useGame } from '../state/game';
import { nextJob, payFor } from '../state/progress';
import { Portrait } from '../portraits/Portrait';
import { Star } from '../common/icons';
import { Rich } from '../common/ui';
import { Chat } from './Chat';

export function Debrief({ level, stars, hints, reasons, met, again }: { level: Level; stars: 1 | 2 | 3; hints: number; reasons: [string, string, string]; /** What was managed, line by line. Stars still go in order. */ met?: [boolean, boolean, boolean]; again: () => void }) {
  const { finish, go, play, save } = useGame();
  const [shown, setShown] = useState(0), [earned, setEarned] = useState<number | null>(null), [talk, setTalk] = useState(!!level.outro?.length), [wasDone] = useState(() => (save.levels[level.id]?.stars ?? 0) > 0);
  useEffect(() => { setEarned(finish(level, stars, payFor(level.pay, stars, hints))); }, []); // eslint-disable-line
  useEffect(() => {
    if (talk) return; const t: ReturnType<typeof setTimeout>[] = [];
    for (let i = 0; i < stars; i++) t.push(setTimeout(() => { setShown(i + 1); sound.star(i); }, 350 + i * 420)); t.push(setTimeout(() => sound.coin(), 500 + stars * 420));
    return () => t.forEach(clearTimeout);
  }, [talk, stars]);
  if (talk) return <Chat lines={level.outro!} title={level.title} sub={level.address} end="How did I do?" skip="Skip" done={() => setTalk(false)} />;
  const next = nextJob(content, save), final = level.id === finalJob?.id, pages = level.unlocks.map(id => content.codex.find(c => c.id === id)).filter(x => !!x);
  return <div className="veil"><div className="card debrief" role="dialog" aria-label="Job done">
    <div className="stripe" />
    <div className="pad">
      <h2>{final ? 'You lit the street' : wasDone ? 'Still got it' : 'Job done'}</h2>
      <div className="stars" role="img" aria-label={`${stars} out of 3 stars`}>{[0, 1, 2].map(i => <Star key={i} on={shown > i} className={shown > i ? 'star-in' : ''} />)}</div>
      <ul className="why">{reasons.map((r, i) => <li key={i} className={(met?.[i] ?? stars > i) ? 'on' : ''}>{r}{met?.[i] && stars <= i ? ', but it needs a clean run to count' : ''}</li>)}</ul>
      <p className="paid">{earned ? <>Paid <b>£{earned}</b></> : 'Already paid for this one'}<span>£{save.money} in the tin</span></p>
      <div className="lesson"><div className="face"><Portrait who={boss} mood="proud" /></div><p><Rich text={level.debrief} /></p></div>
      {level.realLife && <div className="real"><h3>In real life</h3><p><Rich text={level.realLife} /></p></div>}
      {pages.length > 0 && <div className="unlocked"><span>New in your Sparkopedia</span>{pages.map(p => <button key={p.id} className="btn small" onClick={() => go({ at: 'codex', entry: p.id, back: { at: 'street' } })}>{p.title}</button>)}</div>}
      <div className="ends">
        <button className="btn ghost" onClick={again}>Do it again</button>
        {final ? <button className="btn go" autoFocus onClick={() => go({ at: 'finale' })}>Throw the big switch</button> : <><button className="btn" onClick={() => go({ at: 'street' })}>Back to the street</button>{next && !wasDone && next.id !== level.id && <button className="btn go" autoFocus onClick={() => { sound.door(); play(next); }}>Next: {next.title}</button>}</>}
      </div>
    </div>
  </div></div>;
}
