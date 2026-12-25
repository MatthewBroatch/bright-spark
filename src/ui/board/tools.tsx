/** Mo's tools, drawn once. The bench introduces them; the jobs use the same drawings, so they're old friends by then. */
import type { ReactNode } from 'react';
import type { CableSpec, Instrument, WireColour } from '../../shared/types';
import { coreWidth, Text, WIRE } from './bits';
import { DeviceArt } from './devices';

const INK = '#14203a', S = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

/** Outer coat of each cable: face and edge. */
export const SHEATH: Record<CableSpec['kind'], [string, string]> = { 'twin-earth': ['#c3c7cd', '#7d838d'], 'three-core-earth': ['#c3c7cd', '#7d838d'], 'flex': ['#f4f5f7', '#9aa1ac'], 'tails': ['#8f959f', '#50565f'], 'single': ['#c3c7cd', '#7d838d'] };

/** A length of wire that stays put. `tip` bares the copper at the end of the path given for it. */
export function StillWire({ d, c, w = coreWidth(2.5), tip, sleeve, glow }: { d: string; c: WireColour; w?: number; tip?: string; sleeve?: { d: string; c: WireColour }; glow?: boolean }) {
  const k = WIRE[c], s = sleeve && WIRE[sleeve.c];
  return <g fill="none" strokeLinecap="round">
    {glow && <path d={d} stroke="#fff94a" strokeWidth={w + 13} opacity=".9" />}
    {tip && <><path d={tip} stroke="#6b3d1a" strokeWidth={w * 0.62 + 3.5} /><path d={tip} stroke="#f0b988" strokeWidth={w * 0.62} /></>}
    <path d={d} stroke={k.dark} strokeWidth={w + 3} strokeLinecap="butt" /><path d={d} stroke={k.base} strokeWidth={w} strokeLinecap="butt" />{k.stripe && <path d={d} stroke={k.stripe} strokeWidth={w * 0.36} strokeLinecap="butt" />}
    <path d={d} stroke="#fff" strokeWidth={w * 0.2} opacity=".35" transform={`translate(${-w * 0.16} ${-w * 0.2})`} />
    {sleeve && s && <g strokeLinecap="butt"><path d={sleeve.d} stroke={s.dark} strokeWidth={w + 9} /><path d={sleeve.d} stroke={s.base} strokeWidth={w + 6} />{s.stripe && <path d={sleeve.d} stroke={s.stripe} strokeWidth={(w + 6) * 0.36} />}</g>}
  </g>;
}

/** A battery box with two holes in the top. Drawn 220 x 104, holes at 74 and 146. `probes` stands the tester's own two in them. */
export const ProvingArt = ({ probes, lit = true }: { probes?: boolean; lit?: boolean }) => <g strokeLinejoin="round" strokeLinecap="round">
  {probes && <><path d="M62 4Q30 2 8 22M158 4Q190 2 212 22" fill="none" stroke="#0a1228" strokeWidth="5" />
    {([[74, '#dc3127'], [146, '#2b3245']] as const).map(([x, c]) => <g key={x} stroke="#0a1228" strokeWidth="2.500"><path d={`M${x - 2} 34H${x + 2}V56H${x - 2}Z`} fill="#e4e8ee" /><rect x={x - 8} y={0} width={16} height={32} rx={5} fill={c} /><path d={`M${x - 13} 32H${x + 13}`} strokeWidth="5" /></g>)}</>}
  <rect x={34} y={48} width={152} height={53} rx={10} fill="#ff8a3c" stroke="#0a1228" strokeWidth="3.500" />{[74, 146].map(x => <ellipse key={x} cx={x} cy={51} rx={9} ry={4} fill="#0a1228" />)}
  <text x={110} y={74} textAnchor="middle" fontSize="15" fontWeight="800" fill="#0a1228">PROVING UNIT</text>
  <g transform="translate(78 82)"><rect width={26} height={12} rx={2.5} fill="#fff" stroke="#0a1228" strokeWidth="2" /><path d="M29 4v4" stroke="#0a1228" strokeWidth="3" /><path d="M5 6h5M7.500 3.500v5M17 6h5" stroke="#0a1228" strokeWidth="2" /></g><circle className={lit ? 'plamp' : undefined} cx={132} cy={88} r={6} fill={lit ? '#ff4a2e' : '#5a2020'} stroke="#0a1228" strokeWidth="2" />
