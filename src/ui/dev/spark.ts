/** Dev builds only: shortcuts for playtesting. See window.__spark.help(). */
import { content } from '../../content';
import type { Level } from '../../shared/types';
import { board, tipNow, useBoard } from '../board/boardStore';
import { pointOf } from '../board/Board';
import { rig } from '../board/camera';
import { casework, useCase } from '../callouts/caseStore';
import { circuitOf } from '../callouts/rules';
import { needsOf, ROOM } from '../board/clear';
import { coachPoint } from '../board/edit';
import type { Pt } from '../board/layout';
import { engine } from '../engine';
import { jobs, useGame } from '../state/game';
import { DIAGRAMS } from '../codex/diagrams';
import { demoLevels } from './fixtures';

const nap = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
/** Can a finger get at every one of these, or is something lying on it? */
function blocked(ps: Pt[]): string[] {
  const r = rig.now, el = document.querySelector('.board'); if (!r || !el) return ['no board']; const b = el.getBoundingClientRect(), v = r.view(), z = r.size();
  return ps.flatMap((p, i) => { const x = (p.x - v.cx) * v.k + z.w / 2, y = (p.y - v.cy) * v.k + z.h / 2, tag = `${i}@${Math.round(x)},${Math.round(y)}`; if (x < 8 || y < 8 || x > z.w - 8 || y > z.h - 8) return [`${tag} off screen`]; const bad = [[0, 0], [ROOM * 0.4, 0], [-ROOM * 0.4, 0], [0, ROOM * 0.4], [0, -ROOM * 0.4]].map(([dx, dy]) => document.elementFromPoint(b.x + x + dx, b.y + y + dy)?.closest('[data-ui], .zoom, .notebtn, .tray, .bar, .sheet')).find(Boolean); return bad ? [`${tag} under .${bad.className}`] : []; });
}
/** Walks every hint in every job at this window size, doing each step on the way, and lists anything lying on what the hint asks for. */
async function check(only?: string): Promise<string[]> {
  const out: string[] = [], g = useGame.getState(), s = useBoard.getState, mine = g.save.settings; let n = 0;
  // Motion off, so the view is where it's going at once and a page nobody is watching still gets there.
  g.patch({ settings: { ...mine, motion: 'reduce' } });
  for (const l of content.levels) {
    if (l.kind !== 'wiring' || (only && l.id !== only)) continue; g.go({ at: 'street' }); await nap(60); g.play({ ...l, intro: [] } as Level); await nap(700);
    const look = async (what: string, ps?: () => Pt[]) => { n++; await nap(160); const t = tipNow(s()), m = rig.now!.model(), at = pointOf(coachPoint(t ?? undefined, s().inst), m, s().inst.devices); const bad = blocked(ps ? ps() : needsOf(t, at, s().inst, m)); if (bad.length) out.push(`${l.id} ${what}: ${bad.join(', ')} (k ${rig.now!.view().k.toFixed(2)})`); };
    for (let i = 0; i < (l.coach?.length ?? 0); i++) {
      const u = l.coach![i].until; useBoard.setState({ coach: i, said: null }); const tool = typeof u === 'object' && 'isolation' in u && u.isolation !== 'lock' || typeof u === 'object' && 'goal' in u && u.goal === 'tested';
      if (tool !== !!s().instrument) board.instrument(tool ? 'voltage-indicator' : null); useBoard.setState({ coach: i });
      if (typeof u === 'object' && 'land' in u) for (const [e, t] of u.land) { await look(`step ${i} ${e}`); useBoard.setState(x => ({ inst: { ...x.inst, landings: { ...x.inst.landings, [e]: t } } })); }
      else { await look(`step ${i}`); if (typeof u === 'object' && 'landed' in u) useBoard.setState(x => ({ inst: { ...x.inst, landings: { ...x.inst.landings, [u.landed]: l.solution.landings?.[u.landed] ?? null } } })); }
    }
    // With the hints done, a meter mustn't hide a screw on a big screen either.
    if (innerWidth > 960) for (const k of l.instruments ?? []) if (k !== 'proving-unit') { useBoard.setState({ coach: 99, said: null }); board.instrument(null); board.instrument(k); await look(`with the ${k} out`, () => rig.now!.model().terms.filter(t => s().inst.devices[t.ref.split('.')[0]].spec.type !== 'supply').map(t => t.at)); }
    board.instrument(null);
  }
  g.patch({ settings: mine }); g.go({ at: 'street' }); return [`${innerWidth}x${innerHeight}: ${n} looks, ${out.length} covered`, ...out];
}

