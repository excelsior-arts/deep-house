// **The mix length kept in this browser** (the owner, 12-31: "I want to try it to set to some value permanently when I'm
// quickly searching for songs"): the seconds the private tier's slider in the machine view was left at, read as the page
// opens where its address says no `mixsec`. A dev or preview build only: `__PRIVATE_TOOLS__` is false in a release,
// which then reads and writes nothing. Never a widget's page, whose length is the framing page's to say. Small and pure,
// as the clock's settings are (`midi/settings.ts`).

import { mixSecOf } from './performance.ts';
import { WIDGET_VIEW } from './widget-mode.ts';

export const MIX_KEY = 'deep-house.mix-length';
const ON = typeof __PRIVATE_TOOLS__ !== 'undefined' && __PRIVATE_TOOLS__ && !WIDGET_VIEW;

/** The kept seconds, or `null` for the style's own. */
export function readKeptMix(): number | null {
  if (!ON) return null;
  try { return mixSecOf(localStorage.getItem(MIX_KEY)); } catch (e) { return null; }
}

/** Keeps the seconds, or forgets them for `null`. */
export function keepMix(seconds: number | null): void {
  if (!ON) return;
  try {
    if (seconds === null) localStorage.removeItem(MIX_KEY);
    else localStorage.setItem(MIX_KEY, String(seconds));
  } catch (e) { /* nothing kept: the length holds until the page is opened again */ }
}
