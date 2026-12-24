import type { ReactNode } from 'react';
import { useGame, type Screen } from '../state/game';
import { sound } from '../audio/sound';
import { Back, SoundOff, SoundOn } from './icons';

export function MuteButton() {
  const muted = useGame(g => g.save.settings.muted), set = useGame(g => g.setting);
  return <button className="icon" aria-label={muted ? 'Turn sound on' : 'Mute sound'} aria-pressed={muted} onClick={() => { set({ muted: !muted }); if (muted) setTimeout(() => sound.tick(), 50); }}>{muted ? <SoundOff /> : <SoundOn />}</button>;
}
export function Bar({ title, sub, back = { at: 'street' }, onBack, children }: { title: string; sub?: string; back?: Screen; onBack?: () => void; children?: ReactNode }) {
  const go = useGame(g => g.go);
  return <header className="bar"><button className="icon" aria-label="Back" onClick={() => (onBack ? onBack() : go(back))}><Back /></button><div className="grow"><h1>{title}</h1>{sub && <small>{sub}</small>}</div>{children}<MuteButton /></header>;
}
/** **bold** and nothing else. */
export function Rich({ text }: { text: string }) { return <>{text.split(/(\*\*[^*]+\*\*)/).map((s, i) => s.startsWith('**') ? <strong key={i}>{s.slice(2, -2)}</strong> : s)}</>; }
