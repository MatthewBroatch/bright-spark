# Accuracy

What the game says is true, where we checked it, and what we could not check. Checked October to December 2026. Owner: Reg (`src/content/`).

The game teaches. It is not a manual, and it says so wherever real life differs (`realLife` on every job).

**We have not read BS 7671 itself.** It is a paid standard. Everything below comes from bodies that publish guidance on it. Before release, a registered electrician with the current book should read the Sparkopedia and the job debriefs.

## Confirmed

| Fact in the game | Source |
|---|---|
| BS 7671:2018+A4:2026 is current, published 15 April 2026. The version before it was withdrawn 15 October 2026 | SELECT, *What's New* [1] |
| BS 7671 is not a law. Older work is not automatically unsafe | Electrical Safety First (ESF) pocket guide [2] |
| Bathroom zones: 0 inside the bath; 1 above it to 2.25 m (or the shower head if higher); 2 a further 0.6 m. No tray: zone 1 is 1.2 m from the outlet, no zone 2 | SELECT, Section 701 guide [3] |
| Zone 0: IPX7, 12 V AC at most, supply outside the zones. Zones 1 and 2: IPX4. Shaver units from zone 2 if clear of spray | [3] |
| 13 A sockets at least 2.5 m from zone 1 (was 3 m until 2022). 30 mA RCD on every circuit serving the room | [3] |
| Cables under 50 mm deep run straight from a fitting, or within 150 mm of the top of the wall or a corner, and need 30 mA RCD (or earthed metal protection) | IET [4], SELECT [1] |
| 30 mA RCD for sockets up to 32 A | IET webinar answers |
| RCD test at 30 mA: off within 300 ms (general type). The 5x test is no longer required | IET *Wiring Matters*, July 2022 |
| SPD needed where a surge could mean serious injury or major loss; otherwise fitted unless the owner declines | IET *Wiring Matters* 98, Nov 2023 |
| AFDDs required for sockets up to 32 A in some higher-risk homes, recommended elsewhere | [1], [2] |
| Non-combustible consumer units in homes since January 2016 | IET, BEAMA |
| Part P, England: notifiable work is a new circuit, a replacement consumer unit, or an addition or alteration in a special location. Certificate within 30 days | Approved Document P, 2013 [5] |
| Scotland: building warrant system. Northern Ireland: no matching scheme | ESF, building regulations page |
| Plug fuses: 3 A to about 700 W, 13 A above that to 3,000 W. The fuse protects the flex | ESF, plugs and fuses page |
| Flex ratings used by the engine: 0.75 mm² 6 A, 1 mm² 10 A, 1.25 mm² 13 A, 1.5 mm² 16 A | IET 2018 corrigendum to table 4F3A |
| Colours: new ones allowed from 31 March 2004, required after 31 March 2006 | IET |
| Safe isolation order, two-pole tester, proving unit, three dead tests, short bare probe tips | HSE GS38 [6], ESF Best Practice Guide 2 [7] |
| Voltage sticks and multimeters are not for proving dead. Borrowed neutrals are not permitted. Main switch breaks line and neutral | [6], [7] |
| With the main switch off, the incoming supply conductors to it stay live. Lock off whatever you isolated with, and keep the key | [7] |
| 105 covers England, Scotland and Wales. Northern Ireland rings NIE Networks, 03457 643 643, day or night | powercut105.com, NIE Networks contact page (both read December 2026) |
| Earth wires are marked with green and yellow only, and a bare one is marked with sleeve or tape | NICEIC article on Section 514, via Voltimum [9] |
| Electric shock: don't touch, turn off, or push the limb away with something wooden while standing on dry insulation, then check breathing, 999 or 112 | St John Ambulance, reviewed April 2025 |
| Home checks: every 10 years if you own it, at least every 5 if rented | ESF |
| Changing a switch, or altering an existing circuit outside a bathroom, is not notifiable in England, but must still meet BS 7671, be tested and be certificated | Approved Document P, 2013, paragraphs 2.5 to 2.7 and 3.13 [5] |
| Wales: altering an existing circuit is notifiable in a kitchen, a bathroom or outdoors, and not elsewhere. A Minor Works Certificate should still be given | gov.wales, electrics page [10] |
| Neutral is blue and a single-phase live is brown, and a wire used as something else is marked at both ends. A blue used as a switched live gets brown | IET *Wiring Matters*, Spring 2004 [11]; [9] |
| Prove the circuit isolated before continuity and insulation tests | NICEIC technical guide, via Voltimum [12] |
| The wrong meter on a live wire can burst, arc and burn | HSE GS38 [6], paragraph 4 |
| Breaker lever: up is on | Hager UK consumer unit instructions [13]; MK Sentry RCBO leaflet [14] |
| Breaker flag: **on these makers' products**, red is contacts closed (on) and green is open (off) | ABB System pro M compact [15]; Hager UK catalogue 2007, on its RCCBs [16]; ETI [17] |
| Some breakers show only the green | MK Sentry [18]; Hager UK catalogue 2007, on its MCBs [16] |
| Some breakers go right to off when they trip, and don't stop partway | Hager UK instructions [13] |
| Wet skin lowers the body's resistance, so a shock in a bathroom can be worse. No hairdryers, heaters or radios in there | ESF, bathroom safety page [19] |
| Ring circuits: planned during the war, adopted after it, to save copper | IET *Wiring Matters*, May 2020 [8] |
| A trip switch that keeps going usually means a faulty appliance or a fault in the wiring. Don't keep resetting it. Burn marks, buzzing or crackling, blowing fuses and tripping breakers want checking soon | ESF, common questions page [20] |
| A boiler that keeps blowing its fuse can have a bad part behind it: pump, fan, circuit board, transformer or a control | Worcester Bosch [21] |