export function installSpark() {
  const all = () => [...content.levels, ...(content.callouts ? [content.callouts.bench] : []), ...demoLevels];
  const api = {
    levels: () => all().map(l => `${l.id} (${l.kind})`),
    /** Jump straight to a job, chat skipped unless chat is true. */
    /** For bench jobs, `step` starts part way through. */
    play: (id: string, chat = false, step = 0) => { const l = all().find(x => x.id === id); if (!l) return `No level "${id}". Try __spark.levels()`; useGame.getState().play({ ...l, ...(chat ? {} : { intro: [] }), ...(l.kind === 'lab' ? { steps: l.steps.slice(step) } : {}) } as Level); return l.title; },
    inst: () => useBoard.getState().inst, state: () => useBoard.getState(), log: () => useBoard.getState().log, solution: () => useBoard.getState().sol,
    solve: () => { const s = useBoard.getState(), a = engine.applySolution(s.level, s.inst); useBoard.setState({ inst: a.inst, log: a.log.filter(x => x.t !== 'power-on') }); return 'Reference answer applied'; },
    goals: () => { const s = useBoard.getState(); return engine.checkGoals(s.level, s.inst, s.log); },
    /** Is anything lying on what Mo's hints ask for, at this window size? */ check,
    set: useBoard.setState, rig,
    power: () => board.powerOn(true), off: () => board.powerOff(), board,
    land: (end: string, t: string | null) => board.land(end, t), wire: (a: string, b: string) => board.wire(a, b),
    unlockAll: () => { const g = useGame.getState(); g.patch({ levels: Object.fromEntries(jobs.map(l => [l.id, { stars: 3 as const, paid: l.pay }])) }); return `${jobs.length} jobs done`; },
    unlockTo: (id: string) => { const g = useGame.getState(), i = jobs.findIndex(l => l.id === id); g.patch({ levels: Object.fromEntries(jobs.slice(0, Math.max(0, i)).map(l => [l.id, { stars: 2 as const, paid: l.pay }])) }); return id; },
    /** Adds a Sparkopedia page for every drawing, with every pin the drawing knows. */
    drawings: () => { for (const [id, d] of Object.entries(DIAGRAMS)) if (!content.codex.some(c => c.id === `dev-${id}`)) { const seen = new Set<string>(); content.codex.push({ id: `dev-${id}`, title: id, group: 'Basics', oneLiner: 'Drawing check.', body: ['Drawing check.'], diagram: { art: id, pins: Object.entries(d.pins).filter(([, p]) => !seen.has(String(p)) && seen.add(String(p))).map(([k]) => ({ id: k, label: k, text: `Pin ${k}.` })) } }); } return Object.keys(DIAGRAMS); },
    /** Any call-out with any suspect guilty: callout('cold-boiler', 'pump'). The phone call is skipped unless chat is true. callout() lists them. */
    callout: (id?: string, guilty?: string, chat = false) => {
      const all = content.callouts?.cases ?? [], c = all.find(x => x.id === id), who = c?.causes.find(x => x.id === guilty) ?? (guilty ? undefined : c?.causes[0]); if (!c || !who) return (c ? [c] : all).map(x => `${x.id}: ${x.causes.map(y => y.id).join(', ')}`);
      useGame.getState().ring(c, who.id); if (!chat) setTimeout(() => casework.toWork(), 60); return `${c.title}: ${who.name}`;
    },
    case: () => useCase.getState(), casework, circuit: () => circuitOf(useCase.getState().call!),
    page: (id: string) => useGame.getState().go({ at: 'codex', entry: id }),
    money: (n: number) => useGame.getState().patch({ money: n }), go: (at: string) => useGame.getState().go({ at } as never), save: () => useGame.getState().save, reset: () => useGame.getState().reset(),
    help: () => 'levels() play(id, chat?, step?) inst() state() log() solution() solve() goals() power() off() land(end, terminal) wire(a, b) check(id?) callout(case?, guilty?, chat?) case() unlockAll() unlockTo(id) money(n) drawings() page(id) go(screen) save() reset()',
  };
  (window as unknown as { __spark: typeof api }).__spark = api;
}
