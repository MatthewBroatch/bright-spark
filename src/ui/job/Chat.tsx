import { useEffect, useRef, useState } from 'react';
import './job.css';
import { content } from '../../content';
import type { Line } from '../../shared/types';
import { sound } from '../audio/sound';
import { boss } from '../state/game';
import { Portrait } from '../portraits/Portrait';

export const person = (id: string) => content.characters.find(c => c.id === id) ?? { id, name: id, role: '', blurb: '', look: '' };
/** A short doorstep conversation, one line at a time. */
export function Chat({ lines, title, sub, end, done, skip }: { lines: Line[]; title: string; sub: string; end: string; done: () => void; skip?: string }) {
  const [i, setI] = useState(0), btn = useRef<HTMLButtonElement>(null), l = lines[Math.min(i, lines.length - 1)], last = i >= lines.length - 1;
  useEffect(() => { btn.current?.focus({ preventScroll: true }); }, [i]);
  if (!l) return null;
  const p = person(l.who), left = l.who === boss.id;
  const next = () => { sound.tick(); if (last) done(); else setI(i + 1); };
  return <div className="veil chatveil" onClick={next}>
    <div className="chat" role="dialog" aria-label={title} onClick={e => e.stopPropagation()}>
      <div className="chathead"><h2>{title}</h2><span>{sub}</span></div>
      <div className={`talk${left ? '' : ' right'}`} key={i} onClick={next}>
        <div className="bigface"><Portrait who={p} mood={l.mood ?? 'happy'} /></div>
        <div className="say" aria-live="polite"><b>{p.name}</b><p>{l.text}</p></div>
      </div>
      <div className="chatfoot">{!last && lines.length > 1 ? <button className="btn ghost small" onClick={() => { sound.tick(); done(); }}>{skip ?? 'Skip the chat'}</button> : <span />}<span className="dots" aria-hidden="true">{lines.map((_, n) => <i key={n} className={n <= i ? 'on' : ''} />)}</span><button ref={btn} className="btn go" onClick={next}>{last ? end : 'Next'}</button></div>
    </div>
  </div>;
}
