// **Big beat: the whole form, drawn at the place** (round bigbeat, pass 2, 11-05). His word on pass 1's sketch: *"drums
// sound alright, I guess, but the reference wasn't only for drums: it's good to see how bass and drums arrange
// together, how they fill the breaks etc."*, and *"we really need to get that BIG beat nailed into our app"*; then:
// no golden track, the techniques are the Breaks place's rules drawn by the birds, heard on random themes.
//
// The benchmark (read in the lab, never shipped) is a 2-bar break held for a whole main with:
//   1. the bass withheld through the first phrase, the kit THINNING toward its arrival (two or three kicks a bar,
//      the hats on the "and"s), a fill, the crash: the bass's arrival is the first drop;
//   2. a one-bar gesture before every 8-bar line, a HOLE (the kick out on beats three and four, one pickup on the last
//      sixteenth) and a FILL (the snare rolling into the line) alternating, the line's one a step louder;
//   3. layers stacked on the 8-bar lines over an unchanged core: the second break's ghosts, the hats to every eighth,
//      a doubled kick, the hats to the beats; each for 8 bars, the kick-and-snare core untouched;
//   4. stops that take the kick and the bass out, keep the hats at full and roll the snare into the loudest fill;
//   5. a breakdown that keeps the break under a lid (a fifth of its level, far, no hats), the lid opening over the
//      last two bars, the kit landing with one bar of bass;
//   6. the half drop: the kit full, the bass rationed (the line's bar, then one bar in two, then every bar quieter),
//      a one-bar stop and the loudest fill into the second drop;
//   7. the bass one note struck each bar with a pickup into the bar line, the pickup's pitch moving by 8-bar block;
//   8. the outro the intro's mirror: the break alone, under the lid closing, the hats leaving;
//   9. the drums above the riff: the snare level with the kick, the kit over the front.
//
// Each is a family of rows in `recipes/arrangement/big-beat.json`, drawn once a theme off its own stream at the row's
// share (the tripwire: no technique in more than about 40 % of the place's themes), all of them where Spark stands at
// the place's drum-forward corner. Several ensembles may sit in the file (each its own beat, bass and wave line, mined
// from a record); a theme draws one and plays its rows. Every hit written is a copy of one the bar already plays
// (the same voice, the same room) but the crash on a landing, the theme's own; nothing here names a genre, a place
// or a seed.

import type { PlanEvent, Track } from './generator.ts';
import type { Moment } from './moments.ts';
import { waveLines } from './waves.ts';
import { Rng } from './rng.ts';
import { layerOf } from './lanes.ts';
import BIG_BEAT from '../recipes/arrangement/big-beat.json' with { type: 'json' };
import { heldLeads } from './break-kit.ts';

type Row = Record<string, unknown>;
type Sec = Track['arrangement']['sections'][number];
interface Ensemble { id: string; says: string; weight: number; rows: Record<string, Row>; draws: Record<string, number>; cycle: string[]; recipes?: string[] }

export interface BigBeatOpts {
  seed: string | number;
  /** Spark, the kit's edge: at `fits.corner` or over every family is drawn */
  spark: number;
  /** the key's scale name: the pickup's chord tones follow it */
  scaleName?: string | null;
  /** the recipe row the theme plays (pinned or drawn), where one does: an ensemble naming it is the theme's form (round bigbeat-recipes) */
  recipeId?: string | null;
  /**
   * the bars the theme's drums repeat in: a row's drum cells' (their `bars`, with the two of a drawn kit's break), 2
   * where no row writes them; the core of a bar is read in its phase of it (round rc-fix-rules, 11-10)
   */
  period?: number;
}
/** What the form drew on a theme, written on the plan (`track.bigBeat`) for the readouts and the lab's counts. */
export interface BigBeatRead { ensemble: string; drawn: string[]; rig: 'struck' | 'follows' | 'plain'; corner: boolean }

export const BIG_BEAT_FITS = BIG_BEAT.fits as unknown as { kits: string[]; bpm: [number, number]; spark: number; corner: number };
const ENSEMBLES = BIG_BEAT.ensembles as unknown as Ensemble[];
const LIBRARY = Object.fromEntries((BIG_BEAT.rows as Row[]).map((r) => [r.id as string, r])) as Record<string, Row>;
const db = (x: number) => 10 ** (x / 20);

/** A theme the form fits: a broken kit in front at the place's pace, Spark at its edge or over. */
export const bigBeatFits = (broken: boolean, bpm: number, spark: number): boolean =>
  broken && spark >= BIG_BEAT_FITS.spark && bpm >= BIG_BEAT_FITS.bpm[0] && bpm <= BIG_BEAT_FITS.bpm[1];

