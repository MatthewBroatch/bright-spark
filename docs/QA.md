# Snag list: Bright Spark, second playtest (phone first)

Tester: Snag, 24 and 25 December 2026. A local copy of `main` on port 5280. The phone run began on `505d78b`; hints, unsafe wiring and the desktop and landscape checks are on `d45aaf4`. The live site was not played this time. Phone 390x844, landscape 844x390, PC 1280x800 (some checks 1366x768 and 1440x900). Touch was simulated in a desktop browser, not a real phone.

## Verdict

**Not ready. Fix U1 to U3 before the next publish.** Three wrong wirings get "It works and it's safe", one of which leaves a socket live with everything switched off.

The rest is much better. All 17 jobs can be finished on a phone. The three things the CPTO got stuck on (meter tails, which screw is which, what counts in Dead Certain) are fixed. Nothing found leaves no way out, but N1 to N5 come close.

- **Blockers:** U1, U2, U3.
- **Majors:** N1 to N6 and S21.

## Ranked: could strand a player

### N1. major · Dot · PC: Mo's bubble covers the thing Mo tells you to tap
- Power Shower, 1280x800: pick 45 A, press **Next**. Mo says "Tap this one to swap it". The cable size is under the bubble and clicking there does nothing.
- At 1366x768 it sits under the **I've got this** button, so the click would turn Mo off for the whole job (found by hit test).
- Way out: drag the picture. Nothing says so. At 1440x900 it is in view.
- Expected: the bubble never covers its own target.

### N2. major · Dot · PC: Nan's Lamp hides the earth pin Mo asks for
- 1366x768 (seen) and 1280x800 (hit test), third coach step: "Green and yellow is earth. Top pin." The top pin is completely under the bubble.
- A blind drag still lands. A tap, core then pin, cannot reach it.

### N3. major · Dot · Phone: the tester panel covers what you are told to probe
- The Big Switch-On: the panel covers the breakers Mo names. Taps go to the panel and nothing happens. Dead Certain's opening view does much the same.
- Way out: drag the picture up. Nothing says so. S21 is the same trouble on the PC.

### N4. major · Dot · Undo leaves Mo's hint behind
- Seen in First Light, The Board, Dark Since Tuesday, Up the Wooden Hill and Power Shower.
- First Light: add two wires as told, press **Undo**, add the third. Mo says "That's a loop. Connect it and see." with a wire missing.
- The Board: undo the main earth and Mo asks for the breaker number with the earth loose.
- Expected: the hint steps back to the first job not done. Wiring out of order is fine in every job tried.

### N5. major · Dot · Dead Certain: Switch on half way undoes your isolation without saying
- Press **Switch on, test** after padlocking. The padlocks go, the board stays live, Mo jumps to "Prove it", and the next test ends in a shock.
- Expected: say the padlocks came off and go back to "switch off".

## Ranked: dangerous wiring passes

All three were done by hand on the phone and still pass the engine on `d45aaf4`. Owner: Ohm, with Reg for goals.

### U1. blocker · The Board: meter tails on the sockets breaker
- Put both meter tails on the sockets breaker's L and N instead of the main switch. Power on.
- Expected: fail. Actual: three stars. With the main switch and breakers off, the socket is still live.

### U2. blocker · The Board: live and neutral swapped at the sockets breaker
- Swap the sockets cable's brown and blue at the board. "It works and it's safe. Clean and tidy." The whole circuit is reversed polarity.

### U3. blocker · Room for One More: fed from before the main switch
- New room's brown on the main switch input, its blue on the earth bar. Passes. No breaker protects it, the main switch can't turn it off, and its current goes home down the earth.

Lesser, engine only (minor): the main earth moved off the earth bar to an accessory earth passes; crossed supply and load neutrals at the spur pass; a damaged cable's single core put back on neutral or earth passes; the finale's street cable can be fed from the wrong breaker.

## Other majors

### N6. major · Dot · Phone, Two Bulbs: the card says the opposite of what you see
- Press **Connect it** on the starting wiring. Both bulbs glow dimly. The card says "Power gets as far as the bulb, then has nowhere to go." (`src/ui/phone/show.ts`). The PC job sheet says it correctly.

