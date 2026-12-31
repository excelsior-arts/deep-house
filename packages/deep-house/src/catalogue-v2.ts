// house-v2's candidate lists: the kitchen wired to the dice, and open.
//
// Rounds K5a and K5b of PLAN-KITCHEN. `src/catalogue.ts` is house-v1's, frozen:
// seven lead timbres, two pad partners, five stab partners, two rooms and the
// mined mask tables, which is the catalogue the cookbook review called *three
// ingredients*. This file is the same shape with the whole kitchen in it —
// fifty-two voices and twenty-six effects.
//
// **K5a wired every one of them at weight nought and K5b opens them**, which is
// the first deliberate move of the golden and is why house-v2's digests are no
// longer house-v1's. house-v1's own lists are untouched, entry for entry and
// weight for weight, and stand at the **head** of every list below: the
// record's own instruments keep exactly the weight the reference sets measured
// them at, and what the kitchen adds is added behind them.
//
// Appended, and never interleaved, for a reason that survives the opening:
// `Rng.pickWeighted` drops a zero-weight entry *before* it draws, proved
// bit-identical to `pick` on every boundary value in round A, and `Rng.weighted`
// can only ever return an entry of weight nought at the **head** of its ladder,
// because `r` is strictly under the total and the last positive entry always
// catches it. So an entry the ceiling drops back to nought is not in the
// running, is not counted in any denominator, and cannot catch a boundary,
// wherever else in the list it stands.
//
// ## Where the membership comes from
//
// **From the descriptors and from nowhere else.** A voice enters every list
// whose role it declares (`descriptor.roles`, the closed vocabulary in
// `packages/engine/src/voices/descriptor.ts`), and a harmonic timbre enters the
// lead, pad-partner and stab-partner lists by the role the voice that makes it
// declares. Nothing below is a hand-written list of instruments except the
// **incumbents** — the voices the record already plays in each lane, which have
// to be named because "what v1 plays" is a fact about the record and not a
// property any descriptor states.
//
// ## Where the weights come from (K5b)
//
// Eugene's kitchen review of 09-18 (`notes/reviews/kitchen.json`, 48 of 74
// answered) said *identity* yes to everything, *artefacts* clean to everything
// but the ladder, and mostly skipped placement — "it was a guess, I'm not that
// pro". So K5b could not be filled from his fit answers, and it is filled **by
// rule** instead, with his ear on three reference seeds as the gate. The rule,
// once, and `OPENING_SHARE`, `FLAGGED` and `admit` below are it as data:
//
//   1. **Membership** by role and family, off the descriptors (above).
//   2. **The opening weight**: a new voice opens at **one third of the mean
//      weight of the entries its list already has**, a new treatment at **half
//      the mean of the rota**. A third keeps the record's own instruments the
//      likely draw — house-v2 is recognisably house with more to choose
//      between, not a different record — and a half is a rota that is a rota:
//      a treatment is heard for eight or sixteen bars and a new one wants to
//      turn up often enough to be judged.
//   3. **Exclusions**: anything in `FLAGGED` opens at nought whatever the rule
//      says, with the reason and the date beside it.
//   4. **The ceiling** last, and it is where the round actually bites. See
//      `admit` below: the cast is free and the chain is not.
//
// Every entry below therefore carries what happened to it. An incumbent is
// `{ v, w }` and nothing else. A newcomer the rule opened is `{ v, w, opened }`,
// where `opened` is the number rule 2 made and `w` is what the dice read — the
// same number, until something takes it away. A newcomer something took it away
// from is `{ v, w: 0, opened, dropped }`, and `dropped` says which rule did it,
// why, and what it costs, so a weight of nought is never a silence.

import { REGISTRY } from '@deep-house/engine/voices';
import type { Descriptor, VoiceRole } from '@deep-house/engine/voices';
import { REGISTRY as EFFECTS, costOf } from '@deep-house/engine/effects';
import { STAGE_HARMONIC } from './performance.ts';
import {
  ROOMS, VOICING_STYLES, FX_PALETTES, DENSITY_LABEL, MASK_TABLES, SIXTEENTH_MASKS, candidateLists,
} from './catalogue.ts';
import type { CatalogueLists, MaskRow } from './catalogue.ts';
import type { BreakRow } from './patterns.ts';
import type { Weighted, CandidateList } from '@deep-house/engine/style';
import type { LayerRow, LayerTable } from './spell.ts';

export { ROOMS, VOICING_STYLES, FX_PALETTES, DENSITY_LABEL, MASK_TABLES, SIXTEENTH_MASKS };

/** Which rule took a weight away, why, and what it costs where it is a price. */
export interface Dropped {
  by: string;
  why: string;
  units?: number;
}

/**
 * One entry of a widened list.
 *
 * `w` is what the dice read and is the only field any die looks at. `opened` is
 * what rule 2 made of this newcomer, and it stays on the row after the weight
 * has been taken away so the arithmetic can be read back. `dropped` is the rule
 * that took it away and what it costs. An incumbent carries neither: it is not
 * a newcomer and rule 2 has nothing to say about it.
 */
export interface Entry {
  v: string;
  w: number;
  opened?: number;
  dropped?: Readonly<Dropped>;
}

// --- the rule, as numbers ----------------------------------------------------

/**
 * Rule 2. A new voice opens at a third of the mean weight its list already
 * carries; a new treatment at half the mean of the rota. Both are stated here
 * and read by `openingWeight` below, so the two places the rule is written are
 * this constant and the sentence over it.
 */
export const OPENING_SHARE = { voice: 1 / 3, treatment: 1 / 2 };

/**
 * Rule 3. What an ear has ruled out, with the reason. A row here opens at
 * nought however good the arithmetic looks, and it leaves when the fault named
 * is found and fixed — which is a commit that deletes a line from this list and
 * says why.
 *
 * It stood empty from K5b to the music review of 09-19: the kitchen review of
 * 09-18 produced exactly one exclusion — `ladder`, the only *bad* in
 * seventy-four auditions — and `bb83f04` found what it was (an asymmetric
 * shaping curve leaving -23 dBFS of DC riding the envelope), so the ladder
 * took the rule's own weight with a remark against it. The six percussion reservations are the
 * other kind of exclusion, `reserved` rather than *bad*: instruments with
 * nothing wrong in them that this record's percussion lanes are not the place
 * for, on his ear and on a measurement, kept for the strategy that is. Five
 * landed with the music review of 09-19 and the sixth, the woodblock, with
 * Eugene's listen of the morning after it.
 */
export const FLAGGED: ReadonlyArray<{ id: string; kind: string; why: string; since: string }> = Object.freeze([
  // The focus-companion review, 09-21: this sound returned in the incoming
  // theme of seed 543831854 after a pleasing first-theme excerpt. Each chord
  // note schedules its own fast internal chord cycle. Reserve the voice in
  // every v2 harmonic selection path, not only in the reference recipe.
  //
  // **The electric piano, retired 09-22 and restored the same day.** The
  // composer fix round put `ep` here (`02c457d`) to delete the sampler's one
  // condition on a timbre's name, reading the focus review's rejection of its
  // short stab as a retirement. Eugene, after listening: "the electric piano
  // is a good sound and I didn't intend to retire it"; what he had asked to be
  // removed was the accordion-like fast riff, and that was this pad (below;
  // the round note of 09-22 on the electric piano). So `ep` is off the list and back
  // at the record's own weight on the lead and stab lists; the ringing keys
  // stay an ordinary figure variant beside it.
  { id: 'grainPad', kind: 'reserved', since: '2026-09-21',
    why: 'the recurring accordion-like sound rejected in the listening pilot and the following theme: each sustained chord note cycles [0, 7, 12, 3, 19] at 35 ms intervals, introducing rapid internal pitch movement into the focus companion; reserved from the v2 palette until its musical use is separately reviewed' },
  // **The music review of 09-19: the metal on the record's percussion lanes,
  // reserved for a breaks recipe.** Eugene heard the kitchen's hats as
  // "very metallic", "out of balance", "too pronounced" on six of thirteen
  // cards (`notes/reviews/k6.json`, `mined.json`), and every candidate of the
  // four lanes was then rendered alone on its lane against the incumbent on
  // the record's own figure (`tools/imprint/lane-trim.ts`,
  // `styles/deep-house-v2-lane-trims.json`). A level can be trimmed and is,
  // below; a spectrum cannot, and these five are the ones whose character and
  // not their level is what he named. They stay registered, measured and
  // reachable by a strategy that wants them — a breaks recipe is where a ride
  // and a sizzle belong (PLAN-DAY steps 2 and 4) — and leave this list the day
  // one names them. **A woodblock is the same kind of instrument on the same
  // kind of lane**, and it joined them on 09-20; its row is at the end.
  { id: 'ride', kind: 'reserved', since: '2026-09-19',
    why: 'on the closed offbeat lane 13.9 dB louder than the record\'s closed hat on the same figure, and his "hi-hat or cymbals out of balance" (92970) and "out of balance and style" (47814) were both a ride on that lane; a ride is a breaks and techno colour and not this record\'s offbeat' },
  { id: 'hatSizzle', kind: 'reserved', since: '2026-09-19',
    why: 'on the closed offbeat lane 4.6 dB louder than the record\'s closed hat and 13.9 dB more 4-12 kHz over 400 Hz-2 kHz (19.6 dB on the open lane); his "very metallic sound hi-hat" (21323) was this voice on that lane, and the outside review\'s +7.7 dB high/mid on the same seed is the same hat' },
  { id: 'tambourine', kind: 'reserved', since: '2026-09-19',
    why: 'on the sixteenth lane level with the shaker and 11.4 dB brighter above 4 kHz: metal jingles on the record\'s shaker figure, the same character his three hat notes name' },
  { id: 'cowbell', kind: 'reserved', since: '2026-09-19',
    why: 'his "some touch-up sounds out of stylistic coherence, I guess the cowbell, just too noticeable" (67#1); measured 1.9 dB under the shaker and dark, so it is the pitched bell on a sixteenth lane and not its level' },
  { id: 'crash', kind: 'reserved', since: '2026-09-19',
    why: 'a cymbal on the section glue, on the card whose note was "hi-hat or cymbals" (92970: the crash on the impact); the glue lanes fire at a boundary and are not measured by the lane trim, so it is reserved on his ear alone until they are' },
  // **The woodblock, reserved 09-20 and released 09-22.** On the morning of
  // 09-20 he named one fault on three sessions — "a faint repetitive click
  // like knocking an empty plastic box", "probably a woodblock — tune it to
  // fit the mix ... now it reads as a clip (bug) rather than a feature" — and
  // it was reserved here on the measurement in `shape` of
  // `styles/deep-house-v2-lane-trims.json`: a tuned mid resonator (88.9-89.7 %
  // in 400 Hz-2 kHz, 49.1-56.8 % in the 1250 Hz band alone, the lane's highest
  // crest) given a +6.1 dB LUFS-matched trim on a lane whose part is air.
  //
  // On 09-22 Eugene rolled that reservation back: he had asked for more
  // percussion, and the percussion development's palette had already
  // re-admitted it at a third of the shaker. "If I hear it out of line we
  // correct its sound, not remove it as a class." So it is off this list, the
  // list is binding again (a side table may not draw a flagged id, which
  // `rhythmDevelopmentProblems` now refuses), and it opens on the sixteenth
  // lane at rule 2's weight with its measured trim. The measurement stays in
  // `tools/check.ts` as the brief for correcting its sound.
]);

