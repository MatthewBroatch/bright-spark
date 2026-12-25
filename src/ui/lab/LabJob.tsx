import { useEffect, useRef, useState } from 'react';
import './lab.css';
import './hands.css';
import './power.css';
import type { LabLevel, LabStep, Mood } from '../../shared/types';
import { sound } from '../audio/sound';
import { boss, hasUpgrade, useGame } from '../state/game';
import { Portrait } from '../portraits/Portrait';
import { Bar, Rich } from '../common/ui';
import { Intro } from '../job/Intro';
import { Debrief } from '../job/Debrief';
import { labStars } from './logic';
import { cleanLine } from './hands';
import { Fetch, Strip, Tag } from './doing';
import { Test } from './testing';
import { Join, LockOff } from './locking';
import { BreakerBench, SizeUp } from './breaker';
import { RingBench } from './ring';
import { Halve } from './halve';
import { Splash, Zones } from './wet';
import { Compare, Dials, FuseOrFlex, PickFuse, WorkOut } from './steps';

const HANDS = new Set<LabStep['kind']>(['strip', 'fetch', 'test', 'lock-off', 'join', 'tag', 'breaker', 'ring', 'size-up', 'splash', 'zones', 'halve']);
/** Mo's bench: hands-on lessons, one idea at a time. */
export function LabJob({ level }: { level: LabLevel }) {
  const go = useGame(g => g.go), [phase, setPhase] = useState<'chat' | 'work' | 'done'>(level.intro.length ? 'chat' : 'work');
  const [i, setI] = useState(0), [won, setWon] = useState(false), [hints, setHints] = useState(0), [hint, setHint] = useState(false), [misses, setMisses] = useState(0), [said, setSaid] = useState<{ t: string; mood: Mood } | null>(null), [last1, setLast] = useState<string | undefined>(), [run, setRun] = useState(0), next = useRef<HTMLButtonElement>(null), turned = useRef(0);
  const step = level.steps[i], last = i === level.steps.length - 1, free = hasUpgrade('flask') ? 1 : 0;
  useEffect(() => { if (hasUpgrade('radio')) sound.loop('radio', true); return () => sound.loop('radio', false); }, []);
  useEffect(() => { if (won) next.current?.focus({ preventScroll: true }); }, [won]);
  const win = (word?: string) => { setSaid(null); setLast(word); setWon(true); sound.success(); };
  const on = () => { sound.tick(); if (last) { setPhase('done'); return; } turned.current = performance.now(); setI(i + 1); setWon(false); setHint(false); setSaid(null); };
  const again = () => { setI(0); setWon(false); setHint(false); setHints(0); setMisses(0); setSaid(null); setRun(run + 1); setPhase('work'); };
  const p = { done: won, win, miss: () => setMisses(m => m + 1), say: (t: string | null, mood: Mood = 'worried') => setSaid(t ? { t, mood } : null) }, key = `${run}:${step.id}`;
  const mood: Mood = won ? 'proud' : said ? said.mood : hint ? 'thinking' : 'happy', words = won ? step.learned : said?.t ?? step.ask, hands = HANDS.has(step.kind);
  return <div className="screen lab">
    <Bar title={level.title} sub={level.address} onBack={() => go({ at: 'street' })}><ol className="pips" aria-label={`Step ${i + 1} of ${level.steps.length}`}>{level.steps.map((s, n) => <li key={s.id} className={n < i || (n === i && won) ? 'on' : n === i ? 'now' : ''} />)}</ol></Bar>
    <div className={`labmo${won ? ' won' : ''}${hands ? ' hands' : ''}${step.kind === 'dials' && step.ask.length > 130 ? ' wordy' : ''}`}><div className="face"><Portrait who={boss} mood={mood} /></div><div className="grow" role="status">{won && last1 && <p className="lastword"><Rich text={last1} /></p>}<p key={words}><Rich text={words} /></p>{hint && !won && <p className="hintnote">{step.hint}</p>}</div>
      {won ? <button ref={next} className="btn go" onClick={on}>{last ? 'All done' : 'Next'}</button> : !hint && <button className="btn small" onClick={() => { if (performance.now() - turned.current < 700) return; /* the second half of a double click on Next, which was just here */ sound.tick(); setHint(true); setHints(hints + 1); }}>Hint<small>{hints < free ? 'free' : 'costs a star'}</small></button>}</div>
    <main className="bench" key={key}>
      {step.kind === 'dials' ? <Dials step={step} {...p} /> : step.kind === 'compare' ? <Compare step={step} {...p} /> : step.kind === 'work-out' ? <WorkOut step={step} {...p} /> : step.kind === 'fuse-or-flex' ? <FuseOrFlex step={step} {...p} /> : step.kind === 'pick-fuse' ? <PickFuse step={step} {...p} />
        : step.kind === 'strip' ? <Strip step={step} {...p} /> : step.kind === 'fetch' ? <Fetch step={step} {...p} /> : step.kind === 'test' ? <Test step={step} {...p} /> : step.kind === 'lock-off' ? <LockOff step={step} {...p} /> : step.kind === 'join' ? <Join step={step} {...p} /> : step.kind === 'tag' ? <Tag step={step} {...p} />
        : step.kind === 'breaker' ? <BreakerBench step={step} {...p} /> : step.kind === 'ring' ? <RingBench step={step} {...p} /> : step.kind === 'size-up' ? <SizeUp step={step} {...p} /> : step.kind === 'halve' ? <Halve step={step} {...p} /> : step.kind === 'splash' ? <Splash step={step} {...p} /> : <Zones step={step} {...p} />}
    </main>
    {phase === 'chat' && <Intro level={level} end="To the bench" done={() => setPhase('work')} />}
    {phase === 'done' && <Debrief level={level} stars={labStars(hints, free, misses)} met={[true, hints <= free, misses === 0]} hints={Math.max(0, hints - free)} again={again} reasons={['Everything tried on the bench', 'No hints', cleanLine(level.steps, misses)]} />}
  </div>;
}
