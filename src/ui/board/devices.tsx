/** Every accessory, front off. Drawn around 0,0. Terminal screws are drawn separately, on top of the wires. */
import { memo, type ReactNode } from 'react';
import type { DeviceResult, DeviceSpec, DeviceState } from '../../shared/types';
import { ApplianceArt } from './appliances';
import { BackBox, Plate, Rocker, Screw, Shadow, Text, wrapText } from './bits';
import { CU, cuColumns, labelSpots, labelWidth } from './layout';
import { PadlockArt } from './tools';

export interface ArtProps { spec: DeviceSpec; state: DeviceState; res?: DeviceResult; /** the supply is on. Left out = draw it without its little light, for jobs where a light that only guesses would tell a lie */ hot?: boolean }
const INK = '#1b2233';

/** A light bulb hanging or standing at 0,0 (glass centre). */
export function Bulb({ level, blown, r = 38, cap = 'up' }: { level: number; blown?: boolean; r?: number; cap?: 'up' | 'down' }) {
  const lit = level > 0.02 && !blown, l = Math.min(1.6, level), s = cap === 'up' ? 1 : -1;
  return (
    <g>
      <g transform={`scale(1 ${s})`}>
        <path d={`M${-r * 0.36} ${-r * 1.02}h${r * 0.72}v${-r * 0.55}h${-r * 0.72}z`} fill="url(#brass)" stroke={INK} strokeWidth="2.5" />
        <path d={`M${-r * 0.36} ${-r * 1.2}h${r * 0.72}M${-r * 0.36} ${-r * 1.38}h${r * 0.72}`} stroke="#6b4c17" strokeWidth="2.5" />
        <path d={`M${-r * 0.36} ${-r * 1.02}Q${-r * 0.4} ${-r * 0.78} ${-r * 0.72} ${-r * 0.5}A${r} ${r} 0 1 0 ${r * 0.72} ${-r * 0.5}Q${r * 0.4} ${-r * 0.78} ${r * 0.36} ${-r * 1.02}Z`} fill={blown ? '#3a3a40' : 'url(#bulbOff)'} stroke={INK} strokeWidth="3" />
        {lit && <path d={`M${-r * 0.36} ${-r * 1.02}Q${-r * 0.4} ${-r * 0.78} ${-r * 0.72} ${-r * 0.5}A${r} ${r} 0 1 0 ${r * 0.72} ${-r * 0.5}Q${r * 0.4} ${-r * 0.78} ${r * 0.36} ${-r * 1.02}Z`} fill="url(#bulbOn)" opacity={Math.min(1, 0.25 + l * 0.8)} />}
        <path d={blown ? `M${-r * 0.2} ${-r}V${-r * 0.1}M${r * 0.2} ${-r}V${-r * 0.3}` : `M${-r * 0.2} ${-r}V${-r * 0.1}q${r * 0.1} ${-r * 0.24} ${r * 0.2} 0t${r * 0.2} 0V${-r}`} fill="none" stroke={lit ? '#fff' : '#6d747f'} strokeWidth={lit ? 4 : 2.4} strokeLinecap="round" />
      </g>
      <path d={`M${-r * 0.6} ${-r * 0.2}Q${-r * 0.66} ${r * 0.3} ${-r * 0.3} ${r * 0.6}`} stroke="#fff" strokeWidth={r * 0.13} fill="none" strokeLinecap="round" opacity=".8" />
    </g>
  );
}
const Bloom = ({ y, r, level }: { y: number; r: number; level: number }) => level > 0.02 ? <circle cy={y} r={r * Math.min(1.5, 0.45 + level * 0.6)} fill="url(#glow)" opacity={Math.min(1, 0.2 + level * 0.8)} className="bloom" style={{ mixBlendMode: 'screen' }} /> : null;

/** Sticky label under an accessory. */
export function DeviceLabel({ spec, at }: { spec: DeviceSpec; at?: { x: number; y: number } }) {
  if (!spec.label) return null;
  const { x, y, w } = at ? { ...at, w: labelWidth(spec.label) } : labelSpots(spec)[0];
  return <g transform={`translate(${x} ${y}) rotate(-.7)`}><rect x={-w / 2} width={w} height={27} rx={2} fill="#fff" opacity=".93" /><path d={`M${-w / 2} 0h${w}`} stroke="#c9ced6" strokeWidth="1" /><Text x={0} y={20} size={18} fill={INK} weight={400} font="Kalam, cursive">{spec.label}</Text></g>;
}