</g>;
/** Red padlock through the breaker, paper tag hanging off it. */
export const PadlockArt = () => <><path d="M-12-6v-10a12 12 0 0 1 24 0v10" fill="none" stroke="#9aa1ac" strokeWidth="6" /><rect x={-18} y={-7} width={36} height={29} rx={5} fill="url(#red)" stroke="#5f0b13" strokeWidth="2" /><circle cy={5} r={4} fill="#1b2233" /><path d="M-1 7h2v7h-2z" fill="#1b2233" /><g transform="translate(6 30) rotate(8)"><rect x={-27} y={0} width={54} height={50} rx={4} fill="#fff" stroke="#c02020" strokeWidth="3" /><Text x={0} y={17} size={12.5} fill="#c02020" weight={800}>DANGER</Text><Text x={0} y={30} size={9.5} fill="#1b2233">DO NOT</Text><Text x={0} y={41} size={9.5} fill="#1b2233">SWITCH ON</Text></g></>;
export const SnipsShape = () => <g strokeLinejoin="round" strokeLinecap="round" transform="translate(17 14) rotate(38)"><path d="M-2 1Q-9 7-6 19M2 1Q9 7 6 19" fill="none" stroke="#0a1228" strokeWidth="6.5"/><path d="M-2 1Q-9 7-6 19M2 1Q9 7 6 19" fill="none" stroke="#dc3127" strokeWidth="3.8"/><path d="M-1 4 6-1Q8-7 3-15L1.500-6ZM1 4-6-1Q-8-7-3-15L-1.500-6Z" fill="#e4e9f2" stroke="#0a1228" strokeWidth="1.500"/><circle r="2.200" fill="#0a1228"/></g>;

/** A test probe, point at 0,0, handle running up. */
export const Probe = ({ c }: { c: 'red' | 'black' }) => <g><path d="M0-2L-3.500-32H3.500Z" fill="#e4e8ee" stroke={INK} strokeWidth="2" strokeLinejoin="round" /><rect x={-8} y={-84} width={16} height={52} rx={6} fill={c === 'red' ? '#dc3127' : '#2b3245'} stroke={INK} strokeWidth="2.500" /><path d="M-12-33H12" stroke={INK} strokeWidth="5" strokeLinecap="round" /><path d="M-3-78V-44" stroke="#fff" strokeWidth="2.500" opacity=".35" strokeLinecap="round" /></g>;

/** What the leads plug into, so a drawing can run them from the right place. */
export const LEADS: Record<Instrument, [number, number][]> = { 'voltage-indicator': [[-92, -30], [-92, 30]], 'continuity': [[-26, 92], [26, 92]], 'insulation': [[-70, 72], [-34, 72]], 'clamp': [[-18, 92], [18, 92]], 'socket-tester': [[-18, 60], [18, 60]], 'proving-unit': [[-36, 40], [36, 40]] };
export interface FaceProps { kind: Instrument; display?: string; /** the ladder of lamps on a tester, 0 to 5 lit */ lamps?: number; burnt?: boolean; hot?: boolean }
const YELLOW = '#f5ea0a';
const Lcd = ({ x, y, w, h, t, burnt, hot, size = 30 }: { x: number; y: number; w: number; h: number; t: string; burnt?: boolean; hot?: boolean; size?: number }) => <g>
  <rect x={x} y={y} width={w} height={h} rx={7} fill={burnt ? '#20242d' : hot ? '#ffd9cf' : '#cfd8c6'} {...S} />
  {burnt ? <path d={`M${x + w * .2} ${y + 2}l${w * .14} ${h * .4}-${w * .1} ${h * .2} ${w * .2} ${h * .36}M${x + w * .34} ${y + h * .4}l${w * .3}-${h * .3}M${x + w * .5} ${y + h * .7}l${w * .4} ${h * .1}`} fill="none" stroke="#8d94a0" strokeWidth="2.500" />
    : <text x={x + w - 8} y={y + h / 2 + size * .36} fontSize={Math.min(size, (w - 14) / (Math.max(4, t.length) * .6))} fontWeight={800} textAnchor="end" fill={hot ? '#8c1208' : INK} fontFamily="ui-monospace, Consolas, monospace" className="nosel">{t}</text>}
