// The third lock: **what a written link plays**, for a grid of links.
//
//   node tools/link-digest.ts --check                 recompute every row, diff the file
//   node tools/link-digest.ts --bless --reason "<why>" rewrite it, the reason kept in the file
//
// The two locks beside this one plan `{ preset: 'auto', strategy }` — the house
// spell, the base modes, no recipe — so they hold the promise at the house and
// nowhere else (the reconciled review of 09-24, R5, with R70 and R69 as its
// parts). A pulled bird, a development or accompaniment mode, a hand
// recipe and `recipe=auto` all reach a listener through a link, and until this
// file no hash answered for any of them: at the house every knob is at its
// default, so the whole bird-to-knob map had no lock at all.
//
// So this holds a grid of **written links** — each one the page's own writer's
// output (`linkWrite`), both engines — to the program the page plays off it:
// the link read the way the page reads it (`linkRead`, the whole request
// planned once, refusals and all), the cast made the way the page makes it
// (`recipesFor` over that address: a named row or a drawn one, and the spell
// rolled inside it where the link names none), the theme planned under it and
// then compiled. What is hashed is the **whole** program (`programOf`) — every
// event with its parameters, the settings the voices render with, the duck
// shape, the stage's rows, the automation lines themselves and not what a
// recorder of seven paths makes of them — plus the plan's knobs and overrides,
// with every number exact (a minus nought is not a nought). A few rows are a
// set of two to five themes instead, hashed as the seam program the set's
// hand-overs write.
//
// A link the page refuses in part is a row like any other: the promise is what
// it plays, and a refusal is part of that. The row names what was taken off.
//
// **The benchmark is a row group of its own** (`benchmark`): seed 27191 at
// Eugene's spell, the five themes of the nineteen minutes that must never
// change, and their set. `tools/check-scene.ts` holds its own reading of them
// to these committed hashes, where it used to compare the code with itself.
//
// It is checked by `tools/check-link.ts` (so by `npm run check`) and by the
// release. **A row moves only by a deliberate `--bless` with the reason
// stated**, which the file keeps, and at a release the grid freezes with the
// engine. Both strategies' rows are held the same way: house-v1 is a
// composing preset and not a byte lock since V1-1 (Eugene, 10-02: *"drop the
// byte-identical"*), so a shared mixing path that moves the record's rows is
// blessed and counted like any other's.
//
// **The freeze is read off the last cut** (Eugene's question 6 of the
// reconciled review of 09-24: bless it now as what every v2 link plays today,
// freeze it at the v2 release). `--check` also reads the digest the last
// release shipped (`master`'s copy, `lastCut()`), and `sinceCut()` refuses two
// things: a row that cut shipped whose hash has moved or which has gone — a
// link a listener was given plays what it played, and no reason re-opens it —
// and rows that differ from the cut's with no blessing added since, which is
// a digest moved without a `--reason`. A bless refuses to move a shipped row
// outside a stated window (`WINDOW`, below). Until a cut carries the file
// (v1.0.0 does not) there is nothing to freeze against, and the first cut to
// carry it is the v2 release: what it ships is frozen from then on. The
// release runs `--check`, so it stops on either.
//
// A fixture recipe (`tools/fixtures/`) is not here: no link can name one, and
// `fixtures/programs.json` already hashes them.

import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { planTheme, programOf, recipesFor } from '../src/mix.ts';
import { linkRead, linkWrite, type LinkState } from '../src/link.ts';
import { BIRDS, HOUSE, type Spell } from '../src/spell.ts';
import { LIBRARY } from '../src/recipes.ts';
import { exact, seamProgram } from './program.ts';
import { writePlaylistLink, readPlaylistLink } from '../src/playlist-link.ts';
import type { ListLink } from '../src/playlist-link.ts';
import { FEATURED } from '../src/featured.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const FILE = path.join(HERE, 'link-digest.json');

/** Eugene's ambient benchmark (09-22): "godlike, mega ambience", ~50 BPM, no drums. */
export const BENCHMARK_SEED = '27191';
export const BENCHMARK_SPELL: Readonly<Spell> = Object.freeze({ ...HOUSE, ember: 0.14, gleam: 0, veil: 0.34, spark: 0, loom: 0.81 });
export const BENCHMARK_THEMES = 5;

/** One row of the grid: a written link, and whether it is a theme or a set of `themes`. */
export interface GridRow { group: string; link: string; themes?: number }

/**
 * **Playlist links** (PLAN-LIBRARY phase 5, group `lists`): each key is Share's writer's output
 * (`writePlaylistLink`); its line is what the reader makes of it (the name, the id, the labels, every track's link)
 * and one hash over the tracks' own theme hashes, so the format is pinned as a track link's is. Not in `grid()`,
 * whose rows are track links the checks plan one by one; `rowsAll()` is both.
 */
