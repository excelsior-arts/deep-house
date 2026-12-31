// **The machine view's setup, kept** (round machine-midi, his word 11-14: *"every time I close machine view all
// settings … are lost … ideally we should be able to go to machine view and back to full ring view without losing
// immediate user setup, moreover to retain it on web page refresh or app crash. So users reset settings in machine view
// intentionally they want to go back to defaults."*).
//
// What the desk has set — the strips' Mute, Solo, sends-off and levels and the presses they follow, the master's
// band leans, the instruments' moved lines, the stage blocks' moved lines, the armed scene — is the listener's own,
// kept in this browser under one key and written on each change, so a crash loses nothing. Only RESET in the machine
// view clears it. It is never the link: a link plays the same for anyone (`link.ts` reads none of it).
//
// This module is small and pure, so the ring's page can read it at boot without the view's chunk: the control puts
// the strips on the first set it builds (`control.ts`), and the ring marks a track circle that is off or changed
// (`ring.ts`). The desk itself writes it (`machine/desk.ts`) and puts the rest back (`machine/keep.ts`).

/** Where this browser keeps the desk: beside the view's other choices (`deep-house.machine.scenes`, `.ledger`). */
export const DESK_KEY = 'deep-house.machine.desk';
/** The shape, by number: a later page's is left alone, never read or written over. */
export const DESK_SCHEMA = 1;

type Kind = 'mute' | 'solo' | 'dry';

/** The desk as it is kept. Every field is what `machine/desk.ts` holds, by value. */
export interface KeptDesk {
  schema: number;
  mix: { mute: string[]; solo: string[]; dry: string[]; gain: Record<string, number> };
  /** a strip's key (`part:<key>`, `bus:<name>`) → the instruments its press put on the list */
  presses: Record<Kind, Record<string, string[]>>;
  /** band → lean in dB over the room */
  bands: Record<string, number>;
  /** instrument → line → number */
  device: Record<string, Record<string, number>>;
  /** stage line → number */
  stage: Record<string, number>;
  /** the stage lines' boxes (path → box id), so a reader with no stage table can say which bus a move is on */
  boxes: Record<string, string>;
  /**
   * the moved lines the last page's room refused (another link's builds them): kept, unheard there, for the next page
   * that puts the desk back to try again, until RESET. The ring marks none of them. (Absent in a desk kept before it.)
   */
  aside: { device: Record<string, Record<string, number>>; stage: Record<string, number> };
  /** the scene a recall armed, and the desk as the recall left it (to tell it moved since) */
  armed: { name: string; applied: string } | null;
}

const isTable = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const strings = (x: unknown): string[] => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string') : []);
const numbers = (x: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  if (isTable(x)) for (const [k, v] of Object.entries(x)) if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
  return out;
};
const lists = (x: unknown): Record<string, string[]> => {
  const out: Record<string, string[]> = {};
  if (isTable(x)) for (const [k, v] of Object.entries(x)) { const s = strings(v); if (s.length) out[k] = s; }
  return out;
};

/** A clean desk: nothing set. */
export function cleanDesk(): KeptDesk {
  return { schema: DESK_SCHEMA, mix: { mute: [], solo: [], dry: [], gain: {} }, presses: { mute: {}, solo: {}, dry: {} }, bands: {}, device: {}, stage: {}, boxes: {}, aside: { device: {}, stage: {} }, armed: null };
}

/** Whether a kept desk sets anything at all. */
export function deskSets(d: KeptDesk | null): boolean {
  if (!d) return false;
  return !!(d.mix.mute.length || d.mix.solo.length || d.mix.dry.length || Object.keys(d.mix.gain).length
    || Object.keys(d.bands).length || Object.keys(d.device).length || Object.keys(d.stage).length
    || Object.keys(d.aside.device).length || Object.keys(d.aside.stage).length);
}

/** A stored text as a desk, or `null` where it is none, spoiled, or a later page's. */
export function readDesk(raw: string | null): KeptDesk | null {
  if (!raw) return null;
  let t: unknown;
  try { t = JSON.parse(raw); } catch (e) { return null; }
  if (!isTable(t) || t.schema !== DESK_SCHEMA || !isTable(t.mix)) return null;
  const device: Record<string, Record<string, number>> = {};
  if (isTable(t.device)) for (const [v, lines] of Object.entries(t.device)) { const n = numbers(lines); if (Object.keys(n).length) device[v] = n; }
  const p = isTable(t.presses) ? t.presses : {};
  const armed = isTable(t.armed) && typeof t.armed.name === 'string' && typeof t.armed.applied === 'string' ? { name: t.armed.name, applied: t.armed.applied } : null;
  const boxes: Record<string, string> = {};
  if (isTable(t.boxes)) for (const [k, v] of Object.entries(t.boxes)) if (typeof v === 'string') boxes[k] = v;
  const a = isTable(t.aside) ? t.aside : {};
  const asideDevice: Record<string, Record<string, number>> = {};
  if (isTable(a.device)) for (const [v, lines] of Object.entries(a.device)) { const n = numbers(lines); if (Object.keys(n).length) asideDevice[v] = n; }
  return {
    schema: DESK_SCHEMA,
    mix: { mute: strings(t.mix.mute), solo: strings(t.mix.solo), dry: strings(t.mix.dry), gain: numbers(t.mix.gain) },
    presses: { mute: lists(p.mute), solo: lists(p.solo), dry: lists(p.dry) },
    bands: numbers(t.bands), device, stage: numbers(t.stage), boxes, aside: { device: asideDevice, stage: numbers(a.stage) }, armed,
  };
}