## Agreed by several secondary sources, not seen in an official one

- 30 mA RCD for lighting circuits in homes.
- Insulation test at 500 V DC with 1 MΩ minimum, and the order of dead then live tests.
- An unfused spur may feed one single or double socket, or one fixed appliance.
- 100 m² for one ring is a rule of thumb.
- Each circuit's neutral goes to its own RCBO, not a shared bar or the one next door. From an RCBO maker's guide (viox.com). It also follows from how an RCBO works, and [7] says borrowed neutrals are not permitted.
- A fused spur's supply side stays live when it is switched off, and wiring the appliance side to supply can leave the fuse live. This follows from the switch sitting between the two sides. We found only a trade forum saying it outright, not a maker's sheet.
- The bare earth in twin and earth is sleeved wherever it leaves the sheath. [9] gives the general rule, not this cable by name.
- Twin and earth ratings, clipped or in plaster (Method C): 1.5 mm² 20 A, 2.5 mm² 27 A, 4 mm² 37 A, 6 mm² 47 A, 10 mm² 64 A.
- Smart switches that need no neutral stay awake on a trickle of current through the lamp. Some LED lamps flicker or glow with it, and the usual cure is a small part fitted at the lamp. From a maker's manual (Inovelli, not a UK one) and a smart home review site. No official UK body covers it.
- A black wire used as a neutral gets a blue sleeve, and a grey one used as a switched live gets a brown one. [9] and [11] give the general rule, not a three-core at a smart switch by name.
- A tripped breaker often stops partway, and should go right down to off before on. Several UK electricians' guides say so (e.g. livelineelectrical.co.uk), and ETI [17] describes a middle trip position on one of its ranges. We found no UK maker's sheet saying it for an ordinary breaker, and Hager's says the opposite about where it stops. So the game says "often", adds that some drop right to off, and teaches off first, which works on both.
- UK light switches go down for on. Legrand's own site and Wikipedia say so. It's a custom: we found no rule. Some old main switches went down for on too, which comes from trade forums only.
- IPX7 and IPX8 promise nothing about jets, up to 6 each number covers the ones below it, and something that passes both shows both. From a Schneider Electric FAQ (FAQ000208326) as quoted in search results, since the page itself wouldn't open, and Wikipedia's IP code page. We have not read IEC 60529.
- An isolator's supply side stays live when it's off. Same reasoning as the fused spur above.
- A bath light's transformer goes outside the zones. The supply being outside is in [3]; "transformer" is our word for the safety supply.
- A nail joining neutral to earth trips an RCD only once something is switched on, because only then does current share the two ways home. From a DIY wiki and electricians' forums. It also follows from how an RCD works, and our engine does it by itself.
- A 20 A breaker with 2.5 mm² cable for a single row of sockets, up to 50 m². From TLC's design guide and Voltimum.
- Old kettles and other things that heat water often leak to earth and trip the RCD. Unplug the lot, then add one at a time. From electricians' own guides; [20] gives the first half.
- Loose screws in shower switches overheat, and hot electrical plastic can smell fishy. Electricians' forums only.
- EICR codes C1, C2, C3 and FI, main bonding, IP digit meanings: common trade knowledge, not looked up one by one.

## Could not confirm, so the game does not say it