## Minors

| Id | Where | What | Owner |
|---|---|---|---|
| M1 | Phone | **Back to it** stays zoomed on one screw, with the place to fix off screen | Dot |
| M2 | Phone | **See the whole job** makes screws about 9 px across and 14 px apart | Dot |
| M3 | Cards | Dangerous states titled "Nearly" (live kettle case); "Not yet" card saying "Nearly there" | Dot, Reg |
| M4 | Nan's Lamp | Mo moves on after a wire lands on the wrong screw | Dot |
| M5 | Dead Certain | A dead test on a terminal with nothing in it still ticks | Ohm |
| M6 | Dead Certain, I Only Hung a Picture | Tip cards cover Mo's bubble and buttons | Dot |
| M7 | I Only Hung a Picture | Tapping "move the other probe to earth" starts a new pair instead | Dot |
| M8 | Power Shower | "Sum first" stays after you pick 45 A, until **Next** | Reg, Dot |
| M9 | All jobs | **I've got this** turns Mo off for the whole job, not just that tip | Dot |
| M10 | Watts What | Plates say "Must be earthed", "Double insulated", "50 Hz" before these are taught | Reg |
| M11 | Up the Wooden Hill | "It's on, but not the way the job wants it" while the light is dark | Reg |
| M12 | Phone | **Show current** is clipped on the toolbar | Dot |

## The first report's items

| Item | Now | How checked |
|---|---|---|
| B1 earth on a live terminal | **Fixed** | Engine, five cases; The Board by hand |
| B2 spur and isolator bypass | **Fixed** | Engine; spur by hand |
| B3 loose live ends, crossed neutrals | **Fixed**, bar the lesser cases under U3 | Engine |
| S1 double click takes a hint | Fixed | Code: 0.7 s guard |
| S2 "Nothing doing" with lit bulbs | Fixed on PC; see N6 for phone | By hand |
| S3 "Right first time" on a second go | Fixed | Code: separate second-go lines |
| S4 bubble over the switch | Fixed for that step; see N1, N2 | By hand, 1280x800 |
| S5 + and - step too far | Fixed | By hand |
| S6 probe swallows the next tap | Fixed | By hand, PC and phone |
| S7 ticks for the wrong circuit | Fixed | By hand |
| S8 plug L and lamp plate rings | Fixed | By hand |
| S9 main switch not marked | Fixed | Seen |
| S10 nothing to choose | Fixed | By hand |
| S11 bare earths unsleeved for 3 stars | **Still there** | By hand |
| S12 fork in toaster | Fixed | By hand |
| S13 card opens scrolled down | Fixed where seen (phone, PC finale) | Seen |
| S14 "blue brown" | Fixed | Seen |
| S15 connector only takes the screw | Fixed | Dragged onto a lever |
| S16 sleeve invisible in connector | Fixed | Seen at 1280x800 |
| S17 cable tags | Changed: same tags, intro now explains them | Seen |
| S18 supply and load wording | Fixed | Read spur, quiz, Power Shower text |
| S19 Power Shower ring and label | Fixed; see N1 | Seen at 1280x800 |
| S20 bathroom labels covered | Fixed | By hand |
| S21 panel covers socket 2 (PC) | **Still there** (major) | Hit test and seen, 1280x800 |
| S22 That's it! not taught | Fixed | By hand |
| S23 which core comes off | Changed: a chooser now asks | By hand |
| S24 finale never says make safe | Fixed | Seen |
| S25 finale title and caption | Fixed | Seen, phone and 1280x800 |
| S26 neutrals share a bar | Fixed | Read The Board text |
| S27 main earth overstated | Fixed | Read debrief |
| S28 105, drilling zones, sleeving | Fixed | Read text |
| S29 touch before isolating | Fixed: warns, job passes with one star | By hand |
| S30 broken loop drawing | Changed: wire reaches the holder, stops just above the screw | Seen |
| S31 Blank pin | Changed: pin fixed; the RCD still has no neutral of its own | Seen |
| S32 tea break too early | Fixed on a fresh save | By hand |
| S33 Shed toolbar cut off | Fixed | Seen at 1280x800 |
| S34 letters pile up | Mostly fixed: one tag at socket 2 still tucks under another | Seen |

