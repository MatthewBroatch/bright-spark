import { useEffect, useMemo, useRef, useState } from 'react';
import './codex.css';
import { content } from '../../content';
import type { CodexEntry } from '../../shared/types';
import { sound } from '../audio/sound';
import { boss, jobs, useGame, type Screen } from '../state/game';
import { isDone } from '../state/progress';
import { Portrait } from '../portraits/Portrait';
import { Bar, Rich } from '../common/ui';
import { diagramFor, pinAt, SIZE } from './diagrams';

const GROUPS: CodexEntry['group'][] = ['Basics', 'At the board', 'Lighting', 'Sockets & power', 'Safety', 'Testing', 'Tools', 'Rules'];
const useSeen = () => { const save = useGame(g => g.save); return useMemo(() => { const m = new Map<string, string>(); for (const l of jobs) if (isDone(save, l.id)) for (const u of l.unlocks) if (!m.has(u)) m.set(u, l.address); const b = save.calls.bench && content.callouts?.bench; if (b) for (const u of b.unlocks) if (!m.has(u)) m.set(u, b.address); return m; }, [save]); };
const Stamp = ({ where }: { where: string }) => <svg className="stamp" viewBox="0 0 150 74" role="img" aria-label={`Seen on site at ${where}`}><g transform="rotate(-6 75 37)" fill="none" stroke="currentColor"><rect x="6" y="10" width="138" height="54" rx="8" strokeWidth="4" /><rect x="12" y="16" width="126" height="42" rx="4" strokeWidth="1.500" /><text x="75" y="36" textAnchor="middle" fontSize="18" fontWeight="800" fill="currentColor" stroke="none">SEEN ON SITE</text><text x="75" y="53.500" textAnchor="middle" fontSize="16" fontWeight="600" fill="currentColor" stroke="none">{where}</text></g></svg>;

