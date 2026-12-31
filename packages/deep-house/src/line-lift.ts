// **The level a struck saw line adds, taken back** (round trance-bass-level, 11-12; `recipes/arrangement/line-lift.json`).
// His word on the trance places' offbeat and rolling basses playing 0.5-1.9 LU over the level before them in their grooves:
// *"yeah this could be polished"*; the point is an even playlist across genres.
//
// A line row of the sub lines (`src/bass-lines.ts`) that plays the struck saw writes over the plain sub's lane: each note
// throws the saw's corner open and lets it fall across the note. The trim's model reads the line's notes and rate, and
// lowers the trim about the same for every line, but not the saw's top, which is loudness: the long notes the kick pumps
// land level with the plain sub's theme, the struck eighths and sixteenths over it, and more the higher the line sits and
// the heavier Root plays its sine. So the lift is read here, off the plan, and taken back on the trim after the model's,
// as Root's give-back and the break kit's bus give theirs (`rootLeanTrim`, `breakKitTrim`):
//
//   the line          LU its row adds at the register's centre and the trim's Root (the row's measured number)
//   the register      LU a semitone the line's notes sit over the centre in the grooves (their mean)
//   Root              LU a unit of Root as it plays over the trim's Root
//   in trim           over what a decibel of trim moves the grooves by at the theme's density (Root's give-back's slope,
//                     `levelSlopeOf`: 0.42 LU a decibel at the trance places, measured here going down as there going
//                     up); never a lift, never past the row's most
//
// The line, its sound, its level in the mix and its balance are as they were; only the theme's level moves. Rules on the
// plan's facts (the line row the theme plays, its notes, Root as it plays), never a place, a genre, a theme or a seed.

import ROW from '../recipes/arrangement/line-lift.json' with { type: 'json' };
import { levelSlopeOf } from './root-lean.ts';

/** What the line adds and what is taken back (beside the plan, as the trim is). */
export interface LineLiftRead {
  line: string;
  /** the line's notes in the grooves, their mean (MIDI), and Root as it plays */
  midi: number;
  root: number;
  /** LU the line adds, as read, and the decibels taken off the trim */
  liftLu: number;
  takenDb: number;
  /** decibels the line itself came down, every note of it, only where it plays (the second version) */
  lineDb?: number;
}

const LINES = ROW.lines as unknown as Record<string, number | string>;

/** LU the line row `line` adds over the plain sub, its notes' mean at `midi`, Root at `root`: nought for a line not listed. */
export function lineLiftLu(line: string, midi: number, root: number): number {
  const at = LINES[line];
  if (typeof at !== 'number' || !Number.isFinite(midi)) return 0;
  const lu = at + ROW.register.luPerSemitone * (midi - ROW.register.at) + ROW.root.luPerUnit * (root - ROW.root.at);
  return +Math.max(0, Math.min(ROW.trim.mostLu, lu)).toFixed(3);
}

/**
 * After the trim (`set-plan.ts`): the level the line adds, taken back. `line` the line row the theme plays (its sub line's
 * read), `midi` its notes' mean in the grooves (null where none sounds), `root` Root as it plays, `density` the density
 * its place asks (`densityAmountOf`). Nothing where the line adds nothing.
 */
export function lineLiftTrim<T extends { trimDb?: number }>(track: T, line: string | undefined, midi: number | null, root: number, density: number): void {
  if (!line || typeof LINES[line] !== 'number' || midi == null) return;
  const liftLu = lineLiftLu(line, midi, root);
  const takenDb = +(liftLu / levelSlopeOf(density)).toFixed(3);
  (track as T & { lineLift?: LineLiftRead }).lineLift = { line, midi: +midi.toFixed(2), root: +root.toFixed(3), liftLu, takenDb };
  if (takenDb > 0) track.trimDb = +((track.trimDb ?? 0) - takenDb).toFixed(3);
}

/** The lift read and kept beside the plan, nothing taken (`lineLiftTrim` off, round trance-bass-level's second version). */
export function lineLiftRead<T extends object>(track: T, line: string | undefined, midi: number | null, root: number): LineLiftRead | null {
  if (!line || typeof LINES[line] !== 'number' || midi == null) return null;
  const read: LineLiftRead = { line, midi: +midi.toFixed(2), root: +root.toFixed(3), liftLu: lineLiftLu(line, midi, root), takenDb: 0 };
  (track as T & { lineLift?: LineLiftRead }).lineLift = read;
  return read;
}

/**
 * **The line's own level, by the lift it reads** (round trance-bass-level, second version; his word 11-12: *"quieter tracks
 * will be noticeable in playlist of mixed genres"*): every note of the line down so many decibels, only where it plays,
 * so the grooves come back toward the plain sub's level and the breakdowns, the intros and the trim stay the theme's own.
 * The lift lives in the line's weight (its fundamental and first harmonics, 41-140 Hz), not in its top, so the level is
 * the tool; capped where its low band would meet the plain sub's (`mostDb`), so the bass never weighs less than the
 * house's. After the trim, which reads the line as it was drawn.
 */
export function lineDown<T extends object>(track: T): void {
  const k = (track as T & { lineLift?: LineLiftRead }).lineLift;
  const D = (ROW as unknown as { line: { voice: string; luPerDb: number; mostDb: number } }).line;
  if (!k || !(k.liftLu > 0)) return;
  const db = +Math.min(D.mostDb, k.liftLu / D.luPerDb).toFixed(3);
  k.lineDb = db;
  const g = Math.pow(10, -db / 20);
  const t = track as T & { events: Array<{ layer: string; voice: string; p: Record<string, unknown> }> };
  t.events = t.events.map((e) => (e.layer === 'bass' && e.voice === D.voice ? { ...e, p: { ...e.p, gain: +(Number(e.p.gain ?? 1) * g).toFixed(5) } } : e));
}
