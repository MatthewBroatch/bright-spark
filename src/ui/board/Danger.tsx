import type { Danger } from './boardStore';
import { Text } from './bits';
import type { Pt } from './layout';

const INK = '#14203a', side = (at: Pt, w: number) => (at.x > w - 260 ? -1 : 1), rise = (at: Pt) => (at.y > 190 ? -1 : 1);
/** Room the tester takes up, so the camera leaves space for it. */
export const dangerBox = (at: Pt, w: number): Pt[] => [{ x: at.x + side(at, w) * 150, y: at.y + rise(at) * 120 }];
/** The inspection failed here: the spot glows, and Mo has his tester on it. */
export function DangerArt({ d, boardW }: { d: Danger; boardW: number }) {
  const sx = side(d.at, boardW), sy = rise(d.at), x = sx * 150, y = sy * 120;
  return <g transform={`translate(${d.at.x} ${d.at.y})`} pointerEvents="none" className="danger" aria-hidden="true">
    <circle r={50} fill="#ff4a2e" className="dangerglow" /><circle r={30} fill="none" stroke="#fff" strokeWidth="5" />
    <g className="dangertest"><path d={`M${sx * 24} ${sy * 24}Q${x * 0.9} ${sy * 10} ${x} ${y - sy * 30}`} fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <g transform={`rotate(${sx * (sy < 0 ? 48 : 132)})`}><path d="M0-4L-4-36H4Z" fill="#e4e8ee" stroke={INK} strokeWidth="2.500" /><rect x={-10} y={-92} width={20} height={58} rx={8} fill="#dc3127" stroke={INK} strokeWidth="3" /></g>
      <g transform={`translate(${x} ${y})`}><rect x={-66} y={-42} width={132} height={84} rx={14} fill="#fff94a" stroke={INK} strokeWidth="4" /><rect x={-54} y={-30} width={108} height={36} rx={6} fill="#cfd8c6" stroke={INK} strokeWidth="3" /><Text x={0} y={-4} size={24} fill={INK}>{d.reads}</Text>
        {[-40, -20, 0, 20, 40].map(q => <circle key={q} cx={q} cy={24} r={7} fill={d.live ? '#ff4a2e' : '#5a2020'} stroke={INK} strokeWidth="2.500" />)}</g></g>
  </g>;
}
