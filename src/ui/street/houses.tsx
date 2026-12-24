/** Filament Row, drawn. World units: ground line at y = 640, one house 236 wide. */
import { memo } from 'react';
import { Text } from '../board/bits';

export const GROUND = 640, HOUSE = 236, YARD = 520, PUB = 520, SCENE_H = 800;
export const ADDRESSES = ['The Yard', ...Array.from({ length: 13 }, (_, i) => `No. ${i + 1}`), 'The Lamp & Flag'];
export const addressX = (i: number) => i === 0 ? 40 : i <= 13 ? 40 + YARD + (i - 1) * HOUSE : 40 + YARD + 13 * HOUSE;
export const addressW = (i: number) => i === 0 ? YARD : i <= 13 ? HOUSE : PUB;
export const WORLD_W = addressX(14) + PUB + 60;
const K = '#070d1f';
const BRICK = ['#5a3140', '#4d2f45', '#643a3d', '#54333f', '#48304a'];
const DOOR = ['#b8322c', '#1f7f86', '#c98a1c', '#6d4b9a', '#2f7a4f', '#c65a7c', '#3b6fb5'];

/** One sash window. Lit ones show a sliver of somebody's evening. */
function Window({ x, y, w, h, lit, life, delay = 0 }: { x: number; y: number; w: number; h: number; lit: boolean; life?: number; delay?: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <rect x={-7} y={-7} width={w + 14} height={h + 14} fill="#d9dce6" opacity={lit ? 0.95 : 0.42} /><rect width={w} height={h} fill={lit ? '#ffc95c' : '#121d3b'} />
    {lit ? <g className="winlife" style={{ animationDelay: `${delay}s` }}>
      <rect width={w} height={h} fill="url(#winlit)" />
      {life === 0 && <g fill="#7a3f1d"><path d={`M${w * .3} ${h}V${h * .62}q0-${h * .2} ${w * .14}-${h * .2}t${w * .14} ${h * .2}V${h}Z`} /><circle cx={w * .44} cy={h * .32} r={w * .1} /><path className="wave" style={{ transformOrigin: `${w * .58}px ${h * .62}px` }} d={`M${w * .56} ${h * .64}l${w * .18}-${h * .24}`} stroke="#7a3f1d" strokeWidth="6" strokeLinecap="round" /></g>}
      {life === 1 && <g fill="#3a2430"><path d={`M${w * .22} ${h}q-4-${h * .3} ${w * .16}-${h * .34}l3-9 6 6h7l6-6 3 9q${w * .1} 8 ${w * .06} ${h * .34}Z`} /><path className="tail" d={`M${w * .56} ${h - 4}q22 2 18-18`} stroke="#3a2430" strokeWidth="5" fill="none" strokeLinecap="round" /></g>}
      {life === 2 && <g><path d={`M${w * .5} ${h * .2}L${w * .8} ${h}H${w * .2}Z`} fill="#245a3c" />{[[.5, .4], [.42, .62], [.6, .66], [.36, .86], [.55, .84], [.68, .9]].map(([a, b], i) => <circle key={i} cx={w * a} cy={h * b} r={3.4} fill={['#ff6b6b', '#fff', '#8fe3ff'][i % 3]} className="twinkle" style={{ animationDelay: `${i * .2}s` }} />)}<circle cx={w * .5} cy={h * .19} r={5} fill="#fff7b0" /></g>}
      {life === 3 && <g><rect x={w * .2} y={h * .5} width={w * .6} height={h * .34} fill="#1b2233" /><rect x={w * .24} y={h * .54} width={w * .52} height={h * .26} fill="#8fd6ff" className="telly" /></g>}
      {life === 4 && <g fill="#7a3f1d"><path d={`M${w * .38} ${h}l3-${h * .22}h${w * .2}l3 ${h * .22}Z`} /><path d={`M${w * .5} ${h * .78}q-22-10-18-34 18 6 18 34 0-34 20-40 4 28-20 40Z`} fill="#2f7a4f" /></g>}
      {life === 5 && <g className="dance" style={{ transformOrigin: `${w / 2}px ${h}px` }} fill="#5c2f3c"><circle cx={w * .36} cy={h * .42} r={w * .09} /><path d={`M${w * .24} ${h}q0-${h * .46} ${w * .12}-${h * .46}t${w * .12} ${h * .46}Z`} /><circle cx={w * .64} cy={h * .5} r={w * .08} /><path d={`M${w * .54} ${h}q0-${h * .38} ${w * .1}-${h * .38}t${w * .1} ${h * .38}Z`} /></g>}
      <path d={`M0 0H${w * .22}Q${w * .2} ${h * .6} 0 ${h}ZM${w} 0H${w * .78}Q${w * .8} ${h * .6} ${w} ${h}Z`} fill="#c0394a" opacity=".78" />
    </g> : <path d={`M4 ${h - 4}L${w * .6} 4H${w * .82}L${w * .3} ${h - 4}Z`} fill="#8ea6df" opacity=".12" />}
    <path d={`M${w / 2} 0V${h}M0 ${h * .48}H${w}`} stroke="#d9dce6" strokeWidth="4.5" opacity={lit ? 0.95 : 0.4} /><path d={`M-12 ${h + 9}H${w + 12}`} stroke="#eef2fb" strokeWidth="9" strokeLinecap="round" opacity={lit ? 1 : .7} />
  </g>;
}

export const House = memo(function House({ n, lit }: { n: number; lit: boolean }) {
  const s = n * 5 + 3, b = BRICK[s % BRICK.length], dormer = n % 4 === 2, door = DOOR[s % DOOR.length], flip = n % 2 === 0, H = HOUSE, top = 262 - (n % 3) * 9;
  const doorX = flip ? 26 : 146, winX = flip ? 114 : 24;
  return <g>
    {/* chimney and roof */}
    <path d={`M${flip ? 172 : 22} ${top - 52}h42v-62h-42z`} fill={b} stroke={K} strokeWidth="3" /><path d={`M${flip ? 168 : 18} ${top - 114}h50v-9h-50z`} fill="#e8eefb" /><path d={`M${flip ? 180 : 30} ${top - 123}v-20h12v20M${flip ? 196 : 46} ${top - 123}v-14h12v14`} fill="#8a4a35" stroke={K} strokeWidth="2.5" />
    {lit && <g className="chimney" fill="#c9d5f0"><circle cx={flip ? 186 : 36} cy={top - 150} r={8} /><circle cx={flip ? 192 : 42} cy={top - 168} r={11} /><circle cx={flip ? 186 : 38} cy={top - 190} r={14} /></g>}
    <path d={`M-2 ${top}L22 ${top - 78}H${H - 22}L${H + 2} ${top}Z`} fill="#28324f" stroke={K} strokeWidth="3" /><path d={`M20 ${top - 78}H${H - 20}l5 17q-14 12-26 2-13 15-31 2-18 12-34 0-17 14-35 1-18 13-33 0-19 12-33-1-12 8-18-4Z`} fill="#eef3ff" />
    {dormer && <g><path d={`M84 ${top - 6}V${top - 52}l34-26 34 26v46Z`} fill={b} stroke={K} strokeWidth="3" /><path d={`M76 ${top - 48}l42-34 42 34`} fill="none" stroke="#eef3ff" strokeWidth="10" strokeLinejoin="round" strokeLinecap="round" /><Window x={102} y={top - 46} w={32} h={34} lit={lit} /></g>}
    {/* front */}
    <rect x={0} y={top} width={H} height={GROUND - top} fill={b} stroke={K} strokeWidth="3" /><rect x={0} y={top} width={H} height={GROUND - top} fill="url(#brick)" /><rect y={top} width={H} height={10} fill="#141b33" /><path d={`M8 ${top + 5}H${H - 8}`} stroke="#fff" strokeWidth="3" opacity=".14" />
    {lit && <rect x={0} y={top} width={H} height={GROUND - top} fill="#ffb84d" opacity=".12" />}
    <Window x={34} y={top + 44} w={62} h={84} lit={lit} life={(s * 3) % 6} delay={.4} /><Window x={140} y={top + 44} w={62} h={84} lit={lit} life={(s * 5 + 2) % 6} delay={.8} />
    <path d={`M0 ${top + 164}H${H}`} stroke="#c7ccda" strokeWidth="7" opacity=".28" />
    <Window x={winX} y={452} w={98} h={104} lit={lit} life={(s + 2) % 6} />
    {/* door */}
    <rect x={doorX - 9} y={424} width={82} height={GROUND - 424} fill="#d9dce6" opacity={lit ? 1 : .5} /><rect x={doorX} y={434} width={64} height={32} fill={lit ? '#ffd986' : '#121d3b'} /><path d={`M${doorX} 466Q${doorX + 32} 434 ${doorX + 64} 466`} stroke="#d9dce6" strokeWidth="3" fill="none" opacity=".6" /><text x={doorX + 32} y={459} fontSize={22} fontWeight={800} textAnchor="middle" fill={lit ? K : '#dfe6f8'}>{n}</text>
    <rect x={doorX} y={472} width={64} height={GROUND - 484} fill={door} opacity={lit ? 1 : .62} stroke={K} strokeWidth="2.5" /><path d={`M${doorX + 9} 484h19v48h-19zM${doorX + 36} 484h19v48h-19zM${doorX + 9} 562h19v52h-19zM${doorX + 36} 562h19v52h-19z`} fill="#000" opacity=".2" /><rect x={doorX + 20} y={543} width={24} height={8} rx={3} fill="#e0b65a" /><circle cx={doorX + 56} cy={556} r={4} fill="#e0b65a" />
    {lit && <g transform={`translate(${doorX + 32} 512)`}><circle r={17} fill="none" stroke="#2f7a4f" strokeWidth="10" /><circle r={17} fill="none" stroke="#1d5234" strokeWidth="10" strokeDasharray="4 6" /><circle cx={-12} cy={-12} r={3} fill="#ff5a4d" /><circle cx={14} cy={-8} r={3} fill="#ff5a4d" /><circle cx={2} cy={17} r={3} fill="#ff5a4d" /></g>}
    <path d={`M${doorX - 14} ${GROUND}v-12h92v12z`} fill="#8e97ae" /><path d={`M${doorX - 14} ${GROUND - 13}h92`} stroke="#eef3ff" strokeWidth="6" strokeLinecap="round" />
    {lit && <><ellipse cx={winX + 49} cy={GROUND + 26} rx={84} ry={15} fill="#ffcf5c" opacity=".28" /><ellipse cx={doorX + 32} cy={GROUND + 18} rx={46} ry={10} fill="#ffcf5c" opacity=".32" /></>}
    <path d={`M${H - 5} ${top + 10}V${GROUND}`} stroke="#141b33" strokeWidth="6" />
  </g>;
});

/** Eyes at a dark window: somebody heard that. */
export function Peek({ n, late }: { n: number; late: number }) {
  const x = n % 2 === 0 ? 114 : 24;
  return <g transform={`translate(${x} 452)`} className="peek" style={{ animationDelay: `${late}s` }} pointerEvents="none"><rect width={98} height={104} fill="#e9b04c" opacity=".55" /><g transform="translate(49 52)"><path d="M-26 52V8Q-26-26 0-26T26 8V52Z" fill="#1c2440" /><g fill="#fff"><circle cx={-9} cy={-2} r={7} /><circle cx={9} cy={-2} r={7} /></g><g className="peekeyes" fill="#0a1228"><circle cx={-9} cy={-1} r={3.6} /><circle cx={9} cy={-1} r={3.6} /></g></g><path className="peekl" d="M0 0H50Q44 60 50 104H0Z" fill="#6a3b5c" stroke="#0a1228" strokeWidth="2" /><path className="peekr" d="M98 0H48Q54 60 48 104H98Z" fill="#6a3b5c" stroke="#0a1228" strokeWidth="2" /></g>;
}

export function VanArt({ livery = 'ink', upgrades = [] as string[] }: { livery?: string; upgrades?: string[] }) {
  const c = ({ ink: ['#223566', '#f5ea0a'], red: ['#b8322c', '#fff3d9'], teal: ['#1b7178', '#fff94a'], plum: ['#5d3b7d', '#ffd9ec'], white: ['#eef1f7', '#14203a'] } as Record<string, string[]>)[livery] ?? ['#223566', '#f5ea0a'];
  const has = (u: string) => upgrades.includes(u);
  return <g>
    <ellipse cx={160} cy={172} rx={176} ry={13} fill="#000" opacity=".35" />
    {has('ladder') && <g><path d="M22 6H238M22 18H238" stroke="#d3a13b" strokeWidth="6" /><path d="M50 6v12M82 6v12M114 6v12M146 6v12M178 6v12M210 6v12" stroke="#d3a13b" strokeWidth="5" /><path d="M60 18v12M200 18v12" stroke="#8e97ae" strokeWidth="6" /></g>}
    <path d="M6 40Q6 26 20 26H214Q236 26 250 46L276 84Q312 88 318 106V152H6Z" fill={c[0]} stroke={K} strokeWidth="4" strokeLinejoin="round" /><path d="M16 26H214q10 0 18 5" stroke="#eef3ff" strokeWidth="9" strokeLinecap="round" fill="none" />
    <path d="M212 42q12 0 22 14l18 28h-52V42Z" fill="#a9c4e8" stroke={K} strokeWidth="3.5" /><path d="M214 80l22-28" stroke="#fff" strokeWidth="5" opacity=".5" /><path d="M190 32V150M106 32V150" stroke={K} strokeWidth="2.5" opacity=".5" /><rect x={196} y={98} width={18} height={6} rx={3} fill={K} />
    <text x={98} y={76} textAnchor="middle" fontFamily="Sansita, sans-serif" fontStyle="italic" fontWeight={900} fontSize={29} fill={c[1]}>Watts &amp;</text><text x={98} y={104} textAnchor="middle" fontFamily="Sansita, sans-serif" fontStyle="italic" fontWeight={900} fontSize={29} fill={c[1]}>Daughter</text><text x={98} y={125} textAnchor="middle" fontWeight={700} fontSize={14.5} letterSpacing="2.4" fill={c[1]}>ELECTRICAL</text>
    <path d="M6 134H318" stroke={c[1]} strokeWidth="6" opacity=".9" />{has('fairy') && <g>{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={18 + i * 18} cy={34 + (i % 2) * 6} r={5} fill={['#ffd84a', '#ff6b6b', '#8fe3ff', '#fff'][i % 4]} className="twinkle" style={{ animationDelay: `${i * .13}s` }} />)}</g>}
    <rect x={304} y={106} width={15} height={18} rx={5} fill="#fff6c9" stroke={K} strokeWidth="2.5" /><rect x={4} y={104} width={9} height={24} rx={3} fill="#ff5a4d" />
    {has('radio') && <g><path d="M232 28V-6" stroke={K} strokeWidth="4" /><g className="steam"><path d="M250 2v-18l14-4v18" stroke="#fff" strokeWidth="4" fill="none" /></g></g>}{has('torch') && <path d="M320 110L400 82V150Z" fill="#fff6c9" opacity=".35" />}{has('dice') && <g transform="translate(236 54)"><rect x={-6} width={11} height={11} rx={2} fill="#fff" transform="rotate(12)" /><rect x={5} y={4} width={11} height={11} rx={2} fill="#fff" transform="rotate(-10)" /></g>}
    {[66, 262].map(x => <g key={x}><circle cx={x} cy={152} r={27} fill="#12172a" stroke={K} strokeWidth="3" /><circle cx={x} cy={152} r={12} fill="#c4ccdc" /><circle cx={x} cy={152} r={4} fill={K} /></g>)}
  </g>;
}
export const Yard = memo(function Yard({ lit, livery, upgrades }: { lit: boolean; livery: string; upgrades: string[] }) {
  return <g>
    <path d={`M30 ${GROUND}V330L170 262 310 330V${GROUND}Z`} fill="#3b4568" stroke={K} strokeWidth="4" /><path d="M20 338L170 262 320 338" fill="none" stroke="#eef3ff" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
    <rect x={62} y={420} width={216} height={GROUND - 420} fill={lit ? '#ffcf6e' : '#101934'} stroke={K} strokeWidth="4" />{lit ? <g><rect x={62} y={420} width={216} height={220} fill="url(#winlit)" /><path d="M78 560h184M96 560v78M244 560v78" stroke="#7a4a22" strokeWidth="11" /><path d="M170 420v48" stroke={K} strokeWidth="3" /><path d="M146 468h48l12 18h-72z" fill="#2b313c" /><circle cx={170} cy={492} r={11} fill="#fff" /><rect x={96} y={528} width={34} height={30} fill="#f5ea0a" stroke={K} strokeWidth="2.5" /><path d="M206 558v-26h28v26" fill="#c9372c" stroke={K} strokeWidth="2.5" /></g> : <g stroke="#26335c" strokeWidth="5">{[446, 472, 498, 524, 550, 576, 602].map(y => <path key={y} d={`M64 ${y}H276`} />)}</g>}
    <g transform="translate(170 382)"><rect x={-128} y={-29} width={256} height={56} rx={6} fill="#f5ea0a" stroke={K} strokeWidth="4" /><text y={-3} textAnchor="middle" fontFamily="Sansita, sans-serif" fontWeight={900} fontStyle="italic" fontSize={25} fill="#14203a">Watts &amp; Daughter</text><Text x={0} y={17} size={14.5} fill="#14203a">ELECTRICAL · EST. 1987</Text></g>
    <path d={`M330 ${GROUND}V540M362 ${GROUND}V540M394 ${GROUND}V540M426 ${GROUND}V540M458 ${GROUND}V540M490 ${GROUND}V540M326 560H506M326 610H506`} stroke="#2b3760" strokeWidth="9" strokeLinecap="round" /><path d="M326 552H506" stroke="#eef3ff" strokeWidth="5" strokeLinecap="round" />
    <g transform="translate(196 520) scale(.96)"><VanArt livery={livery} upgrades={upgrades} /></g>
  </g>;
});
export const Pub = memo(function Pub({ lit }: { lit: boolean }) {
  return <g>
    <path d="M60 236v-76h50v70M410 236v-88h50v88" fill="#4a2c36" stroke={K} strokeWidth="3" /><path d="M56 160h58M406 148h58" stroke="#eef3ff" strokeWidth="11" strokeLinecap="round" /><path d="M6 246L56 168H464L514 246Z" fill="#28324f" stroke={K} strokeWidth="3" /><path d="M52 168H468l12 20q-22 16-42 2-24 16-48 0-26 16-52 1-26 15-50 0-26 16-52 0-24 15-50 0-26 14-50-1-30 14-62-2-20 14-40 0Z" fill="#eef3ff" />
    <rect x={14} y={246} width={492} height={GROUND - 246} fill="#e3d9c4" opacity={lit ? 1 : .5} stroke={K} strokeWidth="3" /><path d={`M14 246H506M110 246V420M206 246V420M314 246V420M410 246V420M14 420H506M14 246l96 86M506 246l-96 86`} stroke="#2a1c22" strokeWidth="13" fill="none" />
    {[[40, 0], [134, 2], [336, 5], [430, 1]].map(([x, l], i) => <Window key={x} x={x} y={290} w={54} h={82} lit={lit} life={l} delay={i * .2} />)}
    <rect x={226} y={272} width={68} height={92} rx={4} fill={lit ? '#ffcf6e' : '#1b2546'} stroke="#2a1c22" strokeWidth="6" /><path d="M260 286v14M246 300h28l-5 38h-18z" fill={lit ? '#fff8d8' : '#3d4c80'} stroke="#2a1c22" strokeWidth="4" className={lit ? 'neon' : ''} />
    <rect x={14} y={424} width={492} height={46} fill="#1c5a3f" stroke={K} strokeWidth="3" opacity={lit ? 1 : .75} /><text x={260} y={458} textAnchor="middle" fontFamily="Sansita, sans-serif" fontWeight={900} fontStyle="italic" fontSize={34} fill={lit ? '#ffe28a' : '#a2ab8d'}>The Lamp &amp; Flag</text>
    <rect x={14} y={470} width={492} height={GROUND - 470} fill="#1c5a3f" opacity={lit ? .92 : .6} />{[[34, 5], [128, 0], [326, 3], [420, 5]].map(([x, l]) => <Window key={x} x={x} y={492} w={68} h={88} lit={lit} life={l} />)}
    <rect x={220} y={484} width={80} height={GROUND - 484} fill="#3a2026" stroke="#e3d9c4" strokeWidth="6" /><rect x={230} y={496} width={28} height={56} fill={lit ? '#ffd986' : '#121d3b'} /><rect x={262} y={496} width={28} height={56} fill={lit ? '#ffd986' : '#121d3b'} /><circle cx={268} cy={584} r={4} fill="#e0b65a" /><circle cx={252} cy={584} r={4} fill="#e0b65a" />
    <g transform="translate(506 300)"><path d="M0 0H56M0 20L40 0" stroke={K} strokeWidth="7" /><g className="swing"><path d="M14 0v14M46 0v14" stroke={K} strokeWidth="3" /><rect x={0} y={14} width={60} height={74} rx={5} fill="#c9372c" stroke={K} strokeWidth="4" /><path d="M30 28v8M20 36h20l-4 26H24z" fill="#ffe28a" stroke={K} strokeWidth="3" /><path d="M18 74h24" stroke="#fff" strokeWidth="5" /></g></g>
    {lit && <ellipse cx={260} cy={GROUND + 24} rx={230} ry={17} fill="#ffcf5c" opacity=".3" />}
  </g>;
});
export const Lamppost = ({ x, lit }: { x: number; lit: boolean }) => <g transform={`translate(${x} 0)`}><path d={`M0 ${GROUND + 22}V322`} stroke="#0c1328" strokeWidth="10" /><path d={`M-11 ${GROUND + 24}h22l-4-40h-14z`} fill="#0c1328" /><path d="M-17 322h34l-7-46h-20z" fill={lit ? '#ffe9a8' : '#23305a'} stroke="#0c1328" strokeWidth="5" /><path d="M-22 274h44L0 254Z" fill="#0c1328" /><path d="M-20 271q20-20 40 0" stroke="#eef3ff" strokeWidth="6" fill="none" strokeLinecap="round" />{lit && <><circle cy={300} r={130} fill="url(#glow)" opacity=".6" /><ellipse cy={GROUND + 34} rx={110} ry={17} fill="#ffcf5c" opacity=".22" /></>}</g>;