const FLAGGED_IDS = new Set<string>(FLAGGED.map((f) => String(f.id)));

/**
 * **What is registered and admitted by no part yet** — round KV1 of the
 * kitchen (2026-09-27): voices and treatments for the middle and the top of
 * the record. The kitchen builds the voice or the treatment, registers it and
 * measures it; the composer admits it where a part asks for that sound. Until
 * one does, it stands here: a voice here is **left out** of every list the
 * registry would otherwise widen it into (at nought it would still be a
 * timbre the lists name, and a named timbre is read by the ring's words, the
 * loudness fit and the recipes' class windows — MEASURED: the shimmer at
 * nought in the lead lists moved 21323 theme 2's trim), and a treatment here
 * (named `fx:<id>`) is on no row of the rota, for the same reason one step
 * further out (`TREATMENT_ROTA` says it). Not flagged —
 * nothing is wrong with it, and a side table may draw it, which `FLAGGED`
 * forbids — only not the house's.
 *
 * It is a list by name for the reason `INCUMBENTS` is: *which* instruments the
 * house does not play is a fact about the record and not a property any
 * descriptor states. An entry leaves it in the commit that admits it, and that
 * commit is a re-bless of house-v2 and says so.
 */
export const AWAITING: ReadonlyArray<{ id: string; since: string; for: string }> = Object.freeze([
  { id: 'organStab', since: '2026-09-27', for: 'a struck organ: drawbars, a key click and a short stab' },
  { id: 'fx:drive', since: '2026-09-27', for: 'a soft clip on a bus, the drums first, with input and output trims and a tone' },
  { id: 'fx:lofi', since: '2026-09-27', for: 'a worn-tape treatment: a low-pass and a wandering head' },
  // Round B1: a bus insert the places ask for (`BASS_DRIVE`, written into a
  // theme's settings), never a rota draw -- the rota treats the harmonic
  // lanes, and the sub never takes a treatment. Here so the rota stays the
  // thirty-two rows it is.
  { id: 'fx:bassDrive', since: '2026-10-02', for: 'a driven copy of the bass summed under the clean one, on the bass bus where a place asks' },
  // Round LIQUID-KEYS: ten soft keyboards for a backdrop and a haze to layer
  // under one, his to pick on the keys lab page (notes/archive/2026-10-liquid/liquid-keys.md);
  // a part admits the picks in a later round.
  { id: 'pianoWorn', since: '2026-10-10', for: 'a worn small piano for a tape treatment' },
  { id: 'malletSoft', since: '2026-10-10', for: 'a soft-mallet vibraphone to layer with a keyboard' },
  { id: 'padHaze', since: '2026-10-10', for: 'a dark haze to layer under a keyboard' },
  // Its second round (10-10): eight more, the same way.
  { id: 'pianoCassette', since: '2026-10-10', for: 'an upright for a cassette treatment' },
  { id: 'pianoElectric', since: '2026-10-10', for: 'an electric grand with a pickup zing' },
  { id: 'keysReedAmp', since: '2026-10-10', for: 'a mellow reed electric piano for a small amplifier' },
  { id: 'fmSineLayer', since: '2026-10-10', for: 'a near-pure sine to double a piano' },
  // dark-fronts (11-03): the front voices sketched for the dark, bass-heavy places, his to pick; played only by the
  // private tier's sketch (`src/front-sketch.ts`, `front=`), so no list draws them and no seed moves
  { id: 'neuroStab', since: '2026-11-03', for: 'an FM neuro stab: a short driven growl through moving formants and a comb, answering the bass' },
  { id: 'formantCall', since: '2026-11-03', for: 'a low formant call: a held growl opening o to a, falling off its end' },
  { id: 'crushPluck', since: '2026-11-03', for: 'a crushed metal pluck: inharmonic partials, a noisy strike, held at 7 kHz and five bits' },
  { id: 'bellDark', since: '2026-11-03', for: 'a dark FM bell under a 1.7 kHz lid, ringing long: the reverb throw' },
  { id: 'sawStabDark', since: '2026-11-03', for: 'a dark detuned noise-saw stab with a falling filter, crushed and driven, no octave' },
  // its eighth pass (11-04): the marimba ground by the birds, played where the dark fronts' rule colours an accent
  { id: 'marimbaGrit', since: '2026-11-04', for: 'the marimba ground: wooden partials computed once a pitch, crushed, taped and smeared by the note' },
  // round bigbeat-voices (11-06): the broken places' own voices, fitted to the big beat records' parts, his to pick
  { id: 'sawBrass', since: '2026-11-06', for: 'a bright brassy saw lead peaking near 2 kHz' },
  { id: 'callSlide', since: '2026-11-06', for: 'a high near-pure call that slides in and falls off' },
  { id: 'callSlidePure', since: '2026-11-06', for: 'the sliding call, purer' },
  { id: 'callSlideRaw', since: '2026-11-06', for: 'the sliding call, brighter and rawer' },
  { id: 'callSlideTremble', since: '2026-11-06', for: 'the sliding call, trembling' },
  { id: 'bassPulseZap', since: '2026-11-06', for: 'the buzzing pulse bass, a resonant zap on each strike' },
  { id: 'bassPulseZapDark', since: '2026-11-06', for: 'the zapping pulse bass, darker' },
  { id: 'bassPulseZapHard', since: '2026-11-06', for: 'the zapping pulse bass, brighter, a harder zap' },
  { id: 'bassPulseZapWide', since: '2026-11-06', for: 'the zapping pulse bass, its width moving' },
  { id: 'stabGate', since: '2026-11-06', for: 'a gated band stab: a low saw stack cut to sixteenths, its band dark or bright by the note' },
  { id: 'stabGateBright', since: '2026-11-06', for: 'the gated band stab, its bright band' },
  { id: 'stabGateRaw', since: '2026-11-06', for: 'the gated band stab, dark and raw' },
  { id: 'stabGateRawBright', since: '2026-11-06', for: 'the gated band stab, bright and raw' },
  { id: 'stabGateSweep', since: '2026-11-06', for: 'the gated band stab, its band falling on each stab' },
  { id: 'brassBend', since: '2026-11-06', for: 'a bending FM brass lead, loudest at 1.7-2.4 kHz' },
  { id: 'brassBendRaw', since: '2026-11-06', for: 'the bending brass, brighter and rawer' },
  { id: 'brassBendSoft', since: '2026-11-06', for: 'the bending brass, darker and softer' },
].map((e) => Object.freeze(e)));

/**
 * **What a place admits and no list does** — round GA6 (2026-09-27): the
 * kitchen's voices that left `AWAITING` because a place table names them
 * (`style.places`, `src/styles/deep-house-places.ts`): the bass lane's three
 * sounds and the held and struck layers' three, each a swap on a lane that
 * already plays a voice as dear. Admitted, so a place may play them; still kept
 * out of every list the registry widens, for `AWAITING`'s own measured reason —
 * a timbre a list names is read at any weight, and a list widened by rule 2
 * would open them at the house's own birds.
 */
