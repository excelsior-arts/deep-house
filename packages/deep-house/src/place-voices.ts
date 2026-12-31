// A place's own voices, drawn by the birds (round bigbeat-grit-voices, 11-11; `recipes/arrangement/place-voices.json`).
//
// His word (11-11): the voices mined for the broken places "were very limited … need more gritty tools … more cartoon
// like sounds"; and on a Breaks theme "voices are not matching generally, this organ … amusement park like vibe". The
// mined families and the round's gritty ones were registered and played nowhere: a Breaks theme drew the house's pads,
// keys, organ stab and bass. Here a place's lane-sound entry names a row (`LaneSoundEntry.voices`), and the row is the
// place's palette: scenes (voices of one record), families by lane, letters along the birds.
//
//   the scene    one a theme, by the birds' distance from each scene's stand and a die of its own (`place-voices`);
//   the family   one a lane, among the scene's, by weight off the same stream;
//   the letter   the family's letter the birds stand nearest: no die, so a pull morphs the voice along its family.
//
// `drawOwnVoices` is that draw and nothing else (pure: the same birds and seed give the same voices). The generator
// pins the held and the struck lane's timbres with it where the lane's sound is pinned today; `ownVoicesPass` then does
// what only the finished plan can: a riff family's chords played on their root in its register, each letter at its
// measured level, the birds' edge and light on each note, the bass and the seam gesture in the place's voices.
//
// Its second pass (his ear on eight pairs, 11-11: a front "too cartoonish", "too simple", a mix "overload on grit"):
//   the cap      at most two driven lanes a theme: where the struck lane, the held lane and the bass all drew a driven
//                family, the held lane plays its family's clean voice (a pad is the glue);
//   the figure   a family may say what figure it is for (`figure.chord`, the notes a strike): a short sampled stab is
//                golden as chords in the background and a cartoon as a line of single stubs up front, so on a line the
//                lane plays the family's `else` (a ground front: long, processed, the grit moving across the phrase);
//   the front    the lane's figure is found by its notes, not its voice's name: a held voice playing stubs (a formant
//                pad struck in sixteenths never opens) is the figure, and the place's front plays it;
//   the curves   `voicing.apart` thins a figure to strikes no closer than so many beats; `voicing.long` holds a stub
//                until the next strike (a long curve, never a short stub);
//   the grind    `grind` walks a ground voice's notes from its plain body into its ground one across each phrase.
//
// The riff's own phrase (round breaks-leftovers, 11-11): a riff family that carries a `phrase` table writes the bars its
// voice plays again as a riff (`src/riff-phrase.ts`): open strokes and written muted ones, rests, a pickup, an answer
// every fourth bar, drawn by the seed and the birds, on the theme's chords.
//
// The default where a place's entry names a row (his word, 11-11: "have that switch on for breaks").

import FILE from '../recipes/arrangement/place-voices.json' with { type: 'json' };
import { Rng } from './rng.ts';
import { riffPhrase, type PhraseRow, type RiffPhraseRead } from './riff-phrase.ts';

type Birds = Readonly<Partial<Record<string, number>>>;
interface Letter { v: string | null; at: Birds; db?: number }
interface Voicing { root?: boolean; register?: readonly [number, number]; apart?: number; long?: number; under?: number }
interface Grind { from: number; to: number; bars: number }
/**
 * A struck bass line on its kicks: a line of notes shorter than `under` beats (a held line is left) with less than `most`
 * of its strikes on a kick is struck again on the kicks (each kick the line sounds under takes the line's note there,
 * `bar` strikes a bar at the most, each `least` beats long or more: a stub under a kick is no strike), and every note of a
 * struck line is held `hold` beats at the most and ends `gap` beats before the next: strikes on the kicks, rests between.
 */
interface KickRule { under: number; most: number; hold: number; least: number; gap: number; bar: number; carry?: Carry; strike?: Strike }
/**
 * **A struck line's strike against the kick** (round breaks-leftovers, 11-11): every note of a struck line stands `db` up, and
 * its hold at `sustain` of its strike where the row names one (the strike up, the hold where it stood: a carried note's
 * own hold, `Carry.sustain`, is written against the same strike).
 */
