import { useEffect, useMemo, useState } from 'react';
import type { WiringLevel } from '../../shared/types';
import { Board } from '../board/Board';
import { board, setDirector, useBoard } from '../board/boardStore';
import { isPhone } from '../phone/phone';
import { show } from '../phone/show';
import { Stage } from '../phone/Stage';
import { hasUpgrade, useGame } from '../state/game';
import { sound } from '../audio/sound';
import { starsFor } from '../state/progress';
import { Bar } from '../common/ui';
import { Sheet } from '../common/icons';
import { Intro } from './Intro';
import { Debrief } from './Debrief';
import { Notebook, pagesFor } from './Notebook';
import { EditButtons, Guest, JobSheet, MoBubble, Neighbour, PowerButton, Tester, Tools } from './Hud';

export function WiringJob({ level }: { level: WiringLevel }) {
  const [phase, setPhase] = useState<'chat' | 'work' | 'done'>(level.intro.length ? 'chat' : 'work'), [open, setOpen] = useState(false);
  const s = useBoard(), go = useGame(g => g.go);
  useEffect(() => { board.load(level); if (hasUpgrade('radio')) sound.loop('radio', true); return () => { board.unload(); sound.loop('radio', false); }; }, [level]);
  // On a phone the switch-on is a show, and a job that works goes straight on to the results.
  const [phone] = useState(isPhone), cinema = s.scene === 'run' || s.scene === 'hold';
  useEffect(() => { if (!phone) return; setDirector(async () => { setOpen(false); if (await show.run() === 'ok') { sound.loop('hum', false); setPhase('done'); } }); return () => setDirector(null); }, [phone]);
  const pages = useMemo(() => pagesFor(level), [level]);
  const all = s.results && s.shown >= s.results.length;
  useEffect(() => { if (s.phase === 'results' && all && !s.guest && !phone) { const t = setTimeout(() => setOpen(true), 1500); return () => clearTimeout(t); } if (s.phase !== 'results') setOpen(false); }, [s.phase, all, s.guest]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (phase !== 'work') return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) board.redo(); else board.undo(); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); board.redo(); } else if ((e.key === 'Delete' || e.key === 'Backspace') && useBoard.getState().wireSel) board.snip(useBoard.getState().wireSel!); else if (e.key === 'Escape') { const b = useBoard.getState(); if (b.picked || b.wireSel) board.pick(null); else setOpen(false); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [phase]);
  const opt = level.goals.filter(g => g.optional), passed = new Set((s.results ?? []).filter(r => r.pass).map(r => r.id));
  const freeHints = hasUpgrade('flask') ? 1 : 0, late = !!s.results?.some(r => r.late), clean = !late && s.bangs === 0 && s.shocks === 0 && s.hints <= freeHints && !s.showedMe;
  const neat = opt.every(g => passed.has(g.id));
  const stars = (starsFor({ requiredPass: true, clean, optionalPass: neat }) || 1) as 1 | 2 | 3;
  const missed = [s.bangs && (s.bangs > 1 ? `${s.bangs} bangs` : 'one bang'), s.shocks && 'a shock', late && 'hands in before it was dead', s.hints > freeHints && 'hints taken', s.showedMe && 'Mo did it'].filter(Boolean).join(', ');
  const ticks = s.results ? s.results.slice(0, s.shown).filter(r => r.pass).length : 0;
  if (s.level !== level) return null;
  return <div className={`job${cinema ? ' cinema' : ''}`}>
    <Bar title={level.title} sub={level.address} onBack={() => go({ at: 'street' })}><button className="btn small sheetchip" aria-expanded={open} onClick={() => { sound.tick(); setOpen(!open); }}><Sheet /> {ticks}/{level.goals.length}</button></Bar>
    <Board>{!s.scene && <MoBubble />}<Tester /><Neighbour /><Guest />{pages && <Notebook pages={pages} />}</Board>
    <Stage />
    <JobSheet phone={phone} open={open} close={() => setOpen(false)} finish={() => { sound.loop('hum', false); setPhase('done'); }} />
    <div className="tray"><Tools /><EditButtons phone={phone} /><PowerButton /></div>
    {phase === 'chat' && <Intro level={level} end="Get to work" done={() => { setPhase('work'); if (phone) void show.tour(level); }} />}
    {phase === 'done' && <Debrief level={level} stars={stars} met={[true, clean, neat]} hints={s.hints - freeHints > 0 ? s.hints - freeHints : 0} again={() => { board.load(level); setPhase('work'); }} replay={async () => { await show.run(true); sound.loop('hum', false); }} tidy={clean && !neat ? () => { setPhase('work'); void show.back(); } : undefined}
      reasons={['It works and it’s safe', clean ? 'No bangs, shocks or hints' : `No bangs, shocks or hints (${missed})`, opt.length ? 'All the neat extras' : 'Clean and tidy']} />}
  </div>;
}