/** The rose with its cover off: Neutral, Loop and L strips, and the earth. */
export const RoseBody = () => <>
    <circle cx={5} cy={10} r={111} fill="#5b2f22" opacity=".28" /><circle r={111} fill="url(#ivory)" stroke="#a89f8c" strokeWidth="2" /><circle r={99} fill="none" stroke="#fff" strokeWidth="3" /><circle r={93} fill="#dcd5c6" stroke="#b9b09c" strokeWidth="2" />
    <circle cx={-46} cy={-66} r={6} fill="#6f6755" /><circle cx={46} cy={-66} r={6} fill="#6f6755" />
    <path d="M-94 -20h50v26h-50q-3-13 0-26z" fill="#f6f2e9" stroke="#a89f8c" strokeWidth="2" /><path d="M94-20h-50v26h50q3-13 0-26z" fill="#f6f2e9" stroke="#a89f8c" strokeWidth="2" /><rect x={-34} y={-40} width={68} height={28} rx={5} fill="#f6f2e9" stroke="#a89f8c" strokeWidth="2" /><rect x={-30} y={49} width={60} height={26} rx={5} fill="#f6f2e9" stroke="#a89f8c" strokeWidth="2" />
</>;

const resistorBands = (ohms: number) => {
  const c = ['#16181d', '#7a4424', '#d4342c', '#ee7f22', '#f2d43a', '#3a9a4c', '#2a78d6', '#8a4fb0', '#8f959e', '#ffffff'];
  const o = Math.max(1, ohms), e = Math.floor(Math.log10(o)) - 1, s = Math.round(o / 10 ** e);
  return [c[Math.floor(s / 10) % 10], c[s % 10], e < 0 ? '#d9b04a' : c[Math.min(9, e)]];
};

function Isolator({ spec, state, res, hot, children }: ArtProps & { children: ReactNode }) {
  void state; void res; void hot; void spec;
  return <>
    <BackBox x={-125} y={-115} w={250} h={230} />
    <rect x={-116} y={-26} width={92} height={15} rx={3} fill="#e8ebef" /><rect x={24} y={-26} width={92} height={15} rx={3} fill="#e8ebef" />
    <Text x={-70} y={-13.5} size={14} fill={INK}>SUPPLY</Text><Text x={70} y={-13.5} size={14} fill={INK}>LOAD</Text>
    <path d="M-28-108V-40M28-108V-40" stroke="#14181f" strokeWidth="4" opacity=".7" />
    <Plate x={-125} y={-6} w={250} h={121} />{children}
  </>;
}