export const BY_PLACE: ReadonlyArray<{ id: string; since: string; for: string }> = Object.freeze([
  { id: 'reeseBass', since: '2026-09-27', for: 'the bass at a fast broken beat, rolling in the mid-range' },
  { id: 'reeseDriven', since: '2026-09-27', for: 'the bass at a broken beat at a driving tempo, a denser riff' },
  { id: 'line303', since: '2026-09-27', for: 'the bass at a driving four, a resonant swept line' },
  { id: 'shimmerPad', since: '2026-09-27', for: 'the held layer where the pulse floats, octaves climbing above 2 kHz' },
  { id: 'supersawLead', since: '2026-09-27', for: 'the held layer at the high four, wide and opening as it holds' },
  { id: 'organStab', since: '2026-09-27', for: 'the struck layer at the bright four, drawbars and a key click' },
  { id: 'reeseDeep', since: '2026-10-02', for: 'the bass at a fast broken beat with the weight up, a sine under the roll (round DNB-1)' },
  { id: 'kickTight', since: '2026-10-02', for: 'the kick at a fast broken beat, short so the sub owns the low band after the hit (round DNB-2)' },
  { id: 'snareDry', since: '2026-10-02', for: 'the snare at a fast broken beat, dry: half the decay and a quarter of the room (round DNB-2)' },
  { id: 'kickPunchHigh', since: '2026-10-05', for: 'the kick at a fast broken beat, its punch at 100 Hz over the line\'s sub (round DNB-7)' },
  { id: 'snareGhost', since: '2026-10-06', for: 'the ghost before the soft backbeat at a fast broken beat (hands-on)' },
  { id: 'snareCrack', since: '2026-10-05', for: 'the snare at a fast broken beat, its crack over a shell at 400 Hz (round DNB-7)' },
  { id: 'hatShut', since: '2026-10-05', for: 'the closed hat at a fast broken beat, noise more than metal (round DNB-4)' },
  { id: 'hatSoft', since: '2026-10-06', for: 'the soft closed hat of the liquid kit, its own row so the house keeps its tight hat' },
  // trance-1 (10-28): the hook's voice, played by the hook table (`src/hook.ts`, `StylePlaces.hook`) and by no list
  { id: 'supersawGrit', since: '2026-10-28', for: 'the hook at the trance corner and the house\'s leak: a struck, gritty supersaw chopping chords (the gallop and the gated chords)' },
  // trance-drawn (11-04): the smooth supersaw, the trance corner's peak voice, played by its techniques (`src/trance-drawn.ts`) and by no list
  { id: 'supersawSmooth', since: '2026-11-04', for: 'the peak of a trance-corner track: a held wall of nine drifting saws, the fizz rolled off' },
  // trance-bass (11-12): the trance corner's own bass, played by its bass row's draws (`BASS_SOUND`, `src/bass-lines.ts`) and by no list
  { id: 'bassSawStruck', since: '2026-11-12', for: 'the bass at the trance corner: a struck saw thrown open on each note and falling over an eighth, a sine under it' },
  { id: 'kickKnock', since: '2026-10-04', for: 'the kick at the deep half-time place, a punch over the bass line rather than the sub under it (round DUB-1)' },
  { id: 'reeseWobble', since: '2026-10-04', for: 'the bass at the deep half-time place, a sine carrying the low end under saws swept on the grid (round DUB-1)' },
  { id: 'reeseSub', since: '2026-10-05', for: 'the line at a fast broken beat, a sine that glides and wobbles on the eighths under a faint swept pair of saws (round DNB-5)' },
  // liquid-space round 1: the warm pianos and electric pianos of the keys lab, the sparse keys part's tones at the
  // fast broken places (`KEYS`, `recipes/keys/draw.json`), each the voice of a tone row
  { id: 'pianoClose', since: '2026-10-11', for: 'an intimate close soft grand: the sparse keys at a fast broken beat, and the house piano where the birds stand close and dry (the piano pool)' },
  { id: 'pianoConcert', since: '2026-10-11', for: 'a warm concert grand to sit far back: the sparse keys at a fast broken beat, and the house piano where the birds stand wide and far (the piano pool)' },
  { id: 'fmEpSoft', since: '2026-10-11', for: 'the sparse keys at a fast broken beat: a two-operator electric piano played soft' },
  { id: 'fmEpGlass', since: '2026-10-11', for: 'the sparse keys at a fast broken beat: a glassy electric piano with a high tine' },
  { id: 'pianoFelt', since: '2026-10-11', for: 'a felt-damped grand: the sparse keys at a fast broken beat, and the house piano where the air is dark (the piano pool)' },
  { id: 'keysSuitcase', since: '2026-10-11', for: 'the sparse keys at a fast broken beat: a tine electric piano with a stereo tremolo' },
  { id: 'keysTineDark', since: '2026-10-11', for: 'the sparse keys at a fast broken beat: a darker tine electric piano with a soft bark' },
  // liquid-keys-2 (10-29, his word: "all liquid dnb tracks now very similar"): four more of the lab's keyboards the
  // sparse keys draw at lower weights, his to trim
  { id: 'pianoUpright', since: '2026-10-29', for: 'a dark upright, a quick first fall and two strings beating: the sparse keys at a fast broken beat, and the house piano where the birds stand close or the bass thin (the piano pool)' },
  { id: 'pianoMute', since: '2026-10-29', for: 'an upright with its practice felt down, a soft thud and short dark notes: the sparse keys at a fast broken beat, and the house piano where the birds stand close and the air dark (the piano pool)' },
  { id: 'keysReed', since: '2026-10-29', for: 'the sparse keys at a fast broken beat: a reed electric piano with an amplifier tremolo' },
  { id: 'pianoMellow', since: '2026-10-29', for: 'a mellow bright grand, clear and never glassy: the sparse keys at a fast broken beat' },
  { id: 'airBed', since: '2026-10-11', for: 'the dark air the fast places lay under their exposed passages, their surface row (liquid-space)' },
  // liquid-ambient (10-11): the weather family the fast places draw one identity of a track (`recipes/ambient/weather.json`)
  { id: 'weatherWind', since: '2026-10-11', for: 'the moving wind the fast places lay in weather spans, its level and centre walked (liquid-ambient)' },
  { id: 'weatherUpperAir', since: '2026-10-11', for: 'the soft upper air the fast places lay in short windows inside a weather span (liquid-ambient)' },
  { id: 'weatherRain', since: '2026-10-11', for: 'the fine rain surface the fast places lay in one or two passages (liquid-ambient)' },
  { id: 'weatherRumble', since: '2026-10-11', for: 'the distant thunder the fast places lay at most twice a track under a dark cloud (liquid-ambient)' },
  // ambient-bells (10-17, PLAN-AMBIENT Phase 1): the conversation's two struck voices of their own (`recipes/ambient/conversation.json`)
  { id: 'bowlStruck', since: '2026-10-17', for: 'the ground of the slow conversation where struck voices talk: a struck singing bowl, rung under the call and the answer (ambient-bells)' },
  { id: 'bellTemple', since: '2026-10-17', for: 'a call of the slow conversation where struck voices talk: a temple bell, beside the FM bell and the vibes (ambient-bells)' },
  // bells-birds (10-18, his ask: Root as the bells' size): the two struck voices the conversation's Root lean opens
  { id: 'bellGreat', since: '2026-10-18', for: 'a call of the slow conversation at full Root: a great temple bell with its slow beating, struck two octaves under the call (bells-birds)' },
  { id: 'bellSmall', since: '2026-10-18', for: 'a call of the slow conversation at thin Root: small bells, high and short (bells-birds)' },
  // ambient-bells (10-17, his ear: "some softer woodblock maybe better"): the conversation's hand, a hint and never a strike
  { id: 'woodblockSoft', since: '2026-10-17', for: 'the hand of the slow conversation where struck voices talk: a round, low woodblock with no click (ambient-bells)' },
  { id: 'frameDrum', since: '2026-10-17', for: 'a frame drum under a muted hand: the journey\'s soft pulse (ambient-psy); out of the bells\' hand since 10-29 (his ear: the woodblock alone fits)' },
  // ambient-bowls (10-27, PLAN-AMBIENT P2b): the rim of the bowls' conversation (`recipes/ambient/conversation.json`), named by its row's `rim`
  { id: 'bowlRim', since: '2026-10-27', for: 'the rim of the bowls\' conversation: a stick drawn round a bowl just struck, so it sings under its own ring (ambient-bowls)' },
  // ambient-om-field (10-31, PLAN-AMBIENT P3a): the held drone at OM (`recipes/ambient/conversation.json`, the row's `drone`)
  { id: 'tanpura', since: '2026-10-31', for: 'the tanpura of the held drone at OM: a string over a jawari bridge, its buzz blooming after each pluck (ambient-om-field)' },
  { id: 'chantOm', since: '2026-10-31', for: 'the chant of the held drone at OM: a wordless baritone syllable opening on a, rounding to o and closing to a hum, with an overtone mode (ambient-om-field)' },
  // ambient-field (10-31, PLAN-AMBIENT P3): the bird far back at FIELD, short glides (`recipes/ambient/conversation.json`, the row's `field.chirp`)
  { id: 'siren', since: '2026-10-31', for: 'the chirp at FIELD: a short glide up or down, far back, in rare bursts (ambient-field)' },
  { id: 'shakerSoft', since: '2026-10-17', for: 'a soft swish of a shaker, not the record\'s hat-bright one (ambient-bells); named by no row since 10-29 (his ear: the woodblock alone fits the bells)' },
  // top-voices-2 (11-02): the quiet top voices his ear took, played by the top's voices (`src/top-voices.ts`) and by no list
  { id: 'chk', since: '2026-11-02', for: 'a lighter backbeat: a 4 kHz chk with a 3.6 kHz ping' },
  { id: 'snap', since: '2026-11-02', for: 'a dry snap near 2.5 kHz, one a bar in a break' },
  { id: 'splash', since: '2026-11-02', for: 'a short spray of bright noise, 6-11 kHz, about 300 ms' },
  { id: 'splashLong', since: '2026-11-02', for: 'the splash, about 600 ms' },
  { id: 'shakeThrow', since: '2026-11-02', for: 'a shaker thrown once, at 7 kHz' },
  { id: 'puff', since: '2026-11-02', for: 'a soft, slow shake at 5.3 kHz in the gaps between the hats' },
  { id: 'crashFar', since: '2026-11-02', for: 'a far crash, darker and longer, for the return of the kick' },
  { id: 'washSoft', since: '2026-11-02', for: 'the splash with a 3 s fall, for the return of the kick' },
  { id: 'clave', since: '2026-11-02', for: 'a clave at 2.8 kHz' },
  { id: 'jingleLight', since: '2026-11-02', for: 'a jingle with the skin off, 7.7-12.7 kHz' },
  { id: 'tickTuned', since: '2026-11-02', for: 'a tuned metal tick near 8 kHz' },
  { id: 'glint', since: '2026-11-02', for: 'the glint of a triangle near 7 kHz' },
  { id: 'tickLone', since: '2026-11-02', for: 'a lone resonant tick at 4-5 kHz' },
  { id: 'ringHigh', since: '2026-11-02', for: 'a far ring of three sines near 7 kHz' },
  // top-voices-2 (11-02): the air above the hats, played by the top's voices (`src/top-voices.ts`) and by no list: the bed
  // (T26b), the held hiss at a break's end (T27c; the row's rising shape, T27a, is held for his word), the arcs (T30c)
  { id: 'airTop', since: '2026-11-02', for: 'an air bed above the hats that comes and goes on the form, ducked on the kick' },
  { id: 'airRise', since: '2026-11-02', for: 'air above 9 kHz held over a break\'s last bars, cut dead on the downbeat' },
  { id: 'airArc', since: '2026-11-02', for: 'arcs of resonant noise for a beatless stretch' },
  // snare-real (11-05): the broken kit's snare, swapped in by rule (`BROKEN_KIT_SOUNDS`), so no list draws it and no seed moves
  // breaks-merge-check (11-09): the bright piano's pluck, swapped in by rule where the kit is in front (`KIT_IN_FRONT_SOUNDS`)
  { id: 'brightPianoBreak', since: '2026-11-09', for: 'the bright piano as a pluck where the kit is in front: no aftersound, its strike as it was before round piano-pool' },
  { id: 'snareBreak', since: '2026-11-05', for: 'the broken kit\'s snare, fitted to the big beat benchmark: a head ringing at 274 Hz, wires as loud as it and bright from the stick, a short room' },
  // bigbeat-sound (11-05): the broken kit's kick and hats fitted to the big beat benchmark
  { id: 'subBreak', since: '2026-11-06', for: 'the bass under a sampled break: a sine and a quiet octave struck each note and held lower, clean and mono' },
  { id: 'kickBreak', since: '2026-11-05', for: 'a kick off a sampled break: a long fall from about 200 Hz to 58, a driven body and a click' },
  { id: 'kickBreakRoot', since: '2026-11-10', for: 'a sampled break\'s kick as Root voices it past the house: one kick whose body moves with Root, a still sub under the punch, then a long squashed fall onto 55 Hz' },
  { id: 'hatBreak', since: '2026-11-05', for: 'a hat off a sampled break: darker and shorter than the loose hat' },
  // breaks-kit (11-06): the broken kit's closed hat, swapped in by rule where the kit is in front (`src/break-kit.ts`)
  { id: 'hatBreakClosed', since: '2026-11-06', for: 'a closed hat off a sampled break: the break hat\'s colour with a short ring' },
  // breaks-drive (11-09): the break hat with the loose hat's ring, the drive sketch's open hat (`drive=`, `src/break-kit.ts`)
  { id: 'hatBreakOpen', since: '2026-11-09', for: 'an open hat off a sampled break: the break hat\'s colour with the loose hat\'s ring' },
  // bigbeat-ensembles (11-06): the buzzing riff family, the struck core's riff (`recipes/ensembles/the-struck-core.json`): its
  // role's own voices, drawn inside the ensemble's zone at the broken driving place and by no list; the birds choose the letter
  { id: 'riffBuzz', since: '2026-11-06', for: 'a buzzing mid-bass riff: close saws under a resonant corner, the fundamental held low, driven after the filter' },
  { id: 'riffGrowl', since: '2026-11-06', for: 'the buzzing riff as an FM buzz through a fixed mouth at 300 Hz and 1.9 kHz, mono' },
  { id: 'riffClav', since: '2026-11-06', for: 'the buzzing riff as a saturated saw pair and narrow pulse with a bell at 1.9 kHz, mono' },
  { id: 'riffBuzzDark', since: '2026-11-06', for: 'the buzzing riff, darker: its corner falling on each note' },
  { id: 'riffBuzzRaw', since: '2026-11-06', for: 'the buzzing riff, rawer: wider, crushed, more breath' },
  // bigbeat-grit-voices (11-11): the broken driving place's own voices (`recipes/arrangement/place-voices.json`, the row its lane-sound
  // entry names; `src/place-voices.ts`), drawn by the birds and by no list: the mined families his ear
  // kept (the pads, the sine organ, the pluck, the warm struck bass), out of AWAITING, and the round's gritty ones (computed bodies)
  { id: 'grainEnsemble', since: '2026-11-06', for: 'a bright held pad: grains of a saw-like tone, one pitch a note, each a little off it' },
  { id: 'grainEnsembleDark', since: '2026-11-06', for: 'the grain ensemble, darker and warmer' },
  { id: 'grainEnsembleWide', since: '2026-11-06', for: 'the grain ensemble, its grains wandering further off the note' },
  { id: 'grainEnsembleSwing', since: '2026-11-06', for: 'the grain ensemble swinging about 25 cents twice a second' },
  { id: 'sawEnsemble', since: '2026-11-06', for: 'a bright held pad as a twelve-saw stack through a four-line ensemble' },
  { id: 'grainAir', since: '2026-11-06', for: 'a bright airy grain pad, loudest high up' },
  { id: 'grainAirWarm', since: '2026-11-06', for: 'the airy grain pad, warmer' },
  { id: 'organSine', since: '2026-11-06', for: 'a held sine organ: near-pure drawbars under a 1 kHz lid' },
  { id: 'organSineBright', since: '2026-11-06', for: 'the sine organ, brighter' },
  { id: 'organRotary', since: '2026-11-06', for: 'a held organ under a low lid, its rotary turning' },
  { id: 'organSineSwell', since: '2026-11-06', for: 'the sine organ, swelling into each chord' },
  { id: 'pluckSine', since: '2026-11-06', for: 'a high near-sine pluck, struck and falling' },
  { id: 'pluckSineBright', since: '2026-11-06', for: 'the high pluck, brighter' },
  { id: 'pluckSineRound', since: '2026-11-06', for: 'the high pluck, rounder and longer' },
  { id: 'pluckString', since: '2026-11-06', for: 'a plucked string, damped, its lower notes rich and its high ones near pure' },
  { id: 'bassWarm', since: '2026-11-06', for: 'a warm struck bass: a saw and a square under a low corner, driven' },
  { id: 'bassWarmDark', since: '2026-11-06', for: 'the warm struck bass, darker' },
  { id: 'bassWarmRaw', since: '2026-11-06', for: 'the warm struck bass, rawer' },
  { id: 'bassWarmMoving', since: '2026-11-06', for: 'the warm struck bass, its corner breathing' },
  { id: 'riffAmp', since: '2026-11-11', for: 'a plucked string driven through an amplifier and a cabinet: the note with its fifth strummed beside it, the pick bright and the body dark, short notes under the palm' },
  { id: 'riffAmpDark', since: '2026-11-11', for: 'the driven string, darker: a duller string under the palm, a smaller cabinet, less gain' },
  { id: 'riffAmpRaw', since: '2026-11-11', for: 'the driven string, rawer: three stages of gain, lopsided, the breath loud in front of them, the body held open' },
  { id: 'riffAmpOpen', since: '2026-11-11', for: 'the driven string, open: a ringing string with its fifth and octave strummed, one stage of gain, a brighter cabinet' },
  { id: 'riffAmpCrush', since: '2026-11-11', for: 'the driven string off a sampler and a worn tape: held at a low rate and eight bits, the tape wandering and hissing' },
  { id: 'bassGrowl', since: '2026-11-11', for: 'a bass that growls on its own: two saws, a pulse, a quiet fifth and a sine under them driven into a resonant low-pass that saturates in its loop, then an amplifier and a bass cabinet; struck over its note and falling onto it' },
  { id: 'bassGrowlDark', since: '2026-11-11', for: 'the growling bass, darker: a lower corner, less resonance and gain, a smaller cabinet' },
  { id: 'bassGrowlRaw', since: '2026-11-11', for: 'the growling bass, rawer: a harder drive into the filter, two stages of gain, a converter over it' },
  { id: 'bassGrowlMoving', since: '2026-11-11', for: 'the growling bass, its corner wobbling on the eighths' },
  { id: 'stabDirt', since: '2026-11-11', for: 'a dirty stab: a saw stack through a mouth, an amplifier and a small cabinet, then a converter at a low rate; one body an octave, the keys between re-pitched as a sampler plays them' },
  { id: 'stabDirtBrass', since: '2026-11-11', for: 'the dirty stab as brass: a narrow pulse blown through a struck, pushed filter and a driven horn band' },
  { id: 'stabDirtCrush', since: '2026-11-11', for: 'the dirty stab, crushed: six bits at a low rate off a hissing tape' },
  { id: 'pluckGround', since: '2026-11-11', for: 'a ground pluck: a dark string that rings long, lightly driven under a band limit; its second body saturated, held at a low rate, rounded and in grains, and every note walks from the plain body into the ground one. No pitch moves' },
  { id: 'pluckGroundDark', since: '2026-11-11', for: 'the ground pluck, darker: a duller string, a lower band, a lower rate' },
  { id: 'pluckGroundWood', since: '2026-11-11', for: 'the ground pluck as struck wood: three wooden partials and a knock, shorter, more of it in grains' },
  { id: 'pluckGroundRaw', since: '2026-11-11', for: 'the ground pluck, rawer: five bits at a low rate off a hot tape, ground from its strike' },
  { id: 'swellGround', since: '2026-11-11', for: 'a ground swell: a tight saw stack and noise, driven under a band limit, swelling in; its ground body takes over across the hold, so a held chord thickens and never sweeps' },
  { id: 'swellGroundDark', since: '2026-11-11', for: 'the ground swell, darker' },
  { id: 'padTapeClean', since: '2026-11-11', for: 'the tape pad, clean: a light tape, no hiss and no converter: the held layer where two lanes of a theme are driven already' },
  { id: 'organAmp', since: '2026-11-11', for: 'a drawbar organ through an amplifier: the wheels leaking, the key clicking into the drive, the cabinet over it and a little tape' },
  { id: 'organAmpDark', since: '2026-11-11', for: 'the amplified organ, darker: the low drawbars, less gain, a low lid' },
  { id: 'organAmpRaw', since: '2026-11-11', for: 'the amplified organ, rawer: two lopsided stages, a converter over it' },
  { id: 'wallAmp', since: '2026-11-11', for: 'a held wall: a saw stack with its fifth and octave, never still, driven hard through an amplifier and a cabinet, looped' },
  { id: 'wallAmpDark', since: '2026-11-11', for: 'the held wall, darker: less gain under a low lid' },
  { id: 'padTape', since: '2026-11-11', for: 'a pad off a worn tape: five drifting saws, wow and flutter, the tape saturating and hissing, a twelve-bit converter' },
  { id: 'padTapeDark', since: '2026-11-11', for: 'the tape pad, darker and hotter' },
  { id: 'padTapeWorn', since: '2026-11-11', for: 'the tape pad, worn: deeper wow, eight bits at a low rate, more hiss' },
  { id: 'scratchHand', since: '2026-11-11', for: 'a scratch: a shouted vowel re-read by a hand going forward and back, driven and sampled' },
  { id: 'washJet', since: '2026-11-11', for: 'a wash: noise over a detuned stack with a resonant band swept down and back up across it' },
].map((e) => Object.freeze(e)));

