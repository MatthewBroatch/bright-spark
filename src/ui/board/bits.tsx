/** Shared materials and small parts for everything drawn in the game. */
import type { WireColour } from '../../shared/types';

export const WIRE: Record<WireColour, { base: string; dark: string; stripe?: string; letters: string; name: string; dash?: string }> = {
  'brown': { base: '#8a4a22', dark: '#44210c', letters: 'Br', name: 'brown', dash: '10 8' },
  'blue': { base: '#2a78d6', dark: '#12386b', letters: 'Bl', name: 'blue', dash: '1 9' },
  'green-yellow': { base: '#2f9e44', dark: '#14491f', stripe: '#ffe14a', letters: 'G/Y', name: 'green and yellow' },
  'bare': { base: '#d08a4e', dark: '#6b3d1a', letters: 'Cu', name: 'bare copper' },
  'black': { base: '#2b2d33', dark: '#0b0c0f', letters: 'Bk', name: 'black', dash: '16 6' },
  'grey': { base: '#9ba1ab', dark: '#4c515a', letters: 'Gy', name: 'grey', dash: '3 5' },
  'old-red': { base: '#c8202f', dark: '#5f0b13', letters: 'Rd', name: 'old red', dash: '10 8' },
  'old-black': { base: '#26272b', dark: '#08090b', letters: 'Bk', name: 'old black', dash: '16 6' },
  'bench-red': { base: '#e03131', dark: '#6d1010', letters: 'Rd', name: 'red', dash: '10 8' },
  'bench-black': { base: '#2b2d33', dark: '#08090b', letters: 'Bk', name: 'black', dash: '16 6' },
};
export const coreWidth = (csa: number) => ({ 0.75: 9, 1: 9.5, 1.5: 11, 2.5: 12.5, 4: 14, 6: 15.5, 10: 17, 16: 19, 25: 21 } as Record<number, number>)[csa] ?? 11;
export const sheathWidth = (csa: number) => ({ 0.75: 18, 1: 21, 1.5: 24, 2.5: 27, 4: 30, 6: 33, 10: 37, 16: 41, 25: 45 } as Record<number, number>)[csa] ?? 24;

