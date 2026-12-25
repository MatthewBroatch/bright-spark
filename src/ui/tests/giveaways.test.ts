import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { StateCreator } from 'zustand';
import { content } from '../../content';
import { Board } from '../board/Board';
import { casework } from '../callouts/caseStore';
import { Clipboard } from '../callouts/Clipboard';
import { EditButtons, MoBubble, PowerButton, Tools } from '../job/Hud';
import { useGame } from '../state/game';

// Zustand hands a render without a browser its very first state. We want the state now.
vi.mock('zustand', async orig => {
  const z = await orig<typeof import('zustand')>();
  return { ...z, create: (init: StateCreator<unknown>) => { const api = z.createStore(init); api.getInitialState = api.getState; return Object.assign((pick: (s: unknown) => unknown = x => x) => z.useStore(api, pick), api); } };
});

const { cases } = content.callouts!, named = (id: string) => cases.find(c => c.id === id)!;
/** Everything on the screen, labels for screen readers and all, before anybody touches anything. */
const screen = async (id: string, guilty: string) => {
  casework.begin(named(id), guilty); casework.toWork(); await vi.advanceTimersByTimeAsync(9000);
  const html = renderToStaticMarkup(h('div', null, h(Board, null, h(MoBubble)), h(Clipboard, { open: true, close: () => {} }), h(Tools), h(EditButtons, { phone: false }), h(PowerButton))); casework.end(); return html;
};
describe('nothing on the screen gives it away', () => {
  beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });
  it('draws the same board whoever did it, when the trouble looks the same', async () => {
    const px = (t: string) => t.replace(/<details.*?<\/details>/, '' /* what they said on the phone is a clue, and meant to be */).replace(/\d+\.\d+/g, n => String(Math.round(Number(n)))), looks = named('half-dead').causes.map(c => c.id), first = px(await screen('half-dead', looks[0])); expect(first.length).toBeGreaterThan(20000); expect(first).toContain('Fused spur');
    for (const id of looks.slice(1)) expect(px(await screen('half-dead', id)) === first, id).toBe(true);
  });
  it.each(cases.flatMap(c => c.causes.map(x => [c.id, x.id] as const)))('%s, %s: no loose, blown, gone, snapped or faulty anywhere, and no “Show current”', async (id, guilty) => {
    const named1 = named(id), html = named1.causes.reduce((t, c) => t.split(c.name).join(''), await screen(id, guilty)).replace(/class="[^"]*"/g, '').replace(/<details.*?<\/details>/, ''); expect(html).not.toMatch(/\b(loose|blown|gone|snapped|faulty|broken|nail|guilty|Empty)\b/i); expect(html).not.toContain('Show current');
  });
  it.each(cases.flatMap(c => c.causes.map(x => [c.id, x.id] as const)))('%s, %s: no wire has a halo or a glow on it when you arrive, head torch or not', async (id, guilty) => {
    useGame.getState().patch({ upgrades: ['torch'] }); const html = await screen(id, guilty); useGame.getState().patch({ upgrades: [] });
    const strands = html.split('data-strand=').slice(1); expect(strands.length).toBeGreaterThan(5); for (const x of strands) { const own = x.split('class="mid"')[0]; expect(own).not.toContain('pickglow'); expect(own).not.toContain('opacity=".8"'); }
  });
});
