/**
 * THE CONTRACT. Owned by the Head of Engineering.
 *
 * engine/  implements the physics + checking against these types (no DOM, no React)
 * content/ is pure data in these shapes
 * ui/      renders content and talks to the engine only through EngineApi
 *
 * Need a change? Additive, optional fields are fine: make them and say so in your report.
 * Anything breaking goes through the Head of Engineering.
 */

// ───────────────────────── Wires ─────────────────────────

/** UK harmonised colours, pre-2004 colours, and bench-lead colours. 'bare' = the bare cpc in twin & earth. */
export type WireColour =
  | 'brown' | 'blue' | 'green-yellow' | 'bare' | 'black' | 'grey'
  | 'old-red' | 'old-black'
  | 'bench-red' | 'bench-black';

export type Csa = 0.75 | 1 | 1.5 | 2.5 | 4 | 6 | 10 | 16 | 25;

/** "deviceId.terminalId", e.g. "rose1.LOOP" */
export type TerminalRef = string;

export interface CoreSpec {
  /** Unique inside its cable: 'L', 'N', 'E', 'G', ... */
  id: string;
  colour: WireColour;
}

export interface CableEnd {
  /** Where the sheath ends: the point the loose cores fan out from, in board coordinates (see Level.board). */
  x: number;
  y: number;
  /** Direction the cores fan out, degrees, 0 = right, 90 = down. */
  angle: number;
  /** Where the OTHER end goes, on a paper tag: "From consumer unit", "To switch", "To next light". */
  tag?: string;
  /** coreId → terminal it starts connected to. Missing = loose. */
  landed?: Record<string, TerminalRef>;
  /** Already terminated by someone else; the player cannot move these cores. */
  locked?: boolean;
}

export interface CableSpec {
  id: string;
  kind: 'twin-earth' | 'three-core-earth' | 'flex' | 'single' | 'tails';
  csa: Csa;
  /** If present the player picks the size from the van. `csa` is the starting choice. */
  csaOptions?: Csa[];
  lengthM: number;
  cores: CoreSpec[];
  ends: [CableEnd, CableEnd];
  /** Waypoints for the sheath between the two ends, board coordinates. */
  path?: Array<[number, number]>;
  /** False = hidden behind plaster (UI draws it ghosted). Default true. */
  surface?: boolean;
}

/** A free wire the player runs terminal to terminal (bench levels, links, bonding). */
export interface WireSpec {
  id: string;
  from: TerminalRef;
  to: TerminalRef;
  colour: WireColour;
  csa: Csa;
  lengthM?: number;
  locked?: boolean;
}

// ───────────────────────── Devices ─────────────────────────

/** Terminal ids per device type live in shared/devices.ts. That file is the single source of truth. */
export type DeviceType =
  // Yard bench, extra-low voltage
  | 'battery' | 'bulb-lv' | 'switch-lv' | 'resistor'
  // Origin
  | 'supply' | 'consumer-unit' | 'met' | 'pipe'
  // Lighting
  | 'ceiling-rose' | 'light' | 'switch-1way' | 'switch-2way' | 'switch-intermediate' | 'pull-cord' | 'switch-smart'
  // Power
  | 'plug-13a' | 'socket' | 'fcu' | 'dp-switch' | 'cooker-switch' | 'connector'
  // Fixed loads (oven, shower, hob, EV charger, fan, immersion...)
  | 'appliance';

export interface WaySpec {
  id: string;                       // 'W1'
  label: string;                    // 'Upstairs lights'
  kind: 'mcb' | 'rcbo' | 'spare';
  rating: number;                   // amps
  ratingOptions?: number[];         // the player chooses
  curve?: 'B' | 'C';
}

/** What is plugged in / hard wired. */
export interface LoadSpec {
  name: string;
  watts: number;
  /** Drawing hint: 'kettle' | 'toaster' | 'lamp' | 'telly' | 'heater' | 'oven' | 'hob' | 'shower' | 'fan' | 'ev' | 'immersion' | 'tree' ... */
  art: string;
  /** Class I needs an earth. Default true. */
  classI?: boolean;
  /** Line to metal case. Harmless-looking until the earth is missing. */
  caseFault?: boolean;
  /** Fuse in its plug. */
  fuse?: number;
}