</g>;
const Soot = ({ w, h }: { w: number; h: number }) => <g pointerEvents="none"><path d={`M${-w * .5} ${-h * .1}Q${-w * .42} ${-h * .5} ${-w * .1} ${-h * .42}T${w * .34} ${-h * .5}Q${w * .52} ${-h * .1} ${w * .42} ${h * .3}T0 ${h * .44}Q${-w * .5} ${h * .5} ${-w * .5} ${-h * .1}Z`} fill="#17191f" opacity=".5" /><path d={`M${-w * .2} ${-h * .5}q${w * .06} ${h * .16}-${w * .06} ${h * .24}M${w * .3} ${h * .5}q-${w * .08}-${h * .1} 0-${h * .24}`} stroke="#17191f" strokeWidth="5" fill="none" opacity=".7" strokeLinecap="round" /></g>;
/**
 * The meters, each its own shape so nobody has to go by colour. About 230 x 190 round 0,0.
 * Tester: a long wand with a ladder of lamps. Continuity: tall, with a big dial. Insulation: a fat box with a handle and a button.
 */
export function MeterFace({ kind, display = '- - -', lamps = 0, burnt, hot }: FaceProps) {
  const p = { t: display, burnt, hot }, body = burnt ? '#c4b94a' : YELLOW;
  if (kind === 'voltage-indicator') return <g>
    <path d="M-96-44H62Q84-44 96-16V16Q84 44 62 44H-96Q-112 44-112 28V-28Q-112-44-96-44Z" fill={body} {...S} strokeWidth={4} /><path d="M96-16V16" {...S} strokeWidth={6} />
    {['12', '24', '50', '120', '230'].map((v, i) => { const on = i < lamps && !burnt; return <g key={v} transform={`translate(${-88 + i * 35} -24)`}><circle r={9} fill={on ? '#ff4a2e' : '#5a2020'} {...S} strokeWidth={2.5} style={on ? { transition: 'fill .05s', transitionDelay: `${i * 0.06}s` } : undefined} />{on && <circle r={14} fill="#ff4a2e" opacity=".3" />}<text x={0} y={26} fontSize={16} fontWeight={800} textAnchor="middle" fill={INK}>{v}</text></g>; })}
    <Lcd x={-104} y={5} w={158} h={34} size={29} {...p} />{burnt && <Soot w={210} h={92} />}
  </g>;
  if (kind === 'continuity') return <g>
    <rect x={-68} y={-94} width={136} height={186} rx={20} fill={body} {...S} strokeWidth={4} /><rect x={-60} y={-86} width={120} height={170} rx={14} fill="#2c364f" /><Lcd x={-52} y={-78} w={104} h={42} size={28} {...p} />
    <circle cy={18} r={42} fill="#11182c" {...S} />{[-70, -35, 0, 35, 70].map(a => <path key={a} d="M0-36V-29" stroke="#fff" strokeWidth="3" transform={`translate(0 18) rotate(${a})`} />)}<circle cy={18} r={27} fill={body} {...S} /><path d="M0 14V-4" stroke={INK} strokeWidth="6" strokeLinecap="round" /><text y={37} fontSize={21} fontWeight={800} textAnchor="middle" fill={INK}>Ω</text>
    {[-26, 26].map(x => <circle key={x} cx={x} cy={74} r={7} fill="#070d1f" stroke={x < 0 ? '#2b3245' : '#dc3127'} strokeWidth="3" />)}{burnt && <Soot w={136} h={186} />}
  </g>;
  if (kind === 'insulation') return <g>
    <path d="M-66-50V-78Q-66-92-52-92H52Q66-92 66-78V-50" fill="none" stroke={INK} strokeWidth="18" strokeLinejoin="round" /><path d="M-66-50V-78Q-66-92-52-92H52Q66-92 66-78V-50" fill="none" stroke="#5d6370" strokeWidth="10" strokeLinejoin="round" />
    <rect x={-112} y={-58} width={224} height={132} rx={14} fill={body} {...S} strokeWidth={4} /><path d="M-112-30Q-122-30-122-16V34Q-122 48-112 48M112-30Q122-30 122-16V34Q122 48 112 48" fill="#2c364f" {...S} strokeWidth={4} />
    <Lcd x={-98} y={-44} w={132} h={48} size={27} {...p} /><circle cx={74} cy={-16} r={28} fill="#11182c" {...S} /><circle cx={74} cy={-16} r={20} fill="url(#red)" {...S} /><text x={74} y={33} fontSize={17.5} fontWeight={800} textAnchor="middle" fill={INK}>TEST</text><text x={-2} y={38} fontSize={24} fontWeight={800} textAnchor="middle" fill={INK}>500 V</text>
    {[-70, -34].map(x => <circle key={x} cx={x} cy={56} r={8} fill="#070d1f" stroke={x < -50 ? '#2b3245' : '#dc3127'} strokeWidth="3" />)}{burnt && <Soot w={228} h={136} />}
  </g>;
  if (kind === 'proving-unit') return <g transform="translate(-110 -52)"><ProvingArt /></g>;
  if (kind === 'socket-tester') return <g><path d="M-54-60H54Q66-60 66-46V34Q60 60 34 60H-34Q-60 60-66 34V-46Q-66-60-54-60Z" fill={body} {...S} strokeWidth={4} />{[-32, 0, 32].map((x, i) => <circle key={x} cx={x} cy={-34} r={10} fill={i < 2 && lamps ? '#ff4a2e' : '#5a2020'} {...S} />)}<Lcd x={-50} y={-10} w={100} h={38} size={24} {...p} />{burnt && <Soot w={130} h={120} />}</g>;
  return <g><path d="M-20-50Q-60-60-50-96-24-128 6-108M20-50Q62-62 46-104" fill="none" stroke={INK} strokeWidth="22" strokeLinecap="round" /><path d="M-20-50Q-60-60-50-96-24-128 6-108M20-50Q62-62 46-104" fill="none" stroke={body} strokeWidth="14" strokeLinecap="round" /><rect x={-54} y={-56} width={108} height={146} rx={18} fill={body} {...S} strokeWidth={4} /><Lcd x={-44} y={20} w={88} h={40} size={24} {...p} /><text y={0} fontSize={34} fontWeight={800} textAnchor="middle" fill={INK}>A</text>{burnt && <Soot w={110} h={146} />}</g>;
}

