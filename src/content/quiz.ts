import type { QuizQuestion } from '../shared/types';

/** Which job teaches each one. Nobody is asked about a job they haven't done. */
const taught: Record<string, string> = {
  'first-light': 'basics: loop',
  'two-bulbs': 'basics: series parallel',
  'watts-watt': 'basics: amps push head twice watt short | sockets-and-power: fuse3 fuse800 flex fuse13',
  'plug-top': 'basics: hz neutral-live | colours: line oldred black gy two-core | safety: earth works',
  'the-board': 'at-the-board: cu split mcb rcd rcbo ownneutral trip mainoff b32',
  'dead-certain': 'safety: iso prove2 three label shock',
  'spot-the-bodge': 'safety: fishy reel | testing-and-rules: eicr c1',
  'one-way': 'colours: sleeve bare | lighting: rose loop sline swneutral',
  'loop-along': 'lighting: second',
  'stairs': 'lighting: strap com',
  'long-hall': 'lighting: inter',
  'ring-main': 'sockets-and-power: ring broken war covers',
  'spur': 'sockets-and-power: spur fcu fcuoff',
  'shower-power': 'sockets-and-power: shower order',
  'wet-zones': 'bathrooms: zone0 zone1 socket ipx4 shaver cord skin',
  'nail-in-the-wall': 'safety: wallzone | testing-and-rules: ir min cont rcdms halve',
  'switch-on': 'at-the-board: spd afdd | testing-and-rules: partp bs new',
};
const after = new Map<string, string>(Object.entries(taught).flatMap(([job, list]) => list.split(' | ').flatMap(part => {
  const [topic, ids] = part.split(': '); return ids.split(' ').map(id => [`${topic}-${id}`, job] as const);
})));

/** [question, right answer, wrong answers, why]. The right one moves about below, and the game shuffles again. */
type Q = [id: string, q: string, right: string, wrong: string[], why: string];

