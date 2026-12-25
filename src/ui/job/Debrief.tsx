import { useEffect, useState } from 'react';
import { content } from '../../content';
import { sound } from '../audio/sound';
import { boss, finalJob, isCallBench, recordOf, useGame } from '../state/game';
import { nextJob, payFor } from '../state/progress';
import { Portrait } from '../portraits/Portrait';
import { Star } from '../common/icons';
import { Rich } from '../common/ui';
import { Chat } from './Chat';
import { isPhone } from '../phone/phone';
import { Results, type ResultsProps } from '../phone/Results';

/** How a job closes: the debrief card, or a full screen of its own on a phone. Settled once, so turning the phone round can't pay twice. */
export function Debrief(p: ResultsProps) { const [phone] = useState(isPhone); return phone ? <Results {...p} /> : <Card {...p} />; }

/** Ready for Enter, without scrolling the stars off the top. */
const quietFocus = (el: HTMLElement | null) => el?.focus({ preventScroll: true });
function Card({ level, stars, hints, reasons, met, again }: ResultsProps) {
  const { finish, go, play, ring, save } = useGame(), calls = isCallBench(level);
  const [shown, setShown] = useState(0), [earned, setEarned] = useState<number | null>(null), [talk, setTalk] = useState(!!level.outro?.length), [wasDone] = useState(() => (recordOf(save, level)?.stars ?? 0) > 0);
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
        {final ? <button className="btn go" ref={quietFocus} onClick={() => go({ at: 'finale' })}>Throw the big switch</button> : <><button className="btn" onClick={() => go({ at: 'street' })}>Back to the street</button>{calls ? <button className="btn go" ref={quietFocus} onClick={() => ring()}>Answer the phone</button> : next && !wasDone && next.id !== level.id && <button className="btn go" ref={quietFocus} onClick={() => { sound.door(); play(next); }}>Next: {next.title}</button>}</>}
      </div>
    </div>
  </div></div>;
}