- How far over its rating a plug fuse goes before it blows (the engine and the shed use 1.6 times; no page quotes a figure).
- 25 mm² tails rating, conductor resistances, and 2.5 mm² flex at 25 A. The engine uses values for these. Nothing on screen teaches them.
- Exactly which tall buildings need AFDDs. SELECT says "high-rise", ESF says "higher-risk". We say "certain tall residential buildings".
- The exact A4 wording on lighting RCDs, SPDs, loop limits and insulation tables. No loop limits are quoted.
- That every boiler takes a 3 A fuse. We say most do and to follow the maker.
- That red for on and green for off is a rule for every breaker. We found makers who do it and no standard that says all must. The game says "usually" and "makers differ", and leaves the last word to the tester.
- Any figure for the resistance of wet or dry skin. None is quoted.
- How often to press an RCD test button. We say follow its label.
- The year BS 1363 was first published. Left out.
- What to do about a tingle, in a UK source. We found only Australian advice (Queensland's safety office, Ausgrid): treat it as a warning, don't touch it again, get it checked. *The Other Blue Room Is Dark* says the same in our own words, and never calls it harmless. **Worth asking a UK electrician to read that one.**
- What parts cost. Call-out prices are our guess at a fair price for the part alone. Nobody is quoted.

## Where the game simplifies on purpose

- Cable ratings assume no insulation, bunching, heat or volt drop. The shower job and *Choosing cable size* both say so.
- Mo's shed (job 2b, sums in `src/shared/lab.ts`): the bulb keeps the same resistance whatever the volts, where a real filament's rises as it heats. Real amps depend on power factor too, so a telly's plate may show a little more than watts ÷ 230. We leave both out.
- The shed's fuses let go at 1.6 times their rating within a second, and the thin flex (3 A, the rating cable makers give 0.5 mm² from BS 7671 Table 4F3A, e.g. Eland's 218-Y data sheet) chars in seconds. Real ones take far longer, and a small overload may never blow a fuse at all. The job says its bench speeds things up, to follow the maker's fuse size, and never to test a fuse at home.
- "Smallest fuse that copes" gives 5 A for some loads. In the shops it is mostly 3 A and 13 A, so the shed runs out of fives for the one load where it matters.
- Shower amps use 230 V. Makers often quote kilowatts at 240 V.
- No main bonding is shown on the boards, and SPDs appear only in the Sparkopedia.
- Jobs 4, 11, 13 and 16 are new or changed circuits. Their `realLife` notes say who may do that work.
- *The Lamp & Flag* is a pub. Business premises have their own duties, and the job says so.
- The isolation job tests one socket. In life you test every point you are about to touch.
- *No Way Home* tests at the ceiling rose only. In life you prove it dead at the switch as well. The job says so.
- A smart switch with no neutral is simply off in our game: no light, no click. Real ones vary, and some makers' models would work the lamp by hand.

### Mo's practice benches

- The old insulation tester always explodes on a live cable. Many real meters beep, refuse or blow a fuse inside. The bench says so, and says nobody should find out on purpose.
- A continuity or insulation meter goes bang on the bench's proving unit too, because it makes 230 V. A real proving unit supplies very little current, so it would be far less dramatic.
- The three pairs are shown as one socket drawn three times, and the probes are drawn in the same two holes each time. The names under the sockets say which pair it is.
- A cut cable reads as a break on continuity and as a good coat on insulation. In life a cut can also leave the coat damaged, so either reading can turn up.
- *Off Isn’t Enough*: the big breaker trips in a moment on 24 amps (rated 16). A real one could take minutes. Ours stops partway because that's the harder one to read, and Mo says others don't.
- *There and Back*: the lengths between sockets are all equal, so the sharing is tidy: 16.6 and 14.2 amps at the two ends. Real rings are uneven. Everything also runs flat out at once, which is rare at home. The cable heats in seconds, where a real one takes far longer. The bench snips a live cable by itself, and the job says nobody should.
- A real ring's cable has to be rated for its share of the current as it's installed. The bench only shows the 27 amps for 2.5 mm² clipped or in plaster.
- *The Thick and the Thin* uses watts ÷ 230 with nothing knocked off for hobs. Real cooker circuits are allowed a discount, because the rings are rarely all on together. The *Cooker and shower* page says so.
- *Making a Splash*: turning ohms and volts on a bulb stands in for skin. The knobs run from 1,000 to 6,000 ohms because it makes the point, not as a measurement, and Mo says it's a bulb, not a person.
- Water on the wrong light always goes bang at once. In life a light may leak, rust, or fail months later, and "IPX7 under a hose" means nobody has promised it will cope, not that it must fail. Real IP tests are set out in a standard and done in a lab.
- "Three-core" has four wires in it, counting the bare earth. That is how the trade counts.
- *Under the Coat* gives the cable for each job by type only. Size comes later, in *The Board* and *Power Shower*.

- Mo's inspection looks for live metal, missing earths and live loose ends. A real one also tests earth continuity, insulation, polarity, loop impedance and RCD times, and is written up on a certificate.
- Bare earths are drawn without their green and yellow sleeves, so the wires stay easy to follow. *The Board* and *One Way* both say real ones get them. *Up and Down* says the black and grey get brown sleeves in life; the job only asks for the blue.
- Proving the tester: GS38 [6], paragraph 20, says to prove it before and after use, preferably on a proving unit, or otherwise on a known live source of about the same voltage, taking care. So the engine counts a reading of 200 V or more as proof, just like Prove it. The coach teaches the proving unit, because it is the preferred way.
- Our proving unit shows 230 V. Real ones make their own test voltage from a battery, and many go up to 690 V to check every light on the tester.
- *The Big Switch-On* starts with Mo having locked the board off. In life you put your own padlock on and keep the key. The job makes you prove it dead yourself.

