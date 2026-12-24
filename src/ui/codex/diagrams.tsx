/** Labelled cutaways. Each drawing is 900 x 560 and knows where its own pins go, by id. */
import type { ReactNode } from 'react';
import { TERMINALS } from '../../shared/devices';
import type { DeviceSpec, DeviceState, WireColour } from '../../shared/types';
import { ApplianceArt } from '../board/appliances';
import { Screw, Text, WIRE } from '../board/bits';
import { Breaker, Bulb, DeviceArt } from '../board/devices';
import { cuColumns, layoutOf } from '../board/layout';
import { BathroomBack, BathroomDims, WallBack, WallDims, ZONES } from '../scenes/zones';

export const SIZE = { w: 900, h: 560 };
type Pins = Record<string, [number, number]>;
export interface Diagram { draw: () => ReactNode; pins: Pins; bg?: string }
const INK = '#14203a', S = { stroke: '#1b2233', strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

const W = ({ d, c, w = 11 }: { d: string; c: WireColour; w?: number }) => { const k = WIRE[c]; return <g fill="none" strokeLinecap="round"><path d={d} stroke={k.dark} strokeWidth={w + 4} /><path d={d} stroke={k.base} strokeWidth={w} />{k.stripe && <path d={d} stroke={k.stripe} strokeWidth={w * .36} />}<path d={d} stroke="#fff" strokeWidth={w * .2} opacity=".45" transform={`translate(${-w * .16} ${-w * .2})`} /></g>; };
const Sheath = ({ d, w = 32 }: { d: string; w?: number }) => <g fill="none"><path d={d} stroke="#7d838d" strokeWidth={w + 4} /><path d={d} stroke="#c3c7cd" strokeWidth={w} /><path d={d} stroke="#fff" strokeWidth={w * .16} opacity=".5" transform="translate(-4 -5)" /></g>;
const Note = ({ x, y, t, size = 24, anchor = 'middle' as const }: { x: number; y: number; t: string; size?: number; anchor?: 'start' | 'middle' | 'end' }) => <text x={x} y={y} fontSize={size} fontWeight={400} fill={INK} textAnchor={anchor} fontFamily="Kalam, cursive">{t}</text>;
const state = (s: Partial<DeviceState> = {}): DeviceState => ({ on: true, ways: {}, blown: false, fuse: 13, ratings: {}, boardRcdTripped: false, ...s });
/** A board accessory with its screws, dropped into a diagram. */
function Kit({ spec, st, x, y, k }: { spec: DeviceSpec; st?: Partial<DeviceState>; x: number; y: number; k: number }) {
  const l = layoutOf(spec); return <g transform={`translate(${x} ${y}) scale(${k})`}><DeviceArt spec={spec} state={state(st)} hot />{Object.entries(l.terms).map(([id, t]) => <g key={id} transform={`translate(${t.x} ${t.y})`}><circle r={17} fill="url(#brass)" stroke="#5b3f12" strokeWidth="2" /><circle r={11} fill="#33230a" /></g>)}</g>;
}
const Screws = ({ spec, x, y, k }: { spec: DeviceSpec; x: number; y: number; k: number }) => <g transform={`translate(${x} ${y}) scale(${k})`}>{Object.entries(layoutOf(spec).terms).map(([id, t], i) => <Screw key={id} x={t.x} y={t.y} r={10.5} rot={i * 50 + 20} fill="url(#brass)" />)}</g>;
const at = (spec: DeviceSpec, x: number, y: number, k: number): Pins => Object.fromEntries(Object.entries(layoutOf(spec).terms).map(([id, t]) => [id, [x + t.x * k, y + t.y * k]]));
const dev = (type: DeviceSpec['type'], props: DeviceSpec['props'] = {}): DeviceSpec => ({ id: 'd', type, x: 0, y: 0, props });

const rose = dev('ceiling-rose', { watts: 9 }), cu = dev('consumer-unit', { boardRcd: true, ways: [{ id: 'W1', label: 'Shower', kind: 'mcb', rating: 40 }, { id: 'W2', label: 'Sockets', kind: 'mcb', rating: 32 }, { id: 'W3', label: 'Kitchen', kind: 'rcbo', rating: 32 }, { id: 'W4', label: 'Lights', kind: 'rcbo', rating: 6 }, { id: 'W5', label: 'Spare', kind: 'spare', rating: 0 }] });
const plug = dev('plug-13a'), sock = dev('socket'), fcu = dev('fcu'), sw2 = dev('switch-2way');
const cuOn = { ways: { W1: { on: true }, W2: { on: true }, W3: { on: true }, W4: { on: true } } };
const cuPins = at(cu, 450, 290, 1.42);

function Rcbo({ rcd }: { rcd: boolean }) {
  return <>
    <path d="M150 70H690q30 0 30 30V470q0 30-30 30H150q-30 0-30-30V100q0-30 30-30Z" fill="url(#white)" {...S} strokeWidth={5} /><path d="M160 96H680q14 0 14 14V460q0 14-14 14H160q-14 0-14-14V110q0-14 14-14Z" fill="#2b313c" />
    {/* line path: bottom terminal, bimetal, coil, contacts, out */}
    <rect x={92} y={392} width={70} height={56} rx={6} fill="url(#brass)" {...S} /><rect x={676} y={132} width={70} height={56} rx={6} fill="url(#brass)" {...S} />
    <path d="M160 420H214" stroke="url(#copperV)" strokeWidth="16" /><path d="M214 428Q216 340 244 268" stroke="#59606c" strokeWidth="22" fill="none" strokeLinecap="round" /><path d="M207 428Q209 340 237 268" stroke="#d98a4c" strokeWidth="9" fill="none" strokeLinecap="round" /><path d="M219 428Q221 340 249 268" stroke="#dfe5ea" strokeWidth="8" fill="none" strokeLinecap="round" />
    <path d="M228 420H300V396" stroke="url(#copperV)" strokeWidth="12" fill="none" /><g><rect x={286} y={330} width={148} height={64} rx={10} fill="#efeade" {...S} />{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${298 + i * 15} 322q14 40 0 80`} stroke="#c97b41" strokeWidth="9" fill="none" />)}<rect x={432} y={350} width={46} height={24} rx={4} fill="url(#steel)" {...S} /></g>
    <path d="M430 402Q470 410 474 330V262" stroke="url(#copperV)" strokeWidth="12" fill="none" />
    <path d="M474 266L556 176" stroke="url(#copperV)" strokeWidth="18" strokeLinecap="round" /><circle cx={474} cy={264} r={13} fill="url(#steel)" {...S} /><circle cx={560} cy={172} r={13} fill="#e8ebef" {...S} />
    <path d={rcd ? 'M566 160H610' : 'M566 160H684'} stroke="url(#copperV)" strokeWidth="14" />
    {/* arc chute */}
    <g>{Array.from({ length: 8 }, (_, i) => <path key={i} d={`M516 ${206 + i * 13}l92 ${26}`} stroke="#9aa1ac" strokeWidth="6" />)}<path d="M508 196V312L616 342V224Z" fill="none" stroke="#c9ced6" strokeWidth="4" /></g>
    {/* lever */}
    <path d="M320 60V24q0-12 12-12h52q12 0 12 12V60Z" fill="url(#black)" {...S} /><path d="M358 70V180L474 262" stroke="#8d94a0" strokeWidth="10" fill="none" strokeLinejoin="round" /><circle cx={358} cy={180} r={11} fill="url(#steel)" {...S} />
    {rcd ? <><ellipse cx={648} cy={160} rx={26} ry={58} fill="none" stroke="#14181f" strokeWidth="26" /><ellipse cx={648} cy={160} rx={26} ry={58} fill="none" stroke="#5d7a94" strokeWidth="19" /><path d="M610 160H684" stroke="#c97b41" strokeWidth="13" /><path d="M640 400V184M640 136V110" stroke="#2a78d6" strokeWidth="9" /><path d="M640 440V390" stroke="#2a78d6" strokeWidth="9" /><rect x={560} y={380} width={114} height={72} rx={5} fill="#2f7a4a" {...S} />{[576, 600, 624].map(x => <rect key={x} x={x} y={396} width={14} height={20} fill="#14181f" />)}<circle cx={654} cy={430} r={8} fill="#e0b65a" /><path d="M632 216Q610 300 612 380" stroke="#f5ea0a" strokeWidth="4" fill="none" /><g><rect x={470} y={34} width={76} height={34} rx={6} fill="url(#hivis)" {...S} /><Text x={508} y={59} size={22} fill={INK}>TEST</Text></g></>
      : null}
    <Note x={92} y={352} t="in" /><Note x={748} y={122} t="out" />
  </>;
}
const rcboPins: Pins = { lever: [358, 34], contacts: [520, 214], 'arc-chute': [566, 290], coil: [362, 362], bimetal: [228, 340], in: [127, 420], out: [711, 160] };

function Ring() {
  const S5: Array<[number, number]> = [[300, 110], [540, 110], [770, 190], [770, 400], [470, 460]];
  const loop = 'M150 330V150Q150 110 190 110H730Q770 110 770 150V420Q770 460 730 460H230Q190 460 190 420V330';
  return <><g fill="none"><path d={loop} stroke="#7d838d" strokeWidth="22" /><path d={loop} stroke="#c3c7cd" strokeWidth="18" /><path d={loop} stroke={WIRE.brown.base} strokeWidth="6" transform="translate(-4 -4)" /><path d={loop} stroke={WIRE.blue.base} strokeWidth="6" transform="translate(4 4)" /><path d="M540 110V270" stroke="#7d838d" strokeWidth="22" /><path d="M540 110V270" stroke="#c3c7cd" strokeWidth="18" /></g>
    <g transform="translate(170 330)"><rect x={-88} y={-62} width={176} height={124} rx={8} fill="url(#metalCase)" {...S} /><g transform="scale(.8) translate(0 -20)"><Breaker x={-44} on label="MAIN" w={74} kind="main" /><Breaker x={42} on label="B32" w={64} kind="rcbo" /></g></g>
    {[...S5, [540, 290] as [number, number]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y}) scale(.44)`}><DeviceArt spec={sock} state={state()} /></g>)}
  </>;
}
function TwoWay() {
  const a: [number, number] = [190, 350], b: [number, number] = [710, 350], k = .95, T = (p: [number, number], id: string): [number, number] => { const t = layoutOf(sw2).terms[id]; return [p[0] + t.x * k, p[1] + t.y * k]; };
  const c1 = T(a, 'COM'), c2 = T(b, 'COM'), l1a = T(a, 'L1'), l2a = T(a, 'L2'), l1b = T(b, 'L1'), l2b = T(b, 'L2');
  return <><Kit spec={sw2} x={a[0]} y={a[1]} k={k} st={{ on: false }} /><Kit spec={sw2} x={b[0]} y={b[1]} k={k} st={{ on: true }} />
    <W d={`M30 90H${c1[0]}V${c1[1]}`} c="brown" /><W d={`M${l1a[0]} ${l1a[1]}V210H${l1b[0]}V${l1b[1]}`} c="black" /><W d={`M${l2a[0]} ${l2a[1]}V250H${l2b[0]}V${l2b[1]}`} c="grey" /><W d={`M${c2[0]} ${c2[1]}V130Q${c2[0]} 90 ${c2[0] - 40} 90H510`} c="brown" /><W d="M390 90H330V24H30" c="blue" />
    <g transform="translate(450 78)"><circle r={150} fill="url(#glow)" /><path d="M-60 0H-28M60 0H28" stroke="url(#brass)" strokeWidth="14" /><Bulb level={1} r={36} cap="down" /></g>
    <Screws spec={sw2} x={a[0]} y={a[1]} k={k} /><Screws spec={sw2} x={b[0]} y={b[1]} k={k} /><Note x={190} y={500} t="Bottom of the stairs" /><Note x={710} y={500} t="Top of the stairs" /></>;
}
function TwinEarth() {
  return <><path d="M0 200H330Q352 280 330 360H0Z" fill="#c3c7cd" {...S} /><path d="M0 222H336" stroke="#fff" strokeWidth="12" opacity=".5" /><Text x={150} y={292} size={26} fill="#7d838d" weight={600}>6242Y 2.5 mm²</Text><path d="M330 200Q358 280 330 360Q304 280 330 200Z" fill="#9aa1ac" {...S} />
    <W d="M336 236C430 220 460 130 600 118" c="brown" w={44} /><W d="M336 326C430 342 460 432 600 446" c="blue" w={44} />
    {[118, 446].map(y => <g key={y}><path d={`M600 ${y}H820`} stroke="#6b3d1a" strokeWidth="28" strokeLinecap="round" /><path d={`M600 ${y}H820`} stroke="#d98a4c" strokeWidth="21" strokeLinecap="round" /><path d={`M604 ${y - 5}H816`} stroke="#ffe0bd" strokeWidth="5" strokeLinecap="round" /><path d={`M598 ${y - 23}v46`} stroke="#1b2233" strokeWidth="4" /></g>)}
    <path d="M340 281H470" stroke="#6b3d1a" strokeWidth="21" /><path d="M340 281H470" stroke="#d98a4c" strokeWidth="15" /><path d="M330 281H820" stroke="#6b3d1a" strokeWidth="21" strokeLinecap="round" /><path d="M330 281H820" stroke="#d98a4c" strokeWidth="15" strokeLinecap="round" /><path d="M340 277H816" stroke="#ffe0bd" strokeWidth="4" />
    <W d="M520 281H730" c="green-yellow" w={30} /><Note x={640} y={76} t="live" /><Note x={640} y={502} t="neutral" /><Note x={625} y={334} t="earth, sleeved" /></>;
}
function Colours() {
  const row = (y: number, t: string, cs: WireColour[], names: string[]) => <><Note x={40} y={y - 34} t={t} size={30} anchor="start" />{cs.map((c, i) => <g key={c}><W d={`M40 ${y + i * 62}C160 ${y + i * 62 - 12} 260 ${y + i * 62 + 14} 380 ${y + i * 62}`} c={c} w={28} /><Text x={405} y={y + i * 62 + 9} size={25} fill={INK} anchor="start" weight={600}>{names[i]}</Text></g>)}</>;
  return <>{row(92, 'Since 2004', ['brown', 'blue', 'green-yellow'], ['Brown: live', 'Blue: neutral', 'Green and yellow: earth'])}{row(356, 'Before that', ['old-red', 'old-black', 'green-yellow'], ['Red: live', 'Black: neutral', 'Green and yellow: earth'])}<g transform="translate(790 280)"><rect x={-70} y={-80} width={140} height={160} rx={8} fill="url(#hivis)" {...S} /><path d="M0-50L40 20H-40Z" fill="none" {...S} strokeWidth={7} /><path d="M0-26V-2M0 8v1" {...S} strokeWidth={7} /><Text x={0} y={54} size={20} fill={INK}>BOTH IN USE</Text></g></>;
}
function Circuit() {
  const bat = dev('battery', { volts: 6 }), sw = dev('switch-lv'), b = dev('bulb-lv', { volts: 6 });
  return <><W d="M150 330V120H330" c="bench-red" /><W d="M556 127H774V398" c="bench-red" /><W d="M246 330Q246 500 420 500H560Q612 500 612 400" c="bench-black" /><Kit spec={bat} x={198} y={410} k={1.1} /><Kit spec={sw} x={450} y={112} k={1.1} /><Kit spec={b} x={690} y={330} k={1.1} /><g transform="translate(690 284) scale(1.1)"><circle r={190} fill="url(#glow)" /><Bulb level={1} cap="down" /></g>{[[150, 220, 0], [660, 120, 90], [430, 500, 270]].map(([x, y, r], i) => <path key={i} d="M-15 14L0-14L15 14" transform={`translate(${x} ${y}) rotate(${r})`} fill="none" stroke="#f5ea0a" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />)}</>;
}
const z = ZONES['bathroom-zones'], sz = ZONES['safe-zones'], fit = 'translate(8 8) scale(.85)', fp = (x: number, y: number): [number, number] => [8 + x * .85, 8 + y * .85];
const Wash = ({ zs }: { zs: typeof z }) => <>{Object.entries(zs).map(([id, q]) => <path key={id} d={q.d} fill={q.fill} fillOpacity={q.o} stroke={INK} strokeWidth="3" strokeDasharray="12 9" />)}</>;
const roseW = <><Sheath d="M-10 210H210" /><Sheath d="M910 210H690" /><Sheath d="M450-10V70" /></>;

