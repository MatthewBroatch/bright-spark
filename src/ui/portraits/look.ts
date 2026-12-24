/** Reads a character's `look` sentence and works out how to draw them. Pure. Options are listed in PORTRAITS.md. */
export interface Look {
  skin: string; skinShade: string; hair: string; hairStyle: 'curly' | 'afro' | 'braids' | 'bun' | 'curlybun' | 'ponytail' | 'long' | 'bob' | 'short' | 'spiky' | 'quiff' | 'bald' | 'receding'; streak?: string;
  hat?: 'headwrap' | 'hijab' | 'turban' | 'flatcap' | 'beanie' | 'cap' | 'santa' | 'hardhat' | 'headband' | 'crown' | 'rollers'; hatColour: string;
  beard?: 'full' | 'moustache' | 'stubble' | 'goatee'; glasses?: 'round' | 'square' | 'half'; cord: boolean; lines: boolean; age: 'kid' | 'young' | 'mid' | 'old';
  top: 'tee' | 'polo' | 'shirt' | 'cardigan' | 'jumper' | 'hoodie' | 'dungarees' | 'gown' | 'coat' | 'collar' | 'suit' | 'vest' | 'scrubs'; topColour: string; under?: string; gilet: boolean; apron?: string; scarf?: string; tie?: string;
  props: Set<'pencil' | 'earrings' | 'headphones' | 'mug' | 'lanyard' | 'necklace' | 'cat' | 'baby' | 'phone' | 'freckles' | 'flask' | 'dog' | 'towel' | 'tinsel'>;
}
export const SKIN: Record<string, [string, string]> = { pale: ['#fbe0d0', '#e8b9a2'], light: ['#f6cfb2', '#dda482'], medium: ['#e3ae82', '#c28757'], olive: ['#d3a274', '#ad7c4d'], tan: ['#c98d5d', '#a16a3d'], brown: ['#a06a42', '#7b4c2b'], deep: ['#74472c', '#52301c'], dark: ['#5b3622', '#3d2315'] };
export const COLOURS: Record<string, string> = { navy: '#22325a', blue: '#3b6fb5', teal: '#1f7f86', green: '#3f8a55', olive: '#76803d', mustard: '#dba32b', yellow: '#f0d020', orange: '#ea7b2c', coral: '#ef6f5e', red: '#c9372c', maroon: '#7e2433', burgundy: '#7e2433', pink: '#ec7fa5', purple: '#75509e', lilac: '#b59bd4', lavender: '#b59bd4', white: '#f4f5f7', cream: '#efe6d0', grey: '#8d95a3', gray: '#8d95a3', black: '#2a2d36', brown: '#7a4e30', tan: '#c39a6b', beige: '#d3bf9f', tartan: '#b0303a', bright: '#ef8a1f', gold: '#d9a63a', turquoise: '#25a6a6', khaki: '#8e875c', denim: '#4a6a94', floral: '#e78fae' };
const HAIR: Record<string, string> = { silver: '#c9ced6', white: '#eef0f3', grey: '#a2a8b2', gray: '#a2a8b2', black: '#23212a', dark: '#2c2430', brown: '#5b3a26', blonde: '#e3bd6b', blond: '#e3bd6b', ginger: '#c8602a', red: '#a83c24', auburn: '#8b3f27', pink: '#e878a4', purple: '#75509e', blue: '#3b6fb5', green: '#3f8a55' };
export const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