## PC and landscape

- The PC looks no worse, apart from N1 and N2. Those are the thing to fix first if the PC is the favourite.
- Landscape (844x390): intro, First Light and The Board looked right, and no coach target was under the bubble. "Tap to skip" sits over **Snips** (minor). No job was finished in landscape.

## Five changes that would add the most fun

1. **Show the danger.** When a job fails, the live thing glows and Mo touches the tester to it.
2. **More benches like Watts What**, before Power Shower, the ring and the bathroom.
3. **Call-outs after the finale:** one planted fault, scored on how few tests you needed.
4. **Make guesses cost something:** a wrong **That's it!** uses up a new cable.
5. **Dares on finished jobs:** break it on purpose and watch what happens, safely.

## What was checked, and what wasn't

- All 17 jobs finished on the phone, mostly by tap and drag. Some fixes used the dev helper `__spark.land`, because the test tool's drag jumps in one go and some jobs don't register it.
- Unsafe wiring hunt: `src/qa/unsafe-passes.test.ts` moves one wire, swaps pairs, moves a live and neutral together and changes fuses. It does not try two unrelated wires, extra jumpers, sleeves, ratings or cable sizes. Run it with `$env:FUZZ=1; npx vitest run src/qa`.
- Bubble check: every coach step with a ring, at 1366x768, 1280x800 and 844x390, by jumping to the step. N1 and N2 were then seen by hand. Steps without a ring were not checked.
- Not tested: a real phone, sound, Firefox and Safari, the live site, keyboard only, reduced motion, the Shed dares, a second read of the Sparkopedia and quiz, and the tea break after finishing jobs.

---

# First playtest (desktop), kept for detail

Statuses are in the table above. The text below is as filed on 24 December.

Build tested: commit `89a463d`, stable copy on port 5280. Desktop only (1280x800 and 1440x900). Tester: Snag, 24 December 2026.

## Verdict

**Don't ship another release until B1 and B2 are fixed.** The game is good: all 17 jobs can be finished by hand with real pointer input, nearly all of them teach before they ask, Watts What, Dead Certain, the ring and the finale are properly fun, and wrong wiring is usually rejected with a message that names the mistake. But the pass marks have holes that a teaching game can't have. It gives three stars and "It works and it's safe" to a live kettle case, and passes a boiler and a shower that stay live with their switches off. A player who does the coached thing never sees this; a player who experiments, which is how this one is meant to be learned, can be told that dangerous wiring is right. After those two, fix the majors: the tester probe, the invisible sleeve, the isolation trap and the three places that teach something wrong or ask what was never taught.

## The five changes that would add the most fun

1. **Mo inspects your work.** After power on, a walk round with the tester shows anything still live or unearthed, on the board, with a spark. It closes B1 and B2 as a moment to learn from.
2. **More benches like Watts What**, each just before the job that needs it: a cable warming under load (Power Shower), current leaking to earth past an RCD (bathroom), two paths sharing a load (ring).
3. **Call-outs after the finale:** a finished job with one fault planted, found with the testers, scored on how few tests you needed.
4. **Make the finale safe first:** lock off and prove dead by torchlight before touching the board. It pays off Dead Certain and fixes S24.
5. **Make guesses cost something:** a wrong **That's it!** buys a new cable out of the tin, so testing beats guessing.

## The 17 jobs

Rows 1, 2 and 2b are the three Yard jobs; 3 onwards count on from there, so they run two ahead of the numbers shown in the game.

