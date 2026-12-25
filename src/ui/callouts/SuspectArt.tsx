/** A picture of whoever's being blamed, and of the job of putting it right. Draws every suspect the same way, guilty or not. */
import type { CallOut, Cause, DeviceState } from '../../shared/types';
import { useBoard } from '../board/boardStore';
import { ApplianceArt } from '../board/appliances';
import { Screw, WIRE } from '../board/bits';
import { Breaker, Bulb, DeviceArt } from '../board/devices';
import { layoutOf } from '../board/layout';
import { SHEATH } from '../board/tools';
import { breakerOf, kindOf } from './rules';

const REST: DeviceState = { on: false, ways: {}, blown: false, fuse: 13, ratings: {}, boardRcdTripped: false } as DeviceState;
/** Drawn in a box 200 wide and 140 high, middle at 0,0. */
/* The breaker shows what's printed on the one that's really there. */
function Part({ call, c, fresh }: { call: CallOut; c: Cause; fresh?: boolean }) {
  const d = call.circuit.devices.find(x => x.id === c.at.split('.')[0]), way = breakerOf(c), cable = call.circuit.cables.find(x => x.id === c.at);
  if (cable) { const [base, dark] = SHEATH[cable.kind]; return <g fill="none" strokeLinecap="round">{[[dark, 25], [base, 19]].map(([s, w]) => <path key={w} d="M-86 34H-30C40 34 62-44 0-44S-44 34 30 34H86" stroke={s as string} strokeWidth={w as number} />)}<path d="M-86 29H-30" stroke="#fff" strokeWidth="4" opacity=".5" />
    {([-1, 1] as const).map(s => <g key={s} strokeWidth="6">{cable.cores.slice(0, 3).map((k, i) => <path key={k.id} d={`M${s * 84} ${34 + (i - 1) * 5}L${s * 104} ${34 + (i - 1) * 13}`} stroke={WIRE[k.colour].base} />)}</g>)}</g>; }
  if (way) { const id = way.split('.')[1], w = d?.props?.ways?.find(x => x.id === id), was = useBoard.getState().inst.devices[d!.id]?.state.ratings[id]; return <g transform="translate(0 -20)"><Breaker x={0} w={64} on={false} kind={w?.kind === 'rcbo' ? 'rcbo' : 'mcb'} label={`${w?.curve ?? 'B'}${fresh ? w?.rating : was ?? w?.rating}`} /></g>; }
  if (!d) return null;
  if (/fuse/i.test(c.name)) return <g><rect x={-62} y={-20} width={124} height={40} rx={6} fill="#f4efe2" stroke="#14203a" strokeWidth="3" />{[-62, 34].map(x => <rect key={x} x={x} y={-22} width={28} height={44} rx={6} fill="url(#steel)" stroke="#14203a" strokeWidth="3" />)}<text y={8} fontSize={22} fontWeight={800} textAnchor="middle" fill="#14203a">{d.state?.fuse ?? d.props?.fuse ?? 13} A</text></g>;
  if (/bulb/i.test(c.name)) return <g transform="translate(0 14)"><Bulb level={0} r={46} /></g>;
  if (d.props?.load && !/switch|spur/i.test(c.name)) return <ApplianceArt art={d.props.load.art} name={d.props.load.name} on={false} level={0} />;
  const l = layoutOf(d), k = Math.min(1, 176 / (l.x1 - l.x0), 134 / (l.y1 - l.y0)); return <g transform={`scale(${k}) translate(${-(l.x0 + l.x1) / 2} ${-(l.y0 + l.y1) / 2})`}><DeviceArt spec={{ ...d, x: 0, y: 0 }} state={{ ...REST, ...d.state, on: false, blown: false } as DeviceState} /></g>;
}
const Terminal = ({ wire = '#59606c', turning }: { wire?: string; turning?: boolean }) => <g><path d="M-100 26H-20" stroke="#14203a" strokeWidth="21" strokeLinecap="round" /><path d="M-100 26H-20" stroke={wire} strokeWidth="15" strokeLinecap="round" /><rect x={-42} y={-24} width={84} height={76} rx={10} fill="url(#brass)" stroke="#5b3f12" strokeWidth="3" /><g className={turning ? 'screwing' : ''}><Screw x={0} y={0} r={26} fill="url(#steel)" /></g>
  {turning && <g className="driver"><path d="M0-14V-62" stroke="#c9ced6" strokeWidth="11" /><path d="M0-14V-62" stroke="#fff" strokeWidth="3" opacity=".6" /><rect x={-15} y={-128} width={30} height={68} rx={10} fill="#f5ea0a" stroke="#14203a" strokeWidth="3" /><path d="M-6-120V-68M6-120V-68" stroke="#14203a" strokeWidth="2" opacity=".5" /></g>}</g>;