const AWAITING_IDS = new Set<string>(AWAITING.map((a) => a.id));
/** Kept out of the registry's widened lists: the awaiting, and what only a place admits. */
const UNLISTED_IDS = new Set<string>([...AWAITING_IDS, ...BY_PLACE.map((a) => a.id)]);

/** The awaiting treatments, as the rota would name them: registered and on no row of it. */
export const AWAITING_TREATMENTS: readonly string[] = Object.freeze(AWAITING.map((a) => a.id).filter((id) => id.startsWith('fx:')));

/** Why an entry opens at nought before any arithmetic is done, or null when nothing says so. */
const closedBy = (id: string): Dropped | null => (FLAGGED_IDS.has(id) ? { by: 'rule 3', why: reasonFlagged(id) }
  : AWAITING_IDS.has(id) ? { by: 'awaiting', why: `registered and admitted by no part yet: ${(AWAITING.find((a) => a.id === id) as { for: string }).for}` }
    : null);

/** The mean weight of what a list already holds, which is rule 2's denominator. */
const meanWeight = (entries: readonly { w: number }[]): number =>
  entries.length ? entries.reduce((s, e) => s + e.w, 0) / entries.length : 1;

/**
 * What rule 2 opens one newcomer at, to two decimals, or nought when rule 3
 * has already spoken. Two decimals because a weight is a ratio between entries
 * and nobody is going to argue about the third one.
 */
