import { memo, useMemo } from 'react';
import type { Character, Mood } from '../../shared/types';
import { hash, parseLook, type Look } from './look';

const K = '#1b2233', S = { stroke: K, strokeWidth: 3.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const shade = (hex: string, f: number) => { const n = parseInt(hex.slice(1), 16), c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f))); return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`; };

function HairBack({ l }: { l: Look }) {
  const f = l.hair; if (l.hat === 'hijab' || l.hat === 'headwrap' || l.hat === 'turban') return null;
  switch (l.hairStyle) {
    case 'afro': return <path d="M100 22c-44 0-66 30-62 64 2 26 18 40 30 42h64c12-2 28-16 30-42 4-34-18-64-62-64Z" fill={f} {...S} />;
    case 'curly': return <path d="M100 32c-20-9-36 2-40 14-16 4-20 20-14 31-10 12-5 28 6 34 0 14 10 20 20 19h56c10 1 20-5 20-19 11-6 16-22 6-34 6-11 2-27-14-31-4-12-20-23-40-14Z" fill={f} {...S} />;
    case 'long': return <path d="M100 36c-38 0-52 26-52 58 0 34-6 52-10 66h124c-4-14-10-32-10-66 0-32-14-58-52-58Z" fill={f} {...S} />;
    case 'bob': return <path d="M100 34c-38 0-54 24-54 54v44q18 10 30-2h48q12 12 30 2V88c0-30-16-54-54-54Z" fill={f} {...S} />;
    case 'braids': return <><path d="M100 36c-36 0-52 24-52 52l-4 74q7 6 13 0l5-50h76l5 50q6 6 13 0l-4-74c0-28-16-52-52-52Z" fill={f} {...S} /><path d="M50 108l-3 46M150 108l3 46" stroke="#fff" strokeWidth="2.5" strokeDasharray="2 8" opacity=".35" /></>;
    case 'ponytail': return <path d="M138 62q38-8 34 34t-14 48q-16-22-26-54Z" fill={f} {...S} />;
    case 'bun': return <circle cx={100} cy={26} r={19} fill={f} {...S} />;
    case 'curlybun': return <path d="M100 2c-12-4-21 4-21 12-9 4-10 16-2 21 1 10 13 13 23 11 10 2 22-1 23-11 8-5 7-17-2-21 0-8-9-16-21-12Z" fill={f} {...S} />;
    default: return null;
  }
}
function HairFront({ l }: { l: Look }) {
  const f = l.hair; if (l.hat === 'hijab' || l.hat === 'headwrap' || l.hat === 'turban' || l.hairStyle === 'bald') return null;
  const streak = l.streak && <g stroke={l.streak} strokeWidth="5.5" fill="none" strokeLinecap="round"><path d="M88 41q-19 5-27 25" /><path d="M112 39q18 4 26 20" />{l.hairStyle === 'curlybun' && <><path d="M91 14q-5 8 0 17" /><path d="M108 12q6 9 2 18" /></>}</g>;
  switch (l.hairStyle) {
    case 'afro': return <path d="M54 84q2-34 46-36 44 2 46 36-12-22-46-22T54 84Z" fill={f} {...S} />;
    case 'curly': case 'curlybun': return <><path d="M52 90c-6-30 12-54 48-55 36 1 54 25 48 55-5-6-6-12-8-20-7 2-12-1-14-7-7 5-14 4-18-2-7 5-16 5-20 0-5 6-13 6-18 1-3 6-7 7-10 7-2 8-3 15-8 21Z" fill={f} {...S} />{streak}</>;
    case 'bob': case 'long': case 'braids': return <><path d="M50 98q-4-60 50-60t50 60q-6-30-28-38-36 12-60 4-9 10-12 34Z" fill={f} {...S} />{streak}</>;
    case 'spiky': return <path d="M50 88l-6-22 14 3-4-22 17 9 3-21 15 14 10-18 10 18 16-13 2 21 17-8-5 22 15-3-6 20q-6-20-20-26-28 10-60 0-14 8-18 26Z" fill={f} {...S} />;
    case 'quiff': return <><path d="M50 88q-4-44 30-52 44-14 66 14 6 18 4 38-6-20-16-26-40 4-66-2-14 8-18 28Z" fill={f} {...S} />{streak}</>;
    case 'receding': return <><path d="M51 100q-6-20 2-36 6 4 7 14-4 10-4 22Z" fill={f} {...S} /><path d="M149 100q6-20-2-36-6 4-7 14 4 10 4 22Z" fill={f} {...S} /></>;
    default: return <><path d="M50 92q-6-56 50-56t50 56q-4-20-12-28-38 6-76 0-8 8-12 28Z" fill={f} {...S} />{streak}</>;
  }
}
function Hat({ l }: { l: Look }) {
  const c = l.hatColour, d = shade(c, 0.72);
  switch (l.hat) {
    case 'headwrap': return <><path d="M46 74Q42 12 104 14q58 2 50 60-24-16-54-15T46 74Z" fill={c} {...S} /><path d="M112 22q8-24 32-16 12 12-4 24-16 6-28-8Z" fill={c} {...S} /><path d="M54 58q36-24 92-10M58 40q30-18 66-12M118 22q12-6 20-4" stroke={d} strokeWidth="5" fill="none" strokeLinecap="round" /><g fill="#fff3a8">{[[70, 54], [92, 40], [116, 46], [136, 58], [134, 16]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={4} />)}</g></>;
    case 'hijab': return <path d="M100 26C56 26 42 58 44 96c2 40-6 58-14 74h140c-8-16-16-34-14-74 2-38-12-70-56-70Zm0 26c30 0 42 18 42 42s-14 48-42 48-42-24-42-48 12-42 42-42Z" fill={c} fillRule="evenodd" {...S} />;
    case 'turban': return <><path d="M44 78Q36 18 100 18t56 60Q130 52 100 50T44 78Z" fill={c} {...S} /><path d="M50 62q30-34 84-32M64 34q38 0 82 34M100 20l0 30" stroke={d} strokeWidth="4" fill="none" /></>;
    case 'flatcap': return <><path d="M46 68Q48 30 100 28t56 38l14 8q-6 8-20 4-50-16-104-4-6-2 0-6Z" fill={c} {...S} /><path d="M60 52q40-16 84 2" stroke={d} strokeWidth="4" fill="none" /></>;
    case 'beanie': return <><circle cx={100} cy={18} r={12} fill="#f4f5f7" {...S} /><path d="M48 74Q44 24 100 24t52 50Z" fill={c} {...S} /><rect x={42} y={62} width={116} height={21} rx={9} fill={d} {...S} /></>;
    case 'santa': return <><path d="M50 66Q54 14 108 18q42 6 52 56-20-22-36-22Z" fill="#c9372c" {...S} /><circle cx={160} cy={80} r={12} fill="#fff" {...S} /><rect x={44} y={56} width={112} height={20} rx={10} fill="#fff" {...S} /></>;
    case 'hardhat': return <><path d="M50 66q0-44 50-44t50 44Z" fill="#f0d020" {...S} /><rect x={40} y={60} width={120} height={12} rx={6} fill="#f0d020" {...S} /><path d="M92 22v42M108 22v42" stroke="#a88f00" strokeWidth="3" /></>;
    case 'cap': return <><path d="M50 70Q48 28 100 28t50 42Z" fill={c} {...S} /><path d="M92 62h72q8 10-6 13H92Z" fill={d} {...S} /></>;
    case 'headband': return <path d="M51 68q49-26 98 0v12q-49-24-98 0Z" fill={c} {...S} />;
    case 'crown': return <path d="M52 62l-4-34 20 14 14-22 18 20 18-20 14 22 20-14-4 34q-48-12-96 0Z" fill={c} {...S} />;
    case 'rollers': return <g fill={c}>{[[62, 48], [82, 34], [104, 30], [126, 36], [142, 52]].map(([x, y]) => <rect key={x} x={x - 10} y={y - 9} width={22} height={18} rx={8} {...S} />)}</g>;
    default: return null;
  }
}
function Clothes({ l }: { l: Look }) {
  const c = l.topColour, d = shade(c, 0.72), body = 'M22 204q2-46 46-54l32-8 32 8q44 8 46 54Z';
  return <>
    <path d={body} fill={l.top === 'cardigan' || l.top === 'gown' || l.top === 'coat' ? '#f4f5f7' : l.top === 'dungarees' ? '#f0d9b8' : l.top === 'suit' ? '#f4f5f7' : l.top === 'collar' ? '#2a2d36' : c} {...S} />
    {(l.top === 'cardigan' || l.top === 'coat' || l.top === 'gown' || l.top === 'suit') && <><path d="M22 204q2-46 46-54l10-3 18 57Z" fill={c} {...S} /><path d="M178 204q-2-46-46-54l-10-3-18 57Z" fill={c} {...S} />{l.top === 'cardigan' && <g stroke={d} strokeWidth="4" strokeLinecap="round"><path d="M40 176l4 28M56 166l6 38M160 176l-4 28M144 166l-6 38" /></g>}{l.top === 'cardigan' && [178, 194].map(y => <circle key={y} cx={92} cy={y} r={3.5} fill="#fff3a8" stroke={K} strokeWidth="1.5" />)}{l.top !== 'cardigan' && <path d="M78 147l-14 22 24 12M122 147l14 22-24 12" fill={d} {...S} />}</>}
    {l.top === 'dungarees' && <><path d="M58 204v-34h84v34Z" fill={c} {...S} /><path d="M60 172L56 152M140 172l4-20" stroke={c} strokeWidth="13" /><circle cx={64} cy={176} r={5} fill="#d9a63a" {...S} strokeWidth={2} /><circle cx={136} cy={176} r={5} fill="#d9a63a" {...S} strokeWidth={2} /></>}
    {l.top === 'collar' && <path d="M82 144h36v14H82Z" fill="#fff" {...S} />}
    {(l.top === 'polo' || l.top === 'shirt' || l.top === 'scrubs') && <><path d="M76 146l24 26-22 10-14-26Z" fill={l.top === 'scrubs' ? d : c} {...S} /><path d="M124 146l-24 26 22 10 14-26Z" fill={l.top === 'scrubs' ? d : c} {...S} /></>}
    {l.top === 'jumper' && <><rect x={74} y={138} width={52} height={18} rx={9} fill={d} {...S} /><path d="M34 184h132" stroke={d} strokeWidth="6" strokeDasharray="8 8" /></>}
    {l.top === 'hoodie' && <><path d="M62 150q38 34 76 0-4 34-38 34t-38-34Z" fill={d} {...S} /><path d="M88 176v18M112 176v18" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></>}
    {l.apron && <><path d="M66 204v-32h68v32Z" fill={l.apron} {...S} /><path d="M70 172l12-26M130 172l-12-26" stroke={l.apron} strokeWidth="7" /></>}
    {l.gilet && <><path d="M22 204q2-44 42-53l20 53Z" fill="#f5ea0a" {...S} /><path d="M178 204q-2-44-42-53l-20 53Z" fill="#f5ea0a" {...S} /><path d="M34 184l42-8M166 184l-42-8" stroke="#cfd6e0" strokeWidth="9" /></>}
    {l.tie && <path d="M93 154h14l-3 10 7 34-11 8-11-8 7-34Z" fill={l.tie} {...S} />}
    {l.scarf && <><path d="M64 146q36 26 72 0l4 16q-40 26-80 0Z" fill={l.scarf} {...S} /><path d="M118 164l18 38h-22l-10-32Z" fill={l.scarf} {...S} /></>}
  </>;
}
const BROW: Record<Mood, [string, string]> = { happy: ['M68 80q9-8 19-3', 'M113 77q10-5 19 3'], thinking: ['M68 82q9-4 19-1', 'M113 70q10-7 19 0'], worried: ['M67 84q8-10 20-12', 'M113 72q12 2 20 12'], proud: ['M68 76q9-8 19-4', 'M113 72q10-4 19 4'], shocked: ['M68 68q9-9 19-5', 'M113 63q10-4 19 5'], cheeky: ['M68 82q9-4 19 0', 'M113 68q11-8 20 2'] };
const MOUTH: Record<Mood, React.ReactNode> = {
  happy: <path d="M80 118q20 18 40 0-4 21-20 21t-20-21Z" fill="#7a2230" {...S} />, thinking: <path d="M86 126q12-6 26-1" fill="none" {...S} />, worried: <path d="M84 128q16-12 32 0" fill="none" {...S} />,
  proud: <path d="M79 119q21 17 42 0" fill="none" {...S} />, shocked: <ellipse cx={100} cy={126} rx={10} ry={13} fill="#7a2230" {...S} />, cheeky: <path d="M82 121q22 14 38-4" fill="none" {...S} />,
};
function Face({ l, mood }: { l: Look; mood: Mood }) {
  const eye = (x: number) => mood === 'proud' ? <path d={`M${x - 8} 94q8-9 16 0`} fill="none" {...S} /> : mood === 'cheeky' && x > 100 ? <path d={`M${x - 8} 93q8 5 16-1`} fill="none" {...S} /> : <><ellipse cx={x} cy={94} rx={mood === 'shocked' ? 9 : 7.5} ry={mood === 'shocked' ? 11 : 8.5} fill="#fff" stroke={K} strokeWidth="2.5" /><circle cx={x + (mood === 'thinking' ? 2.5 : 0)} cy={mood === 'thinking' ? 90.5 : 95} r={mood === 'shocked' ? 3.6 : 4.8} fill={K} /><circle cx={x + 2} cy={92} r={1.6} fill="#fff" /></>;
  const deep = l.skin === '#74472c' || l.skin === '#5b3622';
  return <>
    {l.beard === 'full' && <path d="M52 96q-2 58 48 60 50-2 48-60-7 18-20 20-28-10-56 0-13-2-20-20Z" fill={l.hair} {...S} />}{l.beard === 'stubble' && <path d="M56 108q4 38 44 40 40-2 44-40-10 12-44 10t-44-10Z" fill={l.hair} opacity=".28" />}{l.beard === 'goatee' && <path d="M84 134q16 6 32 0-2 20-16 20t-16-20Z" fill={l.hair} {...S} />}
    <ellipse cx={66} cy={110} rx={9} ry={6} fill={deep ? '#b5523d' : '#ef7f6a'} opacity=".38" /><ellipse cx={134} cy={110} rx={9} ry={6} fill={deep ? '#b5523d' : '#ef7f6a'} opacity=".38" />
    {l.props.has('freckles') && <g fill={l.skinShade}>{[[64, 106], [70, 111], [76, 106], [124, 106], [130, 111], [136, 106]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={1.9} />)}</g>}
    {l.age === 'old' && <path d="M58 100q-5 3-6 7M142 100q5 3 6 7M80 58q20-5 40 0M84 65q16-3 32 0" stroke={l.skinShade} strokeWidth="2.6" fill="none" strokeLinecap="round" />}
    {l.lines && l.age !== 'old' && <path d="M62 101q-5 2-7 5M138 101q5 2 7 5M74 107q5 3 10 1M116 108q5 2 10-1" stroke={l.skinShade} strokeWidth="2.6" fill="none" strokeLinecap="round" />}
    {eye(78)}{eye(122)}<path d={BROW[mood][0]} fill="none" {...S} strokeWidth={5} stroke={l.age === 'old' ? '#8d95a3' : K} /><path d={BROW[mood][1]} fill="none" {...S} strokeWidth={5} stroke={l.age === 'old' ? '#8d95a3' : K} />
    <path d="M99 96q-9 14 3 15" fill="none" stroke={l.skinShade} strokeWidth="4" strokeLinecap="round" />{MOUTH[mood]}
    {l.beard && l.beard !== 'stubble' && l.beard !== 'goatee' && <path d="M74 118q10-14 26-7 16-7 26 7-14 5-26-1-12 6-26 1Z" fill={l.hair} {...S} />}
    {l.glasses && !l.cord && <g fill="rgba(255,255,255,.22)" stroke={K} strokeWidth="4">{l.glasses === 'round' ? <><circle cx={78} cy={95} r={19} /><circle cx={122} cy={95} r={19} /></> : l.glasses === 'half' ? <><path d="M62 98h32q0 17-16 17t-16-17ZM106 98h32q0 17-16 17t-16-17Z" /></> : <><rect x={60} y={82} width={36} height={26} rx={7} /><rect x={104} y={82} width={36} height={26} rx={7} /></>}<path d="M96 95q4-4 8 0" fill="none" /></g>}
  </>;
}
const BG = ['#b9c6dd', '#f3d9cc', '#d9d0ea', '#cfe0dd', '#f1e6b4'];
export const Portrait = memo(function Portrait({ who, mood = 'happy', bg = true }: { who: Pick<Character, 'id' | 'name' | 'look'>; mood?: Mood; bg?: boolean }) {
  const l = useMemo(() => parseLook(who.look, who.id), [who.look, who.id]);
  const kid = l.age === 'kid';
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={`${who.name}, ${mood}`} width="100%" height="100%" style={{ display: 'block' }}>
      {bg && <rect width="200" height="200" fill={BG[hash(who.id) % BG.length]} />}
      <g transform={kid ? 'translate(18 36) scale(.82)' : 'translate(0 2)'}>
        <HairBack l={l} /><path d="M84 126h32v26q-16 14-32 0Z" fill={l.skinShade} {...S} /><Clothes l={l} />
        {l.cord && <><path d="M70 146q-4 40 30 42t30-42" fill="none" stroke="#d9a63a" strokeWidth="3" /><g fill="rgba(255,255,255,.6)" stroke={K} strokeWidth="3"><circle cx={90} cy={188} r={8} /><circle cx={110} cy={188} r={8} /></g></>}
        {l.props.has('necklace') && <path d="M74 150q26 26 52 0" fill="none" stroke="#fff3a8" strokeWidth="7" strokeDasharray="1 9" strokeLinecap="round" />}{l.props.has('lanyard') && <><path d="M78 148l22 40 22-40" fill="none" stroke="#c9372c" strokeWidth="4" /><rect x={88} y={184} width={24} height={16} rx={3} fill="#fff" {...S} strokeWidth={2} /></>}{l.props.has('towel') && <path d="M54 152q46 22 92 0l6 14q-52 24-104 0Z" fill="#fff" {...S} />}{l.props.has('tinsel') && <path d="M60 152q40 28 80 0" fill="none" stroke="#e7c64a" strokeWidth="12" strokeDasharray="3 4" />}
        {l.hat !== 'hijab' && <><circle cx={50} cy={98} r={10} fill={l.skin} {...S} /><circle cx={150} cy={98} r={10} fill={l.skin} {...S} /></>}
        <path d="M100 40c-34 0-50 22-50 52 0 34 22 56 50 56s50-22 50-56c0-30-16-52-50-52Z" fill={l.skin} {...S} /><path d="M58 112q10 32 42 33 18 0 30-10-34 2-48-12T58 84Z" fill={l.skinShade} opacity=".32" />
        <Face l={l} mood={mood} /><HairFront l={l} /><Hat l={l} />
        {l.props.has('earrings') && <><circle cx={49} cy={114} r={6} fill="none" stroke="#d9a63a" strokeWidth="4" /><circle cx={151} cy={114} r={6} fill="none" stroke="#d9a63a" strokeWidth="4" /></>}
        {l.props.has('headphones') && <><path d="M44 92Q40 26 100 26t56 66" fill="none" stroke={K} strokeWidth="9" /><rect x={34} y={82} width={20} height={34} rx={9} fill="#c9372c" {...S} /><rect x={146} y={82} width={20} height={34} rx={9} fill="#c9372c" {...S} /></>}
        {l.props.has('pencil') && <g transform="rotate(-24 150 78)"><rect x={128} y={73} width={48} height={8} rx={1} fill="#ea7b2c" stroke={K} strokeWidth="2.5" /><path d="M176 73l11 4-11 4Z" fill="#f0d9b8" stroke={K} strokeWidth="2.5" /></g>}
        {l.props.has('mug') && <g transform="translate(142 160)"><path d="M28 8q18 0 14 14T26 32" fill="none" {...S} strokeWidth={6} /><path d="M0 0H30V36q0 6-6 6H6q-6 0-6-6Z" fill="#fff" {...S} /><g className="steam" stroke="#fff" strokeWidth="4" fill="none"><path d="M10-6q-5-7 0-14t0-14" /></g></g>}{l.props.has('flask') && <g transform="translate(146 146)"><rect y={6} width={26} height={52} rx={5} fill="#c9372c" {...S} /><path d="M0 20H26M0 34H26M9 6V58M18 6V58" stroke="#22325a" strokeWidth="3" /><rect x={3} y={-6} width={20} height={14} rx={4} fill="#d7dce4" {...S} /></g>}{l.props.has('phone') && <g transform="translate(150 150) rotate(12)"><rect width={26} height={46} rx={5} fill={K} /><rect x={3} y={5} width={20} height={32} fill="#8fd0ff" /></g>}
        {l.props.has('cat') && <g transform="translate(18 148)"><path d="M4 52V22L0 4l13 8q9-3 18 0L44 4l-4 18v30Z" fill="#e39a4a" {...S} /><circle cx={15} cy={24} r={2.8} fill={K} /><circle cx={29} cy={24} r={2.8} fill={K} /><path d="M19 31h6l-3 3Z" fill={K} /></g>}{l.props.has('dog') && <g transform="translate(14 146)"><path d="M6 54V20q0-14 18-14t18 14v34Z" fill="#f4f5f7" {...S} /><path d="M6 12Q-4 16 0 34l8-6ZM42 12q10 4 6 22l-8-6Z" fill="#7a4e30" {...S} /><circle cx={17} cy={24} r={2.8} fill={K} /><circle cx={31} cy={24} r={2.8} fill={K} /><ellipse cx={24} cy={33} rx={5} ry={4} fill={K} /></g>}{l.props.has('baby') && <g transform="translate(140 148)"><circle cx={20} cy={20} r={18} fill={l.skin} {...S} /><path d="M0 50q2-16 20-14t22 14Z" fill="#f0d020" {...S} /><circle cx={14} cy={20} r={2.4} fill={K} /><circle cx={26} cy={20} r={2.4} fill={K} /><path d="M15 27q5 4 10 0" fill="none" stroke={K} strokeWidth="2.5" /></g>}
      </g>
    </svg>
  );
});
