import { useEffect, useRef } from 'react';
import './phone.css';
import { boss } from '../state/game';
import { Portrait } from '../portraits/Portrait';
import { useBoard } from '../board/boardStore';
import { Tick } from '../common/icons';
import { BANNERS, show } from './show';

/** What sits over the board while the camera has it: captions, goals landing, and why it stopped. */
export function Stage() {
  const { scene, caption, results, shown, held, level } = useBoard(), back = useRef<HTMLButtonElement>(null), skip = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (held) back.current?.focus({ preventScroll: true }); else if (scene === 'run' || scene === 'tour') skip.current?.focus({ preventScroll: true }); }, [held, scene]);
  if (!scene) return null;
  if (held) return <div key="held" className="held" role="dialog" aria-label={held.title}>
    <div className="heldtop"><div className="face"><Portrait who={boss} mood={held.mood} /></div><div><h2>{held.title}</h2>{held.total > 1 && <small>{held.done} of {held.total} done</small>}</div></div>
    <p>{held.text}</p>{held.hint && <p className="heldhint">{held.goal && <b>{held.goal}</b>}{held.hint}</p>}
    <button ref={back} className="btn go big" onClick={() => void show.back()}>Back to it</button></div>;
  if (scene === 'hold') return null;
  const seen = (results ?? []).slice(0, shown), from = Math.max(0, seen.length - BANNERS);
  return <div key="run" className="stagelayer">
    <button ref={skip} className="skiplayer" aria-label="Skip" onClick={show.skip}><span>Tap to skip</span></button>
    {caption && <p className="caption" key={caption} role="status">{caption}</p>}
    {seen.length > 0 && <ol className="banners" role="status">{seen.slice(from).map(r => { const g = level.goals.find(x => x.id === r.id)!; return <li key={r.id} className={r.pass ? 'pass' : ''}><span className="box">{r.pass ? <Tick /> : <i />}</span><span>{g.text}{!r.pass && <em>{g.optional ? 'An extra for next time' : 'Not yet'}</em>}</span></li>; })}</ol>}
  </div>;
}