export interface DeviceSpec {
  id: string;
  type: DeviceType;
  x: number;                        // centre, board coordinates
  y: number;
  label?: string;
  props?: {
    volts?: number;                 // battery
    ohms?: number;                  // resistor
    watts?: number;                 // lamps
    gangs?: 1 | 2;                  // sockets
    load?: LoadSpec;                // socket, plug-13a, appliance
    fuse?: number;                  // fcu, plug-13a
    fuseOptions?: number[];         // player chooses 3 / 5 / 13
    ways?: WaySpec[];               // consumer-unit
    boardRcd?: boolean;             // one RCD in front of all ways (older board)
    ze?: number;                    // supply external earth loop ohms (TN-C-S 0.35)
    metalPlate?: boolean;           // switch/socket faceplate that must be earthed
    pipe?: 'water' | 'gas' | 'oil';
    zone?: string;                  // bathroom zone it sits in
  };
  /** Initial operating state; missing keys take device defaults (everything off / open). */
  state?: Partial<DeviceState>;
}

export interface DeviceState {
  /** switches, sockets, FCUs, DP switches, supply main fuse, consumer unit main switch */
  on: boolean;
  /** consumer-unit: per way */
  ways: Record<string, { on: boolean; tripped?: boolean; locked?: boolean }>;
  /** fuse gone / bulb blown */
  blown: boolean;
  fuse: number;
  /** chosen rating per way when the level allows a choice */
  ratings: Record<string, number>;
  boardRcdTripped: boolean;
}

// ───────────────────────── Faults ─────────────────────────

export type Fault =
  | { id: string; kind: 'open-core'; cable: string; core: string }                         // snapped / never connected inside
  | { id: string; kind: 'core-to-core'; cable: string; cores: [string, string]; ohms: number } // nail through the cable, damp
  | { id: string; kind: 'loose-terminal'; terminal: TerminalRef; ohms: number }             // high resistance joint
  | { id: string; kind: 'device'; device: string; mode: 'open' | 'short' | 'line-to-earth'; /** line-to-earth only: how good the path is. Missing = bare metal, and it bangs. 2000 = damp: an RCD drops quietly, and only an insulation test finds it */ ohms?: number };

// ───────────────────────── Live installation (game state) ─────────────────────────

/** "cableId:0:coreId" — which end (0/1) of which core. */
export type CoreEndRef = string;

export interface Installation {
  devices: Record<string, { spec: DeviceSpec; state: DeviceState }>;
  cables: Record<string, { spec: CableSpec; csa: Csa }>;
  /** Where every core end is landed. null = loose. */
  landings: Record<CoreEndRef, TerminalRef | null>;
  /** Core ends the player (or the last sparky) has oversleeved. */
  sleeves: Record<CoreEndRef, WireColour>;
  wires: Record<string, WireSpec>;
  faults: Fault[];
  /** Call-outs only: the id of the guilty Cause, set when the job is created and never cleared. The engine's business: keep it when copying, don't show it. */
  culprit?: string;
}

// ───────────────────────── Solver output ─────────────────────────

export interface DeviceResult {
  /** Volts across the load, amps through it, watts used. */
  volts: number;
  amps: number;
  watts: number;
  /** 0 = dark, 1 = correct brightness, >1 = overdriven. */
  level: number;
  /** True when it is doing its job (0.85..1.15 of rated volts). */
  working: boolean;
  /** Exposed metal has become live. */
  caseLive?: boolean;
}

export type SimEvent =
  | { kind: 'mcb-trip'; device: string; way: string; reason: 'short-circuit' | 'overload'; amps: number }
  | { kind: 'rcd-trip'; device: string; way?: string; leakageMa: number }
  | { kind: 'fuse-blown'; device: string; amps: number }
  | { kind: 'main-fuse-blown'; device: string; amps: number }
  | { kind: 'bang'; at: TerminalRef; amps: number; cable?: string } // sparks and smoke here; `cable` = it happened inside that cable, `at` is its nearest terminal
  | { kind: 'cable-overheat'; cable: string; amps: number; capacity: number }
  | { kind: 'case-live'; device: string }
  | { kind: 'bulb-blown'; device: string };

