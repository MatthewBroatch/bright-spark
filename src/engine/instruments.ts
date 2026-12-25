import type { Installation, Instrument, Reading, TerminalRef } from '../shared/types';
import { build } from './circuit';
import { settle, solve } from './solve';

const LED_STEPS = [12, 24, 50, 120, 230];
const TESTER_OHMS = 300_000;

const round = (x: number, dp: number) => Number(x.toFixed(dp));

export function measure(inst: Installation, instrument: Instrument, a: TerminalRef, b: TerminalRef): Reading {
  switch (instrument) {
    case 'proving-unit':
      return { value: MAINS, display: `${MAINS} V`, lamps: LED_STEPS.map(() => true), meaning: 'Every light works, so you can believe what the tester says next.' };
    case 'voltage-indicator': return voltage(inst, a, b);
    case 'continuity': return continuity(inst, a, b);
    case 'insulation': return insulation(inst, a, b);
    case 'clamp': return clamp(inst, a, b);
    case 'socket-tester': return socketTester(inst, a);
  }
}
const MAINS = 230;

const nowhere: Reading = { value: null, display: '---', meaning: 'The probes are not touching anything.' };

/** A terminal whose wires have been taken out. A screw that never had one is the level's business, not ours. */
function emptied(inst: Installation, ref: TerminalRef): boolean {
  const had = Object.values(inst.cables).some(({ spec }) => spec.ends.some(e => Object.values(e.landed ?? {}).includes(ref)));
  const has = Object.values(inst.landings).includes(ref) || Object.values(inst.wires).some(w => w.from === ref || w.to === ref);
  // Every earth screw at the board is the same bar, so it is never empty.
  return had && !has && !(ref.endsWith('.E') && inst.devices[ref.split('.')[0]]?.spec.type === 'consumer-unit');
}

function voltage(inst: Installation, a: TerminalRef, b: TerminalRef): Reading {
  const { circuit: { net } } = settle(inst);
  const [na, nb] = [net.index.get(a), net.index.get(b)];
  if (na === undefined || nb === undefined) return { ...nowhere, lamps: LED_STEPS.map(() => false) };
  net.join(na, nb, TESTER_OHMS);
  const v = net.solve();
  const volts = Math.abs(v[na] - v[nb]);
  const value = round(volts, volts < 25 ? 1 : 0);
  const lamps = LED_STEPS.map(s => volts >= 0.85 * s);
  // Dark because there is nothing there to light it: that is no reading at all, so it proves nothing.
  if (volts < LED_STEPS[0] && (emptied(inst, a) || emptied(inst, b))) {
    return { value: null, display: '---', lamps, meaning: 'Dark, but there’s no wire in that terminal any more. Test where the wires are, even if the ends are loose.' };
  }
  const meaning =
    volts > 200 ? 'Live. Full mains between these two.'
    : volts > 50 ? 'Live, but not a full mains reading. Something odd is feeding this.'
    : volts >= 1 ? 'Only a few volts. Not enough to hurt you.'
    : 'Reads dead. Only trust that if you prove the tester before and after.';
  return { value, display: `${value} V`, lamps, meaning };
}

/** A reason not to put a resistance tester here, or null. */
function liveHazard(inst: Installation, a: TerminalRef, b: TerminalRef): Reading | null {
  const { circuit: { net }, v } = settle(inst);
  const [na, nb] = [net.index.get(a), net.index.get(b)];
  if (na === undefined || nb === undefined) return nowhere;
  const volts = Math.max(Math.abs(v[na]), Math.abs(v[nb]), Math.abs(v[na] - v[nb]));
  if (volts > 50) {
    return { value: null, display: 'LIVE', meaning: 'This circuit is live. Isolate it first.', hazard: 'You put a dead-circuit tester across live mains. In real life that can blow up in your hand.' };
  }
  if (Math.abs(v[na] - v[nb]) > 1) {
    return { value: null, display: 'V', meaning: 'There is voltage here, so the ohms would be nonsense. Disconnect the supply first.', hazard: 'You did a dead test on a circuit that is still powered.' };
  }
  return null;
}

function passiveOhms(inst: Installation, a: TerminalRef, b: TerminalRef): number {
  const { net } = build(settle(inst).settled, { powered: false, asleep: 'all' });
  return net.ohms(net.index.get(a)!, net.index.get(b)!);
}

