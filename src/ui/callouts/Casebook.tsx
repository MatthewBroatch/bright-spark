import { useEffect } from 'react';
import '../job/job.css';
import './callouts.css';
import { content } from '../../content';
import { sound } from '../audio/sound';
import { Phone, Star } from '../common/icons';
import { Bar } from '../common/ui';
import { person } from '../job/Chat';
import { Portrait } from '../portraits/Portrait';
import { boss, useGame } from '../state/game';
import { caseKey, tally } from '../state/calls';

/** Every fault found so far, by customer, with the gaps showing. */
export function Casebook() {
  const { save, play, ring } = useGame(), { bench, cases } = content.callouts!, t = tally(cases, save.calls), done = !!save.calls.bench;
  useEffect(() => { sound.ring(); }, []);
  return <div className="screen casebook">
    <Bar title="The casebook" sub={`${t.found} of ${t.of} faults found`} />
    <main>
      <section className="ringer"><div className="grow"><h2>{done ? 'The phone’s ringing' : 'Before you pick up'}</h2><p>{done ? 'Somebody’s got trouble. There’s a list of things it could be, and only one of them did it.' : 'Every fault leaves a different trace. A little while on Mo’s bench and you’ll know what you’re looking at.'}</p></div>
        <div className="ringbtns">{done ? <button className="btn go big" autoFocus onClick={() => ring()}><Phone />Answer it</button> : <><button className="btn go big" autoFocus onClick={() => play(bench)}>To Mo’s bench</button><button className="btn" onClick={() => ring()}><Phone />Straight to a call</button></>}</div></section>
      <div className="files">{cases.map(c => { const n = c.causes.filter(x => save.calls.found[caseKey(c.id, x.id)]).length, who = person(c.client); return <section key={c.id} className="file" aria-label={`${who.name}, ${c.title}`}>
        <header><div className="face"><Portrait who={who} mood={n ? 'happy' : 'worried'} /></div><div><h3>{c.title}</h3><p>{who.name}, {c.address}</p></div><b aria-label={`${n} of ${c.causes.length} found`}>{n}/{c.causes.length}</b></header>
        <ul>{[...c.causes].sort((a, b) => Number(!!save.calls.found[caseKey(c.id, b.id)]) - Number(!!save.calls.found[caseKey(c.id, a.id)])).map(x => { const f = save.calls.found[caseKey(c.id, x.id)]; return <li key={x.id} className={f ? 'got' : ''}>{f ? <><span>{x.name}</span><span className="ministars" role="img" aria-label={`${f.stars} stars`}>{[1, 2, 3].map(k => <Star key={k} on={f.stars >= k} />)}</span></> : <span>Not found yet</span>}</li>; })}</ul>
      </section>; })}</div>
      {done && <section className="ringer again"><div className="face"><Portrait who={boss} mood="happy" /></div><div className="grow"><h3>{bench.title}</h3><p>{bench.learn}</p></div><button className="btn" onClick={() => play(bench)}>Do the bench again</button></section>}
    </main>
  </div>;
}