export const DIAGRAMS: Record<string, Diagram> = {
  'ceiling-rose': { pins: { ...at(rose, 450, 260, 1.36), 'feed': [120, 210], 'switch-cable': [790, 210], 'loop-out': [450, 40], 'flex': [450, 452], 'cord-grip': [450, 402], 'lamp': [450, 540], 'base': [572, 350] }, draw: () => <>
    {roseW}<g transform="translate(450 260) scale(1.36)"><DeviceArt spec={rose} state={state()} />{Object.entries(layoutOf(rose).terms).map(([id, t]) => <g key={id} transform={`translate(${t.x} ${t.y})`}><circle r={17} fill="url(#brass)" stroke="#5b3f12" strokeWidth="2" /><circle r={11} fill="#33230a" /></g>)}</g>
    <W d="M206 200C300 150 380 150 440 222" c="brown" /><W d="M206 212C260 222 290 210 352 244" c="blue" /><W d="M206 224C250 400 380 420 440 350" c="green-yellow" w={9} /><W d="M694 200C620 130 520 130 458 222" c="brown" /><W d="M694 212C650 222 620 210 548 246" c="blue" /><W d="M620 217L556 238" c="brown" w={13} /><W d="M694 224C660 400 520 420 462 350" c="green-yellow" w={9} /><W d="M440 66C410 110 400 150 446 214" c="brown" /><W d="M450 66C360 120 340 170 360 236" c="blue" /><W d="M462 66C740 90 700 400 456 352" c="green-yellow" w={7} />
    <Screws spec={rose} x={450} y={260} k={1.36} /><Note x={100} y={172} t="feed in" /><Note x={800} y={172} t="to the switch" /><Note x={530} y={34} t="on to the next light" anchor="start" /></> },
  'consumer-unit': { pins: { ...cuPins, 'main-switch': [cuPins['IN.L'][0] + 34, 324], 'rcd': [360, 324], 'mcb': [cuPins['W1.L'][0], 324], 'rcbo': [cuPins['W3.L'][0], 324], 'busbar': [500, 424], 'neutral-bar': [600, 199], 'earth-bar': [430, 162], 'tails': [cuPins['IN.L'][0], 40], 'blank': [450 + cuColumns(cu).ways[4].x * 1.42, 324], 'labels': [560, 486], 'case': [160, 440] }, draw: () => <>
    <W d={`M${cuPins['IN.L'][0]}-10V${cuPins['IN.L'][1]}`} c="brown" w={20} /><W d={`M${cuPins['IN.N'][0]}-10V${cuPins['IN.N'][1]}`} c="blue" w={20} /><Kit spec={cu} x={450} y={290} k={1.42} st={cuOn} /><W d={`M${cuPins['IN.L'][0]} 60V${cuPins['IN.L'][1]}`} c="brown" w={20} /><W d={`M${cuPins['IN.N'][0]} 60V${cuPins['IN.N'][1]}`} c="blue" w={20} />
    {['W1', 'W2', 'W3', 'W4'].map((w, i) => { const L = cuPins[`${w}.L`], N = cuPins[`${w}.N`], E = cuPins[`${w}.E`]; return <g key={w}><Sheath d={`M${L[0] + 6}-10V74`} w={26} /><W d={`M${N[0] - 20} 70Q${N[0]} 110 ${N[0]} ${N[1]}`} c="blue" w={8} /><W d={`M${E[0] + 6} 70Q${E[0]} 110 ${E[0]} ${E[1]}`} c="green-yellow" w={7} /><W d={`M${L[0] + 8} 70Q${L[0] + 4} 150 ${L[0]} ${L[1]}`} c="brown" w={[13, 10, 10, 8][i]} /></g>; })}<Screws spec={cu} x={450} y={290} k={1.42} /></> },
  'plug-13a': { pins: { ...at(plug, 450, 270, 2), 'fuse': [582, 226], 'cord-grip': [450, 440], 'flex': [450, 530], 'cable': [450, 530], 'earth-pin': [450, 122], 'cover': [270, 130], 'pins': [332, 330] }, draw: () => <>
    <path d="M450 580V470" stroke="#0b0c0f" strokeWidth="52" /><path d="M450 580V470" stroke="#f4f5f7" strokeWidth="44" /><Kit spec={plug} x={450} y={270} k={2} /><path d="M450 560V400" stroke="#9aa1ac" strokeWidth="48" /><path d="M450 560V400" stroke="#f4f5f7" strokeWidth="42" /><W d="M436 404C400 380 360 390 334 316" c="blue" w={17} /><W d="M466 404C510 390 560 400 566 340" c="brown" w={17} /><W d="M450 404C470 300 440 220 450 124" c="green-yellow" w={17} />
    <g transform="translate(450 440)"><path d="M-84-22H84V22H-84Z" fill="#b3aa96" {...S} /><Screw x={-60} y={0} r={14} /><Screw x={60} y={0} r={14} rot={80} /></g><Screws spec={plug} x={450} y={270} k={2} /></> },
  'socket': { pins: { ...at(sock, 450, 290, 2.05), 'shutters': [405, 454], 'switch': [565, 278], 'back-box': [262, 90], 'faceplate': [290, 480], 'earth-slot': [450, 372], 'ring': [450, 24] }, draw: () => <>
    <Sheath d="M390-10V60" /><Sheath d="M510-10V60" /><Kit spec={sock} x={450} y={290} k={2.05} />{[[390, -5], [510, 5]].map(([x, o]) => <g key={x}><W d={`M${x - 8} 58C${x - 8} 100 ${327 + o} 60 ${327 + o} 134`} c="blue" w={13} /><W d={`M${x} 58Q${x} 96 ${450 + o} 134`} c="green-yellow" w={11} /><W d={`M${x + 8} 58C${x + 8} 100 ${573 + o} 60 ${573 + o} 134`} c="brown" w={13} /></g>)}<Screws spec={sock} x={450} y={290} k={2.05} /></> },
  'fcu': { pins: { ...at(fcu, 450, 300, 1.75), 'fuse': [552, 374], 'switch': [366, 380], 'neon': [450, 470], 'supply': [200, 30], 'load': [700, 30] }, draw: () => <>
    <Sheath d="M310-10V60" /><Sheath d="M590-10V60" /><Kit spec={fcu} x={450} y={300} k={1.75} st={{ fuse: 3 }} /><W d="M300 58Q272 100 272 174" c="brown" w={13} /><W d="M312 58Q350 100 348 174" c="blue" w={13} /><W d="M322 58Q440 80 446 174" c="green-yellow" w={11} /><W d="M578 58Q460 80 454 174" c="green-yellow" w={11} /><W d="M588 58Q550 100 552 174" c="blue" w={13} /><W d="M600 58Q628 100 628 174" c="brown" w={13} /><Screws spec={fcu} x={450} y={300} k={1.75} /></> },
  'two-way-switch': { pins: { 'COM': [122, 287], 'com-1': [122, 287], 'com-2': [642, 287], 'L1': [166, 287], 'L2': [211, 287], 'strappers': [450, 230], 'strapper-1': [380, 210], 'strapper-2': [520, 250], 'lamp': [450, 78], 'switched-line': [600, 90], 'feed': [60, 90], 'line': [60, 90], 'neutral': [120, 24], 'switch-1': [190, 392], 'switch-2': [710, 392], 'E': [260, 287] }, draw: TwoWay },
  'ring-final': { pins: { 'consumer-unit': [128, 318], 'breaker': [204, 318], 'leg-1': [150, 190], 'leg-2': [290, 460], 'socket': [300, 110], 'spur': [540, 196], 'spur-socket': [540, 296], 'cable': [660, 110], 'far-point': [770, 300] }, draw: Ring },
  'twin-and-earth': { pins: { 'sheath': [80, 330], 'line': [500, 146], 'neutral': [500, 418], 'cpc': [800, 281], 'earth': [800, 281], 'sleeving': [560, 281], 'insulation': [570, 118], 'copper': [760, 118], 'conductor': [760, 118], 'size': [230, 284] }, draw: TwinEarth },
  'bathroom-zones': { bg: '#22325a', pins: { 'zone-0': fp(105, 520), 'zone-1': fp(105, 230), 'zone-2': fp(240, 300), 'outside': fp(490, 230), 'beyond': fp(815, 200), 'socket': fp(815, 200), 'height': fp(52, 440), 'fan': fp(105, 170) }, draw: () => <g transform={fit}><BathroomBack /><Wash zs={z} /><BathroomDims /></g> },
  'safe-zones': { bg: '#22325a', pins: { 'vertical': fp(330, 220), 'horizontal': fp(640, 470), 'ceiling-band': fp(300, 82), 'corner-band': fp(951, 320), 'diagonal': fp(560, 230), 'open-wall': fp(150, 250), 'accessory': fp(330, 470), 'skirting': fp(700, 556) }, draw: () => <g transform={fit}><WallBack /><Wash zs={sz} /><WallDims /></g> },
  'rcbo': { pins: { ...rcboPins, 'test-button': [508, 50], 'toroid': [648, 104], 'electronics': [600, 420], 'neutral': [640, 300] }, draw: () => <Rcbo rcd /> },
  'mcb': { pins: rcboPins, draw: () => <Rcbo rcd={false} /> },
  'wire-colours': { pins: { 'brown': [210, 92], 'line': [210, 92], 'blue': [210, 154], 'neutral': [210, 154], 'green-yellow': [210, 216], 'earth': [210, 216], 'red': [210, 356], 'black': [210, 418], 'label': [790, 200] }, draw: Colours },
  'circuit': { pins: { 'battery': [198, 420], 'switch': [450, 110], 'lamp': [690, 280], 'out': [150, 200], 'back': [500, 500] }, draw: Circuit },
};
const NAMES: Record<string, string> = { 'plug': 'plug-13a', '13a-plug': 'plug-13a', 'socket-outlet': 'socket', 'ring': 'ring-final', 'ring-circuit': 'ring-final', 'two-way': 'two-way-switch', '2-way-switch': 'two-way-switch', 'twin-earth': 'twin-and-earth', 'cable': 'twin-and-earth', 'fused-spur': 'fcu', 'fuseboard': 'consumer-unit', 'zones': 'bathroom-zones', 'colours': 'wire-colours', 'loop': 'circuit' };
/** Other names people use for the same part. */
const SAME: string[][] = [['LOOP', 'loop', 'permanent-line'], ['SL', 'switched-line', 'switched-live', 'L1'], ['N', 'neutral'], ['L', 'line', 'live'], ['E', 'earth', 'cpc'], ['cord-grip', 'grip', 'cable-grip'], ['flex', 'cable', 'cord'], ['toroid', 'balance-coil', 'sensing-coil'], ['coil', 'magnetic', 'solenoid', 'trip-coil'], ['bimetal', 'thermal', 'bimetal-strip'], ['test-button', 'test'], ['arc-chute', 'arc'], ['main-switch', 'main'], ['earth-bar', 'IN.E', 'earth-terminal'], ['neutral-bar', 'neutral-bars'], ['mcb', 'breaker', 'way'], ['consumer-unit', 'board', 'cu', 'origin'], ['strappers', 'strapper'], ['leg-1', 'leg-a', 'out'], ['leg-2', 'leg-b', 'back', 'return'], ['spur', 'unfused-spur'], ['sleeving', 'sleeve'], ['copper', 'conductor', 'core'], ['fuse', 'fuse-carrier'], ['IN.L', 'supply-line', 'L-supply'], ['IN.N', 'supply-neutral', 'N-supply'], ['OUT.L', 'load-line', 'L-load'], ['OUT.N', 'load-neutral', 'N-load'], ['beyond', 'socket', 'sockets', '2.5m'], ['outside', 'outside-zones'], ['lamp', 'bulb', 'light'], ['switch', 'rocker'], ['back-box', 'backbox', 'box'], ['faceplate', 'plate', 'front'], ['shutters', 'shutter'], ['busbar', 'bus-bar'], ['blank', 'blanks', 'spare'], ['labels', 'label'], ['lever', 'toggle', 'handle'], ['contacts', 'contact'], ['com-1', 'COM'], ['far-point', 'midpoint']];

