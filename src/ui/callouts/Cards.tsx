/** The cards that come up during a call-out. None of them says who did it until the power has. */
import { useEffect, useRef } from 'react';
import { boss } from '../state/game';
import { useBoard } from '../board/boardStore';
import { Portrait } from '../portraits/Portrait';
import { Rich } from '../common/ui';
import { casework, useCase } from './caseStore';
import { cap, causeOf, inWords, kindOf, type Kind } from './rules';
import { Skip, SuspectArt } from './SuspectArt';

const focus = (el: HTMLElement | null) => el?.focus({ preventScroll: true });
const FIXED: Record<Kind, string> = { screw: 'Good and tight.', cable: 'Old cable out, new one in, both ends made off.', wires: 'Every wire on its proper screw.', part: 'Old one out, new one in.' };

/** "That's it!" Who, what it takes, what it costs. */
export function BlameCard() {
  const { call, blame, crossed } = useCase(), c = call && blame?.pick ? causeOf(call, blame.pick) : null; if (!call || !blame) return null;
  if (!c) return <div className="veil casecard" onClick={casework.letGo}><div className="card" role="dialog" aria-label="Which one do you mean?" onClick={e => e.stopPropagation()}><div className="pad"><h2>Which one do you mean?</h2><p>More than one thing could go wrong there.</p><div className="whichone">{blame.ids.map((id, i) => <button key={id} ref={i ? undefined : focus} className="btn" onClick={() => casework.choose(id)}>{causeOf(call, id).name}</button>)}</div><button className="btn ghost small" onClick={casework.letGo}>None of those</button></div></div></div>;
  const kind = kindOf(call, c), ask = blame.stage === 'ask';
  return <div className="veil casecard" onClick={ask ? casework.letGo : undefined}><div className="card" role="dialog" aria-label={c.name} onClick={e => e.stopPropagation()}><div className="pad">
    <SuspectArt key={blame.stage} call={call} cause={c} act={ask ? undefined : blame.stage as 'doing' | 'done'} />
    <h2>{c.name}</h2>
    {ask ? <><p>{c.cost ? <><b>£{c.cost}</b> for the part. The customer pays if it needed changing. If it didn’t, it comes off your money.</> : 'No parts to buy, just a bit of your time.'}</p><p className="isdead">Your hands go in for this one. Is it off, locked and proved dead?</p>{crossed.includes(c.id) && <p className="isdead">You’d crossed this one off.</p>}
      <div className="ends"><button className="btn" onClick={casework.letGo}>Not yet</button><button className="btn go" ref={focus} onClick={() => void casework.mend()}>{c.mend}</button></div></>
      : blame.stage === 'doing' ? <p role="status">Hold on…</p>
      : <><p role="status">{FIXED[kind]} Only one way to find out if that was it.</p><div className="ends"><button className="btn" onClick={() => casework.mended(false)}>Not yet</button><button className="btn go" ref={focus} onClick={() => casework.mended(true)}>Switch it on</button></div></>}
  </div></div></div>;
}
/** Mo goes down the list with everything the player has already found out. */
export function TalkCard() {
  const { call, talk } = useCase(); if (!call || !talk) return null;
  return <div className="veil casecard"><div className="card" role="dialog" aria-label="Mo goes through the list"><div className="pad">
    <div className="heldtop"><div className="face"><Portrait who={boss} mood="thinking" /></div><h2>{talk.off.length ? 'You know more than you think' : 'Hold on a minute'}</h2></div>
    {talk.off.length > 0 && <ul className="mocross">{talk.off.map(o => <li key={o.ids[0]}>{o.ids.map(id => <b key={id}>{causeOf(call, id).name}</b>)}<span>{o.why}</span></li>)}</ul>}
    {talk.back.length > 0 && <p className="backon"><b>Back on the list: {talk.back.map(id => inWords(causeOf(call, id))).join(', ')}.</b> Nothing you’ve done has cleared {talk.back.length > 1 ? 'those' : 'that'} yet.</p>}
    <p>{talk.left === 1 ? 'That leaves one. Be sure in your own mind, then go and mend it.' : `${cap(['none', 'one', 'two', 'three', 'four', 'five', 'six'][talk.left] ?? String(talk.left))} left. A good test will split them.`}</p>
    <div className="ends"><button className="btn" onClick={() => casework.heard(true)}>{talk.left === 1 ? 'Talk me through it' : 'What do I test?'}<small>another hint</small></button><button className="btn go" ref={focus} onClick={() => casework.heard(false)}>Leave it with me</button></div>
  </div></div></div>;
}
/** The power's on and it wasn't that. */
export function VerdictCard() {
  const { call, verdict } = useCase(); if (!call || !verdict) return null;
  if (verdict.kind === 'nearly') return <div className="veil casecard"><div className="card" role="dialog" aria-label="Nearly"><div className="pad"><div className="heldtop"><div className="face"><Portrait who={boss} mood="thinking" /></div><h2>You got it, but look</h2></div><p>That was the trouble, and it’s mended. Something else isn’t right yet, though.</p><p className="isdead">{verdict.text}</p><div className="ends"><button className="btn go" ref={focus} onClick={casework.onward}>Back to it</button></div></div></div></div>;
  const waste = verdict.parts.reduce((n, p) => n + p.cost, 0), causes = verdict.parts.map(p => causeOf(call, p.id));
  return <div className="veil casecard"><div className="card" role="alertdialog" aria-label="Still broken"><div className="pad">
    {waste > 0 && <Skip call={call} causes={causes} />}
    <h2>{waste ? `£${waste} in the skip` : 'Nothing wasted but time'}</h2>
    <p>{verdict.seen} {waste ? `There was nothing wrong with ${causes.length > 1 ? 'any of that' : 'it'}, so ${causes.length > 1 ? 'they come' : 'it comes'} off your pay.` : 'That was fine as it was.'}</p>
    <div className="lesson"><div className="face"><Portrait who={boss} mood="thinking" /></div><div>{verdict.parts.map(p => <p key={p.id}>{verdict.parts.length > 1 && <b>{causeOf(call, p.id).name}. </b>}<Rich text={p.why} /></p>)}</div></div>
    <div className="ends"><button className="btn go" ref={focus} onClick={casework.onward}>Back to the hunt</button></div>
  </div></div></div>;
}
/** What's over the board while the power goes back on. */
export function Reveal() {
  const { line, slam } = useCase(), scene = useBoard(s => s.phase === 'sequence'), el = useRef<HTMLDivElement>(null);
  useEffect(() => { if (scene) el.current?.focus({ preventScroll: true }); }, [scene]);
  if (!scene || (!line && !slam)) return null;
  return <div ref={el} tabIndex={-1} className="reveal" role="status">{slam ? <p key={slam} className={`slam ${slam}`}>{slam === 'right' ? 'Fixed!' : 'Still broken'}</p> : <p key={line} className="caption">{line}</p>}</div>;
}
