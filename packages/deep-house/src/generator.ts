// seed + length -> the whole track as data. No audio here at all: this file
// produces an event list and a set of automation curves you can print, diff or
// inspect in the console before a single oscillator exists.
//
// Every choice is a separate die rolled from the seed — key, tempo family,
// voicing style, keys timbre, bass template, stab figure, hat figure, section
// plan, FX palette — so the product of the dice, not one number, is what makes
// two seeds different records.

import { PIANO_POOL, drawPiano, pianoVoicing, ringAlone, touchOnGrand } from './piano-pool.ts';
import { ensembleLean, ensembleRoot, ensembleTide, type EnsembleBlock } from './ensemble.ts';
import { charactersOf } from './parts/sound.ts';
import { mergeParams, hatEnergy, INSTRUMENTS } from '@deep-house/engine/params';
import type { ParamOverrides } from '@deep-house/engine/params';
import { resolveSettings } from '@deep-house/engine/settings';
import { duckShape } from '@deep-house/engine/program';
import { voicePlaying, TIMBRES, VOICE_KNOBS, GLUE_SHAPES, BY_NAME, VOICE_COST_UNITS, rowsThrough, voiceLives, voiceRing, timbreOfNote } from '@deep-house/engine/voices';
import { CEILING as CAST_CEILING } from './catalogue-v2.ts';
import type { Knobs } from '@deep-house/engine/voices';
import { dbToGain, midiToHz } from '@deep-house/engine/dsp';
import { ROOM_OFF_DB, subTrimDb } from './lane-level.ts';
import type { NoteParams } from '@deep-house/engine/voices/descriptor';
import type { Lane, Room, Style } from '@deep-house/engine/style';
import { laneVoices, laneWeight, sourcesOf, slotOf, layerOf, percussionGates, PERCUSSION_ROLES, switchOn, silencedBy, withdrawnFrom, withdrawnAtTempo, rowCellsAt, familyOf, type LaneWithdrawal } from './lanes.ts';
import type { FigureGroup } from './lanes.ts';
import Rng from './rng.ts';
import type { Seed } from './rng.ts';
import { BIRDS, HOUSE, HOUSE_OUTER, biasFor, houseTempoOf, knobsFor, pickerFor, scaleWeighted, tempoInFamily, drawTimbre, drawSpellOf, playedSpell } from './spell.ts';
import type { Bias, Derived, KnobSettings, Spell } from './spell.ts';
import { shiftOf } from './lean.ts';
import { interpretWants, maskLean, type RateWindow } from './interpret.ts';
import type { Register, MotifBox } from './motif.ts';
import type { Recipe } from './recipe.ts';
import { withRhythm } from './parts/rhythm.ts';
import { asksRealWorld, composeParts, medianGapSteps, permitted, realWorld, type SceneContext } from './composition.ts';
import type { CompositionPolicy } from './composition-policy.ts';
import { developmentOf, type Development } from './development.ts';
import { prepareRhythmDevelopment, type RhythmPhase, type rhythmPickup } from './development-rhythm.ts';
import { kickPickupHits, recipeRhythmSource, rhythmGates, type RhythmPerformer } from './parts/perform-rhythm.ts';
import { recipeRequest, type Accompaniment } from './recipe-request.ts';
import { accompanimentOf, drawLibrary, reachOf, DRAWABLE, settleDrums, travelOf, type LibraryDrawn, type Settled } from './library-draw.ts';
import { turnRoles, keepHeld } from './roles.ts';
import type { RolesReadout } from './roles.ts';
import { techniqueAt, drawTechnique, techniqueOrder, laneForeground, TechniqueRefused } from './technique.ts';
import { PartRefused } from './refused.ts';
import { needsMet, type NeedsContext } from './needs.ts';
import { readPlace, zoneOf, zoneBands, heldSpell, type PlaceLane, type PlaceRead, type Zone, type TechniqueEntry, type TechniqueBlock, type TechniqueLane, leanFactor, leanShift, placedProfile, placedKnob, bassDriveFor, grainFor, drumGrainFor, BED_BELL, bellOfBed, floorOfBed, GHOST_VEL, withoutTechniques, type StylePlaces, type GrammarNeed } from './places.ts';
import { bedEnergyDb } from './loudness.ts';
import { eqProfileOf, type EqProfile } from '@deep-house/engine/master';
import { costOf as effectsCost } from '@deep-house/engine/effects';
import { rollMotifs, performMotif, type MotifPerformer, type PlayedMotif } from './motif-perform.ts';
import { rollPhrased, phrasedInSection, rollMined, minedEntrance, drawRiff, pairClockAt } from './glide.ts';
import { minedPhraseRuns, runPitch, withAfterKick, afterKickAt, knobAt } from './mined-phrase.ts';
import { recipeFigureSource, rollFigures } from './parts/perform-figure.ts';
import { rollTexture, treat } from './parts/treat.ts';
import { SCALES, makeProgression, chordAtBar, noteName, foldTo, foldInto, voiceHeld, DEGREE_NAMES, wheelRoot, rootOnWheel } from './theory.ts';
import { planKeys, inPickup, keysReadout, type KeysPlan, type KeysChord, type KeysReadout } from './keys-phrase.ts';
import { laneLevelDb, offShift } from './lane-level.ts';
import { stage, floorUnderDb } from './performance.ts';
import type { PlannedTheme } from './performance.ts';
import { walkAt, walked } from './walk.ts';
import type { Chord, Progression } from './theory.ts';
import { makeArrangement, filterCurve, pushCurve, layersAtBar, phraseGrid, sectionWindowBars, setGrid, type Section } from './arrangement.ts';
import type { LongMainHint } from './long-main.ts';
import { breakRoll, breakSketch } from './break-bed.ts';
import { planForm } from './form-plan.ts';
import { readout } from './readout.ts';
import { swellsOf, applySwells, spellVerdict } from './swell.ts';
import { liftTexture, soloPlace, soloEvents, soloCeiling, soloMinBars, SOLO_SECTION_BARS } from './solo.ts';
import type { HarmonicSupport } from './development-shape.ts';
import { hatsBySection } from './hats.ts';
import { kitSeats, stagePass, roomOf, hasBody, spreadsByPitch, touchLeanOf, ROOM_AIR } from './stereo-stage.ts';
import { tideWashOf, paletteAt } from './tide-space.ts';
import { fillSilence, bedUnderExposed } from './silence.ts';
import { glueVerdict, isNoiseGlue } from './glue.ts';
import { planSubSections, playSubSections, pinnedRates, subAt, gatesAt, laneRoleOf, type SubSection, type RoleLanes } from './subsections.ts';
import { kitOf, answersOf, statesOf, type Kit, type KitLane, type KitMove } from './kit.ts';
import { planDevelopment, resolveForm, developmentOf as developmentRowOf, auxOf, surfaceOf, bassAnswersOf, stateAt, arcAt, withEndGlide,
  type DevelopmentPlan, type ReservedWindow } from './phrase-development.ts';
import { planAmbientVoices, admitAmbient, ambientEvents, type AmbientVoicesPlan } from './ambient-voices.ts';
import { planConversation, conversationRowOf, washOf, type ConversationSummary, type BreathLine } from './slow-conversation.ts';
import { planSurf, planWaves, surfRowOf, type SurfSummary } from './surf.ts';
import { planJourney, journeyRowOf, journeySays, higherOf, leadChords, type JourneySummary } from './journey.ts';
import { TREATMENTS as TREATMENT_ROWS, SECTION_LIBRARY as SECTION_ROWS, FORM_LIBRARY, GLIDE_LIBRARY, ENSEMBLE_LIBRARY, recipeById } from './recipes.ts';
import { drawSectionRows, grammarWith, type SectionPin } from './sections.ts';
import { sweepsOf, sweepCurves, fitOpeningsToCast, glueFadesOf, type BusSweepCurves, type SweepMove } from './sweep.ts';
import { stereoPlanOf } from './stereo-plan.ts';
import { lidOf, topsMovesOf, topsCurves, topsPlaced, TOP_LAYERS, type TopsCurves, type TopsMove } from './tops-bus.ts';
import { widthEvents, widthLinesOf, characterOf, centreTrimDb, WIDTH_ROW, type WidthRead, type Character } from './tops-width.ts';
import * as P from './patterns.ts';
import { handPart, handPlace, handSeat, type HandPhrases, type StrokeName } from './hand-phrase.ts';
import { planAmbient, chapterPolicy, settleAmbient, detailWindows, voicesSlots, bedRowOf, type AmbientPlan } from './ambient-plan.ts';
import { PASSAGE_ROWS, playPassage, type PassageResult } from './passage.ts';
import { PRODUCER_ROWS, arrange, type PhrasePlan, type FilterSpan, type ProducerMarks } from './producer.ts';
import { musicalTime, clockAt, FREE_BPM, type MusicalTime } from './musical-time.ts';
import { planPhraseMap, type PhraseMap } from './phrase-map.ts';
import { applyHygiene, HYGIENE_ROWS, type HygieneResult } from './hygiene.ts';
import { breakPulse, deepPulse, type BreakPulsePlan, type DeepPulsePlan, type PulseEvent } from './break-pulse.ts';
import { planTopForm, holderStretches, topSummary, TOP_FORM, type TopFormPlan, type TopIdea } from './top-form.ts';
import { kitInFront, KIT_IN_FRONT } from './broken-mix.ts';
import { heldLeadsOf } from './break-kit.ts';
import { rootScale } from './root-scale.ts';
import { acidLine } from './acid-line.ts';
import { drawnBass, playedBass, subLine, SUB_LINES } from './bass-lines.ts';
import { bigBeatForm, bigBeatFits } from './big-beat.ts';
import { breakKit } from './break-kit.ts';
import { drawOwnVoices, ownVoicesAsked, ownVoicesPass, ownFrontKept, keepingOwnFront, heldLedKeeps } from './place-voices.ts';
import { planTopLanes, isLaneIdea, type TopLanesPlan } from './top-lanes.ts';
import { planTopVoices, type TopVoicesPlan } from './top-voices.ts';
import { momentsOf, type Moment, type MomentsInput } from './moments.ts';
import { planPhrasing, summarised, said as saidOf, bumpCurve, dipCurve, factorCurve, glueParams, PHRASING_ROWS, TONAL_LAYERS, type Phrasing, type BarKit } from './phrasing.ts';
import { applyPadArc, PAD_ARC_ROWS, type PadArc } from './pad-arc.ts';
import { HELD_BLOCK_ROWS, isBlock, blockVoicing } from './held-block.ts';
import { STAB_SHAPE_ROWS, cutToFront, walkedVoicing, spreadHits } from './stab-shape.ts';
import { STAB_PUNCH_ROWS, punchSketch, stepOf, phraseLean, tideSpace, throwSends } from './stab-punch.ts';
import { HAT_SCENE, sceneBar, gravityOf, sceneVariation, levelOf, fillStep, fillChance, busyAt, restsAt, struckAt, keysByHats, KEYS_BY_HATS, keysByBody, KEYS_BY_BODY, type SceneBar, type SceneHatSteps, type KeysByHatsStep, type KeysByBodyStep } from './hat-scene.ts';
import { hatsMoveHere } from './hat-moves.ts';
import { HAT_FIGURE, planHatFigure } from './hat-figure.ts';
import { isWind, breathShape, windRise } from './wind.ts';
import { planHook, hookArc, hookWord, hookRowOf, pedalTones, loopChordAt, sawEnergy, pedalGainDb, HOOK_HOUSE, type HookRow, type SawNote } from './hook.ts';
import { phraseBar } from './phrase.ts';
import { KEYS_MOMENTS, atKeysLevel, planKeysMoments, riffLine, soloLine, type KeysMomentsPlan, type MomentHarmony, type MomentNote } from './keys-moments.ts';
import type { SpaceRow } from '@deep-house/engine/space';

const TAIL_SECONDS = 4;

/**
 * A riff row's pair clock whose rate the voice's control would clamp at this
 * tempo is not written (its troughs would leave the grid, so the pair keeps
 * its own spacing there); said once a row, voice and rate, never silently
 * (the review of 10-08, A4).
 */
const CLAMPED_CLOCKS = new Set<string>();
function clampedClock(riff: string, voice: string, hz: number, range: { min: number; max: number }): void {
  const key = `${riff}|${voice}|${hz}`;
  if (CLAMPED_CLOCKS.has(key)) return;
  CLAMPED_CLOCKS.add(key);
  if (typeof console !== 'undefined') console.warn(`riff row ${riff}: its pair clock asks ${voice} for ${hz} Hz, outside its ${range.min}-${range.max}; the pair keeps its own spacing`);
}

/**
 * **The bars a theme's drums repeat in**, for the big beat form's core (round rc-fix-rules, 11-10): the two of a break,
 * or the longer cells a row writes into its drum roles (the least common multiple of their `bars`, a row's drop-out bars
 * and its roll on its last bar being its own pattern's).
 */
function drumPeriod(recipe: Recipe | null | undefined): number {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  let p = 2;
  const rhythm = (recipe?.wants as { rhythm?: Record<string, ReadonlyArray<{ bars?: number }>> } | undefined)?.rhythm ?? {};
  for (const role of ['kick', 'backbeat', 'offbeat', 'sixteenth', 'open'])
    for (const c of rhythm[role] ?? []) if (Number.isSafeInteger(c?.bars) && c.bars! > 0) p = (p * c.bars!) / gcd(p, c.bars!);
  return Math.min(p, 16);
}

// Which room this theme is in. The style declares its rooms and its catalogue
// names the ones the die may draw; a room that is declared and not named is
// dormant, which is what makes measuring a third one free.
//
// One draw, through the sampler whose equal-weight case *is* `pick` — proved
// bit-identical to it on every boundary value a list of this length can put a
// draw on (round A, `the exact-boundary sampler` in tools/check.ts). It is
// what lets the pool carry a weight, and a room at weight 0, without moving a
// seed; every legacy `pick` the dice used went the same way in round B.
export function resolveRoom(
  style: Style,
  id: string | null | undefined,
  rng: Rng,
  bias: Bias = biasFor(null, style),
): Room {
  if (id && id !== 'auto' && style.rooms[id]) return style.rooms[id];
  const rooms = style.catalogue.rooms;
  return style.rooms[rng.pickWeighted(rooms, pickerFor(bias, 'rooms', rooms.length))];
}

// Which instrument leads a theme. MEASURED weights (timbres.md); the list and
// its weights are the style's `catalogue.leadTimbres`, which is its own table's
// `timbre.lead` — read off the *style* rather than a room's resolved settings.
// The set asks what theme n-1 really led with through `leadTimbreOfTheme`
// below; the raw die it once asked, before the lean and the scene's redraw,
// was a draw no theme makes (R37 of the review of 09-24).
//
// One draw, whatever the theme before it led with. The set's old rule — never two
// organ themes running, a second die (`timbre:again`) that refused the organ by
// name — is gone (round sound-properties, his word 10-30: "rule out annoying
// organ motifs and approaches, then … kill one of rule"): what wore in the
// organ was a held chord struck whole and held flat, which the held block now
// voices as a line (`src/held-block.ts`), so no colour is refused by name.
export function leadTimbreFor(
  style: Style,
  seed: Seed,
  bias: Bias = biasFor(null, style),
  lean: <T extends { v: string; w: number }>(list: T[]) => T[] = (list) => list,
  most: number | null = null,
): string {
  // Zephyr leans the draw by the voices' air, about the place's own Zephyr (`drawTimbre`, zephyr-air); the palette's
  // ceiling last, over the list as it stands after every lean and every refusal
  return drawTimbre(new Rng(`${seed}::timbre`), style, style.catalogue.leadTimbres, bias, 'leadTimbres', most == null ? lean : (l) => capShare(lean(l), most));
}

/**
 * **The palette's ceiling** (round sound-properties; his word 10-30: *"introduce larger variety of sounds to offer"*):
 * no colour holds more than `most` of a list's weight; what it held past that goes to the others, each by its own
 * weight (a colour over the line is set to `most / (1 - most)` of the rest). Read off the weights alone, never a name.
 * A list no colour of which stands over the line is handed back as the same object, so its draw is the draw it was.
 */
export function capShare<T extends { v: string; w: number }>(list: T[], most: number): T[] {
  let out = list;
  for (let k = 0; k < list.length; k++) {
    let total = 0, top = -1;
    for (let i = 0; i < out.length; i++) { const w = Math.max(0, out[i].w); total += w; if (top < 0 || w > Math.max(0, out[top].w)) top = i; }
    if (!(total > 0) || top < 0 || out[top].w / total <= most + 1e-12) return out;
    const rest = total - out[top].w;
    if (!(rest > 0)) return out;
    const w = (most * rest) / (1 - most);
    out = out.map((e, i) => (i === top ? { ...e, w } : e));
  }
  return out;
}

/** A voicing between two ends, placed by the birds: `lean` is a `shiftOf` row (its birds' leans, its `centre`). */
export interface LeanedVoicing {
  lean: Readonly<Record<string, number>>;
  from: Readonly<Record<string, number>>;
  to: Readonly<Record<string, number>>;
}
const isLeaned = (v: unknown): v is LeanedVoicing => !!v && typeof v === 'object' && 'lean' in v && 'from' in v && 'to' in v;
/**
 * Where a leaned voicing stands for a spell: `from` at a shift of -0.5 and under, `to` at +0.5 and over, half-way at
 * the row's centre; a field in decibels (`…Db`) in a straight line, every other field in ratio (a frequency, a trim).
 * Rounded to 1e-4, so a spell lands on one block.
 */
export function voicingAt(v: LeanedVoicing, spell: Readonly<Record<string, number>>): Record<string, number> {
  const p = Math.max(0, Math.min(1, 0.5 + shiftOf(v.lean, spell)));
  const out: Record<string, number> = {};
  for (const k of Object.keys(v.from)) {
    const a = v.from[k], b = v.to[k] ?? a;
    const x = /Db$/.test(k) || !(a > 0 && b > 0) ? a + (b - a) * p : a * Math.pow(b / a, p);
    out[k] = Math.round(x * 1e4) / 1e4;
  }
  return out;
}

/**
 * The lean a strategy's `catalogue.holdLean` asks for at this density, as a
 * function over a list — one per list id, the identity where the block is
 * absent, names another density or names another list. A newcomer (an entry
 * rule 2 opened, which carries `opened`) is scaled by one minus its timbre's
 * declared `hold`; an incumbent is handed through as the same object.
 */
export function holdLeanFor(
  catalogue: { holdLean?: { densities: readonly string[]; lists: readonly string[] } | null },
  density: string,
): (id: string) => <T extends { v: string; w: number; opened?: number }>(list: T[]) => T[] {
  const block = catalogue.holdLean;
  const on = !!block && block.densities.includes(density);
  return (id) => (list) => {
    if (!on || !block!.lists.includes(id)) return list;
    return list.map((e) => {
      if (e.opened === undefined) return e;
      const hold = TIMBRES[e.v]?.hold;
      return Number.isFinite(hold) ? { ...e, w: e.w * (1 - (hold as number)) } : e;
    });
  };
}

/**
 * A voice's unequal pair as its row states it (the liquid knobs, 10-07): the beat rate a note's phase
 * is kept on and the depth a phrase's pair shares are written against — the record's numbers, never
 * the desk's (a desk move is the page's and reaches the note at the voice).
 */
const pairOf = (voice: string): { hz: number; level: number } | null =>
  ((BY_NAME[voice]?.row?.parameters as { pair?: { hz: number; level: number } | null } | undefined)?.pair) ?? null;

// A send amount rolled inside a family's own measured spread, leaning wet:
// `dB` is the [p10, p90] of that family's wetness and `base` the send the
// median sits at.
/**
 * **The kit's lift, as runs** (10-06, `Kit.lift`): the runs of grooves side by side (a drop and the main after it are
 * one run), each long enough, with its midpoint and where its straight eighths begin. One arithmetic for the kit pass
 * and the phrase planner, which counts the lift's turns as the supporting changes they are (liquid-space).
 */
function kitLiftRuns(K: Kit, sections: readonly Section[]): Array<{ start: number; end: number; mid: number; eighthsFrom: number }> {
  const runs: Array<{ start: number; end: number }> = [];
  for (const sec of sections) {
    if (!K.grooves.includes(sec.kind)) continue;
    const last = runs[runs.length - 1];
    if (last && last.end === sec.startBar) last.end = sec.startBar + sec.bars; else runs.push({ start: sec.startBar, end: sec.startBar + sec.bars });
  }
  const L = K.lift;
  if (!L) return [];
  return runs.filter((r) => r.end - r.start >= L.minBars).map((r) => {
    const mid = r.start + Math.floor((r.end - r.start) / 2);
    return { ...r, mid, eighthsFrom: Math.max(r.start, mid - L.eighthsBars) };
  });
}

/**
 * **The kit's phrase fills** (10-06, `Kit.phraseFill`): the last bar of each phrase of a groove, at the row's odds,
 * where no sub-section stands. One arithmetic for the kit pass and the phrase planner, which keeps the ones that have
 * somewhere to go (liquid-space).
 */
function kitPhraseFills(K: Kit, seed: Seed, sections: readonly Section[], subs: readonly SubSection[]): number[] {
  const subBars = new Set(subs.flatMap((x) => Array.from({ length: x.bars }, (_, i) => x.startBar + i)));
  const out: number[] = [];
  if (K.phraseFill) for (const sec of sections) {
    if (!K.grooves.includes(sec.kind)) continue;
    const every = K.phraseFill.everyBars;
    for (let b = sec.startBar + every - 1; b < sec.startBar + sec.bars - 1; b += every)
      if (!subBars.has(b) && new Rng(`${seed}::kitfill:${b}`).chance(K.phraseFill.chance)) out.push(b);
  }
  return out;
}

function rollWet(rng: Rng, base: number, db: number[]): number {
  const u = Math.pow(rng.next(), 0.55); // leaning toward the wet end
  return base * Math.pow(10, (db[0] + (db[1] - db[0]) * u) / 20);
}

// --- what a plan is ------------------------------------------------------
//
// The value this file hands back, written down. The engine's `deck.ts` takes
// it as `any` deliberately — a plan belongs to whoever composed it, and what is
// in one is this music's business and not the machine's — so here is where the
// shape is stated, and everything above the dice reads it from here rather than
// describing it a second time.

/** One point of an automation curve, in theme seconds. */
export interface PlanPoint {
  t: number;
  value: number;
}

/** Where an event is and whose layer it is: what `push` is handed beside the note. */
export interface EventMeta {
  /** A selected logical part, independent of the voice performing it. */
  part?: string;
  /** the treatment row that wrote this hit (`src/subsections.ts`): a derived hit says so, and never wears a part's name */
  by?: string;
  /** A phrase may reserve its sound from the stage's rotating treatments. */
  treatment?: 'none';
  /** A ringing struck note is not a sustained tone merely because it is long. */
  articulation?: 'struck';
  /** the part of an ensemble that played it (`PitchedFigure.as`, `RhythmPart.as`): its check reads the roles by it */
  ensemble?: string;
  /** A background texture keeps its musical role even when borrowing a keys voice; the sparse keys are a part of their own (liquid-space round 1); a featured detail too (liquid-ambient). */
  role?: 'texture' | 'sparse-keys' | 'detail';
  bar: number;
  step?: number;
  /** the layer the **descriptor** declares, asked of the registry and never written here */
  layer: string;
  /** the pitch spelled out for a readout; only an event that carries one has it */
  note?: string;
  /** the labelled phrase or exchange of the arrangement this event belongs to (`src/passage.ts`), where one wrote it */
  label?: string;
  /** the voice the draw chose, where a place swapped only its sound (`DrumsEntry.soundOnly`): the cast counts this one */
  drawn?: string;
  /** an exposed held front's note: the stage stands it where it settles after this bar (`performance.ts`, `stageHold`) */
  stageHold?: number;
  /** the decibels the front rule took off this note (`catalogue.front`), which the loudness trim gives back (`loudness.ts`) */
  frontDb?: number;
  /** the level the front rule's band bell takes off this note, K-weighted (`catalogue.front.bands`); the gain is not moved, the loudness trim reads it beside `frontDb` */
  bandDb?: number;
  /** a hand drum's stroke as a player names it (`src/hand-phrase.ts`, the stage): plan data for readouts, never rendered */
  stroke?: StrokeName;
  /** which drum of a hand pair the stroke sounds on: plan data, as `stroke` */
  drum?: 'high' | 'low';
  /** (round stab-punch) what the stab lane's way out made of this note: a phrase's call, answer or close, a breath (`swell`, a struck `ring`); plan data, never rendered */
  punch?: 'call' | 'answer' | 'close' | 'swell' | 'ring';
  /** (round siren) a two-tone line's note: `line` as the row writes it, `call` or `answer` as the long curve plays it (`src/two-tone.ts`); plan data, never rendered */
  twoTone?: 'line' | 'call' | 'answer';
}

/**
 * One planned event. `p` is the voice's own parameter object — `NoteParams`,
 * which the engine states is open on purpose — and the chain carries it from
 * here to the instrument and reads none of it.
 */
export interface PlanEvent extends EventMeta {
  t: number;
  voice: string;
  p: NoteParams;
}

/** The three curves a plan carries, each a list of points in theme seconds. */
export interface PlanAutomation {
  macroFilter: PlanPoint[];
  melodicGain: PlanPoint[];
  push: PlanPoint[];
  /** the melodic bus's section sweeps (house-v2's `busSweeps`), where any is laid */
  sweep?: BusSweepCurves;
  /** the presence bell's gain on the harmonic bus, in dB, section by section by the bed (round EQ-5), where the theme has a bell */
  bell?: PlanPoint[];
  /** the floors keyed to the bed (round EQ-6): from each section's start, how far under the room's level a role plays, in dB, where any section stands under the most */
  floors?: BedFloorStep[];
  /** the part's own space's dry and each send's level, by section (liquid-space round 1) */
  partSpace?: { dry: PlanPoint[]; sends: Record<string, PlanPoint[]> };
  /** lines on the theme's shared returns (`settings.returns`, the written passage's), each by its path into one (`returns.<id>.…`) */
  returns?: Array<{ param: string; points: PlanPoint[] }>;
  /** the stereo plan by section (round stereo-motion, `src/stereo-plan.ts`): the width stage's side gain and breathing depth, as multiples of the room's */
  stereo?: { width: PlanPoint[]; depth: PlanPoint[] };
  /** (round bigbeat-grit-2, `src/break-kit.ts`) the sampler character's share of its drive and glue by section, where a theme takes one */
  kitRide?: Array<PlanPoint & { db: number }>;
  /** the drums' top lanes' bus moved by the form (round tops-bus, `src/tops-bus.ts`): the layers on it, its stages' lines and the rules' moves */
  tops?: TopsCurves & { layers: string[]; moves: TopsMove[];
    /** (round tops-bus-2, `src/tops-width.ts`) T22's side shelves on the bus, and what the width and air rules did */
    width?: { low: PlanPoint[]; high: PlanPoint[]; side: PlanPoint[] | null; mid: PlanPoint[] | null } | null; widthRead?: WidthRead; character?: Character };
}

/** One section's step of the keyed floors (round EQ-6): from `t`, in theme seconds, each role named plays that many dB under the room's level. */
export interface BedFloorStep {
  t: number;
  keys?: number;
  pad?: number;
  piano?: number;
}

/** One bar of the readout: which section, which chord, and what was playing. */
export interface TimelineRow {
  bar: number;
  t: number;
  section: string;
  /** the section row's own name (round T2, `src/sections.ts`), where it is not the kind's word: the ledger's, never the ring's */
  sectionName?: string;
  sectionIndex: number;
  phrase: number;
  chord: string;
  roman: string;
  layers: string[];
  /** the sub-section the bar is in (round DNB-1, `src/subsections.ts`): a switch-up's figure, a turnaround, a fill, a drop-out */
  sub?: string;
}

/** One roll as the ring draws it: what came up, and what a listener would call it. */
export interface DieReadout {
  value: string;
  label: string;
}

/**
 * Every die of this theme, written down, so a listener can see why two seeds
 * differ. An alias and not an interface, because the ring's scoring asks for
 * the dice as a plain table (`PlannedTheme` in `src/style-distance.ts`) and
 * only an alias carries the implicit index signature that makes one.
 */
export type ThemeDice = {
  preset: string;
  density: string;
  tempoFamily: string;
  key: string;
  voicingStyle: string;
  densityDie: DieReadout;
  leadTimbre: string;
  padTimbre: string;
  stabTimbre: string;
  /**
   * Derive-lite's two readouts, and they are **optional on purpose**: a theme
   * the derived state did not move carries neither, so the golden snapshot of
   * the record and of the house is the object it always was. `band` is the
   * family the pulse landed in where that is not the room's own, and `breakMask`
   * the authored break the kit drew where it drew one.
   */
  band?: string;
  breakMask?: string;
  pianoRole: string | null;
  keysPreset: string;
  fxPalette: string;
  bassMask: string;
  stabMask: string;
  hatMask: string;
  loopBars: number;
  progression: string;
  /**
   * **The library's turn** (round GA1): the row drawn, or why a turn drew
   * none. Absent on a theme that is not a turn, so an ordinary theme's readout
   * is the object it was.
   */
  library?: string;
  /** the ensemble a place drew for the theme (`EnsembleEntry`), or its refusal */
  ensemble?: string;
  /** the bass's own figure where it is not the mask's (a held line; round DNB-7, a glide line) */
  bassFigure?: string;
  /** the glide row the place played (round DNB-7), and the bar its second line takes over */
  glide?: string;
  glideSwitchBar?: number;
  /** the riff row the theme's gliding bass drew (liquid-riffs-2, `drawRiff`) */
  riff?: string;
  /** the form row the place drew (round DNB-6) */
  form?: string;
  /** the hook the theme plays (round trance-1, `src/hook.ts`): the gate's pattern, the riff's rhythm and shape */
  hook?: string;
};

/**
 * The whole of one theme as data: the seed's record, before a single
 * oscillator exists.
 *
 * Four of its fields are optional and are the four a theme can only have once
 * it is a theme **in a set**: nothing here writes them, `planTheme` in
 * `src/set-plan.ts` writes all four, and a `SetTrack` there is this value with
 * them required. A theme rendered on its own has none of them, which is why
 * they are optional rather than absent, and the golden snapshot never sees them.
 */
export interface Track {
  seed: Seed;
  /** the music this was planned in; a plan is enough to play it */
  style: Style;
  minutes: number;
  bpm: number;
  /** `'free'` where the place's time says so (PLAN-AMBIENT §4): planned at the nominal 60, its seconds the music; absent, the bar clock */
  clock?: 'free';
  /** a free theme's address: the tempo its place tables are read at (its metered self's), where `bpm` is the nominal 60 */
  placeBpm?: number;
  beat: number;
  barSeconds: number;
  swing: number;
  bars: number;
  duration: number;
  kickPresent: number;
  key: { root: number; name: string; scaleName: string; scale: number[]; keyScale?: string };
  preset: string;
  presetLabel: string;
  density: string;
  paramOverrides: ParamOverrides;
  dice: ThemeDice;
  /** a mixing decision and not a plan: the interface draws it, the golden file never sees it */
  sound: {
    wetness: DieReadout;
    /** the sub's step under its room, in dB (`subTrimDb`): what `?sub=` replaces */
    subDb?: number;
    /** what a place's roles changed (round DUB-1, `turnRoles`): what `roles=classic` puts back */
    roles?: RolesReadout;
    /**
     * **Who plays a lane the plan gave another voice** (liquid-desk, 10-07): by lane id, the voices a
     * lane plays where they are not the lane's own draw — a place's bass sound (the liquid sine on the
     * bassline), its glue sound, the broken backbeat, a tool's hand, and the parts a place's kit
     * strikes in voices of its own (its hats, on the first lane of their group; liquid-desk-2, 10-08).
     * The machine view reads it to put those voices on their lane, where the lane's candidate list does
     * not name them. A readout: no lock sees it, and absent where every lane plays its own draw (the house).
     */
    lanes?: Record<string, string[]>;
    /** the most the set's trim may lift this theme, in dB (round DNB-3, `DrumsEntry.trimMostDb`) */
    trimMostDb?: number;
    /** the level the set's trim aims this theme's window at, in LUFS, where its place names one (round DNB-4, `DrumsEntry.targetLufs`) */
    targetLufs?: number;
    /** what the place's windows measure at a trim of nought, in LUFS (round DNB-4, `DrumsEntry.measuredLufs`) */
    measuredLufs?: number;
    /** how far this theme's windows stand from its place's at nought, in dB, where the place leans it (the sea's `levelDb`): the trim gives it back one for one */
    levelDb?: number;
  };
  progression: Progression;
  arrangement: ReturnType<typeof makeArrangement>;
  timeline: TimelineRow[];
  events: PlanEvent[];
  automation: PlanAutomation;
  /** which theme of the set this is */
  index?: number;
  /** the blend it rolled, in bars */
  blendBars?: number;
  /** a free theme's tail in seconds (`freeBlendSeconds`) and the ring at its end (`freeRingSeconds`); absent on every metered theme */
  blendSeconds?: number;
  ringSeconds?: number;
  /** `'close'`, `'open'`, or no filter move at all */
  filterMove?: string | null;
  /** how far this theme is from the record's target loudness, in dB */
  trimDb?: number;
  /** the level the trim aims the theme at, in LUFS (round loudness-place, `loudness.ts` `targetOf`): a playlist's hand-over reads it for the entry glide */
  aimLufs?: number;
  /**
   * **What the spell asked of the voices this theme drew**, by event name —
   * PLAN-MODULATION M1's own field, and it is on the plan for the same reason
   * `trimDb` is: it is a parameter of the program, worked out once per theme at
   * the boundary, and the performance compiler writes it onto the notes.
   *
   * **Absent at the house**, and absent under a strategy that carries no
   * `knobs` switch, which is the record. Not an empty object and not a table of
   * defaults: absent, so the plan the digest hashes is the object it has always
   * hashed.
   */
  knobs?: KnobSettings;
  /** the sparse keys and the harmony they set, where a place admits them (liquid-space round 1, `keysReadout`) */
  keys?: KeysReadout;
  /**
   * **What the library's turn drew, and from how far** (round D1): the row,
   * its distance from the playing birds and tempo, the nearest candidate's,
   * the reach it was drawn at and whether it leaked from past today's band.
   * Absent on a theme that is not a turn and on a turn that drew nothing; a
   * readout for the machine view, and outside everything a lock hashes.
   */
  drawn?: { id: string; scope: string; distance: number; nearest: number; reach: number; away: boolean; among: number; settled?: Settled };
  /** A pinned section row read against the grammar's own (R02): both definitions, and whether it was laid over. Present only under a section pin. */
  sectionPin?: SectionPin;
  /**
   * The post-selection admission's refusals: a place's swap of a lane's sound
   * that a recipe's `forbids` or explicit `tone` refused (`kept` is the voice
   * the lane plays instead), and a forbidden voice that still sounds (`at:
   * 'plays'`). Present only where something was refused.
   */
  admission?: Array<{ at: string; lane: string; voice: string; kept: string | null; why: string }>;
  /**
   * **The phrase plan** (liquid-space, `src/phrase-development.ts`): the form's draws, each phrase's state, the move
   * it drew and the alternatives it rejected, the auxiliary part's spans, the bass's answers, the throws, the fills
   * kept and dropped, the surface's spans. Present only where a place plans its phrases (the fast places).
   */
  development?: DevelopmentPlan;
  /**
   * **The ambient plan** (liquid-ambient, `src/ambient-plan.ts`): the chapters and their functions, the bed's gestures
   * and notes, the featured-detail slots, the reservations, the salient moments, what the deadline required and the
   * return's staggered axes. Present only where a place names ambient rows (the fast places).
   */
  ambient?: AmbientPlan;
  /**
   * **The ambient voices** (liquid-ambient, `src/ambient-voices.ts`): the vocabulary, the motif and its statements, the
   * fillers, the weather's spans and thunder, the windows the featured detail took, and their admission under the budget.
   * Present only where a place lays them (the fast places).
   */
  ambientVoices?: AmbientVoicesPlan;
  /**
   * **Struck voices in conversation** (PLAN-AMBIENT Phase 1, `src/slow-conversation.ts`): the row, the four voices, the
   * exchanges and their answers, the hands, the ground's strikes and what the budget did. Present only where a place
   * lays one (BELLS) and the theme is the composer's own.
   */
  conversation?: ConversationSummary;
  /**
   * **The sea** (PLAN-AMBIENT Phase 4, `src/surf.ts`): the row, the voices, the period, the waves and their sets, what
   * entered on them, the crests (the anchors) and what the budget did. Present only where a place lays one (WAVES) and
   * the theme is the composer's own.
   */
  sea?: SurfSummary;
  /**
   * **One long journey** (PLAN-AMBIENT Phase 6, `src/journey.ts`): the macro line's minutes, the tape drift, the swirl's
   * rate, the echoes and the pulse. Present only where a place lays one (PSY).
   */
  journey?: JourneySummary;
  /** the stage's treatments' rate, Hz (the rota's roll mapped into it), where a place's journey slows them */
  stageRates?: [number, number];
  /**
   * **The written passage** (`src/passage.ts`), and the producer's plan of the whole track around it where the place
   * arranges one (`src/producer.ts`): the row, its window, what it retired and wrote, its timeline bar by bar, the
   * phrases and the filter spans. Present only where a place names a passage (the fast places).
   */
  passage?: Omit<PassageResult, 'returns' | 'lines'> & { phrases: PhrasePlan[]; filters: FilterSpan[];
    /** what the producer did as fields, for the ring (`ProducerMarks`, `src/moments.ts`): where it arranged the track */
    marks?: ProducerMarks };
  /** the theme's phrases and structural arrivals in its own time (PLAN-UNIFY §2.5, `src/phrase-map.ts`): house-v2's places only */
  phraseMap?: PhraseMap;
  /** what the arrangement's hygiene did (PLAN-UNIFY U1, `src/hygiene.ts`): the holds it faded, the beds it laid where the groove went bare; house-v2's positions the producer does not arrange, where it did anything */
  hygiene?: HygieneResult;
  /** what the break rule did (round break-pulse-rule, `src/break-pulse.ts`): the carrier a beat-led theme's breaks keep, where it kept one */
  breakPulse?: BreakPulsePlan;
  /**
   * what the top form did (round top-form, `src/top-form.ts`): the turns of the top lanes on the phrase lines, the
   * breakdowns' slope and the holder of their first phrase, the second drops' lines; house-v2's places that list it.
   * Read by nothing new.
   */
  topForm?: { summary: string; holder: TopFormPlan['holder']; slope: number | null; opens: TopFormPlan['opens']; deep?: DeepPulsePlan };
  /** the lanes' own turns (round top-lanes, `src/top-lanes.ts`): what the theme drew, for readouts */
  /** (round stab-punch) the stab's phrase against everything else in the instant after each hit, as the plan read it in its loudest section, and the deepest cut its ceiling took (`set-plan.ts` `stabCeiling`) */
  punchRead?: { overDb: number; cutDb: number; hits: number };
  topLanes?: { summary: string; lean: string | null; leanBars?: number[]; breath: string | null; pan: string | null; wash: number | null;
    /** the hats' ceiling against the mix (round hat-ceiling), and what the planner read and cut once the trim was known */
    ceilingDb?: number; hatOverMixDb?: number; hatCutDb?: number;
    /** (round hat-floor) the kit's hats against the rest above 3 kHz over the grooves, as the plan reads it after the ceiling, and what the floor gave back */
    hatTopDb?: number; hatLiftDb?: number };
  /** the top's quiet voices (round top-voices-2, `src/top-voices.ts`): the set drawn, the rota's spans and the break's moments */
  topVoices?: Omit<TopVoicesPlan, 'events'>;
  /**
   * what the arrangement's phrases did (PLAN-UNIFY U2, `src/phrasing.ts`): the sub-segments inside the long mains (each
   * labelled, for the ring to show one day), the structural arrivals the drums answered, the bass's outs and the
   * cooldowns; house-v2's positions whose kit no phrase planner owns, where it did anything. Read by nothing new.
   */
  phrasing?: Phrasing;
  /**
   * what the pad arc did (PLAN-UNIFY U3, `src/pad-arc.ts`): each long main's arc (its crest phrase, where it opened and
   * settled) over the theme's own pad, the restrikes it reshaped and the top voices it left out at the thin ends;
   * house-v2's positions the producer does not arrange, from 70 BPM up (the slow side behind its own switch), where it ran
   */
  padArc?: PadArc;
  /**
   * **every moment the composer made, in one list** (U2e, `src/moments.ts`): the arrangement's phrases, the house's own
   * small things as heard, the lead-ins' risers, the pad arc's crest, the producer's and the development's moves, each
   * labelled at its real bars in the ring's mark kinds; house-v2's positions, where it found any. The ring draws them
   * (`marksOf`); nothing the program plays reads them.
   */
  moments?: Moment[];
}

/**
 * One bar as a figure source is handed it: the bar's own stream, the layers the
 * section grammar has switched on, the section and the chord it is in, and the
 * answers the loop worked out before asking anybody for a figure.
 */
export interface BarContext {
  bar: number;
  r: Rng;
  layers: Record<string, boolean>;
  section: { startBar: number; kind: string; index: number; bars: number };
  chord: Chord;
  chordChanged: boolean;
  isFillBar: boolean;
  barStart: number;
  keysSection: boolean;
  padSection: boolean;
  kickThisBar: boolean;
  rhythmPickups?: Map<string, NonNullable<ReturnType<typeof rhythmPickup>>>;
  /** where the percussion development stands this bar, when it plays */
  rhythmPhase?: RhythmPhase | null;
  /**
   * the hand players alone, asked where the section's grammar holds their lane off and the hand part plays through
   * (the style's `handPhrases.through`, a build): only a lane's hand cells play, off their own streams
   */
  handsThrough?: boolean;
}

/** One figure source: handed the lanes it feeds and the bar, it writes events. */
export type FigureSource = (g: FigureGroup, c: BarContext) => void;

/** What `generate` is asked for: the music, the seed, and whatever a set forces. */
export interface GenerateOptions {
  /** the music being made: every list a die draws from and every number that is not an instrument's */
  style: Style;
  seed?: Seed;
  minutes?: number;
  /** the room by id, or `auto` to let the preset die choose one */
  preset?: string;
  bpm?: number | null;
  /** the set's word that this theme is free (PLAN-AMBIENT §4, `TimeEntry.clock`), asked where it drew the tempo; absent, the theme asks its place */
  clock?: 'free' | null;
  /** with `clock: 'free'`, the tempo the set drew, at which the free theme's place tables and library are read (its address) */
  placeBpm?: number | null;
  root?: number | null;
  scaleName?: string | null;
  bars?: number | null;
  /** the length the arrangement is cut to, mains first, off `bars` (a set's `themeTrim`, S19) */
  fitBars?: number | null;
  /** the eight birds, where a listener, a bench or a URL asked for any */
  spell?: Partial<Spell> | null;
  /**
   * A tool's hand on the lanes: which voice plays a lane, by lane id, in place
   * of the lane's own draw. It exists so a candidate can be rendered on the
   * record's own figure at the record's own window and measured against the
   * incumbent — `tools/imprint/lane-trim.ts` — and it is on no playing path:
   * nothing the page or a set asks for names one, and absent it is nothing.
   */
  lanes?: Record<string, string> | null;
  /**
   * The same hand, on the harmonic draws: which timbre leads, which holds under
   * it and which strikes over it, in place of the three dice. It is the lane
   * override's twin and it is on no playing path either — nothing the page or a
   * set asks for names one, and absent it is nothing.
   *
   * It exists because a gate that asks *what did the seasoning do* has to hold
   * the cast still: house-v2's widened lists already redraw which instrument
   * plays when a bird moves, which is what `notes/archive/2026-09-v2-day-chain/rounds/derive-lite.md` §5
   * measured, and a file that changed its instruments **and** its tails would
   * answer neither question. `tools/ear.ts --knobs` pins these to the house's
   * own three and the gate asserts the plans then name the same voices.
   */
  timbres?: { leadTimbre?: string; padTimbre?: string; stabTimbre?: string } | null;
  /**
   * **The row a listener, a bench or a URL named**, whose `wants` the
   * interpreter turns into weights on the same lists the bias leans and whose
   * `forbids` is the one hard rule (`src/interpret.ts`). The row's `birds` have
   * already become the `spell` above by the time it arrives here, because a box
   * is rolled once per set and a want is read once per theme.
   *
   * Absent — which is every path the golden takes, and every set with nothing
   * asked of it — the bias is handed through as the identity it always was.
   */
  recipe?: Recipe | null;
  accompaniment?: Accompaniment;
  development?: Development;
  /**
   * **A static run's answer** (round long-main, `src/long-main.ts`): the plan's second ask, where its first read a run
   * of 32 bars or 45 s with nothing new above the drums — the form's splits (a half-break, a build into the drop), whose
   * bars `spliceSplits` takes into the first plan. Absent, every theme.
   */
  longMain?: LongMainHint | null;
  /**
   * **A tool's hand on the theme**: which melody family states it and in which
   * register, in place of the draw. It is the lane override's and the timbre
   * override's twin and it is on no playing path — nothing the page or a set
   * asks for names one, and absent it is nothing.
   *
   * It exists for the same reason those two do: a card that asks *what does a
   * melody family sound like* has to hold everything else still, and a file
   * that changed its family **and** its seed would answer neither question.
   * `tools/ear.ts --recipes` pins it; the gate asserts the plans then differ in
   * the theme and in nothing else.
   */
  motif?: { family?: string; register?: Register; off?: boolean } | null;
  /**
   * **The set's turn** (round GA1, `src/library-draw.ts`): whether this theme is
   * the one in three a set gives the library. Written by the set, which knows the
   * master seed and the theme's place (`themeAt`); absent — a theme on its own,
   * and every path house-v1 takes — is no turn. On a turn, under a style with the
   * `libraryDraw` switch and nothing pinned, the theme draws one row the spell
   * admits and plays it as its pin.
   */
  visit?: boolean | null;
  /**
   * **The hook called for** (round trance-drawn, pass 2): the trance corner's draw chose today's saw riff for a theme the
   * hook's own zone left without one (his word: Spark calls the riff anywhere in the corner), so the hook is planned as
   * if its zone had drawn it. Absent everywhere else.
   */
  hookForced?: boolean | null;
  /**
   * **A tool's hand on the library a turn draws from**, in place of the shipped
   * one. It is the lane and timbre overrides' twin and on no playing path: the
   * checks hand a row lifted off weight 0 to prove the draw is its pin.
   */
  library?: readonly Recipe[] | null;
  /**
   * **How far a turn's row may leak beyond its place** (round D1,
   * `reachOf` in `src/library-draw.ts`): the set's `reach`, 0 to 1. Absent or
   * 0 is today's band, so every path the locks take draws what it drew.
   */
  reach?: number | null;
}

/**
 * **What the spell derived, where a strategy reads it.**
 *
 * `derive()` has existed since phase 0 and until derive-lite nothing below the
 * bias read a word of it, which is why seven of the eight birds moved a render
 * by one sixteen-bit step. A strategy opens it with the `derived` switch
 * (`src/styles/deep-house-v2.ts`); a style that carries no switches — which is
 * the record, and always will be — gets `null` here and every path below takes
 * exactly the shape it had.
 *
 * The bias already worked it out: `biasFor` puts `derive(spell)` on the value it
 * hands back, and at the house that is the frozen `HOUSE_DERIVED`. So this is a
 * read and not a second call.
 */
const derivedFor = (style: Style, bias: Bias): Derived | null =>
  (switchOn(style, 'derived') ? bias.derived : null);

/** The house's own answers, which are what a style with the switch off keeps. */
const FOUR_FLOOR = 'fourFloor';

// `bpm`, `root` and `scaleName` can be forced from outside, which is how the
// mix engine keeps a whole set tempo-locked and chooses the next key.
//
// The seed is a **string or a number**, and in a set it is always a string:
// `themeSeed(masterSeed, n)` in mix.ts builds one, and `Rng` hashes
// `String(input)` whichever it is given. The default of `1` says number and
// says it wrongly, which is what the type checking round B turned on found
// first; the type below is what the machine has always accepted.
/**
 * `style` is the music being made: every list a die draws from and every number
 * that is not an instrument's. It is required — there is no default, because a
 * default would be this file knowing one style's name — and the plan carries it
 * back out, so everything downstream that has a plan has the style it was
 * planned in without being told twice.
 *
 * `spell` is the eight birds, and it is the one thing above the dice: it
 * becomes a **bias** — a weight on every entry of every candidate list and a
 * multiplier on every continuous range — which the draws below read. Absent, or
 * at the house vector, that bias is the identity and this is the call it always
 * was, bit for bit. See `src/spell.ts`.
 */
/**
 * **The knob tables of the voices a theme actually drew**, by event name.
 *
 * A knob on a voice nothing played is a setting nobody can hear, and a strategy
 * that carries no `knobs` switch — the record, and always — has none at all. It
 * is the cast that decides, so this is the question asked of the events and not
 * of the catalogue.
 *
 * It is a function of its own because it is asked **twice**: once when a theme
 * is planned, and again when a hand moves a bird under a theme that is already
 * playing and the notes not yet handed to the audio clock are seasoned again
 * (`mix.setSpell`). One arithmetic, so what a note is re-given live is what it
 * would have been planned with.
 */
export function tablesOf(style: Style, events: { voice: string }[]): Record<string, Knobs> {
  const out: Record<string, Knobs> = {};
  if (!switchOn(style, 'knobs')) return out;
  for (const ev of events) {
    const k = VOICE_KNOBS[ev.voice];
    if (k && Object.keys(k).length) out[ev.voice] = k;
  }
  return out;
}

/**
 * The same tables, remembered per plan: a face asks this on every frame of a
 * drag and a plan's events are in the thousands. A plan is immutable, so the
 * answer is too.
 */
const TABLES = new WeakMap<object, Record<string, Knobs>>();
export function knobTablesOf(track: Track): Record<string, Knobs> {
  let t = TABLES.get(track);
  if (!t) { t = tablesOf(track.style, track.events); TABLES.set(track, t); }
  return t;
}

/**
 * **The seasoning a spell asks of the voices a theme drew — the whole chain**,
 * as `generate` writes it onto the plan (`track.knobs`): the spell's setting of
 * every knob (`knobsFor`), the derived state's lean on the bass lane's `hold`
 * and `mass` toward their light end (Eugene, 09-20: faster drums, a lighter
 * bass), and the place's own bass mass over both (round DNB-2: where the
 * nearest bass row states one and the voice it plays declares the knob, the
 * place's number, moved by Root from there). One function, so the plan and the
 * live seasoning of a held bird (`seasonOf`, `mix.ts`) cannot part.
 */
export function seasoningOf(style: Style, bias: Bias, tables: Record<string, Knobs>, bass: ReadonlySet<string>, bpm: number): KnobSettings {
  // (the sound: the spell as it plays, Root as the link has it past the dice's hold, `playedSpell`)
  const spell = playedSpell(bias);
  const knobs = knobsFor(spell, tables, undefined, { derived: derivedFor(style, bias), bass });
  if (!switchOn(style, 'placeTables')) return knobs;
  const PLACED = ((style as Style & { places?: StylePlaces }).places ?? {}) as StylePlaces;
  // (a row that draws its bass, round techno-bass-variety: the draw the theme played, read off the voices it drew)
  const bassPlaced = playedBass(readPlace(PLACED, 'bassSound', spell, bpm), (s) => { const v = (PLACED.sounds ?? {})[s]; return !!v && !!tables[v]; });
  if (bassPlaced?.mass != null) {
    const voice = (PLACED.sounds ?? {})[bassPlaced.sound];
    const spec = voice ? tables[voice]?.mass : undefined;
    if (voice && spec) {
      const set = +Math.max(spec.min, Math.min(spec.max, placedKnob({ bird: spec.bird, of: 'value', min: spec.min, max: spec.max, sense: spec.sense }, bassPlaced.mass, bassPlaced.place, spell))).toFixed(4);
      const row = { ...(knobs[voice] ?? {}) } as Record<string, number>;
      if (set !== spec.default) row.mass = set; else delete row.mass;
      if (Object.keys(row).length) knobs[voice] = row; else delete knobs[voice];
    }
  }
  return knobs;
}

/**
 * **What each lane read and how** (PLAN-ZONES §3.9, the read trace): the zone's own entry, its borrowed row, or the
 * legacy nearest, by lane, in the order the composer read them — remembered beside the plan this module composed and
 * never in it, so no hash reads it (a plan carried from another thread has none).
 */
const PLACE_READS = new WeakMap<object, readonly PlaceRead[]>();
/** One strike of the keys' lane as the keys by the body read it (round piano-tone): its level as played less the hats' step, and what else sounds in its band in the window from it, by class, as linear power as played. */
export interface BodyRead { bar: number; t: number; db: number; parts: Record<string, number> }
const BODY_READS = new WeakMap<object, readonly BodyRead[]>();
export const bodyReadsOf = (track: object): readonly BodyRead[] | null => BODY_READS.get(track) ?? null;
export const placeReadsOf = (track: object): readonly PlaceRead[] | null => PLACE_READS.get(track) ?? null;

/** Who played the bass lane of a plan this module composed, remembered beside it (the plan's bytes carry no such field). */
const BASS_LANE = new WeakMap<object, ReadonlySet<string>>();
/** That lane, read and remembered again, for a plan carried from the thread that composed it to another (`src/plan-ask.ts`). */
export const bassLaneOf = (track: object): ReadonlySet<string> | null => BASS_LANE.get(track) ?? null;
export const keepBassLane = (track: object, lane: Iterable<string>): void => { BASS_LANE.set(track, new Set(lane)); };
/**
 * **A plan's traces, kept by a new plan object made of it** (the long-main splice's copy, `set-plan.ts`): the place reads,
 * the body reads and the bass lane this module remembered beside the plan, which a copy does not carry; without them a
 * split theme read no place trace and a held bird's seasoning guessed its bass lane from the layer.
 */
export const keepTraces = (from: object, to: object): void => {
  for (const m of [PLACE_READS, BODY_READS, BASS_LANE] as Array<WeakMap<object, unknown>>) { const v = m.get(from); if (v !== undefined) m.set(to, v); }
};

/**
 * **The voices a plan's seasoning was asked of** (round review-birds): the cast with knobs as the seasoning read it,
 * kept beside the plan so a pass that brings a voice in later can season that voice and no other (`seasonLate`).
 */
const SEASONED = new WeakMap<object, ReadonlySet<string>>();
/** That record, carried to a plan object another plan's fields were written into (`set-plan.ts`, the theme planned again with its hook). */
export const keepSeasoned = (from: object, to: object): void => { const v = SEASONED.get(from); if (v !== undefined) SEASONED.set(to, v); };
/**
 * **A voice a later pass brought in is seasoned as the rest are** (round review-birds, 11-11). The seasoning is worked
 * out in `generate` on the cast as it stands there, and the passes after it (the break's kit and bass, a place's own
 * voices, a line written again; in `set-plan.ts` the drawn trance voices and the fronts) bring in voices of their own.
 * One with knobs played at its defaults under any spell, while a held bird seasoned it (`seasonOf` reads the finished
 * cast), so a link opened and the same link pulled to were two sounds, and Root's scale found no body on such a bass.
 * MEASURED on the featured tracks, the tiles and six random spells: 2 028 notes in 3 of 58 themes (a trance place's
 * plucked keys on a featured track, a break's sub on two). Here: the voices with knobs the record does not name, under
 * the bias the theme was planned at (a zone's inert birds held: `heldByZone`), by the plan's own chain (`seasoningOf`);
 * a voice the plan seasoned, or one whose row is written, keeps exactly what it has. A plan with no record (not this
 * module's) is left alone.
 */
export function seasonLate<T extends Track>(track: T, bias: Bias, bass?: ReadonlySet<string>): void {
  const had = SEASONED.get(track);
  if (!had) return;
  const late = Object.entries(tablesOf(track.style, track.events)).filter(([v]) => !had.has(v));
  if (!late.length) return;
  SEASONED.set(track, new Set([...had, ...late.map(([v]) => v)]));
  const asked = seasoningOf(track.style, bias, Object.fromEntries(late),
    bass ?? BASS_LANE.get(track) ?? new Set<string>(), track.placeBpm ?? track.bpm);
  const add = Object.entries(asked).filter(([v]) => !track.knobs?.[v]);
  if (add.length) track.knobs = { ...(track.knobs ?? {}), ...Object.fromEntries(add) };
}

/**
 * **The seasoning a spell asks of a theme already planned** — the plan's own
 * chain (`seasoningOf`) under another spell, on the voices the theme drew, at
 * its own tempo. What a held bird gives the notes of a theme that is sounding:
 * under the spell the theme was planned at it is the plan's own `knobs`.
 */
export function seasonOf(track: Track, spell: Partial<Spell> | null): KnobSettings {
  const bass = BASS_LANE.get(track) ?? new Set(track.events.filter((e) => e.layer === 'bass').map((e) => e.voice));
  // a zone's inert birds are held at its centre for the live seasoning as for the plan (PLAN-ZONES §3.4)
  return seasoningOf(track.style, biasFor(heldByZone(track.style, spell), track.style), knobTablesOf(track), bass, track.placeBpm ?? track.bpm);
}

/**
 * **A room's tempo, drawn** — the one roll a theme and a set both make, off the
 * style's tempo window and the spell's two range multipliers: a `chance` for
 * which of the style's two families and a `float` inside it, in that order and
 * no other (a theme draws it on its own `tempo` stream, a set on its
 * `mix:tempo`). It was written out twice, in `generate` and in `set-plan.ts`,
 * until round (f) of the reconciled review of 09-24 (D21).
 *
 * The style's names for the two families are older than the numbers in them:
 * `slow` is the *upper* family, 100–105 BPM, and `fast` the lower, 95–100
 * (`styles/deep-house.ts`, Eugene's 95–105 decision), which is why a theme's
 * readout calls a `slow` roll `upper` (R101).
 */
export function rollTempo(
  rng: Rng,
  T: { slowMin: number; slowMax: number; fastMin: number; fastMax: number; slowChance: number },
  RANGE: { tempoSlowChance: number; tempoBpm: number },
): { slow: boolean; bpm: number } {
  const slow = rng.chance(T.slowChance * RANGE.tempoSlowChance);
  const bpmMul = RANGE.tempoBpm;
  const bpm = slow
    ? Math.min(T.slowMax * bpmMul, Math.round(rng.float(T.slowMin * bpmMul, (T.slowMax + 0.99) * bpmMul)))
    : Math.min(T.fastMax * bpmMul, Math.round(rng.float(T.fastMin * bpmMul, (T.fastMax + 0.99) * bpmMul)));
  return { slow, bpm };
}

/** The most Zephyr opens the keys' own low-pass above a place's tile (PLAN-UNIFY U3): a little, never past the voice's own top by much. */
const KEYS_LP_MOST = 1.15;

/**
 * **A struck bed's chord where no kick's duck reaches it** (round bare-strike): the pad lane's notes whose timbre its
 * descriptor calls struck, struck where no kick's duck is under way, keep the patch's own crest (`p.keepCrest`, the
 * keys voice): a short hold knob (Tide low) shortens the ring and no longer raises the strike over the hold, where no
 * duck takes it down as it does in the groove. "Reaches" is the room's own duck shape (`duckShape`, the pads' line):
 * from a kick's onset to the end of its recovery; a chord whose strike peaks inside one is the duck's, at any depth, so
 * every chord of a groove is as it was. Marked last, on the finished plan.
 */
function bareStrikes(track: Track, settings: ReturnType<typeof resolveSettings>, beat: number): void {
  const line = duckShape(settings, beat).filter((d) => d.p === 'duck.gain');
  if (!line.length) return;
  const from = Math.min(...line.map((d) => d.dt)), to = Math.max(...line.map((d) => d.dt));
  const kicks = track.events.filter((e) => BY_NAME[e.voice]?.roles.includes('kick')).map((e) => e.t).sort((a, b) => a - b);
  const reached = (t: number) => kicks.some((k) => t >= k + from && t <= k + to);
  for (const e of track.events) {
    if (e.layer !== 'pad' || !Number.isFinite(Number(e.p.midi))) continue;
    const timbre = timbreOfNote(e.voice, e.p as NoteParams) ?? e.voice;
    if (!TIMBRES[timbre]?.struck) continue;
    const attack = typeof e.p.attack === 'number' && Number.isFinite(e.p.attack) ? e.p.attack : 0;
    if (!reached(e.t + attack)) e.p = { ...e.p, keepCrest: true };
  }
}

export function generate(opts: GenerateOptions): Track {
  return compose(opts, false) as Track;
}

/**
 * **Which instrument a theme really leads with**, asked without the rest of
 * the theme: the lead die as `generate` rolls it — the room's own answer, the
 * hold lean at the density drawn, a place's pin, the drone in front's and the
 * far-apart rule's redraws — and nothing after it. The same code as `generate`
 * up to that line, so the two cannot part (the raw die is a draw no theme
 * makes: R37 of the review of 09-24). The tools ask it to count a grid's lead
 * colours without planning each theme whole.
 */
export function leadTimbreOfTheme(opts: GenerateOptions): string {
  return compose(opts, true) as string;
}

/**
 * **A turn of the library** (round GA1): on the set's turn, with the style's
 * `libraryDraw` switch and nothing pinned — no recipe, no tool's motif — the
 * theme draws a row (`drawLibrary`) and is planned exactly as that row's pin
 * would plan it: a track row as `?recipe=<id>`, a layer or a motif as
 * `?recipe=<id>&accompaniment=auto`. A pin that refuses is the house for the
 * theme, with the refusal on the readout; a drawn row never throws out of here.
 * Off a turn, and on a turn the spell admits nothing on, nothing is drawn and
 * nothing is written, so the theme is the plan it was, byte for byte.
 */
/**
 * **A spell with its zone's inert birds held at the zone's centre** (PLAN-ZONES §3.4), for everything downstream: the
 * set's own reads (`setOptions`), the composer's, the live seasoning. The spell itself where its zone names none, or
 * where the style reads no places.
 */
export function heldByZone<S extends Partial<Spell> | null | undefined>(style: Style, spell: S): S {
  const P = (style as Style & { places?: StylePlaces }).places;
  if (!spell || !P?.zones?.some((z) => z.inert?.length) || !switchOn(style, 'placeTables')) return spell;
  const full = biasFor(spell, style).spell;
  const zone = zoneOf(P, full);
  return zone?.inert?.length ? heldSpell(zone, full) as unknown as S : spell;
}

/**
 * **A theme's clock and the tempo its place tables are read at**, from its room's tempo (`roomBpm`, asked only where the
 * set forces none): the set's where it forces one, else the room's carried into the derived family's band (at the house
 * family the two bands are the same pair of numbers, and this is the room's to the bit). **The second clock**
 * (PLAN-AMBIENT §4, C1): a place whose time entry says `free` plans its themes at the nominal 60 BPM, a beat a second,
 * asked at the tempo drawn (the place's address); the set asks it first and says so (`clock`), so a set's free theme is
 * its minutes at 60. No shipped place says it, so this is the tempo drawn everywhere. ...and its place tables are read at
 * its address (`placeBpm`), never at the nominal 60: the tempo a metered theme at this spell reads them at (the tempo
 * drawn, or the set's, handed in as `placeBpm`). On every metered theme `placeBpm` is `bpm`. `composeThemeOnce` reads its
 * clock here, and `compose` the composer's own theme's before it is planned (the ensemble's admission).
 */
function themeClockOf(style: Style, bias: Bias, derived: Derived | null, zone: Zone | null, roomBpm: () => number,
  force: { bpm?: number | null; clock?: 'free' | null; placeBpm?: number | null }): { drawnBpm: number; freeClock: boolean; bpm: number; placeBpm: number } {
  const P = ((style as Style & { places?: StylePlaces }).places ?? {}) as StylePlaces;
  const drawnBpm = force.bpm || (derived ? tempoInFamily(roomBpm(), derived) : roomBpm());
  const freeClock = force.clock === 'free' || (force.clock == null && switchOn(style, 'placeTables') && clockAt(P, bias.spell, drawnBpm, zone) === 'free');
  const bpm = freeClock ? FREE_BPM : drawnBpm;
  return { drawnBpm, freeClock, bpm, placeBpm: freeClock ? (force.placeBpm ?? drawnBpm) : bpm };
}

function compose(given: GenerateOptions, leadOnly: boolean): Track | string {
  // **A zone's inert birds** are held at its centre for everything the composer reads (PLAN-ZONES §3.4)
  const P = switchOn(given.style, 'placeTables') ? (given.style as Style & { places?: StylePlaces }).places : undefined;
  const opts = { ...given, spell: heldByZone(given.style, given.spell) };
  const zone = P?.zones?.length ? zoneOf(P, biasFor(opts.spell ?? null, opts.style).spell) : null;
  const { style, seed = 1, spell = null, recipe = null, motif = null, visit = null, library = null, development = 'base', reach = null } = opts;
  // **An ensemble by place** (a technique entry, 10-28; its reader `src/technique.ts`): the composer's own theme, where
  // the ensemble's table reads an entry, plays the ensemble at its zone's share (the dial widening it past its radius),
  // where the row's needs and its tempo window hold; drawn before the library's turn (a theme that plays an ensemble
  // takes no turn). A row that refuses to plan falls back as its entry says (`refused: 'theme'`: the composer's own
  // theme, the refusal on the readout).
  const ensembleAt = P && !recipe && !motif && !developmentOf(style, development) ? (() => {
    // (read at the tempo the composer's own theme reads every other table at, its `placeBpm`: the set's, else its room's
    // draw, as `composeThemeOnce` draws it, never the family's centre)
    const bias = biasFor(spell, style);
    const roomBpm = () => rollTempo(new Rng(`${seed}::tempo`), resolveSettings({ base: style.base, room: resolveRoom(style, opts.preset ?? 'auto', new Rng(`${seed}::preset`), bias).params }).tempo, bias.ranges).bpm;
    const bpm = themeClockOf(style, bias, derivedFor(style, bias), zone, roomBpm, { bpm: opts.bpm, clock: opts.clock, placeBpm: opts.placeBpm }).placeBpm;
    const drawn = drawTechnique(techniqueAt(P, 'ensemble', bias.spell, bpm, zone, reach ?? 0), seed, 'ensemble');
    const row = drawn ? recipeById(drawn.technique.row, ENSEMBLE_LIBRARY) : null;
    const e = row?.ensemble as EnsembleBlock | undefined;
    if (!drawn || !row || !e) return null;
    if (!needsMet(drawn.technique.needs ?? e.needs, { derived: bias.derived, kitRow: !!readPlace(P, 'drums', bias.spell, bpm, zone)?.kit })) return null;
    if (bpm < e.tempo[0] || bpm > e.tempo[1]) return null;
    return { row, refused: drawn.technique.refused };
  })() : null;
  if (ensembleAt) {
    try {
      const played = composeTheme({ ...opts, recipe: ensembleAt.row }, leadOnly);
      if (typeof played !== 'string') played.dice.ensemble = ensembleAt.row.id;
      return played;
    } catch (e) {
      // (a refusal only, `PartRefused`: a register that does not hold the phrase here, a lane off; any other error is a fault and throws)
      if (ensembleAt.refused !== 'theme' || !(e instanceof PartRefused)) throw e;
      const plan = composeTheme(opts, leadOnly);
      if (typeof plan !== 'string') plan.dice.ensemble = `${ensembleAt.row.id} refused (${String((e as Error)?.message || e).replace(/\s+/g, ' ').slice(0, 160)})`;
      return plan;
    }
  }
  if (!visit || recipe || motif || !switchOn(style, 'libraryDraw')) return composeTheme(opts, leadOnly);
  // **The library inside a zone** (PLAN-ZONES §2.3, §3.9): a turn there draws only the zone's own list, at any reach
  // (no row leaks into a zone until the role rule says which roles it may take), and a row a zone lists is drawn
  // nowhere else. An empty list is the zone's composer on every theme: the turn is not taken.
  const listed = new Set((P?.zones ?? []).flatMap((z) => z.library));
  const rows = zone ? (library ?? DRAWABLE).filter((r) => zone.library.includes(r.id)) : listed.size ? (library ?? DRAWABLE).filter((r) => !listed.has(r.id)) : library;
  if (zone && !rows?.length) return composeTheme(opts, leadOnly);
  // The theme's tempo where the set forces it (every set does), which is what
  // the nearest key is asked at (GA5); a lone theme is asked at its centre. A
  // free theme's is its address, the tempo the set drew (`placeBpm`), never its nominal 60.
  const drawn: LibraryDrawn | null = drawLibrary(seed, { style, bias: biasFor(drawSpellOf(spell, style), style), form: !!developmentOf(style, development),
    ...(opts.placeBpm ?? opts.bpm ? { bpm: (opts.placeBpm ?? opts.bpm)! } : {}), ...(reach ? { reach } : {}) },
    rows ?? undefined);
  // the turn's word on the readout; the row itself is named in the composition's trace where the theme writes it
  // (`composeTheme`'s `turnRow`), never by reading the written trace back
  const mark = (plan: Track | string, said: string): Track | string => {
    if (typeof plan === 'string') return plan;
    plan.dice.library = said;
    return plan;
  };
  // A turn with nothing admitted is the house and writes nothing: the turn is
  // the set's rule (`libraryTurn`), asked again by whoever needs it, and a
  // readout that moved on every third theme would move every lock for a word.
  if (!drawn) return composeTheme(opts, leadOnly);
  let played: Track | string;
  try {
    played = composeTheme({ ...opts, recipe: drawn.row, accompaniment: accompanimentOf(drawn.row) }, leadOnly, true, drawn.row);
  } catch (e) {
    const why = String((e as Error)?.message || e).replace(/\s+/g, ' ').slice(0, 160);
    return mark(composeTheme(opts, leadOnly), `turn: ${drawn.row.id} refused (${why})`);
  }
  if (typeof played !== 'string') {
    // **A travelled row's drums are the place's** (round D1, `settleDrums`):
    // its ghosts thinned toward the density and its drums scaled to the level
    // the composer writes at these birds with no row, by how far it travelled.
    const settled = drawn.away ? settleDrums(played, composeTheme(opts, false, true) as Track, travelOf(drawn), style) : null;
    played.drawn = { id: drawn.row.id, scope: drawn.row.scope, distance: +drawn.distance.toFixed(3), nearest: +drawn.nearest.toFixed(3),
      reach: drawn.reach, away: drawn.away, among: drawn.among, ...(settled ? { settled } : {}) };
  }
  return mark(played, `${drawn.row.id} (${drawn.row.scope}, of ${drawn.among})`);
}

/**
 * **A technique refused is none** (the ambient-waves review, 10-18, its third finding, for the sea; every technique's
 * since engine-data, where its entry says `refused: 'without'`): the lanes a place's technique replaces are held off
 * long before it is laid (the families withheld, the gates silent), and it can still be refused where it is laid (the
 * sea: the cast over the catalogue's ceiling after its fallbacks, or no wave in the theme). A theme that held its pad,
 * its sub and its keys' figure off for a sea that never came was a hole that only the never-silent pass filled. So a
 * refusal plans the theme again as if its place laid none (`withoutTechniques`): the lanes it would have held off play
 * as drawn, the program the check plans with the technique taken out, to the bit.
 */
function composeTheme(opts: GenerateOptions, leadOnly: boolean, fromLibrary = false, turnRow: { id: string; scope: string } | null = null): Track | string {
  try {
    const plan = composeThemeOnce(opts, leadOnly, fromLibrary, turnRow);
    // (round bigbeat-grit-voices, pass 3) where the place's row says so (`heldLedKeeps`), a held-led theme keeps its own held
    // layer and front under the place's voices: made again with those two lanes left as drawn, and played so where it is
    // held-led as drawn too
    if (typeof plan !== 'string' && !ownFrontKept() && (plan as Track & { heldLeads?: boolean }).heldLeads && heldLedKeeps((plan as Track & { placeVoices?: { row?: string } }).placeVoices?.row)) {
      const kept = keepingOwnFront(() => composeThemeOnce(opts, leadOnly, fromLibrary, turnRow));
      if (typeof kept !== 'string' && (kept as Track & { heldLeads?: boolean }).heldLeads) return kept;
    }
    return plan;
  } catch (e) {
    if (!(e instanceof TechniqueRefused)) throw e;
    return composeThemeOnce({ ...opts, style: withoutTechniques(opts.style as Style & { places?: StylePlaces }, e.lane) }, leadOnly, fromLibrary, turnRow);
  }
}

function composeThemeOnce({ style, seed = 1, minutes = 2, preset = 'auto', bpm: forceBpm = null, clock: forceClock = null, placeBpm: forcePlaceBpm = null, root: forceRoot = null, scaleName: forceScale = null, bars: forceBars = null, fitBars = null, spell = null, lanes = null, timbres = null, recipe = null, accompaniment = 'base', development = 'base', motif: forceMotif = null, reach = null, hookForced = null, longMain = null }: GenerateOptions, leadOnly: boolean, fromLibrary = false, turnRow: { id: string; scope: string } | null = null): Track | string {
  const requestedForm = developmentOf(style, development);
  if (requestedForm && recipe?.scope === 'track') throw new Error('A complete arrangement retains its own development; extract a part first');
  // an ensemble's ingredients widen with the draw's reach (`EnsembleBlock.reach`); its salt never does
  const request = recipeRequest(recipe, accompaniment, reachOf(reach));
  if (request.pin && forceMotif) throw new Error('A pinned part and a tool motif override cannot both select the phrase');
  if (request.motif && forceMotif) throw new Error('A recipe motif and a tool motif override cannot both select the phrase');
  if (request.motif && (!switchOn(style, 'motif') || !['bass', 'lead'].includes(request.motif.register))) {
    throw new Error(`Recipe ${recipe!.id}: this style has no enabled ${request.motif.register} motif player`);
  }
  const dice = (tag: string) => new Rng(`${seed}::${tag}`);
  // The bias, worked out once before the first die is rolled. At the house it
  // is every weight 1 and every range 1, which is the identity, and the golden
  // digest is what proves it stays that way.
  // ...and the row's own `wants` folded into it, where a row was named. With no
  // row — every path the golden takes — `interpretWants` hands the same object
  // straight back, so this is the call it has always been, to the bit.
  const wanted = interpretWants(request.track, style, biasFor(spell, style), {
    log: typeof console !== 'undefined' && !leadOnly && !fromLibrary ? (line: string) => console.log(line) : null,
  });
  const invalidPart = wanted.notes.find(n => ['figures.figure', 'figures.texture', 'ambience', 'presence', 'tone'].includes(n.block) && n.state !== 'applied');
  if (invalidPart) throw new Error(`recipe ${invalidPart.block}: ${invalidPart.say}`);
  // **The post-selection admission** (the September review's first two
  // contract faults, rechecked by the review of 10-03): a recipe's
  // `forbids` and an explicit `tone` are read where the dice draw, and a place
  // then swaps a lane's sound after every die — the held layer, the bass, the
  // stroke on a line, the backbeat of a broken kit, the place's own drums. One
  // check sees the voice that would actually play and what the request
  // requires of it: a voice that carries a forbidden family or role, or that
  // lacks the controls an explicitly requested tone needs, is not swapped in —
  // the lane keeps the voice the dice drew, which the interpreter admitted —
  // and the refusal is written on the plan (`admission`). With no recipe, or
  // one that forbids nothing and asks no tone, nothing is read and nothing is
  // written.
  const forbidden = new Set(recipe?.forbids ?? []);
  const explicitTone: Record<string, string> = { ...(request.pin?.request.tone ?? {}), ...wanted.tone } as Record<string, string>;
  const admission: Array<{ at: string; lane: string; voice: string; kept: string | null; why: string }> = [];
  const inadmissible = (voice: string): string | null => {
    const d = BY_NAME[voice];
    if (!d) return null;
    const hit = [d.family, ...(d.roles ?? [])].find((x) => forbidden.has(x as string));
    if (hit) return `the recipe forbids ${hit}`;
    for (const role of d.roles ?? []) {
      const character = explicitTone[role];
      const profile = character ? charactersOf(style)?.tone[role]?.[character] : undefined;
      if (profile && !profile.requires.every((k) => (d.noteControls ?? []).includes(k)))
        return `the recipe's ${role} tone '${character}' needs ${profile.requires.join(', ')}, which ${voice} does not declare`;
    }
    return null;
  };
  const passes = (at: string, lane: string, voice: string, kept: string | null): boolean => {
    if (!forbidden.size && !Object.keys(explicitTone).length) return true;
    const why = inadmissible(voice);
    if (why) admission.push({ at, lane, voice, kept, why });
    return !why;
  };
  const bias = wanted.bias;
  // **The spell as it plays** (round root-hold-form): the dice read `bias.spell`, Root held past the top of the clean sub
  // where it climbs (`biasFor`); the sound Root moves reads Root as the link has it: the knobs (`seasoningOf`), the low
  // end's lift and tone the place rows lean by Root, the bass drive's row and lean, the ensemble's sub, the scale
  const PLAYED = playedSpell(bias);
  const RANGE = bias.ranges;
  const CAT = style.catalogue;
  /** the style's hand grammar (`src/hand-phrase.ts`); house-v1 has none */
  const HAND_ROW = (style as Style & { handPhrases?: HandPhrases }).handPhrases ?? null;
  const FIG = style.figures;
  const CORPUS = style.corpus;

  // The preset decides the room; the seed decides the record inside it. Its
  // params are resolved into `S` — this plan's own frozen settings value — and
  // stored on the track as `paramOverrides`, so the deck, the player and the
  // renderer resolve the same room again when they come to make the sound.
  //
  // Planning used to *write* to the live table every voice imported and put
  // back what it found at the end, because a plan worked out while a set played
  // would otherwise change rooms under the deck that was sounding — which is
  // how a growl theme's kick arrived on a sub deck. Since round C there is no
  // table to write to: `S` belongs to this call and to nothing else, so a plan
  // is pure by construction rather than by a save and a restore.
  const pre = resolveRoom(style, preset, dice('preset'), bias);
  // The room's own answers, with a tool's hand over them where one is given.
  // Absent — which is every playing path — this is the room's object itself.
  const shape = timbres ? { ...(pre.shape || {}), ...timbres } : pre.shape || {};
  const S = resolveSettings({ base: style.base, room: pre.params });

  // --- the dice ---------------------------------------------------------
  const dTempo = dice('tempo');
  const dKey = dice('key');
  const dVoice = dice('voicing');
  const dPartner = dice('partner');
  const dWet = dice('wet');
  const dPiano = dice('pianorole');
  const dMel = dice('melody');
  const dBass = dice('bass');
  const dStab = dice('stab');
  const dHat = dice('hat');
  const dArr = dice('arrangement');
  const dFx = dice('fx');
  const dDense = dice('density');

  // MEASURED: set 1 sits at 122 BPM, two of three sets run near 103. Fix the
  // tempo for the whole piece — within a track the reference drifts < 0.3 BPM.
  const { slow, bpm: roomBpm } = rollTempo(dTempo, S.tempo, RANGE);
  // What the spell derived, if this strategy reads it. `null` is the record.
  const DERIVED = derivedFor(style, bias);
  // Round GA6: the tables read by place (`src/styles/deep-house-places.ts`).
  const placesOn = switchOn(style, 'placeTables');
  // The tables themselves are the style's (`style.places`), never imported here.
  const PLACED = ((style as Style & { places?: StylePlaces }).places ?? {}) as StylePlaces;
  const SOUNDS = PLACED.sounds ?? {};
  // **The theme's zone** (PLAN-ZONES §3.2), read once beside `derive()`: inside one every lane plays the zone's, outside
  // every lane reads today's nearest less every zone's entries. One read for every lane (`readPlace`), and what each
  // read is written to the plan's trace (`placeReadsOf`), outside the hashed program.
  const ZONE = placesOn ? zoneOf(PLACED, bias.spell) : null;
  const placeTrace: PlaceRead[] = [];
  // `at` is the tempo the legacy tables are addressed at (`placeBpm`, the theme's address: its own tempo, or a free
  // theme's drawn one, never its nominal 60; read only once it is set below); inside a zone no read is by tempo,
  // and the zone itself is the spell's (its tempo band on derive()'s centre), never this
  // (a sound table, the low end's tone and drive, is read at the spell as it plays: `PLAYED`)
  const placeAt = <K extends PlaceLane>(lane: K, at: number = placeBpm, spell: Spell = bias.spell) => readPlace(PLACED, lane, spell, at, ZONE, placeTrace);
  // what this theme offers a technique's needs (`src/needs.ts`); the drums' place is read only where a need asks for it
  const needsCtx: NeedsContext = { derived: DERIVED, get kitRow() { return !!(placesOn && placeAt('drums')?.kit); } };
  const kit = DERIVED ? DERIVED.kit : FOUR_FLOOR;
  // The room drew a tempo out of its own measured window; the derived family
  // says which band of tempi this theme belongs in, and `tempoInFamily` carries
  // the one into the other at the same position. At the house family the two
  // bands are the same pair of numbers and this is `room` to the bit.
  //
  // A set forces the tempo (`forceBpm`), and `src/set-plan.ts` has already
  // mapped it for the whole set before it gets here — one grid for a set is the
  // thing `makeSetClock` exists for, so the mapping happens once, where the set
  // draws, and never twice.
  // (the second clock and the tables' tempo, `themeClockOf`)
  const { drawnBpm, freeClock, bpm, placeBpm } = themeClockOf(style, bias, DERIVED, ZONE, () => roomBpm, { bpm: forceBpm, clock: forceClock, placeBpm: forcePlaceBpm });
  const beat = 60 / bpm;
  const barSeconds = beat * 4;
  const swing = S.swing;

  const keyRoot = forceRoot == null ? dKey.pickWeighted(CAT.keyRoots, pickerFor(bias, 'keyRoots', CAT.keyRoots.length)) : ((forceRoot % 12) + 12) % 12;
  // MEASURED: minor 80% of the time; the remainder reads as dorian.
  const keyScale = forceScale || (dKey.chance(S.key.minorChance) ? 'minor' : 'dorian');
  // **A place's own mode** (PLAN-AMBIENT Phase 6, `HarmonyEntry.scales`): where the nearest harmony entry draws one, the
  // mode is drawn off a stream of its own after the key die, leaned by the entry's birds, and the theme plays the seven
  // notes the key die (or the set's walk) gave it from that mode's tonic, so a set's keys hand over as they did (A minor's
  // notes, drawn phrygian, are E phrygian). Everywhere else the key is the die's, to the bit, and so is a library turn's
  // (`recipe`): its row's harmony was written in minor or dorian. **A harmony entry that draws its own mode is its
  // journey's** (the review of ambient-psy): it plays only where the journey's table lays one, so its region is inside
  // the journey's — `HARMONY` lists fewer places than `JOURNEY`, and 10 of 20000 drumless spells (HELD_DRONE's
  // neighbourhood, 0.51 from 27191) had heard phrygian's i-bII with no journey; there they play the house's walk.
  const journeyHere = placesOn && !recipe ? !!placeAt('journey')?.technique : false;
  const harmonyAt = placesOn ? placeAt('harmony') : null;
  const harmonyPlays = harmonyAt && (!harmonyAt.scales || journeyHere) ? harmonyAt : null;
  const modeRow = !recipe ? harmonyPlays : null;
  const placeMode = modeRow?.scales
    ? dice('mode-place').weighted(Object.entries(modeRow.scales).map(([v, w]) => ({ v, w: w * leanFactor(modeRow.leans, `scale:${v}`, bias.spell) })))
    : null;
  const scaleName = placeMode ?? keyScale;
  const rootPc = placeMode ? rootOnWheel(wheelRoot(keyRoot, keyScale), placeMode) : keyRoot;
  const scale = SCALES[scaleName];
  const chordRoot = 48 + rootPc;

  // How much is allowed to happen at once. Most seeds are minimal; a few are
  // busier. This is the die that keeps the record deep house rather than
  // something with a note on every sixteenth.
  const D = S.density;
  // The word is the style's — `catalogue.densities` — and every per-density
  // table below is keyed by it, so it is read as one of their keys.
  const density = (shape.density ||
    dDense.weighted(scaleWeighted(CAT.densities, bias, 'densities'))) as keyof typeof D.bassNotes;
  // **A room that writes no sixteenths takes them where the density die asks
  // for more** (round EQ-3, `notes/rounds/eq-3.md`; a style's `sixteenthsLean`,
  // house-v2's only). Over seeds 1-40, three themes each, 102 of the house's
  // 168 mains outside a drone in front went eight bars or more with no high
  // bed under the offbeat hat, and 75 of them were the growl room playing no
  // sixteenth lane at all: its measured minute had none (`shape.sixteenths:
  // false`, its shaker written off). Where the die rolled one of the lean's densities the
  // room's "no" stands aside and the lane plays as it does in a room that
  // never said it: the same draw, the same figure, its own gates (a drone in
  // front still holds it off) -- at `underHatDb` under the room's offbeat hat
  // (the reference sets' sixteenth layer, `notes/analysis/REPORT.md` rule 6).
  // A minimal die keeps the room as it was measured.
  const LEAN = (style as Style & { sixteenthsLean?: { densities: readonly string[]; underHatDb: number } }).sixteenthsLean;
  const leanSixteenths = !!LEAN && shape.sixteenths === false && LEAN.densities.includes(density);
  const shakerBaseDb = (style.base.levels as Record<string, number>).shaker;
  const leanLevels = leanSixteenths && Number.isFinite(shakerBaseDb) && (S.levels as Record<string, number>).shaker <= ROOM_OFF_DB
    ? { shaker: shakerBaseDb } : null;
  const leanGain = leanSixteenths
    ? dbToGain((S.levels as Record<string, number>).hatClosed + LEAN!.underHatDb - (leanLevels ? leanLevels.shaker : (S.levels as Record<string, number>).shaker))
    : 1;
  // **The room's levels as the theme plays them**: `S` with the lean's shaker over it. The lean writes its level into
  // the theme's room (`paramOverrides.levels`, below), not into `S`, so every pass that sets a note's gain against its
  // lane's level reads this and never `S.levels`: a gain struck against the room's "off" (−60) while the lane plays at
  // the lean's level stands some 50 dB over its lane (10-13: seed 11 at Zephyr, a growl room at a busy die, its
  // shaker at +50.5 dB over its −9.5 and the limiter taking everything else under it: "I only hear hat").
  const roomLevels: Readonly<Record<string, number>> = Object.freeze({ ...(S.levels as Record<string, number>), ...(leanLevels ?? {}) });
  const maxBassNotes = D.bassNotes[density];
  const maxStabs = D.maxStabs[density];
  const fxEveryBars = D.fxEveryBars[density];

  const voicingStyle = shape.voicingStyle || dVoice.pickWeighted(CAT.voicingStyles, pickerFor(bias, 'voicingStyles', CAT.voicingStyles.length));
  // (round tide-space) where the drums play, the palette's own reverb and delay multipliers are folded into Tide's
  // wash (`tideWashOf`, on the returns; `paletteAt`): near the house they colour it as they drew, toward either end of
  // Tide the bird owns it; the palette keeps its riser, impact and sweep. A drumless place keeps the palette it drew;
  // its rows set its room by Tide.
  const fxDrawn = dFx.pickWeighted(CAT.fxPalettes, pickerFor(bias, 'fxPalettes', CAT.fxPalettes.length));
  const fx = bias.derived.drumsOn ? { ...fxDrawn, reverb: paletteAt(bias.spell.tide, fxDrawn.reverb), delay: paletteAt(bias.spell.tide, fxDrawn.delay) } : fxDrawn;

  // --- who is holding the chord and who is playing the figure -----------
  //
  // One die picks the theme's *lead* family; whether that family leads from
  // the sustained role or the rhythmic one is a property of the family, and a
  // second die fills the other role when two layers play. So a theme can be
  // strings holding under an electric piano, a piano over strings, a piano
  // alone with the drums and the bass, or — most often, under minimalism —
  // one layer and silence where the other would be.
  const TB = S.timbre;
  // A strategy may lean its widened harmonic lists by `hold` under a density
  // it names (`catalogue.holdLean`, house-v2 since the music review of 09-19):
  // a newcomer's weight is scaled by one minus its declared hold, so a voice
  // that is still sounding at the bar line is drawn less often into a sparse
  // room, where the record's own struck voices carried the groove, and a
  // struck one is left almost where rule 2 opened it. The incumbents — the
  // record's own instruments — are never leaned, and a style with no such
  // block, which is the record, hands every list through untouched.
  const lean = holdLeanFor(CAT, density);
  // The draw as the palette has it, and the texture and scene read off it.
  // (the palette's ceiling, `catalogue.leadMost`: from its tempo up, no lead colour over its share of the draw)
  const leadMost = CAT.leadMost && bpm >= CAT.leadMost.leastBpm ? CAT.leadMost.share : null;
  const drawn = { lead: shape.leadTimbre || leadTimbreFor(style, seed, bias, lean('leadTimbres'), leadMost), pad: '', stab: '' };
  const leadSustained = CAT.sustainedLeads.includes(drawn.lead);
  drawn.pad = shape.padTimbre || (leadSustained ? drawn.lead : drawTimbre(dPartner, style, CAT.padPartners, bias, 'padPartners', lean('padPartners')));
  drawn.stab = shape.stabTimbre || (leadSustained ? drawTimbre(dPartner, style, CAT.stabPartners, bias, 'stabPartners', lean('stabPartners')) : drawn.lead);
  // **A lane's sound by place** (GA6, the kitchen's voices): the nearest
  // place's held or struck layer swapped for the timbre its sound word
  // resolves to, after every die above has been rolled, so no stream moves.
  // Where the lead is the layer swapped (a held lead is the pad, a struck one
  // the stab), the lead is the swapped timbre too, and it is a pin from here
  // on, as a shape's own timbre is.
  const laneSound = placesOn ? placeAt('laneSound') : null;
  const placedTimbre = laneSound ? SOUNDS[laneSound.sound] ?? null : null;
  const placed = { lead: false, pad: false, stab: false };
  // (a place's sound in its `share` of themes, off a stream of its own; absent, every theme)
  const soundTaken = !!laneSound && (laneSound.share === undefined || laneSound.share >= 1 || dice('place-sound').chance(laneSound.share));
  if (laneSound && placedTimbre && soundTaken && passes('lane sound', laneSound.lane, placedTimbre, drawn[laneSound.lane] || null)) {
    placed[laneSound.lane] = true;
    drawn[laneSound.lane] = placedTimbre;
    if ((laneSound.lane === 'pad') === leadSustained) { drawn.lead = placedTimbre; placed.lead = true; }
  }
  // **The place's own voices** (round bigbeat-grit-voices, `src/place-voices.ts`, `recipes/arrangement/place-voices.json`):
  // where the nearest place's lane-sound entry names a row, the held and the struck lane take the scene, family and letter
  // the birds draw from it, in the place of the lane's sound above and pinned as it is; off a stream of its own, after
  // every die above. The bass and the seam gesture are the plan's last pass (`ownVoicesPass`, below). Under the
  // private `voices=house` (the way back) nothing reads.
  const OWN = placesOn && laneSound?.voices && ownVoicesAsked() ? drawOwnVoices(laneSound.voices, bias.spell, seed, PLAYED) : null;
  if (OWN) for (const lane of ['pad', 'stab'] as const) {
    const v = OWN.lanes[lane]?.v;
    if (!v) continue;
    if (!TIMBRES[v] || (lane === 'pad' ? shape.padTimbre : shape.stabTimbre) || !passes('own voice', lane, v, drawn[lane] || null)) { delete OWN.lanes[lane]; continue; }
    placed[lane] = true;
    drawn[lane] = v;
    if ((lane === 'pad') === leadSustained) { drawn.lead = v; placed.lead = true; }
  }
  // **The hook** (round trance-1, `src/hook.ts`): where the hook table (or the house's leak) plays the gate or the riff,
  // the figure lane is the struck, gritty supersaw's and plays the hook alone — the stab swapped after every die above,
  // as a lane's sound is, and the lead with it where the lead is the struck layer. The composer's own themes, and a
  // library turn whose row leaves the figure free (a bass row, a build's drums); a row's own figure, a pin and a shape's
  // own stab play as drawn.
  // (a recipe's forbids and explicit tone are asked first, as of a lane's sound: a refused voice is no hook)
  // (its needs are its row's, `hook.json`: the drums on, the four-floor kit; `needsMet`, the one reader of every technique's)
  // (the voice is the row's: the row the place reads asked first, and past reach 0 a zone away that plays another row asked too)
  const HOOK = placesOn && DERIVED && (!recipe || !wanted.struckFigures.length) && !request.pin && !shape.stabTimbre ? (() => {
    const admits = (row: HookRow | null): row is HookRow => !!row && !!TIMBRES[row.voice] && passes('hook', 'stab', row.voice, drawn.stab || null);
    const read = hookRowOf(placeAt('hook')?.technique?.row);
    // (a riff the trance corner called for has had its kicks on all four beats read off the plan, `fourFloor`: the kit's
    // derived family need not be the four-floor one)
    const needs = (r: HookRow) => (hookForced ? r.needs?.filter((n) => n !== 'four-floor') : r.needs);
    if (!admits(read) || !needsMet(needs(read), needsCtx)) return null;
    // (the lane read by the one reader, its house zone the hook row's: the reach dial widens every entry's zone,
    // `src/place-zone.ts`; inside a zone the zone's own entry alone)
    const h = planHook({ seed, spell: bias.spell, scale, read: techniqueAt(PLACED, 'hook', bias.spell, placeBpm, ZONE, reach ?? 0, placeTrace, HOOK_HOUSE), force: !!hookForced });
    return h && (h.row === read || (admits(h.row) && needsMet(needs(h.row), needsCtx))) ? h : null;
  })() : null;
  if (HOOK) {
    drawn.stab = HOOK.row.voice;
    placed.stab = true;
    if (!leadSustained) { drawn.lead = HOOK.row.voice; placed.lead = true; }
  }
  // **The support by place** (round DNB-3, `SupportEntry` in places.ts): what
  // the voices beside the drums and the bass may do where the nearest place
  // says. The held layer's timbre is drawn from the place's beds off a stream
  // of its own, after every die above, as the lane's sound is; a held lead is
  // the held layer, so it is the drawn bed too.
  const supportRow = placesOn ? placeAt('support') : null;
  // **The techniques by place, read by one reader** (engine-data, 10-28; `src/technique.ts`): the technique lanes in
  // their entries' priority order; a technique that lays the theme's whole foreground in place of the lanes it silences
  // (the conversation, the sea), or that is the theme's whole character (the journey), is admitted only where no earlier
  // one has taken the **one foreground** (the ambient-waves review, 10-18), so a spell between two such places plays the
  // first one's program exactly (each place is the nearest of its own table, and the tables disagree near their edges:
  // where WAVES is nearest in the sea's and BELLS in the conversation's, the two had stacked and the cast budget cut the
  // sea to pieces; there BELLS plays). Its needs are `needsMet`'s (`no-kit` at BELLS and WAVES: no drums play, so
  // neither ever meets a kit), its share its zone's (whole, for these; the dial widens it past reach 0). The composer's
  // own themes only (`!recipe`): a library turn or a pin plays its row as drawn. The ensemble is read in `compose` (it is
  // the whole theme's request) and the hook on the figure lane (above), by the same reader.
  const techniques = new Map<TechniqueLane, { entry: TechniqueEntry; technique: TechniqueBlock }>();
  const foreground: string[] = [];
  if (placesOn && !recipe) for (const lane of techniqueOrder(PLACED)) {
    if (!laneForeground(PLACED, lane) || foreground.length) continue;
    const drawn = drawTechnique(techniqueAt(PLACED, lane, bias.spell, placeBpm, ZONE, reach ?? 0, placeTrace), seed, lane);
    if (!drawn || !needsMet(drawn.technique.needs, needsCtx)) continue;
    // (its row must exist: a planner with no row lays nothing and takes no foreground)
    const rowOk = lane === 'conversation' ? !!conversationRowOf(drawn.technique.row) : lane === 'journey' ? !!journeyRowOf(drawn.technique.row) : lane === 'sea' ? !!surfRowOf(drawn.technique.row) : false;
    if (!rowOk) continue;
    techniques.set(lane, drawn);
    foreground.push(lane);
  }
  // **Struck voices in conversation by place** (PLAN-AMBIENT Phase 1, `src/slow-conversation.ts`): where the place lays
  // one, the lanes it replaces are held off below and its strikes are laid after the swells.
  const convAt = techniques.get('conversation')?.technique ?? null;
  const convRow = convAt ? conversationRowOf(convAt.row) : null;
  const convEntry = techniques.get('conversation')?.entry ?? null;
  const convPlace = convEntry ? convEntry.place : null;
  // **The conversation's own bed** (ambient-bowls, `ConversationEntry.conversation.bed`): where its entry names one, the
  // held layer is drawn among those timbres off a stream of its own, in place of the lane's sound and the palette's
  // partner (BOWLS: strings and the swell, no synth under the bowls), and the held lead with it, as the support's bed is
  // ...and the wash over it (round 2: Tide's lean on the bed; at its low end the bowls alone, the pad held off)
  const convWash = convRow && convEntry ? washOf(convRow, bias.spell,
    Object.fromEntries(BIRDS.map((b) => [b, (convEntry.centre ?? ZONE?.centre ?? convEntry.place.birds)[b] ?? HOUSE[b]])), ZONE ? zoneBands(ZONE) : undefined) : null;
  const convBed = convAt?.bed && !convWash?.off ? Object.entries(convAt.bed).filter(([t, w]) => w > 0 && TIMBRES[t]).map(([v, w]) => ({ v, w })) : [];
  if (convBed.length && !shape.padTimbre) {
    const bedTimbre = new Rng(`${seed}::conversation:bed`).weighted(convBed);
    drawn.pad = bedTimbre;
    placed.pad = true;
    if (leadSustained && !shape.leadTimbre) { drawn.lead = bedTimbre; placed.lead = true; }
  }
  // **One long journey by place** (PLAN-AMBIENT Phase 6, `src/journey.ts`): its own form and its treatments play in
  // place of the tables' wherever it plays; laid after everything else (below). It holds no lane off, but it is the
  // theme's whole character, so it stands second in the one foreground, ahead of the sea.
  const journeyAt = techniques.get('journey')?.entry ?? null;
  const journeyRow = journeyAt?.technique ? journeyRowOf(journeyAt.technique.row) : null;
  // **The sea** (PLAN-AMBIENT Phase 4, `src/surf.ts`): where the place lays one, the lanes it replaces are held off
  // below, the progression's chords move at its sets' lines and its waves are laid with the conversation. It needs no
  // kit and no keys' harmony (its entry's `needs`: `no-kit`).
  const seaEntry = techniques.get('sea')?.entry ?? null;
  const seaAt = seaEntry?.technique ?? null;
  const seaRow = seaAt ? surfRowOf(seaAt.row) : null;
  const seaPlace = seaRow ? seaEntry!.place : null;
  const ONE_BED = !!supportRow?.oneBed;
  if ((supportRow?.bed || supportRow?.bedRule) && !shape.padTimbre && !placed.pad) {
    const rule = supportRow.bedRule;
    const beds = rule
      ? [...new Set((CAT.padPartners as readonly { v: string }[]).map((o) => o.v))]
        .filter((t) => { const f = TIMBRES[t]; return !!f && !f.struck && (f.hold ?? 0) >= rule.holdLeast && (f.brightnessHz ?? Infinity) <= rule.brightMost; })
        .map((v) => ({ v, w: 1 }))
      : Object.entries(supportRow.bed!).filter(([t, w]) => w > 0 && TIMBRES[t]).map(([v, w]) => ({ v, w }));
    // **A rule's beds are the partners' timbres, and a partner the list holds at
    // weight nought is not drawn by it** (the deep review of 10-08, B6): the
    // rule took the list's names and not its weights, so a reserved partner —
    // weight nought, rejected by ear — played the bed in 17 of 120 themes at
    // the liquid place. Drawn as before, and a draw that lands on one is drawn
    // again off a stream of its own among the rest, so no other theme moves.
    const weighed = new Set((CAT.padPartners as readonly { v: string; w: number }[]).filter((o) => o.w > 0).map((o) => o.v));
    const drawnBed = beds.length ? dice('bed-place').weighted(beds) : null;
    const others = rule && drawnBed && !weighed.has(drawnBed) ? beds.filter((b) => weighed.has(b.v)) : null;
    const bedTimbre = others ? (others.length ? dice('bed-place:again').weighted(others) : null) : drawnBed;
    if (bedTimbre && passes('bed by place', 'pad', bedTimbre, drawn.pad || null)) {
      drawn.pad = bedTimbre;
      placed.pad = true;
      if (leadSustained && !shape.leadTimbre) { drawn.lead = bedTimbre; placed.lead = true; }
    }
  }

  // Explicit recipes retain their interpretation and replay. With no recipe,
  // the style can choose musical parts for these same players. No preview
  // recipe, source chunk, render tool or library lookup participates here.
  // Component assembly is opt-in. Complete arrangements and accepted motif
  // comparisons retain their interpretation; pins reserve their role first.
  //
  // **A row that asks for no part leaves the parts to the composer** (round
  // GA2): a track row whose wants only lean the dice — the rooms' casts, the two
  // mined whole themes — has no arrangement of its own to retain, so the
  // ordinary families are drawn under its leaned bias as under any other. Only
  // a row that writes a part (a rhythm cell, a figure, a texture, a tone, a
  // presence, an ambience, a held or moving bass, a pedal) keeps the theme to
  // itself. A style with no composition policy (house-v1) composes nothing
  // either way.
  // A place's conversation is the theme's composition (PLAN-AMBIENT Phase 1): no family of the style's parts is drawn
  // there, so nothing asks a lane it holds off; elsewhere the support's own withholding, as before.
  const withheldFamilies = [...(supportRow?.withhold ?? []),
    ...(convRow || seaRow ? ((style as Style & { composition?: CompositionPolicy }).composition?.families ?? []).map((f) => f.id) : []),
    // under the hook (trance-1) the figure is the hook's: no family that writes a struck figure is drawn
    ...(HOOK ? ((style as Style & { composition?: CompositionPolicy }).composition?.families ?? [])
      .filter((f) => f.variants.some((v) => !!(v.request as { struckFigures?: unknown[] } | undefined)?.struckFigures?.length)).map((f) => f.id) : [])];
  const writesParts = wanted.rhythm.length > 0 || !!wanted.bassMotif || wanted.heldBass || wanted.struckFigures.length > 0
    || !!wanted.texture || wanted.pedalHarmony || Object.keys(wanted.tone).length > 0
    || Object.keys(wanted.ambience).length > 0 || Object.keys(wanted.presence).length > 0;
  const composition = request.pin || ((!recipe || wanted.identity || !writesParts) && !forceMotif && !request.motif)
    ? composeParts(style, seed, bias, density, bpm, request.pin ?? undefined,
      { bedHold: TIMBRES[drawn.pad]?.hold ?? 0, leadHolds: leadSustained, bedStruck: TIMBRES[drawn.pad]?.struck },
      withheldFamilies.length ? new Set(withheldFamilies) : undefined) : null;
  // A track row's own cells answer the lanes' withdrawal as a part's do (`rowCellsAt`, 10-13: the afro-house
  // row's bongo): a hand cell leaves on a fast four-floor or over a continuous bed, its shaker cell plays on.
  // The bed is the one that sounds: a row whose request holds every sustained lane off (`forbids: ['sustained']`)
  // has the pad drawn and never played, and a bed that never plays sends no hand away (10-28).
  const bedSounds = style.lanes.some((l) => l.role === 'sustained' && (!l.gate || !wanted.silent.includes(l.gate)));
  const rowRhythm = composition ? wanted.rhythm
    : rowCellsAt(wanted.rhythm, style.lanes, bpm, bias.spell as unknown as Record<string, number>, { kit: bias.derived.kit, bed: bedSounds ? TIMBRES[drawn.pad] : undefined });
  const parts = composition?.parts ?? (rowRhythm === wanted.rhythm ? wanted : { ...wanted, rhythm: [...rowRhythm] });
  // **One foreground** (composition.ts): with the drone in front, the lanes
  // and the timbre dice withdraw the real-world class too, each at its pace.
  const sceneAt: SceneContext | null = composition?.trace.scene === 'drone-forward'
    ? { policy: (style as Style & { composition: CompositionPolicy }).composition.scene!, bpm, drumsOn: bias.derived.drumsOn, characters: charactersOf(style),
      ...(composition.trace.floor ? { floor: true } : {}) }
    : null;

  // The mined masks, each off a stream of its own, drawn here so the scene can
  // ask a lane's pace before the timbre dice are settled; nothing else reads
  // these streams, so drawing them earlier moves no number.
  // A row's rates lean the two masks (round GA2, `wanted.masks`); with none the
  // draw is the one it always was.
  const maskRate = (w?: RateWindow) => w && ((perBar: number) => maskLean(w, perBar));
  const stabTemplate = shape.stabMask ? { m: shape.stabMask, c: 1 } : P.pickStabMask(dStab, CORPUS, maskRate(wanted.masks?.stabs));
  const drawnHats = shape.hatMask ? { m: shape.hatMask, c: 1 } : P.pickHatMask(dHat, CORPUS, maskRate(wanted.masks?.hats));
  // On the floor under a drone (round GA7) the hats play the figure the floor
  // names (`Lane.floor.mask`) in place of the mined one, drawn all the same so
  // no stream moves: a mined mask whose hits fall between the offbeats leaves
  // the hat lane silent, and the floor's hats are what keep the time.
  const floorHats = !shape.hatMask && sceneAt?.floor
    ? style.lanes.find((l) => l.figure === 'hatMask' && l.floor?.mask)?.floor?.mask : undefined;
  const hatTemplate = floorHats ? { m: floorHats, c: 1 } : drawnHats;
  // The sixteenth lane's own figure, where a style gives that lane a table of
  // its own (round K6). Off `<seed>::sixteenth`, a stream nothing else reads, so
  // a style that has no such table draws nothing at all and the record's own
  // streams are where they were.
  const sixteenthTemplate = CAT.sixteenthMasks && CAT.sixteenthMasks.length
    ? P.pickSixteenthMask(dice('sixteenth'), CAT.sixteenthMasks)
    : null;
  const stepSeconds = 15 / bpm;
  /** A mined figure as a pace: its hits' median gap, and how many steps a hit is held. */
  const maskPace = (mask: string | undefined, held: number) =>
    ({ gap: mask ? medianGapSteps(P.maskSteps(mask), mask.length) * stepSeconds : Infinity, ring: held * stepSeconds });
  // The keys lane plays the stab mask, each hit held for the stab's own length
  // (`stabsFromMask`: one, two or four steps, two the median).
  const keysPace = maskPace(stabTemplate.m, 2);
  // The drone lane strikes at most once a chord, and holds it for the bar.
  const padPace = { gap: 16 * stepSeconds, ring: 16 * stepSeconds };
  const strikes = (timbre: string, pace: { gap: number; ring: number }) =>
    !!sceneAt && !!TIMBRES[timbre] && realWorld({ struck: TIMBRES[timbre].struck, pitched: true, hold: TIMBRES[timbre].hold, ...pace }, sceneAt);
  // The timbre dice under the drone in front: a timbre the scene admits is the
  // one drawn; one it withdraws is drawn again off the same stream with the
  // withdrawn candidates at nought — the lead within its own role, so the
  // layer it plays is the layer it played.
  const admitted = (pace: { gap: number; ring: number }, role?: boolean) => <T extends { v: string }>(list: T[]): T[] =>
    list.filter((e) => !strikes(e.v, pace) && (role === undefined || CAT.sustainedLeads.includes(e.v) === role));
  const leadPace = leadSustained ? padPace : keysPace;
  // **Timbres from far-apart scenes don't share a track** (`catalogue.apart`,
  // his ear 10-13): where the draw — the scene's included — lands on a front
  // timbre a row names over a bed it names, it is drawn again off the same
  // stream with the row's front timbres at nought: the struck lead against the
  // drawn bed (a struck lead's bed is the bed it was drawn with), the stab
  // against the bed the theme holds. Every other draw is the draw it was, to
  // the stream. A pin (a shape's, a place's) keeps its timbre; a style with no
  // block, which is house-v1, draws as it did.
  const APART: ReadonlyArray<{ front: readonly string[]; beds: readonly string[]; db?: number; bedMostDb?: number; frontMostDb?: number }> = CAT.apart ?? [];
  const apart = (front: string, bed: string) => APART.some((r) => r.front.includes(front) && r.beds.includes(bed));
  const besides = (bed: string) => <T extends { v: string }>(list: T[]): T[] => list.filter((e) => !apart(e.v, bed));
  const leadDrawn = shape.leadTimbre || placed.lead || !strikes(drawn.lead, leadPace) ? drawn.lead
    : leadTimbreFor(style, seed, bias, (list) => admitted(leadPace, leadSustained)(lean('leadTimbres')(list)), leadMost);
  // The bed a lead plays over: the lead itself where it holds, else the drawn partner as the scene admits it (off a
  // fresh `partner` stream, so asking twice is the same answer). A struck lead's bed does not depend on the lead, so
  // the far-apart question asks it of the bed that plays.
  const padOf = (lead: string) => shape.padTimbre || placed.pad ? drawn.pad : leadSustained ? lead : !strikes(drawn.pad, padPace) ? drawn.pad
    : drawTimbre(dice('partner'), style, CAT.padPartners, bias, 'padPartners', (l) => admitted(padPace)(lean('padPartners')(l)));
  const struckBed = leadSustained ? '' : padOf(leadDrawn);
  const leadTimbre = shape.leadTimbre || placed.lead || leadSustained || !apart(leadDrawn, struckBed) ? leadDrawn
    : leadTimbreFor(style, seed, bias, (list) => besides(struckBed)(admitted(leadPace, leadSustained)(lean('leadTimbres')(list))), leadMost);
  if (leadOnly) return leadTimbre;
  const padTimbre = padOf(leadTimbre);
  const stabDrawn = shape.stabTimbre || placed.stab ? drawn.stab : !leadSustained ? leadTimbre : !strikes(drawn.stab, keysPace) ? drawn.stab
    : drawTimbre(dice('partner'), style, CAT.stabPartners, bias, 'stabPartners', (l) => admitted(keysPace)(lean('stabPartners')(l)));
  const stabTimbre = shape.stabTimbre || placed.stab || !leadSustained || !apart(stabDrawn, padTimbre) ? stabDrawn
    : drawTimbre(dice('partner'), style, CAT.stabPartners, bias, 'stabPartners', (l) => besides(padTimbre)(admitted(keysPace)(lean('stabPartners')(l))));
  // A redrawn front plays the figure that was written for the one it replaced; a held one at the row's `db`
  // (`apart`, below): the reed's figure is a sixteenth-long strike its 45 ms attack never fully opened, and a held
  // voice drawn in its place opens on every one of them. A struck one decays from its strike and stands at or under
  // the reed already (the FM glass 3.3 dB under it, the vibes 0.7, the FM EP 0.2, at the same notes), so it keeps
  // its own level.
  const redrawnFrom = stabTimbre !== stabDrawn ? stabDrawn : !leadSustained && leadTimbre !== leadDrawn ? leadDrawn : null;
  const redrawnDb = redrawnFrom && TIMBRES[stabTimbre] && !TIMBRES[stabTimbre].struck ? APART.find((r) => r.front.includes(redrawnFrom))?.db ?? 0 : 0;
  // The lanes that put their candidates to the scene's question, each at its
  // own mined figure's pace; a lane whose figure is not known here is taken at
  // the grid's (no gap at all), so only the tempo band can admit it.
  const lanePace = (lane: Lane) => lane.figure === 'sixteenthMask' ? maskPace(sixteenthTemplate?.m, 0)
    : lane.figure === 'hatMask' ? maskPace(hatTemplate.m, 0) : lane.figure === 'stabMask' ? keysPace : { gap: 0, ring: 0 };
  // A lane's percussion families are hits with no pitch by what the family is;
  // a candidate that declares no facts of its own (the record's shaker) is
  // read as one.
  // **On the floor** (round GA7, `ScenePolicy.floor`): a lane the floor holds
  // off withdraws every candidate, so its gate is held off in the plan; a lane
  // that asks for a ring withdraws the candidates whose measured ring falls
  // short of it, where one of its live candidates reaches it (where none does,
  // the lane draws as it would). Off the floor no lane is asked.
  const ringMs = (style as { ringMs?: Readonly<Record<string, number>> }).ringMs ?? {};
  const floorRing = new Map<Lane, number | null>();
  const ringAsked = (lane: Lane): number | null => {
    if (!floorRing.has(lane)) {
      const from = lane.floor?.ringFrom, w = laneWeight(lane, bias), list = lane.voices || [];
      floorRing.set(lane, from !== undefined && list.some((e, i) => w(e, i) > 0 && (ringMs[String(e.v)] ?? 0) >= from) ? from : null);
    }
    return floorRing.get(lane)!;
  };
  const offFloor = (lane: Lane, voice: string): boolean => {
    if (!sceneAt?.floor || !lane.floor) return false;
    if (lane.floor.off) return true;
    const from = ringAsked(lane);
    return from !== null && (ringMs[voice] ?? 0) < from;
  };
  // A family withdrawn by tempo, kit and bed (`withdrawnAtTempo`: the hand
  // drums off the sixteenth lane on a fast four-floor and over a continuous
  // bed, 10-13) is withdrawn under any scene. The bed is the drawn pad's own
  // facts, as the composition read them.
  const laneTheme = { kit: bias.derived.kit, bed: TIMBRES[drawn.pad] };
  const byTempo = (lane: Lane, voice: string): boolean => withdrawnAtTempo(lane, bpm, bias.spell as unknown as Record<string, number>, laneTheme).has(familyOf(voice));
  const laneWithdrawn: LaneWithdrawal | undefined = sceneAt
    ? (lane, voice) => byTempo(lane, voice) || offFloor(lane, voice) || withdrawnFrom(lane, 'drone-forward').has(familyOf(voice))
      && realWorld({ struck: TIMBRES[voice]?.struck ?? true, pitched: TIMBRES[voice]?.family === 'harmonic',
        hold: TIMBRES[voice]?.hold ?? 0, ...lanePace(lane) }, sceneAt)
    : (lane, voice) => byTempo(lane, voice);
  /** What a lane's notes carry on the floor: its level and its knob settings; nothing off it. */
  const onFloor = (lane: Lane): { gain?: number; knobs?: Record<string, number> } =>
    sceneAt?.floor && lane.floor ? {
      ...(lane.floor.db ? { gain: dbToGain(lane.floor.db) } : {}),
      ...(lane.floor.knobs ? { knobs: { ...lane.floor.knobs } } : {}),
    } : {};
  // Which figures the theme's two harmonic timbres bring with them. Every one
  // of these was a comparison against an instrument's name until round F and
  // every one of them is a list in the style now (`figures` there carries the
  // measurement each was written from).
  const padUnderStab = FIG.padUnder.includes(stabTimbre);
  // A timbre that brings a figure of its own rather than playing the stab grid.
  const ownFigure = FIG.ownFigure.includes(stabTimbre);

  // "Strings with various FX levels": MEASURED as the strings family's own
  // spread across its 16 tracks — wetness -5.3 to +0.2 dB and width -5.8 to
  // -1.4 dB — rolled per theme and leaning wet.
  const SG = S.strings;
  const padWet = rollWet(dWet, SG.wetBase, SG.wetDb) * fx.reverb;
  const padDelay = 0.1 * fx.delay;
  const padSpread = Math.min(
    1,
    SG.spread * Math.pow(10, (SG.widthDb[0] + (SG.widthDb[1] - SG.widthDb[0]) * dWet.next() + 4.4) / 20)
  );
  const stabWet =
    rollWet(
      dWet,
      S.keys.wetBase[stabTimbre as keyof typeof S.keys.wetBase] ?? 0.26,
      S.keys.wetDb[stabTimbre as keyof typeof S.keys.wetDb] ?? [-3.5, -1.6]
    ) *
    fx.reverb;
  // A chance per timbre, and a timbre the style gives no row never rolls the
  // die: the `wet` stream's draw count is where it was.
  const tremoloChance = FIG.tremolo[stabTimbre];
  const tremolo = tremoloChance !== undefined && dWet.chance(tremoloChance);

  // The piano's two roles, and its room. Heavy ambient reverberation is the
  // deep house piano; the dry note is quiet and rolled wetter still.
  const PI = S.piano;
  const pianoRole = dPiano.chance(PI.arpChance) ? 'arp' : 'melody';
  const pianoHall = PI.wet[0] + (PI.wet[1] - PI.wet[0]) * Math.pow(dPiano.next(), 0.55);
  const pianoDelay = (PI.delayWet[0] + (PI.delayWet[1] - PI.delayWet[0]) * dPiano.next()) * fx.delay;

  // A development mode is a request about form, and the style says where its
  // form applies (a four-floor kit, today). Outside it — a pulled bird on a
  // shaped link — the theme falls back to the base form and says so in its
  // dice, rather than refusing every theme of the set.
  const refused = !!requestedForm && !permitted(requestedForm.when, bias, density, bpm);
  const form = refused ? null : requestedForm;
  const developed: Development = refused ? 'base' : development;
  const contourPolicy = developed === 'shaped' || developed === 'percussion' ? form!.shape! : null;
  // The percussion development is a request for form; its palette is a part
  // like any other, and a drone in front withdraws it at its pace (the brushed
  // sixteenths and the replies), leaving the shaped contour it rides on.
  const rhythmWithheld = developed === 'percussion' && !!sceneAt
    && asksRealWorld({ rhythm: { [form!.rhythm!.role]: form!.rhythm!.parts.flatMap(p => Object.values(p.cells).flat()) } }, sceneAt);
  const rhythmPolicy = developed === 'percussion' && !rhythmWithheld ? form!.rhythm! : null;
  const characters = charactersOf(style);
  const partOrigin = composition ? `ordinary/${composition.trace.version}` : recipe?.id;
  const partStream = composition ? 'composition' : 'recipe';
  const selectedRecipeFor = (role: string) => composition?.trace.recipes?.find(r=>r.roles.includes(role));
  const originFor = (role: string) => request.pin?.role === role ? request.pin.id : selectedRecipeFor(role)?.id ?? partOrigin;
  const streamFor = (role: string) => request.pin?.role === role ? `pin:${request.pin.id}` : partStream;

  const wantedBars = forceBars
    ? Math.max(16, Math.round(forceBars / 4) * 4)
    : Math.max(16, Math.round((minutes * 60) / barSeconds / 4) * 4);
  // **`drumsOn` false is a gate in the plan and not a filter on the events.**
  // The grammar's own keys for every percussion lane of this style — read off
  // the lane table by role, never by name — are held off phrase by phrase, so
  // the timeline says the layer is not playing, the machine view draws the lane
  // gated for nothing, the figure sources below are never asked for a bar, and
  // the duck at every kick is a list of nought points because there is no kick
  // to lay one at. The sections still turn over: an ambient piece has an intro,
  // a groove, a breakdown and an outro, and what is missing is the grid.
  // The gates this theme holds off: the percussion grid where the spell derived
  // no drums, and whatever a recipe's `forbids` closed. Both are the same
  // machinery — a lane switched off *in the plan*, phrase by phrase — and the
  // union of two empty lists is the empty list, which is the record.
  // ...and a lane the drone in front leaves with nothing to draw is held off
  // the same way: the sixteenth lane under a drone at a mask's pace.
  // ...and the lanes the place's support holds off by role (round DNB-3: the sixteenths at the fast broken places).
  // ...and the lanes a place's technique replaces (`silences`: the pad, the sub and the keys' figure at BELLS and at
  // WAVES), in the techniques' order, and the conversation's wash (its pad held off at Tide's low end).
  const heldByPlace = [...(supportRow?.holdOff ?? []), ...[...techniques.values()].flatMap((t) => t.technique.silences ?? []), ...(convWash?.off ? ['sustained'] : [])]
    .flatMap((role) => style.lanes.filter((l) => l.role === role && l.gate).map((l) => l.gate as string));
  const silentDerived = [...new Set([...(DERIVED && !DERIVED.drumsOn ? percussionGates(style.lanes) : []), ...silencedBy(style, bias, laneWithdrawn), ...heldByPlace])];
  const silent = wanted.silent.length
    ? [...new Set([...silentDerived, ...wanted.silent])]
    : silentDerived;
  // **Harmony by place** (round GA6, `placeTables`): the chord walk of the
  // place nearest the birds and the tempo, the house's own place competing —
  // so at the house the mined walk is what it was. A cycle is drawn off a
  // stream of its own; the progression's own stream is read as before.
  // (a mode's entry only where its journey plays: `harmonyPlays`, above)
  // ...or the conversation's own, where its entry names one (ambient-bowls: BOWLS's pedal), so it plays where it does
  const HARM = convRow && convAt?.harmony ? { id: convEntry!.id, place: convEntry!.place, ...convAt.harmony } : harmonyPlays;
  // ...and where a place lays a sea, the sea's own chords (its row's `harmony`, PLAN-AMBIENT Phase 4): a cycle the sets
  // of waves play one chord a set (below), drawn off the same stream, so the harmony is one line of the sea's entry
  const seaCycles = seaRow?.harmony?.cycles ?? null;
  // ...a cycle drawn in the place's own mode only where it says it fits (`Cycle.scales`): the colour chord is the mode's
  const fitting = HARM?.cycles ? HARM.cycles.filter((c) => !c.scales || c.scales.includes(scaleName)) : [];
  const cycle = seaCycles ? dice('harmony-place').weighted(seaCycles.map((c) => ({ v: c, w: c.w })))
    : fitting.length ? dice('harmony-place').weighted(fitting.map((c) => ({ v: c, w: c.w }))) : null;
  let progression = makeProgression(dice('prog'), chordRoot, scaleName, S, CORPUS, {
    // (a conversation's cycle of one degree is its pedal: round 2, the tonic held where the bowls' harmony draws no sway)
    pedal: parts.pedalHarmony || (!seaCycles && (!!HARM?.pedal || !!(convRow && convAt?.harmony && HARM?.id === convEntry?.id && cycle?.degrees.length === 1))),
    ...(cycle ? { degrees: cycle.degrees, loopBars: cycle.loop, changeEvery: cycle.every, ...(cycle.voicing ? { voicingStyle: cycle.voicing } : {}) } : {}),
    ...(cycle?.voicing ? {} : { voicingStyle }),
    degreeBias: shape.degreeBias,
    ...(cycle ? {} : { loopBars: shape.loopBars, changeEvery: shape.changeEvery }),
  });

  // The broken kit's own figure, where the spell derived one and the style has
  // a table of it. Off `<seed>::break`, a stream nothing else reads, and drawn
  // only when the kit really is broken — so the record, the house and every
  // four-floor theme consume nothing from it at all.
  // At a place with figures of its own (round DNB-4, `BreaksEntry`) the die
  // draws from the place's, on the same stream.
  const breaksPlaced = placesOn && kit === 'breaks' ? placeAt('breaks') : null;
  const breakRow = breaksPlaced?.masks.length
    ? dice('break').weighted(breaksPlaced.masks.map((b) => ({ v: b as P.BreakRow, w: b.c })))
    : kit === 'breaks' && CAT.breakMasks && CAT.breakMasks.length
    ? dice('break').weighted(
        scaleWeighted((CAT.breakMasks as P.BreakRow[]).map((b) => ({ v: b, w: b.c })), bias, 'breakMasks')
      )
    : null;
  /** A break's mask for a bar: a two-bar mask plays its first sixteen on the even bars and the rest on the odd. */
  const breakBar = (mask: string, bar: number) => (mask.length > 16 ? mask.slice((bar % 2) * 16, (bar % 2) * 16 + 16) : mask);
  /**
   * **What a break leaves the bass** (09-20, the taste rail of
   * `notes/diagrams/landscape.md`: *a break must leave the bass room*). The
   * density budget above is the theme's own and it is what the record walks on;
   * a break's row carries its own, one note for a pedal and two for a pump, and
   * the two meet at the smaller. It is a budget and not a figure: it goes
   * through `thinMask` and `capChanges`, the same two places the density budget
   * already goes through, so a break's bass is the theme's own line with fewer
   * notes in it and never a second line somebody wrote underneath it.
   *
   * With no break it **is** `maxBassNotes`, the same number, so every four-floor
   * theme thins by exactly what it always thinned by.
   */
  const bassBudget = breakRow ? Math.min(maxBassNotes, breakRow.b) : maxBassNotes;

  // A measured preset brings the figures it was measured with; otherwise they
  // are drawn from the corpus.
  // The **draw** is the density budget's, exactly as it was — a break does not
  // change which figure the corpus hands over, only how much of it is played —
  // and the thinning is the break's. At the house the two numbers are one.
  const bassTemplate = P.thinMask(
    shape.bassMask
      ? { m: shape.bassMask, k: shape.bassContour, c: 1 }
      : P.pickBassTemplate(dBass, CORPUS, maxBassNotes),
    bassBudget
  );

  // The piano's melody, if that is the role it drew: one short phrase, and the
  // same phrase with one small change, which is the whole difference between a
  // part and a loop.
  let melody: P.MelodyNote[] | null = null;
  let melodyVaried: P.MelodyNote[] | null = null;
  let melodyBars = 2;
  if (ownFigure && pianoRole === 'melody') {
    melodyBars = dMel.weighted(scaleWeighted(CAT.melodyBars, bias, 'melodyBars'));
    const scalePool: number[] = [];
    for (let m = PI.low; m <= PI.high; m++) {
      if (scale.includes((((m - chordRoot) % 12) + 12) % 12)) scalePool.push(m);
    }
    melody = P.makeMelody(dMel, scalePool, { bars: melodyBars, center: 71 });
    melodyVaried = P.varyMelody(dMel, melody, scalePool);
  }

  /**
   * **The theme, where this strategy has one** (PLAN-MOTIF T1).
   *
   * One draw off `<seed>::motif`, a stream nothing else reads: whether this
   * track has a theme at all, which register states it — the lead or the bass,
   * which is the plan's own open question answered as a die — which family it
   * is, and then the concrete theme rolled inside that family's box. The
   * `returns` is drawn from the box too: how many bars before it comes back.
   *
   * `null` under a style with no `motif` switch, which is the record, and under
   * house-v2 on the themes whose first draw off that stream says no.
   */
  /**
   * How many bars a section may be pad-alone before the figure role opens
   * (`notes/archive/2026-09-plans/cited/PLAN-DEVELOP.md` §1). **0 under a style with no `leadEntry` switch**, which
   * is the record, and 0 is `false` in the comparison below: the rule is
   * arithmetic and not a branch round a feature.
   */
  const LEAD_ENTRY = switchOn(style, 'leadEntry') ? ((CAT as any).leadEntryBars ?? 0) : 0;

  const { MOTIF, ACCOMPANIMENT_BASS } = rollMotifs({ style, CAT, parts, request, recipe, forceMotif, silent,
    wantedSilent: wanted.silent, bias, dice, originFor, streamFor, partOrigin });
  const playedMotifs = [MOTIF, ACCOMPANIMENT_BASS].filter((m): m is PlayedMotif => !!m);
  // Keep an explicit bass phrase's own development. An ordinary supporting
  // bass keeps its cell AND return interval; only its development has a slower
  // clock, aligned to both the declared returns and the style's phrase grid.
  const bassDevelopment = contourPolicy && request.pin?.role !== 'bassline' && request.motif?.register !== 'bass' && !forceMotif
    ? contourPolicy.bass : null;

  // an ensemble's roles draw their voices as any track's do: leaned by the birds about its own centre (`ensembleLean`)
  const ensembleBlock = (recipe as { ensemble?: EnsembleBlock } | null)?.ensemble;
  const { UPPERS, FIGURE } = rollFigures({ style, parts, forbids: recipe?.forbids || [], silent, dice, streamFor, originFor, characters,
    ...(ensembleBlock?.centre ? { lean: ensembleLean(ensembleBlock, bias.spell as unknown as Record<string, number>) } : {}) });
  const UPPER = UPPERS[0] ?? null;
  const TEXTURE = rollTexture({ style, parts, forbids: recipe?.forbids || [], dice, partStream });

  const events: PlanEvent[] = [];
  const upperEvents = new Set<PlanEvent>();
  const phraseParameters = new Map<PlanEvent, NoteParams>();
  const timeline: TimelineRow[] = [];
  const EXPOSED: { fronts: readonly string[]; bedDb: number; frontDb?: number; sparseBedMostDb?: number } | null = CAT.exposed ?? null;
  /** The notes the exposed reed's bed laid: the bed bell reads them at the bed's full level (below). */
  const exposedBed = new Set<object>();

  const at = (bar: number, step: number) => bar * barSeconds + P.stepToBeats(step, swing) * beat;
  // under the hook the figure lane plays the hook alone: every other writer's note on its voice is left unwritten
  const push = (voice: string, t: number, p: NoteParams, meta: EventMeta) => {
    if (HOOK && voice === HOOK.row.voice && !p.hook) return;
    events.push({ t, voice, p, ...meta });
  };

  // --- the lanes ---------------------------------------------------------
  //
  // **Which parts this music has, and who plays each of them.** Round K6, and
  // Eugene's decision of 09-18: a style declares its own lanes and their number
  // is the style's. Nothing below writes an instrument's name down: a lane is
  // asked who is playing it, and the answer is a draw over the lane's own
  // candidate list off a stream of the lane's own — which is why the record,
  // where every lane has exactly one candidate, does not move.
  //
  // The two harmonic lanes are the exception the registry already answers: they
  // are chosen by *what they play*, so the timbre dice above name a timbre and
  // `voicePlaying` says which instrument makes it (round K5b's seam).
  //
  // **And the one row a theme may rewrite for itself**: where this track has a
  // theme, the lane of the register that states it reads `motif` instead of its
  // mined mask. A lane's figure is data, so this is the table with one word
  // changed and not a branch inside a source — which is what `notes/archive/2026-09-plans/cited/PLAN-MOTIF.md` §4 asks
  // for (*"a lane's figure can be a mask (today) or a motif stated through a
  // grammar; lanes are data since K6, so it is one more figure source"*). Every
  // other lane is the style's own object, untouched.
  const motifRoles: string[] = playedMotifs.map(m => m.register === 'bass' ? 'bassline' : 'figure');
  // **The glide line by place** (round DNB-7, `src/glide.ts`): where the nearest
  // glide row carries a grammar, the bass lanes read `glide` — a home note held and
  // glided off — in place of a theme stated in the bass or the mined mask. A
  // recipe's own bass (a phrase family, a held line, a pinned part) and a tool's
  // hand on the theme keep theirs.
  const glideRow = placesOn ? placeAt('glide') : null;
  // the row the theme draws among the place's, off a stream of its own (so no other die moves)
  const glideRecipe = glideRow?.rows?.length ? recipeById(new Rng(`${seed}::gliderow`).weighted(glideRow.rows), GLIDE_LIBRARY) : null;
  const glideWants = (glideRecipe?.wants?.motif as MotifBox | undefined)?.glide ?? null;
  // A row the library's turn drew (not a link's pin) gives its bass to the line and keeps
  // its drums (his word on the mined bass-led beats, 10-05: their bass figures play in
  // the sub and become a muddy floor).
  const glideOn = !!glideWants && (fromLibrary || (!parts.bassMotif && !parts.heldBass)) && request.pin?.role !== 'bassline'
    && request.motif?.register !== 'bass' && !forceMotif;
  // A held bass is the same kind of rewrite: the bass lanes read `heldBass`.
  const motifLanes = motifRoles.length || parts.heldBass || glideOn
    ? style.lanes.map((l) => (glideOn && l.role === 'bassline' ? { ...l, figure: 'glide' }
      : motifRoles.includes(l.role) ? { ...l, figure: 'motif' }
      : parts.heldBass && l.role === 'bassline' ? { ...l, figure: 'heldBass' } : l))
    : style.lanes;
  const rhythmMotion = rhythmPolicy ? prepareRhythmDevelopment(style,rhythmPolicy,parts.rhythm,
    [...rowRhythm.map(r=>r.lane.role),...(request.pin?[request.pin.role]:[]),
      ...(composition?.trace.recipes?.flatMap(r=>r.roles)??[])],recipe?.forbids??[],bpm,bias.spell as unknown as Record<string, number>,laneTheme) : null;
  const rhythm = rhythmMotion?.lanes ?? parts.rhythm;
  const LANES: readonly Lane[] = withRhythm(UPPER
    ? motifLanes.map(l => l.role === 'figure' ? { ...l, figure: 'recipeFigure' } : l)
    : motifLanes, rhythm);
  const TIMBRE = { leadTimbre, padTimbre, stabTimbre };
  // A tool's override on top of the draw (`lanes` above); absent, the draw.
  const ownVoices: Record<string, string> = laneVoices(rhythm.length ? { ...style, lanes: LANES as Lane[] } : style, seed, bias, laneWithdrawn,
    // house-v2's `hatRing` (round S6): an offbeat's grid is an eighth at this tempo
    switchOn(style, 'hatRing') && (style as { ringMs?: Record<string, number> }).ringMs
      ? { gridSeconds: 30 / bpm, ringMs: (style as { ringMs?: Record<string, number> }).ringMs!, roles: ['offbeat'] } : undefined,
    // a lane's leans (`Lane.lean`: the conga a little more often where the hands belong) read the theme's tempo and kit
    { bpm, kit: bias.derived?.kit, bed: laneTheme.bed });
  // Every swap below passes the post-selection admission (`passes`); a tool's
  // own hand on the lanes (`lanes`) is a tool's and is laid on as it asks.
  const admit = (at: string, swaps: Record<string, string>): Record<string, string> =>
    Object.fromEntries(Object.entries(swaps).filter(([lane, voice]) => passes(at, lane, voice, ownVoices[lane] ?? null)));
  const playing: Record<string, string> = {
    ...ownVoices,
    // **Who plays the backbeat when the kit is broken.** PLAN-MAGIC-V2 §6's
    // second line: *a kit whose snare is not the clap*. The list is the
    // strategy's — `catalogue.breaksBackbeatVoices` — and the draw is off a
    // stream of the lane's own with the kit's word on the end of it, so a lane
    // that never reaches it draws exactly the number it always drew. Every
    // other lane keeps the voice it was given: a break is a kick and a snare,
    // and the hats over one are still the hats of whatever room this is.
    ...(breakRow && CAT.breaksBackbeatVoices && CAT.breaksBackbeatVoices.length
      ? admit('broken backbeat', Object.fromEntries(
          style.lanes
            .filter((l) => l.role === 'backbeat' && l.voices)
            .map((l) => [
              l.id,
              String(new Rng(`${seed}::lane:${l.id}:breaks`).weighted(
                scaleWeighted([...CAT.breaksBackbeatVoices], bias, 'breaksBackbeatVoices')
              )),
            ])
        ))
      : {}),
    // **The bass's sound by place** (GA6): the nearest place's sound word, as
    // the voice the style resolves it to (`SOUNDS`); a word that resolves to
    // nothing yet (the kitchen's voice not landed) leaves the lane's own draw.
    ...(() => {
      // (a row that draws its bass: the theme's draw, `src/bass-lines.ts`)
      const B = placesOn ? drawnBass(placeAt('bassSound'), seed, bias.spell) : null;
      const voice = B ? SOUNDS[B.sound] : null;
      return voice ? admit('bass sound', Object.fromEntries(style.lanes.filter((l) => l.role === 'bassline' && l.voices).map((l) => [l.id, voice]))) : {};
    })(),
    // **The stroke on a line by place** (round DNB-1): the impact lane's voice
    // swapped for the one the nearest place's sound word resolves to (the
    // crash, where the fast broken beat lands its lines).
    ...(() => {
      const G = placesOn ? placeAt('glueSound') : null;
      const voice = G ? SOUNDS[G.sound] : null;
      return voice ? admit('glue sound', Object.fromEntries(style.lanes.filter((l) => l.figure === 'glue' && l.slot === G!.slot && l.voices).map((l) => [l.id, voice]))) : {};
    })(),
    ...(lanes || {}),
  };
  /**
   * The level trim a lane's candidate carries, as the gain the event will
   * carry: measured against the lane's incumbent on the same figure
   * (`tools/imprint/lane-trim.ts`) and written on the candidate's own entry. An
   * incumbent carries none, so the record's events carry no `gain` at all and
   * the event is the object it always was.
   */
  //
  // And the level the lane gives it under this theme's scene (`Lane.presence`):
  // a candidate measured to sit in the band a presence names is written that
  // many decibels under its trim. A scene the lane names no presence for, and
  // every lane of the record, add nothing, so those events are unchanged.
  const scene = composition?.trace.scene;
  const trimOf = (lane: Lane, voice: string): Record<string, number> => {
    const e = (lane.voices || []).find((c) => c.v === voice);
    if (!e) return {};
    const db = (Number.isFinite(e.trimDb) ? e.trimDb as number : 0)
      + (lane.presence || []).filter((p) => p.scene === scene && (e.mid ?? 0) >= p.midFrom).reduce((a, p) => a + p.db, 0);
    return db !== 0 ? { gain: dbToGain(db) } : {};
  };
  /**
   * **An asked cell plays at its voice's own level** (round GA3, the loose hat
   * at -17.6 dB): a lane's trims are measured against its incumbent on its own
   * figure, so the ringing loose hat drawn onto the closed hats' lane was
   * trimmed 12.6 dB to sit like a closed hat — right for the mined hat mask,
   * wrong for a row's cell that asks for an open "tss" on every offbeat. A cell's
   * voice takes the trim the lane owning its level word gives it (the loose
   * hat's `hatOpen`: the open lane's -5.8), where that lane carries the voice;
   * every other voice keeps its own lane's.
   */
  const cellTrimOf = (lane: Lane, voice: string): Record<string, number> => {
    const word = (BY_NAME as Record<string, { level?: string }>)[voice]?.level;
    // The style's own table: a row's cells stand in lanes of their own, built
    // off the role's first lane, so the open lane is looked for where it is.
    const own = word && lane.gate !== word
      ? (style.lanes as Lane[]).find((l) => l.role === lane.role && l.gate === word && (l.voices || []).some((c) => c.v === voice)) : undefined;
    return trimOf(own ?? lane, voice);
  };
  /**
   * **A hand drum on the sixteenth lane plays a hand part** (`src/hand-phrase.ts`, his ear 10-13 on house seed 35:
   * "too primitive, only one hit"): where the lane's own draw lands on a voice the style's hand-phrases row plays,
   * the bar's hits are the row's phrase, struck in the row's character's strokes and feel, at the lane's own level
   * and the row's `db`. Its draws are off streams of its own (`<seed>::hands…`). A style with no row (house-v1)
   * plays the mask as it always did.
   */
  const handPartOf = HAND_ROW ? handPart(HAND_ROW, seed, bias.spell as unknown as Record<string, number>) : null;
  /** the section kinds the hand part plays through where the grammar holds its lane off (the build), and what it played there */
  const HANDS_THROUGH = new Set<string>(HAND_ROW?.through ?? []);
  const handsThrough = new Set<PlanEvent>();
  /**
   * **The hand player's stage** (`HandStage`, the review of hands-3: the conversation played across two drums at one
   * random pan). One seat a theme, off `<seed>::hands:seat`; every hand hit with a named stroke (the lane's grammar,
   * the hand rows, a track row's hand cell) stands on its drum of the pair, mirrored about the seat at the voice's
   * width, with the hit's own pan draw (the one it always made) as a humanise of at most the stage's. The stroke and
   * the drum ride on the event as plan data. A hit the stage does not place keeps its pan.
   */
  const HAND_SEAT = HAND_ROW ? handSeat(HAND_ROW, seed, bias.spell as unknown as Record<string, number>) : null;
  const placeHand = (voice: string, stroke: string | undefined, draw: (lo: number, hi: number) => number) => {
    const at = HAND_ROW && stroke !== undefined ? handPlace(HAND_ROW, HAND_SEAT, voice, stroke) : null;
    if (!at) return { pan: draw(-S.space.hatPan, S.space.hatPan), tags: {} };
    const h = HAND_ROW!.stage!.humanise;
    return { pan: at.pan + draw(-h, h), tags: { stroke: at.stroke, drum: at.drum } };
  };
  /**
   * Whether the sixteenth lane's own figure plays in this theme at all: it is off under a broken kit and in a room that
   * writes no sixteenths (`sixteenthMask`, below, returns before its draw there). Theme-wide, so the hands' build pass
   * (`handsThrough`) asks the same.
   */
  const sixteenthsPlay = !!sixteenthTemplate && !breakRow && !(shape.sixteenths === false && !leanSixteenths)
    && (shape.sixteenths === true || !!D.sixteenthHats[density]);
  /** The level a sixteenth lane's note carries: its trim, under the lean's shaker level where the lean plays. */
  const leaned = (lane: Lane, voice: string): Record<string, number> => {
    const own = trimOf(lane, voice);
    return leanSixteenths ? { gain: (own.gain ?? 1) * leanGain } : own;
  };
  const handHits = (lane: Lane, voice: string, c: BarContext, own: Record<string, number>) => {
    const row = HAND_ROW!, feel = row.feel, character = characters?.rhythm?.[row.character];
    for (const h of handPartOf!.bar(c.bar - c.section.startBar, c.section.index, c.section.bars)) {
      const sound = character?.strokes?.[h.stroke];
      const human = new Rng(`${seed}::hands:feel:${c.bar}:${h.step}`);
      const time = c.bar * barSeconds + Math.max(0, Math.min(4 - 1e-6,
        P.stepToBeats(h.step, feel.swing) + feel.delay.beats + human.float(-feel.timing.beats, feel.timing.beats))) * beat;
      const vel = h.accent * human.float(1 - feel.dynamics, 1);
      const placed = placeHand(voice, sound ? h.stroke : undefined, (lo, hi) => human.float(lo, hi));
      push(voice, time, {
        vel,
        pan: placed.pan,
        ...own,
        ...(sound ? { ...sound.params, gain: (own.gain ?? 1) * dbToGain(sound.gainDb + (character!.levelDb ?? 0) + row.db) } : { gain: (own.gain ?? 1) * dbToGain(row.db) }),
      }, { bar: c.bar, step: h.step, layer: layerOf(voice), ...placed.tags });
    }
  };
  const sources: FigureGroup[] = sourcesOf(LANES);
  const firstByRole = (role: string) => LANES.find((l) => l.role === role) || null;
  /**
   * Who plays this lane: the voice drawn for it, or the one its timbre names.
   *
   * The second branch reads `gate` and `timbre` as words because it is the
   * branch a lane with no candidate list takes, which is the two harmonic
   * lanes, and those carry both.
   */
  const voiceOf = (lane: Lane): string =>
    UPPER && lane.role === 'figure' ? UPPER.voice : lane.voices ? playing[lane.id] : voicePlaying(lane.gate as string, TIMBRE[lane.timbre as keyof typeof TIMBRE]);
  /** The lane of a group that takes a named slot, and who is playing it. */
  const onSlot = (g: FigureGroup, slot: string | null) => {
    const lane: Lane | undefined = slotOf(g, slot);
    return lane ? { lane, voice: voiceOf(lane) } : null;
  };
  /**
   * Whether a lane's own gate is on this bar. A group is *asked* when any of
   * its lanes' gates is on and its figure is one draw off the bar's stream;
   * each lane of it then *emits* under its own gate, after the draw. Until
   * 09-20 the group was asked under its first lane's gate and every lane
   * emitted under it: a second lane on a figure with a gate of its own played
   * whenever the first lane's gate was on and never when only its own was
   * (the outside review of 09-19, §1 of its composition review — a clap lane
   * on and a snare lane off wrote 70 claps and 70 snares). No plan of the
   * record moves under either half: every group of both shipped strategies is
   * one lane, or the hat mask, whose open and sixteenth slots already read
   * their own gates, and MEASURED over the fourteen golden themes and seeds
   * 1-199 of both strategies there is no bar where the closed hats are off
   * and either of the others on.
   */
  const laneOn = (lane: Lane, layers: Record<string, boolean | undefined>): boolean =>
    !lane.gate || !!layers[lane.gate];
  // **A section's harmonic roll** — which of the two harmonic layers it plays.
  // One harmonic layer at a time, most of the time, and which one it is
  // changes from section to section so the texture still moves. A stream of
  // its own per section index (`<seed>::harm:<index>`), so asking it twice —
  // once by the cut, before the bars are laid (round L2's `texture`), and once
  // per bar by the loop below — is the same answer and moves no other draw.
  // **The bed by place** (round EQ-2, `placeTables`): the nearest row of the
  // style's bed table, else the house's own (`bedHouse`). Its lean to two
  // harmonic layers is read here, where the layers are rolled; its levels,
  // its duck and its bell go into the theme's room below.
  const bedRow = placesOn ? placeAt('bed') ?? PLACED.bedHouse ?? null : null;
  // The lean is the draw's and not a rule (ROADMAP 10-01, fewer hard rules):
  // the same one number off the same stream, measured against a higher
  // chance, so a section that rolled both still rolls both and only a
  // section that rolled one layer may roll two. Never where the drone is in
  // front: that scene's foreground is the drone.
  const bothChance = ONE_BED ? 0 : Math.min(1, D.bothHarmonicChance[density]
    + (bedRow?.bothLean && composition?.trace.scene !== 'drone-forward' ? bedRow.bothLean : 0));
  const harmonyOf = (index: number, continuity: HarmonicSupport | null) => {
    const hr = new Rng(`${seed}::harm:${index}`);
    // MEASURED: 40% of tracks run two harmonic layers, so it is 60/40 rather
    // than the 90/10 a strict reading of "minimal" would give — and a pluck
    // always gets its pad.
    const both = (padUnderStab && !ONE_BED) || hr.chance(bothChance);
    // When only one of them plays, it is usually the lead family's own role.
    const leadWins = hr.chance(TB.leadAlone);
    // **One bed** (round DNB-3, the support's `oneBed`): the two draws are made
    // as above and the layer is the place's — the figure where a part asks for
    // one, else the held layer; never both, never the stab mask alone.
    if (ONE_BED) return { rolledKeys: continuity?.figure ?? !!UPPER, rolledPad: continuity?.sustained ?? !UPPER };
    const rolledKeys = continuity?.figure ?? (both || (leadSustained ? !leadWins : leadWins));
    const rolledPad = continuity?.sustained ?? (both || !rolledKeys);
    return { rolledKeys, rolledPad };
  };
  // **The kinds of section as rows** (round T2, `src/sections.ts`): the form
  // draws by kind as it always has, and reads each kind's row for the
  // pattern. A row pinned by link plays for its kind; else the nearest
  // place's shares (`SECTIONS`) say which row of a kind, off the kind's own
  // stream, and a kind with one row in the running — every kind at the house —
  // spends no die. The record (no place tables) reads the style's own grammar.
  const sectionPlace = placesOn ? placeAt('sections') : null;
  // **The form by row** (round DNB-6): where the nearest form row names track
  // rows with a form, the theme draws one among those whose window holds its
  // length, off a stream of its own; its order is laid in its blocks and the
  // section rows it prefers join the place's.
  const formPlace = placesOn ? (journeyRow && journeyAt!.technique!.form ? { id: journeyAt!.id, place: journeyAt!.place, ...journeyAt!.technique!.form }
    // ...and the conversation's own, where its entry names one (ambient-bowls: BOWLS's opening, long middle and close)
    : convRow && convAt?.form ? { id: convEntry!.id, place: convEntry!.place, ...convAt.form } : placeAt('form')) : null;
  const formRecipe = (() => {
    if (!formPlace?.rows?.length) return null;
    const length = fitBars ?? wantedBars;
    // the birds on the rows' weights (PLAN-UNIFY U2: Root leans the liquid forms toward the roller), ×1 at the tile
    const fit = formPlace.rows.map((e) => ({ v: recipeById(e.v, FORM_LIBRARY), w: formPlace.leans ? e.w * leanFactor(formPlace.leans, `row:${e.v}`, bias.spell) : e.w }))
      .filter((e): e is { v: Recipe; w: number } => !!e.v?.form && length >= e.v.form.fits[0] && length <= e.v.form.fits[1] && e.w > 0);
    return fit.length ? new Rng(`${seed}::formrow`).weighted(fit) : null;
  })();
  const formPrefers = formRecipe?.form?.prefers ? { ...(sectionPlace?.prefers ?? {}), ...formRecipe.form.prefers } : sectionPlace?.prefers ?? null;
  // **The form's alternatives** (liquid-space, 10-11, `FormBlock.choices`): a row that offers lengths and states has them
  // drawn once, each off a stream of its own (`resolveForm`), before its blocks are laid; a row that offers none is laid
  // at its own bars, as before.
  const formDraw = formRecipe?.form && (formRecipe.form.choices || formRecipe.form.states) ? resolveForm(seed, formRecipe.form) : null;
  // A pinned row is read against the grammar's own by its resolved definition
  // (R02), and the reading rides on the plan beside the pin, nowhere else.
  const sectionPin: SectionPin[] = [];
  const sectionRows = placesOn || request.section
    ? drawSectionRows(seed, SECTION_ROWS, style.sections, formPrefers, request.section, sectionPin) : new Map<string, Recipe>();
  const grammar = sectionRows.size ? grammarWith(style.sections, sectionRows, LANES.flatMap((l) => (l.gate ? [l.gate] : []))) : null;
  // **Every section line on the phrase** (round length-2, house-v2's `phraseLines`): the theme's phrase, as the phrase map
  // below will count it, handed to the form so no section ends on a stub of one (`onPhraseLines`, `src/arrangement.ts`).
  // The line is the form's and not a place's: with the place tables off it is the house's own phrase, so the house's
  // form never hangs on the tables (GA6; round length-after)
  const phraseLine = switchOn(style, 'phraseLines')
    ? musicalTime({ bpm, spell: bias.spell as unknown as Record<string, number>, entry: placesOn ? placeAt('time') : undefined }).phraseBars : 0;
  const { continuity, shaped, arrangement, bars, support } = planForm({ style, grammar, LANES, silent, laneOn, form, contourPolicy,
    figureSelected: !!UPPER || playedMotifs.some(m => m.register !== 'bass'), figureSustained: UPPER?.articulation === 'sustained',
    padUnderFigure: !UPPER && padUnderStab && !ONE_BED, leadSustained, bothChance, leadAloneChance: TB.leadAlone,
    parts, pinned: request.pin, composition, wantedBars, fitBars, phrase: phraseLine,
    // **The cut reads the texture** (round L2): a main's is its harmonic roll
    // — the sustained layer held or away, the figure on or not — and the
    // theme may solo where the bass's solo would ask it (`src/solo.ts`): the
    // slow side, no drums, and the solo's minutes at the tempo played. The
    // room is kept whether or not `bassSolo` is on, so the switch moves the
    // solo's bars and nothing of the form round them.
    texture: (index, continuity) => {
      const { rolledKeys, rolledPad } = harmonyOf(index, continuity);
      const keys = !!UPPER || rolledKeys;
      return { key: `${rolledPad ? 'held' : 'open'}${keys ? '+figure' : ''}`, open: !rolledPad };
    },
    soloBars: fitBars != null && fitBars >= soloMinBars(bpm)
      && spellVerdict(bias.spell, style).side === 'slow'
      && LANES.some((l) => l.role === 'kick' && !!l.gate && silent.includes(l.gate)) ? SOLO_SECTION_BARS : 0,
    // **The form in time** (round L3): one section per 22 bars at the tempo
    // the house would play this theme, so the house's window is its 22 bars
    // and a theme at half the tempo takes a section per eleven.
    windowBars: sectionWindowBars(bpm, houseTempoOf(bpm, DERIVED)),
    dArr,
    // **Form by place** (GA6): the section orders of the nearest place, in
    // place of the mined DJ orders; the house's own place, and a row with no orders, keeps the corpus.
    // A row that states its sections' lengths (round DNB-4) draws them there in
    // place of the corpus's windows; the scaling to the theme's length is the same.
    // A form row drawn (round DNB-6) plays its own order in its own blocks.
    CORPUS: (() => { const F = formPlace;
      if (formRecipe?.form) return { ...CORPUS, sectionOrders: [formRecipe.form.order], sectionBlocks: { bars: formDraw?.bars ?? formRecipe.form.bars, stretch: formRecipe.form.stretch } };
      return F && F.orders.length ? { ...CORPUS, sectionOrders: F.orders, ...(F.sectionBars ? { sectionBars: { ...CORPUS.sectionBars, ...F.sectionBars } } : {}) } : CORPUS; })(),
    sectionBars: RANGE.sectionBars, dice, splits: longMain?.splits ?? null });
  // **The sparse keys and the harmony they set** (liquid-space round 1, `src/keys-phrase.ts`):
  // where the nearest keys row admits the part, a theme whose harmony is the place's own
  // (no recipe's pedal) draws one phrase off a stream of its own, its keys land where the
  // whole track's density row says, and the chords change only there: the progression
  // becomes the phrase's two chords by bar (`Progression.states`), which the bed, the bass's
  // home and every reader of `chordAtBar` take. Every other theme keeps its loop.
  const keysRow = placesOn && !parts.pedalHarmony ? placeAt('keys') : null;
  const keysPlan: KeysPlan | null = keysRow?.keys ? planKeys({ seed: String(seed), root: rootPc, scale, bars, barSeconds,
    sections: arrangement.sections, choice: keysRow.keys, spell: bias.spell as unknown as Record<string, number>, padLow: S.register.padLow, padHigh: S.register.padHigh }) : null;
  if (keysPlan) {
    const asChord = (c: KeysChord): Chord => {
      const notes = [...c.plain.left, ...c.plain.right].sort((a, b) => a - b);
      const at = scale.indexOf((((c.rootPc - rootPc) % 12) + 12) % 12);
      const degree = at < 0 ? 0 : at;
      return { degree, size: notes.length, startBar: 0, bars, notes, voicing: [...c.plain.right], rootMidi: chordRoot + ((((c.rootPc - rootPc) % 12) + 12) % 12),
        label: c.symbol, roman: DEGREE_NAMES[degree], bassPc: c.bassPc };
    };
    const chords = keysPlan.chords.map(asChord);
    progression = { ...progression, changeEvery: bars, loopBars: bars, chords, states: keysPlan.states.map((st) => ({ bar: st.bar, chord: chords[st.chord] })) };
  }
  // **The harmony moves with the sets of waves** (PLAN-AMBIENT Phase 4, `src/surf.ts`): where a place lays a sea, the
  // progression's chords, in their loop's order, change at its sets' lines (a set's first swell), one a set, round —
  // so the bloom, the bell, the bass's home and every reader of `chordAtBar` take the sea's harmony, not the bars'.
  // (a chord the cycle repeats next to itself is one chord: a degree the mode cannot voice, VI in the dorian, is the tonic;
  // the first chord is kept and a last that is the first again goes, as the sets play the list round, so a theme opens
  // on the cycle's own first chord — the review of 10-18, its fourth finding: the cyclic test dropped the first where
  // the last was the same chord, so I, I, V, I opened on V)
  const seaChords = seaRow && !keysPlan ? (() => {
    const all = [...progression.chords].sort((a, b) => a.startBar - b.startBar);
    const apart = all.filter((c, k) => k === 0 || c.label !== all[k - 1].label);
    if (apart.length > 1 && apart[apart.length - 1].label === apart[0].label) apart.pop();
    return apart;
  })() : null;
  // (the waves drawn once a theme: the sea's planner below lays its parts on these same anchors)
  let seaWaves: ReturnType<typeof planWaves> | null = null;
  if (seaRow && seaChords?.length && seaPlace) {
    const W = seaWaves = planWaves({ seed: String(seed), row: seaRow, bars, barSeconds, chords: seaChords, spell: bias.spell,
      centre: Object.fromEntries(BIRDS.map((b) => [b, seaPlace.birds[b] ?? HOUSE[b]])) });
    const states = W.sets.map((x, k) => ({ bar: k === 0 ? 0 : Math.min(bars - 1, Math.floor(x.t / barSeconds)), chord: seaChords[x.chord] }));
    if (states.length) progression = { ...progression, states: states.filter((x, k) => k === 0 || x.bar > states[k - 1].bar) };
  }
  // **The theme's time and its phrase map** (PLAN-UNIFY §2.2 and §2.5, step 1): the felt pulse and the phrase the
  // nearest place pins (or the ring's own rule, Loom's target in seconds), and the track cut into phrases with its
  // structural arrivals, from the form and the harmony as they stand now — before the part planners. Written to the
  // plan; read by the producer (its phrase, and its arrivals where no keys plan runs). house-v1 runs none of it.
  const time: MusicalTime | null = placesOn ? musicalTime({ bpm, spell: bias.spell as unknown as Record<string, number>, entry: placeAt('time') }) : null;
  const phraseMap: PhraseMap | null = time ? planPhraseMap({ time, bars, sections: arrangement.sections, landings: keysPlan?.landings ?? null,
    chordAt: (b) => chordAtBar(progression, b).label }) : null;
  /** Sixteenths from `step` (from the theme's start) to the next chord change, where the keys set the harmony; else none. */
  const toChange = (step: number): number => {
    if (!keysPlan) return Infinity;
    const next = keysPlan.states.find((st) => st.bar * 16 > step);
    return next ? next.bar * 16 - step : Infinity;
  };

  // The three gates the timeline's own readout asks about by name, taken off
  // the lane table instead: which layer the kick is, which the figure and which
  // the drone. A style with no lane in one of those roles simply has no such
  // filter, rather than filtering on a word it does not use.
  const kickGate = (firstByRole('kick') || ({} as Partial<Lane>)).gate;
  const figureGate = (firstByRole('figure') || ({} as Partial<Lane>)).gate;
  const droneGate = (firstByRole('sustained') || ({} as Partial<Lane>)).gate;
  const bassGate = (firstByRole('bassline') || ({} as Partial<Lane>)).gate;
  const openingSound = switchOn(style, 'openingSound');
  // The theme's first phrase switches nothing on (a bar of the first section
  // before its second phrase starts, with every gate off).
  const openingEmpty = (section: Section, bar: number, layers: Record<string, boolean>) =>
    (section.phrases.length < 2 || bar < section.phrases[1].startBar) && !Object.values(layers).some(Boolean);
  const openingLayer = (section: Section): string =>
    (droneGate && section.phrases.some((p) => p.layers[droneGate]) ? droneGate
      : bassGate && section.phrases.some((p) => p.layers[bassGate]) ? bassGate : (droneGate ?? bassGate)) as string;
  // Where a phrase begins and ends: on the set's eight-bar line for the record,
  // and from each section's first bar under house-v2's `sectionPhrases` where
  // the theme has a grid (R16 of the review of 09-24, question 4). Every device
  // below that counts phrases asks this and nothing else.
  const phraseAt = phraseGrid(arrangement, switchOn(style, 'sectionPhrases'), kickGate as string | undefined);
  // **Where the saw plays** (trance-2, `hookArc`): the hook's runs over the sections, one entry a bar
  const HOOK_ARC = HOOK ? hookArc(HOOK, arrangement.sections, bars) : null;
  // **In a run the hook owns the harmony** (trance-2, his ear 10-28: "it can't be that complex for that complex sound, three
  // chords at best"): the run's bars take the hook's loop as the progression's chords from their downbeats, so the bass
  // (its home the loop's root or the key's, `bassPc`) and every reader of `chordAtBar` play it; the theme's own elsewhere
  if (HOOK && HOOK_ARC?.some((x) => x.state === 'run' || x.state === 'break')) {
    const states: Array<{ bar: number; chord: Chord }> = [];
    // one chord object a loop chord, listed with the progression's own, so a change reads as one (`chordKey`)
    const loopChords = new Map<string, Chord>();
    for (let b = 0; b < bars; b++) {
      const x = HOOK_ARC[b];
      let ch = chordAtBar(progression, b);
      if (x.state === 'run' || x.state === 'break') {
        const l = loopChordAt(HOOK, x.at * 4, chordRoot, scale), k = `${l.label}:${l.notes.join()}:${l.bassPc}`;
        if (!loopChords.has(k)) loopChords.set(k, l);
        ch = loopChords.get(k)!;
      }
      if (!states.length || states[states.length - 1].chord !== ch) states.push({ bar: b, chord: ch });
    }
    progression = { ...progression, chords: [...progression.chords, ...loopChords.values()], states };
  }

  // Phrase-level variation, memoised so a bar and its neighbour share the same
  // music and the change happens where the rule says it does.
  const phraseBass = new Map<string, P.BassChange[]>();
  const phraseStabs = new Map<string, P.Stab[]>();

  function bassForBar(bar: number, chordChanged: boolean): P.BassChange[] {
    const base = P.bassChanges(bassTemplate, { chordChanged });
    const ph = phraseAt(bar);
    const phrase = ph.n;
    const half = Math.floor((bar - ph.start) / 4);
    if (phrase === 0 && half === 0) return base;
    const key = `${phrase}:${half}:${chordChanged ? 1 : 0}`;
    if (!phraseBass.has(key)) {
      const r = new Rng(`${seed}::bassvar:${phrase}:${half}`);
      phraseBass.set(key, P.varyBass(r, base, half === 0 ? 'big' : 'small'));
    }
    return phraseBass.get(key)!;
  }

  function stabsForBar(bar: number): P.Stab[] {
    const ph = phraseAt(bar);
    const phrase = ph.n;
    const half = Math.floor((bar - ph.start) / 4);
    const key = `${phrase}:${half}`;
    if (!phraseStabs.has(key)) {
      const base = P.stabsFromMask(new Rng(`${seed}::stabgen`), stabTemplate);
      phraseStabs.set(
        key,
        phrase === 0 && half === 0 ? base : P.varyStabs(new Rng(`${seed}::stabvar:${key}`), base)
      );
    }
    return phraseStabs.get(key)!;
  }

  // MEASURED: 2-5 bar kick dropouts are far more common than real breakdowns
  // and are what keeps a four-on-the-floor groove from feeling mechanical.
  //
  // The dropout sits on the global eight-bar line and a section may begin four
  // bars into one, so a dropout could take a section's first bar — a drop's
  // downbeat among them (R16 of the review of 09-24). A strategy with the
  // `sectionEdges` switch keeps a dropout inside the section it began in: the
  // bars from the next section's first bar on keep their kick. The dice are
  // the same dice, so nothing but those bars moves.
  const edges = switchOn(style, 'sectionEdges');
  //
  // Counted from each section's start (`sectionPhrases`), a dropout is the end
  // of a phrase of its own section: every phrase but the theme's first draws
  // one, keyed by the phrase's number so a phrase on the set's line draws the
  // dice it always drew, and no dropout takes more than half its phrase — two
  // to four bars of eight, as measured, and at most two of a four-bar one.
  const kickOut = new Set<number>();
  const dropouts: Array<{ n: number; end: number; room: number }> = [];
  if (phraseAt === setGrid) {
    for (let phrase = 1; phrase < Math.floor(bars / 8); phrase++) dropouts.push({ n: phrase, end: phrase * 8 + 8, room: 8 });
  } else {
    for (const s of arrangement.sections) for (const p of s.phrases) {
      if (p.startBar === 0) continue;
      const ph = phraseAt(p.startBar);
      dropouts.push({ n: ph.n, end: ph.end, room: ph.end - ph.start });
    }
  }
  for (const { n, end, room } of dropouts) {
    const r = new Rng(`${seed}::drop:${n}`);
    if (!r.chance(S.groove.kickDropoutChance)) continue;
    const len = Math.min(r.int(2, 5), room / 2);
    const start = end - len;
    for (let b = start; b < start + len; b++) {
      if (edges && layersAtBar(arrangement, b).section.startBar >= start) break;
      const anchored = contourPolicy && !continuity!.sustained && contourPolicy.restAnchorRoles.includes('kick')
        && layersAtBar(arrangement, b).section.kind === contourPolicy.restKind;
      if (!anchored) kickOut.add(b);
    }
  }

  // The harmonic loop's length, which a chord's identity and a held note's
  // reach are both counted in.
  const loopBars = progression.loopBars || 8;
  let lastBassMidi: number | null = null;
  /** where the line's last note ended, in theme seconds, at the length it was written with */
  let lastBassEnd = -Infinity;
  const lastRecipeBassNote = new Map<Lane, PlanEvent>();
  let lastChordKey: string | null = null;
  let kickBars = 0;
  /**
   * **How many bars since the figure last sounded**, which is what the
   * lead-entry rule counts. Not bars since the section began: a pad-alone
   * section that ends and is followed by another pad-alone section is
   * thirty-two bars of one chord loop to a listener, whatever the plan calls
   * the boundary, and counting per section let exactly that through — 38 themes
   * of 200 kept a run past the floor, the longest of them 36 bars.
   */
  let sinceFigure = 0;

  // --- the figure sources ------------------------------------------------
  //
  // One function per word a lane's `figure` may be, and the whole of what
  // changed in this file: **a source writes to a lane and asks who is playing
  // it**, where before it wrote an instrument's name. Each is handed the group
  // of lanes it feeds and the bar's own context, and each is called once a bar
  // however many lanes it feeds — the hat mask decides the offbeats, whichever
  // of them opens and what falls between them in one pass over one mask, and
  // three calls where there was one would be three draws off one stream.
  //
  // The order they are called in is the **lane table's** order, which is the
  // order the bar's stream is consumed in and the order two events at the same
  // instant come out in. That is why the table is a list and not a set.


  const rhythmPerformer: RhythmPerformer = { seed, S, rhythm, rhythmMotion, rhythmPolicy, contourPolicy, trace: shaped?.trace ?? null,
    arrangement, silent, at, beat, barSeconds, laneOn, voiceOf, trimOf, cellTrimOf, push, characters, pinned: request.pin, selectedRecipeFor, placeHand };
  // **The keys' moments** (keys-moments, `src/keys-moments.ts`; his ear 10-29: *"color in breakdown - great"*,
  // *"either solo or second riff both sound good"*): where the style opts in, the keys that are a part
  // whose row says it stays (`PitchedFigure.stays.solo`) or the theme's lead, played by a voice that brings a figure of its own, may take a long
  // breakdown's last phrase alone, and the lead a second riff in a long stretch of itself. Planned once the
  // sub-sections are drawn (below, `KM.plan`); the notes written the first time a moment's bar is asked, from the keys'
  // own notes laid before it; every bar a moment plays is kept for the plan's record.
  const KM = { plan: null as KeysMomentsPlan | null, solo: null as MomentNote[] | null, riff: null as MomentNote[] | false | null,
    played: { solo: [] as number[], riff: [] as number[] } };
  const kmOn = switchOn(style, 'keysMoments');
  // (played by a voice that brings a figure of its own: its row's word, `descriptor.ownFigure`)
  const ownsFigure = (voice: string) => BY_NAME[voice]?.row?.descriptor.ownFigure === true;
  const kmPart = kmOn ? UPPERS.find((u) => !!u.stays?.solo && ownsFigure(u.voice)) ?? null : null;
  const kmLane = firstByRole('figure');
  const kmLead = kmOn && !HOOK && !UPPERS.length && !!MOTIF && MOTIF.register === 'lead' && ownFigure && !!kmLane && ownsFigure(voiceOf(kmLane));
  const kmKey = ((progression.root % 12) + 12) % 12;
  // the bar's chord as the key's seventh chord on its degree (root, third, fifth, seventh), and the key's scale
  const kmHarmony = (bar: number): MomentHarmony => {
    const d = chordAtBar(progression, bar).degree, sc = progression.scale;
    return { tones: [0, 2, 4, 6].map((k) => (kmKey + sc[(((d + k) % 7) + 7) % 7]) % 12), scale: sc.map((i) => (kmKey + i) % 12) };
  };
  /** the keys' own notes laid before a bar: the part's, or the lead's on its voice */
  const kmBefore = (bar: number): PlanEvent[] => kmPart ? events.filter((e) => upperEvents.has(e) && e.bar < bar && e.voice === kmPart.voice)
    : events.filter((e) => e.layer === 'keys' && e.bar < bar && kmLane && e.voice === voiceOf(kmLane));
  // the keys' laid notes as the level reads them: the last sixteen bars of them (the statement the moment follows)
  const kmLaid = (laid: PlanEvent[]) => { const last = Math.max(0, ...laid.map((e) => e.bar)); return laid.filter((e) => e.bar > last - 16).map((e) => ({ t: e.t, vel: Number(e.p.vel) })); };
  const kmIn = (span: { from: number; to: number } | null | undefined, bar: number) => !!span && bar >= span.from && bar < span.to;
  const kmNotes = (bar: number): { notes: MomentNote[]; kind: 'solo' | 'riff' } | null => {
    const P = KM.plan;
    if (!P) return null;
    if (kmIn(P.solo, bar)) {
      if (!KM.solo) {
        const laid = kmBefore(P.solo!.from);
        KM.solo = atKeysLevel(soloLine(seed, P.solo!.from, kmHarmony, laid.map((e) => Number(e.p.midi)).filter(Number.isFinite),
          kmPart ? (kmPart.range ?? FIGURE!.register)[0] : S.piano.low, kmPart ? (kmPart.range ?? FIGURE!.register)[1] : S.piano.high),
          kmLaid(laid), KEYS_MOMENTS.solo.level);
      }
      return { notes: KM.solo.filter((n) => n.bar === bar), kind: 'solo' };
    }
    if (kmIn(P.riff, bar) && kmLead) {
      if (KM.riff === null) {
        // only a stretch of one unchanged hook takes it: every return of the hook in the section so far the same notes
        // at the same places (a hook its moves have already varied is not the repetition the riff answers)
        const sec = arrangement.sections.find((x) => bar >= x.startBar && bar < x.startBar + x.bars)!;
        const laid = kmBefore(P.riff!.from).filter((e) => e.bar >= sec.startBar).sort((a, b) => a.t - b.t);
        // each return (the last one cut where the riff starts) against the first's same bars
        const every = Math.max(1, MOTIF!.returns), sig = (w: number, n: number) => laid.filter((e) => e.bar >= w && e.bar < w + n)
          .map((e) => `${e.bar - w}:${e.step}:${e.p.midi}`).join(' ');
        const returns: boolean[] = [];
        for (let w = sec.startBar + every; w < P.riff!.from; w += every) { const n = Math.min(every, P.riff!.from - w); returns.push(sig(w, n) === sig(sec.startBar, n)); }
        const unchanged = returns.length >= 1 && returns.every(Boolean) && sig(sec.startBar, every) !== '';
        // the hook as it was stated: its first statement's notes in the section, in their order
        const hook = laid.slice(0, MOTIF!.motif.degrees.length).map((e) => Number(e.p.midi));
        KM.riff = unchanged ? atKeysLevel(riffLine(P.riff!.from, P.riff!.to - P.riff!.from, kmHarmony, hook, S.piano.high), kmLaid(laid), KEYS_MOMENTS.riff.level) : false;
        if (!unchanged) P.said = P.said.map((x) => (x.startsWith('the second riff') ? `no second riff: the hook already moves in its stretch ${x.slice(x.indexOf('('))}` : x));
      }
      if (KM.riff) return { notes: KM.riff.filter((n) => n.bar === bar), kind: 'riff' };
    }
    return null;
  };
  const kmPlayed = (kind: 'solo' | 'riff', bar: number) => { if (!KM.played[kind].includes(bar)) KM.played[kind].push(bar); };
  const motifPerformer: MotifPerformer = { seed, S, progression, bassDevelopment, parts, arrangement, bars, beat, barSeconds,
    at, laneOn, voiceOf, push, bassChanges, ownFigure, pianoHall, pianoDelay, stabTimbre, tremolo, fx, stabWet,
    moment: kmLead ? (c) => {
      const m = kmNotes(c.bar);
      if (!m) return null;
      kmPlayed(m.kind, c.bar);
      return { notes: m.notes };
    } : undefined };
  const heldBassUntil = new Map<Lane, number>();
  // **The theme's glide lines** (round DNB-7): home is the key's own note folded into
  // the line's register, the room over it the register's; the first line plays to the
  // first breakdown after the first drop, the second (the switch-up, off a stream of its
  // own, the home kept) from what follows it.
  const glideHome = (() => {
    const pc = ((progression.root % 12) + 12) % 12;
    let m = pc + 12 * Math.round((S.register.subCenter - 2 - pc) / 12);
    while (m < S.register.subLow) m += 12;
    return m;
  })();
  // 10-06, hands-on: the line phrased (`src/glide.ts`), its statement and the switch-up's
  const PHRASED = glideOn ? [rollPhrased(String(seed)), rollPhrased(String(seed), ':switch')] : [];
  // the theme's riff (liquid-riffs-2, 10-08): one of the nearest riff entry's rows, by weight, off a stream of its own;
  // the switch-up rolls the same row's grammar again
  const RIFF = glideOn ? drawRiff(String(seed), placesOn ? placeAt('riff') : null) : null;
  const MINED = RIFF ? [rollMined(RIFF, String(seed)), rollMined(RIFF, String(seed), ':switch')] : [];
  // the phrase's held runs that press the kick's low duck, in theme seconds, and how deep (the riff row's `press`)
  const pressed: Array<{ from: number; to: number; db: number }> = [];
  // a scale degree over a home in the key, in semitones
  const degreeSemis = (home: number, degree: number): number => {
    const key = ((progression.root % 12) + 12) % 12;
    const idx = scale.indexOf((((home - key) % 12) + 12) % 12);
    if (idx < 0) return [0, 2, 3, 5, 7, 8, 10, 12][((degree % 7) + 7) % 7] + 12 * Math.floor(degree / 7);
    const at = idx + degree, oct = Math.floor(at / 7);
    return scale[((at % 7) + 7) % 7] + 12 * oct - scale[idx];
  };
  // a line off the pedal keeps its home on each chord's own root, in the same room
  const glideHomeAt = (c: BarContext) => {
    // the harmony's own home for the line under this chord (the phrase row's `bass`), where the keys set it
    if (c.chord.bassPc != null) return glideHome + ((c.chord.bassPc - glideHome % 12 + 18) % 12) - 6;
    if (glideWants?.pedal !== false) return glideHome;
    const pc = ((c.chord.rootMidi % 12) + 12) % 12;
    return glideHome + ((pc - glideHome % 12 + 18) % 12) - 6;
  };
  const glideSwitchAt = (() => {
    const secs = arrangement.sections;
    const d1 = secs.findIndex((x) => x.kind === 'drop');
    const bd = d1 < 0 ? -1 : secs.findIndex((x, i) => i > d1 && x.kind === 'breakdown');
    const back = bd < 0 ? -1 : secs.findIndex((x, i) => i > bd && ['drop', 'main', 'groove'].includes(x.kind));
    return back < 0 ? Infinity : back;
  })();
  const FIGURES: Record<string, FigureSource | null> = {
    recipeFigure: recipeFigureSource({ seed, UPPERS, FIGURE, streamFor, progression, at, beat, push,
      pinned: request.pin, events, upperEvents, phraseParameters, characters,
      moment: kmPart ? (c) => {
        const m = kmNotes(c.bar);
        if (!m || m.kind !== 'solo') return null;
        kmPlayed('solo', c.bar);
        return { part: kmPart, notes: m.notes, ringBeats: KEYS_MOMENTS.solo.ringBeats };
      } : undefined }),
    // A requested part replaces its role's mask, keeping its gate and palette.    // A requested part replaces its role's mask, keeping its gate and palette.
    // Separate random streams leave unrelated instruments' variation alone.
    recipeRhythm: recipeRhythmSource(rhythmPerformer),
    // MEASURED: four on the floor, all four slots within 1% of each other.    // MEASURED: four on the floor, all four slots within 1% of each other.
    kick(g, c) {
      if (!c.kickThisBar) return;
      // The break's own steps where the spell derived a broken kit, and four on
      // the floor where it did not. The fill belongs to the four-floor: a break
      // already says where its own extra kick goes, and a fourteenth-step fill
      // on top of one is two figures arguing.
      const originalHits = breakRow
        ? P.breakHits(c.r, breakBar(breakRow.m, c.bar), { ghost: 0.55, wobble: 0.01 })
        : P.kickPattern(c.r, { fill: c.isFillBar, sparse: false });
      const hits = kickPickupHits(rhythmPerformer, c) ?? originalHits;
      // Every lane of the group and not the first of them: a figure is one
      // decision and how many instruments take it is the style's. The record
      // has one kick lane, so this is one pass; a style that layers two plays
      // the same four on the floor on both, off one draw.
      for (const lane of g.lanes.filter((l) => laneOn(l, c.layers))) for (const h of hits) {
        const voice = voiceOf(lane);
        push(
          voice,
          at(c.bar, h.step),
          // `startHzSlow` is not in the table and never has been, in the base
          // or in either measured room, so on a slow theme this writes
          // `startHz: undefined` and kick.ts falls back to `K.startHz` — which
          // is the pitch every theme actually plays. Typing the settings in
          // round C is what turned that up; it is left exactly as it stands,
          // because changing it changes the record, and it is written down in
          // notes/TODO.md for Eugene's ear rather than fixed inside a
          // structural round. The bracket is what says "this key is not in the
          // shape and the miss is the point", and the cast is what lets the
          // checker keep saying so rather than refusing the line.
          {
            vel: h.vel,
            startHz: slow
              ? (S.kick as Record<string, number | undefined>)['startHzSlow']
              : S.kick.startHz,
            // under a drone on the floor, the soft kick (`Lane.floor`)
            ...onFloor(lane),
          },
          { bar: c.bar, step: h.step, layer: layerOf(voice) }
        );
      }
    },

    // One mined hat mask, read for up to three lanes: the offbeat eighths,
    // whichever of them opens, and — where a style puts its sixteenth lane on
    // this source, which the record does and house-v2 does not — everything
    // between them.
    hatMask(g, c) {
      const open = onSlot(g, 'open');
      const six = onSlot(g, 'sixteenth');
      const hits = P.hatPattern(c.r, hatTemplate, {
        openHat: !!(open && c.layers[open.lane.gate as string]) && c.r.chance(S.groove.openHatChance + (c.isFillBar ? 0.3 : 0)),
        sixteenths:
          !!six &&
          !!c.layers[six.lane.gate as string] &&
          shape.sixteenths !== false &&
          (shape.sixteenths === true || D.sixteenthHats[density]),
        corpus: CORPUS,
        settings: S,
      });
      for (const h of hits) {
        const on = onSlot(g, h.slot);
        if (!on || !laneOn(on.lane, c.layers)) continue;
        // MEASURED: hats sit 5-10 ms ahead of the grid.
        const t = Math.max(0, at(c.bar, h.step) - S.hatNudge);
        push(
          on.voice,
          t,
          {
            vel: h.vel,
            pan: c.r.float(-S.space.hatPan, S.space.hatPan),
            haas: c.r.float(0.002, S.space.hatHaas),
            ...trimOf(on.lane, on.voice),
          },
          { bar: c.bar, step: h.step, layer: layerOf(on.voice) }
        );
      }
    },

    // A lane with a figure of its own, off a table of its own. Round K6: the
    // hat mask says where the *hats* are, and a sixteenth lane taking whatever
    // it leaves over is a lane that is silent whenever the mined figure happens
    // to be all offbeats — which is most of them. `catalogue.sixteenthMasks` is
    // what the reference sets put between the offbeats, over the whole mined
    // table instead of over the one mask the hats drew, and the draw is off
    // `<seed>::sixteenth`, a stream of its own.
    sixteenthMask(g, c) {
      if (!sixteenthTemplate) return;
      // **Off under a broken kit** (09-20). The sixteenth lane's part is the
      // air between the offbeats and it is written for a kick on all four; over
      // a break the kick is already speaking in sixteenths, and a shaker
      // filling in behind it is the difference between a figure and a mess.
      // Eugene on the two cards this plays: "too complex and hardly
      // listenable", "no musical value in this particular clip". It returns
      // before the draw, so a broken theme consumes nothing from the bar's
      // stream here; no four-floor theme reaches this line at all.
      if (!sixteenthsPlay) return;
      const hits = P.sixteenthPattern(c.r, sixteenthTemplate, { settings: S });
      // (round top-lanes, T13 and T23) the leaned figure in the bars its marks give it (round a section change), and
      // every second bar of a pair from the section's start its B: played off a stream of its own, the mined figure's
      // draws still taken from the bar's, so nothing else moves
      const second = (c.bar - c.section.startBar) % 2 === 1;
      const marked = !!LANE_PLAN?.lean?.bars.includes(c.bar);
      const turnedSteps = LANE_PLAN?.breath && second ? (marked ? LANE_PLAN.breath.steps : LANE_PLAN.breath.plain)
        : marked ? LANE_PLAN!.lean!.steps : null;
      const lr = turnedSteps ? new Rng(`${seed}::top-lanes:bar:${c.bar}`) : null;
      const turned = turnedSteps && lr ? turnedSteps.map((x) => ({ step: x.step, vel: Math.min(1, x.level * (1 + lr.float(-S.groove.hatVelocityCv, S.groove.hatVelocityCv))) })) : null;
      for (const lane of g.lanes.filter((l) => laneOn(l, c.layers))) for (const h of hits) {
        const voice = voiceOf(lane);
        const t = Math.max(0, at(c.bar, h.step) - S.hatNudge);
        // A hand drum plays its own phrase (`handHits`, below), drawn off streams of its own; the bar's stream is
        // drawn here as it always was, so nothing else of the bar moves.
        if (HAND_ROW && HAND_ROW.voices.includes(voice)) { c.r.float(); c.r.float(); continue; }
        if (turned) { c.r.float(); c.r.float(); continue; }
        push(
          voice,
          t,
          {
            vel: h.vel,
            pan: c.r.float(-S.space.hatPan, S.space.hatPan),
            haas: c.r.float(0.002, S.space.hatHaas),
            ...leaned(lane, voice),
          },
          { bar: c.bar, step: h.step, layer: layerOf(voice) }
        );
      }
      if (turned && lr) for (const lane of g.lanes.filter((l) => laneOn(l, c.layers))) for (const h of turned) {
        const voice = voiceOf(lane);
        if (HAND_ROW && HAND_ROW.voices.includes(voice)) continue;
        push(voice, Math.max(0, at(c.bar, h.step) - S.hatNudge),
          { vel: h.vel, pan: lr.float(-S.space.hatPan, S.space.hatPan), haas: lr.float(0.002, S.space.hatHaas), ...leaned(lane, voice) },
          { bar: c.bar, step: h.step, layer: layerOf(voice) });
      }
      if (HAND_ROW) for (const lane of g.lanes.filter((l) => laneOn(l, c.layers))) {
        const voice = voiceOf(lane);
        if (HAND_ROW.voices.includes(voice)) handHits(lane, voice, c, leaned(lane, voice));
      }
    },

    // MEASURED: two and four, soft — only 1.13x the downbeat energy.
    //
    // Under a broken kit it is the break's own snare instead, ghosts and all,
    // and `clap.on` does not hold it: that number is a measured property of one
    // deep house room's *clap* — the sub room plays none — and it has nothing
    // to say about whether a break has a snare in it. A break without one is a
    // four on the floor with the kick moved.
    backbeat(g, c) {
      if (!breakRow && !S.clap.on) return;
      const hits = breakRow
        ? P.breakHits(c.r, breakBar(breakRow.s, c.bar), { ghost: 0.45, wobble: 0.04 })
        : P.clapPattern(c.r, { ghost: true, settings: S });
      for (const lane of g.lanes.filter((l) => laneOn(l, c.layers))) for (const h of hits) {
        const voice = voiceOf(lane);
        push(voice, at(c.bar, h.step), { vel: h.vel, ...trimOf(lane, voice) }, { bar: c.bar, step: h.step, layer: layerOf(voice) });
      }
    },

    // A sustained line: each change is held until the next, across the bar
    // line, so the level between kicks never reaches zero.
    bassMask(g, c) {
      const changes = P.capChanges(
        bassForBar(c.bar, c.chordChanged),
        bassBudget + (c.chordChanged ? 1 : 0)
      );
      for (const lane of g.lanes.filter((l) => laneOn(l, c.layers))) bassChanges(lane, c, changes);
    },

    // The rhythmic / melodic lane: the mined stab grid, or the figure the
    // timbre brings with it. One call per lane of the group, because how many
    // instruments take a figure is the style's decision and not this file's.
    stabMask(g, c) {
      if (!c.keysSection) return;
      for (const lane of g.lanes.filter((l) => laneOn(l, c.layers))) stabLane(lane, c);
    },

    // The drone: the voicing, held, when the chord changes.
    chord(g, c) {
      // where the keys set the harmony, the bed is theirs: common tones held, one voice moving, thinned round a landing
      if (keysPlan) { if (c.padSection) for (const lane of g.lanes.filter((l) => laneOn(l, c.layers))) (ambientPlan ? ambientLane : bedLane)(lane, c); return; }
      const entering = continuity && c.padSection && !timeline[c.bar-1]?.layers.includes(droneGate!);
      // **The journey's outro is the bed's** (PLAN-AMBIENT Phase 6, the second pass): a bed that comes back in its outro
      // mid-chord strikes where it comes back, held to the chord's end. Without a contour's continuity it waited for the
      // next chord, and the never-silent pass stops eight bars short of a theme's end: seed 6 theme 2 stood 19 s at
      // -46 LUFS from its outro's first bar, the bed's gate on and nothing struck.
      const back = !entering && !c.chordChanged && !!journeyRow && c.section.kind === 'outro' && c.padSection && !timeline[c.bar-1]?.layers.includes(droneGate!);
      if (!c.padSection || (!c.chordChanged && !entering && !back)) return;
      const toChange = back ? (() => { let b = c.bar + 1; while (b < bars && chordAtBar(progression, b) === c.chord) b++; return b - c.bar; })() : undefined;
      for (const lane of g.lanes.filter((l) => laneOn(l, c.layers))) droneLane(lane, c, toChange);
    },

    /**
     * **The theme, stated and developed** (PLAN-MOTIF T1). The figure source a
     * lane reads when this track has a theme and this is the register that
     * states it — the lead lane or the bass lane, by the theme's own die.
     *
     * What happens in a bar is three questions and no more:
     *
     *   **does this section state it at all?** `placementOf` is the grammar's
     *   table — stated in the groove, fragmented in the build, whole in the
     *   drop, absent in the breakdown so the return is an event, echoed in the
     *   outro — and an absent one writes nothing.
     *   **is this bar inside a statement?** The theme comes back every
     *   `returns` bars, which is drawn out of the family's own box, and it
     *   occupies the first bars of each return for as long as its cell is.
     *   **which move?** One draw per return, off a stream of its own, over the
     *   weights the section allows. A sequence is handed the step from this
     *   chord's own degree to the next one's, which is what makes it land on
     *   the next chord rather than near it.
     */
    motif(g, c) {
      for (const motif of playedMotifs) {
        const role = motif.register === 'bass' ? 'bassline' : 'figure';
        const lanes = g.lanes.filter(l => l.role === role);
        // under the hook the figure is the hook's: a lead motif's bars play the hook (trance-1)
        if (HOOK && role === 'figure') { if (c.keysSection) for (const lane of lanes.filter((l) => laneOn(l, c.layers))) hookLane(lane, c); continue; }
        if (lanes.length) {
          const from = events.length;
          performMotif(motifPerformer, motif, { ...g, lanes }, c);
          if (request.pin?.role === role) for (let i = from; i < events.length; i++) events[i].part = request.pin.id;
        }
      }
    },

    // A held bass: the chord root sustained until the chord, the harmonic loop
    // or the lane's gate changes. The bass lanes read this figure instead of
    // their mask when a request asks for a held line (`wants.figures.bassline`
    // with `articulation: 'held'`); it is vocabulary for recipes, and nothing
    // ordinary draws it.
    // **The glide line** (round DNB-7, `src/glide.ts`; the riff's phrase since 10-07):
    // in a drop, the drawn riff row's phrase of held runs, each one note whose pitch
    // follows its path (`bend`) through the line's register; outside the drops the
    // phrased cells (a build's pickup, an outro's bars).
    glide(g, c) {
      if (!PHRASED.length || !RIFF) return;
      const second = c.section.index >= glideSwitchAt;
      const line = second ? PHRASED[1] : PHRASED[0];
      const inSection = c.bar - c.section.startBar;
      const sec = arrangement.sections[c.section.index];
      const drop = c.section.kind === 'drop' || c.section.kind === 'main' || c.section.kind === 'groove';
      // how the line plays: the riff row's `play` (10-07); the register's ceiling is the room's, the floor the row's
      const PL = RIFF.play, ART = RIFF.articulation, PHRASE = RIFF.phrase, ceiling = S.register.subCeiling + PL.ceilingOver;
      const accentAt = (s: number): number => (PL.accent.steps.includes(s) ? PL.accent.on : PL.accent.off);
      // the pair on the grid, where the row's `play.pairClock` states it: a voice that declares the pair's rate and
      // phase takes the grid's rate and the phase that puts its troughs where the row says, from the note's theme
      // time; the rate rides the grid with the note on a tempo ride (`gridRates`). A rate the voice's control would
      // clamp is not written: its troughs would leave the grid, and the pair keeps its own spacing there.
      const onClock = (e: { voice: string; t: number }): Record<string, unknown> => {
        const controls = BY_NAME[e.voice]?.controls, hz = controls?.subBeatHz, ph = controls?.subBeatPhase;
        if (!PL.pairClock || !hz || !ph) return {};
        const at = pairClockAt(PL.pairClock, beat, e.t);
        if (at.hz >= hz.min && at.hz <= hz.max) return { subBeatHz: at.hz, subBeatPhase: at.phase, gridRates: ['subBeatHz'] };
        clampedClock(RIFF.id, e.voice, at.hz, hz);
        return {};
      };
      if (drop) {
        // A phrase run is emitted once, with its entire path across bar lines.
        // Continued bars must not restart either its envelope or its body.
        const step = barSeconds / 16, home = glideHomeAt(c);
        const floor = home >= PL.floor && home <= ceiling ? Math.min(PL.floor, home - ART.lowerNeighbor) : PL.floor;
        const fold = (semis: number): number => foldInto(home + semis, floor, ceiling);
        const clipped = (path: number[], end: number): number[] => {
          const out = path.slice(0, 2);
          for (let i = 2; i < path.length; i += 2) {
            if (path[i] < end) { out.push(path[i], path[i + 1]); continue; }
            const u = (end - path[i - 2]) / (path[i] - path[i - 2]);
            out.push(end, path[i - 1] + u * (path[i + 1] - path[i - 1]));
            return out;
          }
          out.push(end, path[path.length - 1]);
          return out;
        };
        // the phrase's gestures at their knobs (the liquid knobs, 10-07; the liquid desk, 10-08): V's at the defaults,
        // where `x × 1` and `g × 1 + 0` are the identity — the scoop of the pitch knots' offsets (Zephyr's), the
        // swell of the level knots (Tide's), the pair on the holds (Tide's), the edge of the body accents, the press
        // (Ember's), and the after-kick gesture's flick and sag at theirs
        const K = PHRASE.knobs;
        const scoop = knobAt(K.scoop), swell = knobAt(K.swell), pairOnHold = knobAt(K.pairOnHold), edge = knobAt(K.edge), pressDb = knobAt(K.pressDb);
        const afterKick = PHRASE.afterKick ? afterKickAt(PHRASE.afterKick) : null;
        // the riff's level against the place's line (its `trimDb`), on each note's gain; none on V's
        const trim = PHRASE.trimDb ? 10 ** (PHRASE.trimDb / 20) : null;
        // **The plan's phrase** (liquid-space, 10-11): a half-time phrase plays the bass's half-time sentence on the
        // riff's own voice and register (`BassAnswersRow.halfTime`); a phrase whose end the plan answers rests or glides
        // there, run by run, whatever riff the theme drew. Decided before the kit pass, from the same plan the kit plays.
        const halfTime = !!BASS_ANSWERS && barState?.[c.bar] === 'half-time';
        const inPhrase = inSection - Math.floor(inSection / 8) * 8;
        const answer = devPlan && BASS_ANSWERS && !halfTime ? devPlan.bass.find((b) => b.phrase === c.bar - inPhrase) ?? null : null;
        const sentence = halfTime ? (BASS_ANSWERS!.halfTime.find((h) => h.id === devPlan?.halfTimeBass) ?? BASS_ANSWERS!.halfTime[0]).phrase : null;
        const phraseRuns = sentence ? minedPhraseRuns(sentence, MINED[0], inSection) : minedPhraseRuns(PHRASE, second ? MINED[1] : MINED[0], inSection);
        for (const written of phraseRuns) {
          // after the kick (liquid-k10): a run held flat and without its pair from the kick through the snare flicks
          // on the kick and sags through the snare, riding its own path; the sag is lifted over the register's floor.
          // It is judged on the written path and joins the residual, so the scoop below scales it with the rest
          let run = afterKick && !halfTime ? withAfterKick(written, afterKick, PL.floor - afterKick.underFloorSt - fold(0)) : written;
          // ...and never across a chord change, where the keys set the harmony: a held run stops where the home moves
          let length = Math.min(run.len, ((sec?.bars ?? 0) - inSection) * 16 - run.step, toChange(c.bar * 16 + run.step));
          if (answer) {
            // the run's start in the plan's phrase, in sixteenths: a rest ends it on the last bar's rest step (and a run
            // that would start after it is not played: the next phrase enters fresh); a glide rises across the gap
            const from = inPhrase * 16 + run.step;
            if (answer.mode === 'rest') {
              const rest = 7 * 16 + (answer.step ?? 12);
              if (from >= rest) continue;
              length = Math.min(length, rest - from);
            } else {
              const a = 7 * 16 + (answer.fromStep ?? 8) - from, b = Math.min(length, 8 * 16 - from);
              if (b > Math.max(0, a)) run = withEndGlide(run, Math.max(0, a), b, answer.semis ?? 5);
            }
          }
          if (length <= 0) continue;
          const dur = length * step - PL.phraseGapS;
          if (dur < 0.05) continue; // Do not let the voice's minimum extend past a section boundary.
          // the run's knots, in sixteenths from its start, as seconds; the pitch over the run's own note. The
          // register is chosen once: home folds as the line's notes do, and the anchors keep their rolled
          // intervals over it, so a gesture between two notes is never turned over by folding them apart, and
          // the residual rides its own anchor, never a knot folded on its own (liquid-fix, 10-07). The scoop
          // scales the residual alone, never the anchors (liquid-desk, 10-07)
          const folded = fold(0), base = folded + run.anchors[0][1];
          const bend = clipped(runPitch(run, scoop).flatMap(([at, semis]) => [at * step, folded + semis - base]), dur);
          const level = clipped(run.level.flatMap(([at, gain]) => [at * step, Math.max(0, Math.min(2, gain * swell + (1 - swell)))]), dur);
          const pair = clipped(run.pair.flatMap(([at, share]) => [at * step, share * pairOnHold]), dur);
          const bodyCurve = run.body ? clipped(run.body.flatMap(([at, gain]) => [at * step, Math.max(0, Math.min(8, gain * edge + (1 - edge)))]), dur) : null;
          // the line steps aside under each backbeat it spans, across its bar lines
          const dips: number[] = [];
          for (let bar = 0; bar * 16 < run.step + length; bar++) for (const s of PL.dips.steps) {
            const hit = bar * 16 + s;
            if (hit >= run.step && hit < run.step + length) dips.push(+((hit - run.step) * step - PL.dips.earlyS).toFixed(4), PL.dips.db);
          }
          const entrance = minedEntrance(RIFF, run.step, 0);
          if (run.press) pressed.push({ from: at(c.bar, run.step), to: at(c.bar, run.step) + dur, db: pressDb });
          for (const lane of g.lanes.filter((l) => laneOn(l, c.layers))) {
            const from = events.length;
            bassChanges(lane, c, [{ step: run.step, interval: 0 }], [accentAt(run.step)], null, { midis: [base], seconds: [dur] });
            for (let k = from; k < events.length; k++) {
              const controls = BY_NAME[events[k].voice]?.controls, extent = pairOf(events[k].voice)?.level;
              // held under the voice's own ceiling for a pair, where a share over one would ask past it
              const ceiling = controls?.subBeatLevel?.max ?? 0.75;
              const subBeatCurve = typeof extent === 'number' && extent > 0 ? pair.map((v, i) => i % 2 ? Math.min(ceiling, v * extent) : v) : null;
              // the contours resume where a seek finds the note held (`curveDuration`, the note's whole length)
              events[k].p = { ...events[k].p, bend, slideFrom: undefined, dips, release: PL.release.resting,
                directEnvelope: { kind: 'points', curve: level }, curveDuration: dur,
                ...(entrance && controls?.subEntryLevel ? entrance : {}), ...(subBeatCurve ? { subBeatCurve } : {}),
                ...(bodyCurve ? { bodyCurve } : {}), ...(trim ? { gain: (events[k].p.gain ?? 1) * trim } : {}), ...onClock(events[k]) };
            }
          }
        }
        return;
      }
      // the phrased cells where the line plays outside the drops (a build's pickup, an outro's bars); the drops play the phrase above
      const notes = phrasedInSection(line, c.section.kind, inSection, sec?.bars ?? 0);
      if (!notes.length) return;
      const step = barSeconds / 16;
      const home = glideHomeAt(c);
      const midis = notes.map((n) => foldInto(home + degreeSemis(home, n.degree), PL.floor, ceiling));
      // a note that slides in: the one before it holds to it, so the voice glides there
      // legato inside a phrase: a note holds to the next one when the gap is a beat or less, so the sub is one line, not a pulse
      const seconds = notes.map((n, i) => {
        const next = notes[i + 1];
        const held = next?.slide ? (next.step - n.step) * step + PL.legato.slideOverS
          : next && next.step - (n.step + n.len) <= PL.legato.gapSteps ? (next.step - n.step) * step * PL.legato.joined
          : n.len * step * PL.legato.detached;
        // never across a chord change, where the keys set the harmony
        return Math.min(held, toChange(c.bar * 16 + n.step) * step);
      });
      const changes = notes.map((n) => ({ step: n.step, interval: 0 }));
      const accents = notes.map((n) => accentAt(n.step));
      const from = events.length;
      for (const lane of g.lanes.filter((l) => laneOn(l, c.layers))) bassChanges(lane, c, changes, accents, null, { midis, seconds });
      if (PL.pairClock) for (let k = from; k < events.length; k++) events[k].p = { ...events[k].p, ...onClock(events[k]) };
    },

    heldBass(g, c) {
      for (const lane of g.lanes.filter(l => laneOn(l, c.layers))) {
        if (c.bar < (heldBassUntil.get(lane) ?? -1)) continue;
        let end = c.bar + 1;
        const loop = Math.floor(c.bar / loopBars);
        while (end < bars && chordAtBar(progression, end) === c.chord
          && Math.floor(end / loopBars) === loop
          && laneOn(lane, layersAtBar(arrangement, end).layers)) end++;
        bassChanges(lane, c, [{ step: 0, interval: 0 }], null, (end - c.bar) * barSeconds);
        heldBassUntil.set(lane, end);
      }
    },

    // The section glue does not fire bar by bar: it fires at a boundary, and
    // it is written after the loop below, where the sections are.
    glue: null,
  };

  // How often the root walks, by the nearest place (none at the house).
  const walkRow = placesOn ? placeAt('walk') : null;
  const walks = new Map<number, number>();
  function walkOfBar(c: BarContext): number {
    if (!walkRow || !(walkRow.rate > 0)) return 0;
    let w = walks.get(c.bar);
    if (w === undefined) {
      let b = c.bar + 1;
      while (b < c.bar + 16 && chordAtBar(progression, b) === c.chord) b++;
      w = walkAt(String(seed), c.bar, walkRow.rate, c.chord, chordAtBar(progression, b), scale, c.chordChanged);
      walks.set(c.bar, w);
    }
    return w;
  }

  /**
   * **One bar of a bass line, whichever figure wrote it.** The mined mask
   * writes the changes and so does the theme, and what happens to them here —
   * the hold across to the next change, the low trim, the legato slide into a
   * neighbour — is the same in both cases and is written once.
   *
   * `accent` is the theme's own shape where there is one: an accent multiplies
   * the velocity the line already had rather than replacing it, so a motif is
   * played by the bass and is not a second bass underneath it.
   */
  function bassChanges(lane: Lane, c: BarContext, changes: P.BassChange[], accent: number[] | null = null, heldSeconds: number | null = null, phrase?: { midis: number[]; seconds: number[] }) {
    const voice = voiceOf(lane);
    // The walking root (round DNB-2, `src/walk.ts`): the bar's root notes
    // moved inside a chord that holds, where the place walks — the figure's
    // other notes (its fifth, its pickup off another degree) stay where the
    // chord puts them, so the line stays in the key; a row's own phrase and a
    // held note across the chord keep the chord's root.
    const semis = !phrase && heldSeconds == null ? walkOfBar(c) : 0;
    changes.forEach((ch, i) => {
      const nextStep = i + 1 < changes.length ? changes[i + 1].step : 16 + (changes[0]?.step ?? 0);
      const dur = phrase?.seconds[i] ?? heldSeconds ?? Math.max(0.09, ((nextStep - ch.step) / 4) * beat);
      const midi = phrase?.midis[i] ?? (semis && !(ch.interval ?? 0)
        ? walked(P.bassNote(c.chord, ch, S), semis, S.register.subLow, ch.octave ? S.register.subCeiling : S.register.subHigh)
        : P.bassNote(c.chord, ch, S));
      const previous = phrase ? lastRecipeBassNote.get(lane) : undefined;
      const previousMidi = phrase ? previous?.p.midi ?? null : lastBassMidi;
      const time = at(c.bar, ch.step);
      // **A slide is from a note the line is still on** (the deep review of
      // 10-08, B13): the bass slid in from whatever note it last played, and
      // where it had rested since — a section without it, a breakdown — that
      // was a note 8 to 16 bars gone. The note before has to have ended no
      // more than a beat before this one starts; the line's own rests (a
      // sixteenth, a step off the bar line) still slide.
      const near = previousMidi != null && Math.abs(midi - previousMidi) <= 12
        && (phrase ? !!previous && time <= previous.t + Number(previous.p.dur) + 1e-6 : time <= lastBassEnd + beat + 1e-6);
      if (previous && previous.t + Number(previous.p.dur) > time) {
        // A developed cell may restart before the preceding cell's last
        // nominal duration ends. End it at the actual next note, once known.
        previous.p.dur = Math.max(0.01, time - previous.t);
      }
      push(
        voice,
        at(c.bar, ch.step),
        {
          midi,
          dur,
          vel: (ch.step === 0 ? 0.95 : 0.88) * P.bassLowTrim(midi, S) * (accent ? accent[i] ?? 1 : 1),
          // Legato: the line is one instrument, so every change inside it
          // slides rather than restarting.
          slideFrom: near && midi !== previousMidi ? previousMidi : undefined,
        },
        { bar: c.bar, step: ch.step, layer: layerOf(voice), note: noteName(midi),
          ...(request.pin?.role === 'bassline' ? { part: request.pin.id } : {}) }
      );
      lastBassMidi = midi;
      lastBassEnd = time + dur;
      if (phrase) lastRecipeBassNote.set(lane, events[events.length - 1]);
    });
  }

  /**
   * One figure lane's bar.
   *
   * **Which instrument, asked of the registry** — in the record this is always
   * `keys` or `piano`, because every timbre house-v1 can draw is one of those
   * two's own or one they stand in front of as a legacy alias; in a widened
   * catalogue it is whichever voice makes the timbre that was drawn, and the
   * layer, the bus and the level come off the same descriptor, so nothing else
   * in the chain has to be told.
   */
  const STAB_SHAPE = STAB_SHAPE_ROWS.ring;
  const stabShapeOn = switchOn(style, 'stabShape') && bpm >= STAB_SHAPE.leastBpm;
  // **The stab lane's fixed punch, its ways out** (round stab-punch, `src/stab-punch.ts`; sketches for his ear, played only
  // by a sketch build or a lab): a theme whose lane strikes at most `mostHits` chords a bar, from the row's tempo up.
  const PUNCH = punchSketch(switchOn(style, 'stabPunch') ? 'd' : null);
  const PR = STAB_PUNCH_ROWS.sketch;
  // (c) the phrase's space by Tide: nought dry and tight, one short hits in an open room with the echoes thrown
  const punchSpace = tideSpace(PR, bias.spell.tide);
  let punchy: boolean | null = null;
  const punchTheme = () => (punchy ??= bpm >= PR.leastBpm && Math.min(stabsForBar(0).length, maxStabs) <= PR.mostHits);
  const punchStrike = (voice: string, bar: number, step: number, notes: number[], p: Partial<NoteParams>, spread = 0, punch?: PlanEvent['punch']) => {
    notes.forEach((midi, i) => push(voice, at(bar, step) + i * spread,
      { midi, preset: stabTimbre, tremolo, delay: 0.28 * fx.delay, reverb: stabWet, ...p, vel: (p.vel ?? 1) * (1 - i * 0.05) } as NoteParams,
      { bar, step, layer: layerOf(voice), note: noteName(midi), ...(punch ? { punch } : {}) }));
  };
  const raised = (voicing: readonly number[], up: number) => {
    const sorted = [...voicing].sort((a, b) => a - b), k = Math.min(Math.max(0, up), Math.max(0, sorted.length - 1));
    return sorted.map((m, i) => (i < k ? m + 12 : m)).sort((a, b) => a - b);
  };
  /** A bar of the sketch: true where it wrote the bar (or left it empty), false where the bar plays as today. */
  function punchBar(voice: string, c: BarContext, kept: P.Stab[], silent: boolean, bedHolds: boolean): boolean {
    const first = kept[0] ?? stabsForBar(0)[0];
    if (!first) return false;
    const anchor = first.step, baseVel = first.vel, len = Math.max(0.12, (shape.stabLen ?? first.len) * 0.25 * beat);
    const chord = c.chord.voicing;
    const sectionEnd = c.section.startBar + c.section.bars;
    // (d) the scene decides (the count: a punch over a bed, over a held scene with no bed in the bar, or in the air with
    // nothing under it): where the bed holds the bar it steps back (a); over a held scene with no bed, a voice that can
    // hold breathes the chord (b); in the air, or with a struck voice, it speaks in phrases (c)
    // ...and a bar with no kick and no bed (a breakdown, an intro) has the lane alone: there a phrase's whole bars of rest
    // are silence, so the chord breathes instead (c and d)
    const heldScene = composition?.trace.texture?.is === 'sustained' || scene === 'drone-forward';
    const alone = !c.kickThisBar && !bedHolds;
    // (d, pass 2) where a voice that holds could breathe and the groove could take a phrase alike, the birds lean it
    // (`phraseLean`: Spark's movement and Ember's tempo toward the phrase, a held scene toward the breath), never a die
    const holds = !TIMBRES[stabTimbre]?.struck;
    const leanPhrase = phraseLean(PR, bias.spell as unknown as Record<string, number>, heldScene, HOUSE as unknown as Record<string, number>, HOUSE_OUTER as unknown as Record<string, number>) > 0;
    const way = PUNCH === 'c' ? (alone ? 'b' : 'c') : PUNCH !== 'd' ? PUNCH : bedHolds ? 'a' : alone ? 'b' : holds && !leanPhrase ? 'b' : 'c';
    if (way === 'a') {
      // (a) the lane steps back where a bed holds the bar (the pad, the bass and the drums carry it); elsewhere today's
      // punch (a held scene's texture alone is no bed: stepping back there left drums and bass bare)
      return bedHolds;
    }
    if (silent) return false;
    if (way === 'b') {
      // (b) the chord breathes: held across two bars (one where the harmony moves on), swelling in and opening
      if (bedHolds) return true;
      const k = c.bar - phraseAt(c.bar).start;
      if (k % PR.swell.bars !== 0) return true;
      let bars = Math.min(PR.swell.bars, sectionEnd - c.bar);
      for (let b = 1; b < bars; b++) { const next = chordAtBar(progression, c.bar + b); if (next.voicing.join() !== chord.join()) { bars = b; break; } }
      const D = bars * barSeconds;
      const struckVoice = !!TIMBRES[stabTimbre]?.struck;
      if (struckVoice) { punchStrike(voice, c.bar, 0, chord, { dur: D * 0.95, vel: PR.swell.struckVel }, first.spread, 'ring'); return true; }
      const W = PR.swell;
      punchStrike(voice, c.bar, 0, chord, { dur: D * 0.98, vel: W.vel, release: W.release,
        gainPath: [0, 0, +(W.rise * D).toFixed(3), 1, +(0.8 * D).toFixed(3), 0.85, +D.toFixed(3), W.tail],
        lpPath: [0, W.openFrom, +(W.open * D).toFixed(3), W.openTo] } as Partial<NoteParams>, 0, 'swell');
      return true;
    }
    if (way === 'c') {
      // (c) a phrase: the call on the theme's own punch, the answer moved through the bar onto a strong beat, then rests
      const ph = phraseAt(c.bar, PR.phrase.bars);
      const shapes = PR.phrase.shapes;
      const shaped = shapes[new Rng(`${seed}::punchphrase:${ph.start}`).int(0, shapes.length)];
      // (pass 2) its space by Tide: low, dry and tight, a groove part; high, the hit shorter and the room open, and the
      // phrase's first call and its close thrown into the echo, so the repeats thread through the rests (never an answer:
      // the rests stay readable, and no new clock). The level is the mix's (`set-plan.ts` `stabCeiling`).
      const u = punchSpace, S2 = PR.space;
      const room = +(S2.reverb[0] + (S2.reverb[1] - S2.reverb[0]) * u).toFixed(4);
      const k = c.bar - ph.start;
      const firstCall = shaped.findIndex((b) => b.some((h) => h.step === 'anchor'));
      const lastBar = shaped.reduce((a, b, i) => (b.length && ph.start + i < ph.end ? i : a), -1);
      const taken = new Set<number>();
      const hits = shaped[k] ?? [];
      hits.forEach((h, j) => {
        const step = Math.max(0, Math.min(15, stepOf(h, anchor)));
        if (taken.has(step)) return;
        taken.add(step);
        const v = h.low ? [...chord].sort((x, y) => x - y).slice(0, -1) : raised(chord, h.up ?? 0);
        const call = h.step === 'anchor', close = k === lastBar && j === hits.length - 1;
        const thrown = u > 0 && ((call && k === firstCall) || close);
        const sends = thrown ? throwSends(PR, u, room) : { delay: 0, reverb: room };
        punchStrike(voice, c.bar, step, v, { dur: +(len * (1 - S2.short * u)).toFixed(4), vel: baseVel * h.vel, ...sends }, first.spread, close ? 'close' : call ? 'call' : 'answer');
      });
      return true;
    }
    return false;
  }
  function stabLane(lane: Lane, c: BarContext) {
    if (HOOK) { hookLane(lane, c); return; }
    const voice = voiceOf(lane);
    if (ownFigure) {
      if (pianoRole === 'arp') {
        // (a) The minimal arpeggio: chord tones with the ninth, one at a time,
        // and — this is most of what makes it deep house — not every bar.
        const ph = phraseAt(c.bar);
        const opens = c.bar === ph.start || new Rng(`${seed}::arpbar:${c.bar}`).chance(PI.arpBarChance);
        if (!opens) return;
        const contour = new Rng(`${seed}::arpphrase:${ph.n}`).pickWeighted(P.ARP_CONTOURS)!;
        const pool = P.pianoPool(c.chord, progression, PI.low, PI.high);
        const figure = P.pianoArp(new Rng(`${seed}::arp:${c.bar}`), pool, {
          maxNotes: Math.min(4, maxStabs + 1),
          contour,
        });
        for (const n of figure) {
          push(
            voice,
            at(c.bar, n.step),
            { midi: n.midi, dur: beat * 1.5, vel: n.vel, hall: pianoHall, delay: pianoDelay },
            { bar: c.bar, step: n.step, layer: layerOf(voice), note: noteName(n.midi) }
          );
        }
        return;
      }
      if (!melody) return;
      // (b) The simple melody: it enters after a section's first phrase, and in
      // a breakdown it either plays alone or rests — a melody and a pad both
      // filling a breakdown is two things saying the same thing.
      const inSection = c.bar - c.section.startBar;
      const play = c.section.kind === 'breakdown' ? !c.padSection : inSection >= 8;
      if (!play) return;
      // `melodyVaried!`: the phrase and its one small change are written
      // together in the one block above, so a theme with a melody has both.
      const inBar = c.bar - phraseAt(c.bar).start;
      const phrase = inBar >= 4 ? melodyVaried! : melody;
      const inPhrase = inBar % melodyBars;
      for (const n of phrase) {
        if (n.bar !== inPhrase) continue;
        // A strong position belongs to the chord.
        const midi = n.strong ? P.snapToChord(n.midi, c.chord) : n.midi;
        push(
          voice,
          at(c.bar, n.step),
          { midi, dur: beat, vel: n.vel, hall: pianoHall, delay: pianoDelay },
          { bar: c.bar, step: n.step, layer: layerOf(voice), note: noteName(midi) }
        );
      }
      return;
    }
    // **The stab's shape in front** (`src/stab-shape.ts`, his verdicts 10-31): from the row's tempo up, a bar the cap cuts to
    // its front (beat 1 and beat 2, then nothing) is left to the bed, the bass and the drums; a stab that plays walks its
    // chord bar to bar and strikes its later hits softer. (The bar's dice are drawn either way, so nothing after moves.)
    // ...and where no bed holds the bar (its section rolled the keys alone), the cap keeps the mask's hits spread over the
    // bar instead of its first ones, so the chord still carries the harmony, never as beat 1 and beat 2 and nothing
    const all = stabsForBar(c.bar), first = all.slice(0, maxStabs);
    const front = stabShapeOn && cutToFront(STAB_SHAPE, all, first);
    const bedHolds = c.padSection && !!droneGate && !!c.layers[droneGate];
    const silent = front && bedHolds;
    const kept = front && !bedHolds ? spreadHits(all, maxStabs) : first;
    const barInPhrase = c.bar - phraseAt(c.bar).start;
    // the bar's dice, drawn as ever, one a hit, before anything plays (`src/stab-punch.ts`'s sketches read them too)
    const plays = kept.map(() => c.r.chance(S.groove.stabChance + 0.3));
    if (PUNCH && punchTheme() && punchBar(voice, c, kept, silent, bedHolds)) return;
    let struck = 0;
    for (const [k, st] of kept.entries()) {
      if (!plays[k]) continue;
      if (silent) continue;
      const chord = st.top ? c.chord.voicing.slice(-3) : c.chord.voicing;
      const voicing = stabShapeOn ? walkedVoicing(STAB_SHAPE, chord, barInPhrase) : chord;
      const later = stabShapeOn && struck++ > 0 ? STAB_SHAPE.laterVel : 1;
      const dur = Math.max(0.12, (shape.stabLen ?? st.len) * 0.25 * beat);
      voicing.forEach((midi, i) => {
        push(
          voice,
          at(c.bar, st.step) + i * st.spread,
          {
            midi,
            dur,
            vel: st.vel * later * (1 - i * 0.05),
            preset: stabTimbre,
            tremolo,
            delay: 0.28 * fx.delay,
            reverb: stabWet,
          },
          { bar: c.bar, step: st.step, layer: layerOf(voice), note: noteName(midi) }
        );
      });
    }
  }

  /**
   * **One bar of the hook** (round trance-1, `src/hook.ts`; its rows and its arc round trance-2): where the arc plays the
   * saw (the tease, a run, a run's closing bars alone), the riff row's bar (`phraseBar`) over the chords it moves through
   * inside the theme's own, on the figure lane's voice, its chop as deep as the arc says; and at a run's first bar (and
   * every few of it), the pedal under it where the birds chose one.
   */
  const hookWritten = new Set<string>();
  const hookKey = ((progression.root % 12) + 12) % 12;
  const hookScalePcs = scale.map((i: number) => (hookKey + i) % 12);
  // the chord under the saw: the loop's in a run (on the beat), the theme's elsewhere (the tease)
  const hookChordAt = (bar: number, step: number) => {
    const x = HOOK_ARC?.[bar];
    if (x && (x.state === 'run' || x.state === 'break')) return loopChordAt(HOOK!, x.at * 4 + Math.floor(step / 4), chordRoot, scale);
    const ch = chordAtBar(progression, bar);
    return { rootMidi: ch.rootMidi, notes: ch.notes.slice(0, 3), scalePcs: hookScalePcs };
  };
  function hookLane(lane: Lane, c: BarContext) {
    const ab = HOOK_ARC?.[c.bar];
    if (!ab || ab.state === 'off' || hookWritten.has(`${lane.id}:${c.bar}`)) return;
    hookWritten.add(`${lane.id}:${c.bar}`);
    const voice = voiceOf(lane), H = HOOK!, W = H.row;
    const stepS = beat / 4;
    const room = { reverb: +(W.room.reverb[0] + W.room.reverb[1] * H.light).toFixed(3), delay: +(W.room.delay[0] + W.room.delay[1] * H.light).toFixed(3),
      ...(W.room.lowHz ? { sendLowHz: W.room.lowHz } : {}) };
    for (const n of phraseBar(H.pick, ab.at, (st) => hookChordAt(c.bar, st))) {
      push(voice, at(c.bar, n.step), { midi: n.midi, dur: +(n.durSteps * stepS).toFixed(4), vel: n.vel, hook: 'gate', cutoffMul: n.cutoffMul,
        light: H.light, edge: H.edge, ...room, gate: { ...n.gate, floor: ab.floor, stepS: +stepS.toFixed(5) }, gain: +(ab.gain * dbToGain(W.levelDb ?? 0)).toFixed(4) },
        { bar: c.bar, step: n.step, layer: layerOf(voice), note: noteName(n.midi) });
    }
    // (one bed, `ONE_BED`: the saw is the figure, so no pedal is laid under it; the timeline says the same)
    if (H.pedal && ab.pedalBars > 0 && !ONE_BED) {
      const chords: number[][] = [];
      for (let b = c.bar; b < c.bar + ab.pedalBars; b++) for (let st = 0; st < 16; st += 4) chords.push([...hookChordAt(b, st).notes]);
      for (const midi of pedalTones(H, hookKey, scale, chords))
        push(H.pedal.voice, c.barStart, { midi, dur: +(ab.pedalBars * barSeconds - 0.05).toFixed(4), vel: W.pedal.vel, pedal: true },
          { bar: c.bar, step: 0, layer: layerOf(H.pedal.voice), note: noteName(midi) });
    }
  }

  const heldTop = new Map<Lane, number>();
  /** the phrase a held block's line last stood in, by lane (a phrase's first chord reaches for the band's other half) */
  const heldPhrase = new Map<Lane, string>();
  const BLOCK = HELD_BLOCK_ROWS.ring;
  const blockOn = switchOn(style, 'heldBlock') && bpm >= BLOCK.leastBpm;
  /** One drone lane's chord: the voicing, folded into the register, held. */
  function droneLane(lane: Lane, c: BarContext, holdBars?: number) {
    const voice = voiceOf(lane);
    // under the hook's runs the pad lane is the pedal's or silent (trance-2): a chord held into a run stops where it begins
    const inRun = (b: number) => HOOK_ARC?.[b]?.state === 'run' || HOOK_ARC?.[b]?.state === 'break';
    if (inRun(c.bar)) return;
    let runAt = Infinity;
    if (HOOK_ARC) for (let b = c.bar + 1; b < c.bar + (holdBars ?? c.chord.bars) && b < bars; b++) if (inRun(b)) { runAt = (b - c.bar) * barSeconds; break; }
    const available = Math.min(runAt, support ? support.until[c.bar] * beat - c.barStart : Infinity);
    const release = Math.min(1.6, c.chord.bars * barSeconds * .8);
    const dur = Math.min((holdBars ?? c.chord.bars) * barSeconds, available - release);
    if (dur <= 0) return;
    // a place's held front part voiced as one line (`LaneSoundEntry.voicing`, trance-1): the same count of voices on every
    // chord, the top led by step inside its band; elsewhere the voicing folded into the register, as it always was
    const held = placed.pad && laneSound?.lane === 'pad' ? laneSound.voicing : undefined;
    // **a held block** (`src/held-block.ts`, his word 10-30 on the organ's wear): a held voice that strikes in a moment and
    // holds flat, by its own numbers, voiced as a line whose band moves phrase by phrase, and swelled in; the theme's own
    // draw only, never a place's own pad sound (a place that plays its sound voices it: the trance corner's held saw)
    const block = !placed.pad && blockOn && isBlock(BLOCK, voice, padTimbre);
    const phraseIx = Math.floor((c.bar - c.section.startBar) / BLOCK.phraseBars);
    const notes = held ? voiceHeld(c.chord.voicing, held.voices, held.top, heldTop.get(lane) ?? null, held.root ? c.chord.rootMidi : null)
      : block ? blockVoicing(BLOCK, c.chord.voicing, c.chord.rootMidi, heldTop.get(lane) ?? null,
        heldPhrase.get(lane) !== `${c.section.index}:${phraseIx}`, phraseIx)
      : c.chord.voicing.map((m) => foldTo(m, S.register.padLow, S.register.padHigh));
    if (held || block) heldTop.set(lane, notes[notes.length - 1]);
    if (block) heldPhrase.set(lane, `${c.section.index}:${phraseIx}`);
    // A bottom octave when the voicing has floated up out of the register.
    // MEASURED: the references carry -9.5 dB in 120-250 Hz and a chord sitting
    // entirely above middle C leaves that band to the kick alone, which is what
    // makes a mix sound like a bass and a treble with a hole between them.
    const lowest = Math.min(...notes);
    if (!held && !block && lowest > S.register.padOctaveBelow) notes.unshift(lowest - 12);
    notes.forEach((midi, i) => {
      push(
        voice,
        c.barStart,
        {
          midi,
          dur,
          vel: 0.75 - i * 0.04,
          timbre: padTimbre,
          // Only the rare "swell" family really swells; everything else attacks
          // in a few tens of milliseconds and holds. Which is which is
          // `figures.slowAttack` in the style, with the measurement.
          attack: FIG.slowAttack.includes(padTimbre) ? Math.min(SG.swellAttack + i * 0.09, dur * 0.45)
            : block ? +Math.min(BLOCK.attackBeats * beat, dur * 0.45).toFixed(4) : undefined,
          release: Math.min(release, dur * 0.8),
          spread: padSpread,
          reverb: padWet,
          delay: padDelay,
          // the place's held front part at its row's level (`LaneSoundEntry.voicing.levelDb`, trance-2)
          ...(held?.levelDb ? { gain: dbToGain(held.levelDb) } : {}),
        },
        { bar: c.bar, step: 0, layer: layerOf(voice), note: noteName(midi) }
      );
    });
  }

  /**
   * **The bed where the keys set the harmony** (liquid-space round 1, manual A1): the
   * plan's voices (`KeysPlan.bed`), each held from where it starts to where it moves,
   * so a common tone runs on across a chord change and only the voice that moves
   * strikes again; round a landing the moving voice leaves before the pickup and comes
   * back after the strike. A voice is written where it starts, or on the bar the bed
   * comes back in after a rest; it runs to its end or to the last bar of the run of
   * bars whose grammar keeps the bed, whichever is first. The same sound, the same
   * sends and the same room as the drone's chord.
   */
  const bedWritten = new Map<Lane, Map<number, number>>();
  function bedLane(lane: Lane, c: BarContext) {
    const voice = voiceOf(lane);
    const step16 = barSeconds / 16;
    let written = bedWritten.get(lane);
    if (!written) bedWritten.set(lane, (written = new Map()));
    // the run of bars the bed's own gate keeps, from this bar on
    let runEnd = c.bar + 1;
    while (runEnd < bars && !!layersAtBar(arrangement, runEnd).layers[droneGate as string]) runEnd++;
    const lo = c.bar * 16, hi = lo + 16;
    for (const [k, span] of keysPlan!.bed.entries()) {
      if (span.to <= lo || span.from >= hi) continue;
      if ((written.get(k) ?? -1) > lo) continue;
      const from = Math.max(span.from, lo);
      const to = Math.min(span.to, runEnd * 16);
      if (to - from < 2) continue;
      written.set(k, to);
      const dur = (to - from) * step16;
      const release = Math.min(span.release ?? 1.6, dur * 0.8);
      push(voice, from * step16, {
        midi: span.midi,
        dur: Math.max(0.05, dur),
        vel: 0.75 - span.voice * 0.04,
        timbre: padTimbre,
        attack: FIG.slowAttack.includes(padTimbre) ? Math.min(SG.swellAttack + span.voice * 0.09, dur * 0.45) : undefined,
        release,
        spread: padSpread,
        reverb: padWet,
        delay: padDelay,
      }, { bar: Math.floor(from / 16), step: from % 16, layer: layerOf(voice), note: noteName(span.midi) });
    }
  }

  /**
   * **The bed in gestures** (liquid-ambient, `src/ambient-plan.ts`): each of the ambient plan's notes where it starts,
   * at its own length, attack, release and level, opening over its own crest (its entrance swell) under a darker corner,
   * in its final register — the bed's octave rule leaves these where they are (`ambientNotes`). Clipped, as the bed
   * always was, to the run of bars the bed's lane is on.
   */
  const ambientNotes = new Set<PlanEvent>();
  const ambientSwell = new Map<PlanEvent, { db: number; oct: number; over: number }>();
  function ambientLane(lane: Lane, c: BarContext) {
    const voice = voiceOf(lane);
    const step16 = barSeconds / 16;
    let runEnd = c.bar + 1;
    while (runEnd < bars && !!layersAtBar(arrangement, runEnd).layers[droneGate as string]) runEnd++;
    const lo = c.bar * 16, hi = lo + 16;
    for (const n of ambientPlan!.bed) {
      if (n.from < lo || n.from >= hi) continue;
      const to = Math.min(n.to, runEnd * 16);
      if (to - n.from < 2) continue;
      const dur = (to - n.from) * step16;
      push(voice, n.from * step16, {
        midi: n.midi, dur, vel: n.vel, gain: n.gain, timbre: padTimbre, attack: Math.min(n.attack, dur * 0.8), release: n.release,
        cutoffMul: n.cutoffMul, swell: { ...n.swell, over: Math.min(n.swell.over, dur * 0.8) }, spread: padSpread, reverb: padWet, delay: padDelay,
      }, { bar: Math.floor(n.from / 16), step: n.from % 16, layer: layerOf(voice), note: noteName(n.midi) });
      const e = events[events.length - 1];
      ambientNotes.add(e);
      ambientSwell.set(e, e.p.swell as { db: number; oct: number; over: number });
    }
  }

  // **The small things inside the sections** (round DNB-1, `subSections`):
  // switch-ups, turnarounds, fills and drop-outs, by place, off streams of
  // their own. Planned before the bars, played after every figure is laid
  // (`playSubSections`, before `treat`), and named on the readout where heard.
  // A complete arrangement (a track recipe that writes its own rhythm cells)
  // keeps them, as it refuses every automatic overlay: it draws none.
  // Which figure of a kind plays is a draw among the treatment rows
  // (`recipes/treatments/`, round T1); a treatment row pinned by link plays
  // its own kind on every bar the kind's rule admits, the other kinds silent.
  const ownCells = recipe?.scope === 'track' && Object.keys((recipe.wants as { rhythm?: object } | undefined)?.rhythm ?? {}).length > 0;
  // a switch-up gives back the figure by the bars its parts ask (`PitchedFigure.stays.back`, keys-room): the colour stays
  const figureBack = Math.max(0, ...UPPERS.map((u) => u.stays?.back ?? 0));
  const figureGives: Record<string, number> = figureBack ? { figure: figureBack } : {};
  // the birds on the rates (PLAN-UNIFY U2: Veil on the fill at a section's line at the fast places; dark-fronts, the
  // eleventh pass: Spark on the turnaround, the drop-out and the variation at the deep half-time place), each rate the
  // entry's leans name, held under one
  const subEntry = placesOn ? placeAt('subSections') : null;
  const subEntryRates = subEntry?.leans
    ? { ...subEntry.rates, ...Object.fromEntries((['switchUp', 'turnaround', 'fill', 'dropOut', 'variation'] as const)
      .filter((k) => typeof subEntry.rates[k] === 'number').map((k) => [k, Math.min(1, (subEntry.rates[k] as number) * leanFactor(subEntry.leans, k, bias.spell))])) }
    : subEntry?.rates;
  const placeRates = switchOn(style, 'subSections') && !ownCells
    ? subEntryRates ?? PLACED.subSectionsHouse ?? null
    : null;
  // a pinned switch-up's spans where the place names none: the row's own, else every span the style's tables name
  const pinnedSpans = (): number[] => request.treatment?.place?.bars?.length ? [...request.treatment.place.bars]
    : [...new Set([...(PLACED.subSections ?? []).flatMap((e) => e.rates.switchBars), ...(PLACED.subSectionsHouse?.switchBars ?? [])])].sort((a, b) => a - b);
  const subRates = placeRates && request.treatment ? pinnedRates(placeRates, request.treatment.applies!, pinnedSpans()) : placeRates;
  const subsDrawn: SubSection[] = subRates
    ? planSubSections(seed, arrangement, subRates, { drums: DERIVED ? DERIVED.drumsOn : true, broken: !!breakRow, pinned: !!request.treatment,
      spell: bias.spell, bpm, gives: figureGives }, request.treatment ? [request.treatment] : TREATMENT_ROWS)
    : [];
  // the keys' moments, now the switch-ups are known: a riff never where one takes the keys out
  if ((kmPart || kmLead) && !request.pin && !request.treatment) KM.plan = planKeysMoments(seed, arrangement.sections, bias.spell as unknown as Record<string, number>,
    { solo: true, riff: kmLead, free: (x) => !subsDrawn.some((sub) => sub.kind === 'switch-up' && sub.startBar < x.to && x.from < sub.startBar + sub.bars) });
  // **The phrase development by place** (liquid-space, 10-11, `src/phrase-development.ts`): where the nearest place
  // names a development row and its kit plays, the track is planned phrase by phrase before a bar is laid — the
  // form's states, one move a phrase, the bass's answers, one auxiliary part, the surface. The planner owns the
  // moves inside the passages: the small things it does not (a turnaround, a hat variation, a drop-out at a line
  // inside a section) come off the sub-sections, drawn as before so no stream moves; a section line's own fill and
  // drop-out stay, and own their bar. A recipe's theme (a pin, a library turn) and every other place keep the old path.
  const drumsPlaced = placesOn ? placeAt('drums') : null;
  const KIT: Kit | null = drumsPlaced?.kit ? kitOf(drumsPlaced.kit) : null;
  const devEntry = placesOn ? placeAt('development') : null;
  const devRow = developmentRowOf(devEntry?.row);
  // **Each grammar is admitted by what it needs** (PLAN-UNIFY §0b), never by another grammar's admission: the phrase
  // development plans the kit's phrases (it needs the place's kit); the ambient plan needs the keys' harmony and a held
  // part to lay its bed on; the ambient voices need the keys' harmony; the written passage and the producer need a
  // first drop to count from and arrivals to answer (the keys' landings, else the phrase map's). A pinned recipe is
  // its own and plays none of them; a library turn keeps the place's kit and line (`fromLibrary`), so its phrases are
  // planned too, whether or not its row's own cells leave room for the small things.
  const ownTheme = !recipe || fromLibrary;
  const grammarNeedsMet = (needs: readonly GrammarNeed[] | undefined) => needsMet(needs, { derived: DERIVED, kitRow: !!KIT });
  const devOn = !!devRow && !!KIT && ownTheme;
  const lineEnds = new Set(arrangement.sections.map((s) => s.startBar + s.bars - 1));
  const subsAtLines: SubSection[] = devOn
    ? subsDrawn.filter((x) => x.kind === 'fill' || (x.kind === 'drop-out' && lineEnds.has(x.startBar + x.bars - 1)))
    : subsDrawn;
  const auxAdmitted = !!supportRow?.admits?.includes('auxiliary');
  const AUX = devOn && auxAdmitted ? auxOf(devEntry?.aux) : null;
  // the surface: the place's row, or one of its rows by weight, drawn once a track off a stream of its own
  const surfaceRows = devEntry?.surface;
  const SURFACE = devOn ? surfaceOf(typeof surfaceRows === 'string' || surfaceRows == null ? surfaceRows
    : new Rng(`${seed}::surface`).weighted(surfaceRows.map((x) => ({ v: x.v, w: x.w })))) : null;
  const BASS_ANSWERS = devOn ? bassAnswersOf(devEntry?.bass) : null;
  // **The ambient plan** (liquid-ambient, `src/ambient-plan.ts`), in the manual's order: after the form and the keys'
  // harmony, before the drums — the chapters, the reservations, the featured-detail slots and the bed's gestures. The
  // 8-bar planner then takes the chapters' policy and leaves the required motif slots to the detail.
  const bedLaneOf = firstByRole('sustained');
  const bedVoice = bedLaneOf ? voiceOf(bedLaneOf) : null;
  const ambientPlan: AmbientPlan | null = ownTheme && keysPlan && devEntry?.ambient && grammarNeedsMet(devEntry.ambient.needs) && bedVoice ? (() => {
    const P0 = (BY_NAME[bedVoice]?.row?.parameters ?? {}) as Record<string, unknown>;
    const num = (k: string, d: number) => (typeof P0[k] === 'number' ? P0[k] as number : d);
    return planAmbient({ seed, arrangement, bars, barSeconds, keys: keysPlan, spell: bias.spell as unknown as Record<string, number>, rows: devEntry.ambient!,
      form: formRecipe ? { id: formRecipe.id, bars: formDraw?.bars ?? formRecipe.form?.bars ?? null } : null,
      // the bars the bed's lane can sound, as the bar loop will decide them: its gate on, and under one bed not given to the figure
      bedOn: (bar) => { const L = layersAtBar(arrangement, bar).layers;
        return !!L[droneGate as string] && !(ONE_BED && !!UPPER && !!L[figureGate as string]) && !(support?.reserved[bar]) && (!support || support.until[bar] > bar * 4); },
      voice: bedVoice,
      envelope: { attack: num('attack', 0.5), decay: num('decay', 1.2), sustain: num('sustain', 0.75), release: num('release', 0.9) } });
  })() : null;
  // **The ambient voices** (liquid-ambient, `src/ambient-voices.ts`): where the place lays them, the motif's statements,
  // a thunder and the fillers take the one featured-detail slot before the phrases are planned, and their windows ride
  // in as reserved (`detail`), so no conspicuous drum answer is drawn while one speaks; realised after the kit, under the budget
  const ambientAt = placesOn ? placeAt('ambientVoices')?.ambient ?? null : null;
  const ambientEntry = ambientAt && grammarNeedsMet(ambientAt.needs) ? ambientAt : null;
  const voicesPlan: AmbientVoicesPlan | null = ownTheme && keysPlan && ambientEntry ? planAmbientVoices({ seed: String(seed), entry: ambientEntry,
    sections: arrangement.sections, bars, barSeconds, keys: keysPlan, spell: bias.spell as unknown as Record<string, number>,
    ...(ambientPlan ? { slots: voicesSlots(ambientPlan, arrangement.sections) } : {}) }) : null;
  // the reserved windows: the keys' pickups and landings (`keysPlan.reserved`, in sixteenths), the details the ambient plan
  // reserved and the ones the voices took
  const reserved: ReservedWindow[] = [...(keysPlan?.reserved ?? []), ...(ambientPlan ? detailWindows(ambientPlan) : []), ...(voicesPlan?.windows ?? [])];
  const devPlan: DevelopmentPlan | null = devOn ? (() => {
    const lifts = kitLiftRuns(KIT!, arrangement.sections);
    const T = drumsPlaced?.throws;
    // the birds on the plan (PLAN-UNIFY U2: Veil on the effect moves, the throws and the chapters' deadline), ×1 at the tile
    const leans = devEntry?.leans;
    const throwLean = T && drumsPlaced?.leans ? leanFactor(drumsPlaced.leans, 'throws', bias.spell) : 1;
    const chapters = ambientPlan ? chapterPolicy(ambientPlan, barSeconds, bars) : null;
    return planDevelopment({
      seed, row: devRow!, lean: leans ? { ...(devEntry?.lean ?? {}), effect: (devEntry?.lean?.effect ?? 1) * leanFactor(leans, 'effect', bias.spell) } : devEntry?.lean, arrangement,
      form: formRecipe ? { id: formRecipe.id, drawn: formDraw?.drawn ?? [], features: formRecipe.form?.features } : null,
      sectionStates: formDraw?.states ?? [],
      kitAnswers: Object.keys(answersOf(KIT!)),
      aux: AUX, surface: SURFACE, bass: BASS_ANSWERS, reserved,
      endThrowAt: (bar) => !!T && (bar + 1) % T.everyBars === 0 && new Rng(`${seed}::throw:${bar}`).chance(Math.min(1, T.chance * throwLean)),
      liftTurns: new Set(lifts.flatMap((r) => [r.eighthsFrom, r.mid])),
      liftSpans: lifts.map((r) => ({ from: r.eighthsFrom, to: r.end })),
      lineFills: subsAtLines.map((x) => x.startBar + x.bars - 1),
      phraseFills: kitPhraseFills(KIT!, seed, arrangement.sections, subsAtLines),
      // the deadline shortens as Veil rises past the tile, and never stands longer than its row's (the bed's own promise)
      ...(chapters ? { chapters: leans ? { ...chapters, maxGap: Math.round(chapters.maxGap * Math.min(1, leanFactor(leans, 'deadline', bias.spell))) } : chapters } : {}),
    });
  })() : null;
  if (ambientPlan) {
    settleAmbient(ambientPlan, devPlan, { bars, barSeconds, keys: keysPlan! });
    if (devPlan) devPlan.summary += ` · ${ambientPlan.summary}`;
  }
  // the sub-sections that play: under a plan, the section lines' own that lead into a change
  // **The top follows the form** (round top-form, `src/top-form.ts`): where the place lists its ideas, the top lanes'
  // turns on the phrase lines, planned after the small things and kept off their bars, played by the same machine. A
  // theme a phrase planner owns (the fast places' development) plays none; a drone in front withdraws the sixteenth lane.
  const topIdeas = !devPlan && !request.treatment ? subRates?.top ?? [] : [];
  // (the roles an explicit part owns, as `heldRoles` below reads them: never the top form's to turn)
  const heldRolesEarly = new Set<string>([...(request.pin ? [request.pin.role] : []), ...rowRhythm.map((r) => r.lane.role),
    ...(composition?.trace.recipes?.flatMap((r) => r.roles) ?? [])]);
  const topPickups = new Set<number>();
  if (topIdeas.length) for (let bar = 0; bar < bars; bar++) { const g = rhythmGates(rhythmPerformer, bar, {}); if (g.phase === 'pickup' || g.rhythmPickups.size) topPickups.add(bar); }
  const handVoices = new Set(HAND_ROW?.voices ?? []);
  const TOP: TopFormPlan | null = topIdeas.length ? planTopForm({ seed, sections: arrangement.sections, spell: bias.spell as unknown as Record<string, number>,
    bpm, ideas: topIdeas.filter((x): x is TopIdea => !isLaneIdea(x)), drawn: subsDrawn, keep: topPickups,
    ...(subRates?.growMost != null ? { growMost: subRates.growMost } : {}),
    theme: {
      sixteenths: sixteenthsPlay && scene !== 'drone-forward' && !heldRolesEarly.has('sixteenth')
        && LANES.some((l) => l.role === 'sixteenth' && !!l.gate && !handVoices.has(voiceOf(l))),
      closed: LANES.some((l) => l.role === 'offbeat' && l.slot !== 'open' && !!l.gate) && !heldRolesEarly.has('offbeat'),
      open: LANES.some((l) => l.role === 'offbeat' && l.slot === 'open') && !heldRolesEarly.has('offbeat'),
      backbeat: LANES.some((l) => l.role === 'backbeat' && !!l.gate) && !heldRolesEarly.has('backbeat'),
      front: scene === 'drone-forward',
    } }) : null;
  // **The lanes we have, turned** (round top-lanes, `src/top-lanes.ts`): on the same list and at the same pace as the top
  // form, the sixteenth lane's figure leaned and breathing in pairs of bars, the ghosts placed in the stereo round a
  // centred offbeat hat, the hats' own wash by Tide; drawn once a theme off streams of their own.
  const laneIdeas = bpm >= TOP_FORM.tempo.bpm[0] && bpm <= TOP_FORM.tempo.bpm[1] ? topIdeas.filter(isLaneIdea) : [];
  const LANE_PLAN: TopLanesPlan | null = laneIdeas.length ? planTopLanes({ seed, spell: bias.spell as unknown as Record<string, number>, ideas: laneIdeas,
    sixteenths: sixteenthsPlay && scene !== 'drone-forward' && !heldRolesEarly.has('sixteenth')
      && LANES.some((l) => l.role === 'sixteenth' && !!l.gate && !handVoices.has(voiceOf(l))),
    mined: sixteenthTemplate ? { m: sixteenthTemplate.m, v: sixteenthTemplate.v ?? null } : null, keys: stabTemplate.m,
    // the lean's marks go where the lane's layer plays (the sections' own layers, before the top form's sub-sections)
    sections: arrangement.sections, laneBars: new Set(Array.from({ length: bars }, (_, b) => b).filter((b) => {
      const ly = layersAtBar(arrangement, b).layers;
      return LANES.some((l) => l.role === 'sixteenth' && !handVoices.has(voiceOf(l)) && laneOn(l, ly));
    })),
    // the harmony's phrase the lean follows inside a mark: the chord a bar plays and the progression's cycle (a keys plan's
    // states have none of their own: a phrase of eight)
    harmony: { chordAt: (b: number) => chordAtBar(progression, b).label, cycleBars: progression.states?.length ? 8 : progression.loopBars || 8 } }) : null;
  const subs: SubSection[] = devPlan ? subsAtLines.filter((x) => devPlan.fills.lines.includes(x.startBar + x.bars - 1))
    : TOP?.subs.length ? [...subsDrawn, ...TOP.subs].sort((a, b) => a.startBar - b.startBar || b.bars - a.bars) : subsDrawn;
  // the state each bar plays in, where the plan puts one (a half-time phrase, an exposed passage's hints or pulse)
  const barState: Array<string | null> | null = devPlan ? Array.from({ length: bars }, (_, b) => stateAt(devPlan, b)) : null;
  /** whether a bar of an exposed passage plays its state's drums: every bar but the passage's last, which breathes before the return */
  const stateDrums = (bar: number): string | null => {
    const st = barState?.[bar];
    if (st !== 'hints' && st !== 'pulse') return null;
    const s = layersAtBar(arrangement, bar).section;
    return bar < s.startBar + s.bars - 1 ? st : null;
  };
  const auxBars = new Set<number>(devPlan ? devPlan.aux.spans.flatMap((s) => Array.from({ length: s.to - s.from }, (_, i) => s.from + i)) : []);
  /** the gate of the lane the auxiliary part's voice belongs to, by its role (the cabasa's and the hands' the sixteenth lane, the rim's the backbeat) */
  const auxGates = (identity: string): string[] => {
    const voice = AUX?.parts[identity]?.voice, roles: readonly string[] = voice ? BY_NAME[voice]?.roles ?? [] : [];
    return LANES.filter((l) => !!l.gate && roles.includes(l.role)).map((l) => l.gate as string).slice(0, 1);
  };
  // **A sub-section's layers** (round M1, a figure's `layers`): the roles it
  // switches in or out, as the lane table's gates — the composer lays what a
  // layer switched in plays, on the chord. A sub-section over a bar the rhythm
  // development fills with its own pickup is left out whole, as the overlay
  // leaves it (`playSubSections`); the pickups are the arrangement's and known
  // before the bars are laid.
  const gatesOf = (role: string): string[] => LANES.filter((l) => !!l.gate && (
    role === 'drone' ? l.role === 'sustained' : role === 'open' ? l.role === 'offbeat' && l.slot === 'open' : l.role === role)).map((l) => l.gate as string);
  const pickupAhead = new Set<number>();
  if (subs.some((s) => s.row.figure?.layers)) for (let bar = 0; bar < bars; bar++) {
    const g = rhythmGates(rhythmPerformer, bar, {});
    if (g.phase === 'pickup' || g.rhythmPickups.size) pickupAhead.add(bar);
  }
  const gateSubs = subs.filter((s) => {
    if (!s.row.figure?.layers) return false;
    for (let b = s.startBar; b < s.startBar + s.bars; b++) if (pickupAhead.has(b)) return false;
    return true;
  });
  const gateHeard = new Set<SubSection>();
  // The sub-sections the readout names, and the glue each laid: a noise the glue's gate takes out later un-names its row.
  let namedSubs: SubSection[] = [];
  const subGlue: Array<{ ev: unknown; line: number }> = [];
  // Where a switched-out layer's held notes are to stop: the role's lanes, and the bar it went out on.
  const gateCuts: Array<{ role: string; bar: number }> = [];

  // The bars the rhythm development already fills with its own pickup (the
  // bridge's last bar under the percussion development, a shaped rest's last
  // bar): a sub-section leaves them alone — two small things on one bar is
  // one too many, and the development's was there first (the DNB-1 landing).
  const pickupBars = new Set<number>();
  const BREAK_SKETCH = breakSketch();
  const breakKept = new Set<number>();
  // The roles an explicit part owns (a pinned part, a recipe's rhythm cells,
  // the recipes a composition drew): a sub-section's layer switch never takes
  // one of them off nor trades it — a named part is a promise the overlay
  // keeps, in the gates as in the events (the M1 landing).
  const heldRoles = new Set<string>([
    ...(request.pin ? [request.pin.role] : []),
    ...rowRhythm.map((r) => r.lane.role),
    ...(composition?.trace.recipes?.flatMap((r) => r.roles) ?? []),
  ]);
  for (let bar = 0; bar < bars; bar++) {
    const { section, layers: sectionLayers } = layersAtBar(arrangement, bar);
    // **A theme never opens silent** (house-v2's `openingSound`, round S13): a
    // first phrase of the theme whose grammar switches nothing on takes the
    // section's own held layer — the drone where any phrase of the section
    // plays it, else the bass — so the first bar sounds.
    // (a place's conversation opens on its ground's first strike, so it takes no held layer: PLAN-AMBIENT Phase 1)
    const originalLayers = openingSound && !convRow && !seaRow && section.index === 0 && openingEmpty(section, bar, sectionLayers)
      ? { ...sectionLayers, [openingLayer(section)]: true } : sectionLayers;
    const { phase, rhythmPickups, layers: gatedLayers } = rhythmGates(rhythmPerformer, bar, originalLayers);
    let layers = gatedLayers;
    if (phase === 'pickup' || rhythmPickups.size) pickupBars.add(bar);
    const chord = chordAtBar(progression, bar);
    const r = new Rng(`${seed}::bar:${bar}`);
    // The fill is a phrase's last bar, so under `sectionPhrases` it is the bar
    // before every section line and not four bars short of one.
    const isFillBar = bar === phraseAt(bar).end - 1;
    const barStart = bar * barSeconds;
    const chordKey = `${Math.floor(bar / loopBars)}:${progression.chords.indexOf(chord)}`;
    const chordChanged = chordKey !== lastChordKey;
    // One harmonic layer at a time, most of the time, and which one it is
    // changes from section to section so the texture still moves.
    // The roll is `harmonyOf`'s (above the form), the same two draws off the
    // same stream: the cut reads it before the bars are laid (L2).
    // **The lead-entry rule** (`notes/archive/2026-09-plans/cited/PLAN-DEVELOP.md` §1): a section that has been
    // pad-alone for this many bars opens the figure role for the rest of
    // itself. No new die and no re-roll — the draw that was made is kept and a
    // floor is put under it, so a section that already plays both is untouched
    // and a section shorter than the floor is the section it always was.
    // The roll is the section's own index's, or the one S25's form rules gave it (`Section.roll`).
    // (round long-main's break sketches, `src/break-bed.ts`: a breakdown may play the roll of the groove it interrupts)
    // ...only where the break's own roll would bring a bed the groove's did not: a break whose bed the groove had stays as drawn
    const ownRoll = section.roll ?? section.index;
    const grooveRoll = breakRoll(BREAK_SKETCH, arrangement.sections, section, bar, bpm);
    const keptRoll = grooveRoll != null && harmonyOf(ownRoll, continuity).rolledPad && !harmonyOf(grooveRoll, continuity).rolledPad ? grooveRoll : null;
    if (keptRoll != null) breakKept.add(section.startBar);
    const { rolledKeys, rolledPad } = harmonyOf(keptRoll ?? ownRoll, continuity);
    // Only a **pad-alone** section gains anything, which is the rule as
    // `notes/archive/2026-09-plans/cited/PLAN-DEVELOP.md` writes it — *"force `keysSection` true for the second 16
    // bars of any 32 in which the rhythmic role has not sounded"* — so a
    // section that already plays both is untouched, a lead-alone section is
    // untouched, and the pad never goes away: it keeps playing and the figure
    // joins it.
    const lateEnough = LEAD_ENTRY > 0 && sinceFigure >= LEAD_ENTRY && rolledPad && !rolledKeys;
    // **The roll respects the section** (`openingSound`, round S13): where the
    // grammar allows only one of the two harmonic layers, that one plays. The
    // roll's two draws above are made as they always were, so every stream
    // after them is where it was; only which layer sounds is corrected, and
    // only where the roll picked the one the section does not allow.
    const figureOnly = openingSound && !!layers[figureGate as string] && !layers[droneGate as string];
    const droneOnly = openingSound && !!layers[droneGate as string] && !layers[figureGate as string];
    // Under one bed (round DNB-3) the figure is the bed where a part asks for
    // one and the section lets its lane sound this bar, and the held layer
    // everywhere else: so a section whose grammar has no figure still has its bed.
    let keysSection = ONE_BED ? !!UPPER && !!layers[figureGate as string] : !!UPPER || rolledKeys || lateEnough || figureOnly;
    let padSection = (ONE_BED ? !keysSection : rolledPad || droneOnly) && !(support?.reserved[bar])
      && (!support || support.until[bar] > bar * 4);
    // A sub-section's layers (round M1): switched in, switched out, the two harmonic layers traded.
    const gate = gateSubs.length ? gatesAt(gateSubs, bar) : null;
    if (gate) {
      const before = { layers: { ...layers }, keysSection, padSection };
      layers = { ...layers };
      const set = (role: string, on: boolean) => {
        if (role === 'figure') keysSection = on;
        if (role === 'drone') padSection = on;
        for (const g of gatesOf(role)) (layers as Record<string, boolean>)[g] = on;
      };
      const held = (role: string) => heldRoles.has(laneRoleOf(role));
      if (gate.swap && !held('figure') && !held('drone') && !!layers[figureGate as string] && !!layers[droneGate as string]) {
        // One of the two plays: the other plays instead. Both play: the held one rests and the struck one carries the chords.
        if (keysSection !== padSection) { const keys = keysSection; keysSection = !keys; padSection = keys; }
        else if (keysSection) padSection = false;
      }
      for (const r of gate.on) if (!held(r)) set(r, true);
      for (const r of gate.off) if (!held(r)) set(r, false);
      // **A groove is never pad-alone for long** (the lead-entry rule): a span
      // that would leave the pad alone past the rule's floor keeps the figure
      // from the bar the floor is reached — the rule's word over the row's.
      if (LEAD_ENTRY > 0 && padSection && !!layers[droneGate as string] && !(keysSection && layers[figureGate as string])
        && before.keysSection && !!before.layers[figureGate as string]) {
        let alone = 0;
        for (let b = timeline.length - 1; b >= 0 && timeline[b].layers.includes(droneGate as string) && !timeline[b].layers.includes(figureGate as string); b--) alone++;
        if (alone + 1 > LEAD_ENTRY) { keysSection = true; (layers as Record<string, boolean>)[figureGate as string] = true; }
      }
      const sounds = (g: string, L: Record<string, boolean | undefined>, k: boolean, p: boolean) => !!L[g] && (g !== figureGate || k) && (g !== droneGate || p);
      const moved = Object.keys({ ...before.layers, ...layers }).filter((g) =>
        sounds(g, before.layers, before.keysSection, before.padSection) !== sounds(g, layers, keysSection, padSection));
      if (moved.length) for (const s of gate.by) gateHeard.add(s);
      // A layer out on this bar that sounded on the one before: its held notes stop here.
      for (const g of moved) if (!sounds(g, layers, keysSection, padSection)) {
        const lane = LANES.find((l) => l.gate === g);
        if (lane) gateCuts.push({ role: g, bar });
      }
    }
    // One bed holds through the sub-sections too: a figure switched in with no part to play is the stab mask, and is not played.
    if (ONE_BED) { if (!UPPER) keysSection = false; if (keysSection && padSection) padSection = false; }
    // **An exposed passage's state** (liquid-space, the plan's `hints` and `pulse`): the drums it remembers are switched
    // on in the plan, so the timeline says so and the lead-ins read it; the kit plays the state's own lanes there.
    const remembered = stateDrums(bar);
    if (remembered) {
      const gateOf = (role: string, slot?: string) => LANES.find((l) => l.role === role && (slot === undefined || l.slot === slot))?.gate;
      layers = { ...layers };
      for (const g of [kickGate, remembered === 'hints' ? gateOf('backbeat') : gateOf('offbeat', 'offbeat')]) if (g) (layers as Record<string, boolean>)[g] = true;
    }
    // **The hook's bars** (trance-1; its arc trance-2, `hookArc`): the figure lane sounds where the arc plays the saw and
    // nowhere else; a run's closing bars are the saw alone (every other layer out), so the timeline says what plays; the
    // pedal holds on the pad lane under a run where the birds chose it
    const arcBar = HOOK_ARC?.[bar];
    // (...and the roll's rule holds under a hook the corner called (`hookForced`, trance-drawn's fourth pass): where the
    // section allows only the pad, the arc switches neither the saw in nor the pad out; S13 caught a called hook at a
    // house-side spell inside the corner's radius whose outro is the pad's alone. A tile's own hook keeps its arc as
    // trance-1 made it, so the themes his ear has heard there play as they did)
    if (arcBar && figureGate && !(hookForced && droneOnly)) {
      keysSection = arcBar.state !== 'off';
      layers = { ...layers, [figureGate as string]: keysSection };
      if (arcBar.state === 'break') layers = Object.fromEntries(Object.keys(layers).map((k) => [k, k === figureGate]));
      // under a run the pad lane is the pedal's or silent (one saw layer, the chopped one): the held pad plays outside the runs
      if ((arcBar.state === 'run' || arcBar.state === 'break') && droneGate) {
        padSection = !!HOOK!.pedal && arcBar.state === 'run';
        layers = { ...layers, [droneGate as string]: padSection };
      }
      // ...and one bed holds under the hook as everywhere (`ONE_BED`, above, read before the arc): where the saw plays the
      // figure, the pad lane (the pedal, or the held pad) yields
      if (ONE_BED && keysSection && padSection) {
        padSection = false;
        if (droneGate) layers = { ...layers, [droneGate as string]: false };
      }
    }
    // **An arrival** (round long-main, sketches a and d): a static run's phrase where the bed or the figure comes in, for
    // the rest of its section (a held layer swells in by the entrance rule); never past one bed
    const kickParts = rhythm.filter(r=>r.lane.role==='kick');
    const kickThisBar = !!layers[kickGate as string] && (kickParts.length
      ? kickParts.some(({part})=>part.steps.some(s=>Math.floor(s/16)===bar%part.bars)) : !kickOut.has(bar));
    if (kickThisBar) kickBars++;
    timeline.push({
      bar,
      t: barStart,
      section: section.label,
      ...(section.name ? { sectionName: section.name } : {}),
      sectionIndex: section.index,
      phrase: Math.floor(bar / 8),
      chord: chord.label,
      roman: chord.roman,
      layers: Object.keys(layers)
        .filter((k) => layers[k])
        .filter((k) => k !== kickGate || kickThisBar)
        .filter((k) => k !== figureGate || keysSection)
        .filter((k) => k !== droneGate || padSection)
        // the plan's auxiliary part, on its lane's gate where it plays (liquid-space): the timeline says what sounds
        .concat(auxBars.has(bar) && devPlan ? auxGates(devPlan.aux.identity).filter((g) => !layers[g]) : []),
    });

    // Every lane of this style, by the source that feeds it, in the table's
    // own order. A group none of whose gates the section grammar has switched
    // on is not asked for a figure at all, which is the shape the six
    // hand-written blocks had and is why the bar's own stream is consumed in
    // the same order and to the same depth; a lane whose own gate is off emits
    // nothing from the draw (`laneOn`).
    for (const g of sources) {
      const f = FIGURES[g.figure];
      if (!f) continue;
      if (!g.lanes.some((l) => laneOn(l, layers))) continue;
      f(g, { bar, r, layers, section, chord, chordChanged, isFillBar, barStart, keysSection, padSection, kickThisBar, rhythmPickups, rhythmPhase: phase });
    }
    // **The hands play through the build** (his word 10-16 on house seed 35, the congas "episodically": "increase the
    // presence to better and complete phrasing"). Where the section's grammar holds the sixteenth lane off and the
    // style's hand part plays through the section's kind (`handPhrases.through`: the build), the theme's hand players
    // play on and nothing else of the lane does: the lane's hand grammar where the lane drew a hand drum, a part's
    // hand cells (a hand row's, a track row's), never its shaker. Off their own streams, so the bar's is untouched.
    if (HANDS_THROUGH.has(section.kind)) {
      const c: BarContext = { bar, r, layers, section, chord, chordChanged, isFillBar, barStart, keysSection, padSection, kickThisBar, rhythmPickups, rhythmPhase: phase, handsThrough: true };
      const from = events.length;
      for (const g of sources) {
        const off = g.lanes.filter((l) => !laneOn(l, layers) && !!l.gate && !silent.includes(l.gate));
        if (g.figure === 'sixteenthMask' && sixteenthsPlay) {
          for (const lane of off) if (HAND_ROW!.voices.includes(voiceOf(lane))) handHits(lane, voiceOf(lane), c, leaned(lane, voiceOf(lane)));
        } else if (g.figure === 'recipeRhythm') {
          const hands = off.filter((l) => !!rhythm.find((x) => x.lane.id === l.id)?.part.strokes);
          if (hands.length) FIGURES.recipeRhythm!({ ...g, lanes: hands }, { ...c, layers: { ...layers, ...Object.fromEntries(hands.map((l) => [l.gate!, true])) } });
        }
      }
      for (let i = from; i < events.length; i++) handsThrough.add(events[i]);
    }

    lastChordKey = chordKey;
    // The rule's own counter, read at the top of the next bar. A bar whose
    // grammar has the figure lane off counts as a bar without it, which is what
    // a listener hears.
    // **Since the figure's last *drawn* bar and not its last sounding one.**
    // Reading the forced value here made the rule fire, reset its own counter
    // and go out again: the figure blinked on for one bar in every seventeen
    // instead of entering and staying, which is 1 of 16 bars where the plan
    // says 12. The draw is what the counter is about — *how long has it been
    // since the dice put a figure here* — and the rule's own answer must not
    // count as one.
    sinceFigure = layers[figureGate as string] && rolledKeys ? 0 : sinceFigure + 1;
  }

  // **The keys themselves** (liquid-space round 1): every note of the plan — the strikes
  // rolled from the bass, a re-touch, the pickups and the answers — on each of the tone's
  // layers, played on the grid's straight sixteenths and the plan's own lateness, into the
  // part's own space (`partSpace`: the tone's inserts and the hall, one for the theme) and
  // into no other send. A section's class sets their level (a full one low and wet, as the
  // lab's drops). They are a part of their own (`role`), which the stage, its rota and the
  // bed's octave rule leave as written; the level table's word on the voice is taken back
  // once the room is known (below), so the space's trim is the part's level.
  const keysEvents: PlanEvent[] = [];
  // a keys tone the place's birds swapped for its sound alone (PLAN-UNIFY U3): each note counts the drawn tone's voice
  // (`EventMeta.drawn`, as the crack's swap does), so the cast and every admission read what the draw chose
  // ...and sounds as itself at no more cost (`KeysPlan.cast`): its EQ as the note's own low-pass where the drawn tone's
  // inserts could not pay for it, its own room a send to the field's shared hall (the note's direct at the room's dry share)
  // **Zephyr, how bright the air** (PLAN-UNIFY U3): the keys' own low-pass leaned about the place's own tile, whatever
  // voice was drawn (the grands' and the tines' own filters; the FM pianos' the stage's tone filter), closing below the tile and opening a
  // little above it, never past `keysLpMost`; exactly one at the tile, which writes nothing
  const keysLp = keysRow?.keys?.leans ? Math.min(KEYS_LP_MOST, leanFactor(keysRow.keys.leans, 'keysLp', bias.spell)) : 1;
  const swapSound = (lp?: unknown): Partial<NoteParams> => {
    const C = keysPlan?.cast;
    const mul = (C?.lpMul ?? 1) * keysLp;
    if ((!C || (C.lpMul == null && C.hall == null)) && keysLp === 1) return {};
    const base = Array.isArray(lp) ? lp as number[] : [1, 1];
    return { ...(mul !== 1 ? { lpMul: base.map((x) => +(x * mul).toFixed(4)) } : {}), ...(C?.hall != null ? { returns: { 'field.hall': C.hall } } : {}),
      ...(C?.direct != null ? { direct: C.direct } : {}) };
  };
  const castAsDrawn = (e: PlanEvent, voice: string) => {
    const C = keysPlan?.cast;
    if (!C) return;
    const i = keysPlan!.layers.findIndex((L) => L.voice === voice), was = C.voices[Math.min(Math.max(0, i), C.voices.length - 1)];
    if (was && was !== voice) e.drawn = was;
  };
  /** the ambient voices' featured details, whose level is their row's: the level table's word is taken back off them */
  const ambientOwn: PlanEvent[] = [];
  /** the surface the weather replaced, the phrase plan's units, and the surface's own laying (for a weather over the budget) */
  let replacedSurface: string | null = null;
  let ambientCast: { unitsOf: (voices: Iterable<string>) => number; castBesides: number } | null = null;
  let layOldSurface: (() => void) | null = null;
  if (keysPlan) {
    const step16 = barSeconds / 16;
    const mixAt = (bar: number) => { let at = keysPlan.sections[0]; for (const x of keysPlan.sections) if (x.startBar <= bar) at = x; return at; };
    for (const n of keysPlan.notes) for (const L of keysPlan.layers) {
      if (L.hands === 'right' && n.hand === 'left') continue;
      const bar = Math.floor(n.step / 16);
      const t = n.step * step16 + n.lateMs / 1000;
      if (bar < 0 || bar >= bars || t < 0) continue;
      push(L.voice, t, { midi: n.midi, vel: n.vel, dur: n.dur, gain: L.gain * dbToGain(mixAt(bar).levelDb), partSpace: 1, hall: 0, delay: 0, reverb: 0, tremolo: 1, ...swapSound() },
        { bar, step: n.step % 16, layer: layerOf(L.voice), note: noteName(n.midi), role: 'sparse-keys', treatment: 'none' });
      keysEvents.push(events[events.length - 1]);
      castAsDrawn(events[events.length - 1], L.voice);
    }
  }

  // --- section FX --------------------------------------------------------
  let lastFxBar = -999;
  const fxAllowed = (bar: number) => {
    if (bar - lastFxBar < fxEveryBars) return false;
    lastFxBar = bar;
    return true;
  };
  // The four glue lanes, each of them a moment rather than a spelling: the
  // boundary, the swell that arrives on it, the fall out of a section and the
  // rise into one. They are lanes the section grammar does not gate bar by bar,
  // which is what `gate: null` says, and each of them is asked who is playing
  // it exactly as every other lane is.
  const glue = sources.find((g) => g.figure === 'glue');
  const onGlue = (slot: string) => (glue ? onSlot(glue, slot) : null);
  const stroke = onGlue('impact');
  const swell = onGlue('swell');
  const fall = onGlue('sweep');
  const rise = onGlue('riser');
  // **The wind lands on its line** (round wind, `src/wind.ts`): a glue slot's voice laid on `line`, as the slot lays
  // it; where the slot drew the wind, into the line whichever slot it is: the riser's own shape where the riser's rule
  // laid it (`riser`), a breath arriving on the line anywhere else; one a line (the riser's shape, the louder level).
  const winds = new Map<number, PlanEvent>();
  const lay = (voice: string, t: number, p: NoteParams, meta: EventMeta, line: number, riser = false) => {
    if (!isWind(voice)) { push(voice, t, p, meta); return; }
    const shaped = (): { t: number; p: NoteParams; bar: number } => {
      if (riser) return { t, p: { dur: p.dur, gain: p.gain, rise: windRise(Number(p.dur), beat) }, bar: meta.bar ?? line };
      const b = breathShape({ bpm, barSeconds });
      return { t: line * barSeconds, p: { dur: b.dur, arrive: true, gain: p.gain, rise: b.rise }, bar: line };
    };
    // (a line's wind a rule has since taken out, a hook's run cutting in, stays out)
    const had = winds.get(line);
    if (had) {
      if (!events.includes(had)) return;
      const gain = Math.max(Number(p.gain ?? 1), Number(had.p.gain ?? 1));
      if (riser && had.p.arrive) { const w = shaped(); had.t = w.t; had.bar = w.bar; had.p = { ...w.p, gain }; }
      else had.p = { ...had.p, gain };
      return;
    }
    const w = shaped();
    push(voice, w.t, w.p, { ...meta, bar: w.bar });
    winds.set(line, events[events.length - 1]);
  };
  if (switchOn(style, 'leadIns')) leadIns();
  else for (const s of arrangement.sections) {
    const startT = s.startBar * barSeconds;
    const endT = (s.startBar + s.bars) * barSeconds;
    const r = new Rng(`${seed}::fxsec:${s.index}`);
    if (stroke && s.impactFirst && fx.impact && s.startBar > 0 && fxAllowed(s.startBar)) {
      lay(stroke.voice, startT, { gain: 0.65 }, { bar: s.startBar, layer: layerOf(stroke.voice) }, s.startBar);
      // The swell is an *anticipatory* effect: `t` is when it arrives, on this
      // downbeat, and `dur` is how long before that it has to start making a
      // sound. Both are in the event; which of the two the scheduler fires on
      // is the compiler's business (`leadOf` in performance.ts), so the plan
      // keeps one time per event and the locked order does not move.
      if (swell) lay(swell.voice, startT, { dur: 1.8, gain: 0.35 }, { bar: s.startBar, layer: layerOf(swell.voice) }, s.startBar);
    }
    if (fall && s.sweepFirst && fx.sweep && s.startBar > 0 && fxAllowed(s.startBar)) {
      lay(fall.voice, startT, { dur: barSeconds * 2, gain: 0.45 }, { bar: s.startBar, layer: layerOf(fall.voice) }, s.startBar);
    }
    if (
      rise &&
      s.riserLast &&
      fx.riser &&
      s.bars > s.riserLast + 2 &&
      r.chance(S.arrangement.riserChance) &&
      fxAllowed(s.startBar + s.bars - s.riserLast)
    ) {
      const dur = s.riserLast * barSeconds;
      lay(rise.voice, endT - dur, { dur, gain: 0.5 }, { bar: s.startBar + s.bars - s.riserLast, layer: layerOf(rise.voice) }, s.startBar + s.bars, true);
    }
  }
  // **A run cuts in** (trance-2, source 10 measured: every entry of its saw a cut on the bar): no glue gesture (a riser,
  // a swell, a sweep, an impact) sounds into or lands on the bar a hook's run begins
  if (HOOK_ARC) {
    const gestureVoices = new Set([stroke, swell, fall, rise].filter((x): x is NonNullable<typeof x> => !!x).map((x) => x.voice));
    const entries = HOOK_ARC.flatMap((x, b) => (x.state === 'run' && x.at === 0 ? [b * barSeconds] : []));
    for (let i = events.length - 1; i >= 0; i--) {
      const e = events[i];
      if (!gestureVoices.has(e.voice)) continue;
      const dur = Number(e.p.dur ?? 0), from = e.voice === swell?.voice ? e.t - dur : e.t, to = e.voice === swell?.voice ? e.t : e.t + dur;
      if (entries.some((E) => from <= E + 0.05 && to >= E - barSeconds)) events.splice(i, 1);
    }
  }


  /**
   * **The lead-ins, by rules and not by a coin** — house-v2's `leadIns` switch;
   * R34 of the reconciled review of 09-24 and Eugene's answer to its question
   * 11 (*"it shouldn't be luck but heuristics: musical ideas and rules for how
   * we schedule it"*). The record rolled the riser at a breakdown's end at
   * `riserChance` (0.45), and one glue spacing, which the breakdown's own
   * opening sweep had already spent, let it through once in 272 breakdowns.
   * The rules:
   *
   *   Scheduled by what follows. A lead-in belongs to the last bars of a
   *     section whose next section brings the kick back, a breakdown into a
   *     drop or a groove. Never at the end of a build (its filter sweep is the
   *     rise), never before an outro, never at the track's end.
   *   Contrast decides presence. The rhythm layers the return adds (kick,
   *     bass, clap, sixteenths, the open hat) against the ones it leaves out:
   *     a full return — every rhythm layer the theme plays — takes the noise
   *     riser; a partial one only the filter's open point `filterCurve`
   *     already places. The riser's gain follows the contrast in three steps,
   *     0.35 / 0.5 / 0.65 for three, four, five or more layers gained.
   *   The scene gates the family, the birds bias within it. A drone in front
   *     takes no riser, ever (one foreground: a synth drone admits only its own
   *     domain). Ember above the house lowers the contrast a return needs,
   *     all the way to a quarter at the top of its scale; Veil past half-way
   *     from the house to the top (haze) plays the swell lane where the noise
   *     riser would be. Neither ever takes one away from a full return.
   *   The palette biases the lead-in, never gates it (Eugene, 09-24). The fx
   *     die still says what glue a theme is — open and deep carry a riser,
   *     dry and tight do not — and a palette without one raises the bar: a
   *     full return rises there only where it brings back five rhythm layers
   *     or more (four with Ember at the top of its scale), and its riser is a
   *     step quieter, so a dry track's rise is the quiet one. Under the bar it
   *     takes the swell and the impact or the fall, as before.
   *   Alternate the lead-ins. The first return rises, the second takes a
   *     different lead-in — the swell and the impact on the downbeat, or the
   *     bar's drop-out — and the third rises again; two returns running
   *     never share one. The drop-out has no noise over it (round v24-bugs,
   *     his ear on Drive - Fog Bank, 10-29: *"Wind slush not fitting"*, a
   *     falling sweep over a breakdown's last bar into the drop): a fall is
   *     the gesture out of a section, after an impact or into a break, and
   *     into a return it says the energy goes down where it comes back. The
   *     drop-out keeps its turn and its moment, so the spacing and the
   *     alternation around it are what they were.
   *   Length by tempo. Four bars at 110 BPM and over, two from 90, and under
   *     90 one bar of swell rather than noise.
   *   Spacing is between sections' moments. A breakdown's opening sweep and
   *     its closing lead-in are two moments of one section and do not spend
   *     each other's `fxEveryBars`; the lead-in and the impact on the return's
   *     downbeat are one moment.
   *
   * No die is drawn: the same plan always gets the same lead-ins.
   */
  function leadIns() {
    const RHYTHM = new Set(LANES.filter((l) => l.gate && [...PERCUSSION_ROLES, 'bassline'].includes(l.role)).map((l) => l.gate!));
    const played = new Set(timeline.flatMap((row) => row.layers.filter((l) => RHYTHM.has(l))));
    const lean = (bird: 'ember' | 'veil') => Math.max(0, Math.min(1, (bias.spell[bird] - HOUSE[bird]) / (1 - HOUSE[bird])));
    const need = 1 - 0.75 * lean('ember');
    const haze = lean('veil') >= 0.5;
    // A palette with no riser of its own: the loud returns only, a step down.
    const sparse = !fx.riser;
    const sparseGained = 5 - Math.round(lean('ember'));
    const bars = bpm >= 110 ? 4 : bpm >= 90 ? 2 : 1;
    // One moment per section line: where it is, and which section owns it.
    const moments: Array<{ bar: number; owner: number }> = [];
    const momentAt = (bar: number, owner: number) => {
      if (moments.some((m) => m.bar === bar)) return true;
      const last = moments.filter((m) => m.owner !== owner && m.bar < bar).pop();
      if (last && bar - last.bar < fxEveryBars) return false;
      moments.push({ bar, owner });
      return true;
    };
    const hit = (bar: number) => {
      const t = bar * barSeconds;
      lay(stroke!.voice, t, { gain: 0.65 }, { bar, layer: layerOf(stroke!.voice) }, bar);
    };
    const arrive = (bar: number, dur: number, gain: number) => {
      lay(swell!.voice, bar * barSeconds, { dur, gain }, { bar, layer: layerOf(swell!.voice) }, bar);
    };
    let previous: string | null = null, returns = 0;
    const sections = arrangement.sections;
    sections.forEach((s, i) => {
      const next = sections[i + 1];
      const back = s.startBar > 0 ? sections[i - 1] : undefined;
      // A drop the lead-in already arrived on has its downbeat from there.
      const led = back && back.kind === 'breakdown' && returnInto(back, s);
      if (!led && stroke && s.impactFirst && fx.impact && s.startBar > 0 && momentAt(s.startBar, s.index)) {
        hit(s.startBar);
        if (swell) arrive(s.startBar, 1.8, 0.35);
      }
      if (fall && s.sweepFirst && fx.sweep && s.startBar > 0 && momentAt(s.startBar, s.index)) {
        lay(fall.voice, s.startBar * barSeconds, { dur: barSeconds * 2, gain: 0.45 }, { bar: s.startBar, layer: layerOf(fall.voice) }, s.startBar);
      }
      if (!next || !returnInto(s, next)) return;
      const line = next.startBar;
      const before = timeline[line - 1].layers.filter((l) => RHYTHM.has(l));
      const after = timeline[line].layers.filter((l) => RHYTHM.has(l));
      const gained = after.filter((l) => !before.includes(l)).length;
      const missing = [...played].filter((l) => !after.includes(l)).length;
      const contrast = gained / Math.max(1, gained + missing);
      const earned = contrast >= need - 1e-9 && (!sparse || gained >= sparseGained);
      const riser = rise && scene !== 'drone-forward' && earned && s.bars > bars + 2
        ? (haze || bars === 1 ? (swell ? 'swell-long' : null) : 'riser') : null;
      const accent = stroke && fx.impact && next.impactFirst ? 'swell-impact' : null;
      // the bar's drop-out with no noise over it (his ear 10-29, "Wind slush not fitting"): the fall leads out of a
      // section, never in; the drop-out keeps its turn in the alternation and its moment in the spacing
      const drop = fall && fx.sweep ? 'drop-out' : null;
      const order = returns % 2 === 0 ? [riser, accent, drop] : [accent, drop, riser];
      returns++;
      const pick = order.find((x) => x && x !== previous) ?? null;
      if (!pick || !momentAt(line, s.index)) { previous = null; return; }
      previous = pick;
      const STEPS = [0.35, 0.5, 0.65];
      const level = STEPS[Math.max(0, (gained >= 5 ? 2 : gained === 4 ? 1 : 0) - (sparse ? 1 : 0))];
      if (pick === 'riser' || pick === 'swell-long') {
        const from = line - bars;
        if (pick === 'riser') lay(rise!.voice, from * barSeconds, { dur: bars * barSeconds, gain: level }, { bar: from, layer: layerOf(rise!.voice) }, line, true);
        else arrive(line, bars * barSeconds, level * 0.7);
        if (stroke && fx.impact && next.impactFirst) hit(line);
      } else if (pick === 'swell-impact') {
        hit(line);
        if (swell) arrive(line, 1.8, 0.35);
      }
    });
    // Whether `next` brings the kick back after `s`: a section whose grammar
    // has the kick off in its last phrase (a breakdown, in this grammar) into
    // a drop or a groove that plays it on its first bar. That is what a
    // lead-in is for.
    function returnInto(s: Section, next: Section): boolean {
      if (!['drop', 'main'].includes(next.kind) || !kickGate || s.phrases[s.phrases.length - 1].layers[kickGate]) return false;
      const line = next.startBar;
      return line > 0 && line < timeline.length && !timeline[line - 1].layers.includes(kickGate) && timeline[line].layers.includes(kickGate);
    }
  }

  // **The arrangement's phrases** (PLAN-UNIFY U2, `src/phrasing.ts`): where the theme's small things are the house's own
  // (a place that draws them, no phrase planner over the kit, no complete arrangement, no pinned treatment), the long
  // mains take sub-segments by the phrase map, the drums answer the structural arrivals, the bass leaves before a drop
  // and a return, and a main's end into a break is its cooldown. Planned off the bars as the loop laid them and the glue
  // the lead-ins put down; its figures are sub-sections, played with the house's own below.
  // A complete arrangement (a track row's own rhythm cells) is phrased too: its cells are a promise the figures keep (the
  // roles it owns are never edited), so a phrase there is what the kit leaves free — a filtered phrase, the bass and
  // the chords out for a bar, the bass's outs, the glue's answers.
  const phraseRates = switchOn(style, 'subSections') ? (placesOn ? placeAt('subSections')?.rates : null) ?? PLACED.subSectionsHouse ?? null : null;
  const phrasingOn = switchOn(style, 'phrasing') && !!time && !!phraseMap && !devPlan && !!phraseRates && !request.treatment && bpm >= PHRASING_ROWS.ring.leastBpm
    && (phraseRates.fill > 0 || phraseRates.dropOut > 0 || phraseRates.switchUp > 0 || phraseRates.turnaround > 0) && (DERIVED ? DERIVED.drumsOn : true)
    // never a held drone over a broken beat: the beat's own displacement against the drone is that groove's motion
    // (his ear 10-13 on the Spark and Loom combo, seed 10 with the drone in front: "groovy", keep it; and its documented
    // fan track, seed 1 theme 16, the drone behind a two-step); a drone over the house's four is the house's own scene
    // (his goldens) and is phrased
    && !((scene === 'drone-forward' || scene === 'drone-back') && !!breakRow);
  // **Whether the theme's bass glides** (U2b, the lift into a drop or a return): every voice its bass notes play slides
  // into a note from `slideFrom` over `slideTime` (the sub's topology), so a note under the anchor's first one rises
  // into it, and the line moves inside its bars (a held line, every note on a bar's one, takes no pickup: its notes
  // are the harmony's boundaries); a bass that does not is lifted by the glue's swell alone
  // (the voice the line ends up on: a place's roles row turns the line onto its own at the end, `turnRoles`)
  const glidesInto = (voice: string) => BY_NAME[voice]?.row?.topology === 'sub';
  const rolesEntry = placesOn ? placeAt('roles') : null;
  const turnedBass = rolesEntry?.bass ? SOUNDS[rolesEntry.bass] ?? null : null;
  const bassGlides = (layers: ReadonlySet<string>) => {
    const notes = events.filter((e) => layers.has(e.layer) && typeof e.p.midi === 'number');
    const voices = new Set(notes.map((e) => e.voice));
    return voices.size > 0 && [...voices].every(glidesInto) && (!turnedBass || glidesInto(turnedBass)) && notes.some((e) => (e.step ?? 0) !== 0);
  };
  // the glue's gates' verdict on the theme as it stands (house-v2's `glueGates`, read again below on the final events)
  const glueKept = () => {
    if (!switchOn(style, 'glueGates')) return true;
    const s2 = style as { layers?: { rows: Record<string, { mean: Record<string, number> }> }; hatCentroid?: Record<string, number> };
    const brightness = Object.fromEntries(Object.entries(s2.layers?.rows ?? {}).map(([k, r]) => [k, r.mean.zephyr]));
    return glueVerdict({ style, spell: bias.spell, events, kit: DERIVED?.kit, brightness, hatCentroid: s2.hatCentroid ?? {} }).keep;
  };
  // whether a house glue row would sound its slot's voice into a line (`glueAt` below, asked before it lays it)
  const glueLane = (slot: string) => (slot === 'impact' ? stroke : slot === 'swell' ? swell : slot === 'sweep' ? fall : slot === 'riser' ? rise : null);
  const glueWould = (slot: string, line: number, n: number): boolean => {
    const lane = glueLane(slot);
    const allowed = slot === 'impact' ? fx.impact : slot === 'sweep' ? fx.sweep : slot === 'riser' ? fx.riser : !!swell;
    if (!lane || !allowed || line <= 0 || line >= bars) return false;
    if (events.some((e) => e.layer === layerOf(lane.voice) && e.bar != null && e.bar >= line - n - 1 && e.bar <= line + 1)) return false;
    // (a noise the glue's gates will take is no sound: `glueKept` below)
    return !isNoiseGlue(lane.voice) || glueKept();
  };
  // **The top form, settled on the bars as laid** (round top-form): what the plan read off the lanes before a bar was
  // laid, checked against the hits: the clock and the answer's splash borrow the theme's own open hat, so a theme that
  // strikes none plays neither (the answer keeps its backbeat); a breather, a second drop, a staged entry and the hats'
  // growth and ghosts need a closed hat over their bars, and a breather is never a bar of nothing.
  if (TOP?.subs.length) {
    const OPEN_V = new Set(LANES.filter((l) => l.role === 'offbeat' && l.slot === 'open').map((l) => voiceOf(l)));
    const HAT_L = new Set(LANES.filter((l) => l.role === 'offbeat').map((l) => layerOf(voiceOf(l))));
    // (an open hat that rings: its own voice, not a closed hat's, ringing a tenth of a second or more to -10 dB — a tight
    // hat in the open slot rings none, and its 'tss' would be a tick in place of a tick)
    const CLOSED_V = new Set(LANES.filter((l) => l.role === 'offbeat' && l.slot !== 'open').map((l) => voiceOf(l)));
    const ring10 = (v: string): number => {
      const t10 = (BY_NAME[v]?.row?.parameters as { t10?: number | string } | undefined)?.t10;
      return typeof t10 === 'number' ? t10 : typeof t10 === 'string' ? Number((INSTRUMENTS.hats as Record<string, unknown>)[t10] ?? 0) : 0;
    };
    const openHeard = events.some((e) => HAT_L.has(e.layer) && OPEN_V.has(e.voice) && !CLOSED_V.has(e.voice) && ring10(e.voice) >= 0.1);
    const BACK_L = new Set(LANES.filter((l) => l.role === 'backbeat').map((l) => layerOf(voiceOf(l))));
    const backHeard = events.some((e) => BACK_L.has(e.layer));
    const closedAt = new Set(events.filter((e) => HAT_L.has(e.layer) && !OPEN_V.has(e.voice)).map((e) => e.bar));
    // (a closed hat over most of a span's bars: a lane whose mask rests a bar in two still carries it)
    const hatsOver = (x: SubSection) => { let n = 0; for (let b = x.startBar; b < x.startBar + x.bars; b++) if (closedAt.has(b)) n++; return 2 * n; };
    const gone = new Set<SubSection>();
    for (const x of TOP.subs) {
      if (x.top === 'clock' && !openHeard) gone.add(x);
      else if (x.top === 'answer' && (!openHeard || !backHeard)) {
        const lanes = Object.fromEntries(Object.entries(x.row.figure?.lanes ?? {}).filter(([role]) => role === 'open' ? openHeard : role === 'backbeat' ? backHeard : true));
        if (!Object.keys(lanes).length) gone.add(x);
        else x.row = { ...x.row, figure: { ...x.row.figure, lanes } };
      } else if ((x.top === 'breather' || x.top === 'second-drop' || x.top === 'grow' || (x.top === 'steps' && !x.row.figure?.layers) || x.row.id === 'top/rota-ghosts-in')
        && hatsOver(x) < x.bars) gone.add(x);
    }
    if (gone.size) {
      for (let i = subs.length - 1; i >= 0; i--) if (gone.has(subs[i])) subs.splice(i, 1);
      TOP.subs = TOP.subs.filter((x) => !gone.has(x));
      for (const x of gone) if (x.top === 'steps') for (let b = x.startBar; b < x.startBar + x.bars; b++) TOP.hats.delete(b);
      for (const x of gone) if (x.top === 'second-drop') TOP.opens = TOP.opens.filter((o) => o.bar !== x.startBar + x.bars);
    }
  }
  // **The scene** (round hat-scene, `src/hat-scene.ts`; his word 10-16: "voices give it a main gravity that hats can work
  // of on segments"): what the theme's own voices strike, bar by bar — the figure (the keys, the stabs, the lead), the
  // bass, the pad's strikes, the hand part — read where the hats move (the hat moves' box) and the theme is its own: a
  // track recipe that wants something (a row with no wants is the theme it was), a motif row's or a tool's motif, or a
  // pin's part is never read, and a theme that carries one reads no scene, so a part laid over a theme keeps its drum score
  const sceneDrew = new Set((composition?.trace.recipes ?? []).map((r) => r.id));
  const sceneOn = phrasingOn && (ownTheme || wanted.identity) && !request.motif && !forceMotif && !request.pin && !heldRoles.has('offbeat') && hatsMoveHere(bias.spell as unknown as Record<string, number>, !breakRow)
    && !events.some((e) => e.part && !sceneDrew.has(e.part));
  let hatSceneAt: SceneBar[] | null = null;
  // a hat voice's ring to -10 dB (its row's own, or the room's field it names): a tight hat in the open slot rings none
  const ringOf = (v: string): number => {
    const t10 = (BY_NAME[v]?.row?.parameters as { t10?: number | string } | undefined)?.t10;
    return typeof t10 === 'number' ? t10 : typeof t10 === 'string' ? Number((INSTRUMENTS.hats as Record<string, unknown>)[t10] ?? 0) : 0;
  };
  const sceneVaried: NonNullable<Phrasing['scene']>['varied'] = [];
  const phrased = phrasingOn ? (() => {
    const roleLayers = (role: string) => new Set(LANES.filter((l) => l.role === role).map((l) => layerOf(voiceOf(l))));
    const K = roleLayers('kick'), B = roleLayers('backbeat'), O = roleLayers('offbeat'), BASS = roleLayers('bassline');
    // the tops (U2b): the sixteenth lane and the open hat, what thins under a filtered phrase and a cooldown
    const SIXTEENTH = roleLayers('sixteenth'), OPEN = new Set(LANES.filter((l) => l.role === 'offbeat' && l.slot === 'open').map((l) => voiceOf(l)));
    const drewPart = new Set((composition?.trace.recipes ?? []).map((r) => r.id));
    const kitAt: BarKit[] = Array.from({ length: bars + 1 }, () => ({ kick: false, backbeat: false, offbeat: false, earlyHats: false, bass: false, drums: false, held: false, tops: false, sixteenths: false,
      cover: { bass: 0, drone: 0, figure: 0, harmony: 0 } }));
    // the sixteenths each held part sounds over, by its lanes' layers: the bass, the held layer (the pad), the figure (the keys)
    const PARTS = { bass: BASS, drone: roleLayers('sustained'), figure: roleLayers('figure') } as const;
    const partSounding = { bass: new Uint8Array((bars + 1) * 16), drone: new Uint8Array((bars + 1) * 16), figure: new Uint8Array((bars + 1) * 16) };
    const hats = new Array<number>(bars + 1).fill(0);
    const s16 = barSeconds / 16, sounding = new Uint8Array((bars + 1) * 16);
    // (the seams' energy, hat-moves: the sixteenths each tonal voice sounds over, so a pad or a lead entering or leaving
    // is read where the harmony already covers the bar)
    const voiceSounding = new Map<string, Uint8Array>();
    // what sounds over a bar: a note's span (at least its own bar)
    const over = (e: PlanEvent, f: (k: BarKit) => void) => { const z = Math.min(bars, Math.floor((e.t + Number(e.p.dur ?? 0)) / barSeconds - 1e-6)); for (let b = e.bar; b <= Math.max(e.bar, z); b++) f(kitAt[b]); };
    for (const e of events) {
      if (e.p.gone || e.bar == null || e.bar < 0 || e.bar > bars) continue;
      // (hat-moves: where the hand part strikes, the hats' room and a gap's answer: the lane's own player and a hand row
      // the composition drew, never a track recipe's or a pin's part, so a part laid over a theme keeps its drum score)
      if (e.stroke !== undefined && (!e.part || drewPart.has(e.part))) (kitAt[e.bar].hands ??= []).push(e.step ?? 0);
      // (the hands a build plays through are the hand player's, never the tops a build's gestures read)
      if (handsThrough.has(e)) continue;
      const k = kitAt[e.bar];
      if (K.has(e.layer) || B.has(e.layer) || O.has(e.layer) || SIXTEENTH.has(e.layer)) k.onsets = (k.onsets ?? 0) + 1;
      if (SIXTEENTH.has(e.layer)) k.tops = k.sixteenths = true;
      else if (O.has(e.layer) && OPEN.has(e.voice)) k.tops = k.open = true;
      if (typeof e.p.midi === 'number') for (const part of ['bass', 'drone', 'figure'] as const) if (PARTS[part].has(e.layer)) {
        const a = Math.max(0, Math.floor(e.t / s16)), z = Math.min(partSounding[part].length, Math.ceil((e.t + Number(e.p.dur ?? 0)) / s16));
        for (let i = a; i < z; i++) partSounding[part][i] = 1;
      }
      if (K.has(e.layer)) k.kick = k.drums = true;
      else if (B.has(e.layer)) k.backbeat = k.drums = true;
      else if (O.has(e.layer)) { k.offbeat = k.drums = true; hats[e.bar]++; (k.hatSteps ??= []).push(e.step ?? 0);
        { const L = (k.hatLoud ??= { open: 0, closed: 0 }), w = OPEN.has(e.voice) ? 'open' : 'closed'; L[w] = Math.max(L[w], Number(e.p.vel ?? 1)); } if ((e.step ?? 0) < PHRASING_ROWS.ring.answers.breatheSteps) k.earlyHats = true; }
      else if (BASS.has(e.layer) && typeof e.p.midi === 'number') over(e, (x) => { x.bass = true; });
      else if (typeof e.p.midi === 'number' && TONAL_LAYERS.has(e.layer)) {
        // the sixteenths a harmonic or melodic note sounds over
        const a = Math.max(0, Math.floor(e.t / s16)), z = Math.min(sounding.length, Math.ceil((e.t + Number(e.p.dur ?? 0)) / s16));
        for (let i = a; i < z; i++) sounding[i] = 1;
        const key = `${e.layer}:${e.voice}`, vs = voiceSounding.get(key) ?? new Uint8Array(sounding.length);
        voiceSounding.set(key, vs);
        for (let i = a; i < z; i++) vs[i] = 1;
      }
    }
    // a bar holds the space without the bass where the hats tick in it, or where no gap in its harmony is longer than
    // the guards' hole (max(1.5 felt beats, 0.7 s))
    const holeSteps = Math.max(1.5 * time!.feltBeatS, 0.7) / s16;
    for (let b = 0; b <= bars; b++) {
      let gap = 0, most = 0;
      let on = 0;
      for (let i = b * 16; i < (b + 1) * 16; i++) { gap = sounding[i] ? 0 : gap + 1; most = Math.max(most, gap); on += sounding[i]; }
      kitAt[b].cover.harmony = on / 16;
      // the tonal voices sounding over a beat of the bar or more
      let voices = 0;
      for (const vs of voiceSounding.values()) { let n = 0; for (let i = b * 16; i < (b + 1) * 16; i++) n += vs[i]; if (n >= 4) voices++; }
      kitAt[b].voices = voices;
      kitAt[b].held = hats[b] >= 2 || most <= holeSteps;
      for (const part of ['bass', 'drone', 'figure'] as const) {
        let n = 0;
        for (let i = b * 16; i < (b + 1) * 16; i++) n += partSounding[part][i];
        kitAt[b].cover[part] = n / 16;
      }
    }
    if (sceneOn) {
      // the scene, bar by bar: per sixteenth the loudest onset of each voice
      const S = Array.from({ length: bars + 1 }, sceneBar), PAD = roleLayers('sustained');
      for (const e of events) {
        if (e.p.gone || e.bar == null || e.bar < 0 || e.bar > bars || typeof e.step !== 'number' || e.step < 0 || e.step > 15) continue;
        if (e.part && !drewPart.has(e.part)) continue;
        const x = S[e.bar], q = Math.round(e.step), v = Number(e.p.vel ?? 1);
        // (the sixteenth as rounded is the bar's own: never an index past its last)
        if (q > 15) continue;
        const voice = e.stroke !== undefined ? 'hands' : typeof e.p.midi !== 'number' ? null : BASS.has(e.layer) ? 'bass' : PAD.has(e.layer) ? 'pad' : TONAL_LAYERS.has(e.layer) ? 'figure' : null;
        if (voice) x[voice][q] = Math.max(x[voice][q], v);
        else if (K.has(e.layer)) x.kick[q] = Math.max(x.kick[q], v);
        // (where the figure's note stops sounding, as played, a strum's late voices too: the call a hat answer waits out)
        if (voice === 'figure') x.ends[q] = Math.max(x.ends[q], (e.t + Number(e.p.dur ?? 0)) / s16 - e.bar * 16);
        // (the bass's too, round hat-seams: the call where the figure rests and the bass carries the bar)
        else if (voice === 'bass') x.bassEnds[q] = Math.max(x.bassEnds[q], (e.t + Number(e.p.dur ?? 0)) / s16 - e.bar * 16);
      }
      hatSceneAt = S;
      // **a hat variation by the gravity**: one that fills over busy voices, adds a sixteenth on the gravity's own or
      // thins over a resting figure takes the next of its kind that does not, its other lanes as drawn
      const openShared = LANES.some((l) => l.role === 'offbeat' && l.slot !== 'open' && OPEN.has(voiceOf(l)));
      const openAt = new Map<number, Set<number>>();
      for (const e of events) if (O.has(e.layer) && OPEN.has(e.voice) && e.bar != null) { const m = openAt.get(e.bar) ?? new Set<number>(); openAt.set(e.bar, m); m.add(e.step ?? 0); }
      const canOpen = openAt.size > 0;
      const hatSt = (b: number): SceneHatSteps => {
        const all = [...new Set(kitAt[b]?.hatSteps ?? [])], open = [...(openAt.get(b) ?? [])];
        return { all, open, closed: openShared ? all : all.filter((q) => !open.includes(q)), sixteenths: !!kitAt[b]?.sixteenths, canOpen };
      };
      for (const v of subs) if (v.kind === 'variation') {
        const span = Array.from({ length: v.bars }, (_, i) => v.startBar + i).filter((b) => b < bars);
        const r = sceneVariation(v.row, v.alternates ?? [], gravityOf(span.map((b) => S[b])), span.map(hatSt));
        if (!r) continue;
        sceneVaried.push({ bar: v.startBar, bars: v.bars, from: r.played.id, to: r.row.id, why: r.reason });
        v.drawn = v.row; v.row = r.row; v.alternates = r.alternates; v.label = r.row.name; v.figure = r.row.id;
      }
    }
    const near = PHRASING_ROWS.ring.answers.gestureBars * barSeconds;
    // a gesture is where it starts and where it arrives: a riser or a sweep landing on the line is one there
    const gestures = events.filter((e) => e.layer === 'fx' && !/weather|vinyl|airBed/i.test(e.voice)).flatMap((e) => [e.t, e.t + Number(e.p.dur ?? 0)]);
    // the bed at a bar (hat-moves, the seams' texture): the held voices' own hold — a pad, a held lead, a reese under
    // it (a struck one none, a voice with no timbre of its own, the sine sub, none) — and an air bed under it
    const bedHold = new Float32Array(bars + 1), bedAir = new Uint8Array(bars + 1);
    for (const e of events) {
      if (e.p.gone || e.bar == null || typeof e.t !== 'number') continue;
      const z = Math.min(bars, Math.floor((e.t + Number(e.p.dur ?? 0)) / barSeconds - 1e-6));
      if (typeof e.p.midi === 'number') {
        // (the bass as it will sound: a place's roles row turns the line onto its own voice at the end, `turnRoles`)
        const T = TIMBRES[BASS.has(e.layer) && turnedBass ? turnedBass : typeof e.p.timbre === 'string' ? e.p.timbre : e.voice];
        const h = T && !T.struck && T.family !== 'noise' && T.family !== 'effect' ? T.hold ?? 0 : 0;
        for (let b = Math.max(0, e.bar); b <= Math.max(e.bar, z); b++) bedHold[b] = Math.max(bedHold[b], h);
      } else if (/weather|airBed/i.test(e.voice) || (/vinyl/i.test(e.voice) && Number(e.p.dur ?? 0) >= 4 * barSeconds)) {
        for (let b = Math.max(0, e.bar); b <= Math.max(e.bar, z); b++) bedAir[b] = 1;
      }
    }
    return planPhrasing({ row: PHRASING_ROWS.ring, seed, spell: bias.spell, ...(bias.played ? { played: bias.played } : {}), bpm, time: time!, map: phraseMap!, sections: arrangement.sections, bars,
      bed: (b) => ({ hold: bedHold[b] ?? 0, air: !!bedAir[b] }),
      openHits: events.filter((e) => O.has(e.layer) && OPEN.has(e.voice) && e.bar != null).map((e) => ({ bar: e.bar as number, step: e.step ?? 0 })),
      glueWould: (slot, line, n) => glueWould(slot, line, n),
      // the open hat's ring to -10 dB (its row's own, or the room's field it names): a tight hat in the open slot rings none
      openRing: Math.max(0, ...[...OPEN].map(ringOf)),
      drawn: subs, treatments: TREATMENT_ROWS, four: !breakRow, kit: (b) => kitAt[b] ?? kitAt[bars], keep: pickupBars, held: heldRoles,
      // a row that says so keeps its drums as the record's (round bigbeat-drums-fix; the row's own fact since
      // rc-fix-rules, 11-10: read off `origin` and the break kit it had reached every mined Drum & Bass row too)
      keepsDrums: recipe?.placement?.keepsDrums === true,
      ...(hatSceneAt ? { scene: (b: number) => hatSceneAt?.[b] ?? null } : {}),
      openShared: LANES.some((l) => l.role === 'offbeat' && l.slot !== 'open' && OPEN.has(voiceOf(l))),
      gestured: (b) => gestures.some((t) => Math.abs(t - b * barSeconds) <= near),
      // a part's lane (a pinned part's, a part the composition drew: a hand row) is never a build's to roll or thin; a
      // track row's own cells are (his word on the drums at a break), and the stop silences every lane
      spare: new Set([...(request.pin ? [request.pin.role] : []), ...(composition?.trace.recipes?.flatMap((r) => r.roles) ?? [])].map(laneRoleOf)),
      filterMoves: (a, z) => {
        // the arrangement's own line, in bars, before any phrase is laid on it: a point inside the out, or its value at
        // the build's stop, away from where it stood at the out's start
        const pts = shaped?.filter ?? filterCurve(arrangement);
        const at = (b: number) => { let prev = pts[0]; for (const p of pts) { if (p.bar >= b) return prev.bar === p.bar ? p.value : prev.value + (p.value - prev.value) * (b - prev.bar) / (p.bar - prev.bar); prev = p; } return prev?.value ?? 0; };
        const v0 = at(a), end = z - 1 / 8;
        return pts.some((p) => p.bar > a + 1e-6 && p.bar < end && Math.abs(p.value - v0) > 0.01 * v0) || Math.abs(at(end) - v0) > 0.01 * v0;
      },
      // the answer on a glue gesture's own sound: the crash on a struck one, the reverse swell on a swell's shape or a noise
      // the glue's gates govern — never on a held bed the palette drew into the slot (a vinyl bed struck at a line is a
      // crackle, not a crash or a swell)
      can: { crash: !!stroke && !!fx.impact && !((TIMBRES[stroke.voice]?.hold ?? 0) >= 1), reverse: !!swell && isNoiseGlue(swell.voice), glide: bassGlides(BASS),
        swell: !!swell && isNoiseGlue(swell.voice) && events.some((e) => e.voice === swell.voice),
        // the glue's riser where the theme already sounds it (U2d: a whoosh's riser, never a voice the cast did not count)
        riser: !!rise && fx.riser && events.some((e) => e.voice === rise.voice) && glueKept(),
        strokeSounds: !!stroke && events.some((e) => e.voice === stroke.voice),
        // ...and whether the glue's gates below will keep its noises (U2d: a reverse cymbal or a riser the gate takes is no gesture)
        glue: glueKept() },
      beatS: beat });
  })() : null;
  if (phrased) {
    // the answers: a crash into the hall and a reverse swell into the arrival on the glue's own lanes (the glue's gates
    // below admit or refuse them as they do every glue noise), the hats breathing for the arrival's first beats
    const A = PHRASING_ROWS.ring.answers;
    const hatsLayers = new Set(LANES.filter((l) => l.role === 'offbeat').map((l) => layerOf(voiceOf(l))));
    const breathe = new Set<number>();
    for (const x of phrased.phrasing.answers) {
      const t = x.bar * barSeconds;
      if (x.parts.includes('crash') && stroke) lay(stroke.voice, t, { gain: A.crashGain }, { bar: x.bar, layer: layerOf(stroke.voice), label: x.label }, x.bar);
      if (x.parts.includes('reverse') && swell) lay(swell.voice, t, { dur: A.reverseBeats * beat, gain: A.reverseGain }, { bar: x.bar, layer: layerOf(swell.voice), label: x.label }, x.bar);
      if (x.parts.includes('hatsBreathe') && !heldRoles.has('offbeat')) breathe.add(x.bar);
    }
    if (breathe.size) {
      const kept = events.filter((e) => !(breathe.has(e.bar) && hatsLayers.has(e.layer) && !e.part && (e.step ?? 0) < A.breatheSteps));
      events.length = 0;
      events.push(...kept);
    }
  }
  const phraseSubs = new Set<SubSection>(phrased?.subs ?? []);
  const refusedGlue = new Set<string>(phrased?.refusedGlue ?? []);
  // (the hats' moves last of all: every other figure, a gesture's borrowed open hat among them, plays as it did)
  const isHatMove = (x: SubSection) => x.row.id.startsWith('phrasing/hats/');
  // (a seam or a phrase event on an eighth-bar answer's bar wins it, round top-form: the answer is the groove's clock,
  // the phrase event the bar's own)
  if (phrased && TOP?.subs.some((x) => x.top === 'answer')) {
    const taken = new Set<number>();
    for (const x of phrased.subs) for (let b = x.startBar; b < x.startBar + x.bars; b++) taken.add(b);
    for (let i = subs.length - 1; i >= 0; i--) if (subs[i].top === 'answer' && taken.has(subs[i].startBar)) subs.splice(i, 1);
    TOP.subs = TOP.subs.filter((x) => x.top !== 'answer' || subs.includes(x));
  }
  // **The lid takes one of the house's top switches** (round tops-bus, `src/tops-bus.ts` `lidOf`; T06): inside a main
  // after the first, the hats' drop-out on the bar before a line is played as the top held under the bus's low-pass and
  // snapped open on the line, so the house's own switch there is not played. Chosen here, before the small things play.
  const hatsHere = (): boolean => { const hats = new Set(LANES.filter((l) => l.role === 'offbeat').map((l) => layerOf(voiceOf(l)))); return events.some((e) => hats.has(e.layer)); };
  const lidChoice = switchOn(style, 'topsLid') && kickGate && topsPlaced(bpm, hatsHere())
    ? lidOf({ sections: arrangement.sections, subs, kickAt: (b) => !!timeline[b]?.layers.includes(kickGate as string), birds: bias.spell }) : null;
  const allSubs = (phrased ? [...subs, ...phrased.subs.filter((x) => !isHatMove(x)), ...phrased.subs.filter(isHatMove)] : subs)
    .filter((x) => x !== lidChoice?.takes);
  let phraseHeard = new Set<SubSection>();
  if (allSubs.length) {
    const strokeVoice = stroke ? voiceOf(stroke.lane) : null;
    // The roles past the drums (round M1): the open hat alone, the bassline, the keys and the pad, by the lane table.
    const roleLanes = (role: string, filter: (l: Lane) => boolean, extra: { borrow?: boolean; held?: boolean }) => {
      const lanes = LANES.filter(filter);
      if (!lanes.length) return null;
      const voices = new Set(lanes.map((l) => voiceOf(l)));
      const layer = layerOf([...voices][0]);
      return [role, { layer, voices, ...extra }] as const;
    };
    const roles: RoleLanes = Object.fromEntries([
      roleLanes('open', (l) => l.role === 'offbeat' && l.slot === 'open', { borrow: true }),
      // (hat-moves: the closed hats alone, a move's own lane)
      roleLanes('closed', (l) => l.role === 'offbeat' && l.slot !== 'open', {}),
      roleLanes('bassline', (l) => l.role === 'bassline', { held: true }),
      roleLanes('figure', (l) => l.role === 'figure', { held: true }),
      roleLanes('drone', (l) => l.role === 'sustained', { held: true }),
    ].filter((x): x is NonNullable<typeof x> => !!x));
    // The glue a figure plays on its line, as the lead-ins lay it: the slot's
    // own voice where this theme's palette carries it, and never where a glue
    // event already sits within a bar of the line.
    const glueAt = (slot: string, line: number, n: number, level: number): boolean => {
      const lane = slot === 'impact' ? stroke : slot === 'swell' ? swell : slot === 'sweep' ? fall : slot === 'riser' ? rise : null;
      const allowed = slot === 'impact' ? fx.impact : slot === 'sweep' ? fx.sweep : slot === 'riser' ? fx.riser : !!swell;
      if (!lane || !allowed || line <= 0 || line >= bars) return false;
      // (a noise row its seam refused, hat-moves: the hats' move in its place)
      if (refusedGlue.has(`${slot}@${line}`)) return false;
      const from = line - n;
      if (events.some((e) => e.layer === layerOf(lane.voice) && e.bar != null && e.bar >= from - 1 && e.bar <= line + 1)) return false;
      const was = events.length;
      if (slot === 'impact') lay(lane.voice, line * barSeconds, { gain: level }, { bar: line, layer: layerOf(lane.voice) }, line);
      else if (slot === 'swell') lay(lane.voice, line * barSeconds, { dur: n * barSeconds, gain: level }, { bar: line, layer: layerOf(lane.voice) }, line);
      else lay(lane.voice, from * barSeconds, { dur: n * barSeconds, gain: level }, { bar: from, layer: layerOf(lane.voice) }, line, slot === 'riser');
      // (a wind already rising into this line took the louder level and laid nothing new)
      if (events.length > was) subGlue.push({ ev: events[events.length - 1], line });
      return true;
    };
    const beforeSubs = phrased ? [...events] : null;
    const playedSubs = playSubSections(events as any, allSubs, at, subRates?.crash && strokeVoice === 'crash' ? { voice: strokeVoice, layer: layerOf(strokeVoice) } : null,
      { bars: pickupBars, roles, glue: glueAt, held: heldRoles, own: (e) => (e as PlanEvent).stroke !== undefined });
    // the hats' moves never bring a voice the theme no longer sounds (hat-moves: an open hat the house's own figures took
    // out everywhere is not copied back in by a move)
    {
      const byMove = (e: PlanEvent) => typeof e.by === 'string' && e.by.startsWith('phrasing/hats/');
      // (a build's borrowed open hat is no voice heard: the hats' own thinning below takes it where nothing else sounds it)
      const sounding = new Set(events.filter((e) => !byMove(e) && !(typeof e.by === 'string' && e.by.includes('+build'))).map((e) => e.voice));
      if (events.some((e) => byMove(e) && !sounding.has(e.voice))) {
        const kept = events.filter((e) => !byMove(e) || sounding.has(e.voice));
        events.length = 0;
        events.push(...kept);
      }
    }
    // a voice the arrangement's phrases took off its last bars is played there as it was (U2c: a build's hats resting
    // took a loose hat struck only on two fill bars out of the theme: never a voice the cast counted taken away)
    if (beforeSubs) {
      // (a build's own copies are not the voice heard: U2d, a choked open hat copied from the one loose hat a rest took)
      const now = new Set(events.filter((e) => !(typeof e.by === 'string' && e.by.includes('+build'))).map((e) => e.voice));
      const lost = beforeSubs.filter((e) => !now.has(e.voice) && phrased!.subs.some((x) => e.bar >= x.startBar && e.bar < x.startBar + x.bars));
      // never inside a build's roll or its stop (the review of U2c): a hit there is put back only outside the window, and
      // a voice with none outside keeps one, moved to the beat before its window
      const windowAt = new Map<number, number>();
      const playedSet = new Set(playedSubs);
      for (const x of phrased!.subs) if (playedSet.has(x) && (x.row.id.includes('+build') || x.row.id.startsWith('phrasing/stop-')))
        for (const e of Object.values(x.row.figure?.lanes ?? {})) if (e.clear !== undefined) windowAt.set(x.startBar, Math.min(windowAt.get(x.startBar) ?? 16, e.clear));
      const outside = (e: PlanEvent) => e.bar == null || !windowAt.has(e.bar) || (e.step ?? 0) < windowAt.get(e.bar)!;
      for (const voice of new Set(lost.map((e) => e.voice))) {
        const hits = lost.filter((e) => e.voice === voice);
        const kept = hits.filter(outside);
        if (kept.length) { events.push(...kept); continue; }
        // (the beat before the window, over the bar line where the window starts on its one: U2d's builds of a bar or two)
        const e = hits[0];
        let bar = e.bar, step = windowAt.get(e.bar)! - 4;
        while (step < 0 || (windowAt.has(bar) && step >= windowAt.get(bar)!)) {
          if (step < 0) { bar -= 1; step += 16; } else step -= 4;
          if (bar < 0) { bar = e.bar; step = 0; break; }
        }
        events.push({ ...e, t: at(bar, step) + (e.t - at(e.bar, e.step ?? 0)), bar, step });
      }
    }
    // the arrangement's phrases are named on the track's `phrasing`, not on the readout's bars (read by nothing new)
    phraseHeard = new Set(playedSubs.filter((s) => phraseSubs.has(s)));
    const heard = playedSubs.filter((s) => !phraseSubs.has(s));
    // A layer switched out cuts the held notes ringing into its first bar out.
    for (const c of gateCuts) {
      const t0 = c.bar * barSeconds;
      const voices = new Set(LANES.filter((l) => l.gate === c.role).map((l) => voiceOf(l)));
      for (const e of events) if (voices.has(e.voice) && !(e as { part?: unknown }).part && e.role !== 'sparse-keys' && e.t < t0 - 1e-9 && typeof e.p.dur === 'number' && e.t + e.p.dur > t0 + 1e-9)
        e.p = { ...e.p, dur: t0 - e.t };
    }
    namedSubs = [...heard, ...[...gateHeard].filter((s) => !heard.includes(s))];
    // The readout names the sub-section a bar is in, where it was heard.
    for (const row of timeline) { const s = subAt(namedSubs, row.bar); if (s) row.sub = s.label; }
  }
  // **The hats inside a phrase, by its gravity** (round hat-scene, `src/hat-scene.ts`): the hats' own hits (the house's
  // figure and its variations', never a move's, a gesture's, a stop's or a part's) a little softer in a busy bar and
  // fuller in a resting one, their offbeats with the gravity's where it accents some and not all, a sixteenth the figure
  // strikes too stepped back from (a ghost taken out where the bar is busy); and one ghost of the closed hat in a resting
  // bar's gap, off a stream of its own. Only in the sections the hats move in, on the bars no move, gesture, stop,
  // landing, span or small thing of the house's holds.
  const sceneNote = hatSceneAt && phrased ? (() => {
    const S = hatSceneAt, R = HAT_SCENE;
    const HL = new Set(LANES.filter((l) => l.role === 'offbeat').map((l) => layerOf(voiceOf(l))));
    const OPENV = new Set(LANES.filter((l) => l.role === 'offbeat' && l.slot === 'open').map((l) => voiceOf(l)));
    const openShared = LANES.some((l) => l.role === 'offbeat' && l.slot !== 'open' && OPENV.has(voiceOf(l)));
    const varIds = new Set(subs.filter((x) => x.kind === 'variation').flatMap((x) => [x.row, ...(x.alternates ?? [])].map((r) => r.id)));
    const varBars = new Set(subs.filter((x) => x.kind === 'variation').flatMap((x) => Array.from({ length: x.bars }, (_, i) => x.startBar + i)));
    const skip = new Set<number>(phrased.hatBars);
    for (const g of phrased.phrasing.segments) for (let b = g.from; b < g.to; b++) skip.add(b);
    const own = (e: PlanEvent) => HL.has(e.layer) && !e.part && !e.p.gone && (!e.by || varIds.has(String(e.by)));
    const byBar = new Map<number, PlanEvent[]>();
    for (const e of events) if (e.bar != null && own(e)) { const xs = byBar.get(e.bar) ?? []; byBar.set(e.bar, xs); xs.push(e); }
    const fillP = fillChance(bias.spell as unknown as Record<string, number>, R);
    const out = new Set<PlanEvent>(), add: PlanEvent[] = [], filled: number[] = [];
    let shaped = 0;
    for (const sec of arrangement.sections) {
      if (!PHRASING_ROWS.ring.segments.sections.includes(sec.kind)) continue;
      const starts = (sec.phrases?.length ? sec.phrases.map((p) => p.startBar) : [sec.startBar]).filter((b) => b >= sec.startBar && b < sec.startBar + sec.bars);
      starts.forEach((p0, i) => {
        const p1 = Math.min(starts[i + 1] ?? sec.startBar + sec.bars, sec.startBar + sec.bars, bars);
        const g = gravityOf(Array.from({ length: p1 - p0 }, (_, k) => S[p0 + k]), R);
        for (let b = p0; b < p1; b++) {
          const hits = byBar.get(b);
          if (skip.has(b) || !hits?.length) continue;
          const loud = new Map<string, number>();
          for (const e of hits) loud.set(e.voice, Math.max(loud.get(e.voice) ?? 0, Number(e.p.vel ?? 1)));
          for (const e of hits) {
            const db = levelOf({ step: e.step ?? 0, share: Number(e.p.vel ?? 1) / (loud.get(e.voice) || 1), closed: openShared || !OPENV.has(e.voice) }, S[b], g, R);
            if (db === -Infinity) { out.add(e); continue; }
            // (a velocity never past 1: a lift past it is carried by the hit's gain, which the hats' voice reads as its level)
            if (db) { const v = Number(e.p.vel ?? 1) * 10 ** (db / 20); e.p = { ...e.p, vel: Math.min(1, v), ...(v > 1 ? { gain: Number(e.p.gain ?? 1) * v } : {}) }; shaped++; }
          }
          // the fill: a resting bar's one ghost, never in a variation's bars (the house's own figure there)
          if (varBars.has(b) || fillStep(S[b], g, [], R) === null || !new Rng(`${seed}::hats:scene:${b}`).chance(fillP)) continue;
          const closed = hits.filter((e) => !out.has(e) && (openShared || !OPENV.has(e.voice))).sort((x, y) => Number(y.p.vel ?? 1) - Number(x.p.vel ?? 1))[0];
          const q = closed ? fillStep(S[b], g, hits.filter((e) => !out.has(e)).map((e) => e.step ?? 0), R) : null;
          if (!closed || q === null) continue;
          const { part: _part, ...rest } = closed;
          add.push({ ...rest, t: at(b, q) + (closed.t - at(b, closed.step ?? 0)), bar: b, step: q, by: 'hats/scene', p: { ...closed.p, vel: Number(closed.p.vel ?? 1) * R.fill.level } });
          filled.push(b);
        }
      });
    }
    if (out.size || add.length) { const kept = events.filter((e) => !out.has(e)); events.length = 0; events.push(...kept, ...add); }
    return { varied: sceneVaried, shaped, out: out.size, filled };
  })() : null;
  // **The hat figure across a phrase** (round hat-figure, `src/hat-figure.ts`; his word 10-17: "hats in the figure sound
  // like a good improvement, we could explore it too"): the theme's own hats varied bar to bar the way a drummer plays a
  // groove — the bar after the line plain, a small thing half-way, the turnaround into the line — by the scene's state
  // at the bar and the birds. Only on the bars the scene shapes (no move, answer, gesture, stop, landing, span or small
  // thing of the house's holds them, and no seam a move may sit on, laid or not), never in a hat variation's bars nor on
  // a bar the scene's fill filled; every hit a copy of the bar's own, on a step no kick, no figure or bass strike, no
  // hand stroke and no hat stands on.
  const figureNote = sceneNote && hatSceneAt && phrased ? (() => {
    const S = hatSceneAt, R = HAT_SCENE, F = HAT_FIGURE;
    const HL = new Set(LANES.filter((l) => l.role === 'offbeat').map((l) => layerOf(voiceOf(l))));
    const TOPS = new Set([...HL, ...LANES.filter((l) => l.role === 'sixteenth').map((l) => layerOf(voiceOf(l)))]);
    const OPENV = new Set(LANES.filter((l) => l.role === 'offbeat' && l.slot === 'open').map((l) => voiceOf(l)));
    const openShared = LANES.some((l) => l.role === 'offbeat' && l.slot !== 'open' && OPENV.has(voiceOf(l)));
    const openRings = !openShared && Math.max(0, ...[...OPENV].map(ringOf)) >= F.open.ring;
    const varIds = new Set(subs.filter((x) => x.kind === 'variation').flatMap((x) => [x.row, ...(x.alternates ?? [])].map((r) => r.id)));
    const skip = new Set<number>([...phrased.hatBars, ...phrased.hatSeams]);
    for (const g of phrased.phrasing.segments) for (let b = g.from; b < g.to; b++) skip.add(b);
    for (const x of subs) if (x.kind === 'variation') for (let b = x.startBar; b < x.startBar + x.bars; b++) skip.add(b);
    for (const b of sceneNote.filled) skip.add(b);
    const own = (e: PlanEvent) => HL.has(e.layer) && !e.part && !e.p.gone && (!e.by || varIds.has(String(e.by)));
    // (the steps taken, as the bar now plays: its hats and tops, its kick, its notes but the pad's, its hand strokes —
    // every figure laid, a move's, a gesture's, a part's among them)
    const KICK = new Set(LANES.filter((l) => l.role === 'kick').map((l) => layerOf(voiceOf(l))));
    const PAD = new Set(LANES.filter((l) => l.role === 'sustained').map((l) => layerOf(voiceOf(l))));
    const byBar = new Map<number, PlanEvent[]>(), taken = new Map<number, Set<number>>(), strikes = new Map<number, Set<number>>();
    const mark = (m: Map<number, Set<number>>, b: number, q: number) => { const x = m.get(b) ?? new Set<number>(); m.set(b, x); x.add(q); };
    for (const e of events) {
      if (e.bar == null || e.p.gone) continue;
      const q = Math.round(e.step ?? 0);
      const note = typeof e.p.midi === 'number' && !PAD.has(e.layer) && !TOPS.has(e.layer);
      if (TOPS.has(e.layer) || KICK.has(e.layer) || note || e.stroke !== undefined) mark(taken, e.bar, q);
      if (note) mark(strikes, e.bar, q);
      if (own(e)) { const xs = byBar.get(e.bar) ?? []; byBar.set(e.bar, xs); xs.push(e); }
    }
    const closedOf = (b: number) => (byBar.get(b) ?? []).filter((e) => openShared || !OPENV.has(e.voice));
    const openOf = (b: number) => (byBar.get(b) ?? []).filter((e) => !openShared && OPENV.has(e.voice));
    const level = (e: PlanEvent) => Number(e.p.vel ?? 1) * Number(e.p.gain ?? 1);
    const phrases: Array<{ from: number; to: number }> = [], gravity = new Map<number, ReturnType<typeof gravityOf>>();
    for (const sec of arrangement.sections) {
      if (!PHRASING_ROWS.ring.segments.sections.includes(sec.kind)) continue;
      const starts = (sec.phrases?.length ? sec.phrases.map((p) => p.startBar) : [sec.startBar]).filter((b) => b >= sec.startBar && b < sec.startBar + sec.bars);
      starts.forEach((p0, i) => {
        const p1 = Math.min(starts[i + 1] ?? sec.startBar + sec.bars, sec.startBar + sec.bars, bars);
        if (p1 <= p0) return;
        phrases.push({ from: p0, to: p1 });
        const g = gravityOf(Array.from({ length: p1 - p0 }, (_, k) => S[p0 + k]), R);
        for (let b = p0; b < p1; b++) gravity.set(b, g);
      });
    }
    const words = planHatFigure({ seed, spell: bias.spell as unknown as Record<string, number>, phrases,
      skip: (b) => skip.has(b),
      state: (b) => {
        const x = S[b], g = gravity.get(b);
        if (busyAt(x, R)) return 'busy';
        if (g && g.rest < 1 && restsAt(x, R)) return 'rest';
        const fig = x.figure.flatMap((v, q) => (v > 0 ? [q] : []));
        return fig.length && fig.length <= F.hold.strikes && Math.max(...fig.map((q) => x.ends[q])) >= F.hold.to ? 'hold' : 'normal';
      },
      hats: (b) => {
        const c = closedOf(b);
        return c.length ? { closed: c.map((e) => ({ step: Math.round(e.step ?? 0), vel: level(e) })), open: openOf(b).map((e) => Math.round(e.step ?? 0)) } : null;
      },
      free: (b, q) => q >= 0 && q < 16 && !taken.get(b)?.has(q) && !(S[b].kick[q] > 0) && !(S[b].figure[q] > 0) && !(S[b].bass[q] > 0) && !(S[b].hands[q] > 0),
      struck: (b) => [...new Set([...struckAt(S[b]), ...(strikes.get(b) ?? [])])],
      canOpen: (b, a, z) => openRings && events.some((e) => e.bar != null && e.bar >= a && e.bar < z && own(e) && OPENV.has(e.voice)),
    }, F);
    const out = new Set<PlanEvent>(), add: PlanEvent[] = [];
    const lift = (e: PlanEvent, db: number) => { const v = Number(e.p.vel ?? 1) * 10 ** (db / 20); e.p = { ...e.p, vel: Math.min(1, v), ...(v > 1 ? { gain: Number(e.p.gain ?? 1) * v } : {}) }; };
    for (const w of words) {
      const b = w.bar, closed = closedOf(b);
      const loud = closed.reduce((x, e) => (level(e) > level(x) ? e : x), closed[0]);
      const copy = (src: PlanEvent, q: number, vel: number): PlanEvent => {
        const { part: _part, ...rest } = src;
        return { ...rest, t: at(b, q) + (src.t - at(src.bar as number, src.step ?? 0)), bar: b, step: q, by: 'hats/figure', p: { ...src.p, vel } };
      };
      for (const g of w.ghosts ?? []) add.push(copy(loud, g.step, Number(loud.p.vel ?? 1) * g.level));
      if (w.open !== undefined) {
        // the theme's own open hat, the nearest it plays (one sounds in the phrase), on the closed hat's step (that one out)
        const opens = events.filter((e) => own(e) && OPENV.has(e.voice) && e.bar != null).sort((x, y) => Math.abs((x.bar as number) - b) - Math.abs((y.bar as number) - b));
        if (!opens.length) continue;
        for (const e of closed) if (Math.round(e.step ?? 0) === w.open) out.add(e);
        add.push(copy(opens[0], w.open, Number(opens[0].p.vel ?? 1)));
      }
      if (w.accent) {
        // (over its own voice's loudest in the bar, read before the others step back: a lane's trim is its level, never
        // the accent's)
        const top = new Map<string, number>();
        for (const e of closed) top.set(e.voice, Math.max(top.get(e.voice) ?? 0, level(e)));
        for (const e of closed) {
          if (Math.round(e.step ?? 0) !== w.accent.step) { lift(e, w.accent.rest); continue; }
          lift(e, w.accent.db + 20 * Math.log10((top.get(e.voice) ?? level(e)) / Math.max(1e-9, level(e))));
        }
      }
    }
    if (out.size || add.length) { const kept = events.filter((e) => !out.has(e)); events.length = 0; events.push(...kept, ...add); }
    return words.map((w) => ({ bar: w.bar, kind: w.kind, place: w.place, state: w.state }));
  })() : null;
  // **The marks the arrangement's phrases asked for** (U2b, his ear 10-13): a reverse swell into a line (a filtered
  // phrase's, an out's lift) on the glue's swell where the theme already sounds it (never a voice the cast did not
  // count), and the bass's glide into a drop or a return — a note `semitones` under the anchor's first bass note, the
  // same voice and level, sliding up into it over the out's last beats. Each only where the sub-section it marks was heard.
  const glided = new Set<object>();
  if (phrased) {
    const M = phrased.moves, heardBy = (by?: SubSection) => !by || phraseHeard.has(by);
    // an answer's own reverse swell into the same line is the one (it is pushed above)
    const answered = new Set(phrased.phrasing.answers.filter((x) => x.parts.includes('reverse')).map((x) => x.bar));
    if (swell && events.some((e) => e.voice === swell.voice))
      for (const x of M.swells) if (heardBy(x.by) && !answered.has(x.bar))
        lay(swell.voice, x.bar * barSeconds, { dur: x.beats * beat, gain: x.gain, ...glueParams(x.sound, { gain: x.gain }) }, { bar: x.bar, layer: layerOf(swell.voice), label: `a reverse swell into ${x.bar}, the arrangement's phrase` }, x.bar);
    // a build's crash on the line (U2b, U2c), the theme's own struck crash, never a second one on the bar
    if (stroke && events.some((e) => e.voice === stroke.voice))
      for (const c of M.crashes) if (heardBy(c.by) && !events.some((e) => e.voice === stroke.voice && e.bar === c.bar))
        lay(stroke.voice, c.bar * barSeconds, { gain: PHRASING_ROWS.ring.answers.crashGain, ...glueParams(c.sound, { gain: PHRASING_ROWS.ring.answers.crashGain }) }, { bar: c.bar, layer: layerOf(stroke.voice), label: `a crash on ${c.bar}, the build's landing` }, c.bar);
    const bassLayers = new Set(LANES.filter((l) => l.role === 'bassline').map((l) => layerOf(voiceOf(l))));
    // the line's median velocity: a glide is struck at least at it (the review of U2b: 17 of 252 glides copied a
    // ghost note's and landed at ghost velocity)
    const vels = events.filter((e) => bassLayers.has(e.layer) && typeof e.p.midi === 'number' && !e.p.gone).map((e) => Number(e.p.vel ?? 1)).sort((a, b) => a - b);
    const medianVel = vels.length ? vels[Math.floor(vels.length / 2)] : 1;
    for (const g of M.glides) if (heardBy(g.by)) {
      const t0 = g.bar * barSeconds, dur = g.beats * beat;
      const first = events.filter((e) => bassLayers.has(e.layer) && typeof e.p.midi === 'number' && !e.p.gone && e.t >= t0 - 1e-6 && e.t < t0 + barSeconds)
        .sort((a, b) => a.t - b.t)[0];
      if (!first || !glidesInto(first.voice)) continue;
      const { part: _part, ...rest } = first;
      const vel = Math.max(Number(first.p.vel ?? 1), medianVel);
      events.push({ ...rest, t: t0 - dur, bar: g.bar - 1, step: 16 - Math.round(4 * g.beats), by: 'phrasing/bass-lift', label: `the bass gliding up into ${g.bar}`,
        p: { ...first.p, vel, dur, slideFrom: (first.p.midi as number) - g.semitones, slideTime: dur } });
      // ...and the note it lands on struck at least as the glide is (the review of U2c: a glide resolving to a ghost)
      if (Number(first.p.vel ?? 1) < vel) first.p = { ...first.p, vel };
      glided.add(g);
    }
    // **The gestures' marks** (U2d, `recipes/arrangement/gestures.json`), each only where its build was heard: the glue's
    // riser under a whoosh (the theme's own, where it sounds), the high-pass sweeping up across every pitched note
    // sounding over a whoosh's window (a path on the note, any voice reads one), the bass gated with the field across a
    // stutter, and the landing's bass (the kick alone: its first note moved to the second beat; the kick and the bass:
    // struck at the line's top)
    if (rise && events.some((e) => e.voice === rise.voice))
      for (const x of M.risers) if (heardBy(x.by) && !events.some((e) => e.voice === rise.voice && e.bar === x.bar - 1))
        lay(rise.voice, x.bar * barSeconds - x.beats * beat, { dur: x.beats * beat, gain: x.gain, ...glueParams(x.sound, { gain: x.gain }) }, { bar: x.bar - 1, layer: layerOf(rise.voice), label: `a riser into ${x.bar}, the build's` }, x.bar, true);
    const pitched = (e: PlanEvent) => typeof e.p.midi === 'number' && !e.p.gone && (TONAL_LAYERS.has(e.layer) || bassLayers.has(e.layer));
    const round4 = (x: number) => +x.toFixed(4);
    for (const h of M.hps) if (heardBy(h.by)) {
      // an even rise in octaves in five corners, from the floor to `hz` where the window ends, held to the line, gone after it
      const corners = [0, 0.25, 0.5, 0.75, 1].map((f) => ({ t: h.a + (h.z - h.a) * f, hz: 30 * (h.hz / 30) ** f }));
      for (const e of events) {
        const d = Number(e.p.dur ?? 0);
        if (!pitched(e) || e.p.hpPath !== undefined || !(e.t < Math.ceil(h.z / barSeconds - 1e-6) * barSeconds && e.t + d > h.a)) continue;
        const line = Math.ceil(h.z / barSeconds - 1e-6) * barSeconds;
        const path: number[] = [0, round4(e.t >= h.a ? 30 * (h.hz / 30) ** Math.min(1, (e.t - h.a) / (h.z - h.a)) : 30)];
        for (const c of corners) if (c.t > e.t + 1e-4) path.push(round4(c.t - e.t), round4(c.hz));
        if (e.t + d > line + 0.01) path.push(round4(Math.max(line, e.t) - e.t), round4(h.hz), round4(line - e.t + 0.01), 30);
        e.p = { ...e.p, hpPath: path };
      }
    }
    for (const g of M.gates) if (heardBy(g.by)) {
      for (const e of events) {
        const d = Number(e.p.dur ?? 0);
        if (!bassLayers.has(e.layer) || typeof e.p.midi !== 'number' || e.p.gone || e.p.gainPath !== undefined || !(e.t < g.z && e.t + d > g.a)) continue;
        const path: number[] = [0, 1];
        for (let t = g.a; t < g.z - 1e-6; t += g.s16) {
          const h = t + g.s16 / 2;
          for (const [x, f] of [[h - 0.006, 1], [h + 0.006, g.depth], [t + g.s16 - 0.006, g.depth], [t + g.s16 + 0.003, 1]] as const)
            if (x > e.t + 1e-4 && x < e.t + d) path.push(round4(x - e.t), round4(f));
        }
        if (path.length > 2) e.p = { ...e.p, gainPath: path };
      }
    }
    const landed = new Set<PlanEvent>();
    for (const l of M.landings) if (heardBy(l.by)) {
      const t0 = l.bar * barSeconds;
      const line = events.filter((e) => bassLayers.has(e.layer) && typeof e.p.midi === 'number' && !e.p.gone && e.t >= t0 - 1e-6 && e.t < t0 + barSeconds);
      const first = [...line].sort((a, b) => a.t - b.t)[0];
      if (!first || first.part) continue;
      if (l.kind === 'bass') {
        const top = Math.max(...line.map((e) => Number(e.p.vel ?? 1)));
        if (Number(first.p.vel ?? 1) < top) first.p = { ...first.p, vel: top };
      } else {
        // the first beat the kick's alone: the line's first note moved to the second beat (where none starts there),
        // every other note of the first beat out
        const t1 = t0 + beat, early = line.filter((e) => e.t < t1 - 1e-6 && !e.part);
        const onTwo = line.some((e) => Math.abs(e.t - t1) < 1e-3);
        for (const e of early) landed.add(e);
        const d = Number(first.p.dur ?? 0) - (t1 - first.t);
        if (first.t < t1 - 1e-6 && !onTwo && d > 0.05) { landed.delete(first); first.t = t1; first.step = 4; first.p = { ...first.p, dur: round4(d) }; }
      }
    }
    // (a note no longer than the beat the kick holds alone is that beat's: it goes)
    if (landed.size) { const kept = events.filter((e) => !landed.has(e)); events.length = 0; events.push(...kept); }
  }
  treat({ style, levels: roomLevels, parts, characters, events, upperEvents, phraseParameters, LANES, voiceOf, UPPERS, TEXTURE, silent,
    bars, arrangement, progression, at, beat, barSeconds, push, space: { tide: bias.spell.tide, drums: bias.derived.drumsOn } });
  // **The drums' weight by place** (round DNB-1): the backbeat and the bass
  // lifted where the nearest place says so, after the presence pass has set
  // their levels.
  const drumsRow = placesOn ? placeAt('drums') : null;
  // the voice the cast counts for an event: the drawn one where a place swapped only its sound (`DrumsEntry.soundOnly`)
  const castVoice = (e: PlanEvent) => e.drawn ?? e.voice;
  // the layers a role's lanes play on, for the passes below
  const layersOfRole = (...roles: string[]): Set<string> => new Set(LANES.filter((l) => roles.includes(l.role)).map((l) => layerOf(voiceOf(l))));
  // (round bird-glides) Root on the low end: the place's own row's leans, or the house's where no place stands nearer
  // (`rootHouse`). Not where a technique owns the foreground and gives Root its own meaning there (a zone's lanes, the
  // struck conversation's size, the sea, the journey)
  const rootOwned = !!(ZONE || convRow || journeyRow || seaRow);
  const rootHouse = placesOn && !rootOwned ? PLACED.rootHouse : undefined;
  const drumLeans = rootOwned ? undefined : drumsRow ? drumsRow.leans : rootHouse;
  const subLean = leanShift(drumLeans, 'subDb', PLAYED);
  if ((drumsRow && (drumsRow.backbeatDb || drumsRow.bassDb || drumsRow.kickDb)) || subLean) {
    const lifts = new Map<string, number>();
    // the birds on the line's lift (PLAN-UNIFY U2: Root, the low end's weight, inside ±2 dB at the fast places; nought at
    // the tile; everywhere else down from the house's Root to its nought, round bird-glides)
    const subDb = (drumsRow?.bassDb ?? 0) + subLean;
    for (const [role, db] of [['backbeat', drumsRow?.backbeatDb ?? 0], ['bassline', subDb], ['kick', drumsRow?.kickDb ?? 0]] as const)
      if (db) for (const l of LANES.filter((l) => l.role === role)) lifts.set(voiceOf(l), dbToGain(db));
    for (const e of events) { const g = lifts.get(e.voice); if (g) e.p = { ...e.p, gain: (e.p.gain ?? 1) * g }; }
  }
  // **The mined kit** (10-06, hands-on, `src/kit.ts`): where the place names a kit row, every bar in
  // which the kick, the backbeat or the hats play has that part's hits replaced by the row's: per lane
  // and step of its cycle, a chance, a level over the lane's loudest (with its spread) and an offset in
  // ms. The arrangement still says where the drums play; the row says what they play, and the moves
  // they make where the sub-sections fall. Its ghosts are struck soft on the snare.
  const K = drumsRow?.kit ? kitOf(drumsRow.kit) : null;
  // the hits the kit struck: each says whether it is a ghost (`hit`), where a drawn pattern's says it by velocity
  const kitHits = new Set<(typeof events)[number]>();
  // the hits a kit state struck (liquid-space): a passage's own drums, which the place's lifts and the hats' thinning leave as the state wrote them
  const stateHits = new Set<(typeof events)[number]>();
  if (K) {
    const beforeKit = new Set(events);
    // a row the link pins plays its own cells: the kit steps aside for every part the row writes (a drawn row does not, so
    // the place keeps its kit on a set's turn)
    const pinnedCells = (fromLibrary ? null : (recipe?.wants as { rhythm?: Record<string, unknown[]> } | undefined)?.rhythm) ?? {};
    const groups: Record<string, Set<string>> = Object.fromEntries((['kick', 'backbeat', 'offbeat'] as const)
      .filter((role) => !pinnedCells[role]?.length).map((role) => [role, layersOfRole(role)]));
    const tmpl: Record<string, Map<number, (typeof events)[number]>> = { kick: new Map(), backbeat: new Map(), offbeat: new Map() };
    const groove = (kind: string) => K.grooves.includes(kind);
    for (const e of events) for (const [g, ls] of Object.entries(groups)) if (e.layer && ls.has(e.layer) && e.bar != null) {
      const prev = tmpl[g].get(e.bar);
      if (!prev || (e.p.vel ?? 1) > (prev.p.vel ?? 1)) tmpl[g].set(e.bar, e);
    }
    // inside a groove the kit plays whole: a part a generic drop-out took out of a bar
    // comes back from the section's nearest bar (source 9 never drops its kick or hats inside a groove)
    for (const sec of arrangement.sections) {
      if (!groove(sec.kind)) continue;
      for (let b = sec.startBar; b < sec.startBar + sec.bars; b++) {
        if (!Object.values(tmpl).some((m) => m.has(b))) continue;
        for (const m of Object.values(tmpl)) if (!m.has(b)) {
          // the nearest bar inside the section, on either side: a bar before the section's line is never a
          // reason not to look after the gap (the review of 10-08, B2: a groove's opening bars lost their hats)
          for (let d = 1; d < sec.bars; d++) {
            const near = (b - d >= sec.startBar ? m.get(b - d) : undefined) ?? (b + d < sec.startBar + sec.bars ? m.get(b + d) : undefined);
            if (near) { m.set(b, near); break; }
          }
        }
      }
    }
    // the planner's drums out wherever the kit plays the bar, the rest in their order (one pass, not a splice a hit)
    const groupList = Object.entries(groups);
    let kept = 0;
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      if (!(e.layer && e.bar != null && groupList.some(([g, ls]) => ls.has(e.layer!) && tmpl[g].has(e.bar!)))) events[kept++] = e;
    }
    events.length = kept;
    const cycleOf = (bar: number) => ((bar % K.cycleBars) + K.cycleBars) % K.cycleBars;
    // a lane's velocity off a level: its own floor and span, a ghost under the backbeat's ghost line
    const velOf = (L: KitLane, rel: number) => {
      const v = L.vel ? L.vel[0] + L.vel[1] * rel : Math.max(0.12, rel);
      return L.ghost ? Math.min(GHOST_VEL - 0.02, v) : v;
    };
    const spaceOf = (L: KitLane, pan = L.pan) => ({ ...(pan != null ? { pan } : {}), ...(L.room != null ? { room: L.room } : {}), ...(L.reverb != null ? { reverb: L.reverb } : {}) });
    // the kit's offsets are against its kick: the lane that plays the bar's own kick
    const kickMs = Object.values(K.lanes).find((l) => l.plays === 'kick')?.steps[0]?.ms ?? 0;
    // **A bar in a state** (liquid-space, the plan's half-time phrases and an exposed passage's hints or pulse): it
    // plays the state's own lanes (`Kit.states`) and none of the kit's, off streams of their own; every other bar
    // strikes exactly what it struck.
    const STATES = statesOf(K);
    const kitStateAt = (bar: number): string | null => {
      if (!barState) return null;
      const asked = barState[bar] === 'half-time' ? 'half-time' : stateDrums(bar);
      const st = asked ? devPlan?.kitStates[asked] ?? asked : null;
      return st && STATES[st] ? st : null;
    };
    // the bar's own template, else the nearest bar's (the first of two as near, as a stable sort would hand it)
    const nearestOf = (m: Map<number, (typeof events)[number]>, bar: number) => {
      const own = m.get(bar);
      if (own) return own;
      let best: (typeof events)[number] | undefined, gap = Infinity;
      for (const [b, t] of m) { const d = Math.abs(b - bar); if (d < gap) { gap = d; best = t; } }
      return best;
    };
    // a lane that plays a voice of its own (the backbeat's ghosts) off a template whose voice the room had off: its gain
    // was struck over that room's "off" (S18), and is brought back to the voice it plays (PLAN-UNIFY U1, bug 3: a clap
    // room's ghosts stood some 47 dB over the crack's); nought anywhere else
    const offLift = (from: string, to: string): number => offShift(style, roomLevels, from, to);
    const laneTops = new Map<KitLane, number>();
    const laneTopOf = (lane: KitLane) => { let v = laneTops.get(lane); if (v === undefined) laneTops.set(lane, (v = Math.max(...lane.steps.map((x) => x.vel)))); return v; };
    // the seats of the kit's lanes and of each state's (round stereo-room): the lanes a bar strikes together, about their middle
    const seatMaps = new Map<string, ReturnType<typeof kitSeats>>();
    const seatsOf = (name: string) => {
      const state = name.includes(':') ? name.split(':')[0] : '';
      let m = seatMaps.get(state);
      if (!m) seatMaps.set(state, (m = kitSeats((state ? STATES[state].lanes : K.lanes) as Record<string, KitLane & { steps: Array<{ vel: number }> }>)));
      return m;
    };
    const strikeSteps = (name: string, lane: KitLane, bar: number, t: (typeof events)[number], r: Rng) => {
      const cyc = cycleOf(bar);
      for (const st of lane.steps) {
        if (Math.floor(st.step / 16) !== cyc || st.p < K.minP || !r.chance(st.p)) continue;
        // a kick note the transcription read under a quarter of the lane's level is its noise, and our kick's body makes it a thump
        if (lane.minVel != null && st.vel < lane.minVel) continue;
        const step = st.step % 16;
        const rel = Math.max(0.05, Math.min(1, st.vel + st.velSd * (r.float(-1, 1))));
        const vel = velOf(lane, rel);
        const voice = lane.plays === 'kick' || lane.plays === 'snare' ? t.voice : lane.plays;
        const time = Math.max(0, at(bar, step) + (st.ms - kickMs) / 1000);
        // the source's accent as level, not only as velocity (10-06: its snare on 4 louder than on 2, its soft hat's
        // accent after the downbeat; velocity alone barely moved our voices' level): over the lane's loudest step
        const laneTop = laneTopOf(lane);
        const share = Math.max(0.01, rel / Math.max(0.05, laneTop));
        const accent = lane.accent === 'level' ? share : Math.sqrt(share);
        const gain = (t.p.gain ?? 1) * dbToGain(lane.gainDb ?? 0) * accent * offLift(t.voice, voice);
        // the lane's place in the room (10-06, source 9's drums: hats left and wide, everything into a room)
        // ...held to the stage and answered across it (round stereo-room, `kitSeats`): the same draw, a seat about the kit's middle
        const seat = seatsOf(name).get(lane);
        const pan = lane.pan != null ? Math.max(-1, Math.min(1, (seat ? seat.pan : lane.pan) + (seat ? seat.spread : lane.panSpread ?? 0) * r.float(-1, 1))) : undefined;
        push(voice, time, { ...t.p, vel: +vel.toFixed(3), gain, ...spaceOf(lane, pan != null ? +pan.toFixed(3) + 0 : undefined), ...(lane.ghost ? { hit: 'ghost' } : {}) }, { bar, step, layer: layerOf(voice) });
        if (name.includes(':')) stateHits.add(events[events.length - 1]);
      }
    };
    for (const [name, lane] of Object.entries(K.lanes)) {
      const g = lane.group;
      for (const [bar, t] of tmpl[g]) {
        if (kitStateAt(bar)) continue;
        strikeSteps(name, lane, bar, t, new Rng(`${seed}::kit:${name}:${bar}`));
      }
    }
    if (barState) for (let bar = 0; bar < bars; bar++) {
      const state = kitStateAt(bar);
      if (!state) continue;
      for (const [name, lane] of Object.entries(STATES[state].lanes)) {
        const t = nearestOf(tmpl[lane.group], bar);
        if (t) strikeSteps(`${state}:${name}`, lane, bar, t, new Rng(`${seed}::kit:${state}:${name}:${bar}`));
      }
    }
    // a single hit of a lane, on the bar's own drum (or, with `nearest`, the nearest bar's where the bar has none)
    const kitVoice = (lane: string) => { const L = K.lanes[lane]; return L && (L.plays === 'kick' || L.plays === 'snare') ? null : L?.plays ?? null; };
    // **A lane's voice on a bar** (the research manual's §2, the kit-voice adapter): a lane that plays the bar's own
    // kick or snare resolves to the instrument the bar actually has (its template, or the nearest bar's), where
    // `kitVoice` alone said nothing, so a keep list, a free step or a clear can name those lanes too
    const laneVoiceAt = (lane: string, bar: number): string | null => {
      const named = kitVoice(lane);
      if (named || !K.lanes[lane]) return named;
      return nearestOf(tmpl[K.lanes[lane].group], bar)?.voice ?? null;
    };
    // how many events stand at a bar, a step and a voice, while the kit's moves run (`free` asks it; they change the
    // events only by `strike`, `drop` and `clear`, which keep it), so a free step is one look and not a walk of the track
    let standing: Map<string, number> | null = null;
    const standKey = (bar: number | null | undefined, step: number | null | undefined, voice: string | null) => `${bar}|${step}|${voice}`;
    const stand = (e: (typeof events)[number], n: number) => { if (standing) { const k = standKey(e.bar, e.step, e.voice); standing.set(k, (standing.get(k) ?? 0) + n); } };
    const unstand = (i: number) => { stand(events[i], -1); events.splice(i, 1); };
    const strike = (bar: number, step: number, lane: string, vel: number, nearest = false) => {
      const L = K.lanes[lane]; let t = tmpl[L.group]?.get(bar);
      if (!t && nearest) t = nearestOf(tmpl[L.group], bar);
      if (!t) return;
      const voice = kitVoice(lane) ?? t.voice;
      // a voice of its own off a template the room had off comes back to its own level, as the kit's lanes do (`offLift`)
      const gain = (t.p.gain ?? 1) * dbToGain(L.gainDb ?? 0) * offLift(t.voice, voice);
      push(voice, at(bar, step), { ...t.p, vel, gain, ...spaceOf(L), ...(L.ghost ? { hit: 'ghost' } : {}) }, { bar, step, layer: layerOf(voice) });
      stand(events[events.length - 1], 1);
    };
    const drop = (bar: number, step: number, lane: string) => {
      const t = tmpl[K.lanes[lane].group]?.get(bar); if (!t) return;
      const voice = kitVoice(lane) ?? t.voice;
      for (let i = events.length - 1; i >= 0; i--) if (events[i].bar === bar && events[i].step === step && events[i].voice === voice && (K.lanes[lane].plays !== 'snare' || (events[i].p.vel ?? 1) >= GHOST_VEL)) unstand(i);
    };
    const free = (bar: number, step: number, lane: string) => {
      const voice = laneVoiceAt(lane, bar);
      return standing ? !((standing.get(standKey(bar, step, voice)) ?? 0) > 0) : !events.some((e) => e.bar === bar && e.step === step && e.voice === voice);
    };
    const drumLayers = new Set(Object.values(groups).flatMap((g) => [...g]));
    // every hit of the lanes from a step to another, on the bar (a clear: the end of a bar left open)
    const clear = (bar: number, lanes: string[], from: number, to: number) => {
      const voices = new Set(lanes.map((l) => laneVoiceAt(l, bar)).filter(Boolean) as string[]);
      for (let i = events.length - 1; i >= 0; i--) {
        const e = events[i];
        if (e.bar === bar && e.step != null && e.step >= from && e.step < to && voices.has(e.voice) && !!e.layer && drumLayers.has(e.layer)) unstand(i);
      }
    };
    // the phrase fills inside a long groove, which no section line asks for: the last bar of each
    // phrase of a groove, at the row's odds, where no sub-section stands (the source fills
    // inside its drops every sixteen to thirty-two bars); under a phrase plan only the ones with somewhere to go
    const phraseFills: Array<{ kind: string; startBar: number; bars: number }> = (devPlan ? devPlan.fills.kept : kitPhraseFills(K, seed, arrangement.sections, subs))
      .map((b) => ({ kind: 'fill', startBar: b, bars: 1 }));
    // **The drop's lift in two stages** (10-06, hands-on; source 9 at 2:30-3:40): over a run of grooves (a drop and
    // the main after it are one run, as the source's one drop) the bars before its midpoint play a hat as straight
    // eighths; from the midpoint a closing hit every bar. A bar in a state plays its own hats.
    standing = new Map();
    for (const e of events) stand(e, 1);
    if (K.lift) for (const run of kitLiftRuns(K, arrangement.sections)) {
      const { eighths, close } = K.lift;
      const cleared = new Set(eighths.clears.map((l) => kitVoice(l)).filter(Boolean) as string[]);
      for (let b = run.eighthsFrom; b < run.mid; b++) {
        if (kitStateAt(b)) continue;
        for (let i = events.length - 1; i >= 0; i--) if (events[i].bar === b && cleared.has(events[i].voice)) unstand(i);
        for (const [st, vel] of eighths.steps) strike(b, st, eighths.lane, vel);
      }
      for (let b = run.mid; b < run.end; b++) if (!kitStateAt(b) && free(b, close.step, close.lane)) strike(b, close.step, close.lane, close.vel);
    }
    // **The kit's own small things** (10-06, hands-on): where the sub-sections fall, the moves source 9
    // makes there, read bar by bar over the whole tune against its two-bar groove (the row's `moves`); and the
    // phrase plan's own (liquid-space): its answers, each on its one bar, and its lifts, each over its span
    const playMoves = (moves: KitMove[], sub: { startBar: number; bars: number }, r: Rng) => {
      const last = sub.startBar + sub.bars - 1;
      for (const m of moves) {
        if (m.p != null && !r.chance(m.p)) continue;
        const bars = m.bar === 'first' ? [sub.startBar] : m.bar === 'last' ? [last] : Array.from({ length: sub.bars }, (_, i) => sub.startBar + i);
        for (const b of bars) {
          if (kitStateAt(b)) continue;
          if (m.clear) clear(b, m.clear, m.fromStep ?? 0, m.toStep ?? 16);
          else if (m.drop) drop(b, m.step!, m.drop);
          else if (m.lane && (!m.ifFree || free(b, m.step!, m.lane))) strike(b, m.step!, m.lane, m.vel ?? 0.5);
        }
      }
    };
    // a keys pickup owns its bars (liquid-space round 1, `KeysPlan.reserved`): no fill there
    const pickupOwns = (sub: { kind: string; startBar: number; bars: number }) => sub.kind === 'fill' && !!keysPlan
      && keysPlan.reserved.some((w) => w.kind === 'pickup' && w.from < (sub.startBar + sub.bars) * 16 && w.to > sub.startBar * 16);
    for (const sub of [...subs, ...phraseFills]) {
      if (pickupOwns(sub)) continue;
      const moves = K.moves?.[sub.kind];
      if (!Array.isArray(moves)) continue;
      playMoves(moves, sub, new Rng(`${seed}::kitmove:${sub.kind}:${sub.startBar}`));
    }
    if (devPlan) {
      const answers = answersOf(K);
      for (const a of devPlan.answers) playMoves(answers[a.answer] ?? [], { startBar: a.bar, bars: 1 }, new Rng(`${seed}::kitanswer:${a.bar}`));
      for (const l of devPlan.lifts) {
        const moves = K.moves?.[l.kind];
        if (Array.isArray(moves)) playMoves(moves, { startBar: l.from, bars: l.to - l.from }, new Rng(`${seed}::kitlift:${l.from}`));
      }
    }
    standing = null;
    // **The kit between sections** (10-06, hands-on; source 9 read bar by bar over the whole tune): its drums
    // are either in or out — none in an intro but the hats over its last four bars as a lead-in, none in a
    // breakdown (its build carries none either), and in an outro the kit plays on and stops clean eight bars
    // before the end. The row names, per kind, the lanes a section keeps; a kind it leaves out keeps the kit.
    // A section whose row gates the kit (`section.kit`, liquid-space: the mixing intro) keeps what its phrases
    // switched on, and a bar the plan puts in a state keeps its state's hits.
    if (K.sections) {
      const voicesOf = (lanes: string[], a: number, b: number) => new Set(lanes.flatMap((l) => {
        const named = kitVoice(l);
        if (named) return [named];
        const L = K.lanes[l]; if (!L) return [];
        const own = [...tmpl[L.group].entries()].filter(([bar]) => bar >= a && bar < b).map(([, t]) => t.voice);
        return own.length ? own : [laneVoiceAt(l, a)].filter(Boolean) as string[];
      }));
      for (const sec of arrangement.sections) {
        const rule = K.sections[sec.kind]; if (!rule) continue;
        if (sec.row && (recipeById(sec.row, SECTION_ROWS)?.section as { kit?: string } | undefined)?.kit === 'gated') continue;
        const a = sec.startBar, b = sec.startBar + sec.bars;
        const keep = rule.lanes ? voicesOf(rule.lanes, a, b) : null;
        // the section's drums out but what the row keeps, the rest in their order (one pass, not a splice a hit)
        const out = (e: (typeof events)[number]) => {
          if (!e.layer || !drumLayers.has(e.layer) || e.bar == null || e.bar < a || e.bar >= b) return false;
          if (stateHits.has(e)) return false;
          if (rule.lanesUntilBeforeEnd != null) return e.bar >= b - rule.lanesUntilBeforeEnd;
          const inLead = rule.lastBars != null && e.bar >= b - rule.lastBars;
          return !keep || !keep.has(e.voice) || (rule.lastBars != null && !inLead);
        };
        let j = 0;
        for (let i = 0; i < events.length; i++) if (!out(events[i])) events[j++] = events[i];
        events.length = j;
        // an intro's lead-in plays the hats wherever the section had none: the row's own steps over its last bars
        if (rule.lastBars && keep && keep.size) for (let bar = b - rule.lastBars; bar < b; bar++) {
          if (events.some((e) => e.bar === bar && keep.has(e.voice))) continue;
          for (const lane of rule.lanes ?? []) {
            const L = K.lanes[lane];
            for (const st of L.steps) if (Math.floor(st.step / 16) === cycleOf(bar) && st.p >= (rule.minP ?? 0)) strike(bar, st.step % 16, lane, velOf(L, st.vel), true);
          }
        }
      }
    }
    for (const e of events) if (!beforeKit.has(e)) kitHits.add(e);
  }
  // A ghost is a hit struck as one: the kit's by its lane (its snare on 2 is struck soft, 0.39, and is no ghost:
  // the review of 10-08, B4), a drawn pattern's by the backbeat's ghost line.
  const isGhost = (e: (typeof events)[number]) => (kitHits.has(e) ? e.p.hit === 'ghost' : (e.p.vel ?? 1) < GHOST_VEL);
  // **The throw by place** (round DNB-5, `DrumsEntry.throws`): on the last
  // backbeat of a phrase, at the row's chance, the snare sent to the echo and
  // the room by the row's amounts — one small event whose tail fills the bar
  // line, the dub delay as an instrument, drawn phrase by phrase.
  if (drumsRow?.throws) {
    const T = drumsRow.throws;
    const backbeat = layersOfRole('backbeat');
    for (const e of events) {
      if (!e.layer || !backbeat.has(e.layer) || e.bar == null || e.step !== 12 || (e.bar + 1) % T.everyBars) continue;
      if (isGhost(e) || !new Rng(`${seed}::throw:${e.bar}`).chance(T.chance)) continue;
      e.p = { ...e.p, delay: Math.max(T.delay, e.p.delay ?? 0), reverb: Math.max(T.reverb, e.p.reverb ?? 0) };
    }
  }
  // **The ghosts and the hats by place** (round DNB-3): the backbeat's ghosts
  // (struck as ghosts, `isGhost`) brought back under the lift that stands the
  // snare beside the kick, and the offbeat hats leaned by the place's number.
  if (drumsRow && (drumsRow.ghostDb || drumsRow.hatsDb)) {
    const backbeat = layersOfRole('backbeat'), offbeat = layersOfRole('offbeat');
    const ghost = dbToGain(drumsRow.ghostDb ?? 0), hats = dbToGain(drumsRow.hatsDb ?? 0);
    for (const e of events) {
      if (drumsRow.ghostDb && backbeat.has(e.layer) && isGhost(e)) e.p = { ...e.p, gain: (e.p.gain ?? 1) * ghost };
      else if (drumsRow.hatsDb && offbeat.has(e.layer)) e.p = { ...e.p, gain: (e.p.gain ?? 1) * hats };
    }
  }
  // **The kit under a lifted section by place** (round DNB-4,
  // `DrumsEntry.liftDrums`): where a section lifts the harmonic layer (a
  // breakdown, an intro whose row says so), the kit's roles the row names for
  // that kind of section play this many decibels quieter, so the drums that
  // play there play under the pads and not over them.
  if (drumsRow?.liftDrums) {
    const byLayer = new Map<string, Map<string, number>>();
    for (const [kind, roles] of Object.entries(drumsRow.liftDrums)) {
      const m = new Map<string, number>();
      for (const [role, db] of Object.entries(roles)) for (const l of LANES.filter((l) => l.role === role)) m.set(layerOf(voiceOf(l)), dbToGain(db));
      byLayer.set(kind, m);
    }
    for (const s of arrangement.sections) {
      const m = s.lift ? byLayer.get(s.kind) : undefined;
      if (!m) continue;
      const a = s.startBar * barSeconds - 1e-6, b = (s.startBar + s.bars) * barSeconds - 1e-6;
      // a hit is in the section its bar is in: the kit strikes ahead of the line by its ms offsets (a downbeat
      // hat 5.8 ms early), and by time the drop's first hat took the breakdown's -18 dB (the review of 10-08, B3)
      const inside = (e: (typeof events)[number]) => (e.bar != null ? e.bar >= s.startBar && e.bar < s.startBar + s.bars : e.t >= a && e.t < b);
      // a kit state's own hits (liquid-space: an exposed passage's hints or pulse) are at the level their lanes say
      for (const e of events) { const g = m.get(e.layer); if (g != null && inside(e) && !stateHits.has(e)) e.p = { ...e.p, gain: (e.p.gain ?? 1) * g }; }
    }
  }
  // **The bed far and wide** (round DNB-3, the support's `wet`): the held
  // layer's notes sent to the room and spread at least as far as the place says.
  if (supportRow?.wet && droneGate) {
    const { reverb, spread } = supportRow.wet;
    for (const e of events) if (e.layer === droneGate && e.role !== 'sparse-keys' && e.role !== 'detail')
      e.p = { ...e.p, reverb: Math.max(reverb, e.p.reverb ?? 0), spread: Math.max(spread, e.p.spread ?? 0) };
  }
  // **The place's own drums** (round DNB-2): a drawn kit voice swapped for the
  // row the place's sound word resolves to, on the events themselves, so a hit
  // keeps its step, level and trim and only the sound changes.
  if (drumsRow?.sounds) {
    const swap = new Map(Object.entries(drumsRow.sounds).map(([from, word]) => [from, SOUNDS[word] ?? null] as const)
      .filter((p): p is [string, string] => !!p[1] && passes('drum swap', p[0], p[1], p[0])));
    // ...at the level the drawn voice sounded at: a hit's gain was set against its own voice's level, and where the room
    // had that voice's word off (S18: an "off" is about the word's own voice; the planner struck it some 50 dB over the
    // room's −60), the voice in its place is moved by the difference (PLAN-UNIFY U1, the fast-place birds' bug 3: the
    // crack taking a clap the room had off). Anywhere else, nought: a snare taking the crack plays as it did
    const shift = new Map([...swap].map(([from, to]) => [from, offShift(style, roomLevels, from, to)] as const));
    const soundOnly = new Set(drumsRow.soundOnly ?? []);
    if (swap.size) for (const e of events) { const v = swap.get(e.voice); if (v) { const g = shift.get(e.voice)!; if (g !== 1) e.p = { ...e.p, gain: (e.p.gain ?? 1) * g }; if (soundOnly.has(e.voice)) e.drawn = e.voice; e.voice = v; } }
  }
  // **The broken kit's own sounds** (round snare-real): where the kit is broken and the break kit plays (the big beat
  // form's gate, `bigBeatFits`: a broken kit drawn forward at 100-150 BPM; round breaks-merge-check, 11-09: a broken kit
  // laid back, Vibe - Deep Dive's at 97 BPM and Spark 0.45, keeps the house's snare), the snare it drew plays as the
  // break's snare, on the events themselves and as a sound only (the cast counts the drawn voice); after the place's own
  // drums, so a snare a place already swapped (the crack) stays the place's
  const brokenSounds = kit === 'breaks' && bigBeatFits(!!breakRow, bpm, bias.spell.spark) ? (CAT as { brokenKitSounds?: Readonly<Record<string, string>> }).brokenKitSounds : undefined;
  if (brokenSounds) for (const e of events) { const v = brokenSounds[e.voice]; if (v && BY_NAME[v]) { e.drawn = e.drawn ?? e.voice; e.voice = v; } }
  // **The kit in front's own sounds** (round breaks-review, pass 4; forked in breaks-merge-check): where the kit is in
  // front (`kitInFront`), the bright piano plays as its pluck, a sound only, as the broken kit's snare does
  const frontSounds = kitInFront(!!breakRow, bpm, bias.spell.spark) ? (CAT as { kitInFrontSounds?: Readonly<Record<string, string>> }).kitInFrontSounds : undefined;
  if (frontSounds) for (const e of events) { const v = frontSounds[e.voice]; if (v && BY_NAME[v]) { e.drawn = e.drawn ?? e.voice; e.voice = v; } }
  // **The phrase plan, after the kit** (liquid-space, 10-11, `src/phrase-development.ts`): what the plan placed once
  // the drums are final — in the manual's order, the bass's dips on the snares the kit really struck, then the one
  // auxiliary part, then the effects, then the surface.
  if (devPlan) {
    const backbeat = layersOfRole('backbeat');
    // **The line steps aside under the snares that sound** (B5, B7): every phrase run's dips laid again on the
    // principal backbeats of the final events — a snare an answer took out, a fill moved or a half-time bar put on
    // the bar's middle leaves no dip where it was, and gains one where it is
    const DIPS = RIFF?.play.dips;
    if (DIPS) {
      const stepS = barSeconds / 16;
      const hits = [...new Set(events.filter((e) => !!e.layer && backbeat.has(e.layer) && e.bar != null && e.step != null && !isGhost(e))
        .map((e) => e.bar! * 16 + e.step!))].sort((a, b) => a - b);
      for (const e of events) {
        if (e.layer !== 'bass' || !Array.isArray(e.p.dips) || e.bar == null || e.step == null) continue;
        const whole = typeof e.p.curveDuration === 'number' ? e.p.curveDuration : Number(e.p.dur);
        const from = e.bar * 16 + e.step, length = Math.round((whole + (RIFF?.play.phraseGapS ?? 0)) / stepS);
        const dips: number[] = [];
        for (const hit of hits) if (hit >= from && hit < from + length) dips.push(+((hit - from) * stepS - DIPS.earlyS).toFixed(4), DIPS.db);
        e.p = { ...e.p, dips };
      }
    }
    // **The one auxiliary part** (P1, P3, P4, P5): its steps over each span the plan entered it for, on the kit's own
    // two-bar cycle, at its lane's trim and its row's level; every span ends where the plan said
    // **Under the phone's ceiling** (the catalogue's 220 units, the voices 4/12/35): the cast this theme already
    // sounds, and what it builds besides that the events do not show (at the merge, builder K's part space), with the
    // auxiliary part's voice and the surface's added where they are new. Over the ceiling, the auxiliary falls to the
    // row's cheapest part, then goes; then the surface goes (the manual: remove an optional auxiliary, then a bed)
    const unitsOf = (voices: Iterable<string>) => [...new Set(voices)].reduce((a, v) => a + (VOICE_COST_UNITS[BY_NAME[v]?.cost as keyof typeof VOICE_COST_UNITS] ?? 0), 0);
    // the keys' own space is cast too: its effects, in the same units
    // (a tone the birds swapped counts the part space the drawn tone would have built: it sounds no dearer, U3)
    const space = keysPlan?.cast?.space ?? keysPlan?.space;
    const castBesides = space ? effectsCost([...space.inserts, ...space.sends, ...space.sends.flatMap((x) => x.after ?? [])].map((x) => x.effect)) : 0;
    const sounding = new Set(events.map(castVoice));
    const before = unitsOf(sounding) + castBesides;
    const costWith = (aux: string | null, bed: boolean) => unitsOf([...sounding, ...(aux ? [aux] : []), ...(bed && SURFACE && devPlan.surface.length ? [SURFACE.voice] : [])]) + castBesides;
    let identity = devPlan.aux.identity, auxVoice = devPlan.aux.spans.length ? AUX?.parts[identity]?.voice ?? null : null, bedOn = true;
    const budget: NonNullable<DevelopmentPlan['budget']> = { ceiling: CAST_CEILING, before, aux: 'kept', surface: 'kept', after: 0 };
    if (costWith(auxVoice, true) > CAST_CEILING && auxVoice && AUX) {
      const cheapest = Object.entries(AUX.parts).sort((x, y) => unitsOf([x[1].voice]) - unitsOf([y[1].voice]))[0];
      if (cheapest && costWith(cheapest[1].voice, true) <= CAST_CEILING) { identity = cheapest[0]; auxVoice = cheapest[1].voice; budget.aux = `cheaper: ${identity}`; }
      else { auxVoice = null; budget.aux = 'dropped'; }
    }
    if (costWith(auxVoice, true) > CAST_CEILING) { bedOn = false; budget.surface = 'dropped'; }
    budget.after = costWith(auxVoice, bedOn);
    devPlan.budget = budget;
    if (budget.aux !== 'kept' || budget.surface !== 'kept') devPlan.summary += ` · over the ceiling (${budget.before} units): auxiliary ${budget.aux}, surface ${budget.surface}`;
    // the ambient voices' weather replaces the surface where it lays anything (admitted, with its fallback, below)
    if (voicesPlan?.weather.spans.length && SURFACE && bedOn && devPlan.surface.length) { replacedSurface = SURFACE.voice; bedOn = false; budget.surface = 'replaced by the weather'; }
    ambientCast = { unitsOf, castBesides };
    const part = auxVoice ? AUX?.parts[identity] : undefined;
    const auxHits: PlanEvent[] = [];
    if (part) {
      const roles: readonly string[] = BY_NAME[part.voice]?.roles ?? [];
      const lane = LANES.find((l) => roles.includes(l.role));
      for (const span of devPlan.aux.spans) for (let bar = span.from; bar < span.to; bar++) {
        const r = new Rng(`${seed}::auxhit:${bar}`);
        for (const st of part.steps) {
          const play = r.chance(st.p), wobble = r.float(-0.08, 0.08), pan = r.float(-0.1, 0.1);
          if (Math.floor(st.step / 16) !== ((bar % part.cycleBars) + part.cycleBars) % part.cycleBars || !play) continue;
          const step = st.step % 16;
          const gain = (lane ? trimOf(lane, part.voice).gain ?? 1 : 1) * dbToGain(part.gainDb);
          push(part.voice, at(bar, step), { vel: +Math.max(0.05, Math.min(1, st.vel * (1 + wobble))).toFixed(3), gain,
            ...(part.pan != null ? { pan: +Math.max(-1, Math.min(1, part.pan + pan)).toFixed(3) } : {}),
            ...(part.room != null ? { room: part.room } : {}), ...(part.reverb != null ? { reverb: part.reverb } : {}), ...(st.params ?? {}) },
          { bar, step, layer: layerOf(part.voice) });
          auxHits.push(events[events.length - 1]);
        }
      }
    }
    // **One throw** (F1): the plan's backbeat throw on its phrase's fourth bar, or its rim answer's last hit, into the
    // place's echo and room by the place's own amounts; the place's end throw was checked when the plan drew it
    const T = drumsRow?.throws;
    for (const th of devPlan.throws) {
      const target = th.kind === 'mid'
        ? events.find((e) => e.bar === th.bar && e.step === 12 && !!e.layer && backbeat.has(e.layer) && !isGhost(e))
        : auxHits.filter((e) => e.bar === th.bar).pop();
      if (target && T) target.p = { ...target.p, delay: Math.max(T.delay, target.p.delay ?? 0), reverb: Math.max(T.reverb, target.p.reverb ?? 0) };
      (th as { played?: boolean }).played = !!(target && T);
    }
    // **The surface** (N1, N4): one bed under each span the plan found, in events of the row's length laid end to end
    // (the voice's own fades overlap them into one surface, and a seek resumes it on the next), each at its place on
    // the span's one slow arc of level and brightness; the last ends a fade early, so the bed is gone at the line
    layOldSurface = () => {
      if (!SURFACE) return;
      const fade = SURFACE.tailS ?? 0;
      for (const span of devPlan.surface) {
        const n = span.to - span.from;
        for (let b = span.from; b < span.to; b += SURFACE.segmentBars) {
          const segBars = Math.min(SURFACE.segmentBars, span.to - b), last = b + segBars >= span.to;
          const u0 = (b - span.from) / n, u1 = (b + segBars - span.from) / n;
          const db = SURFACE.present[span.class] + arcAt(SURFACE.level, (u0 + u1) / 2) + (devEntry?.surfaceDb ?? 0);
          const dur = segBars * barSeconds - (last ? fade : 0);
          if (dur <= 0.5) continue;
          push(SURFACE.voice, b * barSeconds, { dur: +dur.toFixed(4), vel: SURFACE.vel, gain: +dbToGain(db).toFixed(4),
            lpMul: [+arcAt(SURFACE.bright, u0).toFixed(3), +arcAt(SURFACE.bright, u1).toFixed(3)], midi: SURFACE.midi, reverb: SURFACE.reverb },
          { bar: b, layer: layerOf(SURFACE.voice) });
        }
      }
    };
    if (SURFACE && bedOn) layOldSurface();
  }
  // **The ambient voices, admitted and laid** (liquid-ambient), once every pass that adds a voice has run (the sparse
  // texture's lift, the silence's fill): every new part through the phrase plan's units against the cast the program
  // will really sound, in the admission row's order against its target, each fallback recorded (a weather over it gives
  // the surface back); then the motif on its owner (a keys-voiced note on each of the tone's layers into the part's
  // space, as the keys' own), the fillers, the weather, the thunder
  const layAmbientVoices = () => {
    if (!voicesPlan || !devPlan || !ambientCast) return;
    admitAmbient(voicesPlan, { sounding: new Set(events.map(castVoice)), besides: ambientCast.castBesides, ceiling: CAST_CEILING, unitsOf: ambientCast.unitsOf, surfaceVoice: replacedSurface, keysPlan: keysPlan! });
    devPlan.summary += ` · ${voicesPlan.summary}`;
    if (replacedSurface && !voicesPlan.weather.spans.length) { devPlan.budget!.surface = 'kept: the weather was over the budget'; layOldSurface?.(); }
    {
      const sectionKind = (bar: number) => (arrangement.sections.find((x) => bar >= x.startBar && bar < x.startBar + x.bars) ?? arrangement.sections[arrangement.sections.length - 1]).kind;
      const keysMix = (bar: number) => { let at = keysPlan!.sections[0]; for (const x of keysPlan!.sections) if (x.startBar <= bar) at = x; return at.levelDb; };
      // a row that forbids the sustained role forbids it here too: an ambient detail on a held voice (the wave pad at the
      // slow corner) is not laid under a mined Breaks recipe whose record holds nothing (round bigbeat-drums-fix)
      const noHeld = (recipe?.forbids ?? []).includes('sustained');
      for (const a of ambientEvents(voicesPlan, { barSeconds, spell: bias.spell as unknown as Record<string, number>, sectionKind, seed: String(seed) })) {
        if (a.bar < 0 || a.bar >= bars) continue;
        if (noHeld && a.role === 'detail' && BY_NAME[a.voice]?.roles.includes('sustained')) continue;
        if (a.keysLayer) {
          const { levelDb, ...p } = a.p as { levelDb: number } & NoteParams;
          for (const L of keysPlan!.layers) {
            push(L.voice, a.t, { ...p, gain: L.gain * dbToGain(keysMix(a.bar) + levelDb), partSpace: 1, hall: 0, delay: 0, reverb: 0, tremolo: 1, ...swapSound(p.lpMul) },
              { bar: a.bar, step: a.step, layer: layerOf(L.voice), note: noteName(p.midi as number), role: 'sparse-keys', part: a.part, treatment: 'none' });
            keysEvents.push(events[events.length - 1]);
            castAsDrawn(events[events.length - 1], L.voice);
          }
          continue;
        }
        push(a.voice, a.t, a.p as NoteParams, { bar: a.bar, ...(a.step != null ? { step: a.step } : {}), layer: layerOf(a.voice),
          ...(typeof a.p.midi === 'number' && a.role === 'detail' ? { note: noteName(a.p.midi) } : {}), ...(a.role ? { role: a.role } : {}),
          ...(a.part ? { part: a.part } : {}), ...(a.role === 'detail' ? { treatment: 'none' as const } : {}) });
        if (a.ownLevel) ambientOwn.push(events[events.length - 1]);
      }
    }
    // laid after the theme's events were put in time order: in order again (stable, so nothing else moves)
    events.sort((a, b) => a.t - b.t);
  };
  // **What plays, admitted once more** (the same check, on the events): a
  // voice an explicit tone cannot reach is a refusal of the request, said with
  // its reason, never a tone quietly dropped (`parts/treat.ts` skips only a
  // style's own preference); a forbidden voice still sounding — a list the
  // interpreter could not empty and left alone, as its note says — is written
  // on the plan beside the refusals.
  if (forbidden.size || Object.keys(explicitTone).length) {
    const seen = new Set<string>();
    for (const e of events) {
      if (seen.has(e.voice)) continue;
      seen.add(e.voice);
      const why = inadmissible(e.voice);
      if (!why) continue;
      if (!why.startsWith('the recipe forbids')) throw new Error(`Recipe ${recipe?.id ?? request.pin?.id}: ${why}`);
      admission.push({ at: 'plays', lane: e.layer ?? e.voice, voice: e.voice, kept: null, why });
    }
  }
  events.sort((a, b) => a.t - b.t);
  // A held layer entering after a phrase without it swells in rather than
  // stepping in, where the section, the spell and the cast let it: house-v2's
  // `swellIn`, the rules at the head of `src/swell.ts`. It writes a parameter on
  // the notes it reaches and moves none of them; the record never asks.
  // Round S3's two rules for the sparse passages of a calm theme (`src/solo.ts`):
  // the bass's solo at the arc, an experiment written off (`bassSolo`), and the
  // texture part brought up where it is alone with the bass (`sparseTexture`).
  // The glue's noises only where the spell and the cast are bright and
  // driving: house-v2's `glueGates` (`src/glue.ts`).
  if (switchOn(style, 'glueGates')) {
    const s2 = style as { layers?: { rows: Record<string, { mean: Record<string, number> }> }; hatCentroid?: Record<string, number> };
    const brightness = Object.fromEntries(Object.entries(s2.layers?.rows ?? {}).map(([k, r]) => [k, r.mean.zephyr]));
    const v = glueVerdict({ style, spell: bias.spell, events, kit: DERIVED?.kit, brightness, hatCentroid: s2.hatCentroid ?? {} });
    if (!v.keep) {
      const kept = events.filter((e) => !(e.layer === 'fx' && isNoiseGlue(e.voice)));
      if (kept.length !== events.length) { events.length = 0; events.push(...kept); }
      // A sub-section whose only sound was a noise the gate took is not heard (round M1).
      const gone = new Set(subGlue.filter((g) => !kept.includes(g.ev as never)).map((g) => g.line));
      if (gone.size) {
        const silent = namedSubs.filter((s) => gone.has(s.startBar + s.bars) && s.row.figure?.glue && !s.row.figure.lanes && !s.row.figure.layers);
        if (silent.length) {
          namedSubs = namedSubs.filter((s) => !silent.includes(s));
          for (const row of timeline) { const s = subAt(namedSubs, row.bar); if (s) row.sub = s.label; else delete row.sub; }
        }
      }
    }
  }
  // The offbeat hat thinned by its section: house-v2's `hatSections` (`src/hats.ts`).
  if (switchOn(style, 'hatSections')) {
    // a kit state's own hats (liquid-space: a pulse's offbeats) are the state's, and the section's thinning leaves them
    // (the bars whose hats the top form writes are its own: round top-form)
    const thinned = new Set(hatsBySection(events, arrangement, 'hats', TOP?.hats));
    // ...and a build's roll on the hats (U2c, the arrangement's phrases) is the build's
    const built = (e: PlanEvent) => typeof e.by === 'string' && e.by.includes('+build');
    // (a build's choked open hat only in a voice still heard outside the builds: U2d, an open hat borrowed from a voice
    // the thinning takes is no voice the cast counted)
    const heard = new Set(events.filter((e) => (thinned.has(e) || stateHits.has(e)) && !built(e)).map((e) => e.voice));
    const borrowed = (e: PlanEvent) => built(e) && Array.isArray(e.p.gainPath) && !heard.has(e.voice);
    const kept = stateHits.size || events.some(built) ? events.filter((e) => (thinned.has(e) || stateHits.has(e) || built(e)) && !borrowed(e)) : [...thinned];
    if (kept.length !== events.length) { events.length = 0; events.push(...kept); }
  }
  // **The second drop's line on its section** (round top-form, T04): the bar the top lanes open on after a breakdown,
  // for the tops bus's filter to read
  if (TOP) for (const o of TOP.opens) { const sec = arrangement.sections[o.section]; if (sec) sec.topOpens = o.bar; }
  const sparseInput = { style, spell: bias.spell, bars, barSeconds, beat, arrangement, events, lanes: LANES };
  if (switchOn(style, 'bassSolo')) {
    const place = soloPlace(sparseInput);
    if (place) {
      const solo = soloEvents({ ...sparseInput, scale, root: rootPc, progression, ceiling: soloCeiling(S.register) }, place);
      events.length = 0;
      events.push(...(solo.events as typeof events));
    }
  }
  if (switchOn(style, 'sparseTexture')) liftTexture(sparseInput, true);
  // **The conversation, laid** (PLAN-AMBIENT Phase 1, `src/slow-conversation.ts`): before the never-silent pass, which
  // then reads the ground's ring and has nothing to fill (the plan's sketch laid it after the swells; laid after the
  // fill, the fill had already put the bed back over every bar the held-off lanes left empty); the swells never write
  // on it (`role: 'detail'`, which they pass over). Its strikes play as written (no treatment), admitted under the
  // catalogue's ceiling against the cast the theme already sounds. **An acoustic place takes no noise** (his rule:
  // noise transitions earn their place, and an acoustic texture gets none): the glue's noises and a noise bed the fx
  // palette drew are taken out where the conversation lays, as the glue's gates take them where they refuse.
  let conversation: ConversationSummary | null = null;
  let convBreath: BreathLine | null = null;
  /** the glue's noises and a noise bed the fx palette drew, taken out where a technique's entry says `noiseGlue: false` */
  const takeOutNoise = () => {
    const kept = events.filter((e) => !(e.layer === 'fx' && (isNoiseGlue(e.voice) || TIMBRES[e.voice]?.family === 'noise')));
    if (kept.length !== events.length) { events.length = 0; events.push(...kept); }
  };
  if (convRow && convPlace) {
    const unitsOf = (voices: Iterable<string>) => [...new Set(voices)].reduce((a, v) => a + (VOICE_COST_UNITS[BY_NAME[v]?.cost as keyof typeof VOICE_COST_UNITS] ?? 0), 0);
    const castVoiceOf = (e: PlanEvent) => e.drawn ?? e.voice;
    const sounding = new Set(events.map(castVoiceOf));
    // how long a struck voice rings, and the oscillators one strike runs for its own seconds: the engine's own word on
    // its topologies (`voiceRing`, `voiceLives` in `@deep-house/engine/voices`; engine-data: the rules had been here)
    const ringOf = (voice: string, vel: number): number | null => voiceRing(BY_NAME[voice]?.row as Parameters<typeof voiceRing>[0], vel);
    const oscillatorsOf = (voice: string, vel: number, dur: number): number[] => voiceLives(BY_NAME[voice]?.row as Parameters<typeof voiceLives>[0], vel, dur);
    const keysDb = roomLevels.keys ?? 0;
    // a voice's footing is the level it really plays at in this room: where the room turned its word off (the growl
    // room's shaker, -60) and the voice is not the word's own, the style's base level (`laneLevelDb`), never the -60,
    // which struck the hand some 50 dB over it (found by the PSY round, 10-18)
    const layerDbOf = (voice: string) => { const k = (BY_NAME as Record<string, { level?: string }>)[voice]?.level; const at = k ? laneLevelDb(style, roomLevels, voice, k) : undefined; return Number.isFinite(at) ? keysDb - (at as number) : 0; };
    // the leans' centre: the place's own birds, or the tile an entry names apart from where it is placed
    // (inside a zone its centre, and its address birds' leans reach their ends at the bands' edges: PLAN-ZONES §3.3)
    const centre = Object.fromEntries(BIRDS.map((b) => [b, (convEntry?.centre ?? ZONE?.centre ?? convPlace.birds)[b] ?? HOUSE[b]]));
    const planned = planConversation({ seed: String(seed), row: convRow, sections: arrangement.sections, bars, barSeconds,
      key: { root: rootPc, scale }, chordAt: (b) => chordAtBar(progression, b).notes, spell: bias.spell, centre, ...(ZONE ? { bands: zoneBands(ZONE) } : {}), ringOf, oscillatorsOf, layerDbOf,
      roomKeysDb: Number.isFinite(roomLevels.keys) ? roomLevels.keys : null, unitsOf, besides: unitsOf(sounding), ceiling: CAST_CEILING, kit: bias.derived.drumsOn });
    if (planned) {
      // the noises taken out before its own are laid, as the sea's are (ambient-field: FIELD's weather is noise; the
      // conversation's strikes never were, so the order moves nothing else)
      if (convAt!.noiseGlue === false) takeOutNoise();
      for (const c of planned.events)
        push(c.voice, c.t, c.p as NoteParams, { bar: c.bar, step: c.step, layer: layerOf(c.voice), ...(c.p.midi != null ? { note: noteName(c.p.midi) } : {}),
          role: 'detail', part: c.part, treatment: 'none' });
      events.sort((a, b) => a.t - b.t);
      conversation = planned.summary;
      convBreath = planned.breath;
    }
  }
  // **The sea, laid** (PLAN-AMBIENT Phase 4, `src/surf.ts`): beside the conversation and for the same reasons (before
  // the never-silent pass, which then reads the waves and has nothing to fill; the swells pass over its parts, `role:
  // 'detail'`, and the stage over its noises, `role: 'texture'`). Its noises and its parts play as written (no
  // treatment), admitted under the catalogue's ceiling against the cast the theme already sounds. **The sea is the only
  // surface** (his rule: noise transitions earn their place, and the sea is never a riser): the glue's noises and a noise
  // bed the fx palette drew are taken out where it lays, so nothing else hisses under the waves.
  let sea: SurfSummary | null = null;
  if (seaRow && seaPlace && seaChords?.length) {
    const unitsOf = (voices: Iterable<string>) => [...new Set(voices)].reduce((a, v) => a + (VOICE_COST_UNITS[BY_NAME[v]?.cost as keyof typeof VOICE_COST_UNITS] ?? 0), 0);
    const sounding = new Set(events.filter((e) => !(e.layer === 'fx' && (isNoiseGlue(e.voice) || TIMBRES[e.voice]?.family === 'noise'))).map((e: PlanEvent) => e.drawn ?? e.voice));
    const planned = planSurf({ seed: String(seed), row: seaRow, sections: arrangement.sections, bars, barSeconds, key: { root: rootPc, scale }, chords: seaChords,
      spell: bias.spell, centre: Object.fromEntries(BIRDS.map((b) => [b, seaPlace.birds[b] ?? HOUSE[b]])), unitsOf, besides: unitsOf(sounding), ceiling: CAST_CEILING, ...(seaWaves ? { anchors: seaWaves } : {}) });
    if (planned) {
      if (seaAt!.noiseGlue === false) takeOutNoise();
      for (const c of planned.events)
        push(c.voice, c.t, c.p as NoteParams, { bar: c.bar, step: c.step, layer: layerOf(c.voice), ...(typeof c.p.midi === 'number' && c.role === 'detail' ? { note: noteName(c.p.midi) } : {}),
          role: c.role, part: c.part, treatment: 'none' });
      events.sort((a, b) => a.t - b.t);
      sea = planned.summary;
    }
  }
  // ...and a sea refused is no sea where its entry says so: the theme is planned again with the lanes it held off (`TechniqueRefused`, above)
  if (seaRow && !sea && seaAt!.refused === 'without') throw new TechniqueRefused('sea', 'the sea was refused');
  // Nothing in the middle of a theme is ever fully silent: house-v2's
  // `neverSilent` (`src/silence.ts`), the last word after every pass above
  // that takes notes away, and before the swells, which read the bed it lays.
  if (switchOn(style, 'neverSilent')) fillSilence(events as any, arrangement.sections, bars, barSeconds, progression.loopBars || 8, timeline,
    (keysPlan?.reserved ?? []).map((w) => ({ from: (w.from * barSeconds) / 16, to: (w.to * barSeconds) / 16 })));
  // **A held reed is never alone** (`catalogue.exposed`, his ear 10-13 on the Downtempo tile's seed 17: "reed organ
  // in empty quiet room is like a little torture for listener, although the motif is interesting"): after the gaps
  // are filled, a run of bars where a front the block names sounds and nothing else does — no bed, no kick, no bass,
  // no backbeat, no other voice, hats at most a tick or two — takes the theme's own bed, `bedDb` under its level,
  // let go where the run ends (`bedUnderExposed`, `src/silence.ts`).
  const exposedRuns = EXPOSED ? bedUnderExposed(events as any, EXPOSED.fronts, EXPOSED.bedDb, bars, barSeconds, progression.loopBars || 8, timeline, exposedBed) : [];
  layAmbientVoices();
  const swells = switchOn(style, 'swellIn')
    ? swellsOf({ style, spell: bias.spell, barSeconds, bars, arrangement, timeline, events, lanes: LANES }) : [];
  // an ensemble that keeps its entrances as written (`EnsembleBlock.swellIn: false`): its roles take no swell
  const keepsEntrances = (recipe as { ensemble?: EnsembleBlock } | null)?.ensemble?.swellIn === false;
  applySwells(keepsEntrances ? events.filter((e) => !(e as { ensemble?: string }).ensemble) : events, swells, barSeconds);
  // the ambient bed's notes keep their own entrance (each opens over its own crest), whatever a layer's entrance swell wrote
  for (const [e, sw] of ambientSwell) e.p = { ...e.p, swell: sw };
  // The melodic bus's filter, moved by the section where the spell, the cast,
  // the section and the seam let it: house-v2's `busSweeps`, the rules at the
  // head of `src/sweep.ts`. Automation only; the record never asks.
  // The glue's noises come in and go out by a curve where the spell and the
  // cast ask it: house-v2's `glueFades`, the rules in `src/sweep.ts`.
  if (switchOn(style, 'glueFades'))
    glueFadesOf({ style, spell: bias.spell, barSeconds, timeline, events, lanes: LANES, beat }, GLUE_SHAPES, true);
  // **The bed up and back** (round DNB-7, `BedEntry.up`; his rule on DNB-6, 10-05: *"all
  // pads, drones and synths should sit on the higher octaves in DnB, so they don't steal
  // the stage from the drums and bass"*): where the drums and the bass play — every
  // section that does not lift — the harmonic lanes' notes an octave or two up and under
  // where they were; a lifted section keeps its bed.
  // **Where a held layer leads** (round breaks-drive, 11-10, `heldLeadsOf` in `src/break-kit.ts`): the kit in front and a
  // held lane sounding through the first groove's first phrase; the bed and the strings then stay as the theme drew them,
  // and the form and the kit pass read the same fact off the plan (`heldLeads`)
  const HELD_LANES = layersOfRole('sustained');
  const HELD_LEADS = placesOn && !request.treatment && kitInFront(!!breakRow, bpm, bias.spell.spark) && heldLeadsOf(events, arrangement.sections, barSeconds, HELD_LANES);
  if (placesOn && bedRow?.up && !HELD_LEADS) {
    const U = bedRow.up;
    const bed = layersOfRole('sustained', 'figure');
    const flat = arrangement.sections.filter((s) => !s.lift);
    const gain = dbToGain(U.db);
    // **A chord folded into the window keeps one of each note** (the deep
    // review of 10-08, B7): two notes of a chord an octave apart fold onto the
    // same pitch, and the voice then struck it twice at once — 302 of 1301
    // pad chords. The second strike of a pitch the same layer already strikes
    // at that instant is dropped, its length kept on the one that stays.
    const struck = new Map<string, PlanEvent>();
    const twice = new Set<PlanEvent>();
    // (round bigbeat-ensembles, 11-06) an ensemble role whose register the row names keeps it: the register is the
    // mined salt (the struck core's riff lives at the bottom, over the sub, where the place's floor would fold it up)
    const ownRegister = (e: PlanEvent) => { const role = (e as { ensemble?: string }).ensemble; return !!role && ensembleBlock?.roles?.[role]?.register !== undefined; };
    for (const e of events) {
      if (!e.layer || !bed.has(e.layer) || typeof e.p?.midi !== 'number' || e.role === 'sparse-keys' || e.role === 'detail' || ownRegister(e)) continue;
      const bar = e.t / barSeconds + 1e-6;
      if (!flat.some((s) => bar >= s.startBar && bar < s.startBar + s.bars)) continue;
      // the ambient bed's notes are in their final register already (its own register policy): level only
      const midi = ambientNotes.has(e) ? e.p.midi : foldTo(e.p.midi + 12 * U.octaves, U.floor, U.ceiling);
      e.p = { ...e.p, midi, gain: (e.p.gain ?? 1) * gain, ...(typeof e.p.slideFrom === 'number' ? { slideFrom: e.p.slideFrom + (midi - e.p.midi) } : {}) };
      const key = `${e.layer}|${e.voice}|${Math.round(e.t * 1e6)}|${midi}`;
      const first = struck.get(key);
      if (!first) { struck.set(key, e); continue; }
      if (Number(e.p.dur) > Number(first.p.dur)) first.p = { ...first.p, dur: e.p.dur };
      twice.add(e);
    }
    if (twice.size) {
      const kept = events.filter((e) => !twice.has(e));
      events.length = 0;
      events.push(...kept);
    }
  }
  // A place's thinned breakdowns (round DNB-4, `BedEntry.thinHz`): the bus's
  // high-pass held at the row's corner across every section that lifts, beside
  // whatever moves the rules laid (the fast places' spell lays none).
  const holdMove = (stage: 'hp' | 'lp', hz: number) => arrangement.sections.filter((s) => s.lift).map((s) => ({ kind: 'hold' as const, stage,
    bar: s.startBar, bars: s.bars, line: s.startBar, section: s.kind, hz, spell: 'place', cast: 'place', sectionVerdict: 'place', laid: true }));
  // ...and the bed's band in every other section (round DNB-5, `BedEntry.bandHz`):
  // the bus held between the row's two corners where nothing lifts it, so the
  // bed sits over the line's harmonics and under the snare's crack.
  const bandMove = (stage: 'hp' | 'lp', hz: number) => arrangement.sections.filter((s) => !s.lift).map((s) => ({ kind: 'hold' as const, stage,
    bar: s.startBar, bars: s.bars, line: s.startBar, section: s.kind, hz, spell: 'place', cast: 'place', sectionVerdict: 'place', laid: true }));
  const thinMoves = placesOn ? [...(bedRow?.thinHz ? holdMove('hp', bedRow.thinHz) : []), ...(bedRow?.darkHz ? holdMove('lp', bedRow.darkHz) : []),
    ...(bedRow?.bandHz ? [...bandMove('hp', bedRow.bandHz[0]), ...bandMove('lp', bedRow.bandHz[1])] : [])] : [];
  const ruled = switchOn(style, 'busSweeps') ? sweepsOf({ style, spell: bias.spell, barSeconds, bars, arrangement, timeline, events, lanes: LANES, swells }) : null;
  // **The break slopes** (round top-form, T02): where the top form lays a slope, each breakdown's own close and opening
  // of the macro filter is carried by the melodic bus's low-pass instead (`carry`, `src/sweep.ts`), corner for corner,
  // so the harmony moves exactly as it did, while the macro — which the drums pass through — starts the breakdown from
  // the slope's gentle corner: the hats and the break's holder keep the high mids and lose the air. Never over a
  // breakdown another low-pass move on the bus already owns (an exit into it hands over on its line).
  const macroBase = (shaped?.filter ?? filterCurve(arrangement));
  const sweepShape = shape.sweep ?? 1, openHz = S.master.filterOpen;
  const shapedHz = (v: number) => openHz * Math.pow(v / openHz, sweepShape);
  const sloped: Array<{ from: number; to: number }> = [];
  const carries: SweepMove[] = [];
  if (TOP?.slope && !shaped?.filter) for (const sec of arrangement.sections) {
    if (sec.kind !== 'breakdown' || sec.startBar <= 0) continue;
    const a = sec.startBar, z = sec.startBar + sec.bars;
    const lpBusy = [...(ruled ?? []), ...thinMoves].some((m) => m.laid && m.stage === 'lp' && m.bar < z && m.bar + m.bars > a && !(m.kind === 'exit' && m.line === a));
    if (lpBusy) continue;
    const points = macroBase.filter((p) => p.bar >= a - 1e-9 && p.bar < z).map((p) => ({ bar: p.bar, hz: +shapedHz(p.value).toFixed(2) }));
    if (!points.length || points[0].hz >= TOP.slope) continue;
    carries.push({ kind: 'carry', stage: 'lp', bar: a, bars: sec.bars, line: a, section: sec.kind, hz: points[0].hz, points,
      spell: 'the top form', cast: 'the macro\'s own line', sectionVerdict: 'carry', laid: true });
    sloped.push({ from: a, to: z });
  }
  const sweepMoves = [...(ruled ?? []), ...thinMoves, ...carries].sort((a, b) => a.bar - b.bar);
  const sweeps = sweepMoves.length ? sweepCurves(sweepMoves, barSeconds) : null;

  // MEASURED: a breakdown lifts the pad and midrange by about 1.4 dB.
  // ...or the place's own, where its bed row says (round DNB-4, `BedEntry.liftDb`).
  // A place's row may name it by the section's kind.
  const liftOf = (kind: string) => {
    const own = placesOn ? bedRow?.liftDb : undefined;
    return dbToGain(own == null ? S.master.breakdownLiftDb : typeof own === 'number' ? own : own[kind] ?? S.master.breakdownLiftDb);
  };
  // Two lifted sections side by side are one lift: the gain goes from the first's to the second's across the line
  // and never back to unity between them (the review of 10-08, B11: a 1.4 dB dip for a second at each such line).
  // **A breakdown's bed from where the groove left it** (round loudness-place, round 2; the switch `breakdownBed`): the
  // duck's mean power the groove before the breakdown gave the melodic bus, against the breakdown's own (a pump carrier
  // ducks it too), as the breakdown-lite's bed is kept (the phrasing, below); never over the lift
  const bedKept = switchOn(style, 'breakdownBed') ? (() => {
    const SC = S.sidechain as typeof S.sidechain & { firstLeg?: number };
    const depth = 10 ** ((bedRow?.duckDb ?? SC.depthDb) / 20);
    const legs: Array<[number, number]> = [[0, 1], [SC.attack, depth * 1.12], [drumsRow?.duck?.minimumAt ?? SC.minimumAt, depth],
      [beat * (drumsRow?.duck?.firstLeg ?? SC.firstLeg ?? 0.45), depth + (1 - depth) * 0.6], [beat * (drumsRow?.duck?.recoverBy ?? SC.recoverBy), 1]];
    const duckAt = (dt: number) => {
      for (let i = 1; i < legs.length; i++) if (dt <= legs[i][0]) { const [t0, v0] = legs[i - 1], [t1, v1] = legs[i]; return v0 + (v1 - v0) * (dt - t0) / Math.max(1e-9, t1 - t0); }
      return 1;
    };
    const kicks = events.filter((e) => BY_NAME[e.voice]?.roles.includes('kick')).map((e) => e.t).sort((x, y) => x - y);
    const power = (fromBar: number, toBar: number) => {
      let sum = 0, n = 0, k = 0;
      for (let t = fromBar * barSeconds; t < toBar * barSeconds; t += 0.004) {
        while (k < kicks.length && kicks[k] <= t) k++;
        const g = k > 0 && t - kicks[k - 1] < 4 * beat ? duckAt(t - kicks[k - 1]) : 1;
        sum += g * g; n++;
      }
      return n ? sum / n : 1;
    };
    return (i: number): number => {
      const s = arrangement.sections[i];
      if (s.kind !== 'breakdown' || !kicks.length) return 1;
      let g: (typeof arrangement.sections)[number] | undefined;
      for (let j = i - 1; j >= 0 && !g; j--) if (arrangement.sections[j].kind === 'main' || arrangement.sections[j].kind === 'drop') g = arrangement.sections[j];
      if (!g) return 1;
      return Math.min(1, Math.sqrt(power(g.startBar, g.startBar + g.bars) / Math.max(1e-9, power(s.startBar, s.startBar + s.bars))));
    };
  })() : null;
  const melodicGain: PlanPoint[] = [{ t: 0, value: 1 }];
  arrangement.sections.forEach((s, i) => {
    if (!s.lift) return;
    const lift = liftOf(s.kind) * (bedKept ? bedKept(i) : 1);
    const a = s.startBar * barSeconds;
    const b = (s.startBar + s.bars) * barSeconds;
    const prev = arrangement.sections[i - 1], next = arrangement.sections[i + 1];
    const fromLift = !!prev?.lift && prev.startBar + prev.bars === s.startBar;
    const intoLift = !!next?.lift && s.startBar + s.bars === next.startBar;
    if (!fromLift) melodicGain.push({ t: Math.max(0.01, a - 0.4), value: 1 });
    melodicGain.push({ t: a + 0.4, value: lift });
    melodicGain.push({ t: b - 0.6, value: lift });
    if (!intoLift) melodicGain.push({ t: b, value: 1 });
  });

  // How far the macro filter is allowed to travel is a preset choice: one
  // benchmark minute moves its high band 25 dB across the minute, the other
  // moves it 2 dB and holds everything still.
  const sweep = shape.sweep ?? 1;
  const open = S.master.filterOpen;
  const automation = {
    macroFilter: macroBase.map((p) => ({
      t: Math.max(0, p.bar * barSeconds),
      // (a sloped breakdown's corners never under the slope's: round top-form, the harmony's own line carried above)
      value: Math.max(open * Math.pow(p.value / open, sweep), sloped.some((x) => p.bar >= x.from - 1e-9 && p.bar < x.to) ? TOP!.slope! : 0),
    })),
    melodicGain,
    // The push: 0 through a groove, up for the last bars of a build and the
    // first bars of a drop, and away again.
    push: pushCurve(arrangement, drumsRow?.push ? { ...S.push, ...drumsRow.push } : S.push, edges).map((p) => ({
      t: Math.max(0, p.bar * barSeconds),
      value: p.value,
    })),
    ...(sweeps && (sweeps.hp || sweeps.lp) ? { sweep: sweeps } : {}),
  };
  // **The breath** (PLAN-AMBIENT P2, ambient-bowls; `breathOf` in slow-conversation.ts): where the conversation's row
  // breathes, its line multiplies the melodic bus's (`factorCurve`), the one writer of `melodic.gain`, as the phrasing's
  // gains do: the arrangement's lifts stand where they stood and the breath moves over them by its own factor
  if (convBreath) automation.melodicGain = factorCurve(automation.melodicGain, convBreath.knots);
  // **The arrangement's phrases on the automation** (PLAN-UNIFY U2): a filtered phrase closes the master's low-pass and
  // opens it into its line; a breakdown-lite lifts the melodic bus as a breakdown does (the bed exposed); the field
  // leans into an answered arrival and back. What was heard is what the track names.
  const phrasing: Phrasing | null = phrased ? (() => {
    const P = phrased.phrasing, R = PHRASING_ROWS.ring;
    const heardIn = (from: number, to: number) => phrased.subs.some((x) => phraseHeard.has(x) && x.startBar < to && x.startBar + x.bars > from);
    const segments = P.segments.filter((x) => x.kind === 'filtered' || heardIn(x.from, x.to));
    const heardBy = (by?: SubSection) => !by || phraseHeard.has(by);
    // **The bed kept at the groove's level** (the U2e review: the house's breakdown-lite read 3 dB louder a bar than the
    // groove around it, the kick's duck let go and the lift on top, then a fall of 3 dB as the kick came back — the
    // opposite of a drop): under a breakdown-lite or a half-time phrase the melodic bus takes the duck's mean the
    // groove's kicks gave it and the phrase's own kicks no longer give it, read off the theme's kicks and the room's duck
    // shape (`duckShape`, the pads' line), with the row's `liftDb` on top. Never above the groove: a phrase that ducks
    // more keeps the bus as it is.
    const SC = S.sidechain as typeof S.sidechain & { firstLeg?: number };
    const duckDepth = 10 ** ((bedRow?.duckDb ?? SC.depthDb) / 20);
    const legs: Array<[number, number]> = [[0, 1], [SC.attack, duckDepth * 1.12], [drumsRow?.duck?.minimumAt ?? SC.minimumAt, duckDepth],
      [beat * (drumsRow?.duck?.firstLeg ?? SC.firstLeg ?? 0.45), duckDepth + (1 - duckDepth) * 0.6], [beat * (drumsRow?.duck?.recoverBy ?? SC.recoverBy), 1]];
    const duckAt = (dt: number) => {
      for (let i = 1; i < legs.length; i++) if (dt <= legs[i][0]) { const [t0, v0] = legs[i - 1], [t1, v1] = legs[i]; return v0 + (v1 - v0) * (dt - t0) / Math.max(1e-9, t1 - t0); }
      return 1;
    };
    const kicks = events.filter((e) => BY_NAME[e.voice]?.roles.includes('kick')).map((e) => e.t).sort((x, y) => x - y);
    /** the duck's mean power over the bars [fromBar, toBar), skipping [skipA, skipZ) */
    const duckPower = (fromBar: number, toBar: number, skipA = 0, skipZ = 0) => {
      let sum = 0, n = 0, k = 0;
      for (let t = fromBar * barSeconds; t < toBar * barSeconds; t += 0.004) {
        if (t >= skipA * barSeconds && t < skipZ * barSeconds) continue;
        while (k < kicks.length && kicks[k] <= t) k++;
        const g = k > 0 ? duckAt(t - kicks[k - 1]) : 1;
        sum += g * g; n++;
      }
      return n ? sum / n : 1;
    };
    for (const x of segments) {
      const a = x.from * barSeconds;
      if (x.kind === 'breakdown-lite' || x.kind === 'half-time') {
        // the phrase's own bars (its figure ends on the bar its build or the house's bar plays), against the rest of its section's groove
        const last = x.to - 1, sec = arrangement.sections.find((q) => x.from >= q.startBar && x.from < q.startBar + q.bars);
        const inside = duckPower(x.from, last), groove = sec ? duckPower(sec.startBar, sec.startBar + sec.bars, x.from, x.to) : inside;
        const keepDb = Math.min(0, 10 * Math.log10(groove / Math.max(1e-9, inside)));
        const e = R.segments.liftEdgeS, end = last * barSeconds;
        automation.melodicGain = bumpCurve(automation.melodicGain, Math.max(0.01, a - e), a + e, end - e, end, dbToGain(R.segments.liftDb + keepDb));
      }
    }
    // the builds' filter cuts and openings and their field (its rise, the stop, back on the line) (U2c), each where heard,
    // and never over a stretch the arrangement's own line already moves (a build's sweep into its drop, a breakdown's
    // way out: the review of U2b, a dip choked the sweep it sat on within a beat)
    const dipped = new Set<object>();
    // (a dip held into a break reads the line up to the main's own last point, the break's cut being the break's; every
    // dip is read on the line as the arrangement wrote it, before any phrase's dip)
    const ownLine = automation.macroFilter;
    const moving = (a: number, d0: number, hold: boolean) => {
      const d = hold ? d0 - 0.01 * barSeconds : d0;
      const pts = ownLine, inside = pts.filter((p) => p.t > a + 1e-6 && p.t < d - 1e-6);
      const at = (t: number) => { let prev = pts[0]; for (const p of pts) { if (p.t >= t) return prev.t === p.t ? p.value : prev.value + (p.value - prev.value) * (t - prev.t) / (p.t - prev.t); prev = p; } return prev?.value ?? 0; };
      const v0 = at(a);
      return inside.some((p) => Math.abs(p.value - v0) > 0.01 * v0) || Math.abs(at(d) - v0) > 0.01 * v0;
    };
    const lays = (m: (typeof phrased.moves.dips)[number]) => heardBy(m.by) && !moving(m.a, m.into ? m.reopen!.d : m.d, !!m.hold && !m.into);
    for (const m of phrased.moves.dips) if (lays(m)) {
      // a dip held into the next opens as it would have where the next is not laid (never a fade across a stretch)
      if (m.into && !lays(m.into)) { automation.macroFilter = dipCurve(automation.macroFilter, m.a, m.b, m.reopen!.c, m.reopen!.d, m.hz, false, m.top, m.edge); dipped.add(m); continue; }
      automation.macroFilter = dipCurve(automation.macroFilter, m.a, m.b, m.c, m.d, m.hz, !!m.hold, m.top, m.edge);
      dipped.add(m);
    }
    for (const g of phrased.moves.gains) if (heardBy(g.by)) automation.melodicGain = factorCurve(automation.melodicGain, g.knots);
    for (const x of P.answers) if (x.field) {
      const t = x.bar * barSeconds;
      automation.melodicGain = bumpCurve(automation.melodicGain, t - R.answers.leadBars * barSeconds, t, t, t + R.answers.releaseBeats * beat, dbToGain(x.field));
    }
    // **the labels say what was heard** (the review of U2b; the ring will read them): each part of an answer only where
    // its sub-section was heard, its crash or swell struck on the line, its dip or glide laid
    const struck = (voice: string | undefined, bar: number) => !!voice && events.some((e) => e.voice === voice && e.bar === bar);
    const holds = (x: import('./phrasing.ts').Said) => heardBy(x.by) && (x.crash === undefined || struck(stroke?.voice, x.crash))
      && (x.swell === undefined || struck(swell?.voice, x.swell)) && (!x.dip || dipped.has(x.dip)) && (!x.glide || glided.has(x.glide));
    // the stroke named as it sounds: a sweep, an impact or a crash (the review of U2c: 232 of 589 "crashes" were a sweep)
    const strokeWord = (bar: number) => stroke && /sweep/i.test(stroke.voice) ? `a sweep into ${bar}` : stroke && /impact/i.test(stroke.voice) ? `an impact on ${bar}` : `a crash on ${bar}`;
    for (const n of phrased.notes) for (const x of n.said) if (x.crash !== undefined) x.text = strokeWord(x.crash);
    const heardBuilds: import('./phrasing.ts').Build[] = [];
    for (const n of phrased.notes) {
      const { label, parts } = saidOf(n, holds);
      if (n.segment) { n.segment.label = label; if (parts.length) n.segment.answered = parts; else delete n.segment.answered; }
      if (n.out) { n.out.label = label; n.out.lift = parts; }
      // the gesture its build played, where its lead was heard (U2d: the ring's fill mark reads it)
      const lead = n.said.find((x) => x.gesture && holds(x));
      for (const x of [n.segment, n.out]) if (x) { if (lead) x.build = lead.gesture; else delete x.build; }
      if (lead?.build) heardBuilds.push(lead.build);
    }
    const outsHeard = P.outs.filter((x) => heardIn(x.from, x.to));
    // the hats' moves as heard (hat-moves): each sub-section that changed its bar
    const hatsHeard = (P.hats ?? []).filter((m) => phrased.subs.some((x) => phraseHeard.has(x) && x.startBar === m.bar && x.row.id === `phrasing/hats/${m.kind}`));
    return summarised({ segments, answers: P.answers, outs: outsHeard, cooldowns: P.cooldowns,
      ...(hatsHeard.length ? { hats: hatsHeard } : {}), ...(P.seams?.length ? { seams: P.seams } : {}),
      ...(sceneNote ? { scene: { ...sceneNote, ...(figureNote?.length ? { figure: figureNote } : {}) } } : {}),
      builds: heardBuilds.filter((b) => segments.some((x) => x.to === b.line && x.build) || outsHeard.some((x) => x.to === b.line && x.build)).sort((a, b) => a.line - b.line) });
  })() : null;

  // **What the spell asks of the voices this theme actually drew**
  // (PLAN-MODULATION M1). It is worked out here, once, after the events exist,
  // because the question is about the cast and not about the catalogue: a knob
  // on a voice nothing played is a setting nobody can hear, and writing one
  // would put a field on a plan that says nothing.
  //
  // A strategy that carries no `knobs` switch — the record, and always — never
  // asks, and at the house the table comes back empty on every voice, so the
  // field below is absent either way and the plan is the plan it was.
  const knobTables = tablesOf(style, events);
  // ...the derived state's lean on the bass lane and the place's bass mass
  // over it (`seasoningOf`, the one chain the live seasoning reads too). The
  // lane table says who the bass lane is — a role and not a name.
  const bassLane = new Set(LANES.filter((l) => l.role === 'bassline').map((l) => voiceOf(l)));
  const knobs = seasoningOf(style, bias, knobTables, bassLane, placeBpm);
  const bassPlaced = placesOn ? drawnBass(placeAt('bassSound'), seed, bias.spell) : null;

  // **The bass's gate by place** (round DNB-4, `BassEntry.gate`): where the
  // nearest bass row states one, every note of the line ends a little before
  // the next strikes and holds no longer than the row's most, so the line is
  // notes with air between them rather than one held tone that only changes.
  if (bassPlaced?.gate) {
    const step = barSeconds / 16, { mostSteps, gapSteps } = bassPlaced.gate;
    const line = events.filter((e) => e.layer === 'bass' && typeof e.p?.dur === 'number').sort((a, b) => a.t - b.t);
    for (let i = 0; i < line.length; i++) {
      const e = line[i];
      let j = i + 1;
      while (j < line.length && line[j].t <= e.t + 1e-6) j++;
      let d = Math.min(e.p.dur as number, mostSteps * step);
      // a note the next glides out of is not cut before it (round DNB-6: the riff's runs)
      if (j < line.length && line[j].p.slideFrom == null) d = Math.min(d, line[j].t - e.t - gapSteps * step);
      if (d >= step / 2 && d < (e.p.dur as number) - 1e-6) e.p = { ...e.p, dur: d };
    }
  }

  // **The line's motion by place** (round DNB-5, `BassEntry.wobbleBeats`,
  // `glideS`, `pitchCents`): on every note of the place's bass, the sweep on
  // the grid — its rate the period's, and where in its cycle the note starts,
  // nought the corner at its lowest on the bar line — the slide into a note
  // the composer wrote legato, and the pitch's share of the sweep. A voice that
  // does not declare the controls reads none of it.
  if (bassPlaced && (bassPlaced.wobbleBeats || bassPlaced.glideS || bassPlaced.pitchCents)) {
    const voice = SOUNDS[bassPlaced.sound];
    const period = (bassPlaced.wobbleBeats ?? 0) * beat;
    for (const e of events) {
      if (e.layer !== 'bass' || !voice || e.voice !== voice) continue;
      const add: Record<string, number> = {};
      if (period > 0) {
        // the line's own pulse on the grid, shifted where the place says (10-06: source 9's sub swells on the eighth)
        const turns = e.t / period + (bassPlaced.wobblePhase ?? 0);
        add.movementHz = +(1 / period).toFixed(5);
        add.movementPhase = +(((turns % 1) + 1) % 1).toFixed(5);
      }
      if (bassPlaced.glideS && typeof e.p.slideFrom === 'number') add.glide = bassPlaced.glideS;
      if (bassPlaced.pitchCents) add.pitchCents = bassPlaced.pitchCents;
      // An intrinsic beat in the voice keeps its phase across runs. Record
      // the phase in the original theme before an offline window rebases t.
      // A note on the riff's pair clock (`play.pairClock`) has its rate and phase already.
      const controls = BY_NAME[voice]?.controls;
      const beatHz = pairOf(voice)?.hz;
      if (controls?.subBeatPhase && typeof beatHz === 'number' && beatHz > 0 && e.p.subBeatPhase === undefined) {
        const turns = e.t * beatHz + (controls.subBeatPhase.default ?? 0);
        add.subBeatPhase = +(((turns % 1) + 1) % 1).toFixed(6);
      }
      e.p = { ...e.p, ...add };
    }
  }

  // **A kick inside a pressed run** (the liquid bass rounds, 10-07): where the riff's phrase marks a run
  // `press`, a kick that lands inside it while the run still holds through the kick's duck asks the low
  // duck at the row's depth (`duckLowDb`); the room's duck shape keeps its times. The kicks are the
  // events that post the sidechain, as the compiler reads them (a descriptor that plays the kick role).
  if (pressed.length) {
    const recover = beat * (drumsRow?.duck?.recoverBy ?? S.sidechain.recoverBy);
    for (const e of events) {
      if (!BY_NAME[e.voice]?.roles.includes('kick')) continue;
      const run = pressed.find((w) => e.t > w.from + 1e-6 && e.t + recover <= w.to + 1e-6);
      if (run) e.p = { ...e.p, duckLowDb: run.db };
    }
  }

  // **The master's tone by place** (round E1, `eqByTheme`): the room's own
  // profile moved by the nearest row of the style's EQ table, written into the
  // theme's room so its settings carry it -- and the program's settings hash
  // with them. Nothing is written where the row is the house's.
  const eqRowPlaced = placesOn && switchOn(style, 'eqByTheme') ? placeAt('eq', placeBpm, PLAYED) : null;
  const eqOfRow: EqProfile | null = eqRowPlaced
    ? placedProfile(eqRowPlaced, eqProfileOf(style.base.master),
      eqProfileOf({ ...style.base.master, ...((pre.params as { master?: Partial<EqProfile> } | undefined)?.master ?? {}) }))
    : null;
  // **Root in the low end's tone** (U2b, his ear 10-13 on the Drum & Bass tile's Root sweep: "less bass (if ears are
  // tired) but still good DnB!! We could technically connect Root to EQ"): the row's lean on the master's low shelf,
  // nought at the tile's own Root, so the tile's settings are the ones they were
  // (round bird-glides) ...and at every other place Root under the house leans it down (the row's own leans, the house's
  // where the row is the house's): a row whose profile is the house's then writes the room's own profile with the lean
  const eqLeans = rootOwned ? undefined : eqRowPlaced ? eqRowPlaced.leans : switchOn(style, 'eqByTheme') ? rootHouse : undefined;
  const shelfLean = leanShift(eqLeans, 'lowShelfDb', PLAYED);
  const eqPlaced: EqProfile | null = shelfLean
    ? { ...(eqOfRow ?? eqProfileOf({ ...style.base.master, ...((pre.params as { master?: Partial<EqProfile> } | undefined)?.master ?? {}) })) }
    : eqOfRow;
  if (eqPlaced && shelfLean) eqPlaced.lowShelfDb = +(eqPlaced.lowShelfDb + shelfLean).toFixed(3);

  // **The bass drive in parallel by place** (round B1, `placeTables`): the
  // driven copy's blend from the nearest row of the style's table, written
  // into the theme's room as `bass.parallel` where it is above nought -- the
  // graph builds the copy off it (`master.ts`) -- and written nowhere else, so
  // a theme the table leaves clean resolves to the settings it always had.
  // The corner follows the theme's bass register: the lowest tenth of the
  // bass part's notes, as pitch, so a low, dark theme gets its edge an octave
  // under a bright one's; the birds then move it (`bassDriveFor`).
  // Round EQ-1: where no row of the table stands nearer than the house's own
  // place, the house's own row plays (`bassDriveHouse`, as `subSectionsHouse`
  // does for the small things).
  const bassDriveRow = placesOn ? placeAt('bassDrive', placeBpm, PLAYED) ?? PLACED.bassDriveHouse ?? null : null;
  const bassMidis = bassDriveRow ? events.filter((e) => e.layer === 'bass' && Number.isFinite(e.p?.midi)).map((e) => e.p.midi as number).sort((a, b) => a - b) : [];
  const bassRegisterHz = bassMidis.length ? midiToHz(bassMidis[Math.floor(0.1 * (bassMidis.length - 1))]) : 0;
  const bassDrivePlaced = bassDriveFor(bassDriveRow, PLAYED, bassRegisterHz);

  // **The bed by place** (round EQ-2): the row read above, into the theme's
  // room -- the keys' and the pad's levels raised to the row's floor where
  // the room stands under it (the whole floor here, so the beds below are read
  // standing on it; round EQ-6 keys it to them section by section), the melodic duck at the row's depth, the
  // presence bell on the harmonic bus, the strings' corner where the place
  // keeps its own -- and nothing where the row leaves a field out, so a
  // theme whose room already stands where the row asks resolves as it did.
  const ceilingsHold = !bedRow?.ceilUnderAnAnswer
    || (!!parts.bassMotif && (parts.struckFigures?.length ?? 0) > 0 && scene !== 'drone-forward');
  const bedLevels = bedRow ? {
    ...(bedRow.keysDb != null && S.levels.keys < bedRow.keysDb ? { keys: bedRow.keysDb } : {}),
    ...(bedRow.padDb != null && S.levels.pad < bedRow.padDb ? { pad: bedRow.padDb } : {}),
    ...(bedRow.pianoDb != null && S.levels.piano < bedRow.pianoDb ? { piano: bedRow.pianoDb } : {}),
    // the ceilings (round DNB-3): a room over the place's ceiling comes down to it -- where the row asks, only under an
    // answer (`ceilUnderAnAnswer`: the bass a phrase, a struck part answering, the held layer not the drone in front)
    ...(ceilingsHold && bedRow.keysCeilDb != null && S.levels.keys > bedRow.keysCeilDb ? { keys: bedRow.keysCeilDb } : {}),
    ...(ceilingsHold && bedRow.padCeilDb != null && S.levels.pad > bedRow.padCeilDb ? { pad: bedRow.padCeilDb } : {}),
    ...(ceilingsHold && bedRow.pianoCeilDb != null && S.levels.piano > bedRow.pianoCeilDb ? { piano: bedRow.pianoCeilDb } : {}),
  } : {};
  // the carve as a fact of the plan (the release review, 11-10): the trim's give-back reads it, not the corner's number,
  // which a link's `strings` or a row's own corner can also land on
  const KIT_CARVE = !!bedRow && bedRow.stringsHz == null && !HELD_LEADS && kitInFront(!!breakRow, bpm, bias.spell.spark) && S.strings.cutoffHz > KIT_IN_FRONT.stringsHz;
  const bedOverrides = bedRow ? {
    // over the sixteenths' lean's shaker level and never instead of it: the two
    // are one `levels` key in the literal below
    ...(Object.keys(bedLevels).length ? { levels: { ...(leanLevels || {}), ...bedLevels } } : {}),
    ...(bedRow.stringsHz != null && bedRow.stringsHz !== S.strings.cutoffHz ? { strings: { cutoffHz: bedRow.stringsHz } } : {}),
    // **the kit in front** (round breaks-review, pass 5, `src/broken-mix.ts`): a broken kit at the house's pace, its figure
    // the drive, carves the strings under it, where the row keeps no corner of its own
    ...(KIT_CARVE ? { strings: { cutoffHz: KIT_IN_FRONT.stringsHz } } : {}),
    ...(bedRow.bellDb ? { harmonicBell: { ...BED_BELL, db: bedRow.bellDb } } : {}),
  } : {};
  const duckDepth = {
    ...(bedRow?.duckDb != null && bedRow.duckDb !== S.sidechain.depthDb ? { depthDb: bedRow.duckDb } : {}),
    // the struck voices' own (round PIANO-2), where the row says other than the room
    ...(bedRow?.struckDuckDb != null && bedRow.struckDuckDb !== S.sidechain.struckDepthDb ? { struckDepthDb: bedRow.struckDuckDb } : {}),
  };

  // **The keys at the part's own level** (liquid-space round 1): the level table's word on
  // the keys' voice (the room's, under the place's bed ceiling) taken back off each note, so
  // what sets the part's level is the part's space (its trim) and the section's class.
  if (keysEvents.length) {
    const levels = { ...roomLevels, ...bedLevels } as Record<string, number>;
    for (const e of [...keysEvents, ...ambientOwn]) {
      const db = laneLevelDb(style, levels, e.voice, BY_NAME[e.voice].level);
      if (Number.isFinite(db)) e.p = { ...e.p, gain: +((e.p.gain ?? 1) / dbToGain(db as number)).toFixed(6) };
    }
  }
  // **A pickup owns its window** (manual §5: a keys pickup is priority 3, over a decorative
  // texture): a texture event struck inside one is not played. The windows ride on the plan
  // (`keys.reserved`) for a planner that places answers and effects to read.
  if (keysPlan) {
    const step16 = barSeconds / 16;
    const kept = events.filter((e) => !(e.role === 'texture' && inPickup(keysPlan, e.t / step16)));
    if (kept.length !== events.length) { events.length = 0; events.push(...kept); }
  }
  // The part's space's dry and sends by section: the class's `send` and `dry` over the space row's.
  if (keysPlan) {
    const R = keysPlan.space;
    const at = (key: 'dry' | 'send', base: number) => {
      const pts: PlanPoint[] = [];
      let last: number | null = null;
      for (const x of keysPlan.sections) {
        const v = +(base * x[key]).toFixed(5), t = x.startBar * barSeconds;
        if (last === null) pts.push({ t: 0, value: v });
        else if (v !== last) pts.push({ t: Math.max(0, t - 0.12), value: last }, { t: t + 0.12, value: v });
        last = v;
      }
      return pts;
    };
    (automation as PlanAutomation).partSpace = { dry: at('dry', R.dry), sends: Object.fromEntries(R.sends.map((x) => [x.id, at('send', x.level)])) };
  }

  // **The written passage** (`src/passage.ts`): where the place names one, its window counted from the first drop is
  // rewritten as the row writes it — the soloist's phrases, the keys' touches, the drums' states and endings, the bass's
  // variants, the shared hall and echo — and the rest of the track is left as the planners laid it; where the place
  // also names a producer row (`src/producer.ts`), the grammar arranges the whole track around it and the row it writes
  // is the one played
  // the producer names the passage it keeps (its row's `passage`); a place may name a passage alone
  const producerRow = ownTheme && ambientEntry?.producer ? PRODUCER_ROWS[ambientEntry.producer] ?? null : null;
  const passageId = producerRow?.passage ?? (ownTheme ? ambientEntry?.passage : undefined);
  const passageRow = passageId ? PASSAGE_ROWS[passageId] ?? null : null;
  // the arrivals are the keys' landings; a keyless place takes no passage yet (U0 is sound-neutral: the phrase map's
  // arrivals would let the producer run where `local` played none — a round that wants that says so with his A/B)
  const arrivals = keysPlan?.landings ?? null;
  const firstDrop = arrangement.sections.find((x) => x.kind === 'drop')?.startBar;
  const passage = passageRow && arrivals && firstDrop != null ? (() => {
    const levels = { ...roomLevels, ...bedLevels } as Record<string, number>;
    const isKick = (v: string) => !!BY_NAME[v]?.roles.includes('kick'), isSnare = (v: string) => !!BY_NAME[v]?.roles.includes('backbeat');
    const degreeAt = (bar: number) => chordAtBar(progression, bar).degree;
    const arranged = producerRow ? arrange({ row: producerRow, seed: String(seed), spell: bias.spell as unknown as Record<string, number>,
      ...(bias.played ? { played: bias.played as unknown as Record<string, number> } : {}), sections: arrangement.sections,
      bars, drop: firstDrop, landings: arrivals, phraseBars: time!.phraseBars, time: time!, events, barSeconds, isKick, scale, tonic: rootPc, degreeAt, bedVoice }) : null;
    const played = playPassage({ row: arranged?.row ?? passageRow, events, bars, barSeconds, beat, drop: firstDrop, tonic: rootPc, scale,
      landings: arrivals.map((l) => l.bar), degreeAt,
      ownGain: (voice, db) => { const lane = laneLevelDb(style, levels, voice, BY_NAME[voice].level); return dbToGain(db) / dbToGain(Number.isFinite(lane) ? lane as number : 0); },
      layerOf, isKick, isSnare, bedVoice, noteName, ceiling: CAST_CEILING,
      // a keys tone the birds swapped: its room as a send to the field's hall, kept beside the passage's own keys sends
      ...(keysPlan?.cast?.hall != null ? { keysRoomHall: keysPlan.cast.hall } : {}),
      // the bed's own level where the groove plays: its row's full level as the planner writes a note's gain, and the
      // place's lift of the bed in a section that does not lift (`bedRow.up`), as the bed's notes take it
      ...(ambientPlan ? (() => { const full = bedRowOf(ambientPlan.rows.bed)?.colour.levelDb.full;
        return full == null ? {} : { bedGain: +(10 ** (full / 20)).toFixed(4) * (bedRow?.up ? dbToGain(bedRow.up.db) : 1) }; })() : {}),
      castWith: (voices, returns) => [...new Set(voices)].reduce((a, v) => a + (VOICE_COST_UNITS[BY_NAME[v]?.cost as keyof typeof VOICE_COST_UNITS] ?? 0), 0)
        + ([keysPlan?.cast?.space ?? keysPlan?.space, ...returns] as Array<SpaceRow | undefined>).reduce((a: number, x) =>
          a + (x ? effectsCost([...x.inserts, ...x.sends, ...x.sends.flatMap((y) => y.after ?? [])].map((y) => y.effect)) : 0), 0) });
    // the arrangement's filter spans (the harmony-alone section less dull): the macro line's and the melodic sweep's corners
    // inside each span walked from its first value to its second
    for (const F of arranged?.filters ?? []) {
      const a = F.from * barSeconds, z = F.to * barSeconds - 1e-3;
      const walk = (pts: Array<{ t: number; value: number }> | undefined, [v0, v1]: [number, number]) => {
        if (!pts) return;
        for (const p of pts) if (p.t >= a - 1e-6 && p.t <= z) p.value = +(v0 * (v1 / v0) ** ((p.t - a) / (z - a))).toFixed(2);
      };
      walk(automation.macroFilter, F.macro);
      const sw = (automation as PlanAutomation).sweep;
      walk(sw?.lp?.cutoff, F.lp);
      walk(sw?.hp?.cutoff, F.hp);
    }
    return { ...played, phrases: arranged?.phrases ?? [], filters: arranged?.filters ?? [], ...(arranged ? { marks: arranged.marks } : {}) };
  })() : null;
  if (passage) {
    (automation as PlanAutomation).returns = passage.lines;
    if (devPlan) devPlan.summary += ` · ${passage.summary}`;
  }
  // **A swapped keys tone's room where the theme builds no shared hall** (PLAN-UNIFY U3; the shared returns are the
  // passage's): never a send into a return that is not there. Its own room insert where the drawn tone's inserts pay
  // for it, else no room, and the note at its own direct level
  if (keysPlan?.cast?.hall != null && !passage?.returns?.field?.sends?.some((x) => x.id === 'hall')) {
    for (const e of keysEvents) {
      if (!e.p.returns && e.p.direct == null) continue;
      const { direct: _d, returns, ...p } = e.p as NoteParams & { returns?: Record<string, unknown> };
      const { ['field.hall']: _h, ...rest } = returns ?? {};
      e.p = { ...p, ...(Object.keys(rest).length ? { returns: rest } : {}) } as NoteParams;
    }
    if (keysPlan.cast.ownRoom) keysPlan.space = keysPlan.cast.ownRoom;
  }


  // **One long journey, laid** (PLAN-AMBIENT Phase 6, `src/journey.ts`): where the nearest place lays one (PSY) and the
  // theme is the composer's own, the macro line is the journey's (one line over minutes, in place of the sections'),
  // the push comes in with the light, the held notes drift on one tape, the keys and the bed are sent into the
  // journey's echoes (a shared return of its own), the stage's rota turns at the journey's rate, and the pulse is laid
  // where Spark and the cast allow it. Laid last, over everything the theme already plays, so nothing before it moves.
  let journey: ReturnType<typeof planJourney> | null = null;
  if (journeyAt && journeyRow) {
    const unitsOf = (voices: Iterable<string>) => [...new Set(voices)].reduce((a, v) => a + (VOICE_COST_UNITS[BY_NAME[v]?.cost as keyof typeof VOICE_COST_UNITS] ?? 0), 0);
    const sounding = new Set(events.map((e) => e.drawn ?? e.voice));
    // the level the voice really plays at in this room (`laneLevelDb`: where the room has its word off and the voice is
    // not the word's own, the style's base level for the word), so a hand on a room's "off" is not struck 50 dB over it
    const keysDb = laneLevelDb(style, roomLevels, 'keys', 'keys') ?? 0;
    const layerDbOf = (voice: string) => { const k = (BY_NAME as Record<string, { level?: string }>)[voice]?.level; const at = k ? laneLevelDb(style, roomLevels, voice, k) : undefined; return Number.isFinite(at) ? keysDb - (at as number) : 0; };
    const spaceCost = (x: SpaceRow) => effectsCost([...x.inserts, ...x.sends, ...x.sends.flatMap((y) => y.after ?? [])].map((y) => y.effect));
    journey = planJourney({ seed: String(seed), row: journeyRow, sections: arrangement.sections, bars, barSeconds, spell: bias.spell,
      handAt: style.set.seamFloor * bars * barSeconds,
      centre: Object.fromEntries(BIRDS.map((b) => [b, journeyAt.place.birds[b] ?? HOUSE[b]])), layerDbOf,
      roomFor: (voice, space) => unitsOf([...sounding, voice]) + spaceCost(space) <= CAST_CEILING });
    automation.macroFilter = journey.macroFilter;
    // the theme hands over no sooner than the line is back where it began (the review of ambient-psy: a seam landed in the
    // dark, PSY into PSY a minute of a closed filter under the next theme's intro)
    arrangement.handoverNotBefore = Math.max(arrangement.handoverNotBefore ?? 0, Math.ceil(journey.summary.line.handAt / barSeconds - 1e-9));
    // the push the arrangement marks (a section's hand-over) stands where it is higher than the journey's rise
    automation.push = higherOf(automation.push, journey.push);
    // the struck lead's chords voiced as a lead's (the row's `leadChord`): where the theme's lead is struck and plays the
    // stab lane, each chord it strikes keeps its top notes, touched as one strike; a held lead's stab is a figure
    if (journeyRow.leadChord && !leadSustained && stabTimbre === leadTimbre) {
      const own = events.filter((e) => e.layer === 'keys' && !e.role && !e.part && (e.voice === stabTimbre || (e.p as { preset?: string }).preset === stabTimbre));
      const { drop, chords } = leadChords(own, journeyRow.leadChord.top);
      if (drop.size) { const kept = events.filter((e) => !drop.has(e)); events.length = 0; events.push(...kept); }
      if (chords) journey.summary.lead = { top: journeyRow.leadChord.top, chords, dropped: drop.size };
    }
    let drifted = 0, sent = 0;
    for (const e of events) {
      if (!e.layer || e.role === 'detail') continue;
      const add: Record<string, unknown> = {};
      if (journeyRow.drift.layers.includes(e.layer)) { add.drift = journey.driftAt(e.t); drifted++; }
      if (journeyRow.bed.db && journeyRow.bed.layers.includes(e.layer)) add.gain = +(Number(e.p.gain ?? 1) * dbToGain(journeyRow.bed.db)).toFixed(6);
      if (journeyRow.bed.keysDb && e.layer === 'keys') add.gain = +(Number(e.p.gain ?? 1) * dbToGain(journeyRow.bed.keysDb)).toFixed(6);
      const sends = journey.sendsOf(e.layer);
      if (sends) { add.returns = { ...((e.p.returns as Record<string, number> | undefined) ?? {}), ...sends }; sent++; }
      if (Object.keys(add).length) e.p = { ...e.p, ...add } as NoteParams;
    }
    for (const c of journey.events)
      push(c.voice, c.t, c.p as NoteParams, { bar: c.bar, step: c.step, layer: layerOf(c.voice), role: 'detail', part: c.part, treatment: 'none' });
    if (journey.events.length) events.sort((a, b) => a.t - b.t);
    journey.summary.drift.notes = drifted;
    journey.summary.echo.notes = sent;
    journey.summary.says = journeySays(journey.summary);
  }

  const track: Track = {
    seed,
    // The music this was planned in. A plan is enough to play it: a deck, the
    // single-theme player, an offline render and the program tool each resolve
    // the same room out of `style.base` and `paramOverrides` without being told
    // which style it is. Nothing in the golden snapshot sees it — the snapshot
    // names its fields — and nothing writes to it.
    style,
    minutes,
    bpm,
    // the second clock's word, where the place says it (a free theme's seconds are the music); absent on every other
    ...(freeClock ? { clock: 'free' as const, placeBpm } : {}),
    beat,
    barSeconds,
    swing,
    bars,
    duration: bars * barSeconds + TAIL_SECONDS,
    kickPresent: kickBars / bars,
    key: {
      root: rootPc,
      name: noteName(chordRoot).replace(/-?\d+$/, '') + ' ' + scaleName,
      scaleName,
      scale,
      // the key die's own word where a place drew another mode: what the loudness model's `minor` was fitted on
      ...(placeMode ? { keyScale } : {}),
    },
    // Every die, written down, so a listener can see why two seeds differ.
    preset: pre.id,
    presetLabel: pre.label,
    density,
    // The preset's own params, plus the one hat decision this theme's room and
    // character add to them. It is folded in here rather than in the preset so
    // it reaches every preset, and it is in `paramOverrides` rather than in the
    // plan so the golden snapshot never sees it: the hats play exactly where
    // they always played.
    paramOverrides: mergeParams(pre.params || {}, { hats: hatEnergy(pre.params, density),
      ...(drumsRow?.push ? { push: { ...drumsRow.push } } : {}),
      ...(leanLevels ? { levels: leanLevels } : {}),
      ...(characters && events.some(e => e.p.background || e.p.immersed) ? { backgroundSpaces: characters.returns } : {}),
      ...(eqPlaced || drumsRow?.clip || drumsRow?.busComp || drumsRow?.limiterReleaseMs != null ? { master: { ...(eqPlaced ?? {}), ...(drumsRow?.clip ? { drumClip: (({ mix: _mix, ...drums }) => drums)(drumsRow.clip), ...(drumsRow.clip.mix ? { mixClip: { ...drumsRow.clip.mix } } : {}) } : {}),
        ...(drumsRow?.busComp ? { busComp: { ...drumsRow.busComp } } : {}),
        // the place's limiter release (the liquid bass rounds, 10-07); the live master follows it (`mix.ts`)
        ...(drumsRow?.limiterReleaseMs != null ? { limiter: { releaseMs: drumsRow.limiterReleaseMs } } : {}) } } : {}),
      ...(bassDrivePlaced || drumsRow?.bassComp || drumsRow?.bassBodyDb != null ? { bass: { ...(bassDrivePlaced ? { parallel: bassDrivePlaced } : {}),
        ...(drumsRow?.bassComp ? { comp: { ...drumsRow.bassComp } } : {}),
        // the place's own body on the line (10-06: the house's +3 dB at 115 Hz read as mud under a clean sine line)
        ...(drumsRow?.bassBodyDb != null ? { bodyDb: drumsRow.bassBodyDb } : {}) } } : {}),
      ...(drumsRow && drumsRow.kickDecay !== 1 ? { kick: { t20: +(S.kick.t20 * drumsRow.kickDecay).toFixed(4), t34: +(S.kick.t34 * drumsRow.kickDecay).toFixed(4) } } : {}),
      // the place's room and reverb (10-06, hands-on: source 9's drums sit in a bright, wide room, ours in a dark closet)
      ...(drumsRow?.sends ? { sends: { ...drumsRow.sends } } : {}),
      // a place's conversation asks its room's hall longer or shorter (Tide's space at BELLS: bells-birds), only off its
      // tile; a longer hall keeps its wet energy (its return by the square root of the tail's factor), so it reads
      // longer and not louder, where the rings already sum near the limiter
      ...(conversation && conversation.tail !== 1 ? { sends: { ...(drumsRow?.sends ?? {}),
        reverbSeconds: +((((drumsRow?.sends as { reverbSeconds?: number } | undefined)?.reverbSeconds) ?? S.sends.reverbSeconds) * conversation.tail).toFixed(3),
        ...(conversation.tail > 1 ? { reverbLevel: +((((drumsRow?.sends as { reverbLevel?: number } | undefined)?.reverbLevel) ?? S.sends.reverbLevel) / Math.sqrt(conversation.tail)).toFixed(4) } : {}) } } : {}),
      ...(drumsRow?.duck || Object.keys(duckDepth).length ? { sidechain: { ...duckDepth, ...(drumsRow?.duck ? { lowDepthDb: drumsRow.duck.lowDepthDb,
        minimumAt: drumsRow.duck.minimumAt, firstLeg: drumsRow.duck.firstLeg, recoverBy: drumsRow.duck.recoverBy } : {}) } } : {}),
      ...bedOverrides,
      // the part's own space (liquid-space round 1): the keys' tone and hall, one for the theme
      ...(keysPlan ? { partSpace: keysPlan.space } : {}),
      // the theme's shared returns: the written passage's hall and echo
      ...(passage ? { returns: passage.returns } : {}),
      // ...and the journey's echoes (PLAN-AMBIENT Phase 6), beside any the passage built
      ...(journey ? { returns: { ...(passage?.returns ?? {}), [journeyRow!.echo.id]: journey.space } } : {}),
    }),
    dice: { ...readout({ form, development, refused, bars, shaped, bassDevelopment, composition, turnRow, preset: pre.id, density, slow, chordRoot,
      scaleName, voicingStyle, CAT, leadTimbre, padTimbre, stabTimbre, UPPER, UPPERS, DERIVED, breakRow, MOTIF, ACCOMPANIMENT_BASS,
      ownFigure, pianoRole, fx, bassTemplate, parts, rhythm, rhythmMotion, rhythmPolicy, rhythmWithheld, stabTemplate, hatTemplate, progression }),
      // the glide line, where the place's bass plays one (round DNB-7): which row, and where it switches
      ...(formRecipe ? { form: formRecipe.id } : {}),
      // the keys' drawn combo (liquid-space round 1), one line a listener can flag a mix by: tone · space · phrase · motif · wetness · density
      ...(keysPlan ? { keys: [keysPlan.choice.tone, keysPlan.choice.space, keysPlan.choice.phrase, keysPlan.choice.motif, keysPlan.choice.wetness, keysPlan.choice.density, keysPlan.choice.comp].join(' · ') } : {}),
      // the conversation's row and its four voices (PLAN-AMBIENT Phase 1), one line a listener can flag a mix by: row · ground · caller · answerer · hand
      ...(conversation ? { conversation: [conversation.row, conversation.voices.ground, conversation.voices.caller, conversation.voices.answerer, conversation.voices.punctuation ?? 'no hand'].join(' · ') } : {}),
      // the sea's row, its period and its voices (PLAN-AMBIENT Phase 4), one line a listener can flag a mix by: row · period · bloom · bell · bass
      ...(sea ? { sea: [sea.row, `${sea.periodS.toFixed(1)} s`, sea.voices.bloom, sea.voices.bell ?? 'no bell', sea.voices.bass].join(' · ') } : {}),
      // the journey's row, the mode the place drew and the pulse's voice (PLAN-AMBIENT Phase 6): row · mode · pulse
      ...(journey ? { journey: [journey.summary.row, scaleName, journey.summary.pulse.voice ?? 'no pulse'].join(' · ') } : {}),
      ...(HOOK ? { hook: hookWord(HOOK) } : {}),
      ...(glideOn ? { bassFigure: 'glide', glide: glideRecipe!.id, ...(RIFF ? { riff: RIFF.id } : {}), ...(Number.isFinite(glideSwitchAt) ? { glideSwitchBar: arrangement.sections[glideSwitchAt].startBar } : {}) } : {}) },
    // Not part of the plan: how wet this theme's harmonic layer is, is a
    // mixing decision, so it lives here as a readout rather than in `dice`.
    // The interface draws it; the golden file does not see it.
    sound: {
      wetness: (() => {
        const send = leadSustained ? padWet : ownFigure ? pianoHall : stabWet;
        const db = 20 * Math.log10(Math.max(1e-4, send));
        const word = db < -14 ? 'dry' : db < -8 ? 'damp' : db < -3.5 ? 'wet' : 'drowned';
        return { value: word, label: `${word} ${db >= 0 ? '+' : ''}${db.toFixed(1)} dB` };
      })(),
      ...(() => {
        const given: Record<string, string[]> = Object.fromEntries(Object.entries(playing).filter(([id, voice]) => voice !== ownVoices[id]).map(([id, voice]) => [id, [voice]]));
        // the place's kit (10-06): a part it strikes in a voice of its own (the liquid kit's hats, its ghost snare)
        // plays its group's first lane of the style's, which the kit emptied, wherever that voice sounds; a voice a lane
        // of the group already lists plays that lane (the kit's open hat on the open hat's lane: the review of 10-08, B5)
        if (K) for (const lane of Object.values(K.lanes)) {
          if (lane.plays === 'kick' || lane.plays === 'snare' || !events.some((e) => e.voice === lane.plays)) continue;
          const ofGroup = style.lanes.filter((l) => l.role === lane.group);
          const listed = ofGroup.find((l) => l.voices?.some((c) => String(c.v) === lane.plays));
          if (listed) continue;
          const id = ofGroup[0]?.id;
          if (id && !given[id]?.includes(lane.plays)) given[id] = [...(given[id] ?? []), lane.plays];
        }
        return Object.keys(given).length ? { lanes: given } : {};
      })(),
    },
    progression,
    arrangement,
    timeline,
    events,
    automation,
    // the sparse keys and the harmony they set (liquid-space round 1): the phrase, where it landed and what the keys own
    ...(keysPlan ? { keys: keysReadout(keysPlan) } : {}),
    // Present only where the spell really seasoned something: an empty table is
    // the house and is not a field at all, which is what keeps the record's own
    // bytes the record's own bytes.
    ...(Object.keys(knobs).length ? { knobs } : {}),
    ...(sectionPin.length ? { sectionPin: sectionPin[0] } : {}),
    ...(admission.length ? { admission } : {}),
    ...(devPlan ? { development: devPlan } : {}),
    ...(ambientPlan ? { ambient: ambientPlan } : {}),
    ...(voicesPlan ? { ambientVoices: voicesPlan } : {}),
    ...(conversation ? { conversation } : {}),
    ...(sea ? { sea } : {}),
    ...(journey ? { journey: journey.summary, stageRates: journey.swirl } : {}),
    ...(passage ? { passage: (({ returns: _r, lines: _l, ...rest }) => rest)(passage) } : {}),
    // the theme's phrases and structural arrivals, in its own time (PLAN-UNIFY §2.5): what a planner may read
    ...(phraseMap ? { phraseMap } : {}),
    ...(phrasing && (phrasing.segments.length || phrasing.answers.length || phrasing.outs.length || phrasing.cooldowns.length) ? { phrasing } : {}),
    // **A row's treatments reach the stage** (round S18): `wants.stage.
    // treatments` leans the catalogue's `treatmentRota`, which house-v2's
    // stage draws from as its palette, row for row — and the stage is in the
    // compiler, which never sees the bias. So the leaned weights ride on the
    // plan, present only where a row leaned them, and `stage()` reads them.
    ...(() => {
      // **Effects by place** (GA6): the nearest place's multipliers on the
      // rota's weights, over whatever a row's wants leaned; none at the house.
      // ...or the journey's own, where one plays (PLAN-AMBIENT Phase 6)
      const T = placesOn ? (journeyRow && journeyAt!.technique!.treatments ? { weights: journeyAt!.technique!.treatments } : placeAt('treatments')) : null;
      const base = bias.weights.treatmentRota;
      if (!base) return {};
      const names = ((style.candidates as any[]).find((c) => c.id === 'treatmentRota')?.list() ?? []).map((e: any) => String(e.v ?? e));
      const w = T ? base.map((x: number, i: number) => x * (T.weights[names[i]] ?? 1)) : base;
      return w.some((x: number) => x !== 1) ? { treatmentWeights: [...w] } : {};
    })(),
  };

  // **The sub under its room** (rounds EQ-5 and LOUD-2, `subTrimDb` in
  // lane-level.ts): the room's own `levels.sub` less two where the bass is the
  // room (no grid), five under a grid with the mids carrying the theme, six
  // where the scene is loaded (a bass in front of the bottom, or a broken
  // kit). `?sub=` replaces the step with its own number (`applyBypass`,
  // set-plan.ts, reads it back off `sound.subDb`), and the sub's ceiling still
  // applies after both. Both engines.
  {
    const subDb = subTrimDb({
      drums: DERIVED ? DERIVED.drumsOn : true,
      brokenKit: kit === 'breaks',
      bassVoices: new Set(events.filter((e) => e.layer === 'bass').map((e) => e.voice)),
      bassDriven: !!bassDrivePlaced,
    });
    const roomSub = (pre.params?.levels as Record<string, number> | undefined)?.sub ?? style.base.levels.sub;
    track.paramOverrides = mergeParams(track.paramOverrides, { levels: { sub: roomSub + subDb } }) as ParamOverrides;
    track.sound = { ...track.sound, subDb };
  }
  // **An ensemble's balance** (`EnsembleBlock.level`): dB onto the lanes' levels, the approved balance it was heard in
  // where a later house rule (the sub's step, the hats' trims) moved it; inside the ensemble it wins.
  // **An ensemble's development wins over the house's fill** (`EnsembleBlock.development`): a role a section kind does
  // not name sits it out; a part sits out by itself (`PitchedFigure.leaves`), and a note another rule copied into that
  // section from it (the never-silent rule's held chord, S21) is taken out with it.
  const ensembleDev = (recipe as { ensemble?: EnsembleBlock } | null)?.ensemble?.development;
  if (ensembleDev) {
    const kindAt = (bar: number) => arrangement.sections.find((x) => bar >= x.startBar && bar < x.startBar + x.bars)?.kind ?? '';
    track.events = track.events.filter((e) => {
      const role = (e as { ensemble?: string }).ensemble, plays = ensembleDev[kindAt(e.bar)];
      return !role || !plays || plays.includes(role);
    });
  }
  // **Tide's wetness inside an ensemble** (`EnsembleBlock.tideSends`): every role's sends by one factor, so the near
  // roles stay nearest and the far one farthest while the whole room opens and closes with Tide, as in any track
  {
    const E = (recipe as { ensemble?: EnsembleBlock } | null)?.ensemble;
    const k = E ? ensembleTide(E, (bias.spell as unknown as Record<string, number>).tide) : 1;
    if (k !== 1) track.events = track.events.map((e) => !(e as { ensemble?: string }).ensemble ? e
      : { ...e, p: { ...e.p, ...Object.fromEntries(['reverb', 'hall', 'delay', 'room', 'background'].filter((s) => Number.isFinite(e.p[s]))
        .map((s) => [s, +(Number(e.p[s]) * k).toFixed(4)])) } });
  }
  const ensembleLevel = (recipe as { ensemble?: EnsembleBlock } | null)?.ensemble?.level;
  const rootDb = ensembleBlock ? ensembleRoot(ensembleBlock, PLAYED.root) : 0;
  if (ensembleLevel || rootDb) {
    const now = (mergeParams(structuredClone(style.base) as unknown as Record<string, unknown>, (track.paramOverrides || {}) as Record<string, unknown>) as { levels: Record<string, number> }).levels;
    const shift: Record<string, number> = { ...(ensembleLevel ?? {}) };
    if (rootDb) { shift.sub = (shift.sub ?? 0) + rootDb; shift.subCeilingOverBaseDb = (shift.subCeilingOverBaseDb ?? 0) + Math.max(0, rootDb); }
    track.paramOverrides = mergeParams(track.paramOverrides, { levels: Object.fromEntries(Object.entries(shift)
      .filter(([k]) => Number.isFinite(now[k])).map(([k, db]) => [k, now[k] + db])) }) as ParamOverrides;
  }
  // The trim's ceiling by place (round DNB-3, `DrumsEntry.trimMostDb`): read by the set's trim (`set-plan.ts`).
  if (drumsRow?.trimMostDb != null) track.sound = { ...track.sound, trimMostDb: drumsRow.trimMostDb };
  // ...and the place's own level (round DNB-4): read by the trim's model (`loudnessFamily`).
  // Since round loudness-place a place may measure itself and name no level: its aim is the place function's.
  if (drumsRow?.targetLufs != null || drumsRow?.measuredLufs != null) track.sound = { ...track.sound,
    ...(drumsRow.targetLufs != null ? { targetLufs: drumsRow.targetLufs } : {}),
    ...(drumsRow.measuredLufs != null ? { measuredLufs: drumsRow.measuredLufs } : {}) };
  // ...and the conversation's (PLAN-AMBIENT Phase 1): a theme of struck voices measures itself where it plays one
  if (conversation && convAt?.level) track.sound = { ...track.sound, targetLufs: convAt.level.targetLufs, ...(convAt.level.measuredLufs != null ? { measuredLufs: convAt.level.measuredLufs } : {}) };
  // ...and its own bed's level (ambient-bowls, `bedDb`): the held layer's room level moved by it, as the sub's step is,
  // so the bed sits under the bowls it holds up
  if (conversation && convAt?.bedDb) {
    const roomPad = (pre.params?.levels as Record<string, number> | undefined)?.pad ?? style.base.levels.pad;
    track.paramOverrides = mergeParams(track.paramOverrides, { levels: { pad: roomPad + convAt.bedDb + (convWash?.db ?? 0) } }) as ParamOverrides;
  }
  // ...and the sea's (PLAN-AMBIENT Phase 4): a theme of waves measures itself where it lays one, and carries what Tide
  // and Veil take from the sea (ambient-waves-3: `SurfSummary.levelDb`, measured about the place), which the trim gives
  // back one for one (ambient-waves-4: `levelDb`, in the trim's own decibels), so a calm sea's trim lifts it back into
  // the band and a large rough one's sits at the place's level
  if (sea && seaAt?.level) track.sound = { ...track.sound, targetLufs: seaAt.level.targetLufs, ...(seaAt.level.measuredLufs != null ? { measuredLufs: seaAt.level.measuredLufs } : {}), levelDb: sea.levelDb };
  // ...and the journey's (PLAN-AMBIENT Phase 6): a theme on one long line measures itself where it plays one
  if (journey && journeyAt?.technique?.level) track.sound = { ...track.sound, targetLufs: journeyAt.technique.level.targetLufs,
    ...(journeyAt.technique.level.measuredLufs != null ? { measuredLufs: journeyAt.technique.level.measuredLufs } : {}),
    ...(journeyAt.technique.level.trimMostDb != null ? { trimMostDb: journeyAt.technique.level.trimMostDb } : {}) };

  // **The grain by place** (round SPARK-1, `grainFor` in places.ts): the
  // nearest row of the style's grain table, else the house's own, written into
  // the theme's room -- the keys' edge, the strings' breath, the piano's hammer
  // and body, the harmonic bus's edge -- each where the row has one, merged
  // over what the room already says so no block is replaced. A row with no
  // parts (the fast broken place, the drones) writes nothing at all.
  {
    const grainRow = placesOn ? placeAt('grain') ?? PLACED.grainHouse ?? null : null;
    const grain = grainFor(grainRow, bias.spell);
    if (Object.keys(grain).length) track.paramOverrides = mergeParams(track.paramOverrides, grain) as ParamOverrides;
  }

  // **The drums' grain by place** (round SPARK-2, `drumGrainFor` in
  // places.ts): the hats' metal above 8 kHz, their air and tail, the shaker's
  // beads, the clap's crack — the nearest row, else the house's, merged over
  // the room's own blocks. A row with no parts writes nothing.
  {
    const drumRow = placesOn ? placeAt('drumGrain') ?? PLACED.drumGrainHouse ?? null : null;
    const drums = drumGrainFor(drumRow, bias.spell);
    if (Object.keys(drums).length) track.paramOverrides = mergeParams(track.paramOverrides, drums) as ParamOverrides;
  }

  // **The beds** (rounds EQ-5 and EQ-6): each section's harmonic layer as the
  // notes written for it fill the section, standing on the row's floors -- the
  // loudness model's own sum (`harmonicEnergyDb`), read once the theme is
  // written and before anything below moves a level, so the floors and the
  // bell are keyed off one reading of one bed.
  const floored = bedRow ? (['keys', 'pad', 'piano'] as const)
    .map((role) => ({ role, room: S.levels[role], floor: bedRow[`${role}Db`] }))
    .filter((f): f is { role: 'keys' | 'pad' | 'piano'; room: number; floor: number } => f.floor != null && f.room < f.floor) : [];
  // The exposed reed's bed is read at its full level: it is held low under the reed, and a section it fills is not a
  // thin one for the bell to lift (his ear 10-13: the 1.1 kHz bell is the reed's nasal band, in that breakdown).
  const bedRead = exposedBed.size && EXPOSED ? { ...track, events: track.events.map((e) => exposedBed.has(e)
    ? { ...e, p: { ...e.p, gain: ((e.p as { gain?: number }).gain ?? 1) / dbToGain(EXPOSED.bedDb) } } : e) } : track;
  const beds = bedRow && (bedRow.bellDb || floored.length)
    ? arrangement.sections.map((sec) => ({ sec, bed: bedEnergyDb(bedRead as any, style, { from: sec.startBar, bars: sec.bars }) }))
    : [];

  // **The floors keyed to the bed** (round EQ-6, `floorOfBed` in places.ts):
  // the row's floor is the most a role is lifted to, and each section takes
  // what its own bed leaves room for -- the whole lift where the harmonic layer
  // is thin, none where it already stands forward, the room's own level there.
  // The theme's room carries the most any section takes, as the bell's gain
  // does, and a section under it is a step in the plan's `floors`: from the
  // section's first bar its notes of that role play that much under (a note
  // keeps the level it was struck at). A level and never a note's gain, so the
  // notes are the notes they were. A room that stands over the floor is not
  // moved, and a theme whose every section stands forward plays at its room's
  // own levels.
  if (floored.length && beds.length) {
    const levels: Record<string, number> = {};
    const steps: BedFloorStep[] = beds.map((b) => ({ t: b.sec.startBar * barSeconds }));
    for (const f of floored) {
      const at = beds.map((b) => floorOfBed(f.room, f.floor, b.bed));
      const most = Math.max(...at);
      levels[f.role] = most;
      at.forEach((db, i) => { if (db < most) steps[i][f.role] = +(db - most).toFixed(2); });
    }
    track.paramOverrides = mergeParams(track.paramOverrides, { levels }) as ParamOverrides;
    if (steps.some((st) => Object.keys(st).length > 1)) track.automation = { ...track.automation, floors: steps };
  }

  // **The bell keyed to the bed** (round EQ-5, `bellOfBed` in places.ts): the
  // row's bell is the most it lifts, and each section takes what its own bed
  // leaves room for -- the whole of it where the harmonic layer is thin, none
  // where it already stands forward -- off the beds read above. The move lands
  // on the section's first bar, ramped over the bar before it. A theme whose
  // every section stands forward builds no bell at all.
  if (bedRow?.bellDb) {
    const gains = beds.map(({ sec, bed }) => ({ sec, db: bellOfBed(bedRow.bellDb!, bed) }));
    const most = Math.max(0, ...gains.map((g) => g.db));
    const { harmonicBell, ...rest } = track.paramOverrides as ParamOverrides & { harmonicBell?: unknown };
    if (most > 0) {
      const points: PlanPoint[] = [];
      let was: number | null = null;
      for (const { sec, db } of gains) {
        const t = sec.startBar * barSeconds;
        if (was == null) points.push({ t: 0, value: db });
        else if (db !== was) points.push({ t: Math.max(0, t - barSeconds), value: was }, { t, value: db });
        was = db;
      }
      track.paramOverrides = { ...rest, harmonicBell: { ...BED_BELL, db: most } } as ParamOverrides;
      track.automation = { ...track.automation, bell: points };
    } else {
      track.paramOverrides = rest as ParamOverrides;
    }
  }

  // **The pad arc** (PLAN-UNIFY U3, `src/pad-arc.ts`; his goal: *"the pads move across the main and still sit
  // behind"*): at every position the producer does not arrange (its row writes its own arc) and no phrase planner owns
  // the kit, each long main reshapes the theme's own pad — its voicing, level, width and air rising to a crest phrase
  // and settling, every restrike kept — around the arrangement's phrases as they were heard. From 70 BPM up; the slow
  // side only under its row's own switch (`slow.on`, off: the ambients and 27191 stay as they are, his word 10-13); never a held drone
  // over a broken beat (the Spark and Loom combo and its fan track, as the phrases leave them). After the beds above
  // are read, so the arc moves no section's floor or bell; before the hygiene, whose fades ride over it.
  const arcRow = PAD_ARC_ROWS.ring;
  const arcSlow = bpm < arcRow.leastBpm;
  // **...and the last long main's own change** (round breaks-review, pass 6; his ear 11-05 on Drive - Eli's Ignition's
  // ring: "two breaks disproportionately gravitate to the beginning of the track without any significant update in sound
  // of the latest longer groove segment"): a held drone over a broken beat keeps its pad as written, but for the form's
  // last long main after a breakdown, where the strings rise to their crest and settle (the arc's own shape, after the
  // drop's energy), so the groove's last stretch has a change that is not a drum pattern
  const droneOverBreak = (scene === 'drone-forward' || scene === 'drone-back') && !!breakRow;
  const lastLong = droneOverBreak ? (() => {
    const firstBreak = arrangement.sections.find((x) => x.kind === 'breakdown');
    const late = arrangement.sections.filter((x) => arcRow.sections.includes(x.kind) && x.bars >= arcRow.leastPhrases * 8 && !!firstBreak && x.startBar > firstBreak.startBar);
    return late.length ? late[late.length - 1] : null;
  })() : null;
  const arcSections = droneOverBreak ? (lastLong ? arrangement.sections.filter((x) => x === lastLong || !arcRow.sections.includes(x.kind)) : null) : arrangement.sections;
  const padArc = switchOn(style, 'padArc') && (!arcSlow || arcRow.slow.on) && time && phraseMap && !passage && !devPlan
    && !!arcSections ? applyPadArc({
      row: arcRow, slow: arcSlow, events, barSeconds, spell: bias.spell as unknown as Record<string, number>, map: phraseMap, sections: arcSections,
      phrasing: phrasing ? { segments: phrasing.segments, cooldowns: phrasing.cooldowns } : null,
      // the held bed: a pad note of a bar or more (a figure's short strikes on the pad lane are a part's rhythm, not the bed)
      isPad: (e) => e.layer === 'pad' && typeof e.p.midi === 'number' && !e.part && !e.role && !e.p.gone && !ambientNotes.has(e) && Number(e.p.dur) >= barSeconds - 1e-6,
      keepVoicing: heldRoles.has('sustained'),
      rootPcAt: (b) => ((chordAtBar(progression, b).rootMidi % 12) + 12) % 12,
    }) : null;
  if (padArc) track.padArc = padArc;

  // **Every moment on the ring** (U2e, `src/moments.ts`; his word 10-13: "has little sub segments that are not marked on
  // the ring in any way"): read off what the theme already wrote down, so it moves no note. house-v2's (its `phrasing`
  // switch): the record's ring draws what it always did.
  if (switchOn(style, 'phrasing')) {
    const risers = rise ? track.events.filter((e) => e.voice === rise.voice && e.layer === layerOf(rise.voice) && Number(e.p.dur ?? 0) >= 2 * beat
      && !(typeof e.label === 'string' && /the build's/.test(e.label)) && !(typeof e.by === 'string' && e.by.startsWith('phrasing/')))
      // (a wind that arrives on its line starts its length before it: round wind)
      .map((e) => { const a = e.p.arrive ? Number(e.p.dur) : 0; return { from: Math.floor((e.t - a) / barSeconds + 1e-6), to: Math.round((e.t - a + Number(e.p.dur)) / barSeconds), label: typeof e.label === 'string' ? e.label : 'a riser into the line' }; }) : [];
    // the development's subtractions that clear every lane of the kit from a sixteenth: the stretch of their bar left empty
    const emptied: Record<string, [number, number]> = {};
    if (KIT && track.development) {
      const lanes = Object.keys(KIT.lanes);
      for (const [id, moves] of Object.entries(answersOf(KIT))) for (const m of moves) {
        if (m.bar === 'last' && m.clear && lanes.every((l) => m.clear!.includes(l))) emptied[id] = [m.fromStep ?? 0, m.toStep ?? 16];
      }
    }
    // the keys' moments as they played (keys-moments): the bars each sounded, the plan's words beside them
    const kmSpan = (b: number[]) => b.length ? { from: Math.min(...b), to: Math.max(...b) + 1 } : null;
    const keysMoments = KM.plan ? { solo: kmSpan(KM.played.solo), riff: kmSpan(KM.played.riff), said: KM.plan.said } : null;
    if (keysMoments && (keysMoments.solo || keysMoments.riff || keysMoments.said.length)) (track as Track & { keysMoments?: unknown }).keysMoments = keysMoments;
    // the breaks whose roll the groove's took (round long-main's break sketches): the ones `keepThin` thins
    if (breakKept.size) (track as Track & { breakKept?: number[] }).breakKept = [...breakKept];
    const moments = momentsOf({ bars, phrasing: track.phrasing ?? null, house: namedSubs, risers, padArc: track.padArc ?? null,
      keys: keysMoments ? [
        ...(keysMoments.solo ? [{ kind: 'solo' as const, ...keysMoments.solo, label: `the piano alone ${keysMoments.solo.from}-${keysMoments.solo.to - 1}: a line of its own notes, then back` }] : []),
        ...(keysMoments.riff ? [{ kind: 'riff' as const, ...keysMoments.riff, label: `a second riff ${keysMoments.riff.from}-${keysMoments.riff.to - 1}: the hook's notes on a new rhythm` }] : []),
      ] : null,
      passage: track.passage ? { marks: track.passage.marks ?? null, builds: track.passage.builds ?? [] } : null,
      development: track.development ? { ...(track.development as NonNullable<MomentsInput['development']>), emptied } : null,
      // the sea's shape (PLAN-AMBIENT Phase 4): its large waves, its sets' lines, its bells and its great waves
      sea: sea ? { row: sea.row, waveList: sea.waveList, setLines: sea.setLines, bells: track.events.filter((e) => e.part === 'wave-bell').map((e) => e.t), barSeconds } : null,
      // the conversation's exchanges (PLAN-AMBIENT Phase 1): its calls and answers as struck
      conversation: conversation ? { strikes: track.events.filter((e) => e.part === 'conversation-call' || e.part === 'conversation-answer')
        .map((e) => ({ t: e.t, part: e.part as string, voice: e.voice, ...(typeof e.note === 'string' ? { note: e.note } : {}) })), barSeconds, breathS: conversation.breathS } : null });
    if (moments.length) track.moments = moments;
  }

  // **The arrangement's hygiene** (PLAN-UNIFY U1, `src/hygiene.ts`): at every position the producer does not arrange,
  // the last pass over the events — a quiet bed where the groove would go bare, then a fade on every long hold that
  // would stop — in the theme's own time and leaned by its birds. Where the producer arranged the track its row's own
  // `holds` and `arc.filler` did the same (the fast places' numbers). After the beds above are read, so a fade's tail
  // moves no section's floor or bell. house-v1 never asks.
  const hygiene = switchOn(style, 'hygiene') && time && !(passage && producerRow) ? applyHygiene({
    row: HYGIENE_ROWS.ring, events, bars, time, spell: bias.spell as unknown as Record<string, number>, sections: arrangement.sections,
    chordAt: (b) => chordAtBar(progression, b).label, noteName,
    // the ambient bed's notes shape their own holds (its seconds caps, its plateaus, its entrance swells), and a sung
    // voice's are phrases whose entrances and endings the composer wrote (its row's family, never its name)
    ownShape: (e) => ambientNotes.has(e) || BY_NAME[e.voice]?.family === 'vocal',
    scene: composition?.trace.scene ?? null,
    releaseOf: (e) => { const r = e.p.release ?? (S as unknown as Record<string, { release?: unknown } | undefined>)[e.voice]?.release; return typeof r === 'number' ? r : null; },
  }) : null;
  if (hygiene && (hygiene.faded || hygiene.fillers.length)) track.hygiene = hygiene;

  // **A struck chord over the drone keeps clear of it** (`ScenePolicy.clearOfBed`): where a figure's chord, at its
  // strike or where the bed changes under its ring, is not the bed's harmony (a tone outside the notes the bed holds)
  // and rubs it (a tone the given semitones from a bed note), the rubbing tone takes the bed's note: the chord's tones
  // from the harmony the bed holds. A chord of the bed's own tones keeps its colour, a seventh the bed itself holds
  // among them. Where the move doubles a tone the chord has, that tone is let go and the rest struck to the chord's
  // power (a tone's power its velocity to the fourth). Said on the plan (`clearedOfBed`).
  const clearOfBed = (style as Style & { composition?: CompositionPolicy }).composition?.scene?.clearOfBed;
  // (a pinned phrase plays as written: the pin is the listener's or the row's own notes)
  if (clearOfBed?.length && !request.pin && (composition?.trace.scene === 'drone-back' || composition?.trace.scene === 'drone-forward')) {
    const beds = track.events.filter((e) => e.layer === 'pad' && Number.isFinite(Number(e.p.midi)));
    const pc = (m: number) => ((m % 12) + 12) % 12;
    const strikes = new Map<string, PlanEvent[]>();
    for (const e of track.events) if (upperEvents.has(e) && Number.isFinite(Number(e.p.midi))) {
      const k = `${e.voice}|${e.bar}|${e.step}`; strikes.set(k, [...(strikes.get(k) ?? []), e]);
    }
    const gone = new Set<PlanEvent>(); const said: string[] = [];
    for (const tones of strikes.values()) {
      if (tones.length < 2) continue;
      const from = Math.min(...tones.map((e) => e.t)), to = Math.max(...tones.map((e) => e.t + Number(e.p.dur ?? 0)));
      const moments = [from, ...beds.map((b) => b.t).filter((t) => t > from && t < to)];
      const moved: string[] = [], off: PlanEvent[] = [], shifted = new Set<PlanEvent>();
      for (const at of moments) {
        const under = beds.filter((b) => b.t <= at + 1e-6 && at < b.t + Number(b.p.dur ?? 0));
        if (!under.length) continue;
        const held = new Set(under.map((b) => pc(Number(b.p.midi))));
        const live = tones.filter((e) => !off.includes(e));
        if (live.every((e) => held.has(pc(Number(e.p.midi))))) continue;
        for (const e of live) {
          if (shifted.has(e)) continue;
          const m = Number(e.p.midi), bed = under.find((b) => clearOfBed.includes(Math.abs(m - Number(b.p.midi))));
          if (!bed) continue;
          const onto = m + Math.sign(Number(bed.p.midi) - m) * (Math.abs(Number(bed.p.midi) - m) % 12);
          // a tone moves once, and only onto a note that rubs no bed note anywhere under its ring; else it is let go
          const rubsLater = beds.some((b) => b.t < e.t + Number(e.p.dur ?? 0) && e.t < b.t + Number(b.p.dur ?? 0) && clearOfBed.includes(Math.abs(onto - Number(b.p.midi))));
          shifted.add(e);
          if (rubsLater || live.some((x) => x !== e && Number(x.p.midi) === onto)) { off.push(e); moved.push(`${noteName(m)} let go`); continue; }
          e.p = { ...e.p, midi: onto }; (e as { note?: string }).note = noteName(onto); moved.push(`${noteName(m)}→${noteName(onto)}`);
        }
      }
      if (!moved.length) continue;
      if (off.length) {
        const k = Math.pow(tones.length / (tones.length - off.length), 1 / 4);
        for (const e of tones) if (off.includes(e)) gone.add(e); else e.p = { ...e.p, vel: Number(e.p.vel) * k };
      }
      said.push(`${tones[0].bar}:${tones[0].step} ${moved.join(' ')}`);
    }
    if (gone.size) track.events = track.events.filter((e) => !gone.has(e));
    if (said.length) (track as { clearedOfBed?: string[] }).clearedOfBed = said;
  }

  // **Under the drone in front the keys strike single tones** (`ScenePolicy.oneTone`, 10-29): the drone holds the
  // harmony, so a phrase's chord there is struck as one tone of the bed's chord: its top where the bed sounds it, else the
  // bed's tone nearest the top (the lower of two as near). The tone keeps the chord's longest ring (a phrase's last
  // tone rings on) and the chord's weight; a single tone plays as written, and a pinned phrase as its pin wrote it.
  // Said on the plan (`oneTone`: bar:step, the chord, the tone).
  const oneTone = (style as Style & { composition?: CompositionPolicy }).composition?.scene?.oneTone;
  if (oneTone && !request.pin && composition?.trace.scene === 'drone-forward') {
    const beds = track.events.filter((e) => e.layer === 'pad' && Number.isFinite(Number(e.p.midi)));
    const pc = (m: number) => ((m % 12) + 12) % 12;
    const strikes = new Map<string, PlanEvent[]>();
    for (const e of track.events) if (e.layer === 'keys' && upperEvents.has(e) && Number.isFinite(Number(e.p.midi))) {
      const k = `${e.voice}|${e.bar}|${e.step}`; strikes.set(k, [...(strikes.get(k) ?? []), e]);
    }
    // a phrase's chords only: a voice whose every strike is a chord is a comp (the offbeat chords, the ringing chords),
    // and its chords are what it plays
    const phrased = new Set([...strikes.values()].filter((g) => g.length === 1).map((g) => g[0].voice));
    const gone = new Set<PlanEvent>(); const said: string[] = [];
    for (const tones of strikes.values()) {
      if (tones.length < 2 || !phrased.has(tones[0].voice)) continue;
      const top = tones.reduce((a, b) => (Number(b.p.midi) > Number(a.p.midi) ? b : a));
      const m = Number(top.p.midi);
      const under = beds.filter((b) => b.t <= top.t + 1e-6 && top.t < b.t + Number(b.p.dur ?? 0));
      const held = new Set(under.map((b) => pc(Number(b.p.midi))));
      let onto = m;
      if (held.size && !held.has(pc(m))) {
        for (let d = 1; d <= 6; d++) { if (held.has(pc(m - d))) { onto = m - d; break; } if (held.has(pc(m + d))) { onto = m + d; break; } }
      }
      const was = tones.map((e) => Number(e.p.midi)).sort((x, y) => x - y).map((x) => noteName(x)).join(' ');
      const dur = Math.max(...tones.map((e) => Number(e.p.dur ?? 0)));
      // the chord's weight in one tone (a tone's power its velocity to the fourth, as the clearing above strikes it)
      const vel = Math.min(1, Math.pow(tones.reduce((x, e) => x + Number(e.p.vel ?? 0) ** 4, 0), 1 / 4));
      top.p = { ...top.p, midi: onto, dur, vel };
      (top as { note?: string }).note = noteName(onto);
      for (const e of tones) if (e !== top) gone.add(e);
      said.push(`${top.bar}:${top.step} ${was}→${noteName(onto)}`);
    }
    if (gone.size) track.events = track.events.filter((e) => !gone.has(e));
    if (said.length) (track as { oneTone?: string[] }).oneTone = said;
  }

  // **Who carries the low end** (round DUB-1, `turnRoles` in roles.ts): read
  // last, over the theme every table above has written, so what it changes is
  // said on the plan (`sound.roles`) and `roles=classic` puts it back. Every
  // place but the one whose row asks is the theme it was.
  turnRoles(track, placesOn ? placeAt('roles') : null, SOUNDS);
  // ...and every table after it writes the events round the line the hold took, so its record is written again over
  // the events as they stand at the end (`keepHeld`)
  const heldAgain = keepHeld(track);

  // **A redraw only where the front sounds** (the review of 10-13): a theme whose keys are played by another voice
  // (a part's own timbre) or not at all never sounded the front, and its dice say what they said before the redraw,
  // so the loudness fit, which reads the dice, trims it as it did. Where the redrawn front sounds it plays at its
  // row's level (`redrawnDb`), and the fit reads the keys as the timbre the figure was levelled for
  // (`keysLevelledAs`): the row's level is what brings the new voice to where the old one stood in the mix, and the
  // new die's declared hold (a tri lead's 0.6 against the reed's 0.8) is not a fact about the sound.
  if (redrawnFrom) {
    const sounds = track.events.some((e) => e.voice === stabTimbre || (e.p as { preset?: string }).preset === stabTimbre);
    const d = track.dice as Record<string, unknown>;
    if (!sounds) {
      if (d.stabTimbre === stabTimbre) d.stabTimbre = redrawnFrom;
      if (d.keysPreset === stabTimbre) d.keysPreset = redrawnFrom;
      if (!leadSustained && d.leadTimbre === leadTimbre) d.leadTimbre = leadDrawn;
    } else {
      // the row's level, and no hotter on its lane than the row's `frontMostDb`
      const frontMost = APART.find((r) => r.front.includes(redrawnFrom))?.frontMostDb;
      const keysLevel = roomLevels.keys;
      const frontDb = redrawnDb + (frontMost !== undefined && Number.isFinite(keysLevel) && keysLevel > frontMost ? frontMost - keysLevel : 0);
      if (frontDb) {
        const g = dbToGain(frontDb);
        for (const e of track.events) if (e.voice === stabTimbre || (e.p as { preset?: string }).preset === stabTimbre) {
          const p = e.p as Record<string, number>;
          p.gain = (p.gain ?? 1) * g;
        }
      }
      if (d.stabTimbre === stabTimbre) d.keysLevelledAs = redrawnFrom;
      // ...and the bed under it no hotter than the row's `bedMostDb` on its lane: the reed it replaced stood over a
      // hot room's bed, and the voice in its place, at its level, leaves that bed in front of the drums.
      const most = APART.find((r) => r.front.includes(redrawnFrom))?.bedMostDb;
      const padLevel = roomLevels.pad;
      if (most !== undefined && Number.isFinite(padLevel) && padLevel > most) {
        const g = dbToGain(most - padLevel);
        for (const e of track.events) if (e.layer === 'pad') { const p = e.p as Record<string, number>; p.gain = (p.gain ?? 1) * g; }
      }
    }
  }

  // **The held reed's level** (`EXPOSED.frontDb`, `exposedDb`; his ear 10-13 on seed 17: "a bit too loud, when it's in
  // foreground, this is the only thing you hear… such a cutting-through timbre", and across its break into the drop
  // at bar 72: "dramatically quieter than in the break and it sounds confusing"): every note of a named front plays
  // `frontDb` under, and a note inside an exposed run `exposedDb` under that, so the break meets the main it opens
  // into. Last, after the bed's bell and floors are read, so they stand as they were; the loudness trim, planned
  // after this, reads the notes at the level they play.
  if (EXPOSED) {
    const isFront = (e: PlanEvent) => EXPOSED.fronts.includes(e.voice) || EXPOSED.fronts.includes((e.p as { preset?: string }).preset ?? '');
    // **One level through an exposed run and into what follows** (his ear 10-13 on seed 17: "it drops in volume
    // entering deeper into the segment … maybe the reed organ should be on that same level during the break?"). The
    // reed's level moved inside the break by the stage, not by the notes: its novelty rota stood the keys at the back
    // for bars 52-63 (-15.0 dB), at the front for 64-71 (-10.5, a brighter colour) and brought them down again over
    // the drop's first two bars (-9.9, -11.8, -12.5). So a front's note inside a run, and in the bars after it until
    // the stage settles, stands where the stage settles (`stageHold`, read by `programOf`); the breakdown's melodic
    // lift (`melodicGain`) is taken back off its notes; and its strikes are struck at the mean velocity of the
    // eight bars that follow, so the break is played as the main is.
    const melodic = track.automation?.melodicGain ?? [];
    const melodicAt = (t: number) => {
      let v = 1;
      for (let i = 0; i < melodic.length; i++) {
        const a = melodic[i], b = melodic[i + 1];
        if (t < a.t) break;
        v = !b || t >= b.t ? a.value : a.value + (b.value - a.value) * (t - a.t) / Math.max(1e-9, b.t - a.t);
      }
      return v;
    };
    for (const r of exposedRuns) {
      const end = r.from + r.bars;
      const after = track.events.filter((e) => isFront(e) && e.t >= end * barSeconds - 1e-6 && e.t < (end + 8) * barSeconds - 1e-6);
      const ref = after.length ? after : track.events.filter((e) => isFront(e) && e.t < r.from * barSeconds - 1e-6 && e.t >= (r.from - 8) * barSeconds - 1e-6);
      const meanVel = ref.length ? ref.reduce((a, e) => a + ((e.p as { vel?: number }).vel ?? 1), 0) / ref.length : null;
      for (let b = r.from; b < end; b++) {
        const xs = track.events.filter((e) => isFront(e) && e.t >= b * barSeconds - 1e-6 && e.t < (b + 1) * barSeconds - 1e-6);
        const mean = xs.length ? xs.reduce((a, e) => a + ((e.p as { vel?: number }).vel ?? 1), 0) / xs.length : 0;
        const k = meanVel && mean ? meanVel / mean : 1;
        for (const e of xs) {
          const p = e.p as Record<string, number>;
          p.vel = (p.vel ?? 1) * k;
          p.gain = (p.gain ?? 1) / melodicAt(e.t);
          e.stageHold = end;
        }
      }
      for (const e of after) e.stageHold = end;
    }
    // ...and over a sparse bed (one that strikes, or holds under half the bar by `TIMBRES`: the rhodes, the swell)
    // no hotter on the keys' lane than `sparseBedMostDb`, the cap a redrawn front takes: there the reed is the only
    // held voice, and in the growl room's -9.5 it stood 2 to 5 dB into the mix.
    const bedT = TIMBRES[padTimbre];
    const sparse = !bedT || bedT.struck || (bedT.hold ?? 0) < 0.5;
    const capDb = sparse && EXPOSED.sparseBedMostDb !== undefined && Number.isFinite(roomLevels.keys)
      ? Math.min(0, EXPOSED.sparseBedMostDb - roomLevels.keys) : 0;
    const frontDb = (EXPOSED.frontDb ?? 0) + capDb;
    if (frontDb) for (const e of track.events) {
      if (!isFront(e)) continue;
      const p = e.p as Record<string, number>;
      p.gain = (p.gain ?? 1) * dbToGain(frontDb);
    }
  }

  // **Every front under its bed, every bed under its drums** (`catalogue.front`; his ear 10-13: the reed's -3 dB as a
  // lead "was the trick, need to review other places"; then, on -3 dB off the glass, the organ stab and the vibes,
  // "still too loud"; on seed 48476 his desk put the organ 9.1 dB and the pad 1.9 dB down, and the pulse lead 6 dB down,
  // "probably even that too little"; on golden 38's pad, "too loud"). What stood a front over its bed and the drums,
  // over the grid's mains (`rounds/front-level.md`):
  //   - **the stage's lift.** Where the stage puts the keys in front (most main bars past a section's eighth) it lifts
  //     them 4.5 dB and sends the pad back 3.2. A front on the keys' lane stands no higher on the stage than `liftDb`:
  //     the pad still goes back, so the front still comes forward, by the pad's step and not over it.
  //   - **the growl room's lanes**, keys -9.5 and pad -6 dB: a front no hotter than `mostDb` on the keys' lane, a bed no
  //     hotter than `bedMostDb` on the pad's (the sub room's levels, the caps a redrawn front and its bed take).
  //   - **a synth bed** (`beds`) stands 2-3 dB hotter over the kick and hats than the strings, the rhodes or the swell:
  //     `bedDb` under its lane (or the room's cap, the lower), and a front the stage and the room move goes `followDb`
  //     down with it.
  // The fronts that sit well under their bed even when lifted (`under`), the piano's lane and the reed (`EXPOSED`)
  // keep their stage and lane, and go down only with their bed. Scaled from nothing to the whole over `bpm` (off the
  // slow side, and no cliff a set's drift can cross), and off a passage the producer arranges. Written into the notes last, with the reed's, so the floors and the bell read the bed as it
  // was, and the loudness trim, planned after this, reads the notes at the level they play.
  const FRONT: { mostDb?: number; liftDb?: number; bedDb?: number; followDb?: number; bedMostDb?: number; beds?: readonly string[]; bpm?: readonly [number, number]; under?: readonly string[]; bands?: Readonly<Record<string, { hz: number; db: number; q: number; levelDb: number }>>; bandAir?: readonly [number, number] } | null = CAT.front ?? null;
  // ...in full from the top of `bpm`, not at all from its foot, and in a straight line between, so a set that drifts a
  // little faster every theme never crosses a cliff
  const frontShare = FRONT?.bpm ? Math.max(0, Math.min(1, (bpm - FRONT.bpm[0]) / (FRONT.bpm[1] - FRONT.bpm[0]))) : 1;
  // ...and how far Zephyr stands into the bell's airy side, nothing at its foot, the whole at its top, a line between
  const zephyr = spell?.zephyr ?? HOUSE.zephyr;
  const airOver = FRONT?.bandAir ? Math.max(0, Math.min(1, (zephyr - FRONT.bandAir[0]) / (FRONT.bandAir[1] - FRONT.bandAir[0]))) : 0;
  if (FRONT && frontShare > 0 && !(passage && producerRow)) {
    // every move written onto the note and kept beside it (`frontDb`), so the loudness trim gives the theme back what
    // the rule took out of it
    const move = (e: PlanEvent, db: number) => {
      const d = db * frontShare;
      if (!d) return;
      const p = e.p as Record<string, number>;
      p.gain = (p.gain ?? 1) * dbToGain(d);
      e.frontDb = (e.frontDb ?? 0) + d;
    };
    const presetOf = (e: PlanEvent) => (e.p as { preset?: string }).preset ?? '';
    const reed = (e: PlanEvent) => !!EXPOSED && (EXPOSED.fronts.includes(e.voice) || EXPOSED.fronts.includes(presetOf(e)));
    const fronts = track.events.filter((e) => e.layer === 'keys' && !e.role);
    // ...of which the stage and the room move the ones on the keys' lane that have no level rule of their own (the
    // reed's) and do not already sit under their bed
    const moved = (e: PlanEvent) => BY_NAME[e.voice]?.level === 'keys' && !reed(e) && !FRONT.under?.includes(presetOf(e) || e.voice);
    const apart = redrawnFrom ? APART.find((r) => r.front.includes(redrawnFrom)) : undefined;
    const redrawnSounds = !!apart && track.events.some((e) => e.voice === stabTimbre || presetOf(e) === stabTimbre);
    // the bed: no hotter than the room's cap on its lane, and a synth bed `bedDb` under its lane, the lower of the two;
    // under a redrawn front the far-apart rule has already held it to its row's most (`APART.bedMostDb`)
    const synthBed = !!FRONT.bedDb && !!FRONT.beds?.includes(padTimbre);
    const padLane = roomLevels.pad;
    const roomCap = (most: number | undefined) => most !== undefined && Number.isFinite(padLane) ? Math.min(0, most - padLane) : 0;
    const held = redrawnSounds ? roomCap(apart!.bedMostDb) : 0;
    for (const e of track.events) {
      // (the hook's pedal is not the bed: it stands against the saw, set last below)
      if (e.layer !== 'pad' || (e.p as { pedal?: boolean }).pedal) continue;
      const db = Math.min(roomCap(FRONT.bedMostDb), synthBed && FRONT.beds!.includes(e.voice) ? FRONT.bedDb! : 0) - held;
      if (db < 0) move(e, db);
      // ...and a bed whose timbre is denser in a band than the others, that band taken down with a bell (`bands`, the
      // engine's `p.band`); its level is written beside the note for the loudness trim (`bandDb`), the gain unmoved
      // (gated as the step is: the drawn bed's own notes, a synth bed's, and never a second pad of that timbre)
      // ...the bell let go along Zephyr's airy side (`bandAir`): from its foot the bird draws a bed for its air (the
      // air table reads the bed alone, the bell unheard), and a bell there took back the top it was drawn for
      const band = synthBed && FRONT.beds!.includes(e.voice) ? FRONT.bands?.[e.voice] : undefined;
      const bandShare = frontShare * (1 - airOver);
      if (band && bandShare > 0) {
        (e.p as Record<string, unknown>).band = { hz: band.hz, db: +(band.db * bandShare).toFixed(3), q: band.q };
        e.bandDb = +(band.levelDb * bandShare).toFixed(3);
      }
    }
    // the fronts: one the stage and the room move goes down with a synth bed by `followDb`; any other (the
    // reed, a front already under its bed, the piano's lane) goes down with its bed by whatever moved the bed, so it
    // stands against it as it did
    const bedMove = Math.min(roomCap(FRONT.bedMostDb), synthBed ? FRONT.bedDb! : 0) - held;
    if (fronts.length) {
      const capDb = FRONT.mostDb !== undefined && Number.isFinite(roomLevels.keys) ? Math.min(0, FRONT.mostDb - roomLevels.keys) : 0;
      const rows = FRONT.liftDb !== undefined && fronts.some(moved) ? stage(track as unknown as PlannedTheme, style) : null;
      for (const e of fronts) {
        let db = Math.min(0, bedMove);
        if (moved(e)) {
          const lift = rows && e.bar != null ? rows[e.bar]?.level.keys ?? 0 : 0;
          // a front the far-apart rule redrew already stands at its row's most on the lane (`APART.frontMostDb`)
          const redrawn = redrawnSounds && apart!.frontMostDb !== undefined && (e.voice === stabTimbre || presetOf(e) === stabTimbre);
          db = (synthBed ? FRONT.followDb ?? FRONT.bedDb! : 0) + (redrawn ? 0 : capDb) + (rows && lift > FRONT.liftDb! ? FRONT.liftDb! - lift : 0);
        }
        move(e, db);
      }
    }
  }

  // **The clean keys** (his ear, 10-13: seed 4's electric piano at Tide 0.95, "noise makes it cheap", and on round 1's
  // softer strike "still looks like a bug"): a style's `cleanKeys` are the keyboard rows it plays with no strike noise
  // and past the harmonic bus's edge, written into the theme's settings only where the theme sounds one of them, struck
  // or held, over a room with a strike or an edge to take away; every other theme carries the room it always did.
  const cleanKeys = (style as Style & { cleanKeys?: readonly string[] }).cleanKeys;
  if (cleanKeys?.length) {
    const room = track.paramOverrides as { keys?: { edge?: { chiff: number } }; harmonicEdge?: { blend: number } };
    if ((room.keys?.edge?.chiff ?? 0) > 0 || (room.harmonicEdge?.blend ?? 0) > 0) {
      const sounded = new Set(track.events.flatMap((e) => rowsThrough(e.voice, e.p).map((row) => row.id)));
      const played = cleanKeys.filter((id) => sounded.has(id));
      if (played.length) track.paramOverrides = mergeParams(track.paramOverrides, { cleanKeys: played }) as ParamOverrides;
    }
  }

  // **The hand voicing** (his ear, 10-13: seed 8's conga "not as bouncy HF … a hand conversation"): a style's
  // `voicings` are a voice's settings block as the style voices it, written into the theme's room only where the
  // theme sounds that voice, so a theme without a conga or a bongo carries the room it always did.
  // A voicing may instead be **leaned by the birds** (`LeanedVoicing`, 10-13: "choosing bright or dark shouldn't be
  // to me, but to birds positions"): its two ends, and the one lean's shift (`shiftOf`) placing the theme between
  // them, half-way at the row's centre; a level in decibels walks in a straight line, every other number in ratio.
  const voicings = (style as Style & { voicings?: Readonly<Record<string, Readonly<Record<string, number | object>> | LeanedVoicing>> }).voicings;
  if (voicings) {
    const sounded = new Set(track.events.map((e) => e.voice));
    const voiced = Object.fromEntries(Object.entries(voicings).filter(([voice]) => sounded.has(voice))
      .map(([voice, v]) => [voice, isLeaned(v) ? voicingAt(v, bias.spell as unknown as Record<string, number>) : v]));
    if (Object.keys(voiced).length) track.paramOverrides = mergeParams(track.paramOverrides, voiced) as ParamOverrides;
  }

  // **The piano pool** (round piano-pool, his word 11-01: *"a wider pool of pianos preferable more articulated by birds
  // position and music rules"*): a beat-led theme that sounds the house piano draws the grand that plays it, the house
  // piano holding the middle and the others drawn toward the birds' ends (`piano-pool.ts`); the drawn grand's tone
  // voices the room's piano block over the voicing above, the room keeping its mix and its pedal. A drumless theme, and
  // every other keyboard (the liquid keys' tones among them), keeps what its place draws. Where the part leaves its
  // chords to ring alone over a held bed, only a grand ringing as long as the house piano is drawn (`ringAlone`).
  const pool = (style as Style & { pianoPool?: string }).pianoPool;
  if (pool && track.events.some((e) => e.voice === PIANO_POOL.voice) && track.events.some((e) => e.layer === 'kick')) {
    const room = ((track.paramOverrides as Record<string, unknown>)[PIANO_POOL.voice] ?? {}) as Record<string, unknown>;
    const voiced = pianoVoicing(drawPiano(pool, seed, bias.spell as unknown as Record<string, number>, ringAlone(track.events, barSeconds)), room);
    if (voiced) {
      // the part's own touch, written in the house piano's response, played on the drawn grand's (`touchOnGrand`)
      const written = { ...((style.base as unknown as Record<string, Record<string, unknown>>)[PIANO_POOL.voice] ?? {}), ...room };
      for (const e of track.events) if (e.voice === PIANO_POOL.voice) e.p = touchOnGrand(e.p as Record<string, unknown>, written, voiced) as typeof e.p;
      track.paramOverrides = mergeParams(track.paramOverrides, { [PIANO_POOL.voice]: voiced }) as ParamOverrides;
    }
  }

  // **The pedal against the saw** (trance-pad; his ear 10-28 on Uplifting Trance's seed 65499: *"the pad is too loud and
  // dominates over the track (the saw is okay)"*): each strike's tones set last, over every level above, to stand the
  // row's `underDb` under the saw sounding over its hold, read as the program will play both: the notes' gain,
  // velocity and gate, the room's lane, the keyed floor and the stage's level at the bar; the drawn voice's own
  // loudness (the row's measured `db`) and the tones' count taken off, so a loud voice or two tones stand where one
  // quiet tone would. The pedal was set against its lane (+3 dB) and measured on one voice; another drawn louder on a
  // hotter pad lane stood 5.6 LU over the saw.
  if (HOOK?.pedal && track.events.some((e) => (e.p as { pedal?: boolean }).pedal)) {
    const levels = { ...roomLevels, ...((track.paramOverrides as { levels?: Record<string, number> }).levels ?? {}) };
    const rows = stage(track as unknown as PlannedTheme, style);
    // a note's lane as the program plays it: the room's level and the keyed floor, and the stage's for the saw (the
    // desk leaves the pedal where it stands)
    const laneAt = (voice: string, layer: 'keys' | 'pad', t: number, bar: number) => {
      const key = BY_NAME[voice]?.level;
      return (laneLevelDb(style, levels, voice, key ?? layer) ?? -12) + floorUnderDb(track.automation?.floors, t, key) + (layer === 'keys' ? rows[bar]?.level.keys ?? 0 : 0);
    };
    const saws = track.events.filter((e) => (e.p as { hook?: string }).hook === 'gate');
    const strikes = new Map<number, PlanEvent[]>();
    for (const e of track.events) if ((e.p as { pedal?: boolean }).pedal) strikes.set(e.t, [...(strikes.get(e.t) ?? []), e]);
    const silentPedal = new Set<PlanEvent>();
    for (const [t, tones] of strikes) {
      const hold = Number(tones[0].p.dur) || barSeconds;
      let energy = 0;
      for (const e of saws) {
        if (e.t < t - 1e-6 || e.t >= t + hold) continue;
        const p = e.p as unknown as SawNote & { gain?: number; vel?: number };
        energy += ((p.gain ?? 1) * (p.vel ?? 1)) ** 2 * sawEnergy({ ...p, gain: p.gain ?? 1, vel: p.vel ?? 1, dur: Math.min(Number(p.dur) || 0, t + hold - e.t) })
          * 10 ** (laneAt(e.voice, 'keys', e.t, Math.floor(e.t / barSeconds + 1e-6)) / 10);
      }
      // (no saw over the hold, nothing to stand under: the strike is not played)
      if (!(energy > 0)) { for (const e of tones) silentPedal.add(e); continue; }
      const bar = Math.floor(t / barSeconds + 1e-6);
      const sawDb = 10 * Math.log10(energy / hold) - laneAt(tones[0].voice, 'pad', t, bar);
      const g = dbToGain(pedalGainDb(HOOK, sawDb, tones.length));
      for (const e of tones) (e.p as Record<string, number>).gain = +g.toFixed(4);
    }
    if (silentPedal.size) for (let i = track.events.length - 1; i >= 0; i--) if (silentPedal.has(track.events[i])) track.events.splice(i, 1);
  }

  // **The keys by the hats** (round keys-balance, `keysByHats` in hat-scene.ts; his words 10-29: *"balance the volume
  // based on hat loudness as it work in one place but not in another"*): the row's lane steps down, section by
  // section, where its strikes stand over the hats past what his references reach, never more than the row's most; a
  // section without the kick holds the step of its groove. Read off the notes as the program plays them (the lane, the
  // keyed floor, the stage, the gain and the velocity) and written into the keyed floors, so the loudness trim reads it
  // as it reads the bed's. Said on the plan (`keysByHats`).
  if (switchOn(style, 'keysByHats') && KEYS_BY_HATS) {
    const R = KEYS_BY_HATS;
    const levels = { ...roomLevels, ...((track.paramOverrides as { levels?: Record<string, number> }).levels ?? {}) };
    const keyOf = (e: PlanEvent) => BY_NAME[e.voice]?.level ?? e.layer;
    const lane = track.events.filter((e) => e.layer === 'keys' && keyOf(e) === R.lane && Number.isFinite(Number(e.p.midi)));
    if (lane.length) {
      const rows = stage(track as unknown as PlannedTheme, style);
      const dbOf = (e: PlanEvent) => {
        const p = e.p as { gain?: number; vel?: number };
        const key = keyOf(e);
        return (laneLevelDb(style, levels, e.voice, key) ?? -12) + floorUnderDb(track.automation?.floors, e.t, key)
          + (e.layer === 'keys' ? rows[e.bar]?.level.keys ?? 0 : 0) + 20 * Math.log10(Math.max(1e-6, (p.gain ?? 1) * (p.vel ?? 1)));
      };
      const strikes = new Map<string, { bar: number; tones: number[] }>();
      for (const e of lane) { const k = `${e.bar}|${e.step}`; const s = strikes.get(k) ?? { bar: e.bar, tones: [] }; s.tones.push(dbOf(e)); strikes.set(k, s); }
      const trim = Number((track.paramOverrides as { hats?: { trimDb?: number } }).hats?.trimDb ?? 0);
      const hats = track.events.filter((e) => e.layer === 'hats' || e.layer === 'shaker').map((e) => ({ bar: e.bar, voice: e.voice, db: dbOf(e) + trim }));
      const steps = keysByHats({ sections: arrangement.sections, barSeconds, kickAt: (b) => !!track.timeline[b]?.layers.includes('kick'),
        strikes: [...strikes.values()], hats }, R);
      if (steps.some((s) => s.db !== 0)) {
        // merged into the keyed floors: every line either sets, each step the floor's own there plus the hats'
        const was = track.automation?.floors ?? [];
        const lines = [...new Set([...was.map((f) => f.t), ...steps.map((s) => s.bar * barSeconds)])].sort((a, b) => a - b);
        const hatsAt = (t: number) => { let db = 0; for (const s of steps) if (s.bar * barSeconds <= t + 1e-9) db = s.db; return db; };
        const key = R.lane as 'keys' | 'piano' | 'pad';
        track.automation = { ...track.automation, floors: lines.map((t) => {
          let at: BedFloorStep | null = null;
          for (const f of was) if (f.t <= t + 1e-9) at = f;
          const step: BedFloorStep = { ...(at ?? {}), t };
          const db = +((at?.[key] ?? 0) + hatsAt(t)).toFixed(2);
          if (db) step[key] = db; else delete step[key];
          return step;
        }) };
      }
      if (steps.some((s) => s.over !== null)) (track as { keysByHats?: KeysByHatsStep[] }).keysByHats = steps;
    }
  }

  // **The keys by the body** (round piano-tone, `keysByBody` in hat-scene.ts; his words 10-29: *"it seems we could play
  // off synth drone pads, where piano sinks, but on open tracks it seems a bit too loud"*): beside the hats, which read
  // the top, the scene under the piano reads its body. At each of the lane's strikes, the strike as played over what
  // else sounds in its band in the 0.4 s from it (the bed held under it, the bass, the drums' hits), each as played and
  // by its class's measured loudness in the band (the row's `scene`); the lane steps down where the scene leaves the
  // piano open and lifts a little under a thick bed, a few decibels at most. With the hats' step it takes the deeper
  // of the two (the hats' step read off the same strikes), written into the keyed floors as the hats' is. Said on the
  // plan; each strike's reading is the plan's trace (`bodyReadsOf`, outside the hashed program).
  if (switchOn(style, 'keysByBody') && KEYS_BY_BODY) {
    const R = KEYS_BY_BODY;
    const levels = { ...roomLevels, ...((track.paramOverrides as { levels?: Record<string, number> }).levels ?? {}) };
    const keyOf = (e: PlanEvent) => BY_NAME[e.voice]?.level ?? e.layer;
    const lane = track.events.filter((e) => e.layer === 'keys' && keyOf(e) === R.lane && Number.isFinite(Number(e.p.midi)));
    if (lane.length) {
      const rows = stage(track as unknown as PlannedTheme, style);
      const hatsSteps = (track as { keysByHats?: KeysByHatsStep[] }).keysByHats ?? [];
      const hatsAt = (bar: number) => { let db = 0; for (const h of hatsSteps) if (h.bar <= bar) db = h.db; return db; };
      // as played, less the hats' step (the floors carry it now): the two steps are read off the same strikes
      const dbOf = (e: PlanEvent) => {
        const p = e.p as { gain?: number; vel?: number };
        const key = keyOf(e);
        const staged = e.layer === 'keys' ? rows[e.bar]?.level.keys ?? 0 : e.layer === 'pad' ? rows[e.bar]?.level.pad ?? 0 : 0;
        return (laneLevelDb(style, levels, e.voice, key) ?? -12) + floorUnderDb(track.automation?.floors, e.t, key) + staged
          + 20 * Math.log10(Math.max(1e-6, (p.gain ?? 1) * (p.vel ?? 1)));
      };
      const classOf = (e: PlanEvent) => `${e.layer}:${e.layer === 'pad' ? timbreOfNote(e.voice, e.p as NoteParams) ?? e.voice : e.voice}`;
      // the spell's seasoning of the voice, by its knobs' measured slopes, as the loudness model reads it (a darkened
      // bed covers less of the band)
      const seasonedDb = (e: PlanEvent) => {
        const voice = e.layer === 'pad' ? voicePlaying('pad', timbreOfNote(e.voice, e.p as NoteParams) ?? e.voice) : e.voice;
        const set = (knobs as Record<string, Record<string, number>> | undefined)?.[voice];
        if (!set) return 0;
        let db = 0;
        for (const [name, x] of Object.entries(set)) { const k = VOICE_KNOBS[voice]?.[name]; if (k && Number.isFinite(k.slopeDb) && Number.isFinite(x)) db += k.slopeDb * (x - k.default); }
        return db;
      };
      const W = R.window;
      const scene = track.events.filter((e) => !lane.includes(e)).map((e) => {
        const dur = Math.max(0, Number(e.p.dur) || 0);
        return { t: e.t, end: e.t + dur, held: dur > W, cls: classOf(e), db: dbOf(e) + seasonedDb(e) };
      });
      const strikes = new Map<string, { bar: number; t: number; power: number }>();
      for (const e of lane) {
        const k = `${e.bar}|${e.step}`;
        const s = strikes.get(k) ?? { bar: e.bar, t: e.t, power: 0 };
        s.power += Math.pow(10, (dbOf(e) - hatsAt(e.bar)) / 10);
        strikes.set(k, s);
      }
      const trace: BodyRead[] = [...strikes.values()].map((s) => {
        const parts: Record<string, number> = {};
        for (const x of scene) {
          const w = x.held ? Math.max(0, Math.min(x.end, s.t + W) - Math.max(x.t, s.t)) / W : x.t >= s.t - 0.02 && x.t < s.t + W ? 1 : 0;
          if (w > 0) parts[x.cls] = (parts[x.cls] ?? 0) + w * Math.pow(10, x.db / 10);
        }
        return { bar: s.bar, t: s.t, db: 10 * Math.log10(s.power), parts };
      });
      BODY_READS.set(track, trace);
      const read = trace.map((s) => {
        const under = Object.entries(s.parts).reduce((a, [c, p]) => a + p * Math.pow(10, (R.scene[c] ?? R.scene[c.split(':')[0]] ?? R.sceneDb) / 10), 0);
        return { bar: s.bar, db: s.db + R.keysDb, bed: under > 0 ? 10 * Math.log10(under) : -Infinity };
      });
      const body = keysByBody({ sections: arrangement.sections, kickAt: (b) => !!track.timeline[b]?.layers.includes('kick'), strikes: read }, R);
      // with the hats' step: the deeper of the two where either steps down, else the body's lift
      const steps = body.map((b) => { const h = hatsAt(b.bar); return { ...b, db: (h < 0 || b.db < 0 ? Math.min(h, b.db) : b.db) - h }; });
      if (steps.some((s) => s.db !== 0)) {
        const was = track.automation?.floors ?? [];
        const lines = [...new Set([...was.map((f) => f.t), ...steps.map((s) => s.bar * barSeconds)])].sort((a, b) => a - b);
        const bodyAt = (t: number) => { let db = 0; for (const s of steps) if (s.bar * barSeconds <= t + 1e-9) db = s.db; return db; };
        const key = R.lane as 'keys' | 'piano' | 'pad';
        track.automation = { ...track.automation, floors: lines.map((t) => {
          let at: BedFloorStep | null = null;
          for (const f of was) if (f.t <= t + 1e-9) at = f;
          const step: BedFloorStep = { ...(at ?? {}), t };
          const db = +((at?.[key] ?? 0) + bodyAt(t)).toFixed(2);
          if (db) step[key] = db; else delete step[key];
          return step;
        }) };
      }
      if (body.some((s) => s.over !== null)) (track as { keysByBody?: KeysByBodyStep[] }).keysByBody = body;
    }
  }

  // **A break keeps its rhythm in beat-led places** (round break-pulse-rule, `src/break-pulse.ts`,
  // `recipes/arrangement/break-pulse.json`; his words 10-30: *"There's always some notion of rhythm throughout. Not
  // necessarily a full drum set, but we can't lose the rhythm"*, and *"ideally should follow beat style, if it's
  // straight then hats, if it's broken half time"*): where the theme is beat-led (the tempo as played), every beatless
  // stretch of a breakdown keeps one carrier of its own sounds, chosen by the beat's style and leaned by the birds; deep
  // and slow places keep their break as it was. Last, over the events as they play: the hats' and the keys' levels above
  // are read off the groove, and the bed's paths (the hygiene's fades) are ridden, not replaced. Said on the plan.
  if (switchOn(style, 'breakPulse')) {
    const levels = { ...roomLevels, ...((track.paramOverrides as { levels?: Record<string, number> }).levels ?? {}) };
    const rows = stage(track as unknown as PlannedTheme, style);
    const hatsTrim = Number((track.paramOverrides as { hats?: { trimDb?: number } }).hats?.trimDb ?? 0);
    // the spell's seasoning of the voice, by its knobs' measured slopes (a longer hat, a brighter bed is a louder one)
    const seasoned = (e: PulseEvent) => {
      const voice = e.layer === 'pad' ? voicePlaying('pad', timbreOfNote(e.voice, e.p as NoteParams) ?? e.voice) : e.voice;
      const set = (knobs as Record<string, Record<string, number>> | undefined)?.[voice];
      let db = 0;
      if (set) for (const [name, x] of Object.entries(set)) { const k = VOICE_KNOBS[voice]?.[name]; if (k && Number.isFinite(k.slopeDb) && Number.isFinite(x)) db += k.slopeDb * (x - k.default); }
      return db;
    };
    const levelOf = (e: PulseEvent) => {
      const p = e.p as { gain?: number; vel?: number };
      const key = BY_NAME[e.voice]?.level ?? e.layer;
      const bar = e.bar ?? Math.floor(e.t / barSeconds + 1e-6);
      const staged = e.layer === 'keys' ? rows[bar]?.level.keys ?? 0 : e.layer === 'pad' ? rows[bar]?.level.pad ?? 0 : 0;
      return (laneLevelDb(style, levels, e.voice, key) ?? -12) + floorUnderDb(track.automation?.floors, e.t, key) + staged
        + 20 * Math.log10(Math.max(1e-6, (p.gain ?? 1) * (p.vel ?? 1))) + (e.layer === 'hats' || e.layer === 'shaker' ? hatsTrim : 0) + seasoned(e);
    };
    const pulse = breakPulse({
      seed: String(seed), events: track.events as unknown as PulseEvent[], sections: arrangement.sections,
      barSeconds, bars, bpm, clock: (track as { clock?: string }).clock, spell: bias.spell as unknown as Record<string, number>,
      ghost: (e) => isGhost(e as unknown as PlanEvent), levelOf,
      classOf: (e) => `${e.layer}:${e.layer === 'pad' ? timbreOfNote(e.voice, e.p as NoteParams) ?? e.voice : e.voice}`,
    });
    if (pulse) track.breakPulse = pulse;
  }
  // **No beat-led main without its offbeat hat** (round top-lanes pass 3, T15; `src/top-lanes.ts`): a main or a drop that
  // plays no closed hat on an offbeat in any bar takes a soft tight hat on the offbeats of every bar its kick plays in,
  // 12 dB under a plain hat, at the middle; laid before the break's holder and the top's quiet voices, so both hear the
  // kit as it plays. A main with its own hat (a resting bar inside it too) and a front drone are left as they are.
  if (LANE_PLAN?.offbeat && scene !== 'drone-forward') {
    const O = LANE_PLAN.offbeat;
    const kickBars = new Set(track.events.filter((e) => e.layer === 'kick' && e.bar != null).map((e) => e.bar as number));
    const offHat = (e: PlanEvent) => e.layer === 'hats' && /^hat/.test(e.voice) && e.voice !== 'hatOpen' && typeof e.step === 'number' && e.step % 4 === 2;
    const hatBars = new Set(track.events.filter(offHat).map((e) => e.bar as number));
    const added: PlanEvent[] = [];
    for (const sec of arrangement.sections) {
      if (!O.sections.includes(sec.kind)) continue;
      let hatted = false;
      for (let b = sec.startBar; b < sec.startBar + sec.bars; b++) if (hatBars.has(b)) hatted = true;
      if (hatted) continue;
      for (let b = sec.startBar; b < sec.startBar + sec.bars; b++) if (kickBars.has(b)) {
        const r = new Rng(`${seed}::top-lanes:offbeat:${b}`);
        for (const step of O.steps) added.push({ t: Math.max(0, at(b, step) - S.hatNudge), voice: O.voice, layer: layerOf(O.voice), bar: b, step,
          p: { vel: Math.round(O.vel * (1 + r.float(-S.groove.hatVelocityCv, S.groove.hatVelocityCv)) * 1000) / 1000, pan: 0, haas: 0.002, gain: O.gain },
          by: 'top-lanes/offbeat', label: 'the offbeat hat\'s floor' } as unknown as PlanEvent);
      }
    }
    if (added.length) { track.events.push(...added); track.events.sort((x, y) => x.t - y.t); }
  }
  // **The deep break's holder** (round top-form, T02 and T10; `deepPulse`, `src/break-pulse.ts`): where the theme is not
  // beat-led enough for the carrier above, the top form's holder of each breakdown's first phrase — the hat as a whisper,
  // the backbeat alone, a few ticks — laid over the stretch `hatSections` left bare; or nothing, a beatless break.
  if (TOP) {
    let deep: DeepPulsePlan | null = null;
    if (TOP.holder && TOP.holder !== 'none' && !track.breakPulse) {
      const TOPS_L = new Set(LANES.filter((l) => l.role === 'offbeat' || l.role === 'sixteenth').map((l) => layerOf(voiceOf(l))));
      const topAt = new Set(track.events.filter((e) => TOPS_L.has(e.layer) && e.bar != null).map((e) => e.bar as number));
      deep = deepPulse({ seed: String(seed), events: track.events as unknown as PulseEvent[], sections: arrangement.sections, barSeconds,
        holder: TOP.holder, stretches: holderStretches(arrangement.sections, (b) => topAt.has(b)), row: TOP_FORM,
        ghost: (e) => isGhost(e as unknown as PlanEvent),
        // (T15's floor is the groove's support, not its hat: where its row says it does not hold, the holder finds no hat
        // to copy in a groove that has only the floor, and the break stays as the draw left it before; round hat-ceiling)
        ...(LANE_PLAN?.offbeat && !LANE_PLAN.offbeat.holds ? { source: (e: PulseEvent) => e.by !== 'top-lanes/offbeat' } : {}) });
    }
    if (TOP.summary) track.topForm = { summary: topSummary(TOP), holder: TOP.holder, slope: TOP.slope, opens: TOP.opens, ...(deep ? { deep } : {}) };
    // **The top's quiet voices** (round top-voices-2, `src/top-voices.ts`): where the place lists the word, a few quiet
    // players drawn a track (the chk, the snap, the splash, the tuned tick, the talking percussion, the puff, the jingle,
    // the air bed, the held hiss, the wash, the arcs), the groove's turned in and out on the phrase lines, the break's at
    // their moments; laid over the events as they stand, the kit and the break's holder already there.
    if (topIdeas.includes('voices')) {
      const levels = { ...roomLevels, ...((track.paramOverrides as { levels?: Record<string, number> }).levels ?? {}) };
      const rows = stage(track as unknown as PlannedTheme, style);
      const TV = planTopVoices({ seed: String(seed), sections: arrangement.sections, spell: bias.spell as unknown as Record<string, number>, bpm, barSeconds, bars,
        rootPc, front: scene === 'drone-forward', events: track.events as unknown as PulseEvent[], top: { subs: TOP.subs, holder: TOP.holder },
        levelDb: (voice) => { const k = BY_NAME[voice]?.level; const at = k ? laneLevelDb(style, levels, voice, k) : undefined; return Number.isFinite(at) ? at as number : -12; },
        layerOf: (voice) => BY_NAME[voice]?.layer ?? layerOf(voice),
        treatAt: (bar) => Object.values(rows[bar]?.treat ?? {}).filter((x): x is string => !!x),
        // (a row the request refuses: a recipe forbids its family or role; integration 11-02)
        refuses: (voice) => !!inadmissible(voice),
        asked: (e) => !!e.part && (e.part === request.pin?.id || (!fromLibrary && e.part === recipe?.id)),
        leadIn: (e) => e.layer === 'fx' && isNoiseGlue(e.voice) && !String(e.by ?? '').startsWith('top-voices/') });
      if (TV) {
        (track.events as unknown as PulseEvent[]).push(...(TV.events as PulseEvent[]));
        track.events.sort((a, b) => a.t - b.t);
        const { events: _e, ...rest } = TV;
        track.topVoices = rest;
      }
    }
  }
  // **The hats' level** (round hats-level, `src/top-lanes.ts`, the row's `level`): at the house's pace, every hat the
  // kit's lanes play (the closed and the open hat, the offbeat floor, the break's holders, a sixteenth lane's hat) comes
  // down by the row's one number. Last of the top's passes, after the quiet voices took their level off the hat (so they
  // stay where they were) and after the keys read the hats (so the keys stay too); a quiet voice is never a hat.
  // (round hat-ceiling: the ceiling against the mix is laid by the planner once the trim is known, `set-plan.ts`)
  if (LANE_PLAN?.level?.db) {
    const g = dbToGain(LANE_PLAN.level.db);
    for (const e of track.events) if ((/^hat/.test(e.voice) || e.voice === 'ride') && !String((e as { by?: unknown }).by ?? '').startsWith('top-voices/'))
      e.p = { ...e.p, gain: Math.round(Number(e.p.gain ?? 1) * g * 10000) / 10000 };
  }

  if (LANE_PLAN?.summary) track.topLanes = { summary: LANE_PLAN.summary, lean: LANE_PLAN.lean?.id ?? null, ...(LANE_PLAN.lean ? { leanBars: LANE_PLAN.lean.bars } : {}), breath: LANE_PLAN.breath?.id ?? null,
    pan: LANE_PLAN.pan?.id ?? null, wash: LANE_PLAN.wash?.roomScale ?? null,
    // (the kit in front, round breaks-review pass 5: a broken kit's hats are its motor, their ceiling lifted by the rule)
    ...(LANE_PLAN.level?.ceilingDb != null ? { ceilingDb: LANE_PLAN.level.ceilingDb + (kitInFront(!!breakRow, bpm, bias.spell.spark) ? KIT_IN_FRONT.hatLiftDb : 0) } : {}) };
  // **The stage** (round stereo-room, `stereo-stage.ts`): each piano part about its own middle, each sparse struck
  // front into the plate (the theme's shared return `front`), and the kit's top in a room by the birds; over the
  // events as they play, last.
  {
    const staged = stagePass(track.events as Parameters<typeof stagePass>[0], bpm, bias.spell as unknown as Record<string, number>, bias.derived.drumsOn, hasBody);
    const kitOn = track.events.some((e) => e.layer === 'hats' || e.layer === 'shaker' || e.layer === 'clap');
    const place = ((track.paramOverrides as { sends?: Record<string, number> }).sends ?? {});
    // (round kick-and-air) the kit's air, where a grid of drums plays (a drumless place's woodblock keeps its room), the
    // style takes it and the place's drums row does not keep its own room
    const roomAir = bias.derived.drumsOn && switchOn(style, 'roomAir') && drumsRow?.roomAir !== false ? ROOM_AIR : null;
    const room = kitOn ? roomOf(bias.spell as unknown as Record<string, number>, place,
      { roomSeconds: S.sends.roomSeconds, roomHighHz: S.sends.roomHighHz, kitRoom: (S.space as { kitRoom?: number }).kitRoom ?? 0 }, staged.dense, roomAir) : null;
    const returns = (track.paramOverrides as { returns?: Record<string, unknown> }).returns;
    // **The ghosts' place, the hats' wash** (round top-lanes, T21 and T31, `src/top-lanes.ts`): every hit between the
    // eighths (the sixteenth lane's own, the closed hat's ghosts and pickups) placed by the theme's column round an
    // offbeat hat in the middle; the closed hat and the sixteenths into the kit's short room by Tide, the dry hit giving
    // back what the room adds. A part (a hand player's phrase, a recipe's rhythm) is left as written.
    if (LANE_PLAN?.pan || LANE_PLAN?.wash) {
      const OPEN_V = new Set(LANES.filter((l) => l.role === 'offbeat' && l.slot === 'open').map((l) => voiceOf(l)));
      // the closed hat by what it is (a scene may swap the lane's hat for another closed one): a hat the open slot alone
      // never plays (a tight hat in the open slot is the closed hat still)
      const CLOSED_LANE = new Set(LANES.filter((l) => l.role === 'offbeat' && l.slot !== 'open').map((l) => voiceOf(l)));
      const CLOSED_V = { has: (v: string) => /^hat/.test(v) && v !== 'hatOpen' && (!OPEN_V.has(v) || CLOSED_LANE.has(v)) };
      const SIX_V = new Set(LANES.filter((l) => l.role === 'sixteenth').map((l) => voiceOf(l)).filter((v) => !handVoices.has(v)));
      // (a quiet voice of the top's set, round top-voices-2, plays its own seat and room: never a lane's ghost)
      const free = (e: PlanEvent) => !e.part && !e.role && typeof e.step === 'number' && !String((e as { by?: unknown }).by ?? '').startsWith('top-voices/');
      const closedHat = (e: PlanEvent) => e.layer === 'hats' && CLOSED_V.has(e.voice) && free(e);
      const sixteenth = (e: PlanEvent) => SIX_V.has(e.voice) && free(e);
      const ghost = (e: PlanEvent) => sixteenth(e) || (closedHat(e) && (e.step as number) % 2 === 1);
      const pan = LANE_PLAN.pan;
      // the hat goes to the middle only where the ghosts are a part of the groove (bars of them, `leastBars`), never for a
      // stray pickup
      const ghostBars = new Set(track.events.filter(ghost).map((e) => e.bar));
      if (pan && ghostBars.size >= pan.leastBars) for (const e of track.events) {
        const step = (e.step as number) % 16;
        if (ghost(e)) {
          (e.p as Record<string, unknown>).pan = pan.pan[step];
          if (pan.db[step]) e.p.vel = Math.round(Number(e.p.vel ?? 1) * Math.pow(10, pan.db[step] / 20) * 1000) / 1000;
        } else if (closedHat(e) && step % 4 === 2) (e.p as Record<string, unknown>).pan = pan.offbeat;
      }
      const wash = LANE_PLAN.wash;
      if (wash) {
        const floor = room?.space.kitRoom ?? (S.space as { kitRoom?: number }).kitRoom ?? 0;
        const send = Math.min(wash.most, floor * wash.roomScale);
        const dry = Math.round(Math.pow(10, (wash.dryDbPerRoom * Math.max(0, send - floor)) / 20) * 1000) / 1000;
        if (room && room.sends.roomSeconds < wash.mostSeconds) room.sends.roomSeconds = Math.round(Math.min(wash.mostSeconds, room.sends.roomSeconds * wash.lengthScale) * 1000) / 1000;
        if (send > floor) for (const e of track.events) if (closedHat(e) || sixteenth(e)) {
          const q = e.p as Record<string, unknown>;
          if (Number(q.room ?? 0) < send) { q.room = Math.round(send * 1000) / 1000; q.dry = Math.round(Number(q.dry ?? 1) * dry * 1000) / 1000; }
        }
      }
    }
    // **Tide decides how much of the record is room** (round tide-space, `tideWashOf`): where the drums play, the wash's
    // returns (the reverb, the hall, the delay) take Tide's factor over the place's own, and the reverb's and the
    // hall's length follow, so whatever the form lets play is as close or as far as the bird says
    const sends = place as Partial<typeof S.sends>;
    const wash = bias.derived.drumsOn ? tideWashOf(bias.spell as unknown as Record<string, number>, {
      reverbSeconds: sends.reverbSeconds ?? S.sends.reverbSeconds, reverbLevel: sends.reverbLevel ?? S.sends.reverbLevel,
      hallSeconds: sends.hallSeconds ?? S.sends.hallSeconds, hallLevel: sends.hallLevel ?? S.sends.hallLevel,
      delayLevel: sends.delayLevel ?? S.sends.delayLevel }) : null;
    // (round voice-homes) a voice's own body where one plays, beside the front's plate, and only where the cast has room
    // for its small room (a convolver, a dear effect): the theme's voices, its part space and its returns with the
    // plate, under the ceiling (seeds 5, 10 and 11's passages stood at 228 with it)
    const rowCost = (x: SpaceRow | null | undefined) => x ? effectsCost([...x.inserts, ...x.sends, ...x.sends.flatMap((y) => y.after ?? [])].map((y) => y.effect)) : 0;
    const body = staged.body && [...new Set(track.events.map((e) => e.voice))].reduce((a, v) => a + (VOICE_COST_UNITS[BY_NAME[v]?.cost as keyof typeof VOICE_COST_UNITS] ?? 0), 0)
      + rowCost((track.paramOverrides as { partSpace?: SpaceRow }).partSpace) + Object.values(returns ?? {}).reduce((a: number, x) => a + rowCost(x as SpaceRow), 0)
      + rowCost(staged.front) + rowCost(staged.body) <= CAST_CEILING ? staged.body : null;
    const touchLean = track.events.some((e) => spreadsByPitch(e.voice)) ? touchLeanOf(bias.spell as unknown as Record<string, number>) : 1;
    track.paramOverrides = mergeParams(track.paramOverrides, {
      ...(room ? room : {}),
      ...(wash ? { sends: { ...(room?.sends ?? {}), ...wash } } : {}),
      ...(staged.front || body ? { returns: { ...(returns ?? {}), ...(staged.front ? { front: staged.front } : {}), ...(body ? { body } : {}) } } : {}),
      // (round tide-space) the share of a front's wash the plate takes, where a driving kit in a dry room takes less
      ...(staged.front && staged.frontShare < 1 ? { space: { ...(room?.space ?? {}), frontShare: staged.frontShare } } : {}),
      // (round voice-homes 2) Ember's lean on a rhythmic keyboard, where one plays and the bird is off the house
      ...(touchLean !== 1 ? { space: { ...(room?.space ?? {}), ...(staged.front && staged.frontShare < 1 ? { frontShare: staged.frontShare } : {}), keysTouch: touchLean } } : {}),
    }) as ParamOverrides;
  }

  // **The stereo image follows the form** (round stereo-motion, `src/stereo-plan.ts`; his rule 10-31): the width
  // stage's side gain and breathing depth written by the sections -- the intro narrower, the breakdown widest, the build
  // drawing in, the drop opening back, the outro closing -- Tide scaling the swing, nothing where there is no kick.
  // Automation only, last, over the form as it stands.
  if (switchOn(style, 'stereoPlan')) {
    const stereo = stereoPlanOf({ sections: arrangement.sections, barSeconds, tide: bias.spell.tide, kick: track.events.some((e) => e.layer === 'kick') });
    if (stereo) track.automation = { ...track.automation, stereo };
  }

  // **The top moved by the form** (round tops-bus, `src/tops-bus.ts`, `recipes/arrangement/tops-bus.json`): the drums'
  // top lanes on their own bus, its low-pass, shelf and gate written by the form -- the lid (T06, chosen above), the
  // step-out before a drop (T11), the air coming up slowly (T12), the air a phrase after the kick returns (T04). Each its
  // own switch; automation only, last, over the events as they stand.
  const topsOn = { lid: !!lidChoice, stepOut: switchOn(style, 'topsStepOut'), air: switchOn(style, 'topsAir'), secondDrop: switchOn(style, 'topsSecondDrop') };
  // (round tops-bus-2, `src/tops-width.ts`) the top's width and colour: the centre (T22), the form (T24), the air (T32)
  const widthOn = { centre: switchOn(style, 'topsWidth'), form: switchOn(style, 'topsWidthForm'), character: switchOn(style, 'topsCharacter') };
  const offbeatLayers = new Set(LANES.filter((l) => l.role === 'offbeat').map((l) => layerOf(voiceOf(l))));
  if ((topsOn.lid || topsOn.stepOut || topsOn.air || topsOn.secondDrop || widthOn.centre || widthOn.form || widthOn.character)
    // (round tops-bus-2) the width and the air also where the top is a sixteenth lane's hiss alone (no offbeat hat: the
    // wave-1 moves stay off there, as they always were), so a dark, hatless groove is never static
    && topsPlaced(bpm, track.events.some((e) => offbeatLayers.has(e.layer))
      || ((widthOn.form || widthOn.character) && track.events.some((e) => WIDTH_ROW.centre.voices.includes(e.voice))))) {
    const hatTheme = track.events.some((e) => offbeatLayers.has(e.layer));
    const topLayers = new Set(TOP_LAYERS);
    const kickLayer = kickGate ? layerOf(voiceOf(LANES.find((l) => l.gate === kickGate)!)) : null;
    const kicks = new Set<number>(), tops = new Map<number, number>();
    for (const e of track.events) {
      if (e.bar == null) continue;
      if (kickLayer && e.layer === kickLayer) kicks.add(e.bar);
      if (topLayers.has(e.layer)) tops.set(e.bar, (tops.get(e.bar) ?? 0) + 1);
    }
    const rising = new Set(['riser', 'sweepUp']);
    const tops$ = { sections: arrangement.sections, bars, barSeconds, beat, birds: bias.spell,
      kickAt: (b: number) => kicks.has(b), topAt: (b: number) => tops.get(b) ?? 0,
      // (a wind that arrives on its line, round wind, rises into it as the swell does)
      risingInto: (line: number) => track.events.some((e) => e.layer === 'fx' && (rising.has(e.voice) && !e.p.arrive
        ? e.t < line * barSeconds && e.t + Number(e.p.dur ?? 0) >= (line - 0.5) * barSeconds
        : (e.voice === 'swell' || (rising.has(e.voice) && !!e.p.arrive)) && Math.abs(e.t - line * barSeconds) < 0.05)),
      gestureInto: (line: number) => (track.moments ?? []).find((m) => ['fill', 'drop-out', 'turn', 'bass-out'].includes(m.kind) && m.from >= line - 1 && m.from < line)?.label ?? null,
      sweepEnd: (b: number) => Math.max(b, ...(ruled ?? []).filter((m) => m.laid && m.bar === b).map((m) => m.bar + m.bars)),
      lid: lidChoice, on: hatTheme ? topsOn : { lid: false, stepOut: false, air: false, secondDrop: false } };
    const moves = kickLayer && kicks.size ? topsMovesOf(tops$) : [];
    const curves = topsCurves(moves, tops$);
    // the width (T22, T24): the events' pans and ears, after every die; T22's side shelves on the bus
    const sixteenthLayers = new Set(LANES.filter((l) => l.role === 'sixteenth').map((l) => layerOf(voiceOf(l))));
    const widthBirds = { tide: bias.spell.tide, zephyr: bias.spell.zephyr };
    // the air as the track's character (T32): the hats' lid moved per theme (the room's own corner, which the ladder and
    // the kit hats both read); its trim, and T22's for the wider air, on the top lanes' notes
    let character: Character | undefined;
    const H = (track.paramOverrides as { hats?: { lidHz?: number } } | undefined)?.hats;
    if (widthOn.character && H && typeof H.lidHz === 'number') {
      character = characterOf(seed, widthBirds);
      H.lidHz = +(H.lidHz * character.lidMul).toFixed(1);
    }
    const gainDb = (character?.trimDb ?? 0) + (widthOn.centre && hatTheme ? centreTrimDb(widthBirds) : 0);
    const widthRead = widthOn.centre || widthOn.form || gainDb
      ? widthEvents(track.events as Parameters<typeof widthEvents>[0], { sections: arrangement.sections, birds: widthBirds, seed, hatLayers: offbeatLayers, sixteenthLayers, on: widthOn, gainDb })
      : undefined;
    const width = widthRead ? widthLinesOf(widthBirds, widthRead.steps, barSeconds, { ...widthOn, hats: hatTheme }) : null;
    if (moves.length || width) track.automation = { ...track.automation, tops: { layers: [...topLayers].filter((l) => track.events.some((e) => e.layer === l)),
      ...(curves ?? { lp: null, shelf: null, gate: null }), moves, width, ...(widthRead ? { widthRead } : {}), ...(character ? { character } : {}) } };
    if (lidChoice && track.moments) {
      const lid = moves.find((m) => m.kind === 'lid' && m.laid);
      if (lid) track.moments = [...track.moments, { kind: 'filtered' as const, from: lid.from, to: lid.line, by: 'house' as const,
        label: `the lid ${lid.from}-${lid.line - 1}: the top held under a low-pass, open on ${lid.line}` }].sort((a, b) => a.from - b.from);
    }
  }

  // **Big beat: the whole form at the place** (round bigbeat pass 2, `src/big-beat.ts`, `recipes/arrangement/big-beat.json`):
  // where the kit is broken and drawn forward (Spark at the kit's edge or over) at the breaks' pace (the file's window;
  // the house's four-floor kit and the slow, laid-back broken kits take none), the benchmark's techniques drawn by the
  // birds over the plan as it stands (the kit before the bass, the seams, the layers on the lines, the stop, the lidded
  // break, the half drop, the struck bass, the outro's mirror, the drums above the riff), each hit a copy of one the bar
  // plays. Last of all: the small things, the pulse and the tops' moves above are the plan's own, and the form re-lays
  // only the bars it names.
  if (HELD_LEADS) Object.assign(track, { heldLeads: true, heldLanes: [...HELD_LANES].sort() });
  if (KIT_CARVE) Object.assign(track, { kitCarve: true });
  if (placesOn && !request.treatment && bigBeatFits(!!breakRow, bpm, bias.spell.spark))
    bigBeatForm(track, { seed, spark: bias.spell.spark, scaleName: track.key?.scaleName ?? null, recipeId: recipe?.id ?? null, period: drumPeriod(recipe) });
  // **The kit in front plays a sampled break** (round breaks-kit, `src/break-kit.ts`, `recipes/arrangement/break-kit.json`):
  // the kick, the hats and the backbeat fitted to the big beat benchmark, at its balance, through the break's bus (the
  // grit, the pump, the room); after the form, so every hit it laid plays the break's sound. The form's gate (a broken
  // kit drawn forward at 100-150 BPM), not the top form's 88-116: the benchmark itself runs at 136
  // **Root as one scale past the house** (rounds root-scale and root-scale-default, `src/root-scale.ts`,
  // `recipes/arrangement/root-scale.json`): the clean sub, the drive and the overdrive as rungs of character at one
  // level, on every theme with drums. The kit pass plays the kit as at the house and reads no Root, so one mechanism
  // reads Root past the house.
  const rootLift = (root: number = PLAYED.root): number => {
    const atHouse = { ...PLAYED, root: HOUSE.root } as typeof PLAYED, at = { ...PLAYED, root } as typeof PLAYED;
    return (ensembleBlock ? ensembleRoot(ensembleBlock, root) - ensembleRoot(ensembleBlock, HOUSE.root) : 0)
      + (drumLeans ? leanShift(drumLeans, 'subDb', at) - leanShift(drumLeans, 'subDb', atHouse) : 0)
      + (eqPlaced && eqLeans ? leanShift(eqLeans, 'lowShelfDb', at) - leanShift(eqLeans, 'lowShelfDb', atHouse) : 0);
  };
  // **Root's lean on the low end, under the house** (round root-level): what the line's lift and the master's low shelf
  // stand at against the house's own Root, beside the plan, for the level the trim gives back (`src/root-lean.ts`,
  // after the trim, which reads neither); nothing at or over the house's Root
  if (PLAYED.root < HOUSE.root) {
    const atHouse = { ...PLAYED, root: HOUSE.root } as typeof PLAYED;
    const subDb = drumLeans ? leanShift(drumLeans, 'subDb', PLAYED) - leanShift(drumLeans, 'subDb', atHouse) : 0;
    const shelfDb = eqPlaced && eqLeans ? leanShift(eqLeans, 'lowShelfDb', PLAYED) - leanShift(eqLeans, 'lowShelfDb', atHouse) : 0;
    if (subDb < 0 || shelfDb < 0) Object.assign(track, { rootLean: { subDb: +Math.min(0, subDb).toFixed(3), shelfDb: +Math.min(0, shelfDb).toFixed(3) } });
  }
  if (placesOn && !request.treatment && bigBeatFits(!!breakRow, bpm, bias.spell.spark))
    breakKit(track, (from, to) => offShift(style, roomLevels, from, to), { spell: PLAYED });
  // (round bigbeat-grit-voices) the place's own voices on the finished plan: the riff on its root, the letters' levels, the
  // birds' edge and light, the bass and the seam gesture; after the kit pass (its bass, its balance), before Root's scale
  // (which reads the bass that plays)
  if (OWN && !request.treatment) ownVoicesPass(track, OWN, 60 / bpm, (t) => TIMBRES[t]);
  // (round eli-build-filter) the form's openings on the melodic bus laid inside the band the bus's voices have, read off
  // the finished plan's voices (`fitOpeningsToCast`, src/sweep.ts): a place's voices with their top baked in move with a
  // breakdown's opening and a build's as the house's do; a bus a voice with no measured top plays on is left as written
  {
    const fitted = fitOpeningsToCast({ moves: sweepMoves, macro: track.automation.macroFilter, arrangement, events: track.events,
      lanes: LANES, barSeconds, bars, seamFloor: style.set.seamFloor });
    if (fitted.fits.length) track.automation = { ...track.automation, sweep: sweepCurves(fitted.moves, barSeconds) };
  }
  // **The resonant line's own grammar** (round techno-acid-line, `src/acid-line.ts`): where the nearest bass row names a
  // line, the lane's bars written again as that line (an acid line: sixteenths with rests, accents, slides, an octave,
  // the filter's hand across the section), only inside the bars the lane plays; before Root's scale, which reads the bass
  // An ensemble whose roles hold the bass keeps its own line (its salt: the mined body-and-distance plays here at
  // 98-112 BPM, its bass syncopated and never meeting the pulse; the plain sub's draw is the lane's own voice, so the
  // swap's admission does not stand in the way as it does for the acid line's)
  const ensembleBass = !!ensembleBlock && Object.values(ensembleBlock.roles ?? {}).some((r) => 'layer' in r && r.layer === 'bass');
  if (placesOn && !request.treatment && !ensembleBass && bassPlaced?.line === 'acid-line' && SOUNDS[bassPlaced.sound])
    acidLine(track, { seed, voice: SOUNDS[bassPlaced.sound]!, birds: bias.spell });
  // ...and the plain sub's struck lines where the row's draw names one (round techno-bass-variety, `src/bass-lines.ts`)
  if (placesOn && !request.treatment && !ensembleBass && bassPlaced?.line && SUB_LINES.includes(bassPlaced.line) && SOUNDS[bassPlaced.sound])
    subLine(track, { seed, line: bassPlaced.line, voice: SOUNDS[bassPlaced.sound]!, birds: bias.spell });
  // **A voice a later pass brought in is seasoned as the rest are** (round review-birds, `seasonLate`): the break's kit
  // and bass, the place's own voices, a line written again; before Root's scale, which reads the bass that plays and
  // its body (`massSpec`, `knobsAt`: the tables with the late voices in them)
  SEASONED.set(track, new Set(Object.keys(knobTables)));
  seasonLate(track, bias, bassLane);
  for (const [v, k] of Object.entries(tablesOf(style, track.events))) knobTables[v] ??= k;
  if (placesOn && !request.treatment)
    rootScale(track, { spell: PLAYED, seed, drumsOn: !!DERIVED?.drumsOn, rootLiftAt: rootLift, shift: (from, to) => offShift(style, roomLevels, from, to),
      massSpec: (v) => knobTables[v]?.mass,
      knobsAt: (root) => seasoningOf(style, biasFor({ ...PLAYED, root }, style), knobTables, bassLane, placeBpm) });

  heldAgain();
  bareStrikes(track, resolveSettings({ base: style.base, room: track.paramOverrides }), beat);
  BASS_LANE.set(track, bassLane);
  PLACE_READS.set(track, placeTrace);
  return track;
}

export default generate;