interface Strike { db: number; sustain?: number }
/**
 * **The struck line carried along a bird** (his ear, 11-11, on the line struck on its kicks: "the bass is more dozed, but
 * technically on bigger Loom values it could be more continuous, just not as swampy as it was"). At the bird's `from` and
 * under it the line is the kick rule's: strikes on the kicks, rests between. From there to `to` the line is carried
 * further, every step with the drums and none a bed:
 *   the hold     a note's length grows from the rule's `hold` to this `hold` (beats) and the rest before the next strike
 *                closes (`gap` to nought): ties across the kicks, each kick still a strike over the hold (the voice
 *                falls to its sustain after every strike);
 *   the melody   past `own` each kick takes the line's own note there, not its bar's first; and the line's own strikes
 *                between the kicks come back, `between` a bar at the most at `to`, under `soft` of the kicks' strikes'
 *                middle velocity (the kicks' strikes stay the anchor), none nearer than half a beat to a strike;
 *   the roll     past `roll.from`, the last bar of each `roll.bars` phrase ends in `roll.notes` sixteenths into the line;
 *   the lid      a note held past the rule's `hold` closes its lid to `lid` of its place across the note (`p.close`): the
 *                strike opens, the hold darkens, the next kick opens again: the filter moves with the drums; and its
 *                hold stands further under its strike the further the line is carried (`sustain`, the hold's share of the
 *                strike at `from` and at `to`, `p.sustain`): the longer the hold, the more room each kick lands in.
 */
interface Carry { bird: string; from: number; to: number; hold: number; own: number; between: number; soft: number; lid: number; sustain: readonly [number, number]; roll?: { from: number; bars: number; notes: number } }
interface Family {
  id: string; scenes: readonly string[]; w: number; letters: readonly Letter[];
  /** how far over the house voice it stands in for the family plays (`standIn` takes that voice's level, and a family in a bed's register reads under it there) */
  standDb?: number;
  /** a driven voice (the cap counts it), and the voice the family plays where the cap takes its drive */
  driven?: boolean; clean?: string;
  /** the figure the family is for (chords: the notes a strike at the least) and the family that plays a figure it is not for */
  figure?: { chord: number }; else?: string;
  voicing?: Voicing; grind?: Grind;
  /** a riff family's own phrase (`src/riff-phrase.ts`): the bars its voice plays written again as open and muted strokes */
  phrase?: PhraseRow;
  /** a bass family's line: the note under which a note goes up an octave, and the kick it is struck on */
  floor?: number; kick?: KickRule;
  from?: readonly string[]; tail?: number;
}
interface Scene { id: string; says: string; w: number; at: Birds }
interface NoteLean { bird: string; from: number; to: number }
interface Row {
  says: string; sigma: number; tile: Birds; scenes: readonly Scene[];
  /** a theme a held layer leads keeps its own held layer and front */
  heldLedKeeps?: boolean;
  /** the most driven lanes a theme plays */
  drivenMost?: number;
  /** the held layer a main with no harmonic part gets: its notes' gain where the theme has no held note to read it from, their velocity, the chord's voices and the phrase they are struck again on */
  glue?: { gain: number; db: number; vel: number; voices: number; bars: number };
  notes?: Readonly<Record<string, NoteLean>>;
  lanes: Readonly<Record<string, readonly Family[]>>;
}
const ROWS = (FILE as unknown as { rows: Record<string, Row> }).rows;

/**
 * **A held-led theme keeps its own held layer and front** (his ear, 11-11, on Drive - Eli's Ignition under the switch:
 * "the synth pads are almost non existed, in original they played all along the track which was giving it that nice
 * consistent hypnotic groove, also piano replaced with riff"). Where the plan's own fact holds (`heldLeads`: a held lane
 * sounds through most of the first groove's first phrase, `src/break-kit.ts`), the theme is made again with the place's
 * voices kept off those two lanes; the bass and the seam gesture still read the place's row.
 */
/** Whether a row keeps a held-led theme's own held layer and front (`heldLedKeeps`; held at false until his word on which version of his track he called great). */
export const heldLedKeeps = (rowId: unknown): boolean => !!(typeof rowId === 'string' && ROWS[rowId]?.heldLedKeeps);
let keeping = false;
export const ownFrontKept = (): boolean => keeping;
export function keepingOwnFront<R>(make: () => R): R {
  const was = keeping;
  keeping = true;
  try { return make(); } finally { keeping = was; }
}

/** What a lane drew: the family, the letter's voice (null: the place's own), its level and what the plan's pass does with it. */
export interface OwnVoice {
  family: string; v: string | null; db: number; driven?: boolean; clean?: string; floor?: number; kick?: KickRule; /** how far the kick rule's line is carried, 0 to 1 (`Carry`) */ carried?: number; voicing?: Voicing; grind?: Grind; phrase?: PhraseRow; from?: readonly string[]; tail?: number;
  /** the figure the family is for, and what plays a figure it is not for (the `else` family's letter, drawn with it) */
  chord?: number; alt?: OwnVoice;
  /** said by the pass: the voice it stood in for, the cap's clean voice, the figure's read */
  stoodFor?: string; capped?: boolean; figure?: number;
  /** the family's lift over the voice it stands in for (`Family.standDb`) */
  standDb?: number;
}
export interface OwnVoices { row: string; scene: string; lanes: Record<string, OwnVoice>; notes: Record<string, number>; drivenMost?: number; kept?: boolean; /** the theme's seed and the dice's birds, for the passes that draw on the finished plan (a riff's phrase) */ seed: string; birds: Birds }