function continuity(inst: Installation, a: TerminalRef, b: TerminalRef): Reading {
  const hazard = liveHazard(inst, a, b);
  if (hazard) return hazard;
  const ohms = passiveOhms(inst, a, b);
  if (ohms > 100_000) return { value: null, display: 'OL', meaning: 'Open circuit. Nothing joins these two.' };
  const value = round(ohms, ohms < 10 ? 2 : ohms < 100 ? 1 : 0);
  const display = value >= 1000 ? `${round(value / 1000, 2)} kΩ` : `${ohms < 10 ? value.toFixed(2) : value} Ω`;
  const meaning =
    ohms < 2 ? 'A good, unbroken path.'
    : ohms < 10 ? 'Joined, but higher than it should be. Look for a loose screw or a very long run.'
    : 'Joined, but through something: a lamp, an appliance or a bad joint.';
  return { value, display, meaning };
}

function insulation(inst: Installation, a: TerminalRef, b: TerminalRef): Reading {
  const hazard = liveHazard(inst, a, b);
  if (hazard) return hazard;
  const megohms = passiveOhms(inst, a, b) / 1e6;
  if (megohms > 999) return { value: 999, display: '>999 MΩ', meaning: 'Excellent. The insulation is keeping these two well apart.' };
  const value = round(megohms, 2);
  const meaning =
    megohms >= 1 ? 'Passes: 1 MΩ is the least we accept. New cable should be far higher.'
    : megohms >= 0.0001 ? 'Too low. Either something is still connected, or the insulation is damaged.'
    : 'These two are touching. That is a short, a switch or an ordinary joint.';
  return { value, display: `${value.toFixed(2)} MΩ`, meaning };
}

/** Clamp round one conductor. Give a core end, a wire id, or a terminal (reads the busiest conductor there). A cable id reads the whole cable. */
function clamp(inst: Installation, a: TerminalRef, b: TerminalRef): Reading {
  const s = solve(inst);
  const ends = new Map<string, string[]>();
  for (const [end, t] of Object.entries(inst.landings)) {
    const [cable, , core] = end.split(':');
    const key = `${cable}:${core}`;
    ends.set(key, [...(ends.get(key) ?? []), end, ...(t ? [t] : [])]);
  }
  for (const w of Object.values(inst.wires)) ends.set(w.id, [w.id, w.from, w.to]);

  let amps: number;
  let whole = false;
  if (inst.cables[a]) {
    whole = true;
    amps = Math.abs(inst.cables[a].spec.cores.reduce((sum, c) => sum + (s.coreAmps[`${a}:${c.id}`] ?? 0), 0));
  } else {
    const at = [...ends].filter(([, refs]) => refs.includes(a));
    if (!at.length) return { ...nowhere, meaning: 'There is no conductor in the jaws.' };
    const both = at.filter(([, refs]) => b !== a && refs.includes(b));
    amps = Math.max(...(both.length ? both : at).map(([key]) => Math.abs(s.coreAmps[key] ?? 0)));
  }
  const value = round(amps, amps < 1 ? 3 : 1);
  const meaning = whole
    ? (amps < 0.005 ? 'Out and back cancel exactly. Nothing is leaking.' : 'Out and back do not match. The rest is getting home another way.')
    : (amps < 0.005 ? 'No current flowing.' : 'That is the current in this conductor right now.');
  return { value, display: amps < 1 ? `${round(amps * 1000, 0)} mA` : `${value.toFixed(1)} A`, meaning };
}

/** Lamps are [line to neutral, line to earth, neutral to earth]. Correct is on, on, off. */
function socketTester(inst: Installation, ref: TerminalRef): Reading {
  const id = ref.split('.')[0];
  const { circuit: { net }, settled } = settle(inst);
  if (settled.devices[id]?.spec.type !== 'socket') {
    return { value: null, display: '---', lamps: [false, false, false], meaning: 'This tester only fits a 13 amp socket.' };
  }
  const [l, n, e] = [net.node(`${id}~out`), net.node(`${id}.N`), net.node(`${id}.E`)];
  net.join(l, n, 100_000);
  net.join(l, e, 100_000);
  net.join(n, e, 100_000);
  const v = net.solve();
  const lamps = [v[l] - v[n], v[l] - v[e], v[n] - v[e]].map(x => Math.abs(x) > 160);
  const verdict: Record<string, [string, string]> = {
    '110': ['CORRECT', 'Line, neutral and earth all present. It cannot spot neutral and earth swapped, so test that another way.'],
    '100': ['NO EARTH', 'Works, but there is no earth. If a case goes live, nothing will save you.'],
    '010': ['NO NEUTRAL', 'Line is here, but the way back is missing.'],
    '101': ['L-N SWAPPED', 'Line and neutral are the wrong way round.'],
    '011': ['L-E SWAPPED', 'Line is on the earth terminal. Do not plug anything in.'],
    '000': ['NO POWER', 'Nothing at all. Off, tripped, or no live here.'],
  };
  const [display, meaning] = verdict[lamps.map(Number).join('')] ?? ['FAULT', 'The lights make no sense, so neither does the wiring.'];
  return { value: null, display, lamps, meaning };
}