/** One hidden SVG holds every gradient, so any drawing on any screen can use them. */
export function Defs() {
  const g = (id: string, stops: Array<[number, string, number?]>, x2 = 0, y2 = 1) => (
    <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>{stops.map(([o, c, a], i) => <stop key={i} offset={o} stopColor={c} stopOpacity={a ?? 1} />)}</linearGradient>
  );
  const r = (id: string, stops: Array<[number, string, number?]>, cx = '50%', cy = '50%') => (
    <radialGradient id={id} cx={cx} cy={cy}>{stops.map(([o, c, a], i) => <stop key={i} offset={o} stopColor={c} stopOpacity={a ?? 1} />)}</radialGradient>
  );
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        {g('ivory', [[0, '#fffdf8'], [0.5, '#f4f0e6'], [1, '#d9d3c4']])}
        {g('ivoryDown', [[0, '#cfc8b8'], [0.35, '#efeade'], [1, '#fffdf7']])}
        {g('white', [[0, '#ffffff'], [1, '#d5d9e0']])}
        {g('steel', [[0, '#c9ced6'], [0.5, '#9aa1ac'], [1, '#737a86']])}
        {g('steelDark', [[0, '#4a515e'], [1, '#2c323d']])}
        {g('boxIn', [[0, '#2b313c'], [1, '#414957']])}
        {g('brass', [[0, '#ffe9ad'], [0.4, '#e0b65a'], [1, '#8f6724']])}
        {g('copper', [[0, '#f5bd8a'], [0.5, '#c97b41'], [1, '#7c431c']], 1, 0)}
        {g('copperV', [[0, '#f5bd8a'], [0.5, '#c97b41'], [1, '#7c431c']])}
        {g('black', [[0, '#4a4e58'], [0.5, '#2a2d34'], [1, '#16181d']])}
        {g('red', [[0, '#ff6a55'], [0.5, '#e0362a'], [1, '#9c1a14']])}
        {g('wood', [[0, '#d9a066'], [1, '#a96c37']])}
        {g('metalCase', [[0, '#f6f7f9'], [0.5, '#dfe3e8'], [1, '#b6bcc6']])}
        {g('glass', [[0, '#ffffff', 0.75], [0.5, '#dbe8f2', 0.35], [1, '#a9bccb', 0.6]])}
        {g('hivis', [[0, '#fffb7a'], [1, '#e9dc00']])}
        {g('night', [[0, '#070d1f'], [0.55, '#14254d'], [1, '#33477a']])}
        {r('glow', [[0, '#fffbe0', 0.95], [0.18, '#ffe99a', 0.75], [0.5, '#ffcf5c', 0.24], [1, '#ffb52e', 0]])}
        {r('glowHot', [[0, '#ffffff', 1], [0.3, '#ffd27a', 0.7], [1, '#ff6a00', 0]])}
        {r('flash', [[0, '#ffffff', 1], [0.25, '#e9f6ff', 0.95], [0.6, '#8fd0ff', 0.4], [1, '#5ab0ff', 0]])}
        {r('bulbOn', [[0, '#ffffff'], [0.6, '#fff3b8'], [1, '#ffd65e']], '50%', '55%')}
        {r('bulbOff', [[0, '#fbfdff', 0.85], [0.7, '#dfe7ee', 0.7], [1, '#a7b4c0', 0.85]], '40%', '35%')}
        {r('heat', [[0, '#ffdf9a'], [0.5, '#ff7a2a'], [1, '#b3260c']])}
        <pattern id="stipple" width="46" height="46" patternUnits="userSpaceOnUse">
          <circle cx="8" cy="11" r="1.6" fill="#fff" opacity=".22" /><circle cx="31" cy="6" r="1.1" fill="#7b4635" opacity=".16" />
          <circle cx="20" cy="29" r="1.5" fill="#7b4635" opacity=".12" /><circle cx="39" cy="37" r="1.9" fill="#fff" opacity=".18" /><path d="M2 40q5-3 9 0" stroke="#fff" strokeWidth="1" opacity=".2" fill="none" />
        </pattern>
        <pattern id="brick" width="44" height="24" patternUnits="userSpaceOnUse">
          <rect width="44" height="24" fill="#000" opacity="0" /><path d="M0 12H44M0 0H44M11 0V12M33 12V24" stroke="#0a0f1e" strokeWidth="1.6" opacity=".38" />
          <rect x="13" y="2" width="18" height="8" fill="#fff" opacity=".04" />
        </pattern>
        <pattern id="tiles" width="70" height="70" patternUnits="userSpaceOnUse"><rect width="70" height="70" fill="#e6edf0" /><path d="M0 0H70M0 0V70" stroke="#b9c6cc" strokeWidth="3" /><rect x="6" y="6" width="30" height="8" rx="4" fill="#fff" opacity=".6" /></pattern>
        <clipPath id="barrel"><rect x={-30} y={-12} width={60} height={64} /></clipPath>
        <pattern id="hazardStripe" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="24" height="24" fill="#f7ec13" /><rect width="12" height="24" fill="#14203a" /></pattern>
        <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7" /></filter>
        <filter id="soft3" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3" /></filter>
      </defs>
    </svg>
  );
}