| # | Job | Finished by hand? | Fun? | Taught first? | Snags |
|---|---|---|---|---|---|
| 1 | First Light | Yes, 3 stars | Yes | Yes. Coach bubble says where the first wire goes | none |
| 2 | Two Bulbs, One Battery | Yes, 3 stars | Yes | Yes, the job sheet gives the rule up front | S2, S3, S4 |
| 2b | Watts What | Yes, all 9 steps | Very. Best job so far | Yes, it is the teaching | S1, S5 |
| 3 | Nan's Lamp | Yes, 3 stars | Yes | Yes | S8 |
| 4 | The Board | Yes, 3 stars | Mostly | Guessed which main switch terminal is line | B1, S9, S10, S11 |
| 5 | Dead Certain | Yes, 3 stars | Very. The lying label is superb | Yes, coached step by step | S3, S6, S7, S29 |
| 6 | Spot the Bodge | Yes, 8 of 8, 2 stars (I clicked a decoy on purpose) | Yes | It is a looking job; the decoy is explained well | S12, S13 |
| 7 | Dark Since Tuesday | Yes, 3 stars | Yes | Yes. Coach marks go step by step | S14 |
| 8 | Room for One More | Yes, 3 stars | Yes. First one that made me think | Yes, the intro asks a fair question | S13 |
| 9 | Up the Wooden Hill | Yes, 3 stars, on a different correct wiring (grey and brown as the roads) | Yes | Yes. Coach marks | S15, S16 |
| 10 | The Long Hall | Yes, 3 stars, after one cross-wired try | Very. The failure message names my exact mistake | Yes, the intro says what an intermediate does | S3 |
| 11 | Ring Ring | Yes, 3 stars, after leaving the loop open once | Yes. Catching the open ring is the best lesson in the game | Yes, the intro explains a ring | S13, S17 |
| 12 | Nan's Sister's Boiler | Yes, 3 stars, after swapping supply and load once | Yes | Yes. Intro covers supply, load and the fuse sum | B2, B3, S17, S18 |
| 13 | Power Shower | Yes, 3 stars, after one thin-cable try | Very. The glowing cable is great | Yes, with the Notebook's cable table | B2, B3, S8, S19 |
| 14 | Des's Dream Bathroom | Yes, 2 stars (one deliberate slip), by tapping | Yes. Clear diagram, good reasons | Yes, the intro gives every rule it asks | S13, S20 |
| 15 | I Only Hung a Picture | Yes, 3 stars, after one trip that was my fault and was explained well | Yes: halving the fault is a real puzzle | Testing yes; the **That's it!** button no | B3, S6, S13, S21, S22, S23, S29 |
| 16 | The Big Switch-On | Yes, 3 stars, all ten goals first time | Very. The five faults and the street lighting up pay off the whole game | Yes, every fault echoes an earlier job | B1, B2, S24, S25 |

## Snags

Severity: blocker / major / minor. Owner: Ohm (engine), Reg (content), Dot (UI), HoE. 2 blockers, 10 majors, 25 minors.

- **Blockers:** B1, B2.
- **Majors:** B3, S1, S6, S16, S18, S21, S22, S26, S29, S32.

### B1. blocker · Ohm (and Reg for goals) · A bare earth on a live terminal passes with 3 stars
- Steps: The Board. Wire it correctly but drag the sockets' bare earth onto the **Sockets breaker's line terminal**. Power on, Finish.
- Expected: a bang or a trip, Mo horrified, job not passed.
- Actual: lightning sparks on the kettle (its case is at 227 V), yet all five goals tick, "Right first time", **three stars, "It works and it's safe"**. Nothing trips and no shock is counted.
- Also passes with that earth left off altogether (same steps, "That's a proper job. Have a biscuit").
- The same hole, found by driving the engine: the lights' earth on any live terminal (The Board); the switch drop's earth on Loop or L at the bar light (The Big Switch-On). No required goal looks for live metalwork or a missing earth.

### B2. blocker · Ohm (and Reg for goals) · The spur and the isolator can be bypassed and still pass
- **Spur:** wire Nan's Sister's Boiler correctly but put the boiler flex's brown on **Supply L**. Power on. All five goals tick, "The house feeds the supply side" and "A fuse to suit the boiler" among them, and Mo says "Neat. I'd sign my name to that." The boiler's line is past the fuse (it still runs with the fuse blown) and stays at 230 V with the spur switched off (those two facts checked in the engine).
- **Shower:** wire Power Shower correctly but put the shower's brown on the isolator's **Supply L**, with 45 A and 6 mm². All five goals tick. With the isolator off, the shower's line is still at 230 V.
- The same happens to the tree lights' flex at the spur in the finale (engine).
- Expected: fails, with Mo explaining that the thing is still live when switched off. Steps reproduced in the game for spur and shower.

