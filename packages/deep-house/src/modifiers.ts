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
// The address is the source when it names any: at the open, its moves replace the instrument moves the browser kept
// (`adoptAddressModifiers`), and the desk writes the address again on every move and on RESET
// (`machine/desk.ts`), so the address always says what the instruments play.

import { linkQuery, linkRaw } from './link-table.ts';
import { keptDesk, cleanDesk, writeDesk } from './desk-store.ts';

export type Moves = Record<string, Record<string, number>>;

const VOICE = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const PATH = /^[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z0-9_]+)*$/;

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
    if (!VOICE.test(voice) || !PATH.test(path) || !Number.isFinite(x)) continue;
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

/**
 * **At the open**: an address naming moves puts them in the kept desk in place of the instrument moves kept before
 * (the rest of the desk — strips, bands, the stage — is left as it was), so the desk's own restore plays them.
 * Whether it did.
 */
export function adoptAddressModifiers(search?: string | null): boolean {
  const moves = addressModifiers(search);
  if (!moves) return false;
  const was = keptDesk() ?? cleanDesk();
  writeDesk({ ...was, device: moves, aside: { ...was.aside, device: {} } });
  return true;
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
  } catch (e) { /* a page with no history to write on */ }
}
