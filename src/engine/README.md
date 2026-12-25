# The engine

Works out what the player's wiring would really do. Pure TypeScript, no DOM, never edits its input. Use it only through `engine` in `index.ts`.

| File | Job |
|---|---|
| `circuit.ts` | What is inside every accessory. Turns an installation into a network of resistors. |
| `net.ts` | Solves the network. |
| `solve.ts` | Protection, events, device results, `isLive`. |
| `goals.ts` | Judges goals by behaviour. Never looks at the reference answer. |
| `inspect.ts` | Mo's walk round: live metal, bare live ends, missing earths, then everything in `routes.ts`. Worst first. |
| `routes.ts` | Which way the power comes and goes: past the main switch or a breaker, back to front, home down the earth. |
| `judge.ts` | One installation under judgement. Solves each switch position once and shares it. |
| `callouts.ts` | Call-outs: the job each cause leaves behind, mending, who a reading clears, and the best next test. |
| `trouble.ts` | A call-out's sound circuit, and whether its trouble is still there. |
| `check-callout.ts` | Is a call-out fair? For tests only. |
| `names.ts` | Plain names for things, for sentences the player reads. |
| `isolation.ts`, `instruments.ts`, `installation.ts`, `tables.ts` | Safe isolation, testers, building state and applying answers, cable data. |

Tests are in `tests/`. `kit.ts` has builders for a one-line job. `attack.test.ts` takes every mains job, moves its wires, and checks that nothing dangerous can pass. It works out "dangerous" for itself, without `inspect`. Every run tries each single wrong wire and a sample of the pairs. `FUZZ=1 npx vitest run src/engine/tests/attack.test.ts` tries every pair and takes a few minutes: run it after changing a safety rule or adding a job. New jobs are picked up automatically. `smart.ts` is a stand-in job for the smart switch, hunted along with the rest.

`callouts.test.ts` does the same for call-outs. It plays random moves on a guilty job, then the same moves on the job where a cleared suspect really did it, and the reading must differ there. It also makes a mess and checks that the hints still get to the end. `FUZZ=1` does 25 times as many. `cases.ts` has four stand-in cases.

## The model

- Mains is 230 V RMS behind a TN-C-S supply (Ze 0.35 Ω unless `ze` says otherwise), measured from true earth. Every load is a plain resistor.
- Cables, screws and contacts have small real resistances. The earth in twin and earth is thinner than the live cores, as in the real cable. So faults give believable currents, rings share load, and long runs drop volts.
- `solve` finds the quickest protective device that would act, opens it, solves again, and repeats until nothing else would. Events come out in that order, then the lasting ones (hot cables, live cases).

| Device | Acts when |
|---|---|
| MCB / RCBO | Instantly at 5x rating (B) or 10x (C). On overload above 1.13x. |
| RCBO / board RCD | Line and neutral differ by more than 30 mA. |
| Plug and spur fuse | Above 1.6x rating. |
| Main fuse, 100 A | Above 1.6x, and slowly, so anything downstream goes first. |
| Bulb | Above 1.4x its rated volts. |

**The smart switch** (`switch-smart`: L, N, OUT, E). Its electronics are a 1 W load across L and N. With proper mains there (195 to 265 V) it is awake, and `on` joins L to OUT. Asleep, that contact is open whatever `on` says.

- `solve(...).devices[id].working` is true while it is awake, on or off. That is the one to light its little LED from. `level` and `watts` are its own sip, not the lamp's.
- No neutral: dead switch, dark lamp, nothing trips. Live on OUT instead of L: the same, because L only gets live once it has switched.
- Switches start asleep and wake a round at a time. Protection acts before one can doze off, so closing onto a short bangs. One that cuts its own supply by switching on stays asleep, so it never flaps.
- When only the copper is being read (`inspect`, `isolation`), it counts as an ordinary switch that could close.

## Call-outs

`callouts` in `index.ts`. One circuit, several suspects, one guilty. Every answer comes from the same question: if it had been that one, with everything else as it stands, what would the player be seeing?