const dist2 = (spell: Birds, at: Birds, base: Birds, axes: readonly string[]): number =>
  axes.reduce((s, b) => { const d = (spell[b] ?? 0) - (at[b] ?? base[b] ?? 0); return s + d * d; }, 0);

/** A family's letter where the birds stand: nearest on the birds its letters stand apart on, the tile's place on each where a letter says nothing. */
function letterOf(R: Row, fam: Family, sound: Birds): OwnVoice {
  const axes = [...new Set(fam.letters.flatMap((l) => Object.keys(l.at)))];
  let best = fam.letters[0], d0 = Infinity;
  for (const l of fam.letters) { const d = dist2(sound, l.at, R.tile, axes); if (d < d0 - 1e-12) { best = l; d0 = d; } }
  return { family: fam.id, v: best.v, db: best.db ?? 0, ...(fam.driven && best.v ? { driven: true } : {}),
    ...(fam.voicing ? { voicing: fam.voicing } : {}), ...(fam.grind ? { grind: fam.grind } : {}), ...(fam.phrase ? { phrase: fam.phrase } : {}), ...(fam.floor != null ? { floor: fam.floor } : {}), ...(fam.kick ? { kick: fam.kick } : {}),
    ...(fam.from ? { from: fam.from } : {}), ...(fam.tail != null ? { tail: fam.tail } : {}), ...(fam.figure ? { chord: fam.figure.chord } : {}), ...(fam.standDb ? { standDb: fam.standDb } : {}) };
}

/**
 * The draw: a scene by the birds and the seed, a family a lane, the letter the birds stand nearest. Null where no row is
 * named. The scene and the family are the arrangement and read the dice's spell (`spell`: Root held past the ring's
 * 100 %, round root-hold-form); the letter and the birds' edge and light are the sound and read the spell as it plays
 * (`sound`, Root as the link has it), so Root past 100 % still reaches a rawer letter.
 */
export function drawOwnVoices(rowId: string | undefined, spell: Birds, seed: string | number, sound: Birds = spell): OwnVoices | null {
  const R = rowId ? ROWS[rowId] : undefined;
  if (!R) return null;
  const rng = new Rng(`${seed}::place-voices`);
  const scene = rng.weighted(R.scenes.map((s) => ({ v: s.id, w: s.w * Math.exp(-dist2(spell, s.at, {}, Object.keys(s.at)) / (2 * R.sigma * R.sigma)) })));
  const lanes: Record<string, OwnVoice> = {};
  for (const [lane, families] of Object.entries(R.lanes)) {
    const fit = families.filter((f) => f.scenes.includes(scene) && f.w > 0);
    if (!fit.length) continue;
    const fam = rng.weighted(fit.map((f) => ({ v: f, w: f.w })));
    const own = letterOf(R, fam, sound);
    const other = fam.else ? families.find((f) => f.id === fam.else) : undefined;
    if (other) own.alt = letterOf(R, other, sound);
    if (fam.clean) own.clean = fam.clean;
    // (how far a struck line is carried: the form's bird, read off the dice's spell as the form is)
    const C = fam.kick?.carry;
    if (C) own.carried = +Math.max(0, Math.min(1, ((spell[C.bird] ?? R.tile[C.bird] ?? 0) - C.from) / Math.max(1e-6, C.to - C.from))).toFixed(3);
    lanes[lane] = own;
  }
  const notes: Record<string, number> = {};
  for (const [k, n] of Object.entries(R.notes ?? {})) notes[k] = +Math.max(0, Math.min(1, ((sound[n.bird] ?? 0) - n.from) / Math.max(1e-6, n.to - n.from))).toFixed(3);
  if (keeping) { delete lanes.pad; delete lanes.stab; }
  return { row: rowId!, scene, lanes, notes, ...(R.drivenMost != null ? { drivenMost: R.drivenMost } : {}), ...(keeping ? { kept: true } : {}), seed: String(seed), birds: spell };
}

interface Ev { t: number; voice: string; layer?: string; bar?: number; role?: string; p?: Record<string, unknown> & { midi?: number; dur?: number; gain?: number }; drawn?: string }
type Facts = (timbre: string) => { struck?: boolean; hold?: number; loudnessDb?: number } | undefined;
const db = (x: number): number => Math.pow(10, x / 20);
const median = (xs: number[]): number => { const a = [...xs].sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : 0; };

/**
 * The gain one voice takes standing in for another: the two voices' stated loudness apart (each with its row's `db`,
 * which the pass adds after), less what a longer note adds (a voice that holds stands louder than a pluck of the same
 * strike: eight decibels a tenfold of the `hold` facts, MEASURED on six swaps of the round's pairs, which then stood
 * within about 3 dB).
 */
