// **The broken kit in front plays a sampled break, by default** (round breaks-kit, his word 11-06: *"I checked links but
// they all sound like before we got new drums, did we even get drums? … it's hard to evaluate sound when it's still using
// house drums. The beats were fine but it didn't move the needle to [the benchmark's] sound"*). Where the kit is broken
// and drawn forward at the breaks' pace (the form's gate, `bigBeatFits`: Spark at 0.6 or over, 100-150 BPM, where the
// benchmark's 136 sits; the kit in front's 88-116 would leave the place's own themes on the house kit), its kit is the
// one fitted to the big beat benchmark, at the benchmark's balance, through what a sampled break passes through; the
// house's kit, the laid-back broken kits and the fast places never take it. The row is `recipes/arrangement/break-kit.json`.
//
//   the sounds   the kick (`kickBreak`), the hats loose and closed (`hatBreak`, `hatBreakClosed`), a clap at the
//                backbeat lane as the break snare (the snare already is, `BROKEN_KIT_SOUNDS`): a sound swap on the
//                events, each hit keeping its step, its velocity and its gain; the cast counts the drawn voice
//   the balance  the backbeat over the form's own lift and the hats, on the plan, so the trim reads them
//   the room     the kit in one place (its top's noise in one channel, its short room narrow: the benchmark's kit is a
//                mono sample) and the kick's top sent into the room with the snare and the hats
//   the bus      the grit and the pump on the drums' group (the engine's `master.kitBus`)
//
// Root is not read here. Past the house's Root the kit's kick, its bus, the bass and the voices are Root's scale's
// (`src/root-scale.ts`), which runs after this pass and reads two rows of this one: Ember's nudge on its drive
// (`bus.ember`, written on the read as `emberDb`) and the form's ride of its drive and glue (`bus.ride`, `kitRideAs`).
//
// What it did is written on the track (`breakKit`).

import type { PlanEvent, Track } from './generator.ts';
import { mergeParams } from '@deep-house/engine/params';
import ROW from '../recipes/arrangement/break-kit.json' with { type: 'json' };
import BIG_BEAT from '../recipes/arrangement/big-beat.json' with { type: 'json' };

type BusRow = { grit?: Record<string, number>; pump?: Record<string, number>; room?: { kitRoom?: number } };
/** Ember on the scale's drive, and the form's ride of its drive and glue (read by `src/root-scale.ts`) */
const EMBER = ROW.bus.ember;
const RIDE = ROW.bus.ride;
const BUS = ROW.bus as BusRow;
const SWAP = ROW.sounds.swap as Record<string, string>;
const db = (x: number) => Math.pow(10, x / 20);

/** What the kit pass did on a theme, for the readouts. */
export interface BreakKitRead {
  /** where a held layer leads, the rule played (`heldAs`) */
  held?: boolean;
  /** the decibels the theme is aimed and trimmed under the model for the break's dynamics (`dynamics.trimDb`) */
  dynamicsDb?: number;
  swapped: Record<string, number>;
  /** the gain each swapped voice took for its lane's "off" (`offShift`), by the drawn voice: one almost everywhere */
  shifts: Record<string, number>;
  backbeatDb: number;
  hatsDb: number;
  /** the break bass over the drawn bass's level (the benchmark's bass is the mix's loudest band) */
  bassDb: number;
  kickRoom: number;
  /** Ember's decibels on the drive Root's scale writes on the kit's bus (`bus.ember`) */
  emberDb: number;
  /** (round breaks-hats) the tail each break hat's note carries (`sounds.ringTail`); nought where none */
  ringTail?: number;
  /** (round breaks-hats) where the held rule layers the hats over the glue (`held.topsAround`), their step back to the hit's level */
  aroundDb?: number;
}

/** The kit's bus on the theme: the engine's grit and pump, and the floor of the kit's send into its room. */
function busOn<T extends Track>(track: T): void {
  const po = (track.paramOverrides ?? {}) as { master?: Record<string, unknown>; space?: Record<string, number> };
  const { grit, pump, room } = BUS;
  const master = { ...(po.master ?? {}) };
  delete master.kitBus;
  if (grit || pump) master.kitBus = { ...(grit ? { grit } : {}), ...(pump ? { pump } : {}) };
  const space = { ...(po.space ?? {}) };
  if (room?.kitRoom != null) space.kitRoom = Math.max(space.kitRoom ?? 0, room.kitRoom);
  track.paramOverrides = { ...po, master, space } as T['paramOverrides'];
}