/** Wires coming off one screw and going on another. Which ones is nobody's business until the switch goes on. */
const Swap = ({ going }: { going?: boolean }) => <g>{[-46, 46].map((x, i) => <g key={x}><g className={going ? `hopwire${i ? ' two' : ''}` : ''}><path d={`M${x} 74V14`} stroke="#14203a" strokeWidth="19" strokeLinecap="round" /><path d={`M${x} 74V14`} stroke="#8d94a0" strokeWidth="13" strokeLinecap="round" /></g><rect x={x - 26} y={-44} width={52} height={52} rx={8} fill="url(#brass)" stroke="#5b3f12" strokeWidth="3" /><Screw x={x} y={-18} r={16} fill="url(#steel)" /></g>)}</g>;

export function SuspectArt({ call, cause, act, label }: { call: CallOut; cause: Cause; act?: 'doing' | 'done'; label?: string }) {
  const kind = kindOf(call, cause), two = kind === 'part' || kind === 'cable';
  return <svg className={`suspectart${act ? ` ${act}` : ''}`} viewBox="-120 -92 240 184" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
    {kind === 'screw' ? <Terminal turning={act === 'doing'} /> : kind === 'wires' ? <Swap going={act === 'doing'} /> : act === 'doing' && two ? <><g className="oldpart"><Part call={call} c={cause} /></g><g className="newpart"><Part call={call} c={cause} fresh /></g></> : <Part call={call} c={cause} fresh={act === 'done'} />}
    {act === 'done' && <g className="shine" stroke="#f5ea0a" strokeWidth="7" strokeLinecap="round">{[0, 60, 120, 180, 240, 300].map(a => <path key={a} transform={`rotate(${a + 15})`} d="M86 0H104" />)}</g>}
  </svg>;
}
/** Where good parts go when somebody guessed. */
export const Skip = ({ call, causes }: { call: CallOut; causes: Cause[] }) => <svg className="skipart" viewBox="0 0 320 190" aria-hidden="true">
  {causes.slice(0, 3).map((c, i, a) => <g key={c.id} className="tossed" style={{ animationDelay: `${i * .12}s` }}><g transform={`translate(${160 + (i - (a.length - 1) / 2) * 84} 66) rotate(${[-16, 14, -7][i]}) scale(.72)`}>{kindOf(call, c) === 'screw' || kindOf(call, c) === 'wires' ? null : <Part call={call} c={c} />}</g></g>)}
  <path d="M22 84H298L266 178H54Z" fill="#f5ea0a" stroke="#14203a" strokeWidth="5" strokeLinejoin="round" /><path d="M14 78H306V94H14Z" fill="#d8cd00" stroke="#14203a" strokeWidth="5" strokeLinejoin="round" /><path d="M92 96 104 176M160 96V176M228 96 216 176" stroke="#14203a" strokeWidth="4" opacity=".55" /><path d="M54 178H266" stroke="#14203a" strokeWidth="9" strokeLinecap="round" />
</svg>;
