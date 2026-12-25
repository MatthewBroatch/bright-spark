import { useEffect, useState } from 'react';
import { content } from '../../content';
import { sound } from '../audio/sound';
import { useBoard } from '../board/boardStore';
import { Star } from '../common/icons';
import { Rich } from '../common/ui';
import { callouts } from '../engine';
import { Strip } from '../phone/Doorstep';
import { Portrait } from '../portraits/Portrait';
import { boss, hasUpgrade, reducedMotion, useGame } from '../state/game';
import { caseKey, tally } from '../state/calls';
import { payFor, starsFor } from '../state/progress';
import { useCase } from './caseStore';
import { callPay, causeOf, testsLine } from './rules';

const quietFocus = (el: HTMLElement | null) => el?.focus({ preventScroll: true });
/** Case closed: what it was, what it paid, and one more for the casebook. */
export function CaseResults({ phone }: { phone: boolean }) {
  const s = useCase(), { bangs, shocks, hints } = useBoard(), { go, ring, finishCall, save } = useGame(), call = s.call!, r = s.result!, c = causeOf(call, s.guilty);
  const free = hasUpgrade('flask') ? 1 : 0, paidHints = Math.max(0, hints - free), stars = (starsFor({ requiredPass: true, clean: r.clean, optionalPass: r.neat }) || 1) as 1 | 2 | 3, full = payFor(call.pay, stars, paidHints), pay = callPay(full, s.waste);
  const [first] = useState(() => !save.calls.found[caseKey(call.id, s.guilty)]), [par] = useState(() => callouts.par(call, s.guilty)), [shown, setShown] = useState(0), t = tally(content.callouts!.cases, save.calls);
  useEffect(() => {
    finishCall(call, s.guilty, stars, pay); const calm = reducedMotion(), ts: Array<ReturnType<typeof setTimeout>> = [];
    for (let i = 0; i < stars; i++) ts.push(setTimeout(() => { setShown(i + 1); sound.star(i); }, calm ? 60 : 350 + i * 420)); if (pay) ts.push(setTimeout(sound.coin, 500 + stars * 420));
    return () => ts.forEach(clearTimeout);
  }, []); // eslint-disable-line
  const missed = [bangs && 'a bang', shocks && 'a shock', r.late && 'hands in before it was proved dead', hints > free && (paidHints > 1 ? `${paidHints} hints` : 'a hint')].filter(Boolean).join(', ');
  const why: Array<[boolean, string]> = [[true, 'Mended and safe'], [r.clean, r.clean ? 'No bangs, shocks or hints' : `No bangs, shocks or hints (${missed})`], [r.neat, r.neat ? 'The first thing you changed was the right one' : 'Right first time']];
  const starry = <div className={phone ? 'starrow' : 'stars'} role="img" aria-label={`${stars} out of 3 stars`}>{[0, 1, 2].map(i => phone ? <span key={i}><Star on={false} />{shown > i && <Star on className="star-in" />}</span> : <Star key={i} on={shown > i} className={shown > i ? 'star-in' : ''} />)}</div>;
  const body = <>
    <p className="casepay"><b>£{pay}</b> {s.waste > 0 ? <>earned: £{full}, less £{s.waste} of good parts</> : 'earned'}<span>£{save.money} in the tin</span></p>
    <p className="found">{first && <b className="stampnew">New</b>}<span><strong>{c.name}</strong><small>{first ? 'Into the casebook.' : 'Already in the casebook.'} {t.found} of {t.of} found.</small></span></p>
    <div className="lesson"><div className="face"><Portrait who={boss} mood="proud" /></div><p><Rich text={c.told} /></p></div>
    <p className="tests">{testsLine(s.tests, par)}</p>
    {call.outro?.length ? <Strip lines={call.outro} /> : null}
    <ul className="whys">{why.map(([on, text]) => <li key={text} className={on ? 'on' : ''}><Star on={on} /><span>{text}</span></li>)}</ul>
    <div className="real"><h3>In real life</h3><p><Rich text={call.realLife} /></p></div>
  </>;
  const ends = <><button className="btn" onClick={() => go({ at: 'casebook' })}>Casebook</button><button className="btn" onClick={() => go({ at: 'street' })}>Back to the street</button></>, next = () => ring();
  if (phone) return <div className="phonecard results caseclosed" role="dialog" aria-label="Case closed"><div className="closedtop"><small>{call.address}: {call.title}</small><h1>Case closed</h1></div>{starry}<div className="phonescroll">{body}</div><div className="phonefoot"><button className="btn go big" ref={quietFocus} onClick={next}>Next call</button><div className="pair">{ends}</div></div></div>;
  return <div className="veil"><div className="card debrief caseclosed" role="dialog" aria-label="Case closed"><div className="stripe" /><div className="pad"><h2>Case closed</h2>{starry}{body}<div className="ends">{ends}<button className="btn go" ref={quietFocus} onClick={next}>Next call</button></div></div></div></div>;
}