export function Shadow({ x, y, w, h, r = 14, d = 9 }: { x: number; y: number; w: number; h: number; r?: number; d?: number }) {
  return <><rect x={x + d * 0.5} y={y + d} width={w} height={h} rx={r} fill="#5b2f22" opacity=".28" /><rect x={x + 1} y={y + 3} width={w} height={h} rx={r} fill="#3b1c13" opacity=".3" /></>;
}
/** Moulded ivory faceplate with a soft sheen. */
export function Plate({ x, y, w, h, r = 13, fill = 'url(#ivory)' }: { x: number; y: number; w: number; h: number; r?: number; fill?: string }) {
  return <><rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke="#a89f8c" strokeWidth="1.5" /><rect x={x + 4} y={y + 4} width={w - 8} height={h - 8} rx={r - 3} fill="none" stroke="#fff" strokeWidth="2.5" opacity=".8" /><path d={`M${x + 12} ${y + h - 5}H${x + w - 12}`} stroke="#b9b09c" strokeWidth="2" strokeLinecap="round" opacity=".6" /></>;
}
/** Galvanised back box with the front off. */
export function BackBox({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return <><Shadow x={x} y={y} w={w} h={h} r={10} /><rect x={x} y={y} width={w} height={h} rx={10} fill="url(#steel)" stroke="#59606c" strokeWidth="2" /><rect x={x + 8} y={y + 8} width={w - 16} height={h - 16} rx={5} fill="url(#boxIn)" /><path d={`M${x + 8} ${y + h - 14}V${y + 13}q0-5 5-5H${x + w - 14}`} stroke="#11151d" strokeWidth="4" fill="none" opacity=".6" /></>;
}
export function Screw({ x, y, r = 8, rot = 25, fill = 'url(#steel)' }: { x: number; y: number; r?: number; rot?: number; fill?: string }) {
  return <g transform={`translate(${x} ${y})`}><circle r={r} fill={fill} stroke="#4b4334" strokeWidth="1.3" /><g className="slot" style={{ transform: `rotate(${rot}deg)` }}><path d={`M${-r * 0.68} 0H${r * 0.68}`} stroke="#33291a" strokeWidth={Math.max(2, r * 0.3)} strokeLinecap="round" /></g><path d={`M${-r * 0.5} ${-r * 0.55}q${r * 0.5}-${r * 0.35} ${r} 0`} stroke="#fff" strokeWidth="1.4" fill="none" opacity=".7" /></g>;
}
/** UK switches: bottom pressed in is on. */
export function Rocker({ x, y, w, h, on, mark, neon, fill }: { x: number; y: number; w: number; h: number; on: boolean; mark?: boolean; neon?: boolean; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-w / 2 - 5} y={-h / 2 - 5} width={w + 10} height={h + 10} rx={8} fill="#8f8674" opacity=".55" />
      <rect x={-w / 2 - 3} y={-h / 2 - 3} width={w + 6} height={h + 6} rx={7} fill="#4a4437" />
      <g className="rocker" data-on={on ? '' : undefined}>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={5} fill={fill ?? (on ? 'url(#ivoryDown)' : 'url(#ivory)')} />
        <rect x={-w / 2} y={on ? -h / 2 : 0} width={w} height={h / 2} rx={5} fill="#fff" opacity={fill ? 0.2 : 0.55} />
        <path d={`M${-w / 2 + 3} 0H${w / 2 - 3}`} stroke="#7d735e" strokeWidth="1.6" opacity=".55" />
        <rect x={-w / 2} y={on ? h / 2 - 7 : -h / 2} width={w} height={7} rx={3.5} fill="#000" opacity=".22" />
        {mark && on && <rect x={-w / 2 + 4} y={-h / 2 + 1} width={w - 8} height={6} rx={2.5} fill="#dc3127" />}
      </g>
      {neon !== undefined && <rect x={-9} y={-h / 4 - 5} width={18} height={9} rx={3} fill={neon ? '#ff5a36' : '#6b2a1f'} className={neon ? 'neon' : undefined} />}
    </g>
  );
}
export function Text({ x, y, children, size = 18, fill = '#fff', weight = 700, anchor = 'middle', font, rotate }: { x: number; y: number; children: React.ReactNode; size?: number; fill?: string; weight?: number; anchor?: 'start' | 'middle' | 'end'; font?: string; rotate?: number }) {
  return <text x={x} y={y} fontSize={size} fill={fill} fontWeight={weight} textAnchor={anchor} fontFamily={font} transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined} className="nosel">{children}</text>;
}
export function wrapText(s: string, max: number, lines = 2): string[] {
  const out: string[] = []; let cur = '';
  for (const w of s.split(/\s+/)) { if (cur && (cur + ' ' + w).length > max) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
  if (cur) out.push(cur);
  if (out.length > lines) { out.length = lines; out[lines - 1] = out[lines - 1].slice(0, max - 1) + '…'; }
  return out;
}
