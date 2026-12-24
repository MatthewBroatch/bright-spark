import { useState } from 'react';
import type { Level, Line } from '../../shared/types';
import { sound } from '../audio/sound';
import { boss, jobs, useGame } from '../state/game';
import { isDone, sameAddress } from '../state/progress';
import { Portrait } from '../portraits/Portrait';
import { person } from '../job/Chat';
import { ADDRESSES, addressW, addressX, FarRoofs, Ground, GROUND, House, Pub, StreetDefs, Yard } from '../street/houses';

/** The client's front door, with next door either side. Dark when you arrive, lit when you leave. */
export function Front({ level, lit }: { level: Level; lit?: boolean }) {
  const save = useGame(g => g.save), i = Math.max(0, ADDRESSES.findIndex(a => sameAddress(a, level.address))), w = addressW(i), cx = addressX(i) + w / 2 - (i === 0 ? 86 : 0), span = Math.max(420, i === 0 || i === 14 ? w + 60 : 420);
  const on = (n: number) => { const l = jobs.filter(x => sameAddress(x.address, ADDRESSES[n])); return l.length > 0 && (n === 0 ? l.some(x => isDone(save, x.id)) : l.every(x => isDone(save, x.id))); };
  return <svg className={`front${lit ? ' lit' : ''}`} viewBox={`${cx - span / 2} 190 ${span} 500`} preserveAspectRatio="xMidYMax slice" role="img" aria-label={`${level.address}, ${lit ? 'lights on' : 'waiting for you'}`}>
    <StreetDefs /><rect x={cx - 1500} y={-700} width={3000} height={1600} fill="url(#night)" />{Array.from({ length: 26 }, (_, n) => <circle key={n} cx={cx - 600 + (n * 379) % 1200} cy={-60 + (n * 137) % 400} r={1.6 + n % 3} fill="#fff" opacity=".7" />)}<g transform={`translate(${cx - 1400} 0)`}><FarRoofs x={0} /></g><Ground />
    {[i - 1, i + 1, i].filter(n => n >= 0 && n < ADDRESSES.length).map(n => { const l = n === i ? lit ?? on(n) : on(n); return <g key={`${n}${l}`} transform={`translate(${addressX(n)} 0)`} className={n === i && lit ? 'justlit' : ''}>{n === 0 ? <Yard lit={l} livery={save.livery} upgrades={save.upgrades} /> : n === 14 ? <Pub lit={l} /> : <House n={n} lit={l} />}</g>; })}
    {lit && <ellipse cx={cx} cy={GROUND + 30} rx={w * 0.6} ry={26} fill="#ffcf5c" opacity=".3" />}
  </svg>;
}
/** Doorstep talk, one line at a time, in a strip that never stops you getting on. */
export function Strip({ lines }: { lines: Line[] }) {
  const [i, setI] = useState(0), l = lines[Math.min(i, lines.length - 1)]; if (!l) return null;
  const p = person(l.who), more = i < lines.length - 1, inner = <><span className="face"><Portrait who={p} mood={l.mood ?? 'happy'} /></span><span className="words" aria-live="polite"><b>{p.name}</b>{l.text}</span></>;
  return <div className={`strip${l.who === boss.id ? '' : ' right'}`}>
    <button type="button" key={i} className="stripline" disabled={!more} aria-label={more ? `${p.name}: ${l.text} Next` : undefined} onClick={() => { sound.tick(); setI(i + 1); }}>{inner}</button>
    {lines.length > 1 && <div className="striprow"><span className="stripdots" aria-hidden="true">{lines.map((_, n) => <i key={n} className={n <= i ? 'on' : ''} />)}</span>{more ? <span aria-hidden="true">Tap to hear more</span> : <button type="button" className="again" onClick={() => { sound.tick(); setI(0); }}>Say that again?</button>}</div>}
  </div>;
}