/** The draw: one ensemble, then each family at its share off the theme's own stream (every chance drawn, so the corner moves nothing else). */
export function drawBigBeat(seed: string | number, spark: number, recipeId: string | null = null): { ensemble: Ensemble; drawn: Set<string>; rig: 'struck' | 'follows' | 'plain'; corner: boolean } {
  const r = new Rng(`${seed}::big-beat`);
  // a mined recipe's own ensemble where the theme plays the row (round bigbeat-recipes); else one drawn by weight
  const named = recipeId ? ENSEMBLES.find((e) => e.recipes?.includes(recipeId)) : undefined;
  const pool = ENSEMBLES.filter((e) => e.weight > 0);
  const total = pool.reduce((s, e) => s + e.weight, 0);
  let pick = r.float(0, total), ensemble = pool[0] ?? ENSEMBLES[0];
  for (const e of pool) { pick -= e.weight; if (pick <= 0) { ensemble = e; break; } }
  if (named) ensemble = named;
  const corner = spark >= BIG_BEAT_FITS.corner;
  const drawn = new Set<string>();
  for (const [family, share] of Object.entries(ensemble.draws)) {
    const hit = r.chance(share);
    if (family === 'bass-struck' || family === 'bass-follows') continue;
    // the corner draws every family the ensemble gives a share; a family at nought is the ensemble's "never"
    if (hit || (corner && share > 0)) drawn.add(family);
  }
  // the bass: one rig or none (his picture's follower is the rarer draw; the corner plays the struck one); an ensemble
  // that gives neither rig a share keeps the theme's own bass (a mined recipe's), at the corner too
  const x = r.float();
  const anyRig = (ensemble.draws['bass-follows'] ?? 0) + (ensemble.draws['bass-struck'] ?? 0) > 0;
  const rig = !anyRig ? 'plain' : corner ? 'struck' : x < (ensemble.draws['bass-follows'] ?? 0) ? 'follows' : x < (ensemble.draws['bass-follows'] ?? 0) + (ensemble.draws['bass-struck'] ?? 0) ? 'struck' : 'plain';
  return { ensemble, drawn, rig, corner };
}

/** one note of the bass, copied from the bar's own lowest note: its voice and room, a pitch, a length in sixteenths */
const bassNote = (tpl: PlanEvent, bar: number, step: number, steps: number, midi: number, v: number, bs: number, extra: Record<string, number> = {}): PlanEvent => {
  const p = { ...tpl.p, vel: +Math.min(1, v).toFixed(3), midi, dur: +((steps / 16) * bs).toFixed(6), ...extra } as Record<string, unknown>;
  delete p.slideFrom; delete p.glide;
  return { ...tpl, t: +((bar + step / 16) * bs).toFixed(6), bar, step, by: 'big-beat/bass', p } as PlanEvent;
};

/**
 * **The bass follows the kick** (his picture, 11-05: *"a bass rig that just follows the kick with some reese wobble for
 * gravity"*): in every bar the bass plays, a note on each kick held to the next, the bar's root, the filter breathing
 * `breathPerBar` times a bar from the bar line (the driven reese's movement controls).
 */
export function followTheKick(events: PlanEvent[], bs: number, breathPerBar = 1): PlanEvent[] {
  const barOf = (e: PlanEvent) => Math.floor(e.t / bs + 1e-6);
  const stepOf = (e: PlanEvent) => (typeof e.step === 'number' ? e.step : Math.round((e.t / bs - barOf(e)) * 16));
  const isBass = (e: PlanEvent) => e.layer === 'bass' && typeof e.p?.midi === 'number';
  const out: PlanEvent[] = [];
  for (const b of new Set(events.filter(isBass).map(barOf))) {
    const own = events.filter((e) => barOf(e) === b && isBass(e)).sort((x, y) => Number(y.p.dur ?? 0) - Number(x.p.dur ?? 0) || x.t - y.t);
    const tpl = own[0], root = Number(tpl.p.midi), v = Math.max(...own.map((e) => Number(e.p?.vel ?? 1)));
    const kicks = [...new Set(events.filter((e) => barOf(e) === b && e.layer === 'kick').map(stepOf))].sort((x, y) => x - y);
    const steps = kicks.length ? kicks : [0];
    steps.forEach((st, i) => out.push(bassNote(tpl, b, st, (steps[i + 1] ?? 16) - st, root, v, bs, { movementHz: +(breathPerBar / bs).toFixed(5), movementPhase: +((st / 16) % 1).toFixed(5) })));
  }
  return [...events.filter((e) => !isBass(e)), ...out].sort((x, y) => x.t - y.t);
}