function standIn(facts: Facts, from: string, fromDb: number, to: string, toDb: number): number {
  const A = facts(from), Z = facts(to);
  const apart = Number.isFinite(A?.loudnessDb) && Number.isFinite(Z?.loudnessDb) ? ((A!.loudnessDb as number) + fromDb) - ((Z!.loudnessDb as number) + toDb) : 0;
  const longer = A?.hold && Z?.hold ? 8 * Math.log10(Math.max(0.03, Z.hold) / Math.max(0.03, A.hold)) : 0;
  return db(Math.max(-6, Math.min(3, apart - longer)));
}

/**
 * The finished plan in the place's voices: the struck and the held lane at their letters' levels (the generator already
 * drew them), a figure's front found by its notes and played by the family that is for it, a riff family's chords on
 * their root in its register, a long family's stubs held as curves, the grind walked across each phrase, the birds' edge
 * and light on every note of the place's voices, the bass's notes in the drawn bass, the seam sweeps in the drawn
 * gesture. Says what it did on the plan (`placeVoices`).
 * @param beat seconds a beat
 * @param facts a timbre's stated facts (struck or held, its hold, its loudness)
 */
export function ownVoicesPass<T extends { events: unknown[] }>(track: T, own: OwnVoices, beat: number, facts: Facts = () => undefined): void {
  const events = track.events as Ev[];
  const drop = new Set<Ev>();
  const counts: Record<string, number> = {};
  // **Where the pin did not reach** (a library row's own figure or bed, or a held voice the house drew onto the figure):
  // the lane's front voice plays the drawn letter, at the level the voice it stands in for stood. The figure is found by
  // its notes: a struck timbre, or any voice whose notes are stubs (half of them under three quarters of a beat). A voice
  // that is one of the place's own already (an ensemble's riff) is left: its row chose it.
  const place = new Set(Object.values(ROWS[own.row]?.lanes ?? {}).flatMap((fs) => fs.flatMap((f) => f.letters.map((l) => l.v))).filter((v): v is string => !!v));
  const nameOf = (e: Ev): string => String(e.p?.preset ?? e.p?.timbre ?? e.voice);
  const swap = (list: Ev[], from: string, to: OwnVoice, fromDb = 0): void => {
    const g = standIn(facts, from, fromDb, to.v as string, to.db);
    for (const e of list) {
      const p = { ...e.p } as NonNullable<Ev['p']>;
      delete p.preset; delete p.timbre;
      if (g !== 1) p.gain = +(Number(p.gain ?? 1) * g).toFixed(6);
      e.drawn = e.drawn ?? from;
      e.voice = to.v as string;
      e.p = p;
    }
  };
  for (const lane of ['stab', 'pad'] as const) {
    const L = own.lanes[lane];
    if (!L?.v || events.some((e) => e.voice === L.v)) continue;
    const by = new Map<string, Ev[]>();
    for (const e of events) {
      if (typeof e.p?.midi !== 'number' || e.layer === 'bass' || e.role) continue;
      const name = nameOf(e);
      if (!facts(name) || place.has(name) || place.has(e.voice)) continue;
      (by.get(name) ?? by.set(name, []).get(name)!).push(e);
    }
    const stubs = (list: Ev[]): boolean => median(list.map((e) => Number(e.p?.dur ?? 0))) < 0.75 * beat;
    const fit = [...by].filter(([name, list]) => (lane === 'stab' ? facts(name)!.struck === true || stubs(list) : facts(name)!.struck === false && !stubs(list) && list[0].layer === 'pad'));
    const front = fit.sort((x, y) => y[1].length - x[1].length)[0];
    if (!front || front[1].length < 8) continue;
    swap(front[1], front[0], L, L.standDb ?? 0);
    L.stoodFor = front[0];
  }
  // **The figure a family is for**: a family may ask for chords (`figure.chord`, the notes a strike at the least, on the
  // average): a short sampled stab is golden as chords in the background and a cartoon as a line of single stubs up
  // front (his ear, 11-11, on two themes), so a line goes to the family's `else`.
  {
    const L = own.lanes.stab;
    if (L?.v) {
      const notes = events.filter((e) => e.voice === L.v && typeof e.p?.midi === 'number');
      const strikes = new Set(notes.map((e) => e.t.toFixed(3))).size;
      const chord = strikes ? notes.length / strikes : 0;
      L.figure = +chord.toFixed(2);
      if (notes.length && L.chord != null && chord < L.chord && L.alt?.v) {
        swap(notes, L.v, L.alt, L.db);
        own.lanes.stab = { ...L.alt, figure: L.figure, stoodFor: L.stoodFor ? `${L.family} on a line, for ${L.stoodFor}` : `${L.family} on a line` };
      }
    }
  }
  // **The cap**: at most `drivenMost` driven lanes a theme, counted on the lanes that play (the struck lane's voice as it
  // stands, the held lane's, the bass where the family's `from` plays): past it the held lane plays its family's clean
  // voice, its notes as they are (the pad is the glue; the front and the bass keep their drive).
  {
    const P = own.lanes.pad, B0 = own.lanes.bass, S0 = own.lanes.stab;
    const plays = (v: string | null | undefined): boolean => !!v && events.some((e) => e.voice === v);
    const bassPlays = !!B0?.v && events.some((e) => e.layer === 'bass' && typeof e.p?.midi === 'number' && (!B0.from || B0.from.includes(e.voice)));
    const n = (S0?.driven && plays(S0.v) ? 1 : 0) + (P?.driven && plays(P.v) ? 1 : 0) + (B0?.driven && bassPlays ? 1 : 0);
    if (P?.v && P.driven && P.clean && n > (own.drivenMost ?? Infinity)) {
      for (const e of events) if (e.voice === P.v) {
        const p = { ...e.p } as NonNullable<Ev['p']>;
        delete p.preset; delete p.timbre;
        e.drawn = e.drawn ?? P.v; e.voice = P.clean; e.p = p;
      }
      own.lanes.pad = { ...P, v: P.clean, db: 0, driven: false, capped: true };
    }
  }
  // **A riff family's own phrase** (`src/riff-phrase.ts`): the bars its voice plays written again as a riff, on the
  // theme's chords in the family's register; the lane's old notes go, the levels and the birds' edge and light below
  // are written on the phrase's.
  let riff: RiffPhraseRead | null = null;
  {
    const L = own.lanes.stab;
    // ...except on a theme a held layer leads, where the row keeps the lane's figure (`heldLedFigure`; his ear 11-12 on
    // Drive - Eli's Ignition: "the previous keys pattern was more matching the track nature")
    const keepsFigure = !!L?.phrase?.heldLedFigure && !!(track as { heldLeads?: boolean }).heldLeads;
    const out = L?.v && L.phrase && !keepsFigure && L.voicing?.register ? riffPhrase(track as never, L.v, L.phrase, L.voicing.register, own.seed, own.birds, beat) : null;
    if (out) { for (const e of out.replaced) drop.add(e as Ev); events.push(...(out.written as Ev[])); riff = out.read; }
  }
  for (const lane of ['stab', 'pad'] as const) {
    const L = own.lanes[lane];
    if (!L?.v) continue;
    const notes = events.filter((e) => !drop.has(e) && e.voice === L.v && typeof e.p?.midi === 'number');
    const V = L.voicing;
    // a chord is the notes struck together
    const by = new Map<string, Ev[]>();
    for (const e of notes) { const k = e.t.toFixed(4); (by.get(k) ?? by.set(k, []).get(k)!).push(e); }
    let chords = [...by.values()].sort((a, b) => a[0].t - b[0].t);
    if (V?.root && V.register) {
      // the lowest stays, folded into the register, the rest go (a riff grammar that strikes the home's octave over the
      // register keeps it: `riff.top`)
      const lo = V.register[0], hi = lane === 'stab' && riff?.top ? Math.max(V.register[1], riff.top) : V.register[1];
      for (const chord of chords) {
        chord.sort((a, b) => (a.p!.midi as number) - (b.p!.midi as number));
        let m = chord[0].p!.midi as number;
        while (m > hi) m -= 12;
        while (m < lo) m += 12;
        chord[0].p = { ...chord[0].p, midi: m };
        for (const e of chord.slice(1)) drop.add(e);
        chord.length = 1;
      }
    }
    if (V?.apart) {
      // strikes no closer than `apart` beats: the first of a run stays
      let last = -Infinity;
      chords = chords.filter((chord) => {
        if (chord[0].t - last >= V.apart! * beat - 1e-4) { last = chord[0].t; return true; }
        for (const e of chord) drop.add(e);
        return false;
      });
    }
    if (V?.long) for (let i = 0; i < chords.length; i++) {
      // a stub held until the next strike, `long` beats at the most: a curve where the house struck a punch
      const next = chords[i + 1]?.[0].t ?? Infinity;
      for (const e of chords[i]) {
        const dur = Number(e.p?.dur ?? 0);
        if (V.under != null && dur >= V.under * beat) continue;
        const to = Math.min(V.long * beat, next - e.t - 0.02);
        if (to > dur) e.p = { ...e.p, dur: +to.toFixed(6) };
      }
    }
    for (const e of notes) if (!drop.has(e)) {
      const p = { ...e.p } as NonNullable<Ev['p']>;
      if (L.db) p.gain = +(Number(p.gain ?? 1) * db(L.db)).toFixed(6);
      for (const [k, v] of Object.entries(own.notes)) if (v > 0 && p[k] == null) p[k] = v;
      if (L.grind) {
        // the walk across the phrase: plain on its line, ground by its end; each note walks a third of the way on
        const span = L.grind.bars * 4 * beat, u = (e.t % span) / span, step = L.grind.to - L.grind.from;
        const a = L.grind.from + step * u;
        p.grind = [+a.toFixed(3), +Math.min(Math.max(L.grind.from, L.grind.to), a + Math.abs(step) * 0.35).toFixed(3)];
      }
      e.p = p;
      counts[lane] = (counts[lane] ?? 0) + 1;
    }
  }
  const B = own.lanes.bass;
  // (the bass the family stands in for, `from`: the kit pass's sub; a theme that keeps its own bass line keeps its voice)
  if (B?.v) for (const e of events) if (e.layer === 'bass' && typeof e.p?.midi === 'number' && e.voice !== B.v && (!B.from || B.from.includes(e.voice))) {
    e.drawn = e.drawn ?? e.voice;
    e.voice = B.v;
    if (B.db) e.p = { ...e.p, gain: +(Number(e.p?.gain ?? 1) * db(B.db)).toFixed(6) };
    counts.bass = (counts.bass ?? 0) + 1;
  }
  // **The bass's line** (his ear, 11-11, on the growling bass: "lack dynamic element to it, so it's not following drums
  // much … swampy layer covering all track"): the notes under the family's floor an octave up (down there a driven body
  // only rumbles), and a struck line on its kicks (`KickRule`).
  let bassLine: Record<string, number | boolean> | null = null;
  if (B?.v && (B.floor != null || B.kick)) {
    const mine = events.filter((e) => e.layer === 'bass' && e.voice === B.v && typeof e.p?.midi === 'number');
    if (B.floor != null) for (const e of mine) { let m = e.p!.midi as number; while (m < B.floor) m += 12; if (m !== e.p!.midi) e.p = { ...e.p, midi: m }; }
    const K = B.kick;
    if (K && mine.length) {
      const kicks = [...new Set(events.filter((e) => e.layer === 'kick').map((e) => +e.t.toFixed(4)))].sort((x, y) => x - y);
      const tol = beat / 8 + 1e-4;
      const strikes = [...new Set(mine.map((e) => +e.t.toFixed(4)))];
      const onKick = strikes.filter((t) => kicks.some((k) => Math.abs(k - t) <= tol)).length / strikes.length;
      const long = median(mine.map((e) => Number(e.p?.dur ?? 0))) / beat;
      bassLine = { onKick: +onKick.toFixed(2), beats: +long.toFixed(2), struck: false };
      if (long < K.under) {
        let line = mine;
        const C = K.carry, c = C ? B.carried ?? 0 : 0;
        const sixteenthOf = (t: number): number => Math.round(t / (beat / 4));
        const soft = new Set<Ev>();
        if (onKick < K.most) {
          // each kick the line sounds under (or that a note of it follows within a sixteenth) takes the line's note there
          // (and the bar's note: the line's note on the bar line, on every kick of the bar: the bass a strike on its
          // root with the kick, as the benchmark's is, and a bar's notes the same from bar to bar where the line's were;
          // a line carried past `own` keeps its own note under each kick: a melody inside the bar)
          const made: Ev[] = [];
          const perBar = new Map<number, number>();
          const noteOf = new Map<number, number>();
          const ownNote = !!C && c >= C.own && c > 0;
          for (const k of kicks) {
            const src = mine.find((e) => e.t <= k + tol && k < e.t + Number(e.p?.dur ?? 0) + beat / 4) ?? mine.find((e) => e.t > k && e.t - k <= beat / 4 + 1e-4);
            if (!src) continue;
            // (the kick's sixteenth, then its bar: a kick on a bar line is that bar's one, whatever its time's last digit)
            const sixteenth = sixteenthOf(k), bar = Math.floor(sixteenth / 16);
            if ((perBar.get(bar) ?? 0) >= K.bar) continue;
            perBar.set(bar, (perBar.get(bar) ?? 0) + 1);
            if (!noteOf.has(bar)) {
              // the bar's note: the line's note on the bar line (sounding there, or the bar's first)
              const t0 = bar * 4 * beat;
              const first = mine.find((e) => e.t <= t0 + tol && t0 < e.t + Number(e.p?.dur ?? 0)) ?? mine.find((e) => e.t >= t0 - tol && e.t < t0 + 4 * beat) ?? src;
              noteOf.set(bar, first.p!.midi as number);
            }
            made.push({ ...src, t: k, bar, p: { ...src.p, midi: ownNote ? src.p!.midi : noteOf.get(bar), dur: Math.max(Number(src.p?.dur ?? 0), K.least * beat) }, ...({ step: sixteenth - bar * 16, by: 'place-voices/bass' } as object) } as Ev);
          }
          // a bar the kit leaves (a hole, a stop: no kick in it) keeps the line's own strikes: the bass carries the hole
          const kicked = new Set(kicks.map((k) => Math.floor(sixteenthOf(k) / 16)));
          const barOf = (e: Ev): number => Math.floor(sixteenthOf(e.t) / 16);
          const kept = made.length ? mine.filter((e) => !kicked.has(barOf(e))) : [];
          // the line's own strikes between the kicks, carried: the ones furthest from a strike first, so many a bar
          const most = C ? Math.floor(c * C.between + 0.25) : 0;
          if (made.length && most > 0) {
            const taken = made.map((e) => e.t);
            const far = (e: Ev): number => Math.min(...taken.map((t) => Math.abs(t - e.t)));
            const free = mine.filter((e) => kicked.has(barOf(e)) && far(e) >= beat / 2 - 1e-4).sort((x, y) => far(y) - far(x) || x.t - y.t);
            const n = new Map<number, number>();
            for (const e of free) {
              const bar = barOf(e);
              if ((n.get(bar) ?? 0) >= most || far(e) < beat / 2 - 1e-4) continue;
              n.set(bar, (n.get(bar) ?? 0) + 1);
              taken.push(e.t);
              kept.push(e);
              soft.add(e);
            }
          }
          if (made.length) {
            for (const e of mine) if (!kept.includes(e)) drop.add(e);
            events.push(...made);
            line = [...made, ...kept];
            bassLine.struck = true;
          }
        }
        line = [...line].sort((x, y) => x.t - y.t);
        // the roll: the last bar of a phrase ends in sixteenths into the next bar's strike (where the line goes on there)
        const R2 = C?.roll;
        if (R2 && c >= R2.from && c > 0) {
          const rolled: Ev[] = [];
          for (const next of line) {
            const s16 = sixteenthOf(next.t), bar = s16 / 16;
            if (!Number.isInteger(bar) || bar % R2.bars !== 0) continue;
            const before = line.filter((e) => e.t < next.t - 1e-4 && e.t >= next.t - 4 * beat);
            if (!before.length) continue;
            const from = next.t - R2.notes * beat / 4;
            for (const e of before) if (e.t >= from - 1e-4) { drop.add(e); }
            for (let i = 0; i < R2.notes; i++) {
              const t = from + i * beat / 4;
              const e = { ...next, t: +t.toFixed(6), bar: bar - 1, p: { ...next.p, dur: beat / 4, vel: +(Number(next.p?.vel ?? 0.8) * (0.6 + 0.3 * i / Math.max(1, R2.notes - 1))).toFixed(3) }, ...({ step: 16 - R2.notes + i, by: 'place-voices/bass-roll' } as object) } as Ev;
              rolled.push(e);
            }
          }
          if (rolled.length) {
            events.push(...rolled);
            line = [...line.filter((e) => !drop.has(e)), ...rolled].sort((x, y) => x.t - y.t);
            bassLine.roll = rolled.length;
            bassLine.struck = true;
          }
        }
        // (a strike between the kicks stands under the kicks' own: `soft` of their middle velocity at the most)
        const anchor = median(line.filter((e) => !soft.has(e)).map((e) => Number(e.p?.vel ?? 0.8)));
        for (let i = 0; i < line.length; i++) {
          const next = line[i + 1]?.t ?? Infinity;
          const e = line[i], was = Number(e.p?.dur ?? 0);
          const short = Math.min(was, K.hold * beat);
          const rolled = (e as Ev & { by?: string }).by === 'place-voices/bass-roll';
          // (carried: the note's length from the rule's towards the carry's hold, the rest before the next strike closing)
          const want = C && c > 0 && !rolled ? short + (C.hold * beat - short) * c : short;
          const dur = Math.max(0.2 * beat, Math.min(want, next - e.t - K.gap * (1 - c) * beat));
          const p = { ...e.p, dur: +dur.toFixed(6) } as NonNullable<Ev['p']>;
          if (C && c > 0 && dur > K.hold * beat + 1e-4) { p.close = +(1 + (C.lid - 1) * c).toFixed(3); p.sustain = +(C.sustain[0] + (C.sustain[1] - C.sustain[0]) * c).toFixed(3); }
          if (soft.has(e)) p.vel = +Math.min(Number(p.vel ?? 0.8), anchor * C!.soft).toFixed(3);
          // (the strike against the kick: the note up, its hold where the row says)
          if (K.strike) { p.gain = +(Number(p.gain ?? 1) * db(K.strike.db)).toFixed(6); if (K.strike.sustain != null && p.sustain == null) p.sustain = K.strike.sustain; }
          e.p = p;
        }
        if (C) { bassLine.carried = c; if (soft.size) bassLine.between = soft.size; }
      }
    }
  }
  // **A main with no harmonic part gets the held layer** (his ear, 11-11, on a Spark-pulled theme: "weirdly simple
  // track, just drums and bass and nothing pretty much"; and on another, once its pads stop, "back decomposed mess"): a
  // main or a drop in which no pitched note sounds but the bass's is held together by nothing. There the place's held
  // voice (the family and letter the birds drew) holds the theme's own chords, a phrase at a time, `glue.db` under the level
  // the theme's held notes stand at elsewhere (the row's `glue.gain` where it has none): glue, behind the kit. A main with any front or bed is left.
  {
    const P = own.lanes.pad, glue = ROWS[own.row]?.glue;
    const T = track as { arrangement?: { sections?: Array<{ kind: string; startBar: number; bars: number }> }; progression?: { loopBars?: number; chords?: Array<{ startBar: number; bars: number; voicing?: number[]; notes?: number[] }> } };
    const chords = T.progression?.chords ?? [], loop = T.progression?.loopBars || chords.reduce((n, c) => Math.max(n, c.startBar + c.bars), 0);
    if (P?.v && glue && chords.length && loop > 0) {
      const bar = 4 * beat;
      const pitched = events.filter((e) => !drop.has(e) && typeof e.p?.midi === 'number' && e.layer !== 'bass');
      const tpl = pitched.filter((e) => e.voice === P.v && Number(e.p?.dur ?? 0) >= 2 * beat);
      const gain = (tpl.length ? median(tpl.map((e) => Number(e.p?.gain ?? 1))) : glue.gain * db(P.db)) * db(glue.db);
      for (const sec of T.arrangement?.sections ?? []) {
        if (sec.kind !== 'main' && sec.kind !== 'drop') continue;
        const t0 = sec.startBar * bar, t1 = (sec.startBar + sec.bars) * bar;
        if (pitched.some((e) => e.t < t1 - 1e-6 && e.t + Number(e.p?.dur ?? 0) > t0 + 1e-6)) continue;
        for (let b = sec.startBar; b < sec.startBar + sec.bars;) {
          const at = ((b % loop) + loop) % loop, c = chords.find((x) => at >= x.startBar && at < x.startBar + x.bars) ?? chords[0];
          const len = Math.max(1, Math.min(c.startBar + c.bars - at, glue.bars - (b % glue.bars), sec.startBar + sec.bars - b));
          for (const midi of (c.voicing ?? c.notes ?? []).slice(0, glue.voices)) {
            events.push({ ...(tpl[0] ?? {}), t: +(b * bar).toFixed(6), voice: P.v, layer: 'pad', bar: b,
              p: { ...(tpl[0]?.p ?? {}), midi, dur: +(len * bar * 0.98).toFixed(6), vel: glue.vel, gain: +gain.toFixed(6) }, ...({ step: 0, by: 'place-voices/glue' } as object) } as Ev);
            counts.glue = (counts.glue ?? 0) + 1;
          }
          b += len;
        }
      }
    }
  }
  const G = own.lanes.gesture;
  if (G?.v && G.from) for (const e of events) if (G.from.includes(e.voice)) {
    const dur = Number(e.p?.dur ?? 0);
    const tail = G.tail != null && dur > G.tail * beat ? G.tail * beat : null;
    e.drawn = e.drawn ?? e.voice;
    e.voice = G.v;
    if (tail != null) { e.t = +(e.t + dur - tail).toFixed(6); e.p = { ...e.p, dur: +tail.toFixed(6) }; }
    counts.gesture = (counts.gesture ?? 0) + 1;
  }
  if (drop.size || bassLine?.struck || counts.glue) track.events = events.filter((e) => !drop.has(e)).sort((x, y) => x.t - y.t);
  (track as T & { placeVoices?: unknown }).placeVoices = { row: own.row, scene: own.scene,
    ...Object.fromEntries(Object.entries(own.lanes).map(([k, l]) => [k, !l.v ? `${l.family}:own` : !counts[k] ? `${l.family}:${l.v} (not played: the lane keeps its own)`
      : `${l.family}:${l.v}${l.capped ? ' (the cap: clean)' : ''}${l.stoodFor ? ` for ${l.stoodFor}` : ''}`])),
    ...(own.lanes.stab?.figure != null ? { figure: own.lanes.stab.figure } : {}), ...(riff ? { riff } : {}), ...(bassLine ? { bassLine } : {}),
    ...(own.kept ? { kept: 'a held layer leads: the held layer and the front as drawn' } : {}), notes: counts };
}