export interface Solution {
  volts: Record<TerminalRef, number>;                            // relative to true earth
  devices: Record<string, DeviceResult>;
  coreAmps: Record<string, number>;                              // "cableId:coreId" and wire ids; signed from end 0 to end 1
  /** In the order they happen, so the UI can play them as a little drama. */
  events: SimEvent[];
  /** Installation after protection has operated (tripped ways etc). */
  settled: Installation;
}

// ───────────────────────── Instruments ─────────────────────────

export type Instrument = 'voltage-indicator' | 'continuity' | 'insulation' | 'clamp' | 'socket-tester' | 'proving-unit';

export interface Reading {
  value: number | null;
  /** What the display shows: "230 V", "0.31 Ω", ">999 MΩ", "OL" */
  display: string;
  /** Voltage indicator / socket tester LEDs. */
  lamps?: boolean[];
  /** Mo's one line translation: "Dead. As it should be." */
  meaning: string;
  /** The player did something dangerous, e.g. a continuity test on a live circuit. */
  hazard?: string;
}

// ───────────────────────── Goals ─────────────────────────

/** Switch positions for a scenario: deviceId → on. For 2-way, on = COM to L2. */
export type Positions = Record<string, boolean>;

export type Goal = { id: string; text: string; /** Shown when it fails: explain WHY, kindly. */ hint: string; optional?: boolean } & (
  | { kind: 'truth-table'; rows: Array<{ set: Positions; working?: string[]; dead?: string[] }> }
  | { kind: 'works'; device: string }                                    // with everything switched on
  | { kind: 'polarity'; device: string }                                 // line on line, neutral on neutral
  | { kind: 'switch-in-line'; switch: string }                           // not in the neutral
  | { kind: 'earthed'; device: string; maxOhms?: number }                // cpc continuous to the MET
  | { kind: 'sleeved'; coreEnd: CoreEndRef; colour: WireColour }
  | { kind: 'ring'; cables: string[] }                                   // L, N and cpc all continuous rings
  | { kind: 'cable-ok'; cable: string }                                  // Ib <= In <= Iz
  | { kind: 'rating-ok'; device: string; way: string; circuit: string[] }
  | { kind: 'fuse-ok'; device: string; expect: number }
  | { kind: 'no-trip' }
  | { kind: 'isolated-first' }                                           // safe isolation done before touching a live circuit
  | { kind: 'fault-found'; fault: string }
  | { kind: 'measure'; instrument: Instrument }                          // actually used it
  | { kind: 'joined'; a: TerminalRef; b: TerminalRef }                   // electrically continuous (bonding etc)
  | { kind: 'isolated-by'; device: string; switch: string }              // switch off = no live or neutral path left to the device
  | { kind: 'no-waste' }                                                 // call-outs: the first part they swapped was the guilty one
  | { kind: 'mended' }                                                   // call-outs: nothing broken is still in there, however well things work round it
  | { kind: 'safe' }                                                     // Mo's inspection: EngineApi.inspect finds nothing. On every mains job.
);

export interface GoalResult {
  id: string; pass: boolean; hint?: string;
  /** Where to look, so the UI can point at it. */
  at?: TerminalRef | CoreEndRef;
  /** Passed, but only after a slip (isolated properly, though not before the first touch). Costs the clean star. */
  late?: boolean;
}

