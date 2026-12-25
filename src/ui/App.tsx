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
import { LabJob } from './lab/LabJob';
import { CaseJob } from './callouts/CaseJob';
import { Casebook } from './callouts/Casebook';

/** If a screen breaks, say so and offer the street. Progress is already saved. */
class Net extends Component<{ children: ReactNode; screen: string }, { broke: boolean }> {
  state = { broke: false };
  static getDerivedStateFromError() { return { broke: true }; }
  componentDidUpdate(p: { screen: string }) { if (p.screen !== this.props.screen && this.state.broke) this.setState({ broke: false }); }
  render() { return this.state.broke ? <div className="veil"><div className="card pad"><h2>That’s tripped the game</h2><p style={{ margin: '10px 0 16px' }}>Your progress is safe. Pop back to the street and carry on.</p><button className="btn go" onClick={() => { this.setState({ broke: false }); useGame.getState().go({ at: 'street' }); }}>Back to the street</button></div></div> : this.props.children; }
}

export function App() {
  const s = useGame(g => g.screen), calm = useReducedMotion(), ambience = useGame(g => g.save.settings.ambience);
  useEffect(() => { document.documentElement.classList.toggle('calm', calm); }, [calm]);
  const outside = s.at === 'street' || s.at === 'title' || s.at === 'finale' || s.at === 'van';
  useEffect(() => { sound.loop('street', outside && ambience); }, [outside, ambience]);
  // The address #callouts goes straight to them, for anyone, without touching the campaign.
  useEffect(() => { const f = () => { if (location.hash !== '#callouts') return; useGame.setState({ early: true, screen: { at: 'casebook' } }); }; f(); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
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
    case 'casebook': view = <Casebook />; break;
    case 'case': view = <CaseJob key={s.key} call={s.call} guilty={s.guilty} />; break;
    case 'job': view = s.level.kind === 'wiring' ? <WiringJob key={s.key} level={s.level} /> : s.level.kind === 'spot' ? <SpotJob key={s.key} level={s.level} /> : s.level.kind === 'place' ? <PlaceJob key={s.key} level={s.level} /> : <LabJob key={s.key} level={s.level} />;
  }
  return <><Defs /><Net screen={s.at}>{view}</Net></>;
}