const draw: Record<DeviceSpec['type'], (p: ArtProps) => ReactNode> = {
  'battery': ({ spec }) => <>
    <Shadow x={-78} y={-62} w={156} h={156} />
    <rect x={-78} y={-62} width={156} height={156} rx={14} fill="url(#black)" stroke={INK} strokeWidth="3" /><path d="M-78-26H78V60H-78Z" fill="url(#hivis)" /><path d="M-78-26H78M-78 60H78" stroke={INK} strokeWidth="3" />
    <Text x={0} y={36} size={50} fill={INK} weight={900} font="Sansita, sans-serif">{spec.props?.volts ?? 6}V</Text><Text x={-54} y={-34} size={30}>+</Text><Text x={54} y={-34} size={30}>−</Text>
    <path d="M-68-52H68" stroke="#fff" strokeWidth="3" opacity=".25" strokeLinecap="round" />{[-42, 42].map(x => <g key={x}><path d={`M${x - 15}-62l5-20h20l5 20z`} fill="url(#steel)" stroke={INK} strokeWidth="2" /></g>)}
  </>,
  'bulb-lv': ({ spec, state, res }) => <>
    <Shadow x={-104} y={36} w={208} h={52} r={10} /><rect x={-104} y={36} width={208} height={52} rx={10} fill="url(#wood)" stroke="#6b4120" strokeWidth="2.5" /><path d="M-94 48q40-5 90 0t92-2M-90 76q60 5 170-2" stroke="#8a5529" strokeWidth="2" fill="none" opacity=".6" />
    <path d="M-76 62H-26M76 62H26" stroke="url(#brass)" strokeWidth="9" /><rect x={-27} y={8} width={54} height={46} rx={6} fill="url(#black)" stroke={INK} strokeWidth="2.5" />
    <g transform="translate(0 -42)"><Bloom y={0} r={210} level={res?.level ?? 0} /><Bulb level={res?.level ?? 0} blown={state.blown} r={38} cap="down" /></g>
    {spec.props?.volts && <Text x={0} y={81} size={16} fill="#3f240f">{spec.props.volts}V</Text>}
  </>,
  'switch-lv': ({ state }) => <>
    <Shadow x={-122} y={-22} w={244} h={76} r={10} /><rect x={-122} y={-22} width={244} height={76} rx={10} fill="url(#wood)" stroke="#6b4120" strokeWidth="2.5" /><path d="M-108-8q60-5 110 0t104-2M-104 42q80 5 206-2" stroke="#8a5529" strokeWidth="2" fill="none" opacity=".6" />
    <path d="M-96 14H-52M96 14H52" stroke="url(#brass)" strokeWidth="11" /><path d="M-64 22v-26h20v26z" fill="url(#brass)" stroke={INK} strokeWidth="2" /><path d="M44 22v-32h7v20h8v-20h7v32z" fill="url(#brass)" stroke={INK} strokeWidth="2" />
    <g className="blade" style={{ transform: `rotate(${state.on ? 0 : -38}deg)`, transformOrigin: '-54px 2px' }}><path d="M-60-5H66V8H-60Z" fill="url(#copperV)" stroke={INK} strokeWidth="2.5" /><rect x={62} y={-13} width={46} height={29} rx={13} fill="url(#red)" stroke={INK} strokeWidth="3" /><path d="M70-6h28" stroke="#fff" strokeWidth="4" opacity=".5" strokeLinecap="round" /><circle cx={-54} cy={2} r={8} fill="url(#steel)" stroke={INK} strokeWidth="2" /></g>
  </>,
  'resistor': ({ spec, res }) => { const b = resistorBands(spec.props?.ohms ?? 100); const hotR = Math.min(1, (res?.watts ?? 0) / 2); return <>
    <Shadow x={-104} y={-34} w={208} h={70} r={10} /><rect x={-104} y={-34} width={208} height={70} rx={10} fill="url(#wood)" stroke="#6b4120" strokeWidth="2.5" /><path d="M-80 0H80" stroke="url(#steel)" strokeWidth="6" />
    <rect x={-44} y={-19} width={88} height={38} rx={17} fill="#e2c79c" stroke={INK} strokeWidth="3" />{hotR > 0.1 && <rect x={-44} y={-19} width={88} height={38} rx={17} fill="url(#heat)" opacity={hotR * 0.7} />}{b.map((c, i) => <rect key={i} x={-26 + i * 17} y={-18} width={8} height={36} fill={c} />)}<rect x={29} y={-17} width={6} height={34} fill="#d9b04a" />
    <Text x={0} y={-24} size={15} fill="#3f240f">{spec.props?.ohms ?? 100} Ω</Text></>; },

  'supply': ({ state, hot }) => <>
    <Shadow x={-88} y={-132} w={176} h={262} />
    <rect x={-88} y={-132} width={176} height={132} rx={10} fill="url(#metalCase)" stroke="#59606c" strokeWidth="2.5" /><rect x={-66} y={-112} width={132} height={44} rx={5} fill="#20301f" /><Text x={0} y={-81} size={25} fill={hot && state.on ? '#c9f5b0' : '#4b5f49'} font="ui-monospace, monospace">0{hot ? '48213' : '48213'}</Text>
    <Text x={0} y={-47} size={14} fill={INK}>ELECTRICITY METER</Text><circle cx={-52} cy={-24} r={6} fill={hot && state.on ? '#ff5a36' : '#6b2a1f'} className={hot && state.on ? 'neon' : ''} /><Text x={12} y={-18} size={14} fill="#59606c" weight={400}>kWh 230 V</Text>
    <rect x={-88} y={2} width={176} height={128} rx={8} fill="url(#black)" stroke="#0b0c0f" strokeWidth="2.5" /><rect x={-46} y={12} width={92} height={58} rx={7} fill="url(#steelDark)" stroke="#0b0c0f" strokeWidth="2" /><rect x={-30} y={20} width={60} height={13} rx={6} fill="#0f1218" /><Text x={0} y={56} size={14}>{state.blown ? 'BLOWN' : 'MAIN FUSE'}</Text>
    <circle cx={34} cy={63} r={0} /><rect x={-80} y={84} width={160} height={42} rx={4} fill="#11141a" />
  </>,
  'met': () => <>
    <Shadow x={-113} y={-35} w={226} h={70} r={8} /><rect x={-113} y={-35} width={226} height={70} rx={8} fill="url(#ivory)" stroke="#a89f8c" strokeWidth="2" /><rect x={-96} y={-12} width={192} height={25} rx={4} fill="url(#brass)" stroke="#6b4c17" strokeWidth="2" />
    <Text x={0} y={30} size={14} fill={INK}>MAIN EARTH TERMINAL</Text>
  </>,
  'pipe': ({ spec }) => { const p = spec.props?.pipe ?? 'water'; return <>
    <rect x={-20} y={-120} width={50} height={240} fill="#5b2f22" opacity=".25" /><rect x={-24} y={-120} width={44} height={240} fill="url(#copper)" stroke="#6b3d1a" strokeWidth="2.5" /><path d="M-15-116V116" stroke="#fff" strokeWidth="5" opacity=".45" />
    <rect x={-28} y={-112} width={52} height={24} fill="url(#brass)" stroke="#6b3d1a" strokeWidth="2" /><g transform="translate(-2 78)"><rect x={-24} y={-15} width={48} height={30} rx={3} fill={p === 'gas' ? '#ffd84a' : p === 'oil' ? '#b9886a' : '#cfe8f2'} stroke={INK} strokeWidth="1.5" /><Text x={0} y={5} size={14} fill={INK}>{p.toUpperCase()}</Text></g>
    <rect x={-32} y={-16} width={62} height={32} rx={5} fill="url(#steel)" stroke={INK} strokeWidth="2.5" /><path d="M-24-7H22M-24 7H22" stroke="#59606c" strokeWidth="2" /><rect x={26} y={-19} width={32} height={38} rx={6} fill="url(#brass)" stroke={INK} strokeWidth="2.5" />
    <g transform="translate(6 42) rotate(-5)"><rect x={-54} y={-13} width={108} height={27} rx={3} fill="#f4f5f7" stroke={INK} strokeWidth="1.5" /><Text x={0} y={-2} size={9.5} fill="#c02020">SAFETY ELECTRICAL</Text><Text x={0} y={9} size={9.5} fill="#c02020">DO NOT REMOVE</Text></g></>; },

  'ceiling-rose': ({ state, res }) => { const lv = res?.level ?? 0; return <>
    <RoseBody />
    {/* pendant flex, already made off */}
    <path d="M-68 -2Q-80 66-32 88T-4 106" fill="none" stroke="#12386b" strokeWidth="9" strokeLinecap="round" /><path d="M-68-2Q-80 66-32 88T-4 106" fill="none" stroke="#2a78d6" strokeWidth="6" strokeLinecap="round" /><path d="M68-2Q80 66 32 88T4 106" fill="none" stroke="#44210c" strokeWidth="9" strokeLinecap="round" /><path d="M68-2Q80 66 32 88T4 106" fill="none" stroke="#8a4a22" strokeWidth="6" strokeLinecap="round" />
    <rect x={-17} y={88} width={34} height={32} rx={7} fill="url(#ivory)" stroke="#a89f8c" strokeWidth="2" /><path d="M0 118V178" stroke="#8d8674" strokeWidth="15" /><path d="M0 118V178" stroke="#faf8f2" strokeWidth="11" />
    <g transform="translate(0 216)"><Bloom y={16} r={300} level={lv} /><path d="M-15-44h30v28h-30z" fill="url(#ivory)" stroke="#a89f8c" strokeWidth="2" /><g transform="translate(0 28)"><Bulb level={lv} blown={state.blown} r={31} /></g><path d="M-24-22H24L64 26H-64Z" fill={lv > 0.05 ? '#fff4c4' : '#f4f5f7'} opacity=".94" stroke={INK} strokeWidth="3" strokeLinejoin="round" /><path d="M-18-14H0L-18 18H-44Z" fill="#fff" opacity=".8" /></g>
  </>; },
  'light': ({ state, res }) => { const lv = res?.level ?? 0; return <>
    <Shadow x={-103} y={-133} w={206} h={90} /><rect x={-103} y={-133} width={206} height={92} rx={12} fill="url(#ivory)" stroke="#a89f8c" strokeWidth="2" /><rect x={-88} y={-120} width={176} height={56} rx={6} fill="url(#boxIn)" /><rect x={-82} y={-110} width={164} height={28} rx={4} fill="#f6f2e9" stroke="#a89f8c" />
    <g transform="translate(0 40)"><Bloom y={0} r={290} level={lv} /><path d="M-30-82H30L24-46H-24Z" fill="url(#ivory)" stroke="#a89f8c" strokeWidth="2.5" /><Bulb level={lv} blown={state.blown} r={46} /></g>
  </>; },
  'switch-1way': ({ spec, state }) => <SwitchFace metal={spec.props?.metalPlate} on={state.on} h={210} top={-14} ry={46} />,
  'switch-2way': ({ spec, state }) => <SwitchFace metal={spec.props?.metalPlate} on={state.on} h={210} top={-14} ry={46} two />,
  'switch-intermediate': ({ spec, state }) => <SwitchFace metal={spec.props?.metalPlate} on={state.on} h={230} top={-6} ry={56} two inter />,
  'switch-smart': ({ state, res }) => <SmartFace on={state.on} awake={!!res?.working} />,
  'pull-cord': ({ state }) => <>
    <BackBox x={-90} y={-70} w={180} h={140} /><path d="M-90 18H90V56q0 14-14 14H-76q-14 0-14-14Z" fill="url(#ivory)" stroke="#a89f8c" strokeWidth="2" /><rect x={-13} y={58} width={26} height={16} rx={5} fill="#c9c1af" stroke="#a89f8c" strokeWidth="2" /><rect x={-26} y={30} width={52} height={12} rx={6} fill={state.on ? '#dc3127' : '#c9c1af'} />
    <g className="cord" style={{ transform: `translateY(${state.on ? 8 : 0}px)` }}><path d="M0 74V160" stroke="#8d8674" strokeWidth="6" /><path d="M0 74V160" stroke="#fff" strokeWidth="3" strokeDasharray="5 3" /><path d="M-11 158h22l5 26q-16 14-32 0z" fill="url(#ivory)" stroke="#8d8674" strokeWidth="2.5" /></g>
  </>,

  'plug-13a': ({ state }) => { const f = state.fuse || 13; const col = f <= 3 ? '#d4342c' : f <= 5 ? '#3d3f46' : '#8a5a34'; return <>
    <path d="M-58-112H64Q102-108 106-70L108 66Q106 104 70 118H-62Q-100 104-102 66L-100-70Q-98-108-58-112Z" fill="#5b2f22" opacity=".28" transform="translate(5 9)" />
    <path d="M-58-116H58Q98-112 102-72L106 62Q104 102 66 116H-66Q-104 102-106 62L-102-72Q-98-112-58-116Z" fill="url(#ivory)" stroke="#a89f8c" strokeWidth="2.5" /><path d="M-52-104H52Q86-100 90-66L94 58Q92 90 60 102H-60Q-92 90-94 58L-90-66Q-86-100-52-104Z" fill="#cfc8b8" stroke="#b3aa96" strokeWidth="2" />
    <path d="M-34-96H34V-46H-34Z" fill="#e8e3d6" stroke="#b3aa96" strokeWidth="2" /><rect x={-14} y={-102} width={28} height={56} rx={4} fill="url(#brass)" stroke="#6b4c17" strokeWidth="2" />
    <rect x={-80} y={-6} width={44} height={50} rx={4} fill="url(#brass)" stroke="#6b4c17" strokeWidth="2" />
    <rect x={38} y={10} width={44} height={42} rx={4} fill="url(#brass)" stroke="#6b4c17" strokeWidth="2" /><path d="M50 12V-56h32V12" fill="none" stroke="url(#brass)" strokeWidth="7" />
    <g><rect x={51} y={-64} width={30} height={72} rx={6} fill="#f4efe2" stroke={INK} strokeWidth="2" /><rect x={51} y={-64} width={30} height={14} rx={4} fill="url(#steel)" stroke={INK} strokeWidth="1.5" /><rect x={51} y={-6} width={30} height={14} rx={4} fill="url(#steel)" stroke={INK} strokeWidth="1.5" /><rect x={52} y={-46} width={28} height={36} fill={col} /><Text x={66} y={-21} size={18}>{f}A</Text>{state.blown && <path d="M55-46 77-12M77-46 55-12" stroke="#fff" strokeWidth="4" />}</g>
    <path d="M-40 74H40V96H-40Z" fill="#b3aa96" stroke="#8d8674" strokeWidth="2" /><Screw x={-30} y={85} r={7} /><Screw x={30} y={85} r={7} rot={80} /><circle cy={24} r={9} fill="#8d8674" /><circle cy={24} r={5} fill="#5d5747" />
  </>; },
  'socket': ({ spec, state, res }) => { const two = spec.props?.gangs === 2, w = two ? 330 : 204, m = spec.props?.metalPlate; void res; const gang = (cx: number, rx: number, i: number) => <g key={i} transform={`translate(${cx} 0)`}>
      <rect x={-7} y={26} width={14} height={28} rx={2} fill="#1d1a14" /><rect x={-44} y={72} width={28} height={13} rx={2} fill="#1d1a14" /><rect x={16} y={72} width={28} height={13} rx={2} fill="#1d1a14" />
      <Rocker x={rx} y={-8} w={34} h={30} on={state.on} mark /></g>;
    return <>
      <BackBox x={-w / 2} y={-115} w={w} h={230} /><path d={`M${-w / 2 + 12} -44H${w / 2 - 12}`} stroke="#14181f" strokeWidth="4" opacity=".6" /><Plate x={-w / 2} y={-38} w={w} h={153} fill={m ? 'url(#steel)' : undefined} /><Screw x={-w / 2 + 16} y={62} r={7} /><Screw x={w / 2 - 16} y={62} r={7} rot={70} />
      {two ? <>{gang(-78, 0, 0)}{gang(78, 0, 1)}</> : gang(0, 56, 0)}
      {spec.props?.load && <g transform={`translate(${two ? -78 : 0} 60)`}><rect x={-47} y={-32} width={100} height={68} rx={16} fill="#5b2f22" opacity=".25" /><rect x={-50} y={-38} width={100} height={68} rx={16} fill="url(#black)" stroke="#0b0c0f" strokeWidth="2.5" /><path d="M-36-29H36" stroke="#fff" strokeWidth="4" opacity=".25" strokeLinecap="round" /><path d="M-14 0H14M-14 10H14" stroke="#59606c" strokeWidth="3" strokeLinecap="round" /></g>}
    </>; },
  'fcu': p => { const f = p.state.fuse || 13; return <Isolator {...p}><Rocker x={-48} y={46} w={44} h={62} on={p.state.on} mark />
    <g transform="translate(58 42)"><rect x={-38} y={-27} width={76} height={56} rx={6} fill="#c9c1af" /><rect x={-34} y={-24} width={68} height={48} rx={4} fill="url(#ivory)" stroke="#a89f8c" strokeWidth="1.5" /><rect x={-24} y={-8} width={48} height={18} rx={5} fill={f <= 3 ? '#d4342c' : f <= 5 ? '#3d3f46' : '#8a5a34'} /><Text x={0} y={6.5} size={16}>{p.state.blown ? 'gone' : `${f}A`}</Text><Text x={0} y={-12} size={13} fill="#6f6755">FUSE</Text></g>
    {p.hot !== undefined && <rect x={-8} y={92} width={16} height={9} rx={3} fill={p.hot && p.state.on && !p.state.blown ? '#ff5a36' : '#6b2a1f'} className={p.hot && p.state.on ? 'neon' : ''} />}</Isolator>; },
  'dp-switch': p => <Isolator {...p}><Rocker x={0} y={46} w={66} h={76} on={p.state.on} mark neon={p.hot === undefined ? undefined : !!(p.hot && p.state.on)} /><Screw x={-104} y={54} r={7} /><Screw x={104} y={54} r={7} rot={80} /></Isolator>,
  'cooker-switch': p => <Isolator {...p}><Rocker x={-4} y={52} w={84} h={66} on={p.state.on} fill="url(#red)" /><Text x={-4} y={10} size={15} fill={INK}>COOKER 45A</Text><circle cx={86} cy={52} r={9} fill={p.hot && p.state.on ? '#ff5a36' : '#6b2a1f'} className={p.hot && p.state.on ? 'neon' : ''} /></Isolator>,
  'connector': () => <>
    <Shadow x={-74} y={-40} w={148} h={80} r={8} /><rect x={-74} y={-40} width={148} height={80} rx={8} fill="#e6eaee" stroke="#8d94a0" strokeWidth="2.5" opacity=".96" /><rect x={-66} y={-20} width={132} height={14} rx={3} fill="url(#copperV)" opacity=".8" />{[-50, -25, 0, 25, 50].map(x => <g key={x}><rect x={x - 10} y={2} width={20} height={32} rx={4} fill="#f08a1c" stroke="#8f4a05" strokeWidth="1.5" /><path d={`M${x - 5} 10h10`} stroke="#fff" strokeWidth="3" opacity=".6" strokeLinecap="round" /></g>)}
  </>,
  'appliance': ({ spec, res }) => { const l = spec.props?.load; return <>
    <Shadow x={-108} y={-118} w={216} h={236} /><rect x={-108} y={-118} width={216} height={236} rx={14} fill="#f4f5f7" stroke="#8d94a0" strokeWidth="2.5" /><rect x={-96} y={-108} width={192} height={64} rx={7} fill="url(#boxIn)" /><rect x={-86} y={-102} width={172} height={28} rx={4} fill="#f6f2e9" stroke="#a89f8c" />
    <g transform="translate(0 32) scale(1)"><ApplianceArt art={l?.art ?? 'box'} name={l?.name ?? 'Appliance'} on={!!res && res.level > 0.3} level={res?.level ?? 0} /></g>
  </>; },
  'consumer-unit': p => <ConsumerUnit {...p} />,
};