/** Something that would hurt the next person, however well the job seems to work. */
export interface SafetyIssue {
  kind:
    | 'live-metal'      // metalwork or an earth terminal at a dangerous voltage, in any switch position
    | 'no-earth'        // an accessory, metal plate or Class I load whose earth doesn't reach the main earth
    | 'live-end'        // a bare core end that is, or can become, live; or an earth wire used as a live or neutral
    | 'swapped'         // live and neutral the wrong way round at a light, socket or appliance: it works, but off isn't off
    | 'always-live'     // reached by the supply without the main switch, or without a breaker, in the way
    | 'earth-return'    // load current goes home down an earth, or neutral and earth are joined past the origin, or a coloured wire stands in for earth
    | 'borrowed-earth'  // the board's own main earth only gets there through an accessory
    | 'half-fed'        // live arrives but there is no way home: it looks dead and isn't
    | 'wrong-breaker'   // moved off the breaker that fed it when the job began, or fed by two, or its neutral borrowed from another circuit
    | 'loose-neutral';  // a bare end, or a damaged cable, left joined to neutral
  at: TerminalRef | CoreEndRef;
  volts?: number;
  /** One plain sentence: what is wrong and who it would hurt. */
  hint: string;
}

/** What the player has done, oldest first. The UI records it; the engine judges it. */
export type Action =
  | { t: 'way'; device: string; way: string; on: boolean }
  | { t: 'main'; device: string; on: boolean }
  | { t: 'lock'; device: string; way: string }                           // padlock + "Danger: do not switch on" tag
  | { t: 'prove' }                                                       // tester on the proving unit
  | { t: 'measure'; instrument: Instrument; a: TerminalRef; b: TerminalRef; value: number | null }
  | { t: 'touch'; ref: string }                                          // moved a core or landed a wire
  | { t: 'shock'; at: TerminalRef }
  | { t: 'accuse'; fault: string | null }                                // pointed at a suspected fault. On a call-out: the id of the Cause they mended, right or wrong
  | { t: 'power-on' };

export interface IsolationReport {
  complete: boolean;
  /** identify → switch off → lock off & tag → prove tester → test dead (L-N, L-E, N-E) → prove tester again */
  steps: Array<{ id: 'off' | 'lock' | 'prove-before' | 'dead-ln' | 'dead-le' | 'dead-ne' | 'prove-after'; done: boolean }>;
}

// ───────────────────────── Engine API ─────────────────────────

export interface EngineApi {
  /** Build the starting state for a wiring level (also applies Level.starting landings and faults). */
  createInstallation(level: WiringLevel): Installation;
  /** Solve, operate protection, re-solve until settled. Pure: never mutates its input. */
  solve(inst: Installation): Solution;
  measure(inst: Installation, instrument: Instrument, a: TerminalRef, b: TerminalRef): Reading;
  /** Is there a dangerous voltage here right now? (Player is about to touch it.) */
  isLive(inst: Installation, terminal: TerminalRef): boolean;
  checkGoals(level: WiringLevel, inst: Installation, log: Action[]): GoalResult[];
  /** Mo's walk round with the tester. Worst first; empty = safe to leave. Behaviour only, over all switch positions. */
  inspect(level: WiringLevel, inst: Installation): SafetyIssue[];
  isolation(level: WiringLevel, log: Action[]): IsolationReport;
  /** Apply a level's reference answer. Used by tests and by "Show me, Mo". */
  applySolution(level: WiringLevel, inst: Installation): { inst: Installation; log: Action[] };
  /** Design aid. Reference method C, thermoplastic twin & earth. */
  cableCapacity(csa: Csa): number;
  voltDrop(csa: Csa, amps: number, metres: number): number;
}

// ───────────────────────── Content ─────────────────────────

export type Mood = 'happy' | 'thinking' | 'worried' | 'proud' | 'shocked' | 'cheeky';

export interface Line {
  /** character id, see content/characters.ts */
  who: string;
  text: string;
  mood?: Mood;
}

export interface Character {
  id: string; name: string; role: string; blurb: string;
  /** Drawing hints for the portrait artist: hair, clothes, props, palette. */
  look: string;
}