### B3. major · Ohm · Loose live ends and crossed supply neutrals also pass
- I Only Hung a Picture: after a correct repair, land the damaged cable's brown on any live terminal at one end. Its other end is a bare live end at 230 V and every goal still passes (engine).
- Spur and shower: supply neutral on the **Load** neutral terminal passes (engine), so the switch no longer breaks the neutral.

### S1. major · Dot · Watts What: a double click on "Next" also presses "Hint" and costs a star
- Steps: finish a lab step, double click **Next** (top right of Mo's bar).
- Expected: the next step opens.
- Actual: the next step opens with its hint already taken. **Hint** sits on the exact spot **Next** was, so the second click lands on it. The "No hints" star is lost.

### S2. minor · Dot · Two Bulbs: Mo says "Nothing doing so far" while both bulbs are lit
- Steps: open Two Bulbs, press **Connect it** without changing anything.
- Expected: something about dim bulbs.
- Actual: both bulbs glow dimly and Mo says "Nothing doing so far. Start at the supply and follow it round." (`src/ui/board/moSays.ts:28`, picked whenever every goal fails.) The job sheet's own "If it's dim, it's sharing" is right.

### S3. minor · Dot · "Right first time" after a failed attempt
- Steps: Two Bulbs, connect as found (fails), switch off, fix, connect, finish.
- Expected: praise that fits a second go.
- Actual: "Right first time. Don't let it go to your head." (`src/ui/board/moSays.ts:25`)

### S4. minor · Dot · Mo's coach bubble sits on top of the switch
- Steps: Two Bulbs, fail once, press **Switch off and fix it**, 1280x800.
- Expected: the whole board is visible.
- Actual: the bubble covers the switch lever until **Got it** is pressed.

### S5. minor · Dot · Watts What: the + and − buttons jump further than the dial's own steps
- Steps: step 3 ("24 watts"), drag the ohms knob to 6.5 Ω, then use − and +.
- Expected: 0.5 steps, as dragging gives, so 6 Ω is reachable.
- Actual: the buttons move 1 Ω (5.5, 6.5, 5.5) and about 0.6 V, so from 6.5 Ω they never land on 6.

### S6. major · Dot · Voltage tester: a probe swallows the tap on the terminal next to it
- Steps (I Only Hung a Picture): pick **Voltage**, tap **L** on socket 1, then tap **earth** on socket 1, right beside it.
- Expected: a line to earth reading and "Test line to earth" ticked.
- Actual: nothing. The second tap is taken as picking up the first probe, whose invisible hit box hangs down and to the left over the earth terminal (`Board.tsx:118`: about 68 by 176 px against 35 px between terminals). The meter stays on "Now the other probe", and the next tap silently pairs with the wrong terminal.
- Also in Dead Certain: after line to neutral, tapping L again for line to earth is ignored. Mo's own order (L to N, L to E, N to E) walks straight into it. Tapping earth first works, which no player would guess.

### S7. minor · Ohm/Dot · Dead Certain: ticks for switching off and padlocking the wrong circuit
- Steps: switch off and padlock the "Front room" breaker (the socket is really on "Kitchen").
- Expected: the checklist does not count it, or says the wrong one is off.
- Actual: "Switch the circuit off" and "Padlock and tag it" tick. The tester then shows 230 V, which is the lesson, but the ticks stay.

### S8. minor · Dot · Nan's Lamp: the plug's "L" is hard to read, and Mo's ring misses the rating plate
- The first coach mark says "terminal marked L" while its own pulsing ring covers half the L; it reads as a dash.
- The fuse coach mark says "the lamp's label" but the ring sits on the lampshade, not the 40 W plate.

### S9. minor · Dot/Reg · The Board: main switch terminals are not marked L and N
- The meter, rose and socket all mark L and N. The main switch does not, and nothing taught which side is which, so the player guesses.

### S10. minor · Reg/Dot · The Board: Mo says "You do the sum", but there is nothing to choose
- Actual: the sockets breaker is fixed at B20 and "The Sockets breaker suits the socket cable" passes on its own. The player does a sum that changes nothing, and is never shown how a cable's size limits the breaker.

### S11. minor · Reg · The Board: bare earths go into the earth bar unsleeved for 3 stars
- Actual: both twin and earth bare cpcs finish bare at the board, with "It works and it's safe". BS 7671 wants the bare earth of a twin and earth sleeved green and yellow where it is terminated (ACCURACY.md does not cover this yet; Reg to source it). Sleeving is not taught until One Way, so pre-sleeve them here or say Mo will.

### S12. minor · Dot · Spot the Bodge: clicking the fork in the toaster does nothing
- Steps: click the fork sticking out of the toaster (its tines or handle).
- Expected: the hazard is found.
- Actual: nothing at all. The fork is drawn outside the "Toaster" hotspot, which covers only the toaster body. It is the most obvious thing to click.

### S13. minor · Dot · Results card opens scrolled down at 1280x800
- The card opens with "Job done" (and sometimes half the stars) off the top, seen on The Board, Spot the Bodge and Dark Since Tuesday.

### S14. minor · Reg · One Way: "Sleeve the blue brown at the rose"
- Reads as a colour called "blue brown". Say "Put a brown sleeve on the blue at the rose". The bare earths are also never asked to be sleeved, though the G/Y sleeve is on the tray.

### S15. minor · Dot · Two-way jobs: the connector only takes a core dropped on its screw head
- Steps: Up the Wooden Hill, drag the blue (or a three-core colour) onto any orange lever or the body of the connector.
- Expected: it lands. The block is drawn as a five-way connector.
- Actual: the core springs back and nothing says why. Only the one brass screw head accepts it.

### S16. major · Dot · A sleeve on a core in the connector cannot be seen
- Steps: Up the Wooden Hill, put the blue from the rose in the connector, pick **brown sleeve**, click the blue.
- Expected: a brown sleeve shows on the blue.
- Actual: nothing changes on screen (also at 2x zoom), though the sleeve is recorded and the job sheet counts it at power on. Clicking again, as anyone would, silently takes it off and loses the third star. Every player meets this on the normal route.

### S17. minor · Reg/Dot · Ring Ring: the cable end labels read as "plug me in here"
- Each loose end is labelled with where the other end of its cable goes. **To socket 3** sits beside socket 2 and belongs in socket 2; **From socket 3** sits at the board and belongs in the board; **Back to the board** sits at socket 3 and belongs in socket 3.
- A beginner reads "To socket 3" as "put this in socket 3". One line from Mo ("each label says where that cable goes next") would fix it.

### S18. major · Reg · Supply and load: three places teach the wrong consequence
- **Spur** (Nan's Sister's Boiler): "Swap them and the terminals behind the plate stay live when the switch is off." The **Supply** terminals are live with the switch off even when wired correctly, so a beginner learns that switching a spur off makes it safe to open. What actually changes is that the fuse (and neon) stay live. Mo's "the switch and fuse stop protecting what they're meant to" is loose too: the fuse is still in series.
- **Quiz** (`sockets-and-power-fcu`): "Crossed over, it works but doesn't switch off properly." Wrong: the switch still disconnects the boiler.
- **Power Shower**: "Swapped, it still works, and the wrong half stays live when it's off." A double-pole isolator with no fuse behaves the same either way: whatever is joined to the board stays live, and the shower goes dead. The harm is a misleading label (and a neon if fitted), not a different live half.
- Expected: say plainly that the board side is **always** live behind the plate, switched off or not.

### S19. minor · Dot · Power Shower: coach ring points at nothing and the shower's label is cut off
- Steps: open Power Shower at 1280x800.
- Expected: the ring sits on the breaker number Mo says to tap, and the whole board is in view.
- Actual: the yellow ring sits on the gap between the main switch and the breaker, above and left of **B32**, and stays there. The label under the shower is cut off at the bottom edge. The same ring-in-the-wrong-place habit as S8.

### S20. minor · Dot · Bathroom: placed items cover the zone labels
- Steps: place the towel rail in zone 2 and the underwater light in the bath.
- Expected: the labels stay readable, since they are the lesson.
- Actual: the towel rail sits on "the next 0.6 m", the light on "Zone 0: in the bath" and the downlight against "above the bath".

### S21. major · Dot · I Only Hung a Picture: the meter panel covers socket 2's terminals
- Steps: 1280x800, open the job, pick **Voltage**, **Insulation** or **Continuity**.
- Expected: every terminal can be tapped.
- Actual: the panel sits on socket 2's **L** and **earth** (a hit test at both points returns the panel's buttons). Socket 2 is the middle of the fault hunt. The only way round is to pan the board, which nothing suggests.
- At 1440x900 the panel stops just above socket 2's screws, so this bites at the smaller size.