const LISTS: ListLink[] = [
  { name: 'Ambient journey', id: '3f9c2a71-e8b4-4d0c-9a1e-5b7d2c6f8a90', tracks: [
    { link: linkWrite({ seed: BENCHMARK_SEED, theme: 2, strategy: 'house-v2', spell: BENCHMARK_SPELL }), label: 'cool bells dialog' },
    { link: linkWrite({ seed: '6', theme: 0, strategy: 'house-v2' }) },
    { link: linkWrite({ seed: '812', theme: 1, strategy: 'house-v2', spell: { zephyr: 0.2, veil: 0.8 } }) },
  ] },
  // a track on the record's engine (its own `@1`), a mode, and labels past ASCII
  { name: 'Nuit · ночь', id: null, tracks: [
    { link: linkWrite({ seed: '1', theme: 0, strategy: 'house-v1', spell: { ember: 0.205 } }), label: 'café ~ 🌙' },
    { link: linkWrite({ seed: '4', theme: 0, strategy: 'house-v2', development: 'shaped' }), label: 'шаг' },
  ] },
  // `play` alone, with a recipe's row
  { name: 'Shared list', id: null, tracks: [{ link: linkWrite({ seed: '3', theme: 0, strategy: 'house-v2', recipe: 'auto' }) }] },
];
export function listRows(): GridRow[] {
  return LISTS.map((l, i) => {
    const q = writePlaylistLink(l);
    // the third is `play` alone, as a hand might type it
    return { group: 'lists', link: i === 2 ? q.replace(/^list=[^&]*&/, '').replace(/&names=$/, '') : q };
  });
}
/**
 * **The featured playlists' tracks** (featured, his word 10-23; group `featured`): every link of `src/featured.json`,
 * once, that the grid does not already hold as a theme, so each is a frozen row like any other. **The release lock**:
 * an engine change that moves a featured track moves its row, and a featured link not yet blessed is "not in the
 * digest"; either stops `--check`, `bless.ts`'s check and the release. A curated link is blessed at merge.
 */
export function featuredRows(): GridRow[] {
  const held = new Set(grid().filter((r) => !r.themes).map((r) => r.link));
  const out: GridRow[] = [];
  for (const f of FEATURED) for (const link of f.links) if (!held.has(link)) { held.add(link); out.push({ group: 'featured', link }); }
  return out;
}
/** The featured links the digest does not hold as a theme's row, in the table's order: none, where every one is frozen. */
export function featuredUnfrozen(file: Saved = saved()): string[] {
  const rows = new Set(file.rows.filter((r) => !('themes' in r && r.themes)).map((r) => r.link));
  return [...new Set(FEATURED.flatMap((f) => f.links))].filter((l) => !rows.has(l));
}
/** Every row the digest holds: the grid's track links, the featured playlists' tracks, then the playlist links. */
export const rowsAll = (): GridRow[] => [...grid(), ...featuredRows(), ...listRows()];

const V = { '1': 'house-v1', '2': 'house-v2' } as const;
const GOLDEN_THEMES: Record<string, number> = { 1: 6, 92970: 4, 21323: 4 };
/** Three pulls of more than one bird each: a warm slow one, a bright one, a dark wide one. */
const MIXED: Partial<Spell>[] = [
  { ember: 0.2, tide: 0.8, veil: 0.7 },
  { ember: 0.85, spark: 0.9, gleam: 0.75, root: 0.3 },
  { zephyr: 0.9, loom: 0.15, veil: 0.1, tide: 0.25 },
];
const MODES = ['base', 'phrased', 'shaped', 'percussion'] as const;
/** The Drum & Bass tile's spell (the Liquid key), where the riff table plays V alone. */
const LIQUID_TILE: Partial<Spell> = Object.freeze({ ember: 0.95, tide: 0.45, zephyr: 0.60, root: 0.75, veil: 0.60, spark: 0.85, loom: 0.85 });

const written = (s: LinkState) => linkWrite(s);