interface LevelBase {
  id: string;
  chapter: string;
  title: string;
  /** Where on Filament Row: a house number, "The Yard", "The Lamp & Flag". */
  address: string;
  client?: string;
  /** What you'll know by the end, one plain sentence. */
  learn: string;
  intro: Line[];
  /** Shown after success: the idea in 2 to 4 short sentences. */
  debrief: string;
  /** What changes in real life: Part P, who may do it, what the regs say. */
  realLife?: string;
  outro?: Line[];
  /** Someone on site pipes up in the moment. One picked at random; never on a shock (that stays serious). */
  reactions?: { bang?: Line[]; trip?: Line[]; works?: Line[] };
  /** Codex entries unlocked by finishing. */
  unlocks: string[];
  /** Pounds earned at three stars. */
  pay: number;
}

export interface WiringLevel extends LevelBase {
  kind: 'wiring';
  /** Board coordinate space. Landscape, normally 1200 x 760. */
  board: { w: number; h: number; scene: 'bench' | 'plaster-wall' | 'ceiling' | 'cupboard' | 'kitchen' | 'bathroom' | 'outside' };
  devices: DeviceSpec[];
  cables: CableSpec[];
  /** Wires already on the board. */
  wires?: WireSpec[];
  /** Free wires the player may run. Empty/absent = they only land cable cores. */
  wirePalette?: Array<{ colour: WireColour; csa: Csa; max?: number }>;
  sleevePalette?: WireColour[];
  faults?: Fault[];
  instruments?: Instrument[];
  /** Mains is already on when the player arrives: touching a live terminal hurts. */
  startsLive?: boolean;
  /** Call-outs only, filled in by `callouts.level`: who did it, and the circuit it is judged against. Not for the player. */
  callOut?: { call: CallOut; guilty: string };
  goals: Goal[];
  /** Escalating nudges, vaguest first. Taking one costs a little. */
  hints: string[];
  /** Coach marks for teaching levels, shown in order; each waits for its condition. */
  coach?: Array<{ text: string; point?: string /* terminal, core end, device or cable id */; until: CoachUntil }>;
  /** Reference answer, proven by the test suite. */
  solution: {
    landings?: Record<CoreEndRef, TerminalRef>;
    sleeves?: Record<CoreEndRef, WireColour>;
    wires?: Array<Omit<WireSpec, 'id'>>;
    removeWires?: string[];
    csa?: Record<string, Csa>;
    ratings?: Record<string, number>;                 // "deviceId.wayId" → amps
    fuses?: Record<string, number>;
    log?: Action[];                                   // isolation, measurements, accusation
  };
}

export type CoachUntil =
  | { landed: CoreEndRef }
  /** One or more wires to move, each with where it goes. The pointer moves along to the next one still to do. */
  | { land: Array<[CoreEndRef, TerminalRef]> }
  /** Joined by a wire, either way round. A device id on its own means any of its terminals. */
  | { wired: [string, string] }
  /** That cable has been swapped for at least this size. */
  | { atLeast: [string, Csa] }
  | { action: Action['t'] }
  | { switched: string } | { goal: string }
  /** That step of safe isolation is done, as things stand now. */
  | { isolation: IsolationReport['steps'][number]['id'] } | 'tap';

/** Click the hazards in an illustrated room. The artist draws a group for each hotspot id. */
export interface SpotLevel extends LevelBase {
  kind: 'spot';
  scene: 'dodgy-kitchen' | 'dodgy-lounge';
  hazards: Array<{ id: string; title: string; why: string; fix: string }>;
  /** Things that look suspicious but are fine. Teaches discernment. */
  redHerrings: Array<{ id: string; why: string }>;
  timeLimitS: number;
}

/** Drag fittings to the right place. */
export interface PlaceLevel extends LevelBase {
  kind: 'place';
  scene: 'bathroom-zones' | 'safe-zones';
  items: Array<{ id: string; label: string; art: string; allowed: string[]; why: string }>;
  slots: Array<{ id: string; label: string }>;
}

/**
 * Hands-on bench for ideas you feel before you name: volts, amps, watts, what a fuse is for.
 * No wiring. The player moves something, the meters and the picture answer at once.
 * Sums live in shared/lab.ts.
 */
export interface LabLevel extends LevelBase {
  kind: 'lab';
  steps: LabStep[];
}

export type LabRange = { min: number; max: number; start: number; step?: number };

