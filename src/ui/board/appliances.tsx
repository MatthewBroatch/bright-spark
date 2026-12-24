/** Things that plug in or hard wire. Each draws in a 150 x 140 box around 0,0. `on` = doing its job. */
import type { ReactNode } from 'react';
import { Text, wrapText } from './bits';

interface P { on: boolean; level: number; name: string }
const S = { stroke: '#1b2233', strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const Steam = ({ x, y }: { x: number; y: number }) => <g className="steam" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".85"><path d={`M${x} ${y}q-8-10 0-20t0-20`} /><path d={`M${x + 16} ${y - 3}q-8-10 0-20t0-20`} /></g>;

const ART: Record<string, (p: P) => ReactNode> = {
  lamp: ({ on, level }) => <>
    {on && <circle cy={-22} r={105 * Math.min(1.3, level)} fill="url(#glow)" className="bloom" />}
    <rect x={-6} y={0} width={12} height={48} fill="url(#brass)" {...S} /><ellipse cy={54} rx={36} ry={11} fill="url(#brass)" {...S} />
    <path d="M-28-58H28L48 4H-48Z" fill={on ? '#fff0b0' : '#7c5a80'} {...S} /><path d="M-24-48H-10L-18-4H-40Z" fill="#fff" opacity=".28" />
    <path d="M-48 4q8 9 16 0t16 0 16 0 16 0 16 0 16 0" fill="none" {...S} strokeWidth={2} />
  </>,
  kettle: ({ on }) => <>
    {on && <Steam x={-42} y={-40} />}
    <path d="M-38-30Q-48 40-44 54H44Q46 10 36-30Z" fill="url(#steel)" {...S} /><path d="M-40-14-66-34-60-40-36-28Z" fill="url(#steel)" {...S} />
    <path d="M34-34q42-4 34 40-4 22-24 26" fill="none" stroke="#1b2233" strokeWidth="13" strokeLinecap="round" /><path d="M-38-30q38-18 74 0" fill="url(#black)" {...S} /><circle cy={-44} r={6} fill="#1b2233" />
    <path d="M-26-14Q-32 24-29 44" stroke="#fff" strokeWidth="6" opacity=".6" fill="none" strokeLinecap="round" /><rect x={-48} y={52} width={96} height={12} rx={5} fill="url(#black)" {...S} /><circle cx={30} cy={40} r={5} fill={on ? '#5ad2ff' : '#55606e'} className={on ? 'neon' : ''} />
  </>,
  toaster: ({ on }) => <>
    {on && <><rect x={-42} y={-52} width={84} height={30} fill="url(#heat)" opacity=".7" className="bloom" /><Steam x={0} y={-48} /></>}
    <g className={on ? 'hop' : ''}><rect x={-38} y={-52} width={34} height={40} rx={9} fill="#e8b878" {...S} /><rect x={6} y={-52} width={34} height={40} rx={9} fill="#e8b878" {...S} /></g>
    <rect x={-62} y={-28} width={124} height={80} rx={20} fill="url(#red)" {...S} /><rect x={-50} y={-20} width={70} height={9} rx={4} fill="#fff" opacity=".4" />
    <rect x={62} y={on ? 14 : -10} width={14} height={14} rx={4} fill="#1b2233" /><circle cx={34} cy={24} r={11} fill="url(#ivory)" {...S} /><path d={on ? 'M34 24 40 17' : 'M34 24V15'} {...S} /><rect x={-50} y={50} width={18} height={9} fill="#1b2233" /><rect x={32} y={50} width={18} height={9} fill="#1b2233" />
  </>,
  telly: ({ on }) => <>
    <rect x={-72} y={-52} width={144} height={92} rx={8} fill="url(#black)" {...S} />
    <rect x={-65} y={-45} width={130} height={78} rx={3} fill={on ? '#77c7ff' : '#11151d'} className={on ? 'telly' : ''} />
    {on ? <><path d="M-65 14Q-30-14 0 10T65 0V33H-65Z" fill="#fff" /><circle cx={38} cy={-24} r={11} fill="#fff6b0" /><circle cx={-20} cy={4} r={9} fill="#fff" stroke="#1b2233" strokeWidth="2" /><circle cx={-20} cy={18} r={13} fill="#fff" stroke="#1b2233" strokeWidth="2" /></> : <path d="M-58-38H-10L-40 26H-58Z" fill="#fff" opacity=".06" />}
    <path d="M-28 54H28M0 40V54" {...S} strokeWidth={7} />
  </>,
  heater: ({ on }) => <>
    <rect x={-66} y={-44} width={132} height={88} rx={10} fill="url(#metalCase)" {...S} /><rect x={-54} y={-32} width={108} height={54} rx={4} fill="#2b1512" />
    {[-22, -5, 12].map(y => <rect key={y} x={-48} y={y} width={96} height={8} rx={4} fill={on ? 'url(#heat)' : '#6d5b57'} className={on ? 'glowbar' : ''} />)}
    {on && <ellipse cy={-4} rx={90} ry={60} fill="url(#glowHot)" opacity=".35" className="bloom" />}
    <path d="M-54-32V22M-30-32V22M-6-32V22M18-32V22M42-32V22" stroke="#c9ced6" strokeWidth="2" /><rect x={-54} y={44} width={22} height={9} fill="#1b2233" /><rect x={32} y={44} width={22} height={9} fill="#1b2233" />
  </>,
  oven: ({ on }) => <>
    <rect x={-60} y={-60} width={120} height={122} rx={7} fill="url(#metalCase)" {...S} />{[-40, -18, 18, 40].map(x => <circle key={x} cx={x} cy={-45} r={7} fill="#2a2d34" />)}
    <rect x={-48} y={-22} width={96} height={64} rx={5} fill={on ? 'url(#heat)' : '#232833'} {...S} className={on ? 'glowbar' : ''} /><path d="M-40 8H40M-40 22H40" stroke="#c9ced6" strokeWidth="2.5" /><rect x={-20} y={-6} width={40} height={14} rx={6} fill="#b57a3f" stroke="#1b2233" strokeWidth="2" /><path d="M-44-30H44" stroke="#59606c" strokeWidth="6" strokeLinecap="round" />
  </>,
  hob: ({ on }) => <>
    <path d="M-58-34H58L74 36H-74Z" fill="#1d212a" {...S} />{[[-28, -12, 19, 8], [28, -12, 15, 7], [-32, 16, 17, 8], [34, 16, 23, 10]].map(([x, y, a, b], i) => <ellipse key={i} cx={x} cy={y} rx={a} ry={b} fill={on ? 'url(#heat)' : '#333947'} stroke="#59606c" strokeWidth="2" className={on ? 'glowbar' : ''} />)}
    <rect x={-74} y={36} width={148} height={11} rx={4} fill="url(#steel)" {...S} />{on && <g transform="translate(-30 -22)"><path d="M-20 0H20V20H-20ZM20 6H40" fill="url(#steel)" {...S} /><Steam x={-6} y={-4} /></g>}
  </>,
  shower: ({ on }) => <>
    <rect x={-60} y={-58} width={66} height={96} rx={10} fill="url(#white)" {...S} /><circle cx={-27} cy={8} r={15} fill="url(#ivory)" {...S} /><path d="M-27 8 -20-2" {...S} /><rect x={-46} y={-44} width={38} height={14} rx={4} fill={on ? '#ff7a5c' : '#59606c'} />
    <path d="M-14 38Q0 70 26 50T48-20" fill="none" stroke="#9aa1ac" strokeWidth="6" /><path d="M36-54 66-40 56-24 26-38Z" fill="url(#steel)" {...S} />
    {on && <g className="rain" stroke="#9fd8f5" strokeWidth="4" strokeLinecap="round"><path d="M30-26V6M40-20V20M50-16V12M36 14V38M46 26V48" /></g>}
  </>,
  fan: ({ on }) => <>
    <rect x={-56} y={-56} width={112} height={112} rx={14} fill="url(#white)" {...S} /><circle r={44} fill="#dfe5ea" {...S} />
    <g className={on ? 'spin' : ''}>{[0, 72, 144, 216, 288].map(a => <path key={a} d="M0 0Q8-20 0-38-18-34-14-14Z" fill="#7d8795" stroke="#1b2233" strokeWidth="2" transform={`rotate(${a})`} />)}</g><circle r={9} fill="url(#steel)" {...S} />
    <path d="M-44 0H44M0-44V44M-31-31 31 31M31-31-31 31" stroke="#59606c" strokeWidth="1.5" opacity=".5" />
  </>,
  ev: ({ on }) => <>
    <rect x={-66} y={-58} width={52} height={84} rx={12} fill="url(#black)" {...S} /><circle cx={-40} cy={-30} r={11} fill={on ? '#7df0ff' : '#59606c'} className={on ? 'neon' : ''} /><path d="M-40-38-45-28H-37L-40-21" stroke="#fff" strokeWidth="2" fill="none" />
    <path d="M-40 26Q-40 56-14 46T6 26" fill="none" stroke="#1b2233" strokeWidth="6" /><path d="M-6 24Q0 0 18-2L30-20H58L72 0V30H-6Z" fill="#8f7bb8" {...S} /><path d="M22-3 32-15H44V-3ZM49-15H56L64-3H49Z" fill="#dff1ff" stroke="#1b2233" strokeWidth="2" /><circle cx={14} cy={31} r={11} fill="#1b2233" /><circle cx={56} cy={31} r={11} fill="#1b2233" /><circle cx={14} cy={31} r={4} fill="#c9ced6" /><circle cx={56} cy={31} r={4} fill="#c9ced6" />
  </>,
  immersion: ({ on }) => <>
    <path d="M-42-40Q0-74 42-40V56H-42Z" fill="url(#copper)" {...S} /><path d="M-42-20H42M-42 34H42" stroke="#1b2233" strokeWidth="2" opacity=".35" /><path d="M0-58V-72" {...S} strokeWidth={8} /><circle cy={6} r={19} fill="url(#black)" {...S} />
    <path d="M-10 6q5-9 10 0t10 0" stroke={on ? '#ffb04a' : '#8d94a0'} strokeWidth="4" fill="none" className={on ? 'glowbar' : ''} />{on && <Steam x={26} y={-52} />}
  </>,
  tree: ({ on }) => <>
    {on && <g className="bloom"><ellipse cy={-6} rx={82} ry={84} fill="#ffc53d" opacity=".22" /><ellipse cy={-8} rx={62} ry={70} fill="#ffc53d" opacity=".3" /><circle cy={-66} r={30} fill="#ffe066" opacity=".75" /></g>}<rect x={-9} y={42} width={18} height={20} fill="url(#wood)" {...S} /><path d="M0-66 30-26H17L42 10H26L54 46H-54L-26 10H-42L-17-26H-30Z" fill={on ? '#2f8a55' : '#23483a'} {...S} />{on && <g className="twinkle">{[[-8, -34], [10, -22], [-18, -4], [6, 2], [24, 18], [-30, 34], [-4, 30], [32, 38], [0, 14]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={12} fill={['#ffd84a', '#ff6b6b', '#fff', '#8fe3ff'][i % 4]} opacity=".42" />)}</g>}
    {[[-8, -34], [10, -22], [-18, -4], [6, 2], [24, 18], [-30, 34], [-4, 30], [32, 38], [0, 14]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={on ? 6.5 : 5.5} fill={on ? ['#ffd84a', '#ff6b6b', '#fff', '#8fe3ff'][i % 4] : '#59606c'} className={on ? 'twinkle' : ''} style={{ animationDelay: `${i * 0.17}s` }} />)}
    <path d="M0-80 5-69 17-68 8-60 11-48 0-55-11-48-8-60-17-68-5-69Z" fill={on ? '#fff27a' : '#a89a5e'} {...S} strokeWidth={2} />
  </>,
  boiler: ({ on }) => <>
    <rect x={-48} y={-62} width={96} height={112} rx={9} fill="url(#white)" {...S} /><rect x={-34} y={12} width={68} height={24} rx={5} fill="#232833" /><rect x={-28} y={17} width={30} height={14} rx={2} fill={on ? '#a8f0e4' : '#3b4250'} /><circle cx={20} cy={24} r={6} fill="url(#ivory)" />
    <rect x={-12} y={-44} width={24} height={30} rx={8} fill="#232833" {...S} />{on ? <path d="M0-38Q9-28 5-20 0-15-5-20-9-28 0-38Z" fill="url(#heat)" className="flame" /> : null}<path d="M-28 50V66M-9 50V66M9 50V66M28 50V66" stroke="url(#copper)" strokeWidth="7" />
  </>,
  fridge: ({ on }) => <><rect x={-38} y={-64} width={76} height={126} rx={9} fill="url(#white)" {...S} /><path d="M-38-20H38" {...S} /><path d="M-26-46V-30M-26-8V18" {...S} strokeWidth={6} /><circle cx={24} cy={-52} r={4} fill={on ? '#7df0ff' : '#59606c'} className={on ? 'neon' : ''} /><rect x={2} y={0} width={22} height={18} fill="#ffe66b" transform="rotate(5)" /></>,
  washer: ({ on }) => <><rect x={-56} y={-58} width={112} height={118} rx={8} fill="url(#white)" {...S} /><path d="M-56-34H56" {...S} strokeWidth={2} /><rect x={-46} y={-51} width={36} height={10} rx={3} fill="#9aa1ac" /><circle cx={36} cy={-46} r={7} fill={on ? '#7df0ff' : '#59606c'} /><circle cy={12} r={34} fill="url(#steel)" {...S} /><circle cy={12} r={25} fill="#a9d6ea" {...S} strokeWidth={2} /><g className={on ? 'spin' : ''} style={{ transformOrigin: '0 12px' }}><path d="M-16 18q8-14 16-4t14-6" stroke="#dc4a5a" strokeWidth="9" fill="none" strokeLinecap="round" /></g></>,
  radio: ({ on }) => <><path d="M30-32 54-66" {...S} /><rect x={-62} y={-34} width={124} height={76} rx={14} fill="url(#red)" {...S} /><circle cx={-28} cy={4} r={24} fill="#2a2d34" {...S} /><circle cx={-28} cy={4} r={9} fill="#59606c" className={on ? 'hop' : ''} /><rect x={8} y={-18} width={44} height={16} rx={3} fill={on ? '#fff0b0' : '#59606c'} /><circle cx={18} cy={20} r={8} fill="url(#ivory)" /><circle cx={42} cy={20} r={8} fill="url(#ivory)" />{on && <g className="steam"><path d="M-54-50v-18l14-4v18" fill="none" {...S} strokeWidth={4} /></g>}</>,
};
const ALIAS: Record<string, string> = { tv: 'telly', television: 'telly', cooker: 'oven', 'washing-machine': 'washer', dryer: 'washer', cylinder: 'immersion', car: 'ev', charger: 'ev', 'christmas-tree': 'tree', extractor: 'fan', fire: 'heater', light: 'lamp', freezer: 'fridge', speaker: 'radio' };
export const applianceArts = Object.keys(ART);

export function ApplianceArt({ art, ...p }: P & { art: string }) {
  const draw = ART[art] ?? ART[ALIAS[art]];
  if (draw) return <g key={String(p.on)} className={`appliance${p.on ? ' perk' : ''}`}>{draw(p)}</g>;
  return (
    <g className="appliance">
      <rect x={-60} y={-46} width={120} height={92} rx={12} fill="url(#metalCase)" {...S} />
      {wrapText(p.name || art, 12).map((l, i, a) => <Text key={i} x={0} y={2 + (i - (a.length - 1) / 2) * 20} size={17} fill="#1b2233">{l}</Text>)}
      <circle cx={42} cy={-30} r={6} fill={p.on ? '#ffd84a' : '#8d94a0'} className={p.on ? 'neon' : ''} />
    </g>
  );
}