/** **The grid.** Built from the page's own writer, so every key is a link the page writes. */
export function grid(): GridRow[] {
  const rows: GridRow[] = [];
  const add = (group: string, s: LinkState, themes?: number) => rows.push({ group, link: written(s), ...(themes ? { themes } : {}) });
  // Both engines on the three golden masters, every golden theme, and a set of three.
  for (const [ver, strategy] of Object.entries(V)) {
    for (const master of Object.keys(GOLDEN_THEMES))
      for (let n = 0; n < GOLDEN_THEMES[master]; n++) add('masters', { seed: master, theme: n, strategy });
    add('sets', { seed: '1', theme: 0, strategy }, 3);
    void ver;
  }
  // The benchmark: 27191 at his spell, five themes and their set.
  for (let n = 0; n < BENCHMARK_THEMES; n++) add('benchmark', { seed: BENCHMARK_SEED, theme: n, strategy: 'house-v2', spell: BENCHMARK_SPELL });
  add('benchmark', { seed: BENCHMARK_SEED, theme: 0, strategy: 'house-v2', spell: BENCHMARK_SPELL }, BENCHMARK_THEMES);
  // Every bird alone at a tenth and nine tenths, and three mixed pulls, under both engines.
  for (const strategy of Object.values(V)) {
    for (const bird of BIRDS) for (const v of [0.1, 0.9]) add('pulls', { seed: '1', theme: 0, strategy, spell: { [bird]: v } });
    for (const spell of MIXED) add('pulls', { seed: '1', theme: 0, strategy, spell });
    add('sets', { seed: '1', theme: 0, strategy, spell: MIXED[0] }, 3);
  }
  // Each development mode under each accompaniment, no recipe, under both engines.
  for (const strategy of Object.values(V))
    for (const development of MODES) for (const accompaniment of ['base', 'auto'] as const)
      add('modes', { seed: '4', theme: 0, strategy, development, accompaniment });
  add('sets', { seed: '4', theme: 0, strategy: 'house-v2', development: 'shaped' }, 3);
  // The draw, and every shipped row in the mode it plays in: a track row alone,
  // a motif row over base and over auto, a hand row over auto (and two modes).
  for (const strategy of Object.values(V)) {
    add('recipes', { seed: '3', theme: 0, strategy, recipe: 'auto' });
    for (const r of LIBRARY) {
      const modes = r.scope === 'layer' ? ['auto'] as const : r.scope === 'motif' ? ['base', 'auto'] as const : ['base'] as const;
      for (const accompaniment of modes) add('recipes', { seed: '3', theme: 0, strategy, recipe: r.id, accompaniment });
    }
  }
  const hand = LIBRARY.find((r) => r.scope === 'layer')!.id;
  for (const development of ['phrased', 'shaped'] as const) add('recipes', { seed: '3', theme: 0, strategy: 'house-v2', recipe: hand, accompaniment: 'auto', development });
  add('sets', { seed: '3', theme: 0, strategy: 'house-v2', recipe: 'auto' }, 3);
  add('sets', { seed: '3', theme: 0, strategy: 'house-v2', recipe: hand, accompaniment: 'auto' }, 3);
  // The riffs he approved (liquid-riffs-2, 10-08; the review of 10-08, A4): the Drum & Bass tile's own spell, where V
  // plays alone, and the tile moved toward each adopted riff's corner — Tide to 0.80 (held), Spark and Loom to 1.00
  // (stairs) — on seed 1, whose first theme draws that corner's riff; each a theme and a set of two.
  for (const spell of [LIQUID_TILE, { ...LIQUID_TILE, tide: 0.80 }, { ...LIQUID_TILE, spark: 1.00, loom: 1.00 }]) {
    add('riffs', { seed: '1', theme: 0, strategy: 'house-v2', spell });
    add('riffs', { seed: '1', theme: 0, strategy: 'house-v2', spell }, 2);
  }
  return rows;
}

const sha = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
const quiet = <T>(fn: () => T): T => { const say = console.log; console.log = () => {}; try { return fn(); } finally { console.log = say; } };

/**
 * **What the page plays off a link**: read as the page reads an address, cast
 * as the page casts, planned as the page plans. The request the plan was made
 * under comes back too, so a set can be laid out under the same one.
 */
export function played(link: string, themeOverride?: number) {
  const read = quiet(() => linkRead(`?${link.replace(/^\?/, '')}`));
  const L = read.link;
  const seed = L.seed ?? '1';
  const cast = quiet(() => recipesFor({ masterSeed: seed, strategy: L.strategy, search: `?${read.search}` }));
  const request = { preset: 'auto', strategy: L.strategy, spell: cast.spell, recipe: cast.track, accompaniment: L.accompaniment, development: L.development };
  const plan = quiet(() => planTheme(seed, themeOverride ?? L.theme, request));
  return { read, seed, request, plan };
}

/**
 * **`played`, once per link in a process**, for the digest's own lines and the sound-row lock (`tools/sound-rows.ts`),
 * which read the same plans and only read them (the compiler mutates nothing; `programOf` keeps a program by its
 * plan). `played` itself stays fresh for the checks that take a plan of their own.
 */