- The game says **live** for the brown wire, because that is what people say at home and what the L stands for to them. BS 7671 says "line", and counts neutral as a live conductor too. *Nan's Lamp* and *Wire colours* both say that rule books use "line". The Sparkopedia still warns that a broken neutral can sit at mains voltage.
- "Building control has to know" is our short version of notifiable. In England and Wales a registered electrician usually tells them through their own scheme.
- "Two fat wires", "upside-down Christmas tree" and similar are ours, for people who have never held a screwdriver. `src/content/words.ts` lists every trade word the jobs use and the job that explains it, and a test holds the jobs to it.

### Call-outs

- One thing is wrong at a time. Real jobs can have two, and one can hide the other.
- *Second Half Cancelled*: a gap in a ring leaves every socket working, so the upstairs sockets are a single row. A ring with a gap is still dangerous, because one side carries it all. *There and Back* teaches that.
- A loose screw reads a steady 45,000 ohms. A real one wanders, may read fine until it's loaded, and may well not show on a meter at all. That is why they're hard to find.
- A cable with a broken wire is always replaced whole. In life you might cut out the bad bit and joint it, if the joint can be reached.
- A leaking kettle or toaster is a steady 2,000 ohms from live to earth. Real leaks change with heat and wet, and may only trip after a minute or two.
- With the kitchen's neutral on the freezer's breaker, only the kitchen's breaker drops. In life both see the mismatch, and either or both may go.
- A dead test with things still switched on can read a few hundred ohms through a kettle, not OL. The game does this as life does. The bench, the Sparkopedia and the call-outs all say to switch things off first.
- The shorted boiler blows its fuse the moment the job starts. In the story it went earlier.
- The boiler's mend is a phone call to a Gas Safe engineer. Nobody opens the case.
- Every reading that a story says gave the fault away is taken for real in `src/content/callouts.test.ts`.

## Sources

1. https://select.org.uk/common/uploaded%20files/Technical/FreeDownloads/2026_Amendment_4_Whats_New.pdf
2. https://www.electricalsafetyfirst.org.uk/media/ozeb10yz/esf_pocket_guide_bs7671_am4_2026_digital_v1-0-4-protected-dp-200526.pdf
3. https://select.org.uk/common/uploaded%20files/Technical/FreeDownloads/30269_PG_BathOrShower.pdf (written for the 2022 amendment; SELECT's 2026 summary lists no change)
4. https://electrical.theiet.org/media/1619/requirements-for-cables-concealed-in-a-wall-or-partition-a-brief-overview.pdf
5. https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/441872/BR_PDF_AD_P_2013.pdf (still prints 3 m for sockets, because it cites the older edition)
6. https://www.hse.gov.uk/pubns/priced/gs38.pdf
7. https://www.electricalsafetyfirst.org.uk/media/1p4m1emh/best_practice-guide-2_issue-43_updated.pdf
8. https://electrical.theiet.org/wiring-matters/years/2020/80-may-2020/back-to-the-forum/
9. https://www.voltimum.co.uk/articles/identification-electrical-wiring
10. https://www.gov.wales/building-regulations-electrics
11. https://electrical.theiet.org/media/1720/harmonised-colours-and-alphanumeric-marketing.pdf
12. https://www.voltimum.co.uk/articles/technical-guide-electrical-testing-and
13. https://cdn.ukelectricalsupplies.com/documents/hager/Hager-VH120G-Installation-Instructions.pdf
14. https://docs.rs-online.com/379b/0900766b80fa2069.pdf
15. https://library.e.abb.com/public/474ab1d5074a8722c1257ac2004b5ff9/2CSC403001B0901_S200.pdf
16. https://download.hager.com/hagergroup.co.uk/files_download/Hager_Product_Information/2007Catalogue/2007/3ProtectionDevices.pdf
17. https://www.etigroup.eu/pdf-catalogs/catalog/miniature-circuit-breakers-mcb
18. https://www.mkcircuitprotection.co.uk/wp-content/uploads/2025/03/MCB_Technical_v6-9.pdf
19. https://www.electricalsafetyfirst.org.uk/safety-advice/home-and-people/bathroom/
20. https://www.electricalsafetyfirst.org.uk/safety-advice/your-questions-answered/
21. https://www.worcester-bosch.co.uk/professional/support/troubleshooting/faqs/gas-boiler-faqs/why-is-the-boiler-blowing-fuses