interface Bin { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
function bin(): Bin | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch (e) { return null; }
}

// the desk as last written or read, for the ring to draw from without parsing the store each frame
let now: KeptDesk | null | undefined;
/**
 * **The instrument moves here are a link's** (`?modifiers=`, `modifiers.ts`; the owner, 12-30: they *"will be active only
 * within current browser page, because it's part of deep link, but not really overriding the existing modifiers"*): this
 * page plays them and marks them, and every write leaves the store's own instrument moves as the store has them. The rest
 * of the desk is the listener's and is kept as ever.
 */
let borrowed = false;
let serial = 0;
const listeners = new Set<(tab: boolean) => void>();

// **Another tab's RESET is this page's too** (the 11-18 review): the desk is this browser's, one key, and a RESET in one
// tab was undone by the other's next move writing its own desk back. The browser says when another page of this origin
// took the key away; the desk is clean here too, and the listeners are told it came from another tab (the desk lets
// everything go, `machine/keep.ts`; the ring takes its marks away). Another tab's move is not taken: each page plays its
// own theme, and the strips a press follows differ between them, so two pages taking each other's would answer each
// other for ever; the last to move writes the key, as before. A page never hears its own writes this way.
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('storage', (e: StorageEvent) => {
    if ((e.key !== DESK_KEY && e.key !== null) || (e.key !== null && e.newValue !== null)) return;
    // nothing kept is left to stand under a link's moves: from here this page's are kept like any
    borrowed = false;
    if (!now) return;
    now = null;
    serial++;
    for (const fn of listeners) fn(true);
  });
}

/** The kept desk: read once from the store, then as the desk writes it. A browser that keeps nothing has none kept, and plays clean. */
export function keptDesk(): KeptDesk | null {
  if (now === undefined) {
    try { const b = bin(); now = readDesk(b ? b.getItem(DESK_KEY) : null); } catch (e) { now = null; }
  }
  return now;
}

/** How many times the kept desk has changed in this page: a reader redraws when it moves. */
export const deskSerial = (): number => serial;

/** Be told when the kept desk changes: `tab` where another tab of this browser cleared it (its RESET). */
export function watchDesk(fn: (tab: boolean) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** **A link's instrument moves on this page's desk, and on nothing kept** (`borrowed`): the desk reads as kept with them in place of its own. */
export function borrowDevice(device: KeptDesk['device']): void {
  const was = keptDesk() ?? cleanDesk();
  borrowed = true;
  now = { ...was, device, aside: { ...was.aside, device: {} } };
  serial++;
  for (const fn of listeners) fn(false);
}

/** Keep the desk as it stands (a clean desk takes the key away). Written at once: a crash a moment later loses nothing. */
export function writeDesk(d: KeptDesk): void {
  const sets = deskSets(d);
  const text = sets ? JSON.stringify(d) : '';
  const was = now === undefined ? undefined : now ? JSON.stringify(now) : '';
  now = sets ? d : null;
  if (was !== text) { serial++; for (const fn of listeners) fn(false); }
  try {
    const b = bin();
    if (!b) return;
    // a later page's desk is not written over
    const raw = b.getItem(DESK_KEY);
    if (raw) { try { const t = JSON.parse(raw) as { schema?: unknown }; if (typeof t.schema === 'number' && t.schema > DESK_SCHEMA) return; } catch (e) { /* spoiled: written over */ } }
    // under a link's moves the store's own stay as they stand there now, another tab's last write included
    const own = borrowed ? readDesk(raw) : null;
    const keep = borrowed ? { ...d, device: own?.device ?? {}, aside: { ...d.aside, device: own?.aside.device ?? {} } } : d;
    if (deskSets(keep)) b.setItem(DESK_KEY, borrowed ? JSON.stringify(keep) : text); else b.removeItem(DESK_KEY);
  } catch (e) { /* this browser keeps nothing: the page plays on, clean after a reload */ }
}
