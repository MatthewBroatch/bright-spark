import { useEffect, useRef, useState } from 'react';
import './street.css';
import { content } from '../../content';
import { boss, jobs, reducedMotion, useGame } from '../state/game';
import { sound } from '../audio/sound';
import { Portrait } from '../portraits/Portrait';
import { bangWord } from './Street';
import { ADDRESSES, addressX, Ground, GROUND, House, HOUSE, Lamppost, LIGHTS, Pub, Sky, Snow, StreetDefs } from './houses';

const SIGN = ['Merry', 'Christmas,', 'Filament', 'Row'], LETTERS = SIGN.join('').length;
/** The big switch-on. The player throws it; nothing here happens by itself. */
export function Finale() {
  const { save, patch, go } = useGame(), [stage, setStage] = useState<'dark' | 'count' | 'lit' | 'card'>('dark'), [n, setN] = useState(3), [lights, setLights] = useState(0), [letters, setLetters] = useState(0), [rockets, setRockets] = useState<Array<{ id: number; x: number; y: number; c: string }>>([]);
  const live = useRef(true); useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms)), BULB = 60;
  const go321 = async () => {
    if (stage !== 'dark') return; const calm = reducedMotion(); setStage('count');
    for (const i of [3, 2, 1]) { setN(i); sound.clunk(); await wait(900); if (!live.current) return; }
    sound.bigSwitch(); setStage('lit'); await wait(350);
    for (let i = 1; i <= BULB; i++) { if (!live.current) return; setLights(i); if (i % 2) sound.fairy(i >> 1); await wait(calm ? 10 : 42); }
    sound.carol();
    for (let i = 1; i <= LETTERS; i++) { if (!live.current) return; setLetters(i); await wait(calm ? 10 : 95); }
    patch({ finaleSeen: true });
    for (let i = 0; i < (calm ? 2 : 7); i++) { if (!live.current) return; const id = i; setRockets(r => [...r.slice(-3), { id, x: 12 + Math.random() * 76, y: 12 + Math.random() * 30, c: LIGHTS[i % LIGHTS.length] }]); sound.rocket(); await wait(780); }
    if (live.current) setStage('card');
  };
  const on = stage === 'lit' || stage === 'card', stars = Object.values(save.levels).reduce((a, l) => a + l.stars, 0), pub = ADDRESSES.length - 1, cast = [boss, ...content.characters.filter(c => c !== boss)].slice(0, 9); let li = 0;
  const x0 = addressX(pub) - HOUSE * 3;
  return <div className="screen finale">
    <Sky />
    <svg className="scene" viewBox="0 0 1240 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><StreetDefs /><g transform={`translate(${-x0} 24)`}><Ground />{[11, 12, 13].map(i => <g key={i} transform={`translate(${addressX(i)} 0)`}><House n={i} lit={on} /></g>)}<g transform={`translate(${addressX(pub)} 0)`}><Pub lit={on} /></g><Lamppost x={x0 + 20} lit={on} /><Lamppost x={x0 + 714} lit={on} /></g>
      {[0, 1, 2].map(s => <g key={s}><path d={`M${s * 420 - 10} 268Q${s * 420 + 200} 400 ${s * 420 + 410} 268`} fill="none" stroke="#0c1328" strokeWidth="5" />{Array.from({ length: BULB / 3 }, (_, i) => { const t = (i + .5) / (BULB / 3), k = s * 20 + i, l = k < lights, c = LIGHTS[k % 5]; return <g key={i} transform={`translate(${s * 420 - 10 + 420 * t} ${268 + 264 * t * (1 - t)})`}>{l && <circle r={30} fill={c} opacity=".34" className="twinkle" style={{ animationDelay: `${(k % 7) * .15}s` }} />}<path d="M0 2q12 10 0 28-12-18 0-28Z" fill={l ? c : '#33406b'} stroke="#0c1328" strokeWidth="2" /></g>; })}</g>)}
      <g transform={`translate(560 ${GROUND + 44})`}><rect x={-13} y={-40} width={26} height={44} fill="#5b3a26" /><path d="M0-330 62-214H34L98-116H56L128-20H-128L-56-116H-98L-34-214H-62Z" fill="#1d5234" stroke="#0a1228" strokeWidth="5" strokeLinejoin="round" />{Array.from({ length: 26 }, (_, i) => { const r = i / 26, y = -290 + r * 262, w = 14 + r * 88, x = Math.sin(i * 2.4) * w; return <circle key={i} cx={x} cy={y} r={7.5} fill={lights > i * 2 ? LIGHTS[i % 5] : '#33406b'} className={lights > i * 2 ? 'twinkle' : ''} style={{ animationDelay: `${i * .09}s` }} />; })}<path d="M0-372 10-346 38-345 16-328 24-301 0-317-24-301-16-328-38-345-10-346Z" fill={lights > 40 ? '#fff3a0' : '#4b5686'} stroke="#0a1228" strokeWidth="4" />{lights > 40 && <circle cy={-336} r={90} fill="url(#glow)" className="bloom" />}</g>
      {!on && <rect width="1240" height="900" fill="#060b1c" opacity=".42" />}
    </svg>
    <Snow />
    <div className="sign" aria-label="Merry Christmas, Filament Row">{SIGN.map(w => <span key={w} aria-hidden="true">{[...w].map((c, i) => { const k = li++; return <i key={i} className={k < letters ? 'on' : ''}>{c}</i>; })}</span>)}</div>
    {rockets.map(r => <div key={r.id} className="rocket" style={{ left: `${r.x}%`, top: `${r.y}%` }} aria-hidden="true">{Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.283, d = 70 + (i % 3) * 46; return <i key={i} style={{ background: i % 4 ? r.c : '#fff', ['--x' as string]: `${Math.cos(a) * d}px`, ['--y' as string]: `${Math.sin(a) * d + 40}px`, animationDelay: '.55s' }} />; })}</div>)}
    <div className="crowd" aria-hidden="true">{cast.map((c, i) => <div key={c.id} style={{ animationDelay: `${i * -.17}s`, animationPlayState: on ? 'running' : 'paused' }}><Portrait who={c} mood={on ? (i % 2 ? 'happy' : 'proud') : 'thinking'} bg={false} /></div>)}</div>
    {stage === 'count' && <div className="count" aria-live="assertive"><span key={n}>{n}</span></div>}
    {(stage === 'dark' || stage === 'count') && <div className="bigthrow"><button aria-label="Throw the big switch" autoFocus disabled={stage === 'count'} onClick={() => void go321()}><BigSwitch on={stage !== 'dark'} /></button><p>{stage === 'dark' ? 'The whole street’s watching. Go on, it’s your switch.' : '…'}</p></div>}
    {stage === 'card' && <div className="card finalecard"><div className="stripe" /><div className="pad"><h2 style={{ fontSize: 30 }}>That was you, that was.</h2><div className="nums"><span><b>{stars}</b>stars of {jobs.length * 3}</span><span><b>{save.bangs}</b>{bangWord(save.bangs).toLowerCase()}</span><span><b>£{save.money}</b>in the tin</span></div><p>Every light on this street comes on because a loop is complete and an earth is waiting, just in case. You know how all of it works now.</p><div className="ends"><button className="btn" onClick={() => { setStage('dark'); setLights(0); setLetters(0); setRockets([]); }}>Do that again</button><button className="btn go" autoFocus onClick={() => go({ at: 'street' })}>Walk home</button></div></div></div>}
  </div>;
}
const BigSwitch = ({ on }: { on: boolean }) => <svg viewBox="0 0 220 250"><rect x="10" y="10" width="200" height="230" rx="18" fill="#c9ced6" stroke="#0a1228" strokeWidth="6" /><rect x="22" y="22" width="176" height="206" rx="10" fill="url(#hazardStripe)" /><rect x="40" y="40" width="140" height="170" rx="8" fill="#2b313c" stroke="#0a1228" strokeWidth="4" /><rect x="96" y="60" width="28" height="130" rx="10" fill="#0a1228" /><g className="lever" style={{ transform: `translateY(${on ? -8 : 78}px)`, transitionDuration: '.18s' }}><rect x="58" y="66" width="104" height="42" rx="14" fill="url(#red)" stroke="#0a1228" strokeWidth="5" /><path d="M74 78h72" stroke="#fff" strokeWidth="6" opacity=".5" strokeLinecap="round" /></g><text x="110" y="58" textAnchor="middle" fontSize="16" fontWeight="800" fill="#fff">ON</text><text x="110" y="205" textAnchor="middle" fontSize="16" fontWeight="800" fill="#fff">OFF</text></svg>;