### S22. major · Reg/Dot · I Only Hung a Picture: the "That's it!" button is never taught
- Steps: play I Only Hung a Picture. Isolate, test, find the bad cable, swap it.
- Expected: to be told how to say which cable it was before the job asks for it.
- Actual: "Found the cable with the nail in it" stays unticked unless you press **That's it!** and tap the cable. The intro, the goal's "Why?" and hints 1 and 2 never mention the button; only hint 3 does, and it costs a star. No coach tip points at it.

### S23. minor · Dot · You can't choose which core comes off a shared terminal
- Steps: I Only Hung a Picture, wire the new cable in before taking the old one off socket 2 (three cores per terminal). Drag from a terminal.
- Expected: to pick the damaged cable's core.
- Actual: the newest cables come off first and the damaged one is underneath, so all nine cores have to come off and six go back. Dragging the old core by its sheath end pans the board. May be covered by the disconnecting work already in hand.

### S24. minor · Reg · The Big Switch-On: nobody says to make the board safe
- Steps: play the finale.
- Expected: after Dead Certain, one line about the main switch and proving dead before touching a board with a live meter beside it.
- Actual: Mo goes straight to "Main earth, bar light, cellar, then the street lights". No goal, line or debrief mentions isolation, though you move conductors inside the consumer unit.

