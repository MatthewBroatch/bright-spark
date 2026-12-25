/** The phone goes. */
import { useEffect, useRef, useState } from 'react';
import { sound } from '../audio/sound';
import { boss, useGame } from '../state/game';
import { Phone } from '../common/icons';
import { person } from '../job/Chat';
import { Portrait } from '../portraits/Portrait';
import { useCase } from './caseStore';

export function Call({ done }: { done: () => void }) {
  const { call, level } = useCase(), go = useGame(g => g.go), [up, setUp] = useState(false), [i, setI] = useState(0), btn = useRef<HTMLButtonElement>(null), log = useRef<HTMLOListElement>(null);
  useEffect(() => { if (up) return; sound.ring(); const t = setInterval(sound.ring, 2600); return () => clearInterval(t); }, [up]);
  useEffect(() => { btn.current?.focus({ preventScroll: true }); log.current?.lastElementChild?.scrollIntoView({ block: 'nearest' }); }, [up, i]);
  const lines = level!.intro, who = person(call!.client), last = i >= lines.length - 1, now = lines[Math.min(i, lines.length - 1)];
  return <div className={`callscreen${up ? ' up' : ''}`} role="dialog" aria-label={up ? `On the phone to ${who.name}` : `${who.name} is ringing`}>
    <div className="handset">
      <header><div className="caller"><Portrait who={who} mood={up ? (now.who === who.id ? now.mood ?? 'worried' : 'worried') : 'worried'} /></div><div><h1>{who.name}</h1><p>{call!.address}</p><small>{up ? 'On the phone' : 'is ringing…'}</small></div></header>
      {up && <ol ref={log} className="said" aria-live="polite">{lines.slice(0, i + 1).map((l, n) => <li key={n} className={l.who === boss.id ? 'mine' : ''}><b>{l.who === boss.id ? `${boss.name}, listening in` : person(l.who).name}</b>{l.text}</li>)}</ol>}
      <footer>{up ? <>{!last && <button className="btn ghost small" onClick={done}>Skip</button>}<button ref={btn} className="btn go big" onClick={() => { if (last) done(); else { sound.tick(); setI(i + 1); } }}>{last ? 'On my way' : 'Go on'}</button></>
        : <><button ref={btn} className="answer" onClick={() => { sound.handset(); setUp(true); }}><Phone /><span>Answer</span></button><button className="btn ghost small" onClick={() => go({ at: 'street' })}>Let it ring</button></>}</footer>
    </div>
  </div>;
}