function SwitchFace({ on, h, top, ry, two, inter, metal }: { on: boolean; h: number; top: number; ry: number; two?: boolean; inter?: boolean; metal?: boolean }) {
  return <>
    <BackBox x={-102} y={-h / 2} w={204} h={h} />
    {inter ? <><rect x={-92} y={-100} width={52} height={78} rx={5} fill="#f6f2e9" stroke="#a89f8c" /><rect x={40} y={-100} width={52} height={78} rx={5} fill="#f6f2e9" stroke="#a89f8c" /></>
      : <rect x={-94} y={-81} width={two ? 140 : 118} height={30} rx={5} fill="#f6f2e9" stroke="#a89f8c" />}
    <Plate x={-102} y={top} w={204} h={h / 2 - top} fill={metal ? 'url(#steel)' : undefined} /><Screw x={-82} y={ry} r={8} /><Screw x={82} y={ry} r={8} rot={75} /><Rocker x={0} y={ry} w={54} h={80} on={on} />
    {two && !inter && <Text x={-60} y={h / 2 - 12} size={14} fill="#6f6755">2 WAY</Text>}
  </>;
}

/** A touch plate with electronics behind it. The little light is lit when it has a live and a neutral of its own. */
function SmartFace({ on, awake }: { on: boolean; awake: boolean }) {
  const glow = awake && on;
  return <>
    <BackBox x={-102} y={-105} w={204} h={210} /><rect x={-94} y={-81} width={140} height={30} rx={5} fill="#f6f2e9" stroke="#a89f8c" />
    <rect x={-102} y={-14} width={204} height={119} rx={18} fill="#1a1d25" stroke="#0b0c0f" strokeWidth="2" /><rect x={-97} y={-9} width={194} height={109} rx={14} fill="none" stroke="#fff" strokeWidth="1.5" opacity=".22" /><path d="M-84-9H20L-34 100H-83q-14 0-14-14V5q0-14 13-14Z" fill="#fff" opacity=".07" />
    {glow && <circle cy={43} r={44} fill="#fff" opacity=".14" />}<circle cy={43} r={29} fill="none" stroke={awake ? '#fff' : '#4d535f'} strokeWidth={glow ? 6 : 3.5} /><path d="M0 28V42M-11 34a14 14 0 1 0 22 0" fill="none" stroke={awake ? '#fff' : '#4d535f'} strokeWidth="4" strokeLinecap="round" />
    <circle cx={76} cy={82} r={10} fill={awake ? '#fff' : 'none'} opacity=".3" /><circle cx={76} cy={82} r={5.5} fill={awake ? '#fff94a' : '#353a45'} stroke="#0b0c0f" strokeWidth="1.5" className={awake ? 'neon' : undefined} />
  </>;
}

