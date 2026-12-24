/** Dev builds only: shortcuts for playtesting. See window.__spark.help(). */
import { content } from '../../content';
import type { Level } from '../../shared/types';
import { board, useBoard } from '../board/boardStore';
import { engine } from '../engine';
import { jobs, useGame } from '../state/game';
import { DIAGRAMS } from '../codex/diagrams';
import { demoLevels } from './fixtures';

export function installSpark() {
  const all = () => [...content.levels, ...demoLevels];
  const api = {
    levels: () => all().map(l => `${l.id} (${l.kind})`),
    /** Jump straight to a job, chat skipped unless chat is true. */
    /** For bench jobs, `step` starts part way through. */
    play: (id: string, chat = false, step = 0) => { const l = all().find(x => x.id === id); if (!l) return `No level "${id}". Try __spark.levels()`; useGame.getState().play({ ...l, ...(chat ? {} : { intro: [] }), ...(l.kind === 'lab' ? { steps: l.steps.slice(step) } : {}) } as Level); return l.title; },
    inst: () => useBoard.getState().inst, state: () => useBoard.getState(), log: () => useBoard.getState().log, solution: () => useBoard.getState().sol,
    solve: () => { const s = useBoard.getState(), a = engine.applySolution(s.level, s.inst); useBoard.setState({ inst: a.inst, log: a.log.filter(x => x.t !== 'power-on') }); return 'Reference answer applied'; },
    goals: () => { const s = useBoard.getState(); return engine.checkGoals(s.level, s.inst, s.log); },
    power: () => board.powerOn(), off: () => board.powerOff(), board,
    land: (end: string, t: string | null) => board.land(end, t), wire: (a: string, b: string) => board.wire(a, b),
    unlockAll: () => { const g = useGame.getState(); g.patch({ levels: Object.fromEntries(jobs.map(l => [l.id, { stars: 3 as const, paid: l.pay }])) }); return `${jobs.length} jobs done`; },
    unlockTo: (id: string) => { const g = useGame.getState(), i = jobs.findIndex(l => l.id === id); g.patch({ levels: Object.fromEntries(jobs.slice(0, Math.max(0, i)).map(l => [l.id, { stars: 2 as const, paid: l.pay }])) }); return id; },
    /** Adds a Sparkopedia page for every drawing, with every pin the drawing knows. */
    drawings: () => { for (const [id, d] of Object.entries(DIAGRAMS)) if (!content.codex.some(c => c.id === `dev-${id}`)) { const seen = new Set<string>(); content.codex.push({ id: `dev-${id}`, title: id, group: 'Basics', oneLiner: 'Drawing check.', body: ['Drawing check.'], diagram: { art: id, pins: Object.entries(d.pins).filter(([, p]) => !seen.has(String(p)) && seen.add(String(p))).map(([k]) => ({ id: k, label: k, text: `Pin ${k}.` })) } }); } return Object.keys(DIAGRAMS); },
    page: (id: string) => useGame.getState().go({ at: 'codex', entry: id }),
    money: (n: number) => useGame.getState().patch({ money: n }), go: (at: string) => useGame.getState().go({ at } as never), save: () => useGame.getState().save, reset: () => useGame.getState().reset(),
    help: () => 'levels() play(id, chat?, step?) inst() state() log() solution() solve() goals() power() off() land(end, terminal) wire(a, b) unlockAll() unlockTo(id) money(n) drawings() page(id) go(screen) save() reset()',
  };
  (window as unknown as { __spark: typeof api }).__spark = api;
}