export const LIGHTS = ['#ffd84a', '#ff5f57', '#ffffff', '#6fd3ff', '#7be08a'];
/** Lampposts stand on the party walls, never in front of a door. */
export const POSTS = [56, 560, 1032, 1504, 1976, 2448, 2920, 3392, 3632, 4166];
const SPANS = POSTS.slice(1).map((x, i) => ({ x0: POSTS[i], x1: x, n: Math.round((x - POSTS[i]) / 40) }));
export const BULBS = SPANS.reduce((a, s) => a + s.n, 0);
/** Christmas lights slung between posts. `on` = how many bulbs along the whole street are lit. */
export const Garland = memo(function Garland({ on }: { on: number }) {
  let k = -1; const y = 262;
  return <g>{SPANS.map(({ x0, x1, n }) => { const d = (x1 - x0) * 0.25; return <g key={x0}><path d={`M${x0} ${y}Q${(x0 + x1) / 2} ${y + d} ${x1} ${y}`} fill="none" stroke="#0c1328" strokeWidth="4" />{Array.from({ length: n }, (_, i) => { k++; const t = (i + .5) / n, lit = k < on, c = LIGHTS[k % LIGHTS.length]; return <g key={i} transform={`translate(${x0 + (x1 - x0) * t} ${y + d * 2 * t * (1 - t)})`}>{lit && <circle r={25} fill={c} opacity=".3" className="twinkle" style={{ animationDelay: `${(k % 7) * .16}s` }} />}<path d="M-3 0h6v6h-6z" fill="#0c1328" /><path d="M0 4q9 8 0 21-9-13 0-21Z" fill={lit ? c : '#33406b'} stroke="#0c1328" strokeWidth="1.5" /></g>; })}</g>; })}</g>;
});

