# The engine

Works out what the player's wiring would really do. Pure TypeScript, no DOM, never edits its input. Use it only through `engine` in `index.ts`.

| File | Job |
|---|---|
| `circuit.ts` | What is inside every accessory. Turns an installation into a network of resistors. |
| `net.ts` | Solves the network. |
| `solve.ts` | Protection, events, device results, `isLive`. |
| `goals.ts` | Judges goals by behaviour. Never looks at the reference answer. |
| `isolation.ts`, `instruments.ts`, `installation.ts`, `tables.ts` | Safe isolation, testers, building state and applying answers, cable data. |

Tests are in `tests/`. `kit.ts` has builders for a one-line job.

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

## Simpler than real life

Reg: say so where it matters.

- **Time is squashed.** An overload that might take an hour to trip, or a cable that takes minutes to overheat, happens at once. Between 1.13x and 1.45x a real breaker may or may not trip; ours does.
- **One device clears a fault.** A real dead short may take out the fuse, the breaker and the RCD together.
- **RCDs trip at 30 mA exactly.** Real ones trip somewhere between 15 and 30 mA.
- **Resistors only.** No motors, inrush, power factor, electronics or arcs. LEDs dim smoothly in series; real ones may flicker or stay off.
- **Copper stays at 20 °C.** Hot cables really have about a fifth more resistance.
- **Cable capacity is clipped direct** (Reference Method C). No grouping, insulation or heat derating.
- **RCBOs and MCBs switch the line only.** The main switch, board RCD, FCU, DP and cooker switches cut both poles. Sockets cut the line.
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
- `no-trip` also needs something on the board to be powered.
- `fault-found` goes by the last accusation. `isolated-first` needs at least one `touch`, and the dead tests must be on the circuit being worked on.
- A goal about something already wired on arrival will already pass. Check the untouched board.
- `fuse-ok` only compares ratings, so start on the wrong fuse.

**Faults**
- A bad core or nail sits half way along its cable.
- `core-to-core` below about 0.5 Ω bangs on any circuit. From about 10 Ω to 7 kΩ, line to earth trips an RCD quietly. Above that only an insulation test finds it.
- A neutral to earth fault trips an RCBO only while current is flowing.
- `caseFault` with a good earth blows the fuse or trips the breaker. With no earth it does nothing except raise `case-live`.

## Where the numbers come from

- Twin and earth ratings and volt drop: BS 7671 Table 4D5, checked against [Eland Cables' copy](https://elandcables.com/media/3hoka0mu/table-4d5.pdf).
- Ring exception: BS 7671 Regulation 433.1.204, described in [IET Wiring Matters](https://electrical.theiet.org/wiring-matters/years/2024/103-november-2024/mythbuster-11-adapting-for-change/).
- Breaker limits of 1.13x and 1.45x: BS EN 60898, described by [TLC](https://tlc-direct.co.uk/Book/3.6.2.htm).
- Not checked against a primary source: flex ratings, the 0.75 and 25 mm² figures, conductor resistances, and the plug fuse limit of 1.6x (secondary sources agree on 1.6x, and on 0.75 flex at 6 A). Don't quote these to players without checking.