export function bigBeatForm<T extends Track>(track: T, opts: BigBeatOpts): BigBeatRead | null {
  const draw = drawBigBeat(opts.seed, opts.spark, opts.recipeId ?? null);
  const { ensemble, drawn, corner } = draw;
  const rig = draw.rig;
  // the library's rows, the ensemble's own over them
  const ROW: Record<string, Row> = { ...LIBRARY, ...ensemble.rows };
  const num = (row: string, k: string, d: number): number => { const v = ROW[row]?.[k]; return typeof v === 'number' ? v : d; };
  const on = (family: string) => drawn.has(family);
  const bs = track.barSeconds, bars = track.bars;
  const secs = track.arrangement.sections;
  const barOf = (e: PlanEvent) => Math.floor(e.t / bs + 1e-6);
  const stepOf = (e: PlanEvent) => (typeof e.step === 'number' ? e.step : Math.round((e.t / bs - barOf(e)) * 16));
  const isKick = (e: PlanEvent) => e.layer === 'kick';
  const isBack = (e: PlanEvent) => e.layer === 'clap';
  const isHat = (e: PlanEvent) => e.layer === 'hats' || e.layer === 'shaker' || e.layer === 'sixteenths';
  const isDrum = (e: PlanEvent) => isKick(e) || isBack(e) || isHat(e);
  const isBass = (e: PlanEvent) => e.layer === 'bass' && typeof e.p?.midi === 'number';
  const vel = (e: PlanEvent) => Number(e.p?.vel ?? 1);
  const gain = (e: PlanEvent, d: number): PlanEvent => ({ ...e, p: { ...e.p, gain: +((Number(e.p?.gain ?? 1)) * db(d)).toFixed(4) } });
  /** a hit copied onto a bar and step, at a velocity */
  const at = (e: PlanEvent, bar: number, step: number, v = vel(e), by = e.by ?? 'big-beat'): PlanEvent =>
    ({ ...e, t: +((bar + step / 16) * bs).toFixed(6), bar, step, by: (e.by ?? '').startsWith('top-voices/') ? e.by : by, p: { ...e.p, vel: +Math.min(1, v).toFixed(3) } });
  let events = [...track.events] as PlanEvent[];
  const moments: Moment[] = [];
  const relaid = new Set<number>();
  const mark = (kind: Moment['kind'], from: number, to: number, label: string) => moments.push({ kind, from, to, label, by: 'big-beat' });
  const inBar = (b: number, f: (e: PlanEvent) => boolean) => events.filter((e) => barOf(e) === b && f(e));
  const kitOf = (b: number) => inBar(b, isDrum);
  const isGroove = (s: Sec) => s.kind === 'main' || s.kind === 'drop';
  const secOf = (b: number) => secs.find((s) => b >= s.startBar && b < s.startBar + s.bars);
  const grooveOf = (b: number) => { const s = secOf(b); return s && isGroove(s) ? s : undefined; };
  // the drums' period: a two-bar break, or a row's longer cells (a row's own drop-out bars and its roll on its last bar
  // are its pattern's: read in the two-bar phase, the seam before a line relayed a row's roll bar onto it)
  const P = Math.max(2, Math.round(opts.period ?? 2));
  /** the section's core figure for a bar: the kit of the first bar past the section's first period in the same phase (a plan's seam may have emptied the bar itself) */
  const coreOf = (s: Sec, b: number): PlanEvent[] => {
    for (let x = s.startBar + P + ((b - s.startBar) % P + P) % P; x < s.startBar + s.bars; x += P) {
      const kit = kitOf(x);
      // (never a bar the form or a build has laid over: a phrase's build sits on a line's last bar, a phase of the period
      // a row's longer cells share with the seam)
      if (kit.some(isKick) && !kit.some((e) => (e.by ?? '').startsWith('big-beat') || (e.by ?? '').startsWith('phrasing/'))) return kit;
    }
    return kitOf(s.startBar + ((b - s.startBar) % P + P) % P);
  };
  /** the groove's core from the last groove before a bar (a breakdown's and a build's kit) */
  const coreBefore = (b: number): PlanEvent[] => {
    const prev = [...secs].reverse().find((s) => isGroove(s) && s.startBar + s.bars <= b && events.some((e) => isKick(e) && barOf(e) >= s.startBar && barOf(e) < s.startBar + s.bars));
    return prev ? coreOf(prev, prev.startBar + P + ((b - prev.startBar) % P + P) % P) : [];
  };
  const relay = (b: number, src: PlanEvent[], keep: (e: PlanEvent) => boolean = () => true) => {
    relaid.add(b);
    events = events.filter((e) => !(barOf(e) === b && isDrum(e)));
    const kit = src.map((e) => at(e, b, stepOf(e))).filter(keep);
    events.push(...kit);
    return kit;
  };
  const loudestSnare = (kit: PlanEvent[]) => kit.filter(isBack).sort((x, y) => vel(y) - vel(x))[0];
  /** a kick may be added at `st` of a bar's drums: no kick or snare there, and no kick on both sides (no run of three) */
  const footFree = (bar: PlanEvent[], st: number) => {
    const at16 = (f: (e: PlanEvent) => boolean, s: number) => bar.some((e) => f(e) && stepOf(e) === s);
    return st < 16 && !at16(isKick, st) && !at16(isBack, st) && !(at16(isKick, st - 1) && at16(isKick, st + 1)) &&
      !(at16(isKick, st - 1) && at16(isKick, st - 2)) && !(at16(isKick, st + 1) && at16(isKick, st + 2));
  };
  /** the fill into a line: the snare rolling from `from`, the kick doubled on the second half, the last hits louder */
  const fill = (b: number, kit: PlanEvent[], from: number, base: number, rise: number, lastDb: number) => {
    const snare = loudestSnare(kit);
    const kept = kit.filter((e) => !(isBack(e) && stepOf(e) >= from));
    if (snare) {
      const v = vel(snare);
      for (let st = from; st < 16; st++) {
        const hit = at(snare, b, st, v * (base + (rise * (st - from + 1)) / (16 - from)), 'big-beat/fill');
        kept.push(st >= 14 ? gain(hit, lastDb) : hit);
      }
    }
    // the kick doubled only where a drummer's foot can (his ear 11-09 on the struck core's fills: "drum kick is
    // glitching", "snare choking"): never into a step the snare plays, roll included, and never into a third kick in a
    // row, so no run of sixteenth kicks restarts the kit's pump under the roll
    for (const k of kit.filter((e) => isKick(e) && stepOf(e) >= 8 && stepOf(e) < 15)) if (footFree(kept, stepOf(k) + 1)) kept.push(at(k, b, stepOf(k) + 1, vel(k) * 0.8, 'big-beat/fill'));
    events = events.filter((e) => !(barOf(e) === b && isDrum(e)));
    events.push(...kept);
  };
  /** the hole: the kick out from `clearFrom`, one pickup on the last sixteenth */
  const hole = (b: number, kit: PlanEvent[]) => {
    const clearFrom = num('hole', 'kickClearFrom', 8), pick = num('hole', 'pickupStep', 15);
    const first = kit.filter(isKick).sort((x, y) => stepOf(x) - stepOf(y))[0];
    const kept = kit.filter((e) => !(isKick(e) && stepOf(e) >= clearFrom));
    if (first) kept.push(at(first, b, pick, vel(first) * num('hole', 'pickupLevel', 0.8), 'big-beat/hole'));
    events = events.filter((e) => !(barOf(e) === b && isDrum(e)));
    events.push(...kept);
  };
  /** the line's one a step louder, and the crash where the row says */
  const landing = (l: number, crash: boolean) => {
    const one = num('the-landing', 'oneDb', 2);
    events = events.map((e) => (barOf(e) === l && (isKick(e) || isBack(e)) && stepOf(e) === 0 ? gain(e, one) : e));
    if (crash && !events.some((e) => barOf(e) === l && e.voice === 'crash')) {
      const voice = String(ROW['the-landing']?.crashVoice ?? 'crash');
      events.push({ t: +(l * bs).toFixed(6), voice, layer: layerOf(voice), bar: l, step: 0, by: 'big-beat/the-landing', label: `the crash on ${l}, the landing`,
        p: { vel: 1, gain: num('the-landing', 'crashGain', 0.5) } } as unknown as PlanEvent);
    }
  };
  const seamsDone = new Set<number>();
  const first = secs.find((s) => s.kind === 'main' || s.kind === 'drop');
  // where a held layer leads (the plan's fact, `heldLeads` in `src/break-kit.ts`) the theme keeps the bass line it drew,
  // from the groove's first bar, as it drew it
  const ownLine = heldLeads(track);

  // --- 1. the entry: the kit before the bass, thinning toward its arrival, the fill, the crash ------------------------
  // where the theme's own bass line stands, the entry is the theme's own too: no kit before the bass, so no lid on
  // the intro, no thinning toward an arrival, no fill and crash for a bass already playing
  const entryOn = on('entry') && !ownLine;
  if (entryOn && first) {
    const n = Math.min(num('kit-before-the-bass', 'bars', 8), first.bars - 8);
    if (n >= 4) {
      const s = first.startBar, land = s + n;
      events = events.filter((e) => !(isBass(e) && barOf(e) >= s && barOf(e) < land));
      const thin = Math.min(num('kit-thins', 'bars', 3), n - 1);
      for (let b = land - 1 - thin; b < land - 1; b++) {
        const core = coreOf(first, b);
        const kicks = [...new Set(core.filter(isKick).map(stepOf))].sort((x, y) => x - y);
        const keepKicks = new Set(kicks.slice(0, Math.max(1, Math.ceil(kicks.length * num('kit-thins', 'kicksKept', 0.5)))));
        relay(b, core, (e) => (isKick(e) ? keepKicks.has(stepOf(e)) : isHat(e) ? stepOf(e) % 4 === 2 : true));
      }
      fill(land - 1, relay(land - 1, coreOf(first, land - 1)), num('fill-into-the-line', 'rollFrom', 12), num('fill-into-the-line', 'rollBase', 0.5), num('fill-into-the-line', 'rollRise', 0.6), num('fill-into-the-line', 'lastHitsDb', 3));
      landing(land, true);
      seamsDone.add(land);
      mark('bass-out', s, land, `the kit before the bass ${s}-${land - 1}: the bass lands on ${land}`);
      mark('fill', land - 1, land, 'the fill into the first drop');
      // the intro the break's own: the kit under the lid opening toward the kit's phrase, the hats in over its second half
      const intro = secs.find((x) => x.kind === 'intro' && x.startBar + x.bars === s);
      if (intro && intro.bars >= 2) {
        const lid = num('lidded-break', 'db', -14), half = Math.floor(intro.bars / 2);
        events = events.map((e) => {
          if (!isDrum(e) || barOf(e) < intro.startBar || barOf(e) >= s) return e;
          const k = (barOf(e) - intro.startBar) / intro.bars;
          return gain(e, lid * (1 - k));
        }).filter((e) => !(isHat(e) && barOf(e) >= intro.startBar && barOf(e) < intro.startBar + half));
      }
    }
  }

  // --- 1b. the riff before the kit (round bigbeat-recipes, classic 8): every main entered the same way: the riff alone,
  // then the bass under the riff, then the kit and the full bass landing together on the line with the crash. The first
  // main's entry is inside it (as the kit-before-the-bass entry is); a later groove's is laid over the bars before it
  // (the breakdown's and the build's), whose own kit and bass give way.
  // Three counts (round bigbeat-recipes, the classics' ways in): `kitlessBars` with no drums, of which the first
  // `bassOutBars` have no bass either (the riff or the drone alone), then `halfKitBars` with the backbeat and the hats
  // but no kick (classic 6's half kit), then the kit lands with the crash.
  if (on('riff-first')) {
    const kitless = num('riff-before-the-kit', 'kitlessBars', 14), bassOut = Math.min(kitless, num('riff-before-the-kit', 'bassOutBars', 6)), halfKit = num('riff-before-the-kit', 'halfKitBars', 0);
    const whole = kitless + halfKit;
    const strip = (from: number, to: number, bassTo: number, halfFrom: number) => {
      events = events.filter((e) => {
        const b = barOf(e);
        if (b < from || b >= to) return true;
        if (isBass(e)) return b >= bassTo;
        if (e.voice === 'crash') return false;
        if (isDrum(e)) return b >= halfFrom && !isKick(e);
        return true;
      });
      for (let b = from; b < to; b++) relaid.add(b);
    };
    const lay = (from: number, n: number, land: number, scale: number) => {
      const bo = Math.round(bassOut * scale), kl = Math.round(kitless * scale);
      strip(from, land, from + bo, from + kl);
      landing(land, true);
      seamsDone.add(land);
      if (bo > 0) mark('bass-out', from, from + bo, `the front alone ${from}-${from + bo - 1}${bo >= n ? `: the kit lands on ${land}` : ''}`);
      if (kl > bo) mark('half-drop', from + bo, from + kl, `the bass under the front ${from + bo}-${from + kl - 1}${kl >= n ? `: the kit lands on ${land}` : ''}`);
      if (n > kl) mark('layer', from + kl, land, `the half kit ${from + kl}-${land - 1}: the kit lands on ${land}`);
    };
    for (const s of secs.filter(isGroove)) {
      const prev = secs[s.index - 1];
      if (prev && isGroove(prev)) continue; // inside a run of grooves the kit holds
      if (s === first || !prev) {
        const n = Math.min(whole, s.bars - 8);
        if (n < 4) continue;
        lay(s.startBar, n, s.startBar + n, n / whole);
        // the intro before the first main: the front alone too (no kit, no bass)
        const intro = secs.find((x) => x.kind === 'intro' && x.startBar + x.bars === s.startBar);
        if (intro) strip(intro.startBar, s.startBar, s.startBar, s.startBar);
      } else {
        // the bars before a later groove (a breakdown's, a build's), in the row's proportions where they are fewer
        const n = Math.min(whole, prev.bars);
        if (n < 2) continue;
        lay(s.startBar - n, n, s.startBar, n / whole);
      }
    }
  }

  // --- 2. the seams: a hole and a fill alternating before each line inside a groove, the line's one louder -----------
  if (on('seams')) {
    let n = 0;
    for (const l of waveLines(secs)) {
      const s = grooveOf(l);
      if (!s || l === s.startBar || seamsDone.has(l)) continue;
      const b = l - 1;
      if (b - 2 < s.startBar) continue;
      const core = coreOf(s, b);
      if (!core.length) continue;
      const kit = relay(b, core);
      if (ROW['seams-style']?.style === 'accent') {
        // classic 2's seam: the bar before the line a step louder on the crack and the top, nothing taken away
        const crack = num('seams-style', 'crackDb', 3), top = num('seams-style', 'topDb', 3);
        events = events.map((e) => (barOf(e) === b && isBack(e) ? gain(e, crack) : barOf(e) === b && isHat(e) ? gain(e, top) : e));
        mark('fill', b, l, `the accent on ${b}: the crack and the top up into ${l}`);
      } else if (n++ % 2 === 0) { hole(b, kit); mark('hole', b, l, `the hole on ${b}: the floor out on beats three and four`); }
      else { fill(b, kit, num('fill-into-the-line', 'rollFrom', 12), num('fill-into-the-line', 'rollBase', 0.5), num('fill-into-the-line', 'rollRise', 0.6), num('fill-into-the-line', 'lastHitsDb', 3)); mark('fill', b, l, `the fill into ${l}`); }
      landing(l, false);
      seamsDone.add(l);
    }
  }

  // --- 3. the layers stacked on the lines over the unchanged core -----------------------------------------------------
  if (on('layers')) {
    const cycle = ensemble.cycle;
    let i = -1, lastEnd = -1;
    for (const s of secs.filter(isGroove)) {
      if (s.startBar !== lastEnd) i = -1; // a new run of grooves: its first block the core
      lastEnd = s.startBar + s.bars;
      // a layer that writes into the kick and the snare (`core`: the second break's ghosts) is a second main pattern,
      // not a layer (his ear 11-10 on Drive - Eli's Ignition: "we can't have two different drums patterns prolonged as
      // it feels like two songs then … not one main drums pattern flips to another main drums pattern while the
      // segment is going"): drawn on a section's first line it is that section's pattern to its end; drawn on a line
      // inside a section it is colour, its last `colourBars` bars into the line's seam
      let held: string | null = null;
      for (let b0 = s.startBar; b0 + 8 <= s.startBar + s.bars; b0 += 8) {
        // the entry's phrase (the kit before the bass) and the run's first block play the core
        const entry = entryOn && first && s === first && b0 < first.startBar + Math.min(num('kit-before-the-bass', 'bars', 8), first.bars - 8);
        if (entry) continue;
        let layer: string;
        if (held) layer = held;
        else { if (++i === 0) continue; layer = cycle[(i - 1) % cycle.length]; }
        const core = ROW[`layer-${layer}`]?.core === true;
        if (core && b0 === s.startBar) held = layer;
        const from = core && !held ? b0 + 7 - Math.max(1, Math.min(7, num(`layer-${layer}`, 'colourBars', 2))) : b0;
        for (let b = from; b < b0 + 7; b++) {
          const kit = kitOf(b);
          if (!kit.some(isKick)) continue;
          const snare = loudestSnare(kit), hat = kit.filter((e) => e.layer === 'hats').sort((x, y) => vel(y) - vel(x))[0], kick = kit.filter(isKick).sort((x, y) => vel(y) - vel(x))[0];
          const has = (f: (e: PlanEvent) => boolean, st: number) => kit.some((e) => f(e) && stepOf(e) === st);
          const add: PlanEvent[] = [];
          if (layer === 'ghosts') {
            if (snare && !has(isBack, 2)) add.push(at(snare, b, 2, vel(snare) * num('layer-ghosts', 'ghostVel', 0.3), 'big-beat/layer'));
            if (kick && !has(isKick, 8)) add.push(at(kick, b, 8, vel(kick) * num('layer-ghosts', 'kickVel', 0.5), 'big-beat/layer'));
          } else if (layer === 'hats-8ths' && hat) {
            for (let st = 0; st < 16; st += 2) if (!kit.some((e) => isHat(e) && stepOf(e) === st && vel(e) >= vel(hat) * 0.8)) {
              events = events.filter((e) => !(barOf(e) === b && isHat(e) && stepOf(e) === st));
              add.push(at(hat, b, st, vel(hat) * num('layer-hats-8ths', 'vel', 0.9), 'big-beat/layer'));
            }
          } else if (layer === 'double-kick' && kick) {
            // one double a bar, the bar's last kick that the foot can double (his ear 11-09: every kick doubled made
            // runs of four sixteenth kicks under the snare's quiet run, "drum kick is glitching"; "less is more")
            if ((b - b0) % 2 === 1) {
              const k = kit.filter(isKick).sort((x, y) => stepOf(y) - stepOf(x)).find((e) => footFree(kit, stepOf(e) + 1));
              if (k) add.push(at(k, b, stepOf(k) + 1, vel(k) * num('layer-double-kick', 'vel', 0.7), 'big-beat/layer'));
            }
          } else if (layer === 'hats-beats' && hat) {
            events = events.filter((e) => !(barOf(e) === b && isHat(e) && stepOf(e) % 4 === 2));
            for (const st of [0, 4, 8, 12]) if (!has(isHat, st)) add.push(at(hat, b, st, vel(hat), 'big-beat/layer'));
          }
          events.push(...add);
        }
        mark('layer', from, b0 + 8, `${String(ROW[`layer-${layer}`]?.says ?? layer)} ${from}-${b0 + 7}`);
      }
    }
  }

  // --- 5. the breakdown under a lid: the break far and low, no hats; the lid opening over the last two bars ------------
  // (where a held layer leads, the theme keeps its own form too: its breakdowns and builds as it drew them, the drums out
  // where it took them out, so its filter is heard; his ear 11-11 on Drive - Eli's Ignition against the public build: "the
  // build at 1:34 doesn't have high pass filter": the lidded break, the half drop and the stop had laid the kit through it)
  if (on('lid') && !ownLine) {
    const lidDb = num('lidded-break', 'db', -14), openTo = num('lidded-break', 'openToDb', -4), openBars = num('lidded-break', 'openBars', 2), far = num('lidded-break', 'background', 0.6);
    for (const s of secs.filter((x) => x.kind === 'breakdown' && x.bars >= 4)) {
      const core = coreBefore(s.startBar);
      if (!core.some(isKick)) continue;
      for (let b = s.startBar; b < s.startBar + s.bars; b++) {
        const k = Math.max(0, b - (s.startBar + s.bars - openBars) + 1) / openBars;
        const level = lidDb + (openTo - lidDb) * k;
        const kit = relay(b, coreBefore(b).length ? coreBefore(b) : core, (e) => !isHat(e) || k > 0);
        events = events.filter((e) => !kit.includes(e));
        events.push(...kit.map((e) => ({ ...gain(e, isHat(e) ? level / 2 : level), by: 'big-beat/lid', p: { ...gain(e, isHat(e) ? level / 2 : level).p, dry: 1 - far * (1 - k), background: +(far * (1 - k)).toFixed(3) } })));
      }
      mark('filtered', s.startBar, s.startBar + s.bars, `the break under a lid ${s.startBar}-${s.startBar + s.bars - 1}, open on ${s.startBar + s.bars}`);
    }
  }

  // --- 6. the half drop: a build after a breakdown with the kit full and the bass rationed into a stop and a fill ------
  const halfDrops = new Set<Sec>();
  if (on('half-drop') && !ownLine) {
    for (const s of secs.filter((x) => x.kind === 'build' && x.bars >= 6)) {
      const before = secs[s.index - 1];
      if (!before || before.kind !== 'breakdown') continue;
      const core = coreBefore(s.startBar);
      if (!core.some(isKick)) continue;
      for (let b = s.startBar; b < s.startBar + s.bars; b++) relay(b, coreBefore(b));
      halfDrops.add(s);
      landing(s.startBar, false);
      mark('half-drop', s.startBar, s.startBar + s.bars, `the half drop ${s.startBar}-${s.startBar + s.bars - 1}: the kit full, the bass rationed`);
    }
  }

  // --- 4. the stop into each drop: the kick and the bass out, the hats at full, the snare rolling into the loudest fill
  if ((on('stop') && !ownLine) || halfDrops.size) {
    const loud = num('stop-and-slam', 'lastHitsDb', 3);
    const into = (ROW['stop-and-slam']?.before as string[] | undefined) ?? ['drop'];
    const silence = ROW['stop-and-slam']?.silence === true;
    for (const d of secs.filter((s) => into.includes(s.kind))) {
      const prev = secs[d.index - 1];
      if (!prev || (d.kind !== 'drop' && !isGroove(prev))) continue;
      const half = halfDrops.has(prev);
      if (!half && !(on('stop') && !ownLine)) continue;
      const n = half ? num('stop-and-slam', 'barsAfterHalfDrop', 2) : num('stop-and-slam', 'bars', 4), rollBars = half ? Math.min(n, num('stop-and-slam', 'rollBarsAfterHalfDrop', 1)) : num('stop-and-slam', 'rollBars', 2);
      const prevKit = events.some((e) => isKick(e) && barOf(e) >= prev.startBar && barOf(e) < prev.startBar + prev.bars);
      if (prev.bars < n || !prevKit) continue;
      const from = d.startBar - n;
      const bassDown = ROW['stop-and-slam']?.bassDb;
      for (let b = from; b < d.startBar; b++) {
        const src = kitOf(b).some(isKick) ? kitOf(b) : coreBefore(b).length ? coreBefore(b) : coreOf(prev, b);
        // a bar of silence (classic c): everything out
        if (silence) { events = events.filter((e) => barOf(e) !== b); relaid.add(b); continue; }
        const kit = relay(b, src, (e) => !isKick(e));
        // the bass out, or (a one-bar stop, classic 8) kept that much down
        events = typeof bassDown === 'number' ? events.map((e) => (barOf(e) === b && isBass(e) ? gain(e, bassDown) : e)) : events.filter((e) => !(barOf(e) === b && isBass(e)));
        const snare = loudestSnare(kit);
        const k = b - (d.startBar - rollBars);
        if (rollBars > 0 && k >= 0 && snare) {
          const v = vel(snare), rollFrom = k === rollBars - 1 ? (half ? Math.max(0, Math.min(12, num('stop-and-slam', 'rollFromAfterHalfDrop', 0))) : 0) : 8;
          events = events.filter((e) => !(barOf(e) === b && isBack(e) && stepOf(e) >= rollFrom));
          for (let st = rollFrom; st < 16; st++) {
            const hit = at(snare, b, st, v * (0.45 + 0.55 * ((k * 16 + st - rollFrom + 1) / (rollBars * 16 - rollFrom))), 'big-beat/stop');
            events.push(k === rollBars - 1 && st >= 12 ? gain(hit, loud) : hit);
          }
        }
      }
      if (d.kind === 'drop') { landing(d.startBar, true); seamsDone.add(d.startBar); }
      mark('stop', from, d.startBar, silence ? `the silence ${from}-${d.startBar - 1}: everything out before ${d.startBar}` : `the stop ${from}-${d.startBar - 1}: the kick and the bass out, the hats on${rollBars > 0 ? `, the snare rolling into ${d.startBar}` : ''}`);
    }
  }

  // --- 7. the bass: one note struck each bar with a pickup into the bar line, or on every kick with a breath ------------
  if (ownLine) { /* the theme's own line, as drawn */ }
  else if (rig === 'follows') events = followTheKick(events, bs, num('bass-follows-the-kick', 'breathPerBar', 1));
  else if (rig === 'struck') {
    const out: PlanEvent[] = [];
    const minor = !/major|ionian|lydian|mixolydian/i.test(opts.scaleName ?? '');
    const ups = ((ROW['bass-struck-each-bar']?.[minor ? 'pickupsMinor' : 'pickupsMajor'] as number[] | undefined) ?? [12, 7, 3, 10]);
    const hold = num('bass-struck-each-bar', 'holdSteps', 14), pick = num('bass-struck-each-bar', 'pickupStep', 14), pickLevel = num('bass-struck-each-bar', 'pickupLevel', 0.8);
    for (let b = 0; b < bars; b++) {
      // the bar's held note is its root, the longest the theme drew, not its lowest: a drawn pickup under the root (a
      // fifth or a third down into the next bar) taken for the root moved the whole bass off the chord for a block
      // (his ear 11-10 on Drive - Eli's Ignition's second main, 2:10: "loosing the groove"; the benchmark holds one
      // note the whole track)
      const own = inBar(b, isBass).sort((x, y) => Number(y.p.dur ?? 0) - Number(x.p.dur ?? 0) || x.t - y.t);
      if (!own.length) continue;
      const tpl = own[0], root = Number(tpl.p.midi), v = Math.max(...own.map(vel));
      const sec = secOf(b), block = sec ? Math.floor((b - sec.startBar) / 8) : 0;
      out.push(bassNote(tpl, b, 0, hold, root, v, bs));
      out.push(bassNote(tpl, b, pick, 16 - pick, root + ups[block % ups.length], v * pickLevel, bs));
    }
    events = [...events.filter((e) => !isBass(e)), ...out];
  }
  // the strike falls into its note (round bigbeat-recipes): every bass note from `semitones` above over `beats` of the
  // bar, on whatever bass the theme plays; the sub voice plays `slideFrom` over `slideTime` and no row wrote it before
  if (on('bass-falls-in')) {
    const st = num('bass-falls-in', 'semitones', 5), beats = num('bass-falls-in', 'beats', 0.45);
    events = events.map((e) => (isBass(e) && typeof e.p?.midi === 'number'
      ? { ...e, p: { ...e.p, slideFrom: Number(e.p.midi) + st, slideTime: +Math.min(Number(e.p.dur ?? bs / 4), (beats * bs) / 4).toFixed(4) } }
      : e));
  }
  // the half drop's ration: the line's bar, then one bar in two, then every bar quieter, into the stop
  for (const s of halfDrops) {
    const stop = num('stop-and-slam', 'barsAfterHalfDrop', 2), len = s.bars - stop, third = len / 3, quiet = num('bass-rationed', 'quietDb', -3);
    const keep = (b: number): number | null => {
      const k = b - s.startBar;
      if (k >= len) return null;
      if (k === 0) return 0;
      if (k < third) return null;
      if (k < 2 * third) return k % 2 === 0 ? 0 : null;
      return quiet;
    };
    events = events.flatMap((e) => {
      if (!isBass(e) || barOf(e) < s.startBar || barOf(e) >= s.startBar + s.bars) return [e];
      const d = keep(barOf(e));
      return d === null ? [] : [d ? gain(e, d) : e];
    });
  }

  // --- 8. the outro the intro's mirror: the break alone under the lid closing, the hats leaving -------------------------
  if (on('outro')) {
    const lidDb = num('lidded-break', 'db', -14), far = num('lidded-break', 'background', 0.6);
    for (const s of secs.filter((x) => x.kind === 'outro' && x.bars >= 4)) {
      const leave = s.startBar + Math.ceil(s.bars * num('outro-mirror', 'hatsLeaveAt', 0.5));
      events = events.filter((e) => !(barOf(e) >= s.startBar && barOf(e) < s.startBar + s.bars && (isBass(e) || (isHat(e) && barOf(e) >= leave))));
      events = events.map((e) => {
        if (!isDrum(e) || barOf(e) < s.startBar || barOf(e) >= s.startBar + s.bars) return e;
        const k = (barOf(e) - s.startBar + 1) / s.bars;
        return { ...gain(e, lidDb * k), p: { ...gain(e, lidDb * k).p, dry: 1 - far * k, background: +(far * k).toFixed(3) } };
      });
      mark('cooldown', s.startBar, s.startBar + s.bars, `the break alone, the lid closing ${s.startBar}-${s.startBar + s.bars - 1}`);
    }
  }

  // --- 9. the drums above the riff: the backbeat level with the kick, the kit over the front --------------------------
  if (on('mix')) {
    const back = num('drums-above-the-riff', 'backbeatDb', 2.5), kick = num('drums-above-the-riff', 'kickDb', 1), bassUp = num('drums-above-the-riff', 'bassDb', 0);
    events = events.map((e) => (isBack(e) ? gain(e, back) : isKick(e) ? gain(e, kick) : bassUp && isBass(e) ? gain(e, bassUp) : e));
    const trim = num('drums-above-the-riff', 'trimDb', 0);
    if (trim) track.trimDb = +(((track.trimDb ?? 0) + trim)).toFixed(3);
  }

  events.sort((x, y) => x.t - y.t);
  track.events = events;
  // the plan's own fill and drop-out marks on the bars the form re-laid give way to the form's words
  const kept = (track.moments ?? []).filter((m) => !((m.kind === 'fill' || m.kind === 'drop-out') && relaid.has(Math.floor(m.from))));
  if (moments.length || kept.length !== (track.moments ?? []).length) track.moments = [...kept, ...moments].sort((a, b) => a.from - b.from);
  const read: BigBeatRead = { ensemble: ensemble.id, drawn: [...drawn].sort(), rig, corner };
  (track as Track & { bigBeat?: BigBeatRead }).bigBeat = read;
  return read;
}