export function Ground() {
  return <g><rect x={-200} y={GROUND} width={WORLD_W + 400} height={36} fill="#c5cfe6" /><path d={`M-200 ${GROUND + 3}H${WORLD_W + 200}`} stroke="#fff" strokeWidth="8" /><rect x={-200} y={GROUND + 34} width={WORLD_W + 400} height={11} fill="#6d789a" /><rect x={-200} y={GROUND + 44} width={WORLD_W + 400} height={500} fill="#1a2547" />
    <g stroke="#0f1833" strokeWidth="3" opacity=".8">{[60, 80, 102, 128].map((d, r) => <path key={d} d={`M-200 ${GROUND + d}H${WORLD_W + 200}`} strokeDasharray={`${34 + r * 8} 6`} strokeDashoffset={r * 17} />)}</g>
    <g fill="#e8eefb" opacity=".55">{Array.from({ length: 26 }, (_, i) => <ellipse key={i} cx={i * 167 + 30} cy={GROUND + 62 + (i * 37) % 76} rx={40 + (i * 13) % 50} ry={5} />)}</g></g>;
}
export function StreetDefs() { return <defs><linearGradient id="winlit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1bd" /><stop offset=".6" stopColor="#ffd06a" /><stop offset="1" stopColor="#f4a63c" /></linearGradient></defs>; }

