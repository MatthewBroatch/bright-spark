import type { CallOut } from '../../shared/types';
import { useMemo } from 'react';
import { useBoard } from '../board/boardStore';
import { hasUpgrade } from '../state/game';
import { sound } from '../audio/sound';
import { Cross, Undo } from '../common/icons';
import { Isolation } from '../job/Hud';
import { person } from '../job/Chat';
import { isolationNow } from '../job/isolationNow';
import { casework, useCase } from './caseStore';
import { causeOf, kindOf } from './rules';

export const standing = (s: { call: CallOut | null; crossed: string[]; mended: string[] }) => s.call ? s.call.causes.filter(c => !s.crossed.includes(c.id) && !s.mended.includes(c.id)).length : 0;
/** Everyone who could have done it. Tap a name to see where it is. Crossing off is the player's to do, and to get wrong. */
export function Clipboard({ open, close }: { open: boolean; close: () => void }) {
  const s = useCase(), { phase, hints, level, log } = useBoard(), call = s.call!, busy = phase === 'sequence', left = standing(s), free = hasUpgrade('flask'), iso = useMemo(() => isolationNow(level, log).report, [level, log]), off = iso.steps.find(x => x.id === 'off')?.done;
  return <aside className="sheet clipboard" data-open={open} aria-label="Clipboard: the suspects">
    <div className="clip" aria-hidden="true" />
    <div className="cliptop"><h2>Suspects</h2><b>{left} left</b><button className="btn small sheetchip" onClick={close}>Close</button></div>
    <p className="learn">One of these did it. Tap a name to see where it is. Cross off the ones you’ve cleared.</p>
    <ul className="suspects">{call.causes.map(c => { const out = s.crossed.includes(c.id), done = s.mended.includes(c.id), here = s.focus === c.id; return <li key={c.id} className={`${out || done ? 'out' : ''}${here ? ' here' : ''}`}>
      <button className="who" aria-pressed={here} disabled={busy} onClick={() => { casework.look(here ? null : c.id); if (!here) close(); }}><span>{c.name}</span>{done ? <small>{kindOf(call, c) === 'screw' ? 'You tightened this' : 'You changed this'}</small> : out && <small className="sr">Crossed off</small>}</button>
      {!done && <button className="crossoff" disabled={busy} aria-label={out ? `Put ${c.name} back on the list` : `Cross off ${c.name}`} onClick={() => casework.cross(c.id)}>{out ? <Undo /> : <Cross />}</button>}
      {here && !done && <button className="btn small go blameit" onClick={() => { close(); casework.accuse(c.id); }}>That’s it!</button>}
    </li>; })}</ul>
    <div className="hints"><button className="btn" disabled={busy} onClick={() => { close(); casework.hint(); }}>{s.aim ? 'Where were we, Mo?' : hints ? 'Another hint' : 'Ask Mo for a hint'}</button>{!s.aim && hints === 0 && <p className="learn">{free ? 'First one’s free: the flask keeps Mo sweet.' : 'A hint costs a star and a couple of quid.'}</p>}</div>
    {off && !iso.complete && <Isolation />}
    {s.notes.length > 0 && <div className="notes"><h3>Your readings</h3>{s.notes.map(n => <p key={n} className="note">{n}</p>)}</div>}
    <details className="saidon"><summary>What they said on the phone</summary>{s.level!.intro.map((l, i) => <p key={i}><b>{person(l.who).name}:</b> {l.text}</p>)}</details>
  </aside>;
}
/** On a phone the clipboard is away while you work, so whoever you're looking at rides along above the tools. */
export function FocusStrip() {
  const { call, focus, crossed, mended } = useCase(); if (!call || !focus) return null; const c = causeOf(call, focus), out = crossed.includes(focus), done = mended.includes(focus);
  return <div className="casestrip" role="group" aria-label={c.name}><span>{c.name}</span>{!done && <><button className="btn small" onClick={() => { casework.cross(focus); if (!out) casework.look(null); }}>{out ? 'Put back' : 'Cross off'}</button><button className="btn small go" onClick={() => casework.accuse(focus)}>That’s it!</button></>}<button className="icon" aria-label="Stop looking at this one" onClick={() => { sound.tick(); casework.look(null); }}><Cross /></button></div>;
}