const has = (t: string, ...w: string[]) => w.some(x => new RegExp(`\\b${x}`).test(t));
/** Colour word closest before the thing being described, inside the same comma-separated phrase. */
function near(text: string, words: string[], table: Record<string, string>): string | undefined {
  for (const seg of text.split(/[,;.]| over | and a | with a /)) { const w = words.find(x => new RegExp(`\\b${x}`).test(seg)); if (!w) continue; const at = seg.search(new RegExp(`\\b${w}`)); let best: string | undefined, pos = -1; for (const c of Object.keys(table)) { const p = seg.search(new RegExp(`\\b${c}\\b`)); if (p >= 0 && p < at && p > pos) { best = table[c]; pos = p; } } if (best) return best; }
  return undefined;
}
export function parseLook(look: string, id = ''): Look {
  const t = ` ${look.toLowerCase().replace(/-/g, ' ')} `, h = hash(id + look);
  const wrap = has(t, 'headwrap', 'head wrap', 'gele');
  let tone = Object.keys(SKIN).find(k => new RegExp(`\\b${k}( brown)? skin|skin:? ${k}\\b`).test(t)); if (!tone && has(t, 'black woman', 'black man', 'nigerian', 'jamaican', 'ghanaian') || (!tone && wrap)) tone = 'deep';
  if (!tone && has(t, 'south asian', 'indian', 'pakistani', 'bengali', 'turban')) tone = 'brown'; if (!tone && has(t, 'freckle', 'ginger')) tone = 'pale';
  const [skin, skinShade] = SKIN[tone ?? ['light', 'medium', 'light', 'brown', 'olive'][h % 5]];
  const age = has(t, 'child', 'kid', 'boy', 'girl', 'schoolgirl', 'schoolboy', 'aged nine', 'aged ten') ? 'kid' : has(t, 'seventies', 'eighties', 'nineties', 'sixties', 'elderly', 'pensioner', 'old ') ? 'old' : has(t, 'teen', 'twenties', 'student', 'young') ? 'young' : 'mid';
  const tied = has(t, 'tied up', 'bun', 'topknot', 'top knot', 'pinned up'), curly = has(t, 'curl', 'frizz');
  const hairStyle: Look['hairStyle'] = has(t, 'bald', 'shaved head') ? 'bald' : has(t, 'receding', 'thinning', 'balding') ? 'receding' : has(t, 'afro') ? 'afro' : has(t, 'braid', 'locs', 'dreadlock', 'plait') ? 'braids' : tied ? (curly ? 'curlybun' : 'bun') : has(t, 'ponytail', 'pigtail') ? 'ponytail' : curly ? 'curly' : has(t, 'bob') ? 'bob' : has(t, 'spik', 'mohawk', 'messy') ? 'spiky' : has(t, 'quiff', 'slick') ? 'quiff' : has(t, 'long hair', 'long dark', 'long blonde', 'long straight') ? 'long' : has(t, 'short', 'crop', 'fade', 'buzz') ? 'short' : (['short', 'bob', 'quiff', 'long'] as const)[h % 4];
  const hair = near(t.replace(/\w+ streak/g, 'streak'), ['hair', 'curls', 'bob', 'quiff', 'afro', 'braids', 'locs', 'bun', 'ponytail', 'pigtail', 'crop', 'plait'], HAIR) ?? (age === 'old' ? HAIR.silver : has(t, 'streak') ? HAIR.dark : [HAIR.brown, HAIR.black, HAIR.dark][h % 3]);
  const streak = has(t, 'streak') ? (has(t, 'silver streak', 'grey streak', 'white streak') ? HAIR.silver : near(t, ['streak'], HAIR)) : undefined;
  const hats: Array<[NonNullable<Look['hat']>, string[]]> = [['headwrap', ['headwrap', 'head wrap', 'gele']], ['hijab', ['hijab', 'headscarf']], ['turban', ['turban', 'dastar']], ['flatcap', ['flat cap']], ['beanie', ['beanie', 'woolly hat', 'bobble hat']], ['santa', ['santa']], ['hardhat', ['hard hat', 'helmet']], ['headband', ['headband', 'hairband', 'bandana']], ['crown', ['paper crown', 'crown']], ['rollers', ['rollers', 'curlers']], ['cap', ['baseball cap', ' cap']]];
  const hat = hats.find(([, w]) => w.some(x => t.includes(x))); const hatWords = hat?.[1].map(x => x.trim()) ?? [];
  const tops: Array<[Look['top'], string[]]> = [['gown', ['dressing gown', 'robe']], ['dungarees', ['dungarees', 'overalls', 'boiler suit']], ['collar', ['dog collar', 'clerical']], ['suit', ['suit', 'blazer', 'waistcoat', 'jacket']], ['cardigan', ['cardigan']], ['coat', ['coat', 'parka', 'anorak', 'mac ']], ['hoodie', ['hoodie']], ['jumper', ['jumper', 'sweater', 'turtleneck', 'polo neck', 'fleece']], ['scrubs', ['scrubs', 'uniform', 'tunic']], ['vest', ['vest top', 'string vest', 'tank top']], ['polo', ['polo']], ['shirt', ['shirt', 'blouse']], ['tee', ['t shirt', 'tee', 'dress']]];
  const isTee = t.includes('t shirt'); const top = tops.find(([k, w]) => w.some(x => t.includes(x)) && !(k === 'shirt' && isTee)) ?? ['tee', ['top']] as [Look['top'], string[]];
  const pal = ['#c9372c', '#75509e', '#1f7f86', '#dba32b', '#22325a', '#ef6f5e', '#3f8a55'];
  const props: Look['props'] = new Set();
  for (const [k, w] of [['pencil', ['pencil']], ['earrings', ['earring', 'hoops']], ['headphones', ['headphone']], ['mug', ['mug', 'cup of tea', 'tea in hand', 'teacup']], ['lanyard', ['lanyard']], ['necklace', ['necklace', 'pearls', 'beads']], ['cat', [' cat ', ' cat.', ' cat,']], ['baby', ['baby']], ['phone', ['phone']], ['freckles', ['freckle']], ['flask', ['flask']], ['dog', [' dog ', ' dog.', ' dog,', 'terrier', 'whippet']], ['towel', ['towel']], ['tinsel', ['tinsel']]] as const) if (w.some(x => t.replace('dog collar', '').replace('headphone', 'headset').includes(x)) || (k === 'headphones' && t.includes('headphone'))) props.add(k);
  if (props.has('phone') && !/\bphone/.test(t.replace('headphone', ''))) props.delete('phone');
  return {
    skin, skinShade, hair, hairStyle, streak, hat: hat?.[0], hatColour: near(t, hatWords, COLOURS) ?? pal[(h >>> 3) % pal.length],
    beard: has(t, 'stubble') ? 'stubble' : has(t, 'goatee') ? 'goatee' : has(t, 'beard') ? 'full' : has(t, 'moustache', 'mustache', 'tache') ? 'moustache' : undefined,
    glasses: has(t, 'glasses', 'specs', 'spectacles') ? (has(t, 'reading glasses', 'half moon') ? 'half' : has(t, 'round') ? 'round' : 'square') : undefined, cord: has(t, 'on a cord', 'on a chain'), lines: age === 'old' || has(t, 'fifties', 'fifty'), age,
    top: top[0], topColour: near(t, top[1].map(x => x.trim()), COLOURS) ?? pal[h % pal.length], gilet: has(t, 'gilet', 'hi vis'), apron: has(t, 'apron') ? near(t, ['apron'], COLOURS) ?? '#f4f5f7' : undefined,
    scarf: /\bscarf/.test(t.replace('headscarf', '')) ? near(t, ['scarf'], COLOURS) ?? '#c9372c' : undefined, tie: /\b(bow )?tie\b/.test(t) ? near(t, ['tie', 'bow'], COLOURS) ?? '#c9372c' : undefined, props,
  };
}
