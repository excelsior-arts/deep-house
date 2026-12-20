// **The widget's page** (round widget, the owner 12-19: "It's basically just play, pause, and maybe go next if it's a
// playlist, without anything else. … It's basically just like a widget"). Another page frames this one in an iframe
// laid over its own picture, with `view=widget` added to any link the page opens (a track's, a featured track's with
// `in`, a playlist's share link). The page is then the ring alone on a clear ground: Play, Pause and Next, the birds
// standing and not answering a hand, nothing kept in this browser (`tv-mode.ts` holds the one guard both views share),
// no tab icon, no title, no lock-screen card, and a few messages with the page that frames it (`widget-host.ts`).
//
// Read once, before any module that stores anything is evaluated: `tv-mode.ts` imports it, and `ring.ts` imports that
// first. Imports nothing but the link's table, so it can be.
//
// The look is the owner's pick and not decided here: what the ring draws at a frame's size is a row of variants
// (`look`), and what lies under it is a second (`back`), which only the page that frames it can choose, since only it
// knows its picture. Both are read once, as the page opens, and only on a widget's page.

import { linkRaw } from './link-table.ts';

/** Whether this page is the widget's: `view=widget` on the address as the page opened. */
export const WIDGET_VIEW: boolean = (() => {
  try { return typeof location !== 'undefined' && linkRaw('view', location.search) === 'widget'; } catch (e) { return false; }
})();

/**
 * **What the widget draws** (`look`):
 *
 *   `ring`   the ring as the page draws it, at a frame's size and see-through (round widget, third pass; the owner,
 *            12-19: "It looks magical and all that vibes"): the band in the track's colours, the star, the birds where
 *            the track puts them, Play and Next where the page has them, the beat and the glow; no words. What the page
 *            hides with its black is cut out of what lies under it by masks (ring.ts), so nothing paints over the host.
 *   `band`   plain line work in one ink: the band, its lanes and sections, the needle, Play the centre, Next beside it.
 *   `rim`    plain line work: the band's two edges, the needle, Play and Next.
 */
export const WIDGET_LOOKS = ['ring', 'band', 'rim'] as const;
export type WidgetLook = typeof WIDGET_LOOKS[number];
/** The look a widget opens in where the address names none: the ring itself. */
export const LOOK_PICK: WidgetLook = 'ring';

/** **What lies under the ring** (`back`): `none` the lines alone on the host's picture, `disc` a soft dark disc. */
export const WIDGET_BACKS = ['none', 'disc'] as const;
export type WidgetBack = typeof WIDGET_BACKS[number];
export const BACK_PICK: WidgetBack = 'none';

/** A row's value where it is one of the variants, else the pick. */
const pick = <T extends string>(read: () => string | null, from: readonly T[], absent: T): T => {
  let v: string | null = null;
  try { v = typeof location !== 'undefined' ? read() : null; } catch (e) { v = null; }
  return (from as readonly string[]).includes(v ?? '') ? v as T : absent;
};

export const WIDGET_LOOK: WidgetLook = WIDGET_VIEW ? pick(() => linkRaw('look', location.search), WIDGET_LOOKS, LOOK_PICK) : LOOK_PICK;
export const WIDGET_BACK: WidgetBack = WIDGET_VIEW ? pick(() => linkRaw('back', location.search), WIDGET_BACKS, BACK_PICK) : BACK_PICK;
/**
 * **The keys the widget draws** (`keys`, round widget, fourth pass; the owner, 12-19: "we don't really need the inner
 * ring control circles. So pressing in the center is a play and pause, and we don't really need to play next for now.
 * Maybe later I'll enable it back"): a comma list of `play` and `next`. Absent or empty, the default: none, and on the
 * ring the centre is Play and Pause alone. Anything else in the list is left out. The host's `next` message goes to the
 * next track whether or not a Next key is drawn.
 */
export const WIDGET_KEY_NAMES = ['play', 'next'] as const;
export type WidgetKey = typeof WIDGET_KEY_NAMES[number];
export const WIDGET_KEYS: ReadonlySet<WidgetKey> = (() => {
  if (!WIDGET_VIEW) return new Set<WidgetKey>();
  let v: string | null = null;
  try { v = linkRaw('keys', location.search); } catch (e) { v = null; }
  return new Set((v ?? '').split(',').map((k) => k.trim()).filter((k): k is WidgetKey => (WIDGET_KEY_NAMES as readonly string[]).includes(k)));
})();

/**
 * **The ink** (`ink`): the one colour every line of the widget is drawn in, as six hex digits without the hash
 * (`ink=e8e0d0`), since only the host knows its picture and its own colours; anything else, and none, is the ring's
 * own colours on `ring` (its tiers of light kept either way) and the page's pale (`--pale`) on the plain looks.
 */
export const WIDGET_INK: string | null = (() => {
  if (!WIDGET_VIEW) return null;
  let v: string | null = null;
  try { v = linkRaw('ink', location.search); } catch (e) { v = null; }
  return v && /^[0-9a-f]{6}$/i.test(v) ? `#${v.toLowerCase()}` : null;
})();

// the head's own word for the first paint (`index.html`) is this module's to confirm: taken back where the address,
// read by the table's rules, is not a widget's
if (!WIDGET_VIEW && typeof document !== 'undefined' && document.documentElement.hasAttribute('data-widget')) {
  document.documentElement.removeAttribute('data-widget');
  document.documentElement.style.removeProperty('opacity');
}
if (WIDGET_VIEW && typeof document !== 'undefined') {
  const root = document.documentElement;
  root.dataset.widget = WIDGET_LOOK;
  root.dataset.back = WIDGET_BACK;
  if (WIDGET_INK) { root.style.setProperty('--w-ink', WIDGET_INK); root.dataset.ink = ''; }
  // Safari's own app banner is the top page's to show, never a frame's
  document.querySelector('meta[name="apple-itunes-app"]')?.remove();
  // (A clear page is not a light one: what tells a browser's or an extension's dark theme so is in the page's head
  // for every view, `index.html`.)
}
