import { useEffect, useMemo, useState } from 'react';
import '../codex/codex.css';
import { content } from '../../content';
import type { QuizQuestion } from '../../shared/types';
import { sound } from '../audio/sound';
import { boss, hasUpgrade, useGame, useReducedMotion } from '../state/game';
import { Portrait } from '../portraits/Portrait';
import { Bar } from '../common/ui';
import { Cross, Tick } from '../common/icons';

export const ROUND = 6;
const shuffle = <T,>(a: T[]) => { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
/** Six questions, from as many different topics as there are, with the answers shuffled. */
export function deal(all: QuizQuestion[], n = ROUND): QuizQuestion[] {
  const pool = shuffle(all), out: QuizQuestion[] = [], used = new Set<string>();
  for (const q of pool) if (out.length < n && !used.has(q.topic)) { out.push(q); used.add(q.topic); }
  for (const q of pool) if (out.length < n && !out.includes(q)) out.push(q);
  return out.map(q => { const order = shuffle(q.options.map((_, i) => i)); return { ...q, options: order.map(i => q.options[i]), answer: order.indexOf(q.answer) }; });
}
/** Only what a finished job has taught. */
export const askable = (all: QuizQuestion[], done: Record<string, unknown>) => all.filter(q => q.after !== undefined && Object.hasOwn(done, q.after));
export function Quiz() {
  const done = useGame(g => g.save.levels), pool = useMemo(() => askable(content.quiz, done), [done]);
  return pool.length ? <Round pool={pool} /> : <NothingYet />;
}
/** Mo won't ask about things nobody has shown you. */
const NothingYet = () => <div className="screen quiz"><Bar title="Tea break" sub="No questions yet" /><div className="quizgrid"><div className="kettlebox"><Kettle p={0} on={false} done={false} /></div>
  <div className="qcard"><p className="n">Kettle’s cold</p><h2 className="big">Earn your tea first</h2><p>Mo only asks about things you’ve already done. Finish a job, come back, and there’ll be a question or two waiting.</p><div className="answers"><button className="btn go" autoFocus onClick={() => useGame.getState().go({ at: 'street' })} style={{ justifyContent: 'center' }}>Back to the street</button></div></div></div></div>;
function Round({ pool }: { pool: QuizQuestion[] }) {
  const [round, setRound] = useState(0), qs = useMemo(() => deal(pool), [round]), total = hasUpgrade('flask') ? 110 : 80, calm = useReducedMotion(); // eslint-disable-line
  const [phase, setPhase] = useState<'ready' | 'ask' | 'why' | 'end'>('ready'), [i, setI] = useState(0), [picked, setPicked] = useState<number | null>(null), [marks, setMarks] = useState<boolean[]>([]), [heat, setHeat] = useState(0), best = useGame(g => g.save.quizBest), patch = useGame(g => g.patch), [was, setWas] = useState(best);
  const q = qs[i], score = marks.filter(Boolean).length, good = Math.max(1, qs.length - 1), boiled = heat >= total;
  useEffect(() => { if (phase !== 'ask') return; const t = setInterval(() => setHeat(h => h + 0.25), 250); return () => clearInterval(t); }, [phase]);
  useEffect(() => { sound.loop('kettle', phase === 'ask'); return () => sound.loop('kettle', false); }, [phase]);
  useEffect(() => { if (boiled && phase === 'ask') { sound.relay(); setPhase('end'); } }, [boiled, phase]);
  useEffect(() => { if (phase === 'end') { if (score >= good) sound.success(); if (score > best) patch({ quizBest: score }); } }, [phase]); // eslint-disable-line
  const start = () => { sound.relay(); setWas(best); setRound(round + 1); setI(0); setMarks([]); setHeat(0); setPicked(null); setPhase('ask'); };
  const pick = (n: number) => { if (phase !== 'ask') return; setPicked(n); const ok = n === q.answer; setMarks([...marks, ok]); if (ok) sound.tickGood(); else sound.tickBad(); setPhase('why'); };
  const next = () => { sound.tick(); setPicked(null); if (i + 1 >= qs.length) setPhase('end'); else { setI(i + 1); setPhase('ask'); } };
  const p = Math.min(1, heat / total), secs = Math.max(0, Math.ceil(total - heat));
  return <div className="screen quiz"><Bar title="Tea break" sub={best ? `Best so far: ${best} out of ${ROUND}` : `${qs.length === 1 ? 'One question' : `${['', '', 'Two', 'Three', 'Four', 'Five', 'Six'][qs.length] ?? qs.length} questions`} before the kettle boils`} />
    <div className="quizgrid"><div className="kettlebox"><Kettle p={p} on={phase === 'ask' && !calm} done={boiled} /><div className="marks" role="img" aria-label={`${score} right so far`}>{qs.map((_, n) => <i key={n} className={marks[n] === undefined ? '' : marks[n] ? 'ok' : 'no'}>{marks[n] === undefined ? null : marks[n] ? <Tick /> : <Cross />}</i>)}</div></div>
      {phase === 'ready' && <div className="qcard"><p className="n">Kettle’s filled</p><h2 className="big">Beat the boil</h2><p>{qs.length === 1 ? 'One question' : `${qs.length} questions`} before the kettle clicks off. It stops heating while you read the answers, so take your time over those.</p><div className="answers"><button className="btn go" autoFocus onClick={start} style={{ justifyContent: 'center' }}>Switch the kettle on</button></div></div>}
      {(phase === 'ask' || phase === 'why') && q && <div className="qcard" key={q.id}><p className="n" aria-live="off">Question {i + 1} of {qs.length}<span className="sr">, about {secs} seconds left</span></p><h2>{q.q}</h2>
        <div className="answers">{q.options.map((o, n) => <button key={n} disabled={phase === 'why'} className={phase === 'why' ? (n === q.answer ? 'right' : n === picked ? 'wrong' : '') : ''} onClick={() => pick(n)}>{o}{phase === 'why' && (n === q.answer ? <Tick /> : n === picked ? <Cross /> : null)}</button>)}</div>
        {phase === 'why' && <div className="whybox" role="status"><p><b>{picked === q.answer ? 'Right. ' : 'Not quite. '}</b>{q.why}</p><button className="btn go" autoFocus onClick={next}>{i + 1 >= qs.length ? 'Pour the tea' : 'Next'}</button></div>}</div>}
      {phase === 'end' && <div className="qcard"><div style={{ display: 'flex', gap: 16, alignItems: 'center' }}><div className="face" style={{ width: 92, flex: 'none', borderRadius: 18, overflow: 'hidden', border: '3px solid var(--ink)' }}><Portrait who={boss} mood={score >= good ? 'proud' : score >= 3 ? 'happy' : 'cheeky'} /></div><div><p className="n">{marks.length < qs.length ? 'The kettle won' : 'Tea’s up'}</p><h2 className="big" style={{ margin: 0 }}>{score} out of {qs.length}</h2></div></div>
        <p style={{ marginTop: 12 }}>{score === qs.length ? 'Full marks. You can have the good biscuits.' : score >= 4 ? 'That’s a proper score. Milk, no sugar.' : score >= 2 ? 'Getting there. The Sparkopedia’s got the rest.' : 'We all start somewhere. Have a flick through the Sparkopedia with your tea.'}{score > was && was > 0 ? ' And that’s your best yet.' : ''}</p>
        <div className="answers"><button className="btn go" autoFocus onClick={start} style={{ justifyContent: 'center' }}>Another brew</button><button className="btn" onClick={() => useGame.getState().go({ at: 'codex' })} style={{ justifyContent: 'center' }}>Open the Sparkopedia</button></div></div>}
    </div></div>;
}
/** The timer: water heats from cold to boiling, and you can see it coming. */
function Kettle({ p, on, done }: { p: number; on: boolean; done: boolean }) {
  const S = { stroke: '#0a1228', strokeWidth: 5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }, hot = p > .72, level = 268;
  return <svg viewBox="0 0 360 400" role="img" aria-label={done ? 'The kettle has boiled' : `Kettle ${Math.round(p * 100)} percent of the way to boiling`}>
    <ellipse cx={176} cy={376} rx={136} ry={14} fill="#000" opacity=".3" />
    {(p > .35 || done) && <g className={on ? 'steam' : ''} stroke="#fff" strokeWidth={6 + p * 12} fill="none" strokeLinecap="round" opacity={Math.min(.85, p)}><path d="M52 112q-16-22 0-44t0-44" /><path d="M84 96q-16-22 0-44t0-44" />{hot && <path d="M112 84q-16-22 0-44t0-40" />}</g>}
    <g className={on && hot ? 'wobble' : ''}>
      <path d="M264 150q74-6 66 84-6 62-52 74" fill="none" stroke="#0a1228" strokeWidth="32" strokeLinecap="round" /><path d="M264 150q74-6 66 84-6 62-52 74" fill="none" stroke="#3a4150" strokeWidth="21" strokeLinecap="round" />
      <path d="M86 150Q62 260 72 346H282Q290 250 262 150Z" fill="#dcebf3" {...S} /><path d="M84 176L40 128 54 112 98 146Z" fill="#c9d6de" {...S} />
      <clipPath id="kb"><path d="M86 150Q62 260 72 346H282Q290 250 262 150Z" /></clipPath><g clipPath="url(#kb)"><rect x={50} y={level - 70} width={260} height={230} fill="#7fc4e6" /><rect x={50} y={346 - 148 * p} width={260} height={150} fill="#ff6a4a" opacity={.25 + p * .45} filter="url(#soft)" /><path d={`M50 ${level - 70}q32 ${hot ? 12 : 5} 65 0t65 0 65 0 65 0`} stroke="#fff" strokeWidth="5" fill="none" opacity=".8" />{on && <g className="bubbles" fill="#fff">{Array.from({ length: Math.round(3 + p * 12) }, (_, i) => <circle key={i} cx={88 + (i * 53) % 180} cy={336 - (i * 29) % 60} r={3 + (i % 3) * 2 + p * 3} style={{ animationDelay: `${(i * .17) % 1.1}s` }} />)}</g>}</g>
      <path d="M86 150q88-46 176 0" fill="#2a2d34" {...S} /><circle cx={174} cy={120} r={13} fill="#dc3127" {...S} /><path d="M100 172Q82 250 90 326" stroke="#fff" strokeWidth="9" opacity=".7" fill="none" strokeLinecap="round" /><rect x={58} y={340} width={238} height={26} rx={10} fill="#2a2d34" {...S} /><rect x={268} y={318} width={30} height={20} rx={6} fill={done ? '#8d94a0' : '#ff4a2e'} {...S} strokeWidth={3.5} />
    </g>
    {/* thermometer */}
    <g transform="translate(20 200)"><rect x={-9} y={0} width={18} height={140} rx={9} fill="#fff" {...S} strokeWidth={4} /><rect x={-4} y={134 - 126 * p} width={8} height={126 * p + 6} rx={4} fill="#dc3127" /><circle cy={150} r={16} fill="#dc3127" {...S} strokeWidth={4} /></g>
  </svg>;
}
