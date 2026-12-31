// **The machine view's instrument moves, on the address** (`?modifiers=`).
//
// A line moved in an instrument's panel (`hatBreakOpen`'s `base`, the reese's `clip.drive`) is kept in this browser by
// the desk (`desk-store.ts`); this puts the same moves on the address too, so a bookmark or a copied address bar
// plays the instrument as it was moved, on any browser. One entry a moved line, a comma between:
//
//   ?modifiers=hatBreakOpen.base:430,hatBreakOpen.peakHz:4600,hatBreakOpen.ratios.2:2.5
//
// The voice, a dot, the line's path, a colon, the number. A list index is written as a dot and the index
// (`ratios[2]` is `ratios.2`), so the address carries no escaped brackets. The numbers are clamped to each line's own
// range when the desk puts them on, as a hand's move is; an entry that does not read is left out.
//
// The address is the source when it names any: the page that opens on it plays its moves (`adoptAddressModifiers`), and
// the desk writes the address again on every move and on RESET (`machine/desk.ts`), so the address always says what the
// instruments play. Whose they are is the listener's history (the owner, 12-30): a browser with no instrument move of its
// own keeps the link's as its own; one that has some plays the link's on this page alone, and keeps its own.

import { linkQuery, linkRaw } from './link-table.ts';
import { keptDesk, cleanDesk, writeDesk, borrowDevice } from './desk-store.ts';
import type { KeptDesk } from './desk-store.ts';
import { note, report, addressFlood } from './ledger.ts';

export type Moves = Record<string, Record<string, number>>;

const VOICE = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const PATH = /^[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z0-9_]+)*$/;

/** A name every object already has (`constructor`): never a voice or a line, and written through it would reach the page's own `Object`. */
const inherited = (key: string) => key.split('.').some((k) => k in Object.prototype);

/** A line's path as the address writes it: `ratios[2]` → `ratios.2`. */
const pathOut = (path: string) => path.replace(/\[(\d+)\]/g, '.$1');
/** And back: `ratios.2` → `ratios[2]`. */
const pathIn = (path: string) => path.replace(/\.(\d+)(?=\.|$)/g, '[$1]');

/** Moves as the address's value; `''` for none. Sorted, so the same moves always write the same address. */
export function encodeModifiers(moves: Moves): string {
  const out: string[] = [];
  for (const voice of Object.keys(moves).sort()) {
    if (!VOICE.test(voice)) continue;
    for (const path of Object.keys(moves[voice]).sort()) {
      const x = moves[voice][path];
      if (typeof x !== 'number' || !Number.isFinite(x)) continue;
      const p = pathOut(path);
      if (!PATH.test(p)) continue;
      out.push(`${voice}.${p}:${+x.toPrecision(6)}`);
    }
  }
  return out.join(',');
}

/** The address's value as moves; entries that do not read are left out. */
export function decodeModifiers(raw: string | null | undefined): Moves {
  const moves: Moves = {};
  for (const entry of String(raw ?? '').split(',')) {
    const colon = entry.lastIndexOf(':');
    if (colon < 0) continue;
    const key = entry.slice(0, colon).trim();
    const value = entry.slice(colon + 1).trim();
    const dot = key.indexOf('.');
    if (dot < 0 || !value) continue;
    const voice = key.slice(0, dot);
    const path = key.slice(dot + 1);
    const x = Number(value);
    if (!VOICE.test(voice) || !PATH.test(path) || inherited(key) || !Number.isFinite(x)) continue;
    (moves[voice] ??= {})[pathIn(path)] = x;
  }
  return moves;
}

/** The address's moves, or `null` where it names none. */
export function addressModifiers(search?: string | null): Moves | null {
  const raw = linkRaw('modifiers', search);
  if (raw === null) return null;
  return decodeModifiers(raw);
}

/** A kept desk's instrument moves, the ones a room before refused among them: what the address says of it. */
export function movesOf(d: Pick<KeptDesk, 'device' | 'aside'> | null): Moves {
  const all: Moves = {};
  if (d) for (const from of [d.aside.device, d.device]) for (const [v, lines] of Object.entries(from)) all[v] = { ...(all[v] ?? {}), ...lines };
  return all;
}

/** Whose the address's moves are on this page: `none` it names none, `own` the ones kept here, `kept` a link's, kept as this browser's first, `page` a link's, this page's alone. */
export type Adopted = 'none' | 'own' | 'kept' | 'page';

/**
 * **At the open**, before anything reads the kept desk: an address naming moves plays them, in place of the instrument
 * moves kept here (the rest of the desk — strips, bands, the stage — is left as it was).
 *
 * The page writes its own moves on its own address, so an address saying what is kept is the listener's own page opened
 * again, and nothing changes. Else it is a link's (the owner, 12-30): *"if the same URL is open for the user that didn't
 * have any custom modifiers ever, it's like a blank spot, then we apply these modifiers and store them"*; and where some
 * are kept, the link's *"will be active only within current browser page"* (`borrowDevice`): what is moved on it after
 * goes on the address and is not kept, and the listener's own are there again on the next page without the link's.
 */
export function adoptAddressModifiers(search?: string | null): Adopted {
  const moves = addressModifiers(search);
  // a value nothing reads from is no ask: the kept moves stand
  if (!moves || !Object.keys(moves).length) return 'none';
  const was = keptDesk() ?? cleanDesk();
  const own = encodeModifiers(movesOf(was));
  if (own === encodeModifiers(moves)) return 'own';
  if (!own) { writeDesk({ ...was, device: moves }); return 'kept'; }
  borrowDevice(moves);
  note('desk', 'the link\'s instrument moves are this page\'s alone; the ones kept in this browser stay as they were');
  return 'page';
}

/** The search string (no `?`) with `modifiers` set to these moves, or taken off where there are none. */
export function withModifiers(search: string | null | undefined, moves: Moves): string {
  const q = linkQuery(search);
  const value = encodeModifiers(moves);
  if (value) q.set('modifiers', value);
  else q.delete('modifiers');
  // the address as a person reads it (`plain` in `link.ts`): our separators are legal in a query as they stand
  return q.toString().replace(/%3A/g, ':').replace(/%2C/g, ',').replace(/%2F/g, '/');
}

/** Write the moves onto the page's address, in place, where they differ from what it says. */
export function writeAddressModifiers(moves: Moves): void {
  try {
    const now = location.search.replace(/^\?/, '');
    const next = withModifiers(now, moves);
    if (next === now) return;
    history.replaceState(history.state, '', `${location.pathname}${next ? `?${next}` : ''}${location.hash}`);
  } catch (e) { /* a page with no history to write on */ report('address', 'the address could not be written', e, {}, addressFlood); }
}

/** How long the hand rests before its moves are written (ms): Safari refuses the address past 100 writes in a short while, and a drag is hundreds. */
const REST_MS = 300;
let waiting: { timer: number; moves: () => Moves } | null = null;

/** Write what is still waiting, at once. */
export function flushAddressModifiers(): void {
  if (!waiting) return;
  const { timer, moves } = waiting;
  waiting = null;
  clearTimeout(timer);
  writeAddressModifiers(moves());
}

/** Write the moves once the hand rests; a page left before then writes them as it goes, so a reload reads the last of them. */
export function restAddressModifiers(moves: () => Moves): void {
  // the desk moved where there is no page (a check's): no address to write
  if (typeof window === 'undefined') return;
  if (waiting) clearTimeout(waiting.timer);
  else window.addEventListener('pagehide', flushAddressModifiers, { once: true });
  waiting = { timer: window.setTimeout(flushAddressModifiers, REST_MS), moves };
}
