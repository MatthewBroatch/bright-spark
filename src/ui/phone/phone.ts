import { useSyncExternalStore } from 'react';

/** Narrow screens, and phones held sideways. Tablets and desktop windows keep the desktop flow. */
const mq = typeof matchMedia === 'function' ? matchMedia('(max-width: 700px), (max-width: 960px) and (max-height: 500px)') : null;
export const isPhone = () => !!mq?.matches;
export const usePhone = () => useSyncExternalStore(f => { mq?.addEventListener?.('change', f); return () => mq?.removeEventListener?.('change', f); }, isPhone, () => false);