function openingWeight(id: string, incumbents: readonly { w: number }[], kind: 'voice' | 'treatment'): number {
  if (closedBy(id) || (kind === 'treatment' && closedBy(`fx:${id}`))) return 0;
  return +(meanWeight(incumbents) * OPENING_SHARE[kind]).toFixed(2);
}

/**
 * One list, widened. The incumbents come through at exactly the weight they
 * have — their entries are the same numbers and, for the weighted lists, the
 * same order — and every newcomer is appended at `w: 0` with rule 2's opening
 * weight beside it.
 *
 * Appended, and never interleaved: the order of a list is what the golden
 * digest hashes, and while a zero-weight entry is free wherever it stands,
 * `Rng.weighted` hands the very front of its ladder to a weight of nought. The
 * rule is simpler than the exception, so the kitchen goes on the end.
 * @param dropped rule 4's answer for this newcomer, or null when nothing took
 *   it away
 */
function widen(
  incumbents: readonly { v: string; w: number }[],
  newcomers: readonly string[],
  kind: 'voice' | 'treatment',
  dropped: (id: string) => Dropped | null = () => null
): readonly Entry[] {
  const have = new Set(incumbents.map((e) => e.v));
  // An incumbent the ear has since ruled out keeps its place in the list (the
  // order is what the golden hashes) at nought, with the rule on the row.
  // Rule 2's denominator is still the record's own weights.
  const out: Entry[] = incumbents.map((e) => (FLAGGED_IDS.has(e.v)
    ? { v: e.v, w: 0, dropped: Object.freeze({ by: 'rule 3', why: reasonFlagged(e.v) }) } : { ...e }));
  for (const v of newcomers) {
    if (have.has(v)) continue;
    const opened = openingWeight(v, incumbents, kind);
    const off = opened > 0 ? dropped(v) : closedBy(v) || { by: 'rule 3', why: reasonFlagged(v) };
    out.push(off ? { v, w: 0, opened, dropped: Object.freeze(off) } : { v, w: opened, opened });
  }
  return Object.freeze(out.map((e) => Object.freeze(e)));
}

/** Why rule 3 said no, in the words the flag itself carries. */
const reasonFlagged = (id: string): string =>
  ((FLAGGED.find((f) => f.id === id) || {}) as { why?: string }).why || 'flagged';

// --- what the registry says an instrument can do -----------------------------

/** The voice that makes a timbre: the one whose own table holds it, or its alias. */
const voiceOfTimbre = (t: string): Descriptor | undefined =>
  REGISTRY.find((d) => t in d.timbres) || REGISTRY.find((d) => d.dispatches.includes(t));

/** Every timbre in the registry whose voice declares one of these roles, in registry order. */
function timbresByRole(...roles: VoiceRole[]): string[] {
  const out: string[] = [];
  for (const d of REGISTRY) {
    if (!roles.some((r) => d.roles.includes(r))) continue;
    // An awaiting voice is in no list the registry widens into: at nought it
    // would still be a timbre the lists name, and a named timbre is read by the
    // ring's words, the loudness fit and the recipes' class windows.
    if (UNLISTED_IDS.has(d.name)) continue;
    // The harmonic half only: a drum's "timbre" is the name of a drum and a
    // lead list that could draw a cowbell is a lead list nobody meant.
    if (d.family !== 'keyboard' && d.family !== 'ensemble') continue;
    for (const t of Object.keys(d.timbres)) if (!out.includes(t)) out.push(t);
  }
  return out;
}

/** Every registered voice that declares a role, in registry order. */
const voicesByRole = (role: VoiceRole): string[] =>
  REGISTRY.filter((d) => d.roles.includes(role) && !UNLISTED_IDS.has(d.name)).map((d) => d.name);

// --- the lanes the record already plays --------------------------------------

/**
 * Which voice fills each lane in v1, and so which entries of the lists below
 * are incumbents at weight 1. It is written out because it is a fact about the
 * *record* and not a property of any instrument: a descriptor says a snare can
 * play a backbeat, and only the record can say that the thing playing the
 * backbeat today is the clap.
 *
 * The four are the percussion roles PLAN-KITCHEN §3 names. The kick and the
 * bassline have kitchen alternatives too (`kickLong`, `kickPunch`; `subSoft`,
 * `subTri`, `pluckBass`) and are deliberately not lists yet: a kick is not
 * drawn in this record — every theme has the one — and making it a draw is a
 * composition change of its own rather than a wider list.
 */
const INCUMBENTS = Object.freeze({
  backbeat: ['clap'],
  offbeat: ['hatClosed', 'hatOpen'],
  sixteenth: ['shaker'],
  texture: ['riser', 'sweepDown', 'swell', 'impact'],
} satisfies Partial<Record<VoiceRole, string[]>>);