export function Sky() {
  return <div className="sky" aria-hidden="true"><svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><rect width="1600" height="900" fill="url(#night)" />{Array.from({ length: 70 }, (_, i) => <circle key={i} cx={(i * 379) % 1600} cy={(i * 173) % 430} r={i % 9 === 0 ? 2.8 : 1.5} fill="#fff" opacity={.35 + (i % 5) * .13} className={i % 6 === 0 ? 'twinkle' : ''} style={{ animationDelay: `${i * .1}s` }} />)}
    <g transform="translate(1210 170)"><circle r={120} fill="#fff" opacity=".07" /><circle r={56} fill="#f3f5ff" /><circle cx={-16} cy={-12} r={10} fill="#d7dcf0" /><circle cx={18} cy={16} r={14} fill="#d7dcf0" /><circle cx={22} cy={-20} r={6} fill="#d7dcf0" /></g></svg></div>;
}
export function FarRoofs({ x }: { x: number }) { return <g transform={`translate(${x} 0)`} fill="#1c2c59">{Array.from({ length: 30 }, (_, i) => { const w = 150, h = 250 + (i * 47) % 90, px = i * w - 300; return <path key={i} d={`M${px} 700V${h + 60}L${px + w / 2} ${h}L${px + w} ${h + 60}V700Z M${px + 100} ${h + 30}v-58h20v70z`} />; })}{Array.from({ length: 16 }, (_, i) => <rect key={i} x={i * 281 + 20} y={360 + (i * 29) % 40} width="14" height="18" fill="#ffd06a" opacity=".5" />)}</g>; }
export function Snow({ n = 46 }: { n?: number }) { return <div className="snow" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} style={{ left: `${(i * 61.8) % 100}%`, animationDuration: `${7 + (i * 7) % 9}s`, animationDelay: `${-(i * 1.7) % 15}s`, width: 3 + (i % 4) * 1.6, height: 3 + (i % 4) * 1.6, opacity: .4 + (i % 5) * .12 }} />)}</div>; }