export type LabStep = {
  id: string;
  /** What Mo asks you to do. One or two short sentences. */
  ask: string;
  /** Names the idea, once the player has just seen it happen. */
  learned: string;
  hint: string;
} & (
  /** Low-voltage bulb with a volts knob and (optionally) an ohms knob. Reach the target reading. */
  | { kind: 'dials'; volts: LabRange; ohms: LabRange; lock?: Array<'volts' | 'ohms'>; show: Array<'volts' | 'amps' | 'watts'>;
      target: { read: 'volts' | 'amps' | 'watts'; from: number; to: number } }
  /** Mains socket with an ammeter in front. Plug things in and compare. Done after `tryAtLeast` different ones. */
  | { kind: 'compare'; loads: LoadSpec[]; tryAtLeast: number }
  /** Read the rating plate, do the sum: how many amps? Pass within `tolerance` amps. */
  | { kind: 'work-out'; load: LoadSpec; tolerance: number }
  /** Same thin flex, two fuses. Turn up a fault current and see which gives up first, fuse or flex. Try both. */
  | { kind: 'fuse-or-flex'; flexAmps: number; fuses: number[]; amps: LabRange }
  /** Read the plate, choose a fuse, switch on. Too small pops; too big gets a "but look at that flex". */
  | { kind: 'pick-fuse'; load: LoadSpec; options: number[]; expect: number }
  /** A closed cable. Strip it, then tap every wire inside: its name lights up and `says` tells you its job. Done when all are tapped. */
  | { kind: 'strip'; cable: CableSpec['kind']; /** what's on the outside: "Grey cable, for inside walls" */ name: string; cores: Array<CoreSpec & { name: string; says: string }> }
  /** "Pass me the..." Things on a bench, each with its name printed. Mo asks, you hand it over. A wrong one says what it's really for, and he asks again. */
  | { kind: 'fetch'; things: BenchThing[]; asks: Array<{ ask: string; want: string; /** said on handing it over */ why: string }> }
  /** Real meters on real spots. What each one reads comes from shared/lab.ts benchRead. Done when every `tries` has been done (in that order if `inOrder`). */
  | { kind: 'test'; meters: BenchMeter[]; spots: BenchSpot[]; /** a light switch on the bench: spots marked 'switch' follow it */ lightSwitch?: boolean; tries: BenchTry[]; inOrder?: boolean }
  /** A little board. Switch the right breaker off; somebody switches it back on. Then do it again with a padlock, and watch them fail. */
  | { kind: 'lock-off'; ways: string[]; want: string; /** who comes along, a character id */ who: string; onTry: string; onLocked: string }
  /** A joint (or the Loop screw) with a live wire already in it, and lamps waiting. Push a wire in and that lamp lights: whatever goes in the joint is joined to everything in it. Done when all are in. */
  | { kind: 'join'; as: 'connector' | 'loop'; lamps: string[] }
  /** Loose wires, and tags or sleeves to put on them. The tester lamp beside each shows if it's live. A wrong tag says why. */
  | { kind: 'tag'; how: 'sleeve' | 'paper'; tags: string[]; wires: Array<{ id: string; colour: WireColour; /** what this wire is doing here: "Comes back from the switch" */ job: string; live: boolean; want: string; why: string }> }
  /**
   * One big breaker and the thing it feeds, to learn how to read it. In order: switch it off, switch it on, too much gets plugged in and it trips,
   * then reset it (all the way off first, then on). `says` is Mo at each one, pointing at the lever and the flag.
   */
  | { kind: 'breaker'; label: string; rating: number; load: LoadSpec; /** what tips it over */ extra: LoadSpec; says: { off: string; on: string; tripped: string; reset: string } }
  /**
   * A row of sockets fed from a board, with an amp reading on every length of cable (shared/lab.ts ringAmps).
   * 'one-way': the last length isn't connected. Plug everything in and the first length carries the lot and gets hot, while the breaker sits happy.
   * 'bring-home': same again, still hot. Join the last length to the board and watch the load share itself.
   * 'gap': a full ring, everything on. Snip any length. Every socket still works, and that's the trouble.
   */
  | { kind: 'ring'; goal: 'one-way' | 'bring-home' | 'gap'; sockets: string[]; loads: LoadSpec[]; csa: Csa; breaker: number }
  /** Read the plate, pick a breaker and a cable, switch on. Judged by shared/lab.ts sizeUp. One option in a list means it's fixed. */
  | { kind: 'size-up'; load: LoadSpec; breakers: number[]; cables: Csa[] }
  /** Fittings, and water to throw at them (shared/lab.ts staysDry). Pick one, wet it, see if it goes bang. Done when every `tries` has been done. */
  | { kind: 'splash'; fittings: Array<{ id: string; name: string; art: string; /** second figure of the IP number, 0 = none */ ip: number; says: string }>; tries: Array<{ fitting: string; water: Water; say: string }> }
  /**
   * A long run of joints with one break hidden in it, somewhere new each go. Tap a joint and the tester lights (power gets this far) or stays dark.
   * What's been cleared greys out. Done when the break is pinned between two neighbours. `par` = tests needed if you keep halving it.
   */
  | { kind: 'halve'; joints: number; par: number; /** Mo: found it within par, and found it the long way */ says: { quick: string; slow: string } }
  /** The bathroom from Des's job, zones hidden. Tap each place: its zone colours in, with its name and why. Done when all are found. */
  | { kind: 'zones'; places: Array<{ slot: 'zone-0' | 'zone-1' | 'zone-2' | 'outside' | 'beyond'; name: string; says: string }> }
);