/** One percussion role's list: the incumbents at 1, the kitchen behind them at 0. */
function roleList(role: keyof typeof INCUMBENTS): readonly Entry[] {
  const incumbents = INCUMBENTS[role].map((v) => ({ v, w: 1 }));
  return widen(incumbents, voicesByRole(role), 'voice');
}

// --- the widened harmonic lists ----------------------------------------------
//
// Named by reference into the style's own table in v1, because the weights
// there are a measurement of the reference sets. They are named by reference
// here too — `LEAD_TIMBRES` below is handed v1's list and widens it — so the
// mined weights stay where their provenance is and this file adds only what the
// kitchen brought.

/** Every timbre a theme's lead may be, whichever role it leads from. */
export const leadTimbresV2 = (v1: readonly Weighted<string>[]): readonly Entry[] =>
  widen(v1, timbresByRole('figure', 'melody', 'sustained'), 'voice');

/**
 * Which of those lead from the sustained role. A **membership test** and not a
 * draw, so there is no weight to put at nought: a timbre in here is one whose
 * lead holds the chord instead of striking it. Appending is free for exactly
 * as long as no new lead timbre can be drawn, which at weight nought is now,
 * and K5b inherits the list rather than a column.
 */
export const sustainedLeadsV2 = (v1: readonly string[]): readonly string[] =>
  Object.freeze([...v1, ...timbresByRole('sustained').filter((t) => !v1.includes(t))]);

/** What may hold under a lead stab. Every sustained timbre the kitchen makes. */
export const padPartnersV2 = (v1: readonly Weighted<string>[]): readonly Entry[] =>
  widen(v1, timbresByRole('sustained'), 'voice');

/** What may strike over a lead pad. Every figure the kitchen makes. */
export const stabPartnersV2 = (v1: readonly Weighted<string>[]): readonly Entry[] =>
  widen(v1, timbresByRole('figure', 'melody'), 'voice');

// --- the drum lanes ----------------------------------------------------------

/** The backbeat: the clap the record plays, and the snares and rims behind it. */
export const BACKBEAT_VOICES = roleList('backbeat');
/** The offbeat: both hats, and the tight, loose, sizzle and ride behind them. */
export const OFFBEAT_VOICES = roleList('offbeat');
/** The sixteenths: the shaker, and the congas, toms and small percussion behind it. */
export const SIXTEENTH_VOICES = roleList('sixteenth');
/** The glue: the four the record uses, and the crash, the vinyl bed and the up-sweep. */
export const TEXTURE_VOICES = roleList('texture');

// --- the rota ----------------------------------------------------------------

/**
 * One entry of the stage's rota, as data rather than as a word.
 *
 * `kind` is round K1 §6's line, which is the one that makes this table
 * possible: **what the desk does is a gesture, what the desk has on it is an
 * effect.** A `gesture` moves parameters that already exist — the voice's own
 * filter, the delay send, the pad's bar off — and costs a strategy nothing it
 * was not already paying. An `effect` is an instance out of
 * `packages/engine/src/effects/`, which costs what its descriptor says it
 * costs, and every one of them is at weight nought here.
 *
 * `over` names what a gesture writes to, so the six the stage runs today can be
 * read against the kitchen they will be built out of.
 */
export interface RotaEntry extends Entry {
  kind: 'gesture' | 'effect';
  over?: string[];
  family?: string;
}

/**
 * The six the stage runs today, at the weight it runs them at — which is **1
 * each**, because `rota()` in `src/performance.ts` draws with
 * `pool[r.int(0, pool.length)]`, a uniform pick over whatever it is allowed.
 * The `over` column is round K1 §6's map, verbatim.
 */
const INCUMBENT_ROTA: readonly RotaEntry[] = ([
  { v: 'hpRise', w: 1, kind: 'gesture', over: ['filter'] },
  { v: 'lpClose', w: 1, kind: 'gesture', over: ['filter'] },
  { v: 'phaser', w: 1, kind: 'gesture', over: ['phaser'] },
  { v: 'breath', w: 1, kind: 'gesture', over: ['filter', 'width'] },
  { v: 'throw', w: 1, kind: 'gesture', over: ['tapeDelay'] },
  { v: 'hole', w: 1, kind: 'gesture', over: [] },
] satisfies RotaEntry[]).map((e) => Object.freeze(e));

// --- rule 4, the ceiling -----------------------------------------------------
//
// Round K5a's own finding, and the one number K5b had to answer: **the chain
// and not the cast is what the ceiling constrains.** Every voice the kitchen
// adds fits in a lane whose dearest candidate the record already pays for, so
// opening all fifty-two of them costs nothing at all; opening all twenty-six
// effect instances costs 64 units built at once or 16 one per treated lane,
// against a ceiling of 220 that the record already sits 5 under.
//
// **The ceiling stays at 220** — Eugene's decision of 09-18, and it is his
// listeners' phones and not an arithmetic preference. What K5b resolves is the
// other half of K5a's question, and it is resolved by stating what the stage
// actually builds rather than by moving the number:
//
//   **At most one treatment instance per treated lane at a time.** The rota
//   draws *one* kind for a segment of eight or sixteen bars, per lane, which is
//   what `rota()` in `src/performance.ts` has done since v1 — so the worst case
//   is not twenty-six instances standing up together, it is the **dearest
//   admitted instance, on each treated lane**. There are two treated lanes, the
//   pad and the keys, and `STAGE_HARMONIC` is where that is said.
//
// Then the newcomers are admitted in order of the weight rule 2 opened them at,
// dearest-dropped first where that ties — which it does, because rule 2 opens
// every treatment at the same half — until the worst case fits. That is the
// whole of rule 4, and what it lets through is decided by arithmetic below and
// not by a list anybody typed.
//
// What it lets through, and the honest edge: the seventeen **cheap** effects
// come to 1 unit each, so two lanes of the dearest of them is 2 and the
// strategy is 217. The first **mid** effect is 3 units, two lanes of it is 6,
// and the strategy is **221 against 220** — the mid band misses by a single
// unit, and with it go the tape delay and the chorus, which are as deep house
// as an effect gets. That is not a rounding to be shrugged off; it is the
// ceiling saying exactly what it is for, and the nine it drops are listed with
// what each would cost (`DROPPED_FOR_COST`) so the trade can be made on
// purpose: one dear reverb instead of nine cheap ones, or a phone measured
// instead of assumed.

/** STATED, with the band it came from: round K4 read 216–223 on this machine at
 * `--phone 4 --headroom 1.5` and round K5a's run read 227. `tools/check.ts`
 * carries the same number and `packages/engine/tools/budget.ts` measures it. */
export const CEILING = 220;

/** MEASURED (`budget.ts --lanes`): the record's own cast, which is the dearest
 * live candidate of every lane the arrangement gates. It is identical under
 * both strategies because every lane's dearest is the voice the record already
 * plays — the ride is mid where the hats are mid, the snare and the rim are
 * cheap where the clap is mid, the whole sixteenth kitchen is mid under a dear
 * shaker. `tools/check.ts` proves it rather than trusting this line. */
export const CAST_UNITS = 215;

/** How many lanes the stage treats at once: the harmonic two, off the stage's
 * own list and not off a number written here. */
export const TREATED_LANES = STAGE_HARMONIC.length;

/**
 * Rule 4, applied. Which newcomers the ceiling admits, and what it costs to
 * drop each of the rest.
 */
function admitUnderCeiling(
  newcomers: readonly { id: string; opened: number }[]
): { admitted: Set<string>; dropped: Map<string, Dropped & { units: number }> } {
  // Dearest dropped first where the opened weight ties, which is every tie
  // here: what is being rationed is time on the audio thread, so the tie-break
  // is the thing being rationed.
  const order = [...newcomers].sort((a, b) => b.opened - a.opened || costOf([a.id]) - costOf([b.id]));
  const admitted = new Set<string>();
  const dropped = new Map<string, Dropped & { units: number }>();
  let dearest = 0;
  for (const e of order) {
    const units = costOf([e.id]);
    const worst = Math.max(dearest, units);
    if (CAST_UNITS + worst * TREATED_LANES > CEILING) {
      dropped.set(e.id, {
        by: 'rule 4',
        why: `${units} units on each of ${TREATED_LANES} treated lanes is ${CAST_UNITS + units * TREATED_LANES} against a ceiling of ${CEILING}`,
        units,
      });
      continue;
    }
    dearest = worst;
    admitted.add(e.id);
  }
  return { admitted, dropped };
}

const OPENED_ROTA = EFFECTS.map((d) => ({ id: `fx:${d.id}`, opened: openingWeight(d.id, INCUMBENT_ROTA, 'treatment') }));
const CEILING_SAYS = admitUnderCeiling(OPENED_ROTA.filter((e) => e.opened > 0).map((e) => ({ id: e.id.slice(3), opened: e.opened })));

/**
 * The instances rule 4 would not let in, with what each of them costs. It is
 * exported so the round's write-up and Eugene's next decision are reading the
 * arithmetic and not a paragraph about it.
 */
export const DROPPED_FOR_COST: ReadonlyArray<{ id: string; units: number; why: string }> = Object.freeze([...CEILING_SAYS.dropped.entries()]
  .map(([id, d]) => Object.freeze({ id: `fx:${id}`, units: d.units, why: d.why }))
  .sort((a, b) => b.units - a.units || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)));

