import { Component, useEffect, type ReactNode } from 'react';
import { Defs } from './board/bits';
import { sound } from './audio/sound';
import { useGame, useReducedMotion } from './state/game';
import { WiringJob } from './job/WiringJob';
import { Street } from './street/Street';
import { Title } from './street/Title';
import { Finale } from './street/Finale';
import { Codex } from './codex/Codex';
import { Quiz } from './quiz/Quiz';
import { ShedScreen } from './shed/Shed';
import { VanScreen } from './van/Van';
import { SettingsScreen } from './settings/Settings';
import { SpotJob } from './scenes/SpotJob';
import { PlaceJob } from './scenes/PlaceJob';
import { Bar } from './common/ui';

/** If a screen breaks, say so and offer the street. Progress is already saved. */
class Net extends Component<{ children: ReactNode; screen: string }, { broke: boolean }> {
  state = { broke: false };
  static getDerivedStateFromError() { return { broke: true }; }
  componentDidUpdate(p: { screen: string }) { if (p.screen !== this.props.screen && this.state.broke) this.setState({ broke: false }); }
  render() { return this.state.broke ? <div className="veil"><div className="card pad"><h2>That’s tripped the game</h2><p style={{ margin: '10px 0 16px' }}>Your progress is safe. Pop back to the street and carry on.</p><button className="btn go" onClick={() => { this.setState({ broke: false }); useGame.getState().go({ at: 'street' }); }}>Back to the street</button></div></div> : this.props.children; }
}

/** `lab` levels are in the contract but have no screen yet. Holding page until they do. */
const BenchNotReady = ({ title }: { title: string }) => <div className="screen"><Bar title={title} /><div className="veil" style={{ position: 'relative', flex: 1 }}><div className="card pad"><h2>Mo’s still setting up the bench</h2><p style={{ marginTop: 10 }}>Come back to this one in a bit.</p></div></div></div>;

export function App() {
  const s = useGame(g => g.screen), calm = useReducedMotion(), ambience = useGame(g => g.save.settings.ambience);
  useEffect(() => { document.documentElement.classList.toggle('calm', calm); }, [calm]);
  const outside = s.at === 'street' || s.at === 'title' || s.at === 'finale' || s.at === 'van';
  useEffect(() => { sound.loop('street', outside && ambience); }, [outside, ambience]);
  let view: React.ReactNode;
  switch (s.at) {
    case 'title': view = <Title />; break;
    case 'street': view = <Street />; break;
    case 'finale': view = <Finale />; break;
    case 'codex': view = <Codex key={s.entry} entry={s.entry} back={s.back} />; break;
    case 'quiz': view = <Quiz />; break;
    case 'shed': view = <ShedScreen />; break;
    case 'van': view = <VanScreen />; break;
    case 'settings': view = <SettingsScreen back={s.back} />; break;
    case 'job': view = s.level.kind === 'wiring' ? <WiringJob key={s.key} level={s.level} /> : s.level.kind === 'spot' ? <SpotJob key={s.key} level={s.level} /> : s.level.kind === 'place' ? <PlaceJob key={s.key} level={s.level} /> : <BenchNotReady title={s.level.title} />;
  }
  return <><Defs /><Net screen={s.at}>{view}</Net></>;
}
