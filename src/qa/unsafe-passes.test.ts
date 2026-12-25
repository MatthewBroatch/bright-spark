/**
 * Snag's hunt for wiring that Mo passes and shouldn't.
 * Starts from each job's answer, then moves wires, pairs of wires and fuses about, and lists
 * every different state that still passes all the must-do goals. A person reads the list:
 * plenty of entries are fine (another right way to wire it). It never fails on its own.
 *
 *   FUZZ=1 npx vitest run src/qa           all jobs
 *   FUZZ=spur,switch-on npx vitest run src/qa   named jobs
 *
 * PowerShell: $env:FUZZ=1; npx vitest run src/qa
 * Not tried: two unrelated wires at once, added jumper wires, sleeves, ratings, cable sizes.
 */
import { describe, it } from 'vitest';
import { content } from '../content';
import { engine } from '../engine';
import { terminalsOf } from '../shared/devices';
import type { Installation, WiringLevel } from '../shared/types';
import { endLocked, energised, landEnd, roomAt } from '../ui/board/edit';

// the project has no Node types, and this is all we need of them
declare const process: { env: Record<string, string | undefined> };
const want = process.env.FUZZ;
const jobs = content.levels.filter((l): l is WiringLevel => l.kind === 'wiring' && (!want || want === '1' || want.split(',').includes(l.id)));

type Move = [string, string | null];

describe.skipIf(!want)('unsafe passes', () => {
  it.each(jobs.map(l => [l.id, l] as const))('%s', (id, level) => {
    const { inst: answer, log } = engine.applySolution(level, engine.createInstallation(level));
    const must = new Set(level.goals.filter(g => !g.optional).map(g => g.id));
    const passes = (i: Installation) => engine.checkGoals(level, energised(i), log).every(r => r.pass || !must.has(r.id));
    const terms = Object.values(answer.devices).flatMap(d => terminalsOf(d.spec).map(t => `${d.spec.id}.${t.id}`));
    // only ends the player can actually pick up
    const ends = Object.keys(answer.landings).filter(e => !endLocked(answer, e));
    const out: string[] = [];
    let tried = 0;
    const attempt = (moves: Move[]) => {
      let i = answer;
      for (const [e] of moves) i = landEnd(i, e, null);
      for (const [e, t] of moves) { if (t && !roomAt(i, t, e)) return; i = landEnd(i, e, t); }
      if (moves.every(([e]) => i.landings[e] === answer.landings[e])) return;
      tried++;
      if (passes(i)) out.push(moves.map(([e, t]) => `${e}: ${answer.landings[e]} -> ${t}`).join('; '));
    };
    if (!passes(answer)) out.push('!! the reference answer does not pass here');
    // one wire
    for (const e of ends) for (const t of [...terms, null]) attempt([[e, t]]);
    // two wires swapped
    for (let a = 0; a < ends.length; a++) for (let b = a + 1; b < ends.length; b++) attempt([[ends[a], answer.landings[ends[b]]], [ends[b], answer.landings[ends[a]]]]);
    // live and neutral of one cable end, moved together (bypassing a switch, fuse or isolator)
    const cableEnds = [...new Set(ends.map(e => e.split(':').slice(0, 2).join(':')))];
    for (const c of cableEnds) {
      const two = ends.filter(e => e.startsWith(`${c}:`) && !e.endsWith(':E')).slice(0, 2);
      if (two.length === 2) for (const t of terms) for (const u of terms) attempt([[two[0], t], [two[1], u]]);
    }
    // fuses
    for (const d of Object.values(answer.devices)) for (const amps of d.spec.props?.fuseOptions ?? []) {
      if (amps === d.state.fuse) continue;
      tried++;
      if (passes({ ...answer, devices: { ...answer.devices, [d.spec.id]: { ...d, state: { ...d.state, fuse: amps } } } })) out.push(`fuse ${d.spec.id}: ${d.state.fuse} -> ${amps}`);
    }
    console.log(`${id}: ${tried} tried, ${out.length} pass\n${out.join('\n')}`);
  }, 600_000);
});
