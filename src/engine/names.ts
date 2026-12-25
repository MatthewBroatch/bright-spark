/** Plain names for the things on a board, for sentences the player reads. */
import type { CoreEndRef, DeviceSpec, DeviceType, Installation, WireColour } from '../shared/types';

/** What each type is called, then other words that already say as much in a label. */
const NOUNS: Partial<Record<DeviceType, [string, ...string[]]>> = {
  'consumer-unit': ['consumer unit', 'board'], 'met': ['main earth terminal', 'earth'], 'pipe': ['pipe'],
  'ceiling-rose': ['light', 'rose', 'lights', 'lamp'], 'light': ['light', 'lights', 'lamp'],
  'switch-1way': ['switch'], 'switch-2way': ['switch'], 'switch-intermediate': ['switch'], 'switch-smart': ['smart switch', 'switch'], 'pull-cord': ['pull cord', 'switch'],
  'plug-13a': ['plug'], 'socket': ['socket', 'sockets'], 'fcu': ['fused spur', 'spur'], 'dp-switch': ['switch', 'isolator'],
  'cooker-switch': ['cooker switch', 'switch', 'isolator'], 'appliance': ['appliance'],
};

/** "Shower, 9.5 kW" → "the shower"; a switch labelled "Front door" → "the “Front door” switch". */
export function nameOf(spec: DeviceSpec): string {
  const load = spec.props?.load?.name;
  if (load && spec.type === 'appliance') return `the ${soften(load)}`;
  const [noun, ...others] = NOUNS[spec.type] ?? [spec.type.replace(/-/g, ' ')];
  const label = spec.label?.split(',')[0].trim();
  if (!label) return `the ${noun}`;
  const words = label.toLowerCase().split(/\s+/);
  if (![noun, ...others].some(n => n.split(' ').every(w => words.includes(w)))) return `the “${label}” ${noun}`;
  return /\d$/.test(label) ? soften(label) : `the ${soften(label)}`;
}

export const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Drop the capital at the front, unless the rest shows it is a proper name. */
function soften(label: string): string {
  return /\s[A-Z]/.test(label) || /^[A-Z]{2}/.test(label) ? label : label[0].toLowerCase() + label.slice(1);
}

const COLOURS: Partial<Record<WireColour, string>> = {
  'green-yellow': 'green and yellow', 'old-red': 'red', 'old-black': 'black', 'bench-red': 'red', 'bench-black': 'black',
};

/** "the loose brown wire tagged “From the board”" */
export function nameOfEnd(inst: Installation, ref: CoreEndRef): string {
  const [cable, end, core] = ref.split(':');
  const spec = inst.cables[cable].spec;
  const colour = spec.cores.find(c => c.id === core)!.colour;
  const tag = spec.ends[Number(end) as 0 | 1].tag;
  return `the loose ${COLOURS[colour] ?? colour} wire${tag ? ` tagged “${tag}”` : ''}`;
}
