/** Two measured scenes. The bathroom is drawn to scale (200 units to a metre); the wall bands are widened so a thumb can hit them. */
import type { ReactNode } from 'react';
import type { PlaceLevel } from '../../shared/types';
import { ApplianceArt } from '../board/appliances';
import { Plate, Rocker, Text } from '../board/bits';

export const STAGE = { w: 1040, h: 640 };
const INK = '#14203a', S = { stroke: '#1b2233', strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
export interface Zone { /** areas you can drop on */ d: string; fill: string; o?: number; /** where the first fitting sits */ at: [number, number]; /** next ones stack this way */ step: [number, number]; label: [number, number]; wrap: number }
const M = 200, X0 = 30, FLOOR = 590, m = (x: number) => X0 + x * M, up = (h: number) => FLOOR - h * M;
const B = { bath: 0.75, z2: 1.35, far: 3.25, wall: 4.9, z: 2.25, ceil: 2.65 };
const box = (a: number, b: number, lo: number, hi: number) => `M${m(a)} ${up(hi)}H${m(b)}V${up(lo)}H${m(a)}Z`;

export const ZONES: Record<PlaceLevel['scene'], Record<string, Zone>> = {
  'bathroom-zones': {
    'zone-1': { d: box(0, B.bath, 0, B.z), fill: '#ff8a6b', o: .5, at: [m(.38), up(1.62)], step: [0, 92], label: [m(.375), up(2.0)], wrap: 8 },
    'zone-0': { d: `M${m(.05)} ${up(.55)}H${m(.7)}L${m(.66)} ${up(.16)}H${m(.1)}Z`, fill: '#e0362a', o: .62, at: [m(.38), up(.36)], step: [40, 0], label: [m(.375), up(.27)], wrap: 9 },
    'zone-2': { d: box(B.bath, B.z2, 0, B.z), fill: '#f5ea0a', o: .5, at: [m(1.05), up(1.62)], step: [0, 92], label: [m(1.05), up(2.0)], wrap: 8 },
    'outside': { d: box(B.z2, B.far, 0, B.z) + box(0, B.far, B.z, B.ceil), fill: '#ffffff', o: .22, at: [m(1.75), up(1.35)], step: [104, 0], label: [m(2.3), up(2.0)], wrap: 18 },
    'beyond': { d: box(B.far, B.wall, 0, B.ceil), fill: '#c9d6e8', o: .5, at: [m(3.62), up(1.35)], step: [104, 0], label: [m(4.07), up(2.0)], wrap: 15 },
  },
  'safe-zones': {
    'open-wall': { d: 'M30 122H278V420H30ZM540 420L850 122H902V420Z', fill: '#ffffff', o: .2, at: [150, 300], step: [0, 74], label: [154, 180], wrap: 12 },
    'diagonal': { d: 'M382 122H850L540 420H382Z', fill: '#ffffff', o: .34, at: [500, 300], step: [90, -70], label: [590, 170], wrap: 11 },
    'ceiling-band': { d: 'M30 40H902V122H30Z', fill: '#f5ea0a', o: .5, at: [560, 84], step: [110, 0], label: [230, 92], wrap: 24 },
    'corner-band': { d: 'M902 40H1000V590H902Z', fill: '#f5ea0a', o: .5, at: [951, 380], step: [0, 90], label: [951, 170], wrap: 7 },
    'vertical': { d: 'M278 122H382V420H278ZM278 520H382V590H278Z', fill: '#f5ea0a', o: .5, at: [330, 330], step: [0, -86], label: [330, 158], wrap: 8 },
    'horizontal': { d: 'M30 420H270V520H30ZM390 420H902V520H390Z', fill: '#f5ea0a', o: .5, at: [640, 470], step: [110, 0], label: [500, 462], wrap: 13 },
    'skirting': { d: 'M30 524H270V590H30ZM390 524H902V590H390Z', fill: '#ffffff', o: .3, at: [700, 556], step: [100, 0], label: [500, 566], wrap: 22 },
  },
};
const Dim = ({ x0, x1, y, t }: { x0: number; x1: number; y: number; t: string }) => <g stroke={INK} strokeWidth="3" fill="none"><path d={`M${x0 + 3} ${y}H${x1 - 3}M${x0 + 12} ${y - 7}L${x0 + 3} ${y}l9 7M${x1 - 12} ${y - 7}L${x1 - 3} ${y}l-9 7`} /><g stroke="none"><rect x={(x0 + x1) / 2 - t.length * 7.6 - 6} y={y - 16} width={t.length * 15.2 + 12} height={32} rx={8} fill="#fff" /><Text x={(x0 + x1) / 2} y={y + 9} size={26} fill={INK}>{t}</Text></g></g>;

export function BathroomBack() {
  return <g>
    <rect width={STAGE.w} height={STAGE.h} fill="#22325a" /><rect x={X0} y={up(B.ceil)} width={B.wall * M} height={B.ceil * M} fill="#dfeef2" /><rect x={X0} y={up(1.2)} width={B.wall * M} height={1.2 * M} fill="url(#tiles)" />
    {/* taps, bath end on, shower head */}
    <path d={`M${m(.37)} ${up(2.02)}V${up(.72)}`} stroke="#8d94a0" strokeWidth="8" opacity=".55" /><path d={`M${m(.22)} ${up(2.05)}h60l10 16h-80z`} fill="url(#steel)" {...S} /><g className="rain" stroke="#7fc4e6" strokeWidth="4" strokeLinecap="round" opacity=".7">{[.2, .3, .4, .5].map((x, i) => <path key={x} d={`M${m(x)} ${up(1.9)}V${up(.7 + i % 2 * .1)}`} />)}</g>
    <path d={`M${m(0)} ${up(.6)}H${m(.75)}L${m(.7)} ${up(.08)}Q${m(.68)} ${up(.04)} ${m(.6)} ${up(.04)}H${m(.15)}Q${m(.07)} ${up(.04)} ${m(.05)} ${up(.08)}Z`} fill="url(#white)" {...S} /><path d={`M${m(.07)} ${up(.44)}Q${m(.2)} ${up(.48)} ${m(.38)} ${up(.44)}T${m(.68)} ${up(.44)}L${m(.655)} ${up(.16)}H${m(.1)}Z`} fill="#9fd8f5" />
    {/* basin, loo, window, door */}
    <path d={`M${m(1.5)} ${up(.86)}h120q-6 44-44 46v80h-32v-80q-38-2-44-46z`} fill="url(#white)" {...S} /><path d={`M${m(1.75)} ${up(.86)}v-26q0-10 12-10`} {...S} strokeWidth={8} fill="none" /><rect x={m(1.56)} y={up(1.72)} width={96} height={124} rx={48} fill="#c8e4ee" {...S} /><path d={`M${m(1.68)} ${up(1.6)}l26-26M${m(1.72)} ${up(1.46)}l40-40`} stroke="#fff" strokeWidth="6" strokeLinecap="round" />
    <path d={`M${m(2.5)} ${up(.84)}h52v84h-52zM${m(2.46)} ${up(.42)}h110q-6 50-50 54v30h-46z`} fill="url(#white)" {...S} />
    <rect x={m(4.02)} y={up(2.02)} width={.76 * M} height={2.02 * M} fill="#e9d2b0" {...S} /><rect x={m(4.12)} y={up(1.88)} width={112} height={150} rx={4} fill="none" {...S} /><rect x={m(4.12)} y={up(.94)} width={112} height={150} rx={4} fill="none" {...S} /><circle cx={m(4.1)} cy={up(1.02)} r={8} fill="url(#brass)" {...S} />
    <rect x={0} y={FLOOR} width={STAGE.w} height={50} fill="#8fa3ad" /><path d={`M0 ${FLOOR}H${STAGE.w}`} {...S} /><rect x={X0} y={up(B.ceil)} width={B.wall * M} height={B.ceil * M} fill="none" {...S} strokeWidth={5} />
  </g>;
}
export const BathroomDims = () => <g><Dim x0={m(B.bath)} x1={m(B.z2)} y={FLOOR + 26} t="0.6 m" /><Dim x0={m(B.bath)} x1={m(B.far)} y={up(B.z) - 24} t="2.5 m from zone 1" /><g transform={`translate(${X0 + 22} ${up(1.1)}) rotate(-90)`}><Dim x0={-1.1 * M} x1={1.15 * M} y={0} t="2.25 m" /></g></g>;

export function WallBack() {
  return <g>
    <rect width={STAGE.w} height={STAGE.h} fill="#22325a" /><rect x={30} y={40} width={970} height={550} fill="#f0d3c4" /><path d="M1000 40l40-30V640l-40-50z" fill="#d9b5a3" {...S} /><path d="M30 40L0 10H1040L1000 40Z" fill="#f7f5f0" {...S} /><rect x={0} y={590} width={1040} height={50} fill="#a5713f" /><path d="M30 572H1000V592H30Z" fill="#fff" {...S} strokeWidth={2.5} />
    <path d="M382 420L720 122" stroke="#b98370" strokeWidth="5" strokeDasharray="14 12" fill="none" /><path d="M330 122V430M330 510V580M30 470H286M374 470H900" stroke="#b98370" strokeWidth="5" strokeDasharray="14 12" />
    <g transform="translate(330 470)"><rect x={-42} y={-38} width={92} height={90} rx={9} fill="#5b2f22" opacity=".25" /><Plate x={-46} y={-44} w={92} h={88} r={9} /><rect x={-4} y={-6} width={8} height={16} fill="#1d1a14" /><rect x={-21} y={20} width={15} height={8} fill="#1d1a14" /><rect x={6} y={20} width={15} height={8} fill="#1d1a14" /><Rocker x={28} y={-26} w={15} h={16} on mark /></g>
    <path d="M30 40H1000V590H30Z" fill="none" {...S} strokeWidth={5} />
  </g>;
}
export const WallDims = () => <g><Dim x0={902} x1={1000} y={560} t="150" /><g transform="translate(860 81) rotate(-90)"><Dim x0={-41} x1={41} y={0} t="150" /></g></g>;
export const BACK = { 'bathroom-zones': { back: BathroomBack, dims: BathroomDims }, 'safe-zones': { back: WallBack, dims: WallDims } };

const cable = (d: string) => <><path d={d} fill="none" stroke="#7d838d" strokeWidth="19" strokeLinecap="round" /><path d={d} fill="none" stroke="#c3c7cd" strokeWidth="14" strokeLinecap="round" /><path d={d} fill="none" stroke="#fff" strokeWidth="3" opacity=".6" transform="translate(-3 -3)" /></>;
const ITEMS: Record<string, () => ReactNode> = {
  'socket': () => <><Plate x={-46} y={-44} w={92} h={88} r={9} /><rect x={-4} y={-8} width={8} height={18} fill="#1d1a14" /><rect x={-22} y={20} width={16} height={9} fill="#1d1a14" /><rect x={6} y={20} width={16} height={9} fill="#1d1a14" /><Rocker x={28} y={-26} w={15} h={16} on mark /></>,
  'shaver': () => <><Plate x={-62} y={-40} w={124} h={80} r={9} /><rect x={-46} y={-24} width={46} height={40} rx={5} fill="#e2dccb" {...S} strokeWidth={2} /><circle cx={-31} cy={-4} r={5} fill={INK} /><circle cx={-15} cy={-4} r={5} fill={INK} /><Text x={32} y={-4} size={15} fill={INK}>115 V</Text><Text x={32} y={16} size={15} fill={INK}>230 V</Text><Text x={0} y={34} size={13} fill={INK}>SHAVERS ONLY</Text></>,
  'downlight': () => <><path d="M-46-30H46L30 6H-30Z" fill="url(#steel)" {...S} /><ellipse cy={6} rx={50} ry={11} fill="url(#white)" {...S} /><path d="M-30 14L-52 60H52L30 14Z" fill="url(#glow)" /><Text x={0} y={-8} size={17} fill={INK}>IP65</Text></>,
  'light': () => <><circle r={64} fill="url(#glow)" /><circle r={42} fill="#fff6d2" {...S} /><circle r={48} fill="none" {...S} strokeWidth={5} /><Text x={0} y={7} size={19} fill={INK}>IP44</Text></>,
  // An underwater light: sealed bezel, screws, water over it, bubbles.
  'bath-light': () => <><rect x={-66} y={-56} width={132} height={112} rx={20} fill="#8fd0ee" /><path d="M-66-34q16-12 33 0t33 0 33 0 33 0V-40q0-16-16-16H-50q-16 0-16 16Z" fill="#dff3fb" /><circle r={50} fill="url(#glow)" /><circle cy={4} r={41} fill="url(#steel)" {...S} /><circle cy={4} r={29} fill="#fff6d2" {...S} />{[45, 135, 225, 315].map(a => <circle key={a} cx={35 * Math.cos(a * Math.PI / 180)} cy={4 + 35 * Math.sin(a * Math.PI / 180)} r={3} fill={INK} />)}<Text x={0} y={10} size={17} fill={INK}>IPX7</Text>{[[-54, 34, 5], [-50, 14, 3.5], [54, 22, 5], [51, 2, 3.5]].map(([x, y, r]) => <circle key={y} cx={x} cy={y} r={r} fill="none" stroke="#fff" strokeWidth={3} />)}</>,
  'pendant': () => <><path d="M0-62V-20" {...S} strokeWidth={4} /><path d="M-16-22H16L50 26H-50Z" fill="#dd6b8a" {...S} /><path d="M-18 28a18 18 0 0 0 36 0z" fill="url(#bulbOn)" {...S} /></>,
  'pull-cord': () => <><path d="M-30-52H30V-28q0 8-8 8H-22q-8 0-8-8Z" fill="url(#ivory)" {...S} /><path d="M0-20V38" {...S} strokeWidth={3} /><path d="M-8 38H8L12 58H-12Z" fill="url(#ivory)" {...S} /></>,
  'switch': () => <><Plate x={-40} y={-40} w={80} h={80} r={8} /><Rocker x={0} y={0} w={28} h={42} on={false} /></>,
  'towel-rail': () => <><path d="M-38-56V54M38-56V54M-38-44H38M-38-20H38M-38 4H38M-38 28H38" stroke="#59606c" strokeWidth="11" strokeLinecap="round" /><path d="M-38-56V54M38-56V54M-38-44H38M-38-20H38M-38 4H38M-38 28H38" stroke="#dfe5ea" strokeWidth="6" strokeLinecap="round" /><path d="M-26-22H26V20H-26Z" fill="#e0607e" {...S} /></>,
  'fused-spur': () => <><Plate x={-46} y={-42} w={92} h={84} r={9} /><Rocker x={-18} y={0} w={22} h={36} on mark /><rect x={6} y={-15} width={30} height={30} rx={4} fill="#efeade" stroke="#a89f8c" strokeWidth="2" /></>,
  'mirror': () => <><rect x={-42} y={-54} width={84} height={108} rx={10} fill="#fff6c8" {...S} /><rect x={-30} y={-42} width={60} height={84} rx={5} fill="#c8e4ee" {...S} /><path d="M-18 6L14-28M-10 26L20-6" stroke="#fff" strokeWidth="6" strokeLinecap="round" /></>,
  'cable-vertical': () => <>{cable('M0-56V56')}</>, 'cable-horizontal': () => <>{cable('M-60 0H60')}</>, 'cable-diagonal': () => <>{cable('M-46 46L46-46')}</>,
  'cable-top': () => <><path d="M-66-48H66" {...S} strokeWidth={7} />{cable('M-60-20H60')}</>, 'cable-corner': () => <><path d="M46-58V58" {...S} strokeWidth={7} />{cable('M18-54V54')}</>, 'cable-bend': () => <>{cable('M-44-52V20Q-44 40-24 40H56')}</>,
  'picture': () => <><path d="M-30-26L0-54L30-26" {...S} fill="none" /><rect x={-50} y={-28} width={100} height={80} rx={3} fill="url(#wood)" {...S} /><rect x={-39} y={-17} width={78} height={58} fill="#bfe0ee" {...S} strokeWidth={2} /><path d="M-39 41V24L-14 2 6 24 18 12 39 32V41Z" fill="#5fae6a" /><circle cx={22} cy={-4} r={7} fill="#ffd84a" /></>,
  'nail': () => <><path d="M-26-36H14" {...S} strokeWidth={9} /><path d="M-6-36V50" stroke="#1b2233" strokeWidth="13" /><path d="M-6-36V44L-6 52" stroke="#c9ced6" strokeWidth="7" /></>,
  'shelf': () => <><path d="M-62 6H62V20H-62Z" fill="url(#wood)" {...S} /><path d="M-40 20V46L-16 20M40 20V46L16 20" {...S} fill="none" /><path d="M-48 6V-34H-34V6M-34 6V-24H-20V6M-18 6L-4-32 8-28-6 6" fill="#5f86a0" {...S} /><circle cx={34} cy={-8} r={14} fill="#dd6b8a" {...S} /></>,
  'drill': () => <><path d="M-46-30H16V6H-14L-8 46H-38L-46 6Z" fill="url(#hivis)" {...S} /><path d="M16-24H32V0H16ZM32-16H62V-8H32" fill="url(#steel)" {...S} /></>,
};
const alias: Record<string, string> = { 'shaver-socket': 'shaver', 'shaver-supply': 'shaver', 'socket-13a': 'socket', '13a-socket': 'socket', 'pendant-light': 'pendant', 'ip65-downlight': 'downlight', 'enclosed-light': 'light', 'ceiling-light': 'light', 'light-switch': 'switch', 'wall-switch': 'switch', 'towel-radiator': 'towel-rail', 'fcu': 'fused-spur', 'extractor': 'fan', 'extractor-fan': 'fan', 'cable-ceiling': 'cable-top', 'picture-hook': 'picture', 'electric-shower': 'shower', 'washing-machine': 'washer' };
export function ItemArt({ art, name }: { art: string; name: string }) { const f = ITEMS[art] ?? ITEMS[alias[art] ?? '']; return f ? <>{f()}</> : <ApplianceArt art={alias[art] ?? art} name={name} on={false} level={0} />; }
export const itemArtNames = Object.keys(ITEMS);
