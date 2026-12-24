import { useState } from 'react';
import '../codex/codex.css';
import type { WireColour } from '../../shared/types';
import { Strand } from '../board/Strand';
import { sound } from '../audio/sound';
import { useGame, type Screen } from '../state/game';
import { Bar } from '../common/ui';

const Toggle = ({ on, name, note, set }: { on: boolean; name: string; note?: string; set: (v: boolean) => void }) => <div className="row2"><span id={`t-${name}`}>{name}{note && <small>{note}</small>}</span><button className="tog" role="switch" aria-checked={on} aria-labelledby={`t-${name}`} onClick={() => { set(!on); sound.rocker(); }} /></div>;
const SHOW: WireColour[] = ['brown', 'blue', 'green-yellow', 'black', 'grey', 'old-red'];
export function SettingsScreen({ back }: { back?: Screen }) {
  const { save, setting, reset, storageOk } = useGame(), s = save.settings, [sure, setSure] = useState(false), [gone, setGone] = useState(false);
  return <div className="screen"><Bar title="Settings" back={back} /><div className="scroll"><div className="wide sets">
    <section className="set"><h2>Sound</h2><Toggle name="Sound" on={!s.muted} set={v => setting({ muted: !v })} />
      <div className="row2 stack"><label htmlFor="vol">Volume</label><input id="vol" type="range" min={0} max={1} step={0.05} value={s.volume} onChange={e => setting({ volume: Number(e.target.value) })} onPointerUp={() => sound.star(1)} onKeyUp={() => sound.tick()} /></div>
      <Toggle name="Background sounds" note="Wind on the street, and the site radio." on={s.ambience} set={v => setting({ ambience: v })} /></section>
    <section className="set"><h2>Telling wires apart</h2>
      <svg viewBox="0 0 600 150" role="img" aria-label="How wires look now" style={{ background: '#e6b9a4', borderRadius: 12, width: '100%' }}>{SHOW.map((c, i) => { const y = 22 + (i % 3) * 52, x = i < 3 ? 24 : 324; return <Strand key={`${c}${s.wireLetters}${s.wirePatterns}`} id={`set-${c}`} colour={c} csa={2.5} p={{ x, y }} pa={0} q={{ x: x + 250, y }} qa={180} droop={0.25} bare1 letters={s.wireLetters} patterns={s.wirePatterns} />; })}</svg>
      <Toggle name="Letters on wires" note="Br, Bl, G/Y and so on, printed along each one." on={s.wireLetters} set={v => setting({ wireLetters: v })} /><Toggle name="Patterns on wires" note="Dashes and dots, different for each colour." on={s.wirePatterns} set={v => setting({ wirePatterns: v })} /></section>
    <section className="set"><h2>Movement</h2><div className="row2 stack"><span>Animation<small>Calmer means no shaking, flashing or swinging.</small></span><div className="seg" role="group" aria-label="Animation">{([['auto', 'Match my device'], ['reduce', 'Calmer'], ['full', 'Full']] as const).map(([k, n]) => <button key={k} aria-pressed={s.motion === k} onClick={() => { sound.tick(); setting({ motion: k }); }}>{n}</button>)}</div></div></section>
    <section className="set"><h2>Start again</h2>{!storageOk && <p>This browser isn’t letting the game save. Your progress will last until you close the page.</p>}
      {gone ? <p role="status">All gone. The street’s dark again.</p> : sure ? <><p>This wipes your stars, money, van and shed. You can’t get them back.</p><div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}><button className="btn" autoFocus onClick={() => setSure(false)}>Keep it all</button><button className="btn dark" onClick={() => { reset(); setGone(true); sound.bigSwitch(); }}>Wipe it</button></div></> : <div className="row2"><span>Wipe my progress<small>Your settings stay as they are.</small></span><button className="btn small" onClick={() => setSure(true)}>Wipe</button></div>}</section>
  </div></div></div>;
}