- `level` gives an ordinary job. It adds `isolated-first`, `mended`, `safe` and `no-waste` unless the case has its own. `callOut` on the level, and `culprit` on the installation, say who did it: keep both when copying, and never show them.
- **`mended`** is what stops a player going round the fault: it fails while the damaged cable, loose screw, dud appliance or dead fuse is still in there, however well things work. A wire put back by hand counts as mended. Nothing else is judged by the answer.
- **`no-waste`** goes by the first `accuse`. With none, it passes once the trouble is put right by hand.
- `accuse` counts as putting hands in, so mending on a live circuit is a slip, like touching a wire.
- Isolation and `wrong-breaker` go by the sound circuit, so a socket past a broken wire still belongs to its breaker.
- `mend` makes that one part as it should be. A shorted boiler blows its spur's fuse: mending the boiler brings a new fuse, but a new fuse alone goes again.
- **Readings are compared as a person would.** Volts: dark, some or full. Continuity: joined (under 2 Ω), poor (under 10), through something, or open. Insulation: over 1 MΩ or not. Clamp: flowing or not. Two readings either side of a line but close together count as the same. A test on a live circuit, or on an emptied terminal, clears nobody.
- `clearedByLooking` uses what runs and which breakers have dropped. Not bangs, and not a dimmer lamp, unless it is hardly glowing. A breaker that is down counts only while it would drop again if reset.
- Fuses can't be seen. If a suspect would have blown one, it is cleared only if the reading rules it out with the fuse whole and with it blown.
- `nextTest` tries things as they are, power on and off, then the main switch, then other switches, then wires. `set` and `land` on the clue say what to move first. It always counts the guilty one among those left, so wrongly crossing it off can't strand anybody. It is null once the trouble is put right.
- `par` counts tests only. Looking and flicking switches is free.
- Speed on a desktop: up to 14 ms for `checkGoals`, 2 ms to clear, 9 ms for `nextTest`, 38 ms for `par`. When a wire has to come off, `nextTest` takes about 35 ms and `par` 50. Reckon on several times that on a phone.

## Simpler than real life

Reg: say so where it matters.

- **Time is squashed.** An overload that might take an hour to trip, or a cable that takes minutes to overheat, happens at once. Between 1.13x and 1.45x a real breaker may or may not trip; ours does.
- **One device clears a fault.** A real dead short may take out the fuse, the breaker and the RCD together.
- **RCDs trip at 30 mA exactly.** Real ones trip somewhere between 15 and 30 mA.
- **A sleeping smart switch passes nothing.** Its contact stays open. A real one that keeps losing its supply would click on and off. With its N joined to the lamp's live side, it does get its watt home through the lamp, as real no-neutral switches do. The lamp stays dark and `inspect` fails it.
- **Resistors only.** No motors, inrush, power factor or arcs. LEDs dim smoothly in series; real ones may flicker or stay off.
- **Copper stays at 20 °C.** Hot cables really have about a fifth more resistance.
- **Cable capacity is clipped direct** (Reference Method C). No grouping, insulation or heat derating.
- **RCBOs and MCBs switch the line only.** The main switch, board RCD, FCU, DP and cooker switches cut both poles. Sockets cut the line.
- **Call-outs have one fault.** Real ones can have two, and some come and go. Ours are always there when you test.
- **A cable is mended whole.** No joints, no hunting along its length for the nail.
- **A bang is reported, not simulated.** No damage beyond the blown fuse or bulb.

## For level authors

**Power**
- No `supply` device: each consumer unit has a healthy supply behind it. `cu.IN.L` is live even with the main switch off, as in life. `cu.IN.E` is earthed.
- With a `supply`, nothing is live until the player wires it. Give it `state: { on: true }` or `startsLive` if it should be live on arrival.
- `met` and `pipe` are earthed only through what is wired to them.
- `plug-13a` with `on: true` means pushed into a sound socket on an RCD-protected circuit elsewhere. Don't give the plug itself a `load` if the player has to wire a flex to the lamp: that load is already connected. Put the load on an `appliance` or `light`.
- Everything is off by default. `startsLive` turns on the supply, board and ways only.
- `ze` above 0.8 is treated as a house on its own earth rod (TT). A plain breaker will not clear an earth fault there.

**Goals**
- Goals are judged with everything switched on, padlocks off, trips reset and today's blown fuses replaced. With two-way switches, "everything on" means any combination that works.
- `truth-table`: any trip fails the row. A row can also set a breaker: `{ 'cu.W1': false }`. Two-way and intermediate rockers have no marked "on", so a table that comes out exactly upside down (crossed strappers) passes too. List every combination of the switches.
- `earthed` allows up to 1 Ω unless you set `maxOhms`. Use 0.05 for main bonding.
- `ring` needs one single loop per conductor, through every named cable once. Its hint starts with what is wrong, then your text.
- `cable-ok` and `rating-ok` use the label watts at 230 V, so a 9.5 kW shower counts as 41.3 A. A 2.5 mm² ring may sit on 32 A, and so may a 2.5 mm² spur off a sound ring. Any safe rating passes, not only yours: 1.5 mm² lighting on a 16 A breaker is allowed.
- `polarity` on a lamp behind a switch is judged with the switch closed.
- `no-trip` also needs something on the board to be powered. A smart switch being awake doesn't count.
- With a smart switch, a failing `truth-table` or `works` starts with why it is asleep (“The smart switch is asleep, because its N isn’t joined to neutral.”), then your hint. So don't say that again in the hint. `working: ['sw']` in a row, or `works` on the switch, asks for it to be awake. `polarity` on the switch checks its L and N.
- `fault-found` goes by the last accusation.
- A goal about something already wired on arrival will already pass. Check the untouched board.
- `fuse-ok` only compares ratings, so start on the wrong fuse.