const topics: Record<string, Q[]> = {
  Basics: [
    ['loop', 'What does electricity need before it will flow?', 'A complete loop', ['A push from both ends', 'A metal case', 'A switch'], 'Out, through, and home again. Break the loop anywhere and it stops everywhere at once. That’s all a switch does.'],
    ['amps', 'A 2,300 watt heater on 230 volts. How many amps?', '10', ['1', '23', '100'], 'Amps are watts divided by volts, and 2,300 over 230 is a very friendly sum. It’s the one bit of maths every electrician does daily.'],
    ['push', 'Volts, amps, watts. Which one is the push?', 'Volts', ['Amps', 'Watts', 'None of them pushes'], 'Volts push, amps flow, watts are the work that gets done. At home the push is always 230.'],
    ['head', 'Roughly how many amps does every 1,000 watts take at home?', 'A bit over 4', ['Exactly 1', 'About 13', 'About 230'], '1,000 ÷ 230 is 4.3. Two kilowatts, nearly 9. Three, about 13, which is all a plug can give.'],
    ['twice', 'One thing takes 500 watts and another takes 1,000. Same socket. How do the amps compare?', 'The second takes twice as many', ['They’re the same', 'The first takes more', 'It depends which is bigger to look at'], 'The volts never change, so the amps follow the watts. How big it looks has nothing to do with it.'],
    ['series', 'Two identical bulbs, one after the other in a single loop. What do you see?', 'Both dim', ['First bright, second dim', 'Both fully bright', 'Only the second lights'], 'They share the volts equally. The first one doesn’t get “fresher” electricity: the same current goes through both.'],
    ['parallel', 'Why doesn’t the telly go off when you switch off a lamp?', 'They’re connected in parallel', ['The telly stores power', 'Lamps use a different voltage', 'The neutral keeps it going'], 'Side by side, each has its own way out and back. If houses were wired in series, one dead bulb would take out the freezer.'],
    ['hz', 'How many times a second does UK mains go through its full cycle?', '50', ['12', '230', '1,000'], 'Fifty full cycles, so it changes direction a hundred times a second. 230 is the voltage.'],
    ['watt', 'Which of these tells you how quickly a kettle can heat water?', 'Watts', ['Ohms', 'Hertz', 'Volts'], 'Watts are the rate of doing work. A 3,000 watt kettle wins the race. An 850 watt travel kettle gets there next week.'],
    ['short', 'What makes a short circuit so violent?', 'There’s almost nothing to limit the current', ['The voltage suddenly rises', 'The wire is too short', 'The neutral stores up energy'], 'Skip the lamp and the only resistance left is the wire itself. Hundreds of amps, one loud bang, and a breaker that’s earned its keep.'],
    ['neutral-live', 'Why isn’t the neutral safe to touch?', 'If it’s broken somewhere, it can sit at mains voltage', ['It carries more current than the live', 'It is always at 230 volts', 'It is joined to the switch'], 'In a healthy circuit it’s close to zero. Break it past the lamp and everything on the lamp’s side rises to full mains.'],
  ],
  Colours: [
    ['line', 'What colour is the live wire in modern UK cable?', 'Brown', ['Blue', 'Grey', 'Green and yellow'], 'Brown is live, blue is neutral. Brown brings it, blue takes it back.'],
    ['oldred', 'Red and black cable in an older house. Which was neutral?', 'Black', ['Red', 'Either one', 'Neither, they’re both live'], 'Red was live, black was neutral. The changeover finished in 2006, so plenty of houses still have it in the walls.'],
    ['black', 'New cable sometimes has a black wire as well as brown and blue. What’s the black usually for?', 'Another live', ['Neutral', 'Earth', 'A spare that’s always left off'], 'This is the trap. Old black is neutral, new black is usually live. When in doubt, test. When not in doubt, test.'],
    ['sleeve', 'A blue wire has a short brown sleeve on the end. What’s it telling you?', 'This blue is being used as a live', ['The cable has been repaired', 'It’s a high power circuit', 'It’s been tested'], 'It’s common in switch cables, where the blue brings the live back. The sleeve is one electrician being decent to the next.'],
    ['gy', 'What else may a green and yellow wire be used for, if you’re short of wires?', 'Nothing. It’s earth only', ['Switched live, if sleeved', 'Neutral, in lighting', 'Anything under 6 amps'], 'Everyone who opens a box trusts that wire with their life. It’s the one colour with no exceptions.'],
    ['bare', 'Why does the bare earth wire in house cable get a green and yellow sleeve?', 'So it can’t touch a live terminal, and everyone knows what it is', ['To make it thicker', 'To keep it from rusting', 'So it can carry more current'], 'It’s bare inside the cable because the sheath protects it there. Once it’s out in a crowded box, it needs a coat.'],
    ['two-core', 'A lamp’s flex has only brown and blue. What does that suggest?', 'It’s double insulated and needs no earth', ['It’s a fake', 'Someone has cut the earth off', 'It runs on 12 volts'], 'Look for the square inside a square on the label. If it’s all metal and there’s no such mark, though, ask questions.'],
  ],
  'At the board': [
    ['cu', '“Switchboard”, “fuse box” and “fuse board” at home all mean the…', 'Consumer unit', ['Electricity meter', 'Junction box', 'Main fuse'], 'One box, many names. It’s where one big supply becomes several small, protected circuits.'],
    ['split', 'Why is a house split into several circuits?', 'A fault only takes out one part, and each cable gets the right protection', ['To use less electricity', 'To give each room its own voltage', 'So the meter can keep up'], 'Lose the sockets, keep the lights. It’s much easier to look for a problem when you can see.'],
    ['mcb', 'What is a plain breaker (an MCB) mainly there to protect?', 'The cable', ['You', 'The meter', 'The appliance'], 'It trips before the cable gets hot enough to cook. A shock takes far less current than it can notice, which is why there are RCDs.'],
    ['rcd', 'How does an RCD know something’s wrong?', 'The current coming back doesn’t match the current going out', ['The cable gets warm', 'The voltage drops', 'The earth wire buzzes'], 'If some is missing, it’s going somewhere it shouldn’t. Possibly through somebody.'],
    ['rcbo', 'What do you get if a breaker (MCB) and an RCD have a baby?', 'An RCBO', ['A main switch', 'A meter tail', 'A bigger breaker'], 'One body, both jobs, one circuit each. A leaky toaster then takes out the toaster’s circuit and nobody else’s.'],
    ['ownneutral', 'On a board full of RCBOs, where does each circuit’s neutral go?', 'On the same RCBO as its live', ['On any free neutral terminal', 'On the earth bar', 'On the biggest RCBO'], 'Each one counts the current out and back. Put a neutral next door and neither sum adds up, so they both trip.'],
    ['trip', 'A breaker trips. You switch it back on and it trips at once. Best next move?', 'Leave it off and find the fault', ['Hold it on for ten seconds', 'Fit a bigger one', 'Keep trying. It’s probably damp'], 'It’s telling you the truth and you don’t like it. Unplug everything on that circuit, and if it still trips, call someone.'],
    ['mainoff', 'The main switch is off. What’s still live in there?', 'The meter tails and the top of the main switch', ['Every neutral', 'The breakers', 'Nothing at all'], 'Only the supplier’s fuse, before the meter, can stop those. It’s one good reason the cover isn’t yours to take off.'],
    ['spd', 'What does an SPD protect against?', 'Voltage spikes, such as from lightning', ['Overloaded cables', 'Electric shock', 'Power cuts'], 'It gives a spike an easy way to earth before it reaches your telly. It can’t bring the power back, sadly.'],
    ['afdd', 'What is an AFDD listening for?', 'Tiny sparks from a loose joint or damaged flex', ['Water in the cable', 'A stuck switch', 'Too many plugs'], 'Arcing can start a fire without drawing enough current to trip a breaker. This box recognises the noise it makes.'],
    ['b32', 'A breaker is marked B32. What’s the 32?', 'Its rating in amps', ['The number of the circuit', 'Its rating in volts', 'The year it needs replacing'], 'Thirty-two amps, all day long. The B says how big a surge it will put up with before the fast trip.'],
  ],
  Lighting: [
    ['rose', 'What is a ceiling rose really?', 'A junction box with a lamp hanging off it', ['A small transformer', 'A type of switch', 'A decorative cover with nothing in it'], 'Feed in, feed out, switch cable and flex all meet in there. The lamp is almost an afterthought.'],
    ['loop', 'Light switch off. Which terminal in a ceiling rose is still live?', 'Loop', ['L, the switched live', 'None of them', 'Earth'], 'Loop carries the feed on to the next light, switch or no switch. That’s how people get caught changing a fitting.'],
    ['sline', 'What makes the “switched live” different from the live?', 'It’s only live when the switch is on', ['It’s a lower voltage', 'It flows the other way', 'It’s thinner'], 'Same voltage, same bite. It’s simply on the lamp’s side of the switch.'],
    ['swneutral', 'What goes wrong if a switch cuts the neutral instead of the live?', 'The lamp goes off but the lampholder stays live', ['The lamp won’t go off', 'The breaker trips every time', 'The lamp is twice as bright'], 'It looks perfect, right up until someone changes a bulb. Always switch the live.'],
    ['strap', 'What are strappers?', 'The two wires linking a pair of two-way switches', ['Clips for holding cable', 'Spare wires', 'Ties for the van’s ladder'], 'Two roads. Each switch picks one. Same road, light on.'],
    ['inter', 'You want one light worked from five switches. How many are intermediates?', 'Three', ['One', 'Two', 'Five'], 'An ordinary two-way at each end, and an intermediate at every stop between. Five take away two is three.'],
    ['com', 'On a two-way switch, what is COM always connected to?', 'Either L1 or L2', ['Both L1 and L2', 'Earth', 'Nothing, when it’s off'], 'There is no off. That’s why a two-way switch has no “on” side, and why the one on your landing is always upside down.'],
    ['second', 'The bedroom light only works when the landing light is on. Likely cause?', 'Its feed was taken from the landing’s switched live', ['The bulb is too powerful', 'The breaker is too small', 'The earths are missing'], 'Someone picked up L instead of Loop. It’s one wire on the wrong terminal, and very common.'],
  ],
  'Sockets and power': [
    ['fuse3', 'Which fuse suits the plug on a 60 watt lamp?', '3 A', ['13 A', '32 A', 'Any that fits'], 'It’s there to protect a thin flex. As a guide, 3 amps does up to about 700 watts.'],
    ['fuse800', 'An 800 watt heater. You have 3 amp and 13 amp fuses. Which one?', '13 A', ['3 A, because it’s a small heater', 'Either will do', 'Neither, it needs a breaker'], '800 ÷ 230 is about 3.5 amps, which is more than a 3 should carry. No 4 in the tin, so you go up a size.'],
    ['flex', 'Something goes wrong in a lamp with thin flex and a 13 amp fuse. What may give up first?', 'The flex', ['The fuse', 'The meter', 'The plug pins'], 'The fuse is there to save the flex, and a 13 is too big to notice in time. That’s why small things get a 3.'],
    ['fuse13', 'Which of these needs a 13 A plug fuse?', 'A 2,800 W kettle', ['A phone charger', 'A bedside lamp', 'A 100 W telly'], 'It draws about 12 amps. Heat is what eats current: kettles, irons, heaters, toasters.'],
    ['ring', 'What makes a ring circuit a ring?', 'The cable leaves the board and comes back to the same breaker', ['The sockets are in a circle', 'It’s twisted round the house twice', 'Each socket has its own breaker'], 'Every socket is fed from both directions. If it doesn’t come home, it’s just a long cable pretending.'],
    ['broken', 'One wire in a ring has come loose. What do you notice?', 'Probably nothing at all', ['Half the sockets are dead', 'The breaker trips at once', 'Everything runs at half speed'], 'It all still works, but some of the cable may be carrying too much. That’s why rings get tested, not just tried.'],
    ['war', 'Why did Britain take up ring circuits in the 1940s?', 'To save copper while building a lot of homes', ['To fit American plugs', 'Because fuses hadn’t been invented', 'To make houses warmer'], 'One loop with a fuse in every plug used less copper than a separate cable to each socket.'],
    ['spur', 'What may an unfused spur from a ring feed?', 'One single or double socket, or one fixed appliance', ['As many sockets as you like', 'Up to six sockets', 'Only lights'], 'The spur has one cable, but the breaker is still 32 amps. One socket keeps the sums honest.'],
    ['fcu', 'On a fused spur, which side does the boiler go on?', 'Load', ['Supply', 'Either', 'Neither, it goes on the earth'], 'Supply comes from the house, load goes to the appliance. The switch and fuse only look after what’s on the load side.'],
    ['fcuoff', 'A fused spur is switched off at its switch. What’s behind the plate?', 'The supply side is still live', ['Everything is dead', 'Only the earth is live', 'The load side is still live'], 'The switch cuts off the appliance, not the cable from the house. To open one, isolate the circuit at the board and prove it dead.'],
    ['shower', 'Why can’t a 9.5 kW shower run off the sockets?', 'It draws about 41 amps, more than the whole circuit is allowed', ['Showers need a higher voltage', 'Sockets don’t have an earth', 'The water would get into the ring'], 'Showers get their own cable, their own breaker and their own switch. They’re not good at sharing.'],
    ['order', 'Put them in order, smallest first.', 'Load, breaker, cable', ['Cable, breaker, load', 'Breaker, load, cable', 'Load, cable, breaker'], 'The breaker carries the load without tripping, and trips before the cable cooks.'],
    ['covers', 'Are plastic socket covers a good idea in a UK home?', 'No. UK sockets already have shutters, and covers can defeat them', ['Yes, in every room with children', 'Yes, but only on doubles', 'Only if they’re white'], 'The earth pin opens the shutters. A badly made cover does the same, and leaves them open.'],
  ],
  Safety: [
    ['iso', 'What’s the right order?', 'Off, lock, prove, test, prove', ['Off, test, lock, prove', 'Prove, off, test, lock', 'Test, off, prove, lock'], 'Nobody can turn it back on, the tester works, it’s dead, and the tester still works. No gaps.'],
    ['prove2', 'Why prove the tester again after a dead reading?', 'It might have failed halfway through', ['To charge it up', 'To discharge the cable', 'To reset the breaker'], 'A broken tester says “dead” to everything. It’s the most dangerous yes in the trade.'],
    ['three', 'Which tests prove a socket is dead?', 'L to N, L to E and N to E', ['L to N only', 'L to E only', 'Any one of the three'], 'Each pair can hide a fault the others miss. A broken neutral makes L to N look dead while L is wide awake.'],
    ['label', 'The breaker is labelled “Kitchen”. Is that enough to go on?', 'No. Test at the point where you’ll be working', ['Yes, if the writing is neat', 'Yes, on a new board', 'Yes, if the lights go off too'], 'Labels are somebody’s opinion. Test the exact terminals you’re about to touch.'],
    ['shock', 'Someone is holding a live cable and can’t let go. What’s first?', 'Switch the power off, without touching them', ['Pull them away by the arm', 'Pour water on it', 'Start CPR'], 'Touch them and there are two of you. Kill the power at the plug, breaker or main switch. Then help, and ring 999.'],
    ['earth', 'What does the earth wire do on an ordinary day?', 'Nothing', ['Carries half the current', 'Keeps the voltage steady', 'Powers the neon'], 'It waits. On the bad day, it carries the fault away fast enough to trip the breaker before you find it with your hand.'],
    ['works', 'You’ve wired a metal lamp and it lights first time. What does that prove?', 'Only that it lights', ['That it’s safe', 'That it’s earthed', 'That the fuse is right'], 'A lamp glows just as well with no earth and the wrong fuse. Working and safe are two different checks, so do both.'],
    ['fishy', 'There’s a fishy, burning smell near a socket. What is it, likely as not?', 'Plastic overheating at a loose joint', ['Tonight’s tea', 'A normal new plug smell', 'A tripped RCD'], 'Some electrical plastics really do smell of fish when they cook. Stop using it, switch it off, get it looked at.'],
    ['reel', 'Why unwind an extension reel before running a heater?', 'Coiled up, it can overheat and melt', ['It makes the heater quieter', 'It stops the plug fuse blowing', 'Electricity can’t go round corners'], 'Wound up, the cable can’t lose its warmth. There’s usually a much lower limit printed on the reel for using it coiled.'],
    ['wallzone', 'You want to hang a picture. Where shouldn’t you put the nail?', 'Straight above a socket', ['In the middle of a clear wall', 'On a wooden picture rail', 'Anywhere near a window'], 'Cables run straight up, down and across from fittings. Anything in line with one is suspect. Ask Kit.'],
  ],
  Bathrooms: [
    ['zone0', 'Where is zone 0?', 'Inside the bath or shower tray', ['Outside the door', 'On the ceiling', 'Under the sink'], 'The water itself. Twelve volts at most, and fully waterproof.'],
    ['zone1', 'How high does zone 1 normally go above the floor?', '2.25 metres', ['1 metre', '3.5 metres', 'All the way to the roof'], 'Or up to the shower head, if that’s higher. It’s about as far as a tall wet person can reach.'],
    ['socket', 'How far must an ordinary 13 A socket be from zone 1?', 'At least 2.5 metres', ['At least 0.6 metres', 'At least 1 metre', 'They’re never allowed in the room'], 'It used to be 3, and changed in 2022. In most British bathrooms that puts it on the landing anyway.'],
    ['ipx4', 'What does IPX4 promise?', 'It can take splashes from any direction', ['It works underwater', 'It’s dust-tight', 'It runs on 4 volts'], 'The second digit is the water one. The X means nobody has claimed anything about dust.'],
    ['shaver', 'What’s special about a bathroom shaver socket?', 'It has an isolating transformer inside', ['It runs off a battery', 'It only works with dry hands', 'It has no neutral'], 'The transformer separates it from the mains supply, which is why it’s allowed closer than an ordinary socket.'],
    ['cord', 'Why do so many bathroom lights have a pull cord?', 'The cord is an insulator, and the switch stays out of reach', ['It’s quieter at night', 'It uses less power', 'It lets the steam out'], 'Your wet hand touches string, not switch. It’s simple, and it’s lasted for decades.'],
    ['skin', 'Why are bathrooms riskier than bedrooms?', 'Wet skin lets much more current through you', ['The voltage is higher there', 'Water makes electricity', 'The cables are thinner'], 'Dry skin puts up a decent fight. Wet, barefoot and holding a tap, you’re an excellent conductor.'],
  ],
  'Testing and rules': [
    ['ir', 'What does an insulation resistance test look for?', 'Current leaking between wires that shouldn’t be joined', ['A slow breaker', 'The wrong colour of cable', 'How much power is used'], 'It pushes 500 volts through a dead circuit and watches for leaks. Nails, damp and mice all show up.'],
    ['min', 'What’s the lowest insulation reading that passes on an ordinary home circuit?', '1 megohm', ['1 ohm', '230 ohms', '30 milliohms'], 'A million ohms is the pass mark, and good cable gets hundreds of times that. Down near one, go looking for the reason.'],
    ['cont', 'Continuity testing asks which question?', 'Is this wire joined up all the way?', ['Is this circuit live?', 'How old is this cable?', 'Is this breaker fast enough?'], 'Near zero ohms is a yes. It’s done dead, and the earth goes first, because a broken earth gives no other sign.'],
    ['rcdms', 'A 30 mA general type RCD is tested at 30 mA. What’s the longest it may take?', '300 milliseconds', ['3 seconds', '30 seconds', '1 minute'], 'Less than a third of a second, and most are far quicker. You’d hardly have time to say “ow”.'],
    ['halve', 'What’s the quickest way to find a fault somewhere on a long circuit?', 'Split it in half, test each side, repeat', ['Replace everything in turn', 'Start at one end and look hard', 'Wait for it to get worse'], 'Halving turns sixteen suspects into one in four goes. It’s the nearest thing the trade has to a superpower.'],
    ['partp', 'Which of these is notifiable in England?', 'Replacing a consumer unit', ['Swapping a cracked socket', 'Changing a light fitting', 'Wiring a plug'], 'So are new circuits, and additions or changes inside the bathroom zones. Everything else still has to be safe.'],
    ['bs', 'What is BS 7671?', 'The national standard for wiring', ['An Act of Parliament', 'A type of plug fuse', 'The emergency number'], 'It isn’t a law, but following it is the accepted way to show you’ve met the laws that matter.'],
    ['eicr', 'How often should a rented home’s electrics be inspected, at the very least?', 'Every 5 years', ['Every 25 years', 'Every 10 years', 'Only when something breaks'], 'Ten is the usual advice for a home you own. Tenants change, landlords forget, and Des exists.'],
    ['c1', 'An inspection report gives something a C1. What does that mean?', 'Danger is present now', ['Top marks', 'Improvement recommended', 'Check again next year'], 'C1 is danger now, C2 could become dangerous, and C3 would be better improved. You want none of the first two.'],
    ['new', 'The wiring rules have just been updated. Is your older house now illegal?', 'No. Older work isn’t automatically unsafe', ['Yes, from the day they’re published', 'Yes, after 30 days', 'Only if it has red and black cable'], 'Rules look forwards. An inspection tells you whether what you’ve got is still safe, whatever year it’s from.'],
  ],
};

export const quiz: QuizQuestion[] = Object.entries(topics).flatMap(([topic, list], t) => list.map(([id, q, right, wrong, why], n) => {
  const answer = (t + n) % (wrong.length + 1), options = [...wrong]; options.splice(answer, 0, right);
  const key = `${topic.toLowerCase().replace(/ /g, '-')}-${id}`;
  return { id: key, topic, q, options, answer, why, after: after.get(key) };
}));
