/** One call-out, from the phone ringing to the money. */
import { useEffect, useLayoutEffect, useState } from 'react';
import '../job/job.css';
import '../phone/phone.css';
import './callouts.css';
import type { CallOut } from '../../shared/types';
import { sound } from '../audio/sound';
import { Board } from '../board/Board';
import { board, useBoard } from '../board/boardStore';
import { Bar } from '../common/ui';
import { Sheet } from '../common/icons';
import { EditButtons, Guest, MoBubble, Neighbour, PowerButton, Tester, Tools } from '../job/Hud';
import { isPhone } from '../phone/phone';
import { hasUpgrade, useGame } from '../state/game';
import { Call } from './Call';
import { BlameCard, Reveal, TalkCard, VerdictCard } from './Cards';
import { CaseResults } from './CaseResults';
import { casework, useCase } from './caseStore';
import { Clipboard, FocusStrip, standing } from './Clipboard';

export function CaseJob({ call, guilty }: { call: CallOut; guilty: string }) {
  const [open, setOpen] = useState(false), [phone] = useState(isPhone), go = useGame(g => g.go), s = useCase(), level = useBoard(b => b.level);
  useLayoutEffect(() => { casework.begin(call, guilty); if (hasUpgrade('radio')) sound.loop('radio', true); return () => { casework.end(); sound.loop('radio', false); }; }, [call, guilty]);
  const working = s.stage === 'work';
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!working) return; const b = useBoard.getState(), c = useCase.getState();
      if (e.key === 'Escape') { if (c.blame?.stage === 'ask') casework.letGo(); else if (c.talk) casework.heard(false); else if (c.verdict) casework.onward(); else if (b.picked || b.wireSel) board.pick(null); else if (c.focus) casework.look(null); else setOpen(false); return; }
      if (c.blame || c.talk || c.verdict) return;
      const mod = e.ctrlKey || e.metaKey, key = e.key.toLowerCase();
      if (mod && key === 'z') { e.preventDefault(); if (e.shiftKey) board.redo(); else board.undo(); } else if (mod && key === 'y') { e.preventDefault(); board.redo(); } else if ((e.key === 'Delete' || e.key === 'Backspace') && b.wireSel) board.snip(b.wireSel);
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [working]);
  if (s.call !== call || s.level !== level) return null;
  return <div className={`job case${s.focus ? ' focusing' : ''}`}>
    <Bar title={call.title} sub={call.address} onBack={() => go({ at: 'street' })}><button className="btn small sheetchip" aria-expanded={open} aria-label={`Clipboard, ${standing(s)} suspects left`} onClick={() => { sound.tick(); setOpen(!open); }}><Sheet /> {standing(s)} left</button></Bar>
    <Board><MoBubble /><Tester /><Neighbour /><Guest /><Reveal /></Board>
    <Clipboard open={open} close={() => setOpen(false)} />
    <div className="tray"><FocusStrip /><Tools /><EditButtons phone={phone} /><PowerButton /></div>
    <BlameCard /><TalkCard /><VerdictCard />
    {s.stage === 'ring' && <Call done={casework.toWork} />}
    {s.stage === 'done' && <CaseResults phone={phone} />}
  </div>;
}