/**
 * The rota, widened with one instance of every registered effect, by family, in
 * the registry's own order. The six gestures keep their weight; every instance
 * rule 2 opened and rule 4 admitted stands at that weight, and the rest stand
 * at nought with the reason and the cost on the row.
 *
 * An instance is named `fx:<id>` and not `<id>`, so a rota entry can never be
 * confused with the gesture of the same name: `phaser` is the gesture the stage
 * has run since v1 and `fx:phaser` is an instance of the effect out of the
 * kitchen, and the day the gesture is rebuilt on the instance, one of the two
 * leaves this list in a commit that says so.
 */
export const TREATMENT_ROTA: readonly RotaEntry[] = Object.freeze([
  ...INCUMBENT_ROTA,
  // An awaiting treatment is not on the rota at all, as an awaiting voice is
  // in no list: the rota is the stage's palette, the palette is part of the
  // stage every program carries, and the program lock hashes it (MEASURED: two
  // rows at nought moved house-v2's settings line, and a row left off the
  // palette alone misaligned every recipe's lean on it).
  ...EFFECTS.filter((d) => !AWAITING_IDS.has(`fx:${d.id}`)).map((d) => {
    const opened = openingWeight(d.id, INCUMBENT_ROTA, 'treatment');
    const off = opened > 0
      ? CEILING_SAYS.dropped.get(d.id) || null
      : closedBy(d.id) || closedBy(`fx:${d.id}`) || { by: 'rule 3', why: reasonFlagged(d.id) };
    return Object.freeze({
      v: `fx:${d.id}`,
      w: off ? 0 : opened,
      opened,
      ...(off ? { dropped: Object.freeze(off) } : {}),
      kind: 'effect',
      family: d.family,
    }) as RotaEntry;
  }),
]);

/** The entries a die can actually reach: weight above nought, in list order. */
export const liveOf = (list: readonly { v: string; w: number }[]): string[] =>
  list.filter((e) => e.w > 0).map((e) => String(e.v));

// --- the broken kit ----------------------------------------------------------
//
// Derive-lite. `derive().kit` is `breaks` above spark 0.45, and until this round
// the word reached nothing: PLAN-MAGIC-V2 §6 put *break patterns* second on its
// honest list — "the mask tables are mined deep house figures; there is no
// breakbeat vocabulary" — and named the two halves of the fix, a small table of
// classic breaks and a kit whose snare is not the clap. Both are here, and both
// are **authored**, which is rule 3 of that plan said out loud: deep house is
// the only region this project has measured, a breakbeat corpus does not exist,
// and these five rows are production convention written down rather than a
// measurement wearing a mined table's clothes. The day a breaks corpus is mined
// they are replaced by it and this comment is the receipt.
//
// A row is two masks of sixteen, a bass budget and a weight. `m` is the
// **kick's** — the mask field every other table of this catalogue carries, so
// the gate reads a row of this table the way it reads a mined one — `s` is the
// **snare's**, and `b` is how many notes of bass the break leaves room for.
//
// None of them is a transcription. The row named "amen-shaped" is the shape of the
// classic jungle break's kick conversation at sixteenth resolution, not the break; the distinction
// matters because the one is convention and the other is somebody's record.
//
// **Thinned 09-20, on Eugene's ear and on a count.** The first cut of this
// table put its accents in the snare — two hits and two ghosts on four of the
// five rows — on the theory that *a break is a backbeat with a conversation
// underneath it*. He heard the two cards it plays and said what it actually is:
// "I definitely hear the structure change, but as a music piece this is too
// complex and hardly listenable" (spark-high) and "same, just faster; I hear
// the change, but no musical value in this particular clip" (dnb). The count
// agrees and is the reason this is a thinning and not a taste: over twenty
// broken themes a break was laying **10.97 events a bar on the drum lanes
// against the four on the floor's 8.87** — the figure that is supposed to open
// a groove up was the denser of the two, and the bass had nothing to speak in.
//
// So: the kick in two or three places and never four, **the snare on the
// backbeat only**, the sixteenth lane off under a break (`generator.ts`), and a
// bass budget on the row. The five shapes are still five shapes and they are
// told apart by the **kick** now, which is where a break's identity actually
// lives; the ghosts are still a word this table can say and the day a corpus
// says where they go, they come back off a measurement instead of a theory.

export const BREAK_MASKS: readonly BreakRow[] = Object.freeze([
  // The two-step, and the plainest of them: the kick leaves the third beat
  // alone and lands late on it, the snare keeps two and four. A pump under it.
  Object.freeze({ name: 'two-step', m: 'x.........x.....', s: '....x.......x...', b: 2, c: 30 }),
  // The garage swing: the kick skips — off the beat before three and late on to
  // it — and that skip is the whole row. A pump.
  Object.freeze({ name: 'garage swing', m: 'x......x..x.....', s: '....x.......x...', b: 2, c: 22 }),
  // Half-time: one snare in the bar, on three, and the whole bar reads at half
  // the tempo it is counted at. It is the one row that is a tempo decision
  // rather than a figure, and it is how a fast band can still be heavy. One
  // note of bass: half-time is the row with the most air in it and a pedal is
  // what that air is for.
  Object.freeze({ name: 'half-time', m: 'x.....x.........', s: '........x.......', b: 1, c: 18 }),
  // The jungle break's shape (its id kept): the kick doubles on the first beat and answers late. A pump.
  Object.freeze({ name: 'amen-shaped', m: 'x.x.......x.....', s: '....x.......x...', b: 2, c: 18 }),
  // Funky-shaped: the sixteenth one — a pickup a sixteenth after the downbeat
  // and a late answer before the fourth beat. It is the busiest kick of the
  // five, so it takes the pedal.
  Object.freeze({ name: 'funky-shaped', m: 'x..x.......x....', s: '....x.......x...', b: 1, c: 12 }),
]);

/**
 * **Who plays the backbeat when the kit is broken.** PLAN-MAGIC-V2 §6's own
 * words: *a kit whose snare is not the clap*. It is a list of one, exactly as
 * every lane of the record is a list of one, because the kitchen has one snare
 * and the rim is a different part rather than a quieter snare; the day a breaks
 * corpus says which of the two a garage tune uses, it widens by the same rule
 * every other list here widened by.
 *
 * The snare is not an incumbent of anything — it plays no part in the record —
 * so it carries no `opened`: rule 2 opens a newcomer *into a list the record
 * already draws*, and this is a list the record never draws at all.
 */
export const BREAKS_BACKBEAT_VOICES: readonly Entry[] = Object.freeze([
  Object.freeze({ v: 'snare', w: 1 }),
]);

/**
 * **The broken kit's own snare** (round snare-real, his word 11-05: *"our snare sound is pretty fake, so it makes the
 * drums cheap"*): where the kit is broken and the drums are the front, the snare it drew plays as a snare off a
 * sampled break — a head of several modes, wires that buzz with it, the stick, a lean drive and a short room
 * (`sounds/drum/snareBreak.json`), fitted to the big beat benchmark in round bigbeat-sound. A sound swap on the events after every figure is laid, so the hit keeps its step,
 * its level and its trim, and every admission and the cast count the drawn snare (`EventMeta.drawn`). A place's own
 * drums swap first (the crack at the fast broken places), so this reaches only the snare they left.
 */
export const BROKEN_KIT_SOUNDS: Readonly<Record<string, string>> = Object.freeze({ snare: 'snareBreak' });

/**
 * **The kit in front's own sounds** (round breaks-review, pass 4, his ear 11-05 on Drive - Eli's Ignition: *"before,
 * this track had its cool drive due to pronounced piano rhythmical patterns ... now drums, hats and piano somewhere
 * far"*; forked in round breaks-merge-check, 11-09): where the kit is in front (`kitInFront`, `src/broken-mix.ts`: a
 * broken kit drawn forward by Spark at the house's pace), the bright piano plays as its pluck
 * (`sounds/keyboard/brightPianoBreak.json`: no aftersound, its strike 7.9 dB up), so the house's bright piano keeps
 * the aftersound of round piano-pool. A sound swap on the events, as the broken kit's snare is.
 */
export const KIT_IN_FRONT_SOUNDS: Readonly<Record<string, string>> = Object.freeze({ brightPiano: 'brightPianoBreak' });

// --- the gate's walk ---------------------------------------------------------
//
// One row per list, the same shape `src/catalogue.ts`'s `candidateLists` has,
// with two kinds of candidate it did not need: `voice`, which has to be a name
// in the registry, and `effect`, which is either a gesture the style's own
// `stage.treatment` table knows or an `fx:` instance of a registered effect.

/**
 * house-v1's lists, and the six house-v2 adds: the four percussion lanes, the
 * sixteenth lane's own mined figures, and the rota the stage draws from.
 */
export interface CatalogueListsV2 extends CatalogueLists {
  sixteenthMasks: readonly MaskRow[];
  backbeatVoices: readonly Entry[];
  offbeatVoices: readonly Entry[];
  sixteenthVoices: readonly Entry[];
  textureVoices: readonly Entry[];
  treatmentRota: readonly RotaEntry[];
  /** derive-lite's two: the authored breaks, and who plays their backbeat */
  breakMasks: readonly BreakRow[];
  breaksBackbeatVoices: readonly Entry[];
  /** the broken kit's own sounds (round snare-real): a drawn voice to the row it plays as where the kit is broken */
  brokenKitSounds?: Readonly<Record<string, string>>;
  /** the kit in front's own sounds (round breaks-merge-check): a drawn voice to the row it plays as where the kit is in front */
  kitInFrontSounds?: Readonly<Record<string, string>>;
  /** PLAN-MOTIF T1's two: which register states the theme, and which family it is */
  motifRegisters: readonly Weighted<string>[];
  motifFamilies: readonly Weighted<string>[];
  motifChance: number;
}