/** The form's ride with a stated ease (`bus.ride`): open on the drops and the mains after one; what an eased chain gives back per unit of easing, in decibels. */
function rideWith(track: Track, ease: number): Array<{ t: number; value: number; db: number }> {
  const R = RIDE as { share: Record<string, number>; firstMain: number; rampBeats: number };
  const secs = track.arrangement?.sections ?? [];
  if (!R || !secs.length) return [];
  const bs = track.barSeconds, ramp = (R.rampBeats * bs) / 4;
  let dropped = false;
  const out: Array<{ t: number; value: number; db: number }> = [];
  const at = (t: number, value: number) => ({ t, value, db: +(-ease * (1 - value)).toFixed(3) });
  for (const s of secs) {
    if (s.kind === 'drop') dropped = true;
    const v = s.kind === 'main' && !dropped ? R.firstMain : R.share[s.kind] ?? 1;
    const t = +(s.startBar * bs).toFixed(4);
    const prev = out.length ? out[out.length - 1].value : null;
    if (prev == null) out.push(at(0, v));
    else if (prev !== v) out.push(at(+Math.max(out[out.length - 1].t, t - ramp).toFixed(4), prev), at(t, v));
  }
  if (out.length === 1) out.push(at(+(track.bars * bs).toFixed(4), out[0].value));
  return out;
}
/** The ride on a plan the kit pass played, with a stated ease (Root's scale: its drive and glue ride the form). */
export function kitRideAs<T extends Track>(track: T, easeDb: number): void {
  const auto = { ...(track.automation ?? {}) } as Track['automation'] & { kitRide?: Array<{ t: number; value: number; db: number }> };
  const ride = rideWith(track, easeDb);
  if (ride.length > 1) auto.kitRide = ride; else delete auto.kitRide;
  track.automation = auto;
}

/**
 * @param shift the gain a hit takes playing `to` in the place of `from` (the generator's `offShift` over the room's levels)
 * @param birds the theme's spell, for Ember's nudge on the drive Root's scale writes
 */
