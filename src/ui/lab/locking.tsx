/** Two benches about what's joined to what: lock a breaker off, and push wires into a joint. */
import { useEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import type { DeviceSpec, DeviceState } from '../../shared/types';
import { sound } from '../audio/sound';
import { person } from '../job/Chat';
import { Portrait } from '../portraits/Portrait';
import { parseLook } from '../portraits/look';
import { Screw } from '../board/bits';
import { Bulb, DeviceArt, RoseBody } from '../board/devices';
import { cuColumns, layoutOf } from '../board/layout';
import { PadlockArt, StillWire } from '../board/tools';
import { benchWays } from './hands';
import { Lines, presses, useLater } from './doing';
import type { StepProps } from './steps';
import { useTall } from './testing';

type Stage = 'on' | 'coming' | 'back' | 'off' | 'trying' | 'safe';
export function LockOff({ step, done, win, miss, say }: StepProps<'lock-off'>) {
  const ways = benchWays(step.ways), target = ways.find(w => w.label === step.want) ?? ways[0], who = person(step.who), skin = parseLook(who.look, who.id), { later } = useLater();
  const [stage, setStage] = useState<Stage>('on'), [off, setOff] = useState<string[]>([]), [main, setMain] = useState(true), [hold, setHold] = useState(false), [reach, setReach] = useState(false), [shake, setShake] = useState(0), said = stage === 'back' ? step.onTry : stage === 'safe' ? step.onLocked : null;
  const spec: DeviceSpec = { id: 'b', type: 'consumer-unit', x: 0, y: 0, props: { ways } }, c = cuColumns(spec), locked = stage === 'trying' || stage === 'safe', busy = stage === 'coming' || stage === 'trying' || done;
  const state: DeviceState = { on: main, ways: Object.fromEntries(ways.map(w => [w.id, { on: !off.includes(w.id), locked: locked && w.id === target.id }])), blown: false, fuse: 13, ratings: {}, boardRcdTripped: false };
  const flip = (id: string) => {
    if (busy || stage === 'safe') return; const w = ways.find(x => x.id === id)!, isOff = off.includes(id);
    if (hold) {
      if (id !== target.id) { sound.tickBad(); say(`That’s the ${w.label} breaker. Put it on ${target.label}.`, 'thinking'); return; }
      if (!isOff) { sound.tickBad(); say('Off first, then the padlock. It won’t go on a breaker that’s switched on.', 'thinking'); return; }
      sound.nip(); later(120, () => sound.clunk()); setHold(false); setStage('trying'); say(null);
      later(1000, () => { setReach(true); sound.door(); }); later(1700, () => { setShake(1); sound.relay(); }); later(2050, () => { setShake(2); sound.relay(); }); later(2500, () => { setReach(false); setStage('safe'); sound.tickGood(); }); later(3900, () => win());
      return;
    }
    sound.clunk();
    if (id !== target.id) { if (!isOff) { miss(); say(`That’s ${w.label}, not ${target.label}. Read the labels, and put that one back on.`, 'thinking'); setOff([...off, id]); } else { setOff(off.filter(x => x !== id)); say(null); } return; }
    if (isOff) { setOff(off.filter(x => x !== id)); if (stage === 'off') setStage('back'); return; }
    setOff([...off, id]); if (stage === 'on') say(null); else say('Off. Now the padlock, before anybody else wanders in.', 'happy');
    if (stage === 'on') { setStage('coming'); later(1100, () => { setReach(true); sound.door(); }); later(1800, () => { sound.clunk(); setOff(o => o.filter(x => x !== id)); }); later(2300, () => { setReach(false); setStage('back'); say('And it’s live again, with your fingers in it. **Off isn’t enough.** Switch it off once more, and lock it this time.', 'worried'); }); }
    else setStage('off');
  };
  const mainFlip = () => { if (busy || locked) return; sound.clunk(); if (main) say(`That’s the main switch: the whole house is off. Put it back, and just do ${target.label}.`, 'thinking'); else say(null); setMain(!main); };
  const grab = () => { if (busy || stage === 'safe') return; if (stage === 'on') { say(`Switch ${target.label} off first.`, 'thinking'); return; } sound.pick(); setHold(!hold); };
  const wayX = c.ways.find(w => w.way.id === target.id)!.x, vw = c.w + 8, lay = layoutOf(spec), short = ways.every(w => w.label.length <= 7), ready = stage === 'off' && !hold;
  return <div className="lab-lock">
    <svg className="lockboard" viewBox={`${-vw / 2} -132 ${vw} ${short ? 282 : 306}`} role="group" aria-label="A little switchboard">
      <DeviceArt spec={spec} state={state} hot />
      {/* one short word each: room to write them bigger than a real board does */}
      {short && c.ways.map(({ way, x }) => <g key={way.id} pointerEvents="none"><rect x={x - 32} y={122} width={64} height={24} fill="#fff" /><text x={x} y={140} fontSize={18} fontWeight={600} textAnchor="middle" fill="#14203a" className="nosel" textLength={way.label.length > 6 ? 57 : undefined} lengthAdjust="spacingAndGlyphs">{way.label}</text></g>)}
      {shake > 0 && stage === 'trying' && <g key={shake} className="wontbudge" transform={`translate(${wayX} 22)`}><path d="M-44-22l-12-10M-48 0h-15M44-22l12-10M48 0h15" stroke="#fff94a" strokeWidth="6" strokeLinecap="round" /></g>}
      {lay.controls.map(k => { const w = ways.find(x => x.id === k.way), name = w ? w.label : 'Main switch', isOn = w ? !off.includes(w.id) : main; return <g key={k.id} transform={`translate(${k.x} ${k.y})`} {...presses(hold && w ? `Padlock the ${name} breaker` : `${name}, ${isOn ? 'on' : 'off'}${locked && w?.id === target.id ? ', padlocked' : ''}`, () => (w ? flip(w.id) : mainFlip()))} data-way={w?.label ?? 'main'}><rect x={-(w ? 33 : 46)} y={-74} width={w ? 66 : 92} height={w ? 220 : 156} fill="transparent" />{hold && w?.id === target.id && <rect x={-31} y={-66} width={62} height={136} rx={8} fill="none" stroke="#fff94a" strokeWidth="6" className="wantring flat" />}</g>; })}
      {reach && <g key={stage} className="reach" pointerEvents="none"><g transform={`translate(${wayX} 34)`}><path d="M8 26Q30 86 210 520" fill="none" stroke="#14203a" strokeWidth="50" strokeLinecap="round" /><path d="M8 26Q30 86 210 520" fill="none" stroke={skin.skin} strokeWidth="42" strokeLinecap="round" /><path d="M58 146Q110 280 210 520" fill="none" stroke="#14203a" strokeWidth="62" /><path d="M60 151Q110 280 210 520" fill="none" stroke={skin.topColour} strokeWidth="54" /><rect x={-10} y={-8} width={20} height={44} rx={10} fill={skin.skin} stroke="#14203a" strokeWidth="4" transform="rotate(-14)" /><path d="M14 18q14 2 16 14" stroke={skin.skinShade} strokeWidth="4" fill="none" strokeLinecap="round" /></g></g>}
    </svg>
    <div className="lockside">
      <div className={`visitor${stage === 'coming' || stage === 'back' || locked ? ' here' : ''}`}><div className="face"><Portrait who={who} mood={stage === 'safe' ? 'shocked' : 'happy'} /></div><p aria-live="polite">{said && <><b>{who.name}</b>{said}</>}</p></div>
      <button className={`lockbtn${ready ? ' beckon' : ''}`} aria-pressed={hold} disabled={busy || stage === 'safe'} onClick={grab}><svg viewBox="-34 -34 72 120" aria-hidden="true">{locked ? null : <PadlockArt />}</svg><b>{locked ? 'It’s on the breaker' : hold ? 'Now tap the breaker' : 'Padlock and tag'}</b></button>
    </div>
  </div>;
}

/** The joint: one live wire already in, one lamp lit for every wire you add. */
export function Join({ step, done, win, say }: StepProps<'join'>) {
  const tall = useTall(), n = step.lamps.length, loop = step.as === 'loop', [inside, setIn] = useState<number[]>([]), [held, setHeld] = useState<number | null>(null), [at, setAt] = useState<{ x: number; y: number } | null>(null), { later } = useLater(), svg = useRef<SVGSVGElement>(null), drag = useRef<{ i: number; x: number; y: number; moved: boolean } | null>(null), ate = useRef(0);
  const W = tall ? 360 : 760, H = 430, J = { x: W / 2, y: loop ? 112 : 106 }, gap = Math.min(tall ? 118 : 200, (W - 20) / n), lx = (i: number) => W / 2 + (i - (n - 1) / 2) * gap, LY = 330, k = loop ? 1.06 : tall ? 1.35 : 1.6;
  // Each wire gets its own way in: along the bottom of a joint, or shoulder to shoulder on the Loop screw.
  const port = (i: number) => loop ? { x: J.x + (i - (n - 1) / 2) * 15, y: J.y - 18 } : { x: J.x + [-50, -25, 25, 50, 0][i % 5] * k * 0.96, y: J.y + 10 * k };
  const liveIn = loop ? { x: J.x, y: J.y - 34 } : { x: J.x, y: J.y - 24 * k };
  const push = (i: number) => { if (inside.includes(i)) return; setHeld(null); setAt(null); const next = [...inside, i]; setIn(next); sound.nip(); later(160, () => sound.lightOn()); say(null); if (next.length === n) later(1200, () => win()); };
  const pick = (i: number) => { if (done || inside.includes(i)) return; sound.pick(); setHeld(held === i ? null : i); };
  const joint = () => { if (done) return; if (held === null) { if (inside.length < n) say(`Tap a lamp’s loose wire first, then ${loop ? 'the Loop screw' : 'the joint'}.`, 'thinking'); return; } push(held); };
  const local = (e: { clientX: number; clientY: number }) => { const r = svg.current!.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H); return { x: (e.clientX - r.left - (r.width - W * s) / 2) / s, y: (e.clientY - r.top - (r.height - H * s) / 2) / s }; };
  const down = (i: number) => (e: RPE) => { if (e.button > 0 || inside.includes(i) || done) return; drag.current = { i, x: e.clientX, y: e.clientY, moved: false }; };
  useEffect(() => {
    const mv = (e: PointerEvent) => { const d = drag.current; if (!d) return; if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 9) return; if (!d.moved) sound.pick(); d.moved = true; setHeld(d.i); setAt(local(e)); };
    const up = (e: PointerEvent) => { const d = drag.current; drag.current = null; if (!d?.moved) return; ate.current = performance.now(); setAt(null); const q = local(e); if (e.type === 'pointerup' && Math.hypot(q.x - J.x, q.y - J.y) < 105) push(d.i); else setHeld(null); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); return () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
  });
  const free = inside.length < n;
  return <div className="lab-join"><svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={loop ? 'The Loop screw and some lamps' : 'A joint and some lamps'}>
    {/* everybody's way home */}
    <StillWire c="blue" w={9} d={`M0 ${H - 14}H${W}`} />{step.lamps.map((_, i) => <StillWire key={i} c="blue" w={9} d={`M${lx(i) + 12} ${LY + 22}V${H - 14}`} />)}
    {loop ? <><g transform={`translate(${J.x} ${J.y + 9}) scale(${k})`}><RoseBody />{([[-68, -8], [68, -8], [0, 62]] as const).map(([x, y], i) => <Screw key={i} x={x} y={y} r={10} rot={i * 60} fill="url(#brass)" />)}</g></>
      : <g transform={`translate(${J.x} ${J.y}) scale(${k})`}><rect x={-74} y={-40} width={148} height={80} rx={8} fill="#070d1f" opacity=".4" transform="translate(4 8)" /><rect x={-74} y={-40} width={148} height={80} rx={8} fill="#e6eaee" stroke="#8d94a0" strokeWidth="2.500" /><rect x={-66} y={-20} width={132} height={14} rx={3} fill="url(#copperV)" /></g>}
    <StillWire c="brown" w={11} d={loop ? `M${J.x} -6V${liveIn.y}` : `M${J.x} -6V${liveIn.y}`} tip={`M${J.x} ${liveIn.y - 4}V${liveIn.y + 16}`} /><path d={`M${J.x} -6V${liveIn.y}`} className="flow" stroke="#fff94a" strokeWidth="6" strokeDasharray="0.1 24" fill="none" /><g transform={`translate(${J.x + 24} 20)`}><rect x={-8} y={-15} width={98} height={30} rx={8} fill="#14203a" /><circle cx={7} r={7} fill="#ff4a2e" stroke="#fff" strokeWidth="2" className="neon" /><text x={20} y={6} fontSize={16} fontWeight={700} fill="#fff" className="nosel">Live in</text></g>
    {!loop && <g transform={`translate(${J.x} ${J.y}) scale(${k})`}>{[-50, -25, 0, 25, 50].map(x => <g key={x}><rect x={x - 10} y={2} width={20} height={32} rx={4} fill="#f08a1c" stroke="#8f4a05" strokeWidth="1.500" /><path d={`M${x - 5} 10h10`} stroke="#fff" strokeWidth="3" opacity=".6" strokeLinecap="round" /></g>)}</g>}
    {loop && <Screw x={J.x} y={J.y - 18} r={12} rot={30} fill="url(#brass)" />}
    <g {...presses(loop ? 'The Loop screw' : 'The joint', joint, done || !free)}><rect x={J.x - 100} y={loop ? J.y - 74 : J.y - 48 * k} width={200} height={loop ? 116 : 96 * k} rx={14} fill="transparent" />{held !== null && <rect x={J.x - (loop ? 40 : 82 * k)} y={loop ? J.y - 38 : J.y - 48 * k} width={loop ? 80 : 164 * k} height={loop ? 38 : 96 * k} rx={12} fill="none" stroke="#fff94a" strokeWidth="6" className="wantring flat" />}</g>
    {step.lamps.map((name, i) => { const on = inside.includes(i), q = port(i), x = lx(i), up = held === i, tip = on ? q : up && at ? at : { x: x - 14, y: LY - (up ? 104 : 88) }, bend = on ? `M${x - 12} ${LY - 34}C${x - 12} ${LY - 100} ${q.x} ${q.y + 90} ${q.x} ${q.y + (loop ? 18 : 22 * k)}` : `M${x - 12} ${LY - 34}Q${x - 24} ${(LY - 34 + tip.y) / 2} ${tip.x} ${tip.y + 14}`; return <g key={i} {...presses(on ? `${name}, lit` : up ? `${name}’s wire, in your hand` : `${name}’s loose wire. Pick it up`, () => { if (performance.now() - ate.current > 250) pick(i); }, on)} onPointerDown={down(i)} style={{ touchAction: 'none' }} data-lamp={i}>
      <rect x={x - gap / 2 + 2} y={LY - 118} width={gap - 4} height={178} fill="transparent" />{on && <circle cx={x} cy={LY} r={74} fill="url(#glow)" className="bloom" />}
      <StillWire c="brown" w={11} d={bend} tip={on ? undefined : `M${tip.x} ${tip.y + 16}V${tip.y - 2}`} glow={up} />{on && <path d={bend} fill="none" stroke="#fff94a" strokeWidth="6" strokeDasharray="0.1 24" className="flow" style={{ animationDirection: 'reverse' }} />}
      {on && loop && <Screw x={J.x} y={J.y - 18} r={12} rot={30 + inside.length * 70} fill="url(#brass)" />}
      <g transform={`translate(${x} ${LY})`}><Bulb level={on ? 1 : 0} r={27} /></g><g transform={`translate(${x} ${LY + 52})`}><rect x={-gap / 2 + 6} y={-15} width={gap - 12} height={name.length * 9 > gap - 16 ? 42 : 25} rx={7} fill="#fff" stroke="#14203a" strokeWidth="2.500" /><Lines t={name} x={0} y={4} size={16} max={Math.floor((gap - 16) / 8.6)} /></g>
    </g>; })}
    <g pointerEvents="none"><text x={J.x} y={loop ? J.y + 30 : J.y + 62 * k} fontSize={18} fontWeight={800} textAnchor="middle" fill={loop ? '#14203a' : '#fff'} stroke={loop ? '#f6f2e9' : '#14203a'} strokeWidth="5" paintOrder="stroke" className="nosel">{loop ? 'LOOP' : 'Joint'}</text></g>
  </svg><p className="benchnote" aria-live="polite">{!free ? 'All joined, all live' : held !== null ? `Now tap ${loop ? 'the Loop screw' : 'the joint'}` : `${inside.length ? `${n - inside.length} to go. ` : ''}Tap a lamp’s loose wire`}</p></div>;
}