const PLAYED = new Map<string, ReturnType<typeof played>>();
export function playedOnce(link: string): ReturnType<typeof played> {
  let got = PLAYED.get(link);
  if (!got) PLAYED.set(link, got = played(link));
  return got;
}

/** A playlist link's line: what its reader makes of it, and one hash over what each track plays. */
function listLine(row: GridRow) {
  const r = readPlaylistLink(row.link);
  if (!r.list) throw new Error(`link digest: ${row.link} does not read as a playlist link: ${r.error}`);
  const tracks = r.list.tracks.map((t) => t.link);
  const hashes = tracks.map((link) => themeHash(playedOnce(link).plan));
  return { group: row.group, link: row.link, name: r.list.name, id: r.list.id, labels: r.list.tracks.map((t) => t.label ?? ''), tracks, hash: sha(hashes.join(',')) };
}

/** One row's line: what it plays, and the hash of it. */
export function lineOf(row: GridRow) {
  if (row.group === 'lists') return listLine(row) as unknown as ReturnType<typeof trackLine>;
  return trackLine(row);
}
function trackLine(row: GridRow) {
  const { read, seed, request, plan } = playedOnce(row.link);
  const refused = read.problems.map((p) => p.param);
  const head = { group: row.group, link: row.link, ...(refused.length ? { refused } : {}) };
  if (row.themes) {
    const set = quiet(() => seamProgram(seed, row.themes, request.strategy, {
      spell: request.spell, recipe: request.recipe, accompaniment: request.accompaniment, development: request.development,
    }));
    return { ...head, strategy: request.strategy, themes: row.themes, seams: set.counts.seams, points: set.counts.points, hash: sha(exact(set)) };
  }
  return { ...head, strategy: request.strategy, bpm: plan.bpm, bars: plan.bars, events: programOf(plan).events.length, hash: themeHash(plan) };
}

/** A theme's hash: its whole program, its knobs and its overrides, every number exact. */
export function themeHash(plan: ReturnType<typeof planTheme>): string {
  return sha(exact({ program: programOf(plan), knobs: plan.knobs ?? null, paramOverrides: plan.paramOverrides ?? null }));
}

/** The committed line of a row, by its written link (and its theme count, for a set). */
export function blessedLine(link: string, themes = 0): Line {
  const row = saved().rows.find((r) => r.link === link && ('themes' in r ? r.themes : 0) === themes);
  if (!row) throw new Error(`link digest: ${link}${themes ? ` (${themes} themes)` : ''} has never been blessed`);
  return row;
}

export type Line = ReturnType<typeof trackLine>;
export interface Saved { note: string; blessings: string[]; rows: Line[] }

export const saved = (): Saved => JSON.parse(fs.readFileSync(FILE, 'utf8'));

/** Every row recomputed against the file: the rows that moved, in words, and what was held. */
export function verify(file: Saved = saved()): { moved: string[]; rows: number } {
  const fresh = rowsAll().map(lineOf);
  const moved: string[] = [];
  const at = new Map(file.rows.map((r) => [`${r.link}|${'themes' in r ? r.themes : 0}`, r]));
  for (const f of fresh) {
    const key = `${f.link}|${'themes' in f ? f.themes : 0}`;
    const was = at.get(key);
    at.delete(key);
    if (!was) { moved.push(`${f.group} ${f.link}${'themes' in f ? ` (${f.themes} themes)` : ''}: not in the digest`); continue; }
    for (const k of Object.keys({ ...f, ...was }) as (keyof typeof f)[]) {
      if (JSON.stringify(f[k]) !== JSON.stringify((was as typeof f)[k])) {
        moved.push(`${f.group} ${f.link}${'themes' in f ? ` (${f.themes} themes)` : ''}: ${k} ${JSON.stringify((was as typeof f)[k])} -> ${JSON.stringify(f[k])}`);
        break;
      }
    }
  }
  for (const r of at.values()) moved.push(`${r.group} ${r.link}: in the digest and no longer in the grid`);
  return { moved, rows: fresh.length };
}

const keyOf = (r: Line) => `${r.link}|${'themes' in r ? r.themes : 0}`;

/**
 * **The digest the last release shipped**: `master`'s copy of this file, or
 * null where there is no git, no cut, or a cut that carries no digest (v1.0.0).
 */