export function breakKit<T extends Track>(track: T, shift: (from: string, to: string) => number = () => 1,
  birds: { spell?: Partial<Record<string, number>> } = {}): BreakKitRead {
  const back = ROW.sounds.backbeatLayer;
  const swapped: Record<string, number> = {};
  const shifts: Record<string, number> = {};
  const B = db(ROW.balance.backbeatDb), H = db(ROW.balance.hatsDb), Ba = db(ROW.balance.bassDb ?? 0), kickRoom = ROW.room.kickRoom;
  const G = (ROW.balance as { backbeatGainDb?: number }).backbeatGainDb != null ? db((ROW.balance as { backbeatGainDb: number }).backbeatGainDb) : null;
  for (const e of track.events as PlanEvent[]) {
    const to = SWAP[e.voice];
    // the clap plays the break snare at the backbeat lane only (a clap elsewhere is a clap)
    if (to && (e.voice !== 'clap' || e.layer === back)) {
      swapped[e.voice] = (swapped[e.voice] ?? 0) + 1;
      const g = (shifts[e.voice] ??= shift(e.voice, to));
      if (g !== 1) e.p = { ...e.p, gain: +(Number(e.p?.gain ?? 1) * g).toFixed(6) };
      e.drawn = e.drawn ?? e.voice;
      e.voice = to;
    }
  }
  // **The backbeat at one level, each hit keeping its shape** (the release review, 11-10). The lane plays at
  // `backbeatGainDb` whatever house voice the row drew: the lift (`backbeatDb`) rode the drawn voice's lane level, so the
  // snare sat 3.8 dB louder behind a snare than behind a clap (his ear, 11-06: 'a bit loud' at one seed, 'the pattern
  // lost' at the next). The level is the voice's ordinary hit's (the gain most of its hits carry), and every other hit
  // keeps its distance from it: the big beat form runs first and writes the lid under a breakdown, the fill's louder
  // last hits and the stop's roll as gains, which one flat level had erased (66 lid hits of seed 12's breakdown at the
  // full level, a kick 20 dB under them). A backbeat voice the swap leaves (a rimshot, a snap) takes the same level
  // instead of the lift on top of the form's own, which put it 10 dB over the house's. The gain it had stays on the note
  // (`gainWas`): nothing plays it, and the link digest reads it.
  const ordinary = new Map<string, number>();
  if (G != null) {
    const seen = new Map<string, Map<number, number>>();
    for (const e of track.events as PlanEvent[]) if (e.layer === back) {
      const m = seen.get(e.voice) ?? new Map<number, number>(); seen.set(e.voice, m);
      const g = +Number(e.p?.gain ?? 1).toFixed(4); m.set(g, (m.get(g) ?? 0) + 1);
    }
    for (const [v, m] of seen) ordinary.set(v, [...m].sort((x, y) => y[1] - x[1] || y[0] - x[0])[0][0]);
  }
  for (const e of track.events as PlanEvent[]) {
    const ref = e.layer === back ? ordinary.get(e.voice) : undefined;
    if (ref != null && ref > 0 && G != null) {
      const was = Number(e.p?.gain ?? 1);
      e.p = { ...e.p, gainWas: +was.toFixed(6), gain: +(G * was / ref).toFixed(4) };
    }
    else if (e.layer === back && B !== 1) e.p = { ...e.p, gain: +(Number(e.p?.gain ?? 1) * B).toFixed(4) };
    else if (e.layer === 'hats' && H !== 1 && (e.voice === 'hatBreak' || e.voice === 'hatBreakClosed')) e.p = { ...e.p, gain: +(Number(e.p?.gain ?? 1) * H).toFixed(4) };
    if (e.voice === 'subBreak' && Ba !== 1) e.p = { ...e.p, gain: +(Number(e.p?.gain ?? 1) * Ba).toFixed(4) };
    if (e.voice === 'kickBreak' && kickRoom > 0) e.p = { ...e.p, room: Math.max(Number(e.p?.room ?? 0), kickRoom) };
  }
  quietRuns(track.events as PlanEvent[], back);
  const emberDb = +Math.max(-EMBER.mostDb, Math.min(EMBER.mostDb, (Number(birds.spell?.ember ?? EMBER.centre) - EMBER.centre) * EMBER.dbPerUnit)).toFixed(2);
  const sends = ROW.room.sends as Record<string, number>;
  const space = ROW.room.space as Record<string, number>;
  track.paramOverrides = mergeParams(track.paramOverrides || {}, {
    ...(Object.keys(sends).length ? { sends } : {}),
    ...(Object.keys(space).length ? { space } : {}),
  }) as T['paramOverrides'];
  busOn(track);
  const read: BreakKitRead = { swapped, shifts, backbeatDb: ROW.balance.backbeatDb, hatsDb: ROW.balance.hatsDb, bassDb: ROW.balance.bassDb ?? 0, kickRoom, emberDb };
  (track as T & { breakKit?: BreakKitRead }).breakKit = read;
  if (heldLeads(track)) heldAs(track, read);
  // **The break's hats ring on to their next hit** (round breaks-hats, `sounds.ringTail`): the tail on each break hat's
  // note, the open hat the held rule plays among them
  const R = ROW.sounds as { ringTail?: number; ringDb?: number };
  if (Number(R.ringTail ?? 0) > 0) { ringOn(track, Number(R.ringTail), Number(R.ringDb ?? 20)); read.ringTail = Number(R.ringTail); }
  return read;
}

/** The tail on each break hat's note (`sounds.ringTail`, `ringDb`); a tail of nought takes it off. */
function ringOn(track: Track, ringTail: number, ringDb: number): void {
  const hats = breakHatsOf();
  for (const e of track.events as PlanEvent[]) {
    if (e.layer !== 'hats' || !hats.has(e.voice)) continue;
    const { ringTail: _t, ringDb: _d, ...p } = (e.p ?? {}) as Record<string, unknown>;
    e.p = ringTail > 0 ? { ...p, ringTail, ...(ringDb > 20 ? { ringDb } : {}) } : p;
  }
}

/** The break's own hats: the swap's, and the open hat the held rule plays. */
const breakHatsOf = (): Set<string> => new Set([...Object.values(SWAP).filter((v) => v.startsWith('hat')), HELD.openHat ?? 'hatBreakOpen']);

/**
 * **A run of quiet strokes is two hands** (the `run` row): three or more backbeat strokes on consecutive sixteenths, all
 * under `lightUnder` of the bar's loudest, play the strokes between the eighths as ghost strokes a few milliseconds late.
 */
