import '../codex/codex.css';
import { sound } from '../audio/sound';
import { useGame } from '../state/game';
import { Bar } from '../common/ui';
import { StreetDefs, VanArt } from '../street/houses';

const S = { stroke: '#14203a', strokeWidth: 4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
export const UPGRADES: Array<{ id: string; name: string; cost: number; what: string; art: React.ReactNode }> = [
  { id: 'strippers', name: 'Proper wire strippers', cost: 60, what: 'Cores jump to a terminal from further away.', art: <><path d="M30 92Q20 60 44 44M70 92Q80 60 56 44" fill="none" stroke="#14203a" strokeWidth="18" strokeLinecap="round" /><path d="M30 92Q20 60 44 44M70 92Q80 60 56 44" fill="none" stroke="#dc3127" strokeWidth="11" strokeLinecap="round" /><path d="M42 48L34 12q8-6 14 2l2 20 2-20q6-8 14-2l-8 36Z" fill="url(#steel)" {...S} /><circle cx={50} cy={46} r={7} fill="url(#brass)" {...S} strokeWidth={3} /></> },
  { id: 'flask', name: 'Tartan flask', cost: 80, what: 'Your first hint on every job is free. The tea break kettle takes longer too.', art: <><rect x={30} y={28} width={40} height={62} rx={8} fill="#b8322c" {...S} /><path d="M40 28V90M58 28V90M30 46H70M30 66H70" stroke="#1f3f2c" strokeWidth="6" opacity=".75" /><path d="M49 28V90M30 56H70" stroke="#f5ea0a" strokeWidth="2" /><rect x={34} y={10} width={32} height={20} rx={5} fill="#e8ebef" {...S} /></> },
  { id: 'torch', name: 'Head torch', cost: 100, what: 'Loose cores light up, so you never lose one.', art: <><path d="M10 54Q50 22 90 54" fill="none" stroke="#14203a" strokeWidth="16" /><path d="M10 54Q50 22 90 54" fill="none" stroke="#3a7d74" strokeWidth="9" /><path d="M30 66L6 100H94L70 66Z" fill="url(#glow)" /><rect x={30} y={32} width={40} height={32} rx={9} fill="url(#black)" {...S} /><circle cx={50} cy={48} r={11} fill="#fffbe0" {...S} strokeWidth={3} /></> },
  { id: 'radio', name: 'Site radio', cost: 120, what: 'A bit of music while you work. Quiet when you mute the background.', art: <><path d="M24 34L62 8" {...S} /><rect x={12} y={34} width={76} height={52} rx={10} fill="url(#hivis)" {...S} /><circle cx={34} cy={60} r={16} fill="#2a2d34" {...S} /><circle cx={34} cy={60} r={6} fill="#8d94a0" /><rect x={56} y={46} width={24} height={10} fill="#2a2d34" /><circle cx={62} cy={70} r={5} fill="#14203a" /><circle cx={76} cy={70} r={5} fill="#14203a" /></> },
  { id: 'dice', name: 'Fluffy dice', cost: 40, what: 'They do nothing at all. Everyone will be jealous.', art: <><path d="M50 4Q30 20 32 40M50 4Q66 24 68 52" {...S} fill="none" /><rect x={12} y={38} width={36} height={36} rx={9} fill="#e0607e" {...S} transform="rotate(-10 30 56)" /><rect x={50} y={52} width={36} height={36} rx={9} fill="#e0607e" {...S} transform="rotate(12 68 70)" />{[[24, 50], [36, 62], [60, 64], [68, 71], [77, 78]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={4} fill="#fff" />)}</> },
  { id: 'fairy', name: 'Fairy lights on the roof', cost: 90, what: 'It is Christmas. Run off the van battery, properly fused.', art: <><path d="M6 24Q30 60 50 34T94 30" {...S} fill="none" />{[[16, 40, '#ff5f57'], [34, 50, '#ffd84a'], [52, 36, '#6fc3ff'], [70, 46, '#7ee08a'], [86, 40, '#ff5f57']].map(([x, y, c], i) => <g key={i}><circle cx={x as number} cy={(y as number) + 14} r={17} fill={c as string} opacity=".3" /><path d={`M${x} ${y}q10 10 0 24-10-14 0-24Z`} fill={c as string} {...S} strokeWidth={2.5} /></g>)}</> },
];
const LIVERY: Array<[string, string, string]> = [['ink', '#223566', 'Ink'], ['red', '#b8322c', 'Post box red'], ['teal', '#1b7178', 'Teal'], ['plum', '#5d3b7d', 'Plum'], ['white', '#eef1f7', 'Plain white']];
export function VanScreen() {
  const { save, patch } = useGame();
  const buy = (id: string, cost: number) => { if (save.money < cost || save.upgrades.includes(id)) return; sound.coin(); patch({ money: save.money - cost, upgrades: [...save.upgrades, id] }); };
  return <div className="screen"><Bar title="The van" sub="Watts & Daughter, Electrical" /><div className="scroll">
    <div className="vanhero"><svg viewBox="-50 -40 440 240" role="img" aria-label="Your van"><StreetDefs /><VanArt livery={save.livery} upgrades={save.upgrades} /></svg></div>
    <div className="wide"><div className="liveries" role="group" aria-label="Paint">{LIVERY.map(([id, c, n]) => <button key={id} aria-label={n} title={n} aria-pressed={save.livery === id} style={{ background: c }} onClick={() => { sound.sleeve(); patch({ livery: id }); }} />)}</div>
      <p className="tin"><b>£{save.money}</b> in the tin</p>
      <div className="goods">{UPGRADES.map(u => { const got = save.upgrades.includes(u.id), short = u.cost - save.money; return <div className="good" key={u.id}><svg viewBox="0 0 100 100" aria-hidden="true">{u.art}</svg><h3>{u.name}</h3><p>{u.what}</p><button className={`btn${got ? ' ghost' : short <= 0 ? ' go' : ''}`} disabled={got || short > 0} onClick={() => buy(u.id, u.cost)}>{got ? 'In the van' : short > 0 ? `£${u.cost}, £${short} to go` : `Buy it, £${u.cost}`}</button></div>; })}</div></div>
  </div></div>;
}