/** A drawing for this name, if there is one. Any board accessory or appliance also works, with its terminals as pins. */
export function diagramFor(art: string): Diagram | null {
  const d = DIAGRAMS[art] ?? DIAGRAMS[NAMES[art] ?? '']; if (d) return d;
  if (art in TERMINALS || art === 'supply') {
    const spec = dev(art as DeviceSpec['type'], { watts: 9, volts: 6, ohms: 100, load: art === 'appliance' ? { name: 'Appliance', watts: 2000, art: 'box' } : undefined }), l = layoutOf(spec), low = art === 'ceiling-rose' ? 290 : l.y1, k = Math.min(2.1, 500 / (low - l.y0 + 40), 800 / (l.x1 - l.x0)), y = 280 - (low + l.y0) / 2 * k;
    return { pins: { ...at(spec, 450, y, k), ...Object.fromEntries(l.controls.map(c => [c.id, [450 + c.x * k, y + c.y * k] as [number, number]])) }, draw: () => <><Kit spec={spec} x={450} y={y} k={k} st={{ on: false }} /><Screws spec={spec} x={450} y={y} k={k} /></> };
  }
  if (['oven', 'hob', 'shower', 'fan', 'ev', 'immersion', 'boiler', 'kettle', 'heater', 'lamp', 'toaster', 'telly', 'tree'].includes(art)) return { pins: {}, draw: () => <g transform="translate(450 290) scale(3.2)"><ApplianceArt art={art} name={art} on level={1} /></g> };
  return null;
}
export function pinAt(d: Diagram, id: string): [number, number] | null {
  if (d.pins[id]) return d.pins[id];
  const low = id.toLowerCase(), hit = Object.keys(d.pins).find(k => k.toLowerCase() === low); if (hit) return d.pins[hit];
  for (const g of SAME) if (g.some(x => x.toLowerCase() === low)) for (const x of g) if (d.pins[x]) return d.pins[x];
  return null;
}