### S25. minor · Dot · Finale title and caption collide with the picture
- Steps: finish the finale at 1280x800.
- Actual: "Merry Christmas, Filament Row" wraps so "Row" sits on the roofs, and before you throw the switch the caption lies across the villagers' faces.

### S26. major · Reg · The Board teaches that neutrals just share a bar, and the finale punishes it
- Steps: The Board, read the debrief. Or swap the two circuits' blue cores between ways and power on.
- Expected: each circuit's neutral goes to its **own** way, with its line.
- Actual: the debrief says "Neutrals share the **neutral bar**, earths share the **earth bar**." On this board (RCBOs) swapped neutrals trip both circuits (checked). The finale's borrowed neutral relies on the rule, but before it the player only meets it in a hint, a failure hint or an optional Sparkopedia page.

### S27. minor · Reg · The Big Switch-On overstates a missing main earth
- Actual: "The main earth was off, so nothing in the building was protected" and "nothing in the pub is protected". Overload and short-circuit protection still work, and the RCBOs still trip on current through a person. What's lost is the earth path for a fault to metalwork, which is bad enough to say exactly.

### S28. minor · Reg · Small things an electrician would tighten
- Sparkopedia *The supply*: "ring **105**" covers England, Scotland and Wales only. Northern Ireland has its own number (NIE Networks, to be checked before use).
- *Where cables hide in walls* and The Big Switch-On's "In real life": the drilling advice stops at "in line with a fitting". It should also say not within 150 mm of the ceiling or a corner (the page's own first paragraph has the zones).
- Up the Wooden Hill: the debrief says the black and grey "should be marked brown", but the job never asks and gives 3 stars without it.

### S29. major · Ohm and Dot · Touch one wire before isolating and the job can't be passed, with no word why
- Steps: I Only Hung a Picture. Before isolating, take any core off a terminal (Undo does not help). Then isolate properly: Sockets breaker off, padlock it ("Locked off and tagged").
- Expected: Mo stops you or explains at the moment of the touch; or isolating properly from here still counts, at the cost of a star.
- Actual: nothing is said at the touch. The "Safe isolation" list never ticks again, not even "Switch the circuit off", so "Safely isolated before any wire was touched" cannot pass. Only the small "Start this job again" button gets out. Dead Certain has the same goal (not reproduced there).

