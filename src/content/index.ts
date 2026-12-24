import type { GameContent } from '../shared/types';
import { sampleLevels } from './samples';

// Placeholder until the full campaign lands. Two real jobs so engine and ui have something to chew on.
export const content: GameContent = {
  characters: [
    { id: 'mo', name: 'Mo Watts', role: 'The boss', blurb: 'Thirty years on the tools. Owns three flasks.', look: 'Fifties, silver-streaked curly hair tied up, navy work polo, hi-vis gilet, pencil behind the ear, reading glasses on a cord.' },
    { id: 'nan', name: 'Nan Okafor', role: 'No. 1', blurb: 'Has a biscuit tin for every occasion.', look: 'Seventies, bright headwrap, big round glasses, chunky cardigan.' },
  ],
  chapters: [
    { id: 'yard', title: 'The Yard', strap: 'Batteries only. Nobody gets hurt.', about: 'What a circuit is.', levels: ['first-light'] },
    { id: 'lights', title: 'Let There Be Light', strap: 'Look up.', about: 'How lighting circuits work.', levels: ['one-way'] },
  ],
  levels: sampleLevels,
  codex: [
    {
      id: 'ceiling-rose', title: 'Ceiling rose', group: 'Lighting',
      oneLiner: 'A junction box pretending to be a light fitting.',
      body: ['The round white thing your pendant light hangs from. Inside, it joins the feed, the switch cable and the lamp together.'],
      diagram: { art: 'ceiling-rose', pins: [
        { id: 'LOOP', label: 'Loop', text: 'Permanent line. Live even when the switch is off.' },
        { id: 'N', label: 'Neutral', text: 'The way back.' },
        { id: 'SL', label: 'Switched line', text: 'Only live when the switch is on.' },
        { id: 'E', label: 'Earth', text: 'Joins every earth in the fitting.' },
      ] },
    },
  ],
  quiz: [
    { id: 'q1', topic: 'colours', q: 'Which colour is line in a modern UK cable?', options: ['Blue', 'Brown', 'Black', 'Green and yellow'], answer: 1, why: 'Brown is line, blue is neutral. Before 2004 fixed wiring used red and black.' },
  ],
};