export type Water = 'drips' | 'splash' | 'jet' | 'under';

/** `art` names a drawing: 'tester' 'proving-unit' 'continuity' 'insulation' 'padlock' 'snips' 'screwdriver' 'volt-pen' 'connector' 'sleeve' 'cable-grey' 'cable-three-core' 'flex' 'tails' 'earth-wire'. */
export interface BenchThing { id: string; name: string; art: string; /** what it's for, said when it's tapped or handed over by mistake */ says: string }
/** `broken`: flat battery or a snapped lead. It reads dead on everything, live or not. That's the lesson. */
export interface BenchMeter { id: string; instrument: Instrument; name: string; broken?: boolean }
export interface BenchSpot {
  id: string; name: string; art: 'proving-unit' | 'socket' | 'cable' | 'rose-loop' | 'rose-live' | 'rose-neutral';
  /** 'switch' = live only while the bench's light switch is on. */
  live: boolean | 'switch';
  /** Dead cables only: what a dead-circuit meter finds. 'nailed' leaks from live to earth, 'cut' isn't joined up. Default good. */
  wiring?: 'good' | 'nailed' | 'cut';
}
export interface BenchTry { meter: string; spot: string; /** with the bench's light switch like this */ light?: 'on' | 'off'; /** Mo, the moment it's done */ say: string }

export type Level = WiringLevel | SpotLevel | PlaceLevel | LabLevel;

// ───────────────────────── Call-outs ─────────────────────────

/**
 * One thing that could be behind a customer's trouble. All of a call-out's causes are its suspects: the player sees every name,
 * and one of them, picked afresh each visit, is guilty.
 */
export interface Cause {
  id: string;
  /** On the list of suspects, in words the customer would follow: "The cable from socket 1 to socket 2", "The kettle". */
  name: string;
  /** Where to tap to blame it: a device, cable or terminal id. Two causes may share one; the UI then asks which. */
  at: string;
  /** What's wrong when this one's guilty. Any mix; at least one. */
  faults?: Fault[];
  /** Somebody's handiwork: core ends that sit somewhere other than where the sound circuit has them. null = fallen out. */
  landings?: Record<CoreEndRef, TerminalRef | null>;
  /** deviceId → state it's found in: { blown: true }. */
  state?: Record<string, Partial<DeviceState>>;
  /** The button that puts it right: "Fit a new cable", "Tighten the screw". */
  mend: string;
  /** Pounds for the part. Charged whether or not it needed changing. */
  cost: number;
  /** An extra thing the customer mentions when it's this one. A real clue, never the answer. */
  says?: Line;
  /** Mo, once it's proved: what it was, and the reading that gave it away. */
  told: string;
}