function quietRuns(events: PlanEvent[], back: string): void {
  const R = (ROW as { run?: { lightUnder: number; minStrokes: number; lateMs: number; hit: string } }).run;
  if (!R) return;
  const bars = new Map<number, PlanEvent[]>();
  for (const e of events) if (e.layer === back && e.voice === 'snareBreak' && typeof e.step === 'number') {
    const b = e.bar ?? 0; if (!bars.has(b)) bars.set(b, []); bars.get(b)!.push(e);
  }
  for (const hits of bars.values()) {
    const loud = Math.max(...hits.map((e) => Number(e.p?.vel ?? 1)));
    const quiet = hits.filter((e) => Number(e.p?.vel ?? 1) <= R.lightUnder * loud).sort((a, b) => a.step! - b.step!);
    let run: PlanEvent[] = [];
    const close = () => {
      if (run.length >= R.minStrokes) for (const e of run) if (e.step! % 2 === 1) {
        e.t = +(e.t + R.lateMs / 1000).toFixed(6);
        e.p = { ...e.p, hit: R.hit };
      }
      run = [];
    };
    for (const e of quiet) { if (run.length && e.step! !== run[run.length - 1].step! + 1) close(); run.push(e); }
    close();
  }
}

/** After the trim (`set-plan.ts`): the break's room under the limiter. */
export function breakKitTrim<T extends Track>(track: T): void {
  const k = (track as T & { breakKit?: BreakKitRead }).breakKit;
  if (k) dynamicsAs(track, k, Number((ROW as { dynamics?: { trimDb?: number } }).dynamics?.trimDb ?? 0));
}

/**
 * **The break's room under the limiter** (his pick 11-09, option A): the theme aimed and trimmed `db` under the place's
 * model, the aim moved with the trim so every reading of one against the other (the hats' ceiling, the hand-overs) holds
 * and only the limiter's work changes. Moves from whatever amount the theme had.
 */
function dynamicsAs<T extends Track>(track: T, k: BreakKitRead, db: number): void {
  const step = db - (k.dynamicsDb ?? 0);
  if (!step) { k.dynamicsDb = db; return; }
  track.trimDb = +((track.trimDb ?? 0) + step).toFixed(3);
  const t = track as T & { aimLufs?: number };
  if (t.aimLufs != null) t.aimLufs = +(t.aimLufs + step).toFixed(3);
  k.dynamicsDb = db;
}

/**
 * **Where a held layer leads, the theme keeps its own mix** (round breaks-drive, 11-10; his word on Drive - Eli's Ignition
 * against public 2.5: *"the mix changed completely, pads were primary then, also drums had cymbals or open hat which
 * added a lot of tuning groove"*; the sketches a-g, then h, *"this track seems to have most of the original vibe"*, and
 * *"let's settle h as default"*; the reese line *"should be subject for birds and rules, so maybe pads is a good rule"*;
 * the open hat *"for loud pads make sense, as it creates that hypnotic feel"*).
 *
 * The fact (`heldLeadsOf`, made once by the generator before the bed is folded and stamped on the plan as `heldLeads`):
 * a held lane (the theme's sustained role) sounds through at least `through` of the first groove's first phrase. Where
 * it does, the kit pass keeps what the theme drew under it:
 *   - the held layers as drawn (the generator: no carve of the strings, no low note of the bed lifted);
 *   - the theme's own bass line and entry (the big beat form: no kit-before-the-bass gap, no struck rig, no lid,
 *     thinning or crash), its own bass voice in the break sub's place (`bassBack`), `bassDb` over the lane;
 *   - the held lanes and the figure's lane back at their level against the louder break kit (`heldDb`, `keysDb`);
 *   - the open hat's ring (`openHat`), the kit's pump off and the kit through one compressor (`glue`, `kickInGroup`),
 *     the break hats `hatsDb` up.
 * The decibels are read off one theme's stems (Eli's first main on public 2.5 against the Breaks build); a measured
 * per-theme read of the kit's lift is the next step (the plan's own read built in the round gave 2.0 of the 4.5).
 */
type HeldRow = {
  says: string; through: number; lanes?: string[]; openHat?: string; pumpOff?: boolean; hatsDb?: number; introHatsDb?: number;
  glue?: Record<string, number>; kickInGroup?: boolean; heldDb?: number; keysDb?: number; bassBack?: boolean; bassDb?: number;
  /** (round breaks-hats) the hats layered over the glued kit: the engine's `kitBus.topsAround`, and their step back to the hit's level */
  topsAround?: boolean; aroundHatsDb?: number;
};
const HELD = (ROW as unknown as { held: HeldRow }).held;
/**
 * The fact: a held lane sounding through `through` of the first groove's first phrase (its bars from the section's
 * first phrase to its second, else the whole section). `held`: the theme's held lanes.
 */
