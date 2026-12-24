import './street.css';
import { useGame } from '../state/game';
import { sound } from '../audio/sound';
import { Ground, GROUND, House, HOUSE, Lamppost, Sky, Snow, StreetDefs, VanArt } from './houses';

export function Title() {
  const { go, save, setting } = useGame(), started = Object.keys(save.levels).length > 0;
  const plain = save.settings.wireLetters || save.settings.wirePatterns;
  const start = () => { sound.bigSwitch(); go({ at: 'street' }); };
  return <div className="screen title" onClick={start}>
    <Sky />
    <svg className="scene" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><StreetDefs /><g transform="translate(0 40)"><g transform="translate(-260 0)"><Ground /></g>{[-1, 0, 1, 2, 3, 4, 5].map(i => <g key={i} transform={`translate(${i * HOUSE + 10} 0)`}><House n={i + 3} lit={i === 1 || started && i % 2 === 0} /></g>)}<Lamppost x={250} lit /><Lamppost x={958} lit={false} /><g transform={`translate(440 ${GROUND - 126})`}><VanArt livery={save.livery} upgrades={save.upgrades} /></g></g><rect width="1200" height="800" fill="url(#night)" opacity=".35" /></svg>
    <Snow />
    <div className="titletext"><h1>Bright <span className="flick">Spark</span></h1><p>Sixteen dark doors, one new apprentice and a street party tonight. Get your screwdriver.</p><button className="btn go" autoFocus onClick={e => { e.stopPropagation(); start(); }}>{started ? 'Carry on' : 'Start work'}</button>
      <button className="seeing" role="switch" aria-checked={plain} onClick={e => { e.stopPropagation(); sound.tick(); setting({ wireLetters: !plain, wirePatterns: !plain }); }}><i aria-hidden="true">{plain ? '✓' : ''}</i>Colour-blind? Add letters and patterns to the wires</button></div>
  </div>;
}