export function lastCut(ref = 'refs/heads/master'): Saved | null {
  try {
    const out = execFileSync('git', ['show', `${ref}:./${path.basename(FILE)}`], { cwd: HERE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return JSON.parse(out) as Saved;
  } catch {
    return null;
  }
}

/**
 * **A stated window in the freeze.** Eugene, 09-26 evening, on the genres
 * phase that follows the v2.0.0 cut: *"forget about golden track locks for the
 * next turn, go for it"* — and his standing policy that a link promises the
 * settings, not the byte, with house-v2 re-blessed routinely and counted (v3 is
 * only for a new engine, and the genres rounds are not one). So, from
 * 2026-09-27, **the house-v2 links the v2.0.0 cut shipped may move until the
 * next cut**: a moved one is not refused, and is **never silent** — the newest
 * blessing states how many shipped rows play otherwise
 * (`shipped rows moved since the cut: N`), and the round note names them.
 *
 * The window is the cut's and no other's: it opens only while the last cut is
 * `cut` (master b41c23c, the v2.6.0 cut; the v2.5.0 cut's window, 11-11 to 12-01, the v2.4.1 cut's window, 10-31 to 11-06, the v2.4.0 cut's window, 10-31, the v2.3.2 cut's window, 10-28 to 10-30, the v2.2.3 cut's window, 10-17 to 10-24, the v2.2.2 cut's, 10-16, the v2.2.1 cut's, 10-15, the v2.2.0 cut's, 10-12 to 10-15, the v2.1.0 cut's, 10-11 to 10-12, and the v2.0.0 cut's, 09-27 to 10-11, closed with theirs). The next cut ships its own digest and closes it by
 * itself; this statement is then removed. A shipped row dropped from the grid
 * is refused inside the window as outside.
 *
 * **It covers both strategies** since V1-1 (10-02). It was house-v2's alone,
 * with house-v1's rows held by name as the record's links; house-v1 is a
 * composing preset now and not a byte lock (Eugene: *"drop the
 * byte-identical … mixing and other improvements could go to both engines"*),
 * so a shared mixing path that moves a record row inside the window is
 * counted in the same line as any other's.
 */
export interface FreezeWindow { cut: string; since: string; reason: string }
export const WINDOW: FreezeWindow = Object.freeze({
  cut: 'b41c23c4b954490ea10c9447e258447dd85cf783',
  since: '2026-12-08',
  reason: 'The owner, 12-08, after the v2.6.0 cut, merging round bare-strike for a patch of the web (\'fixes sound good, let\'s make a patch release for web only\'), heard as pairs: a struck bed\'s chord where no kick\'s duck reaches it keeps the patch\'s own crest, so Drive - Tailwind\'s and Drive - Static Charge\'s breakdown chords strike 11 dB lower with their hold where it was; seed 3\'s auto recipe moves the same way, its breakdown strikes about 5 dB lower, and seed 3 in the growl room by 0.006 dB; every other row that moves carries the mark on its chords alone. Before that, Eugene, 11-11, after the v2.5.0 cut, merging Breaks into local as the pre-release (\'nothing looks like we need to rollback\'), every moved row heard as pairs: the Root scale past the house, its bass matched with masking counted (\'match all tracks sounds fine with match=new\'), the arrangement held past the ring\'s 100 % (the 130 % pairs: \'fine\', \'good\'), the Spark breakdowns\' tails (\'ok\'), Drive - Jet Stream\'s fill (\'sounds fine\'); featured: Drive - Eli\'s Ignition at Root 105 % (\'should be updated with root 105%\'), the Root ladder\'s four re-tunes undone or kept (\'I support your recommendation\'). Before that, Eugene, 11-03, the last break\'s hats into the outro (on the pairs "hat look good"): Vibe - Undertow and Drive - Cloudburst move by their last break\'s hats alone. Before that, Eugene, 11-03, the break\'s hats ("in this break end the hats got very loud, and then drop starts the sound quieter"; on the pairs "break hats fix is great, approved"): a fast break\'s hats stand no louder than the drop keeps them; three featured tracks move by their break\'s hats alone (Vibe - Undertow; Drive - Static Charge, Cloudburst). Before that, Eugene, 11-03, the wind ("this wind, getting it in different tracks … it kinda never lands well, it\'s either too loud, or too fast"; on the pairs "yeah, let\'s do C"): the rising wind rises into its line and lands on the downbeat, one a line, its peak at most 18 dB under the mix\'s target; five featured tracks move by their winds alone (Vibe - Solar Wind; Drive - Eli\'s Ignition, Static Charge, Tailwind, Supercell). Before that, Eugene, 11-03, after the v2.4.1 cut, merging the hat ceiling (hat-ceiling: the kit\'s hats back at the house\'s level under a ceiling of -21 dB against the mix, so only the bright tracks\' hats come down; the soft offbeat hat\'s floor kept; the breaks carried by ticks keep the top\'s swells over them) heard as pairs: "the round sounds good, it was my concern too, just lowering all hats would be a mistake, limiting is a way", "actually keep the ticks", then on Vibe - Night Side\'s break "why not both? i listen carefully it\'s just a hint of noise with beat and piano way more noticeable" and on Vibe - Pure Gold\'s and Deep Dive\'s "both on these tracks sound more filled and not competing for scene so we keep it"; with the review fixes ("once got results please address them merge everything into local"): the player\'s eight, which move no program, and two equally loud windows resolving to the first, which moves four protected trims by under 0.01 dB (Deep Field\'s themes 1 and 3, seed 6\'s golden, a BOWLS link on seed 2) and nothing else. Earlier, 11-02, after the v2.4.1 cut, merging the top lanes and the hats\' level (hats-level, with top-lanes: the lean follows the chords\' phrase, a soft offbeat hat in hatless mains, the groove\'s hat carrying a share of the breaks, the kit\'s hats 3 dB down) heard as pairs: "both 1/2 are great", then on the hats "hats now a bit too pronounced to steal attention from mix as the whole" and, over four levels, "I will rely on your producer hat and precision measurements" (-3 dB, the top on the sources\' level). Earlier, 11-02, merging the quiet voices up top (top-voices-2: a few quiet players per deep track, turned by the rota) heard as two pages of sketches ("T17 A splash every second bar - preetty good", "T20 A soft puff between the hats - pretty good, I wish we had some recepies", "T26 … the bed, 6 db quieter", "T27 The held hiss over a break\'s end actuallty wasn;t that bad") and six pairs in the tracks: "voices in the tracks sound great too!". Earlier, 11-02, merging width and colour up top (tops-bus-2: the hat centred with its air wider, the top\'s width stepping with the form, each track\'s own air colour) heard as four pairs: "T22 okay", "T24 ok", "T32 ok", "Dark ok too". Earlier, 11-02, merging the deep house top (top-end-1: the top lanes follow the form, the break slopes and is never dark, one filter bus for the hats and percussion moved by the form) heard over two waves of pairs: on wave 1 "The break slopes, never dark … sounds good", "The open hat marks the phrase … sounds good", "The lid … ok", the breather "ok, but probably shorter segments, also should have a mark on ring", the second drop "a bit too busy on break" (trimmed and heard whole), the step-out "hardly noticable" (off); then "merge candidate sound good!". Earlier, 11-01, after the v2.4.1 cut, merging the piano pool (piano-pool) heard as ten featured pairs ("Aurora - hit", "Night Side - hit", "Undertow - hit, especially with heavy bass", "Liquid Gravity - so much better"; the dark upright sank under the deep groove bass in Saturn Rings and fell too soon under Sunrise\'s long drones, so the uprights left the house pool and a piano ringing alone over a held bed rings as long as the house piano), then "let\'s get piano thing done". Earlier, 11-01, merging the piano round (voice-homes) heard as two sets of featured pairs: "piano finally sounds amazing! first time we got something that is groovy!" (tone C), then on round 2 "alright, piano round is great we can accept it". Earlier, 11-01, merging the Tide-as-room round heard as eight featured pairs and three with the dry end curved: "interesting results … very dry on 0 and then maybe start making it wetter earlier", then "this fix sounds alright" and "alright go" (featured tracks may move, every move listed: "my feature set is not like something set in stone. I just need to be conscious about what\'s changing"). Earlier, 11-01, merging the tight-kit round heard as Drive - Tailwind\'s pairs: "Tide is at 0 litterly says very close dry sound and we have this spacious hall", then "let\'s immedately apply the fix you have". Earlier, 11-01, merging the stereo-in-motion round heard as featured pairs: "stereo second round sound good as well, approved". Earlier, 10-31, after the v2.4.1 cut, merging the stereo-by-the-room round heard as eight featured pairs: "first round, all sound good. even Vibe - Pure Gold alright, still feels stereo". Earlier, 10-31, after the v2.4.0 cut, merging the liquid keys round heard as a set of nine and two featured pairs: "All … sound good", on the pairs "ok" and "not very different"; the rounds after v2.4 each heard as A/B pairs before they merge. Earlier, 10-28, after the v2.3.2 cut, merging round length-2, which gives every groove 3-4 minutes and so moves every shipped link\'s form: "The length around is great. I listen all my featured vibe and drive songs, and they all got a good shape, so we can merge it now"; 10-27: "changes are fine, but of course we should listen A/B and approve consciously". Earlier, 10-17, after the v2.2.3 cut: "basically goal it to keep existing cool mixes while adding more variety and approaches to ambient domain" and "fine to work on hats too" (each sound-moving round heard as A/B pairs before it merges); 10-16, after the v2.2.2 cut: "what\'s up with conga pans? we can work on it" and "would be good to mark DnB moments" (each sound-moving round heard as A/B pairs before it merges); 10-13, on the rounds after the v2.2.1 cut: "it should go to next release with addition of more breaks" (U2d/U2e, the fast places\' drops, the front voice\'s level, the hand drums, each with its A/B pairs heard before it merges); and 10-12: "it\'s ok for slight adjustment, ideally to have A/B to hear before/after of most significant changes"; 10-11: "we likely will have to settle things, with potential sacrifices with known golden tracks". A link promises the settings, not the byte; v3 is only for a new engine. Both strategies alike, house-v1 a composing preset',
});
/** The window, where the last cut is the one it was stated for; null outside it. */
export function openWindow(ref = 'refs/heads/master'): FreezeWindow | null {
  try {
    const at = execFileSync('git', ['rev-parse', ref], { cwd: HERE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return at === WINDOW.cut ? WINDOW : null;
  } catch {
    return null;
  }
}
/** The count a blessing inside the window states. */
export const shippedMovedWords = (n: number): string => `shipped rows moved since the cut: ${n}`;
/**
 * A blessing written before V1-1 (the last of 10-02's merge, 38a6859) counted
 * house-v2's shipped rows in that line and the record's in a second one
 * (`record rows moved since the cut: N`, with `--record`). The two were one
 * window's moves all along, so until the next bless rewrites the line they
 * are read as their sum; a blessing written since states the one count.
 */
const countedBefore = (blessing: string): number => {
  const a = blessing.match(/shipped rows moved since the cut: (\d+)/);
  const b = blessing.match(/record rows moved since the cut: (\d+)/);
  return a && b ? Number(a[1]) + Number(b[1]) : -1;
};

/**
 * **What the freeze refuses**, in words: every row the cut shipped still plays
 * the program it shipped with (a featured row only while the playlists carry it), and a digest that differs from the cut's has a
 * blessing (a stated `--reason`) the cut did not have. Nothing, with no cut.
 * Inside a stated window (`WINDOW`) a shipped row of either strategy may play
 * otherwise, so long as the newest blessing states how many do.
 */
export function sinceCut(cut: Saved | null, now: Saved, window: FreezeWindow | null = null): string[] {
  if (!cut) return [];
  const faults: string[] = [];
  const at = new Map(now.rows.map((r) => [keyOf(r), r]));
  let windowed = 0;
  for (const r of cut.rows) {
    const is = at.get(keyOf(r));
    const name = `${r.link}${'themes' in r ? ` (${r.themes} themes)` : ''}`;
    // **A featured row lives as long as the playlists carry its link** (his word 11-12: *"I'd rather watch current
    // feature tracks only … I might get confused what I am even listening, a featured track or some old version of a
    // featured track that is not even current"*): a featured link the playlists re-tuned leaves the digest, freeze
    // or no freeze; every other shipped row stays.
    if (!is) { if (r.group !== 'featured') faults.push(`frozen: ${name} was shipped and is no longer in the digest`); }
    else if (is.hash !== r.hash) {
      if (window) windowed++;
      else faults.push(`frozen: ${name} was shipped as ${r.hash.slice(0, 12)} and plays ${is.hash.slice(0, 12)}`);
    }
  }
  if (windowed && !(now.blessings.at(-1) ?? '').includes(shippedMovedWords(windowed)) && countedBefore(now.blessings.at(-1) ?? '') !== windowed)
    faults.push(`inside the window of ${window!.since} ${windowed} shipped rows play otherwise, and the newest blessing does not say "${shippedMovedWords(windowed)}"`);
  const differs = JSON.stringify(cut.rows) !== JSON.stringify(now.rows);
  const reasoned = now.blessings.length > cut.blessings.length && cut.blessings.every((b, i) => now.blessings[i] === b);
  if (differs && !reasoned) faults.push('the digest differs from the last cut\'s and no blessing was added since: a bless states its reason (--bless --reason)');
  return faults;
}

/**
 * **Why a bless would be refused**, asked before anything is written (the
 * review of 10-08, A4: `bless.ts` asks this first, so a refusal leaves every
 * lock as it was): the shipped rows a bless would move outside a stated
 * window, in words, or null where it may go ahead.
 */
export function blessRefusal(rows: Line[] = rowsAll().map(lineOf)): string | null {
  const window = openWindow();
  const cut = lastCut();
  const fixed = new Map((window ? [] : (cut?.rows ?? [])).map((r) => [keyOf(r), r.hash]));
  const movedFixed = rows.filter((r) => fixed.has(keyOf(r)) && fixed.get(keyOf(r)) !== r.hash);
  return movedFixed.length ? `a bless cannot move a shipped link outside a stated window: ${movedFixed.map((r) => r.link).join(', ')}` : null;
}

function text(d: Saved): string {
  return '{\n'
    + `  "note": ${JSON.stringify(d.note)},\n`
    + `  "blessings": [\n${d.blessings.map((b) => `    ${JSON.stringify(b)}`).join(',\n')}\n  ],\n`
    + `  "rows": [\n${d.rows.map((r) => `    ${JSON.stringify(r)}`).join(',\n')}\n  ]\n}\n`;
}

const NOTE = 'What a written link plays, for a grid of links: both engines on the golden masters, the 27191 benchmark at its spell, '
  + 'every bird at 0.1 and 0.9 and three mixed pulls, every development mode under each accompaniment, recipe=auto and every shipped row in its mode, '
  + 'and eight sets. Each key is the page\'s own writer\'s output; each hash is of the whole program the page plays off it (read, cast, planned and compiled '
  + 'as the page does) with the plan\'s knobs, every number exact, or of a set\'s seam program. Written by tools/link-digest.ts --bless --reason; '
  + 'checked by tools/check-link.ts and at release. A row moves only by a stated re-bless, and a shipped row freezes at its cut; both strategies alike (house-v1 is a composing preset, not a byte lock, since 10-02).';

function main(): void {
  const argv = process.argv.slice(2);
  const mode = argv[0] || '';
  if (!['--check', '--bless'].includes(mode)) {
    console.error('usage: node tools/link-digest.ts --check | --bless --reason "<why the rows move>"');
    process.exit(2);
  }
  if (mode === '--check') {
    if (!fs.existsSync(FILE)) { console.error(`no ${path.relative(process.cwd(), FILE)}, and it is a committed file`); process.exit(2); }
    const { moved, rows } = verify();
    if (moved.length) {
      console.error(`what a link plays has moved: ${moved.length} of ${rows} rows\n${moved.slice(0, 12).map((m) => `  ${m}`).join('\n')}`);
      console.error('\nIf that is a deliberate re-bless that Eugene has heard: node tools/link-digest.ts --bless --reason "<why>"');
      process.exit(1);
    }
    const cut = lastCut();
    const faults = sinceCut(cut, saved(), openWindow());
    if (faults.length) {
      console.error(`the link digest has moved since the last cut: ${faults.length}\n${faults.slice(0, 12).map((m) => `  ${m}`).join('\n')}`);
      console.error('\nA row a release shipped is frozen: a link a listener was given keeps its sound. A new sound is a new engine token.');
      process.exit(1);
    }
    console.log(`what a link plays has not moved: ${rows} written links, against ${path.relative(process.cwd(), FILE)}; `
      + (cut ? `${cut.rows.length} frozen at the last cut` : 'no cut carries the digest yet, so the next one freezes it'));
    return;
  }
  const at = argv.indexOf('--reason');
  const reason = at < 0 ? '' : (argv[at + 1] || '').trim();
  if (!reason) { console.error('a bless states its reason: --reason "<why the rows move>"'); process.exit(2); }
  const was: Saved | null = fs.existsSync(FILE) ? saved() : null;
  const rows = rowsAll().map(lineOf);
  // A row the last cut shipped is a link a listener was given: a bless that
  // would move one stops — outside the stated window. Inside it a shipped row
  // of either strategy may move, and the blessing says how many shipped rows
  // now play otherwise (never silent).
  const refused = blessRefusal(rows);
  if (refused) { console.error(refused); process.exit(1); }
  const window = openWindow();
  const cut = lastCut();
  const shipped = new Map((cut?.rows ?? []).map((r) => [keyOf(r), r.hash]));
  const windowed = window ? rows.filter((r) => shipped.has(keyOf(r)) && shipped.get(keyOf(r)) !== r.hash) : [];
  const named = (rs: Line[]) => rs.map((r) => r.link + ('themes' in r ? ` (${r.themes} themes)` : '')).join('; ');
  let said = reason;
  if (windowed.length) said += ` [${shippedMovedWords(windowed.length)}, in the window of ${window!.since}: ${named(windowed)}]`;
  fs.writeFileSync(FILE, text({ note: NOTE, blessings: [...(was?.blessings ?? []), said], rows }));
  if (windowed.length) console.log(`inside the freeze's window of ${window!.since}: ${windowed.length} shipped rows play otherwise, named in the blessing`);
  console.log(`wrote ${path.relative(process.cwd(), FILE)}: ${rows.length} written links`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();
