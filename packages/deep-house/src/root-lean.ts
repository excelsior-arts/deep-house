// **The level Root's lean takes away, given back** (round root-level, 11-12; `recipes/arrangement/root-lean.json`). His
// word on the birds round's quieter tracks under Root 100 %: *"should the engine be a bit updated to rebalance the volume
// toward up a bit in these cases? or would it be hard to listen to various tracks in playlist when volume goes up and
// down too noticeably?"*, then *"ok, let's try"*.
//
// Under the house's Root the bass line and the master's low shelf lean down, in a straight line to Root's nought (the
// places' `ROOT_UNDER`, the fast places' own leans; the generator writes what they stand at against the house's Root
// as `track.rootLean`). The trim's model reads neither: refitting it to see them would move every theme at and over
// the house's Root, and a column fitted at the house would read the lean at the average bass, where the loss runs
// from 0.3 LU (a struck line in a full mix) to 3.7 (a drone whose bass is the room). So the loss is read here, off the
// plan, and given back on the trim after the model's, as the break kit's bus and Root's scale give back theirs
// (`breakKitTrim`, `rootScaleTrim`):
//
//   the bass's part   its share of the window's K-weighted power as the plan reads every note (`stretchK`, the hat
//                     floor's read), the lean taken off, and the loudness a power sum loses when that share falls by
//                     the line's lean and the shelf's
//   the shelf's part  the kick's body and the bed's low notes: so many LU a decibel of the shelf's lean
//   in trim           over what a decibel of lift gives back through the theme's glue, drum clip and limiter, by the
//                     density its place asks (a beat-led groove gives back 0.4 LU a decibel, a deep one 0.6, a drone 0.95)
//
// The lean, the balance it leaves (the bass and the low end as far under the rest as before), the limiter's work at
// the house and everything at or over the house's Root are as they were: a theme with no lean reads nothing here.
// Rules on the plan's facts (the lean, the notes, the theme having drums), never a place, a genre, a theme or a seed.

import ROW from '../recipes/arrangement/root-lean.json' with { type: 'json' };

/** What Root's lean stands at against the house's Root (the generator's), and what this gives back. */
export interface RootLeanRead {
  /** the bass line's lift and the master's low shelf, dB against the house's Root (nought or under) */
  subDb: number;
  shelfDb: number;
  /** the bass's share of the window's power as the plan reads it, the lean taken off */
  share?: number;
  /** the LU the lean takes, as read, and the decibels given back on the trim */
  lossLu?: number;
  giveBackDb?: number;
}

const dbPow = (db: number) => Math.pow(10, db / 10);

/**
 * The loudness Root's lean takes from a window, in LU (nought or under): `allK` the window's K-weighted power as the
 * plan reads every note, `bassK` the bass line's (both with the lean on the line, as planned; dB, null where none
 * sounds), `drumless` a theme with no drums.
 */
export function leanLossLu(lean: { subDb: number; shelfDb: number }, allK: number | null, bassK: number | null, drumless: boolean): { lossLu: number; share: number } {
  const B = ROW.bass, sub = Math.min(0, lean.subDb), shelf = Math.min(0, lean.shelfDb);
  let share = 0;
  if (allK != null && bassK != null && Number.isFinite(allK) && Number.isFinite(bassK)) {
    // the bass as it would read without the line's lean, against the window with it put back
    const all = dbPow(allK), bass = Math.min(all, dbPow(bassK)), was = bass * dbPow(-sub);
    share = Math.min(B.most, (was / Math.max(1e-30, all - bass + was)) * (drumless ? dbPow(B.drumlessDb) : 1));
  }
  const bassLu = share > 0 ? B.weight * 10 * Math.log10(1 - share * (1 - dbPow(sub + shelf))) : 0;
  return { lossLu: +(bassLu + ROW.shelf.luPerDb * shelf).toFixed(3), share: +share.toFixed(4) };
}

/**
 * LU a decibel of trim moves a theme's grooves by, at the density its place asks (`densityAmountOf`): through the glue
 * that follows the trim, the drum clip and the limiter (a drone 0.95, a deep groove 0.6, a beat-led one 0.39). Measured
 * both ways: the lift Root's give-back puts on (round root-level) and the decibels a struck saw line's lift takes off
 * (round trance-bass-level: 0.42 at the trance places' 0.92-0.98, 56 grooves).
 */
export const levelSlopeOf = (density: number): number => Math.max(0.2, ROW.trim.slope.atNought + ROW.trim.slope.perDensity * Math.max(0, Math.min(1, density)));

/**
 * After the trim (`set-plan.ts`): the level the lean took, given back. `read` reads the grooves' K-weighted power, every
 * note or the bass line's; `drumless` a theme with no drums; `density` the density its place asks (`densityAmountOf`);
 * `mostDb` the place's ceiling on the trim. Nothing where the theme has no lean.
 */
export function rootLeanTrim<T extends { trimDb?: number }>(track: T, read: (bass: boolean) => number | null, drumless: boolean, density: number, mostDb?: number): void {
  const k = (track as T & { rootLean?: RootLeanRead }).rootLean;
  if (!k || !(k.subDb < 0 || k.shelfDb < 0)) return;
  const { lossLu, share } = leanLossLu(k, read(false), read(true), drumless);
  const was = track.trimDb ?? 0;
  // a LU over what a decibel of lift gives back at the theme's density; never past the row's most, nor the place's own
  // ceiling on the trim where it states one
  const slope = levelSlopeOf(density);
  const giveBackDb = +Math.max(0, Math.min(-lossLu / slope, ROW.trim.mostDb, mostDb != null ? mostDb - was : Infinity)).toFixed(3);
  Object.assign(k, { share, lossLu, giveBackDb });
  if (giveBackDb > 0) track.trimDb = +(was + giveBackDb).toFixed(3);
}