export function Codex({ entry, back = { at: 'street' } }: { entry?: string; back?: Screen }) {
  const e = entry ? content.codex.find(c => c.id === entry) : undefined;
  return e ? <Page e={e} back={back} /> : <Index />;
}
function Index() {
  const go = useGame(g => g.go), read = useGame(g => g.save.codexRead), seen = useSeen(), [q, setQ] = useState('');
  const hit = (e: CodexEntry) => !q.trim() || `${e.title} ${e.oneLiner} ${e.body.join(' ')} ${(e.diagram?.pins ?? []).map(p => p.label).join(' ')}`.toLowerCase().includes(q.trim().toLowerCase());
  const list = content.codex.filter(hit), groups = [...GROUPS, ...new Set(content.codex.map(c => c.group).filter(g => !GROUPS.includes(g)))];
  return <div className="screen codex"><Bar title="Sparkopedia" sub={`${read.filter(r => content.codex.some(c => c.id === r)).length} of ${content.codex.length} pages read`} />
    <div className="scroll"><div className="wide"><label className="search"><span>Look something up</span><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="ring, earth, fuse" /></label>
      {groups.map(g => { const es = list.filter(e => e.group === g); return es.length ? <section key={g}><h2>{g}</h2><div className="entries">{es.map(e => { const d = e.diagram && diagramFor(e.diagram.art); return <button key={e.id} className="entry" onClick={() => go({ at: 'codex', entry: e.id, back: { at: 'codex' } })}>
        {d && <span className="thumb" style={{ background: d.bg }}><svg viewBox={`0 0 ${SIZE.w} ${SIZE.h}`} aria-hidden="true">{d.draw()}</svg></span>}<span className="txt"><b>{e.title}</b><span>{e.oneLiner}</span>{!read.includes(e.id) && <i className="new">Unread</i>}</span>{seen.has(e.id) && <Stamp where={seen.get(e.id)!} />}</button>; })}</div></section> : null; })}
      {!list.length && <p className="none">Nothing under that. Try a plainer word.</p>}</div></div></div>;
}
function Page({ e, back }: { e: CodexEntry; back: Screen }) {
  const go = useGame(g => g.go), save = useGame(g => g.save), patch = useGame(g => g.patch), seen = useSeen(), top = useRef<HTMLDivElement>(null);
  useEffect(() => { top.current?.scrollTo({ top: 0 }); if (!save.codexRead.includes(e.id)) patch({ codexRead: [...save.codexRead, e.id] }); }, [e.id]); // eslint-disable-line
  const rel = (e.related ?? []).map(id => content.codex.find(c => c.id === id)).filter(x => !!x);
  return <div className="screen codex"><Bar title={e.title} sub={e.group} back={back} /><div className="scroll" ref={top}><article className="wide page">
    <p className="one">{e.oneLiner}</p>{seen.has(e.id) && <Stamp where={seen.get(e.id)!} />}
    {e.diagram && <Cutaway key={e.id} d={e.diagram} title={e.title} />}
    <div className="cols"><div className="body">{e.body.map((p, i) => <p key={i}><Rich text={p} /></p>)}</div>
      <aside>{e.facts && e.facts.length > 0 && <dl className="facts">{e.facts.map(f => <div key={f.k}><dt>{f.k}</dt><dd>{f.v}</dd></div>)}</dl>}
        {e.myth && <div className="myth"><div className="face"><Portrait who={boss} mood="cheeky" /></div><div><p className="claim">“{e.myth.claim}”</p><p><b>Rubbish.</b> <Rich text={e.myth.truth} /></p></div></div>}</aside></div>
    {rel.length > 0 && <div className="related"><h2>Goes with</h2>{rel.map(r => <button key={r.id} className="btn small" onClick={() => go({ at: 'codex', entry: r.id, back })}>{r.title}</button>)}</div>}
    <button className="btn ghost" onClick={() => go({ at: 'codex' })}>All pages</button>
  </article></div></div>;
}
/** Poke a numbered part, or its name in the list. Pins the drawing does not know still show in the list. */
export function Cutaway({ d, title }: { d: NonNullable<CodexEntry['diagram']>; title: string }) {
  const art = useMemo(() => diagramFor(d.art), [d.art]), [on, setOn] = useState<number | null>(null), pins = d.pins.map(p => ({ ...p, at: art && pinAt(art, p.id) }));
  const small = typeof innerWidth === 'number' && innerWidth < 640, r = small ? 32 : 21, cur = on === null ? null : pins[on];
  const pick = (i: number) => { sound.tick(); setOn(on === i ? null : i); };
  // Two names for one part would hide each other: fan them out.
  const spots: Array<[number, number] | null> = []; pins.forEach((p, i) => { let q = p.at ? [...p.at] as [number, number] : null; if (q) for (let k = 0; k < 6 && spots.some(s => s && Math.hypot(s[0] - q![0], s[1] - q![1]) < r * 1.9); k++) q = [q[0] + (q[0] > 760 ? -r * 2 : r * 2), q[1]]; spots[i] = q && [Math.max(r + 3, Math.min(SIZE.w - r - 3, q[0])), Math.max(r + 3, Math.min(SIZE.h - r - 3, q[1]))]; });
  return <figure className={`cutaway${art ? '' : ' noart'}`}>
    {art && <div className="pic" style={{ background: art.bg }}><svg viewBox={`0 0 ${SIZE.w} ${SIZE.h}`} role="group" aria-label={`Cutaway drawing: ${title}`}>{art.draw()}
      {pins.map((p, i) => spots[i] && <g key={p.id} role="button" tabIndex={0} aria-label={`${p.label}. ${p.text}`} aria-pressed={on === i} className={`pin${on === i ? ' on' : ''}`} transform={`translate(${spots[i]![0]} ${spots[i]![1]})`} onClick={() => pick(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i); } }}><circle r={r * 1.5} fill="transparent" /><g className="dot"><circle r={r} /><text y={r * .42} fontSize={r * 1.22} fontWeight="800" textAnchor="middle">{i + 1}</text></g></g>)}</svg></div>}
    <figcaption>{cur ? <div className="about" key={cur.id} aria-live="polite"><b>{cur.label}</b><p>{cur.text}</p></div> : <div className="about hintline"><p>{art ? 'Poke a number to see what it does.' : 'No drawing for this one yet. Here’s what’s in it.'}</p></div>}
      <ol>{pins.map((p, i) => <li key={p.id}><button aria-pressed={on === i} onClick={() => pick(i)}><i>{i + 1}</i><span><b>{p.label}</b>{!art && <> {p.text}</>}</span></button></li>)}</ol></figcaption>
  </figure>;
}
