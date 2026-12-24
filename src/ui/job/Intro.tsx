import { useState } from 'react';
import type { Level } from '../../shared/types';
import { isPhone } from '../phone/phone';
import { Brief } from '../phone/Brief';
import { Chat } from './Chat';

/** How a job opens: a chat on the doorstep, or on a phone one card with everything on it. */
export function Intro({ level, end, done }: { level: Level; end: string; done: () => void }) {
  const [phone] = useState(isPhone);
  return phone ? <Brief level={level} done={done} /> : <Chat lines={level.intro} title={level.title} sub={level.address} end={end} done={done} />;
}