/** A customer, a sound circuit, and four to six things that could have gone wrong with it. */
export interface CallOut {
  id: string;
  title: string;
  address: string;
  client: string;
  /** What this one teaches about finding faults, one plain sentence. */
  learn: string;
  /** The phone call. True whichever cause is guilty. */
  ring: Line[];
  /** The circuit as it should be: wired, working and safe. Goals are what "mended" means; the engine adds the ones every call-out has. */
  circuit: Pick<WiringLevel, 'board' | 'devices' | 'cables' | 'wires' | 'goals'>;
  instruments: Instrument[];
  causes: Cause[];
  reactions?: LevelBase['reactions'];
  outro?: Line[];
  realLife: string;
  pay: number;
}

/** A test worth doing next, and what it would settle. */
export interface Clue {
  instrument: Instrument;
  a: TerminalRef;
  b: TerminalRef;
  /** Voltage tester: power on. Dead-circuit meters: isolated first. */
  power: 'on' | 'off';
  /** Switches to move first, as in a truth table: { kettle: true }, or { cu: false } for the main switch. Missing = leave them as they are. */
  set?: Positions;
  /** Wires to move first, with the power off. null = take it off; a terminal = put it back there. Missing = leave them as they are. */
  land?: Record<CoreEndRef, TerminalRef | null>;
}

/** Exported from src/engine/index.ts as `callouts`. Pure, like the rest of the engine. */
export interface CallOutApi {
  /** The job as the player finds it: the sound circuit, this cause's trouble, live, with the shared goals added. */
  level(call: CallOut, guilty: string): WiringLevel;
  /** Fit the new part (or tighten the screw). Cures this cause's trouble if it's there; a sound part swapped changes nothing. */
  mend(call: CallOut, inst: Installation, cause: string): Installation;
  /** Suspects this reading clears: had they been guilty, with everything else as it stands, it would have read differently. */
  clearedByTest(call: CallOut, inst: Installation, instrument: Instrument, a: TerminalRef, b: TerminalRef): string[];
  /** Suspects cleared by what can be seen: what runs, what's dead and what trips, with things switched as they are. */
  clearedByLooking(call: CallOut, inst: Installation): string[];
  /** The test that best splits the suspects left. null once there's nothing left to split. */
  nextTest(call: CallOut, inst: Installation, left: string[]): Clue | null;
  /** Fewest tests that pin this one down when you always split what's left. Shown afterwards, never as a target. */
  par(call: CallOut, guilty: string): number;
}

export interface Chapter { id: string; title: string; strap: string; /** one sentence */ about: string; levels: string[] }

/** Sparkopedia page. */
export interface CodexEntry {
  id: string;
  title: string;
  group: 'Basics' | 'At the board' | 'Lighting' | 'Sockets & power' | 'Safety' | 'Testing' | 'Tools' | 'Rules';
  /** "The junction box that pretends to be a light fitting." */
  oneLiner: string;
  /** Plain paragraphs. **bold** allowed, nothing else. */
  body: string[];
  /** Labelled cutaway. `art` names a drawing; pins explain its parts, matched by id. */
  diagram?: { art: string; pins: Array<{ id: string; label: string; text: string }> };
  facts?: Array<{ k: string; v: string }>;
  myth?: { claim: string; truth: string };
  related?: string[];
}

export interface QuizQuestion {
  id: string; topic: string;
  q: string; options: string[]; answer: number;
  why: string;
  /** The job that teaches this, in its own words or on a page it stamps. Don't ask until it's done. Missing = fair game from the start. */
  after?: string;
}

export interface GameContent {
  characters: Character[];
  chapters: Chapter[];
  levels: Level[];
  codex: CodexEntry[];
  quiz: QuizQuestion[];
  /** After the finale: a bench on hunting faults, then the phone keeps ringing. Not campaign jobs. */
  callouts?: { bench: LabLevel; cases: CallOut[] };
}