/** Breaker body: lever up = on. */
export function Breaker({ x, w = 58, on, tripped, locked, label, kind = 'mcb', blank }: { x: number; w?: number; on: boolean; tripped?: boolean; locked?: boolean; label: string; kind?: 'mcb' | 'rcbo' | 'main' | 'rcd'; blank?: boolean }) {
  if (blank) return <g transform={`translate(${x} 0)`}><rect x={-w / 2} y={-14} width={w} height={102} rx={3} fill="#e9ecf0" stroke="#a6adb8" strokeWidth="2" /><path d={`M${-w / 2 + 9} -4V78M0-4V78M${w / 2 - 9}-4V78`} stroke="#c3c9d2" strokeWidth="3" /></g>;
  // Drawn from real UK ones (MK, Hager, BG, FuseBox): the lever rides on a barrel, and turning it brings ON or OFF round into the window.
  // Up is on, down is off. Tripped, it sticks straight out between the two with neither word showing. The flag follows the contacts: red joined, green parted.
  const at = on ? -5 : tripped ? 20 : 44, arm = on ? -1 : tripped ? 0 : 1, big = kind === 'main', b = big ? 25 : Math.min(21, w * 0.34), body = big ? 'url(#red)' : 'url(#black)', word = Math.min(19, b * 0.88);
  return (
    <g transform={`translate(${x} 0)`} className={tripped ? 'tripped' : undefined} data-state={on ? 'on' : tripped ? 'tripped' : 'off'}>
      <rect x={-w / 2} y={-48} width={w} height={136} rx={4} fill="url(#white)" stroke="#8d94a0" strokeWidth="2" /><rect x={-w / 2 + 4} y={-44} width={w - 8} height={28} rx={3} fill="#c3c9d2" />
      <rect x={-b - 3} y={-13} width={b * 2 + 6} height={66} rx={4} fill="#b4bac5" /><rect x={-b} y={-12} width={b * 2} height={64} rx={3} fill={big ? '#a81d1b' : '#1c212b'} />
      <g clipPath="url(#barrel)"><g className="lever" style={{ transform: `translateY(${at}px)` }}>{[-24, 24].map(y => <path key={y} d={`M${-b} ${y}H${b}`} stroke="#fff" strokeWidth="1.5" opacity=".16" />)}<Text x={0} y={-33} size={word} fill="#fff" weight={800}>OFF</Text><Text x={0} y={49} size={word} fill="#fff" weight={800}>ON</Text></g></g>
      <rect className="lever" x={-b + 4} y={0} width={b * 2 - 8} height={24} fill={big ? '#c62a24' : '#353c4b'} style={{ transform: `translateY(20px) scaleY(${arm})` }} />
      <g className="lever" style={{ transform: `translateY(${at}px) scaleY(${on || !tripped ? 1 : 1.35})` }}><rect x={-b - 5} y={-8.5} width={b * 2 + 10} height={17} rx={4} fill={body} stroke="#0b0c0f" strokeWidth="1.5" /><path d={`M${-b} -4H${b}M${-b} 0H${b}M${-b} 4H${b}`} stroke="#fff" strokeWidth="1.500" opacity=".35" strokeLinecap="round" /></g>
      <rect x={-w / 4 - 1} y={55} width={w / 2 + 2} height={7} rx={1.5} fill={on ? '#dc3127' : '#1f8a43'} stroke="#59606c" strokeWidth="1" className="cflag" />
      <Text x={0} y={77} size={big || kind === 'rcd' ? 14 : 18} fill={INK} weight={800}>{label}</Text>
      {big && <g className="mainmarks"><Text x={-w / 2 + 8} y={12} size={17} fill={INK} weight={800}>L</Text><Text x={w / 2 - 8} y={12} size={17} fill={INK} weight={800}>N</Text></g>}
      {(kind === 'rcbo' || kind === 'rcd') && <><rect x={-w / 2 + 5} y={79} width={w - 10} height={8.500} rx={2} fill="#f0b400" /><Text x={0} y={86.500} size={8.5} fill={INK}>TEST</Text></>}
      {locked && <g transform="translate(0 38)" className="padlock"><PadlockArt /></g>}
    </g>
  );
}
function ConsumerUnit({ spec, state }: ArtProps) {
  const c = cuColumns(spec), w = c.w;
  return <>
    <Shadow x={-w / 2} y={CU.top} w={w} h={240} r={8} /><rect x={-w / 2} y={CU.top} width={w} height={240} rx={8} fill="url(#metalCase)" stroke="#59606c" strokeWidth="2.5" /><rect x={-w / 2 + 10} y={CU.top + 10} width={w - 20} height={208} rx={4} fill="#aab1bc" /><path d={`M${-w / 2 + 12} ${CU.top + 14}H${w / 2 - 12}`} stroke="#59606c" strokeWidth="5" opacity=".45" />
    {/* earth and neutral bars */}
    <rect x={-w / 2 + 34} y={-98} width={w - 50} height={16} rx={3} fill="url(#brass)" stroke="#6b4c17" strokeWidth="1.5" /><Text x={-w / 2 + 22} y={-83} size={18} fill={INK}>⏚</Text>
    <rect x={c.main + 52} y={-72} width={w / 2 - 14 - c.main - 52} height={16} rx={3} fill="url(#brass)" stroke="#6b4c17" strokeWidth="1.5" /><Text x={c.main + 42} y={-57} size={17} fill={INK}>N</Text>
    {/* busbar */}
    <rect x={c.main - 30} y={88} width={w / 2 - 22 - c.main + 30} height={13} rx={3} fill="url(#copperV)" stroke="#6b3d1a" strokeWidth="1.5" />
    <Breaker x={c.main} w={92} on={state.on} label="100A MAIN" kind="main" />
    {c.rcd !== null && <Breaker x={c.rcd} w={74} on={!state.boardRcdTripped} tripped={state.boardRcdTripped} label="RCD 30mA" kind="rcd" />}
    {c.ways.map(({ way, x }) => { const s = state.ways[way.id]; return <g key={way.id}>
      <Breaker x={x} on={!!s?.on} tripped={s?.tripped} locked={s?.locked} kind={way.kind === 'rcbo' ? 'rcbo' : 'mcb'} blank={way.kind === 'spare'} label={`${way.curve ?? 'B'}${state.ratings[way.id] ?? way.rating}`} />
    </g>; })}
    <g transform="translate(0 122)">{c.ways.map(({ way, x }) => <g key={way.id}>{wrapText(way.label, 9, 2).map((l, i) => <g key={i}><rect x={x - 32} y={i * 19} width={64} height={19} fill="#fff" /><Text x={x} y={15 + i * 19} size={15.5} fill={INK} weight={400}>{l}</Text></g>)}</g>)}</g>
  </>;
}

export const DeviceArt = memo(function DeviceArt(p: ArtProps) { return <>{draw[p.spec.type](p)}</>; });