/** The v1 rows whose lists house-v2 widens. */
const WIDENED = new Set(['leadTimbres', 'sustainedLeads', 'padPartners', 'stabPartners']);

/** @param c a style's assembled `catalogue` */
export function candidateListsV2(c: CatalogueListsV2): CandidateList[] {
  return [
    // house-v1's fifteen rows as `candidateLists` writes them, the four whose
    // lists this file widens saying so: one table and not a copy of it with
    // four words changed (round (f) of the reconciled review of 09-24, D28).
    ...candidateLists(c).map((r) => (WIDENED.has(r.id) ? { ...r, where: `${r.where}, widened in src/catalogue-v2.ts` } : r)),
    // ...and the lists house-v2 adds. Since round K6 every one of them is
    // drawn: a lane is a row of the style's own lane table and the composer
    // asks it who is playing, off a stream named for the lane. The four glue
    // lanes share `textureVoices` and each keeps its own incumbent, because an
    // impact and a riser are two moments and not two spellings.
    { id: 'backbeatVoices', die: 'lane:backbeat', where: 'src/catalogue-v2.ts', of: 'voice', list: () => c.backbeatVoices.map((o) => o.v) },
    { id: 'offbeatVoices', die: 'lane:offbeat, lane:offbeatOpen', where: 'src/catalogue-v2.ts', of: 'voice', list: () => c.offbeatVoices.map((o) => o.v) },
    { id: 'sixteenthVoices', die: 'lane:sixteenth', where: 'src/catalogue-v2.ts', of: 'voice', list: () => c.sixteenthVoices.map((o) => o.v) },
    { id: 'textureVoices', die: 'lane:glueImpact, lane:glueSwell, lane:glueSweep, lane:glueRiser', where: 'src/catalogue-v2.ts', of: 'voice', list: () => c.textureVoices.map((o) => o.v) },
    // ...and the sixteenth lane's own figure, mined for it out of the same hat
    // masks: what the reference sets put *between* the offbeats. `dice('sixteenth')`.
    { id: 'sixteenthMasks', die: 'sixteenth', where: 'src/catalogue.ts, derived from src/corpus.ts hats', of: 'mask', list: () => c.sixteenthMasks as MaskRow[] },
    { id: 'treatmentRota', die: 'treat:pad, treat:keys', where: 'src/styles/deep-house-v2.ts', of: 'effect', list: () => c.treatmentRota.map((o) => o.v) },
    // ...and derive-lite's two, drawn only when `derive().kit` is `breaks`,
    // which is `spark >= 0.45` and is therefore nothing the record or the house
    // ever asks for. Both are off streams of their own — `<seed>::break` and
    // `<seed>::lane:<id>:breaks` — so a theme that never reaches them draws
    // exactly the numbers it always drew.
    { id: 'breakMasks', die: 'break', where: 'src/catalogue-v2.ts', of: 'mask', list: () => c.breakMasks as unknown as MaskRow[] },
    { id: 'breaksBackbeatVoices', die: 'lane:backbeat (breaks)', where: 'src/catalogue-v2.ts', of: 'voice', list: () => c.breaksBackbeatVoices.map((o) => o.v) },
    // ...and PLAN-MOTIF T1's two, both off `<seed>::motif`, a stream of its own
    // that nothing else reads. A theme that draws no theme consumes one number
    // from it and nothing from anywhere else, which is why house-v1 — which
    // carries no `motif` switch and never asks — is where it was.
    { id: 'motifRegisters', die: 'motif', where: 'src/styles/deep-house-v2.ts', of: 'own', list: () => c.motifRegisters.map((o) => o.v) },
    { id: 'motifFamilies', die: 'motif', where: 'src/motif.ts, named here', of: 'own', list: () => c.motifFamilies.map((o) => o.v) },
  ];
}

/** Every voice any of house-v2's lists can name, by the lane it would fill. */
export const LANES = Object.freeze({
  backbeat: BACKBEAT_VOICES,
  offbeat: OFFBEAT_VOICES,
  sixteenth: SIXTEENTH_VOICES,
  texture: TEXTURE_VOICES,
});

/** What a timbre's voice is, for a table that wants to say which instrument it is. */
export { voiceOfTimbre };

export default candidateListsV2;

// --- the per-layer table, keyed by what a list can name ----------------------
//
// `packages/engine/src/voices/signatures.json` is what every playable
// instrument reads as when it is rendered **alone** through the real graph
// (rounds K2 and K4, `tools/imprint/layer.ts`). It is the instrument the
// answer to phase 1's honest finding — *an imprint over a whole mix separates
// the two rooms and nothing else* — because a mix is mostly its drums and a
// lead read under one is a lead nobody measured.
//
// It is keyed by **instrument**: `keys:rhodes`, `pad:strings`, `sawLead`. A
// candidate list names a **timbre**: `rhodes`, `strings`, `sawLead`. So this is
// the join, and it is made here rather than in `src/spell.ts` because it is the
// registry that knows which voice makes which timbre, and the spell layer is
// deliberately a file that knows about birds and about nothing else.
//
// A timbre's row is the one the voice **whose own table declares it** was
// measured in. That is unambiguous where a name is rendered by two voices:
// `organ` is `keys`'s own timbre and is also something the pad dispatches, and
// the reading that belongs to the name is the instrument that is really it.

/** The eight, in the order every reading writes them. Stated, not imported: this
 * module joins two tables and does not need to know what a bird means. */
const BIRD_KEYS = ['ember', 'tide', 'zephyr', 'root', 'gleam', 'veil', 'spark', 'loom'];

/**
 * One instrument's row of `packages/engine/src/voices/signatures.json`, as this
 * join reads it: the eight birds, the spread and the confidence of each, and
 * how many registers it was read in. The file carries more per row — which
 * voice, which timbre, which table — and this names what is read.
 */
interface SignatureRow {
  birds: Record<string, number>;
  spread: Record<string, number>;
  confidence: Record<string, number>;
  registers: number;
}

/** The table itself: when it was measured, and one row per instrument. */
export interface SignatureTable {
  measured: Record<string, unknown>;
  instruments: Record<string, SignatureRow>;
}

/** The key a timbre's reading is filed under, or null if nobody measured it. */
function layerKeyOf(timbre: string, rows: Record<string, SignatureRow>): string | null {
  const voice = voiceOfTimbre(timbre);
  if (voice && `${voice.name}:${timbre}` in rows) return `${voice.name}:${timbre}`;
  if (timbre in rows) return timbre;
  if (voice && voice.name in rows) return voice.name;
  return null;
}

/** The spread of a set of readings on one bird: the population's own, not a candidate's. */
function spreadOf(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return Math.sqrt(values.reduce((a, b) => a + (b - mean) * (b - mean), 0) / values.length);
}

/**
 * The layer table as the spell layer reads it: one row per timbre a candidate
 * list can name, and the **kernel's width**, which is the spread of the whole
 * table on each bird.
 *
 * The width is the population's spread and not a candidate's own, which is
 * phase 1's measured lesson repeated on the new scale: a kernel as narrow as
 * one instrument's own reading is a switch and not a lean — it put a room at
 * twenty to one at the edge of the house box — and what a bird is supposed to
 * do is lean. On this scale the population is *every instrument the kitchen
 * holds*, each read alone, which is exactly what the table is.
 *
 * `n` is not a count of themes. A whole-mix signature is a sample and its `n`
 * is how many rendered themes rolled the candidate; a layer signature is the
 * instrument **read alone in two registers**, which is not a sample of anything
 * — so the row says how many registers it was read in and carries `direct`, and
 * the spell layer's "a mean of two themes is a rumour" floor does not apply to
 * a reading that is not a mean of themes at all.
 *
 * @param table the engine's `voices/signatures.json`
 * @param timbres every timbre any list of this catalogue names
 */
export function layerTable(table: SignatureTable, timbres: readonly string[]): LayerTable {
  const rows: Record<string, LayerRow> = {};
  const seen = new Set<string>();
  const byBird: Record<string, number[]> = Object.fromEntries(BIRD_KEYS.map((b) => [b, []]));
  for (const t of timbres) {
    if (seen.has(t)) continue;
    seen.add(t);
    const key = layerKeyOf(t, table.instruments);
    if (!key) continue;
    const row = table.instruments[key];
    // The eight are walked as a list of names, so what comes out of
    // `fromEntries` is a table keyed by string and the row says it is the eight.
    rows[t] = {
      instrument: key,
      mean: Object.fromEntries(BIRD_KEYS.map((b) => [b, row.birds[b]])),
      sd: Object.fromEntries(BIRD_KEYS.map((b) => [b, row.spread[b]])),
      confidence: Object.fromEntries(BIRD_KEYS.map((b) => [b, row.confidence[b]])),
      n: row.registers,
      direct: true,
    } as LayerRow;
    for (const b of BIRD_KEYS) byBird[b].push(row.birds[b]);
  }
  return Object.freeze({
    kind: 'layer',
    provenance: table.measured,
    spread: Object.freeze(Object.fromEntries(BIRD_KEYS.map((b) => [b, +spreadOf(byBird[b]).toFixed(4)]))),
    rows: Object.freeze(rows),
  }) as LayerTable;
}