/** A short end of cable, lying flat: coat on the left, wires out on the right. */
const Offcut = ({ kind, cores, w }: { kind: CableSpec['kind']; cores: WireColour[]; w: number }) => { const [b, d] = SHEATH[kind], n = cores.length; return <g>
  {cores.map((c, i) => { const o = i - (n - 1) / 2, y = o * 24; return <StillWire key={i} c={c} w={c === 'bare' ? 6 : 9} d={`M-6 ${o * 7}Q14 ${o * 8} 36 ${y}`} tip={`M34 ${y - o * 1.500}L50 ${y + o * 3}`} />; })}
  <path d={`M-54 ${-w / 2}H-4V${w / 2}H-54Q-48 0-54 ${-w / 2}Z`} fill={b} stroke={d} strokeWidth="3" strokeLinejoin="round" /><path d={`M-48 ${-w * .26}H-8`} stroke="#fff" strokeWidth="4" opacity=".55" /></g>; };
const conn = { spec: { id: 'c', type: 'connector', x: 0, y: 0 }, state: { on: true, ways: {}, blown: false, fuse: 13, ratings: {}, boardRcdTripped: false } } as const;
const small = (k: Instrument) => () => <g transform={`scale(${k === 'voltage-indicator' ? 0.44 : 0.5})`}><MeterFace kind={k} display={k === 'voltage-indicator' ? '230 V' : k === 'continuity' ? '0.05' : '>999'} lamps={5} /></g>;
const THINGS: Record<string, () => ReactNode> = {
  'tester': () => <g>{([['red', -22, 22, '#dc3127'], ['black', 8, 38, '#2b3245']] as const).map(([c, x, y, k], i) => <g key={c}><path d={`M-44-20Q-${62 - i * 8} ${y + 4} ${x} ${y}`} fill="none" stroke={INK} strokeWidth="5.500" strokeLinecap="round" /><path d={`M-44-20Q-${62 - i * 8} ${y + 4} ${x} ${y}`} fill="none" stroke={k} strokeWidth="2.500" strokeLinecap="round" /><g transform={`translate(${x + 40} ${y}) rotate(-90) scale(.48)`}><g transform="rotate(180)"><Probe c={c} /></g></g></g>)}<g transform="translate(3 -22)">{small('voltage-indicator')()}</g></g>,
  'proving-unit': () => <g transform="translate(-79 -54) scale(.72)"><ProvingArt /></g>,
  'continuity': small('continuity'), 'insulation': small('insulation'),
  'padlock': () => <g transform="translate(-4 -14) scale(1.08)"><PadlockArt /></g>,
  'snips': () => <g transform="translate(-44 -42) scale(2.7)"><SnipsShape /></g>,
  'screwdriver': () => <g transform="rotate(-32)"><path d="M4-4H50L54 0 50 4H4Z" fill="url(#steel)" {...S} /><path d="M50-6H57V6H50Z" fill="#e4e8ee" {...S} strokeWidth={2} /><path d="M-50-14H-6Q4-12 8-5V5Q4 12-6 14H-50Q-58 14-58 0T-50-14Z" fill="url(#red)" {...S} /><path d="M-48-5H-8M-48 5H-8" stroke="#fff" strokeWidth="3" opacity=".45" strokeLinecap="round" /></g>,
  'volt-pen': () => <g transform="rotate(-32)"><path d="M26-8H44L56-3V3L44 8H26Z" fill="#fff" {...S} /><rect x={-48} y={-11} width={76} height={22} rx={9} fill={YELLOW} {...S} /><path d="M-50-14H-22" stroke={INK} strokeWidth="5" strokeLinecap="round" /><circle cx={10} r={5} fill="#ff4a2e" {...S} strokeWidth={2} /></g>,
  'connector': () => <g transform="scale(.78)"><DeviceArt {...conn} /></g>,
  'sleeve': () => <g>{([['brown', -26, -20], ['blue', 6, 2], ['green-yellow', -18, 26]] as const).map(([c, x, y]) => { const k = WIRE[c]; return <g key={c} transform={`translate(${x} ${y}) rotate(-12)`}><rect x={-30} y={-9} width={64} height={18} rx={3} fill={k.base} stroke={k.dark} strokeWidth="2.500" />{k.stripe && <rect x={-29} y={-3} width={62} height={6} fill={k.stripe} />}<ellipse cx={34} rx={4} ry={9} fill={k.dark} /><path d="M-24-5H26" stroke="#fff" strokeWidth="2.500" opacity=".4" /></g>; })}</g>,
  'cable-grey': () => <Offcut kind="twin-earth" cores={['brown', 'bare', 'blue']} w={38} />, 'cable-three-core': () => <Offcut kind="three-core-earth" cores={['brown', 'black', 'bare', 'grey']} w={50} />,
  'flex': () => <Offcut kind="flex" cores={['brown', 'green-yellow', 'blue']} w={30} />,
  'tails': () => <g>{(['brown', 'blue'] as const).map((c, i) => <g key={c} transform={`translate(0 ${i ? 22 : -22})`}><StillWire c={c} w={17} d="M-8 0H34" tip="M34 0H52" /><rect x={-56} y={-15} width={52} height={30} rx={3} fill={SHEATH.tails[0]} stroke={SHEATH.tails[1]} strokeWidth="3" /><path d="M-50-7H-10" stroke="#fff" strokeWidth="3.500" opacity=".4" /></g>)}</g>,
  'earth-wire': () => <StillWire c="green-yellow" w={13} d="M-46 24Q-40-30 0-24T14 22Q-20 40-14-2T36-10" tip="M36-10L54-12" />,
};
/** Any thing on the bench by name, in a 124 x 104 space round 0,0. An unknown one is a plain box, never a hole. */
export const ToolArt = ({ art }: { art: string }) => <>{(THINGS[art] ?? (() => <rect x={-34} y={-26} width={68} height={52} rx={8} fill="url(#steel)" {...S} />))()}</>;
export const TOOL_ARTS = Object.keys(THINGS);