### S30. minor · Dot · The Circuit drawing shows a broken loop with the lamp lit
- Steps: Sparkopedia, *Circuit* (the same drawing is its card on the front page).
- Expected: an unbroken loop, on the page that teaches "No loop, no light".
- Actual: the red wire from the switch stops in mid-air beside the bulb, well short of the lamp holder's right terminal. The lamp glows anyway.

### S31. minor · Dot · Consumer unit drawing: the "Blank" pin is on a breaker
- Steps: Sparkopedia, *Consumer unit*.
- Expected: pin 7, "Blank", on the spare cover.
- Actual: pin 7 sits on the B6 Lights breaker, next to the blank. The same drawing shows an RCD 30mA with no neutral of its own while every circuit shares one neutral bar (see S26).

### S32. major · Dot and Reg · Tea break quizzes a new player on things nobody has taught yet
- Steps: fresh save, Start work, **Tea break** (before doing any job).
- Expected: nothing is asked that the game hasn't taught (the house rule). Lock it, or draw only from topics of finished jobs.
- Actual: it draws six from all 74 questions. One round for a brand-new player asked what IPX4 promises (Des's Dream Bathroom), the lowest passing insulation reading (I Only Hung a Picture) and how many cycles a second mains runs.

### S33. minor · Dot · The Shed's toolbar is cut off at 1280 px
- Steps: The Shed, window 1280x800.
- Expected: every tool visible, or an obvious way to scroll to the rest.
- Actual: the socket tester is sliced in half behind the Wire size box ("Socket t...") and anything after it is out of sight. The row scrolls sideways but nothing shows that it does. There is also no "see the whole bench" button, unlike the jobs, so parts added off screen are easy to lose.

### S34. minor · Dot · Colour-blind letters pile up at busy terminals
- Steps: turn on Letters on wires, open I Only Hung a Picture and look at Socket 1.
- Expected: each core's letters readable.
- Actual: the Br, Bl and Cu tags sit on top of one another just above the screws; some are hidden under their neighbours, so you can't tell those cores apart by letter.

## Electrician pass

Read: all 17 jobs' text, debriefs and "In real life", all 49 Sparkopedia pages and all 74 quiz questions, against `docs/ACCURACY.md`. Colours, bathroom zones, Part P, safe isolation, ratings, insulation and RCD figures and inspection intervals read correctly. Dead Certain and Des's Dream Bathroom: nothing to correct. Power Shower: S18. I Only Hung a Picture: S22, S29 (how it plays, not the facts). Other findings: S14, S18, S26, S27, S28.

## Checked and fine

- Dead shorts and line to earth bang or trip, with sensible words. Power on with nothing wired is handled. A wrong fuse, a thin cable and wrong bathroom placements are rejected. A different correct wiring is accepted on the stairs and the shower.
- Double click on Power on, 30 undos and redos, dragging off the board (the view pans) and reload (stars and money kept, you land on the title) caused no freeze or script error. From the code, a half-wired board is not kept over a reload.
- Keyboard only: wired and switched First Light, and removed a core on I Only Hung a Picture.
- Colour-blind letters and patterns (but see S34), Calmer animation (the style sheet cuts the flash), the wipe confirmation.
- The Shed (two dares ticked, 23 parts added with no errors), the van (buying and colours, no double charge), Sparkopedia search, a Tea break round, the finale.
- Live site: loads, and First Light played through with no console errors.

## Not tested

- Phones, tablets and touch (waiting for Dot's new flow). Firefox and Safari.
- Sound: nothing was listened to.
- Dot's uncommitted changes: everything here is commit `89a463d`. I did not confirm the live site is that exact build, and played only its first job.
- A keyboard-only run of a whole house job, and the operating system's reduced-motion setting.
- Five of the eight Shed dares (I ticked two and tried one more).
- B3 and the finale half of B1 and B2 were shown by driving the engine, not by hand.