export function heldLeadsOf(events: readonly PlanEvent[], sections: Track['arrangement']['sections'], barSeconds: number, held: ReadonlySet<string>): boolean {
  if (!held.size) return false;
  const first = sections.find((s) => s.kind === 'main' || s.kind === 'drop');
  if (!first) return false;
  const ph = (first as { phrases?: Array<{ startBar: number }> }).phrases ?? [];
  const from = first.startBar, to = ph[1]?.startBar ?? from + first.bars;
  const notes = events.filter((e) => e.layer && held.has(e.layer) && typeof e.p?.midi === 'number');
  let on = 0;
  for (let b = from; b < to; b++) {
    const t = b * barSeconds;
    if (notes.some((e) => e.t <= t + 1e-6 && e.t + Number(e.p?.dur ?? 0) > t + 1e-6)) on++;
  }
  return to > from && on / (to - from) >= HELD.through;
}
/** The plan's fact, as the generator stamped it. */
export const heldLeads = (track: Track): boolean => !!(track as Track & { heldLeads?: boolean }).heldLeads;

/** The rule on a plan the kit pass played, where the fact holds (the end of `breakKit`). */
function heldAs<T extends Track>(track: T, k: BreakKitRead): void {
  const L = HELD;
  const events = track.events as Array<PlanEvent & { drawn?: string }>;
  const breakHats = new Set(['hatBreak', 'hatBreakClosed', L.openHat ?? 'hatBreakOpen']);
  const scale = (e: PlanEvent, g: number) => { e.p = { ...e.p, gain: +(Number(e.p?.gain ?? 1) * g).toFixed(4) }; };
  const heldLanes = new Set(L.lanes ?? []);
  const held = (track as T & { heldLanes?: string[] }).heldLanes;
  if (held) for (const l of held) heldLanes.add(l);
  const Ba = db(ROW.balance.bassDb ?? 0);
  const back = ROW.sounds.backbeatLayer;
  const quiet = track.arrangement.sections.filter((s) => s.kind === 'intro' || s.kind === 'breakdown').map((s) => [s.startBar * track.barSeconds, (s.startBar + s.bars) * track.barSeconds] as const);
  for (const e of events) {
    let wasSub = false;
    if (L.heldDb && heldLanes.has(e.layer)) scale(e, db(L.heldDb));
    if (L.keysDb && e.layer === 'keys') scale(e, db(L.keysDb));
    // the bass the theme drew back in the break sub's place, at the lane's own level (the row's lift and the swap's shift undone)
    if (L.bassBack && e.voice === 'subBreak' && e.drawn && SWAP[e.drawn] === 'subBreak') {
      if (Ba !== 1) scale(e, 1 / Ba);
      const g = k.shifts[e.drawn] ?? 1;
      if (g !== 1) scale(e, 1 / g);
      e.voice = e.drawn; delete e.drawn; wasSub = true;
    }
    if (L.bassDb && (e.voice === 'subBreak' || wasSub)) scale(e, db(L.bassDb));
    if (L.openHat && e.voice === 'hatBreak' && (e.drawn === 'hatLoose' || e.drawn === 'hatOpen')) e.voice = L.openHat;
    if (L.hatsDb && e.layer === 'hats' && breakHats.has(e.voice)) scale(e, db(L.hatsDb));
    if (L.topsAround && L.aroundHatsDb && e.layer === 'hats' && breakHats.has(e.voice)) scale(e, db(L.aroundHatsDb));
    // in the intro and the breakdowns the kit's tops stand back (`introHatsDb`): the pad leads the theme from its first bar
    // and through its breaks, and the kit in front's hats and backbeat stood 12-15 dB over the public build's there
    if (L.introHatsDb && (e.layer === 'hats' || e.layer === back) && quiet.some(([a, z]) => e.t >= a - 1e-6 && e.t < z - 1e-6)) scale(e, db(L.introHatsDb));
  }
  const po = { ...((track.paramOverrides ?? {}) as Record<string, unknown>) } as Record<string, unknown> & { master?: { kitBus?: Record<string, unknown> } & Record<string, unknown> };
  if (L.pumpOff || L.glue || L.kickInGroup || L.topsAround) {
    const { pump, ...kb } = (po.master?.kitBus ?? {}) as { pump?: unknown } & Record<string, unknown>;
    const next: Record<string, unknown> = { ...kb, ...(L.pumpOff || pump == null ? {} : { pump }), ...(L.glue ? { glue: L.glue } : {}), ...(L.kickInGroup ? { kick: true } : {}),
      ...(L.topsAround ? { topsAround: true } : {}) };
    const master = { ...(po.master ?? {}) };
    if (Object.keys(next).length) master.kitBus = next; else delete master.kitBus;
    po.master = master;
  }
  track.paramOverrides = po as T['paramOverrides'];
  k.held = true;
  if (L.topsAround) k.aroundDb = L.aroundHatsDb ?? 0;
}
