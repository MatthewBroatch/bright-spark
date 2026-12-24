import { useEffect, useRef, useState } from 'react';
import './lab.css';
import type { LabLevel, Mood } from '../../shared/types';
import { sound } from '../audio/sound';
import { boss, hasUpgrade, useGame } from '../state/game';
import { Portrait } from '../portraits/Portrait';
import { Bar, Rich } from '../common/ui';
import { Intro } from '../job/Intro';
import { Debrief } from '../job/Debrief';
import { labStars } from './logic';
import { Compare, Dials, FuseOrFlex, PickFuse, WorkOut } from './steps';

/** Mo's bench: hands-on lessons, one idea at a time. */
export function LabJob({ level }: { level: LabLevel }) {
  const go = useGame(g => g.go), [phase, setPhase] = useState<'chat' | 'work' | 'done'>(level.intro.length ? 'chat' : 'work');
  const [i, setI] = useState(0), [won, setWon] = useState(false), [hints, setHints] = useState(0), [hint, setHint] = useState(false), [misses, setMisses] = useState(0), [said, setSaid] = useState<string | null>(null), [run, setRun] = useState(0), next = useRef<HTMLButtonElement>(null), turned = useRef(0);
  const step = level.steps[i], last = i === level.steps.length - 1, free = hasUpgrade('flask') ? 1 : 0;
  useEffect(() => { if (hasUpgrade('radio')) sound.loop('radio', true); return () => sound.loop('radio', false); }, []);
  useEffect(() => { if (won) next.current?.focus({ preventScroll: true }); }, [won]);
  const win = () => { setSaid(null); setWon(true); sound.success(); };
  const on = () => { sound.tick(); if (last) { setPhase('done'); return; } turned.current = performance.now(); setI(i + 1); setWon(false); setHint(false); setSaid(null); };
  const again = () => { setI(0); setWon(false); setHint(false); setHints(0); setMisses(0); setSaid(null); setRun(run + 1); setPhase('work'); };
  const p = { done: won, win, miss: () => setMisses(m => m + 1), say: setSaid }, key = `${run}:${step.id}`;
  const mood: Mood = won ? 'proud' : said ? 'worried' : hint ? 'thinking' : 'happy', words = won ? step.learned : said ?? step.ask;
  return <div className="screen lab">
    <Bar title={level.title} sub={level.address} onBack={() => go({ at: 'street' })}><ol className="pips" aria-label={`Step ${i + 1} of ${level.steps.length}`}>{level.steps.map((s, n) => <li key={s.id} className={n < i || (n === i && won) ? 'on' : n === i ? 'now' : ''} />)}</ol></Bar>
    <div className={`labmo${won ? ' won' : ''}`}><div className="face"><Portrait who={boss} mood={mood} /></div><div className="grow" role="status"><p key={words}><Rich text={words} /></p>{hint && !won && <p className="hintnote">{step.hint}</p>}</div>
      {won ? <button ref={next} className="btn go" onClick={on}>{last ? 'All done' : 'Next'}</button> : !hint && <button className="btn small" onClick={() => { if (performance.now() - turned.current < 700) return; /* the second half of a double click on Next, which was just here */ sound.tick(); setHint(true); setHints(hints + 1); }}>Hint<small>{hints < free ? 'free' : 'costs a star'}</small></button>}</div>
    <main className="bench" key={key}>
      {step.kind === 'dials' ? <Dials step={step} {...p} /> : step.kind === 'compare' ? <Compare step={step} {...p} /> : step.kind === 'work-out' ? <WorkOut step={step} {...p} /> : step.kind === 'fuse-or-flex' ? <FuseOrFlex step={step} {...p} /> : <PickFuse step={step} {...p} />}
    </main>
    {phase === 'chat' && <Intro level={level} end="To the bench" done={() => setPhase('work')} />}
    {phase === 'done' && <Debrief level={level} stars={labStars(hints, free, misses)} met={[true, hints <= free, misses === 0]} hints={Math.max(0, hints - free)} again={again} reasons={['Everything tried on the bench', 'No hints', misses ? `Sums and fuses right first time (${misses} went wrong)` : 'Sums and fuses right first time']} />}
  </div>;
}