**Safety goals**
- Put `safe` on every mains job. It passes when `inspect` finds nothing, and fails with the worst issue's own sentence and place, not your `hint`.
- `inspect` tries every mix of up to six switches. Past that, it tries the mixes of the first six two-way switches, then each switch by itself. Breakers are on. If something trips, it looks at what a reset would bring back.
- An earth must reach the main earth without help from a switch or a breaker. Double insulated appliances and lights are excused; their socket or switch is not. A fitting with nothing on its L or N (a socket taken out of use) is ignored.
- By the copper alone, `inspect` also finds:
  - `always-live`: live past the board with the main switch off, or with every breaker off. Neutral has to go through the main switch too.
  - `earth-return`: load current going home down an earth, or neutral and earth joined anywhere past the origin.
  - The earth wire itself, bare or green and yellow, doing another wire's job from end to end: `live-end` if it carries live, `earth-return` if it carries neutral. Any other colour may be used for any job.
  - `borrowed-earth`: the board's main earth only gets there through an accessory. Any screw on the earth bar is fine.
  - `swapped`: live and neutral back to front at any light, socket, spur or appliance. One issue for each place they were swapped, pointing at that place. If a failing `polarity` goal already says so, `safe` doesn't say it again.
  - `half-fed`: live arrives and has no way home, so it looks dead.
  - `wrong-breaker`: a circuit moved off the breaker that fed it when the job began, or fed by two, or with its live from one breaker and its neutral from another. A smart switch sips too little to trip an RCBO on that. **It trusts the wiring you start with**, so a job where the player must move a circuit to another breaker needs a change here first.
  - `loose-neutral`: a bare end, or a damaged cable, left joined to neutral.
- It passes anything safe but unusual: the old two-wire drop to a smart switch kept in use with only the neutral coming in the new cable, two cables doing the same job side by side, an earth picked up from another circuit's accessory, live and neutral of one circuit taking different routes, a dead core tied to earth, supply and load neutrals crossed at a spur. If neatness matters, add a goal.
- `inspect` can be clean on arrival: a board that only trips, or isn't finished, may have nothing dangerous on it. So `safe` is never the only goal.
- `isolated-by` needs a switch that breaks both poles (FCU, DP or cooker switch, or the main switch). A light switch can never pass it. Swapping supply and load still isolates, so it passes. Use `joined` if the side matters.
- `isolated-first` needs at least one `touch`. Each circuit touched is judged by itself, and only tests on that circuit count. With the main switch off, any terminal on the board will do, if it has a wire in it. A terminal whose wires were taken out gives no reading (`measure` answers null); test the loose cores instead.
- Touching a wire (or getting a shock) before the circuit is proved dead is a slip. The breaker and padlock still count, but the proving and testing start again. A full isolation after that passes with `late: true`.

**Faults**
- A bad core or nail sits half way along its cable.
- `device` with `line-to-earth` is bare metal and bangs. Give it `ohms: 2000` for a damp element, which only drops an RCD.
- `core-to-core` below about 0.5 Ω bangs on any circuit. From about 10 Ω to 7 kΩ, line to earth trips an RCD quietly. Above that only an insulation test finds it.
- A neutral to earth fault trips an RCBO only while current is flowing.
- An earth core on a live terminal bangs or trips only if its other end finds a way back to earth or neutral. If it only meets a case or a switch box, no current flows, nothing trips, and the metal sits at 230 V. That is what real life does, and why `inspect` exists.
- `caseFault` with a good earth blows the fuse or trips the breaker. With no earth it does nothing except raise `case-live`.

## Where the numbers come from

- Twin and earth ratings and volt drop: BS 7671 Table 4D5, checked against [Eland Cables' copy](https://elandcables.com/media/3hoka0mu/table-4d5.pdf).
- Ring exception: BS 7671 Regulation 433.1.204, described in [IET Wiring Matters](https://electrical.theiet.org/wiring-matters/years/2024/103-november-2024/mythbuster-11-adapting-for-change/).
- Breaker limits of 1.13x and 1.45x: BS EN 60898, described by [TLC](https://tlc-direct.co.uk/Book/3.6.2.htm).
- Not checked against a primary source: flex ratings, the 0.75 and 25 mm² figures, conductor resistances, and the plug fuse limit of 1.6x (secondary sources agree on 1.6x, and on 0.75 flex at 6 A). Don't quote these to players without checking.
