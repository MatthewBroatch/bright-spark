/** Every trade word the jobs use, and the job that explains it first. The word test holds the jobs to this. */
export interface Word {
  word: string;
  /** Finds it in anything a player reads. */
  uses: RegExp;
  /** The job that explains it. No earlier job may use it. */
  job: string;
  /** Must match the first line that uses it, in the order a player meets them. */
  taught: RegExp;
  /** The same thing in one plain line. */
  means: string;
}
const w = (job: string, word: string, uses: RegExp, taught: RegExp, means: string): Word => ({ word, uses, job, taught, means });

export const words: Word[] = [
  w('first-light', 'volts', /\bvolts?\b/i, /how hard a battery pushes/, 'How hard the electricity is pushed. 230 at home.'),
  w('first-light', 'short circuit', /short circuit/i, /plus to minus, with nothing in the way/, 'A shortcut home with nothing in the way. It goes bang.'),
  w('first-light', 'current', /\bcurrent\b/i, /What flows round it is called/, 'Electricity on the move.'),

  w('watts-watt', 'amps', /\bamps?\b/i, /Volts, amps, watts\. Everybody nods/, 'How much electricity is flowing.'),
  w('watts-watt', 'watts', /\bwatts?\b/i, /Volts, amps, watts\. Everybody nods/, 'How much work is getting done: volts times amps.'),
  w('watts-watt', 'ohms', /\bohms?\b/i, /how hard it is to get through/, 'How hard it is for electricity to get through.'),
  w('watts-watt', 'mains', /\bmains\b/i, /comes out of your walls/, 'The electricity that comes out of your walls.'),
  w('watts-watt', 'fuse', /\bfuses?\b/i, /thin bit of wire that melts/, 'A thin bit of wire that melts when too many amps go through.'),
  w('watts-watt', 'flex', /\bflex(es)?\b/i, /bendy cable from the plug/, 'The bendy cable between a plug and the thing it runs.'),
  w('watts-watt', 'kilowatt', /\bkilowatts?\b|\bkW\b/, /just 1,000 watts/, '1,000 watts.'),

  w('plug-top', 'live', /\blive\b/i, /Brown’s the live: it brings the power/, 'The brown wire that brings the power. Also: anything with power in it.'),
  w('plug-top', 'neutral', /\bneutrals?\b/i, /Blue’s the neutral: it takes the power home/, 'The blue wire that takes the power home.'),
  w('plug-top', 'earth', /\bearth(s|ed|ing)?\b/i, /does nothing at all, until the day it saves your life/, 'The safety wire. A fault runs down it instead of through you.'),
  w('plug-top', 'terminal', /\bterminals?\b/i, /under a brass screw, called a terminal/, 'A brass screw that a wire goes under.'),
  w('plug-top', 'fault', /\bfaults?\b/i, /power gets somewhere it shouldn’t/, 'Power getting somewhere it shouldn’t.'),
  w('plug-top', 'double insulated', /double insulated/i, /square inside a square/, 'Made so safely that it needs no earth.'),

  w('inside-a-cable', 'grey cable', /\bgrey cables?\b/i, /This is grey cable\. There’s miles of it behind your plaster/, 'The flat cable inside your walls. Named after its coat, not its wires.'),
  w('inside-a-cable', 'bare wire', /\bbare\b(?! metal)/i, /Just bare copper\. It’s the same earth/, 'The earth inside a wall cable. It has no coat of its own.'),
  w('inside-a-cable', 'meter tails', /\btails\b/i, /run from your electricity meter|the fat pair/, 'The two fat wires from the electricity meter.'),
  w('inside-a-cable', 'three-core', /\bthree-core\b/i, /This is three-core\. Strip it and count/, 'A cable with brown, black and grey wires, plus a bare earth.'),
  w('inside-a-cable', 'grey wire', /\bgrey wires?\b/i, /with a grey wire in it|one of the wires inside/, 'One of the wires in a three-core. It does whatever job you give it.'),
  w('inside-a-cable', 'tag', /\btag(s|ged)?\b/i, /a paper label on a string/, 'A paper label that says where a cable goes.'),

  w('the-board', 'consumer unit', /consumer unit/i, /four names, one box/, 'The fuse box.'),
  w('the-board', 'circuit', /(?<!short )\bcircuits?\b/i, /a loop of its own/, 'One loop of the house’s wiring, with its own breaker.'),
  w('the-board', 'main switch', /main switch/i, /big red main switch/, 'The big red switch that turns off the whole house.'),
  w('the-board', 'main earth', /main earth/i, /thick stripy one’s the main earth/, 'The thick green and yellow wire every other earth leads back to.'),
  w('the-board', 'earth bar', /earth bar/i, /brass strip with the upside-down tree/, 'The brass strip in the board where all the earths meet.'),
  w('the-board', 'breaker', /\bbreakers?\b/i, /a fuse you can switch back on/, 'A fuse you can switch back on.'),
  w('the-board', 'trip', /\btrip(s|ped|ping)?\b/i, /switches itself off, we say it’s tripped/, 'To switch itself off.'),
  w('the-board', 'RCBO', /\bRCBOs?\b/, /count the current going out and coming back/, 'A breaker that also counts the current out and back.'),
  w('the-board', 'RCD', /\bRCDs?\b/, /The part that counts is an/, 'The part that counts the current out and back, and trips if some goes missing.'),
  w('the-board', 'MCB', /\bMCBs?\b/, /plain breaker that can’t count/, 'A plain breaker that can’t count.'),
  w('the-board', 'mm²', /mm²/, /how thick the copper is/, 'How thick the copper in a cable is.'),
  w('the-board', 'notifiable', /notifiable/i, /building control has to know/, 'Work that building control has to know about.'),

  w('off-and-dead', 'voltage tester', /voltage tester/i, /two pointed probes and a row of lights/, 'It tells you if something’s live or dead.'),
  w('off-and-dead', 'probe', /\bprobes?\b/i, /two pointed probes/, 'The pointed end of a tester.'),
  w('off-and-dead', 'dead', /\bdead\b/i, /No power in it, so we call it dead/, 'No power in it.'),
  w('off-and-dead', 'proving unit', /proving unit/i, /little battery box that makes its own 230 volts/, 'A little battery box that makes its own voltage, to show your tester works.'),

  w('dead-certain', 'isolated', /\bisolat(e|es|ed|ing)\b/i, /Do all that and it’s isolated/, 'Off, locked off, and proved dead.'),

  w('spot-the-bodge', 'insulation', /\binsulation\b/i, /plastic coat that keeps the power in/, 'The plastic coat round a wire that keeps the power in.'),

  w('join-and-loop', 'joint', /\bjoints?\b/i, /whatever goes in is joined to everything else in it/, 'Wires held together so they act as one. Make one live, and they’re all live.'),
  w('join-and-loop', 'connector', /\bconnectors?\b/i, /The little block is called a connector/, 'The little block that makes a joint.'),
  w('join-and-loop', 'ceiling rose', /\brose\b/i, /round thing the light hangs from/, 'The round thing a light hangs from.'),
  w('join-and-loop', 'Loop', /(?<!^|[.!?] |\*\*)\bLoop\b/, /live all the time, light on or off/, 'The terminal in a ceiling rose that’s live all the time.'),
  w('join-and-loop', 'switched live', /switched live/i, /only live when the switch is on/, 'The live after the switch: only live when it’s on.'),
  w('join-and-loop', 'feed', /\bthe feed\b|\bfeed’s\b/i, /brings power from the board/, 'The cable that brings the power in.'),
  w('join-and-loop', 'sleeve', /\bsleev(e|es|ed|ing)\b/i, /a bit of coloured tube/, 'A short coloured tube that says what a wire is really for.'),

  w('one-way', 'junction box', /junction box/i, /a place where cables meet/, 'A box where cables meet.'),
  w('one-way', 'COM', /\bCOMs?\b/, /COM is the way in/, 'The way in, on a switch.'),
  w('one-way', 'L1', /\bL1\b/, /L1 is the way out/, 'The way out, on a switch.'),
  w('no-neutral', 'smart switch', /smart switch/i, /has a tiny computer inside/, 'A switch with a tiny computer in it, so it needs power of its own.'),

  w('stairs', 'two-way switch', /\btwo-ways?\b/i, /Each switch chooses a road/, 'A switch that picks one road or the other. It has no off.'),
  w('stairs', 'L2', /\bL2\b/, /L1 and L2 are the roads/, 'The second road out of a two-way switch.'),
  w('stairs', 'strapper', /\bstrappers?\b/i, /the two wires that make them are called strappers/, 'One of the two wires that link a pair of two-way switches.'),
  w('long-hall', 'intermediate', /\bintermediates?\b/i, /two wires in and two out/, 'A middle switch that swaps two wires over.'),

  w('ring-bench', 'ring', /\b(a|the|full|new|complete) ring\b/i, /visits every socket and comes home again/, 'A cable that visits every socket and comes home to the board.'),
  w('ring-bench', 'spur', /\bspurs?\b/i, /a branch off the ring/, 'A branch off a ring.'),
  w('spur', 'supply side', /\bSUPPLY\b|supply side/, /where power comes in from the house/, 'Where power comes in from the house. Always live.'),
  w('spur', 'load side', /\bload\b/i, /where it goes out to the boiler/, 'Where power goes out to the thing it runs.'),
  w('spur', 'fused connection unit', /fused connection unit/i, /in the catalogue/, 'A fused spur’s name in the catalogue.'),
  w('big-amps', 'isolator', /\bisolators?\b/i, /a big switch that cuts one thing off completely/, 'A big switch that cuts one thing off completely.'),
  w('shower-power', 'mA', /\bmA\b/, /thousandths of an amp/, 'Thousandths of an amp.'),
  w('splash-test', 'zone', /\bzones?\b/i, /The closer to the water, the tougher the rules/, 'How close to the water you are.'),
  w('splash-test', 'IPX4', /\bIPX?\d/, /how much water it can take/, 'Splashproof. The last figure says how much water it can take.'),
  w('splash-test', 'transformer', /\btransformers?\b/i, /turns 230 into 12 is a transformer/, 'A box that changes the voltage, and keeps you apart from the mains.'),

  w('dead-meters', 'continuity', /\bcontinuity\b/i, /is this wire joined up, all the way along/, 'Whether a wire is joined up all the way.'),
  w('dead-meters', 'insulation tester', /insulation test/i, /watches for power getting through the coat/, 'Finds power leaking through the plastic coat.'),
  w('dead-meters', 'megohm', /\bmegohms?\b|MΩ/i, /a million ohms/, 'A million ohms.'),
];

/** Fine on a Sparkopedia page, never in a job. */
export const bookWords = /\b(CPC|circuit protective|bonding|busbars?|radials?|SPDs?|AFDDs?|FCUs?|Class I|conductors?|(?<!three-)cores?|polarity|switched line|line (to|and) (neutral|earth))\b/i;
