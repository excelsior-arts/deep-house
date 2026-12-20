// The link's table: every query parameter the page reads, by name, and the
// engines a link can name. `src/link.ts` is the reader and the writer and says
// why; this is the part the composer's own readers (`spell.ts`,
// `strategies/index.ts`, `development.ts`, `recipe-request.ts`, `set-plan.ts`)
// ask, so it imports nothing at all at run time: they are imported by
// everything, and a table that pulled the composer in behind it would be read
// before the composer had finished loading.

import type { Accompaniment } from './recipe-request.ts';
import type { Development } from './development.ts';

/**
 * What a parameter is for:
 *
 *   `sound`   shapes what is composed — the seed, the engine, the theme, the
 *             spell, the recipe and the two modes. A written link carries every
 *             one of them, or its version's reading of its absence.
 *   `place`   where in the track: the bar (read, never written), and the time
 *             `t` (read once, written only by the time link, K32).
 *   `view`    the page and not the sound: the machine view, the engine
 *             lock, the output road, the latency hint. Kept as given.
 *   `bypass`  a mixing stage taken out for listening (`readBypass` in
 *             `set-plan.ts`). It changes what is heard and never what is
 *             planned; kept as given, never written by the page.
 *   `private` a private-tier hand on the plan for experiments (round D1's
 *             `reach`): read only by a dev or preview build
 *             (`__PRIVATE_TOOLS__`), so a release build plays a link carrying
 *             it as though it were not there; kept as given, never written by
 *             the page's own writer, and never a sound row of a shared link.
 *   `list`    a playlist shared as a link (PLAN-LIBRARY §3, `src/playlist-link.ts`): its name, its tracks, their
 *             labels and its id, beside the `v` its tracks share. Read once as the page opens, the playlist saved,
 *             and taken off the address, which then holds the first track's link; never on a track's link.
 *   `context`  where a track plays, beside its sound (round pl-link: `in`, the Featured playlist it plays in). Not a
 *             sound row: the track plays the same with it or without it, so no digest row and no `linkSameSound`
 *             reads it. On the address only while the track plays in that playlist (round featured-address: the
 *             address writer's one rule, `withContext` in `control.ts`), so the bar, the browser's Share and Copy
 *             link give the same thing; never on a saved track, a playlist's link or the stored link
 *             (`normaliseLink`, `linkWrite`, which drop it).
 */
export type LinkClass = 'sound' | 'place' | 'view' | 'bypass' | 'private' | 'list' | 'context';

/** One parameter the page reads. */
export interface LinkRow {
  name: string;
  class: LinkClass;
  /** what a link without it plays */
  absent: string;
  /** when the page's own writer puts it on the address */
  written: string;
}

export const BYPASS_NAMES = ['all', 'kickdrive', 'body', 'push', 'limiter', 'clip', 'glue', 'basscomp', 'bassdrive', 'duck', 'duckdb', 'struckduckdb', 'strings', 'sub', 'spark', 'sparkkeys', 'sparkpad', 'sparkpiano', 'sparkbus', 'sparkstrike', 'sparkdrums', 'sparkhats', 'sparkshaker', 'sparkclap', 'roles'] as const;

/** **The table.** Every parameter the page reads, once, in the order a written link names them. */
export const LINK_ROWS: readonly LinkRow[] = Object.freeze([
  { name: 'seed', class: 'sound', absent: 'on a bare address, the link stored in this browser (every sound row of it), else seed 1', written: 'always, once a hand has started the set' },
  { name: 'v', class: 'sound', absent: 'the page\'s default engine (`DEFAULT_VER`: house-v2, in every build)', written: 'always, as the version number bare (`v=1`, `v=2`); a full strategy id is read too and written as its number' },
  { name: 'theme', class: 'sound', absent: 'theme one', written: 'when it is not the first (K34: theme one is what a link without one plays, as a bird at its house is left out)' },
  { name: 'spell', class: 'sound', absent: 'the engine\'s house, or the roll a recipe makes off the seed', written: 'when a hand set it or a journal entry was heard under it; not at the house and not a roll the recipe redoes' },
  { name: 'recipe', class: 'sound', absent: 'no recipe (`none`)', written: 'when one is asked (`auto` or a row id); `none` is read and written only by an explicit writer' },
  { name: 'accompaniment', class: 'sound', absent: 'base', written: 'when it is not base' },
  { name: 'development', class: 'sound', absent: 'base', written: 'when it is not base' },
  { name: 'bar', class: 'place', absent: 'the start of the theme (a reload resumes at the second saved in this browser)', written: 'never: a shared link starts the track from its beginning' },
  // K32 (Eugene: "a link with the time"): a start position, not a sound row
  { name: 't', class: 'place', absent: 'the start of the theme', written: 'only by the time link (`linkWithTime`, the machine view\'s key): integer seconds into the theme, never on the canonical link, a digest row or the address the page keeps — read once at the open, the set starting on that second (a time past where the theme plays at its last phrase line), so a copy made there writes the same `t` back, and dropped from the address at once, so a reload plays from the top' },
  { name: 'lock', class: 'view', absent: 'the engine switch is free', written: 'never; `lock=engine` is kept as given' },
  { name: 'view', class: 'view', absent: 'the ring', written: '`view=machine` while the machine view is open, removed when it closes (K21); a stored place carries it. `view=tv` is the Apple app\'s TV page (round tv-scene, `tv-mode.ts`): the ring alone, told what to draw by the phone\'s page, never sounding or storing; written only on that page\'s own address, and never stored. `view=widget` is the ring as a widget another page frames (round widget, `widget-mode.ts`): added to any link the page opens (a track\'s, a featured track\'s with `in`, a playlist\'s share link), the ring alone on a clear page with Play, Pause and Next, keeping nothing and driven by the framing page\'s messages (`widget-host.ts`); kept as given on that page\'s own address and carried where it reloads, never stored, never written on a link the page hands out, and `view=machine` is not reached from it' },
  // round widget: the widget's look, what lies under it and its ink, read once as a widget's page opens (`widget-mode.ts`); nothing else reads them
  { name: 'look', class: 'view', absent: 'the pick (`LOOK_PICK`, widget-mode.ts)', written: 'never; kept as given, read once as a widget\'s page opens (`view=widget`): `ring`, `band` or `rim`' },
  { name: 'back', class: 'view', absent: 'the pick (`BACK_PICK`, widget-mode.ts)', written: 'never; kept as given, read once as a widget\'s page opens (`view=widget`): `none` or `disc`' },
  { name: 'keys', class: 'view', absent: 'no key circles: on the ring the centre is Play and Pause alone (`WIDGET_KEYS`, widget-mode.ts)', written: 'never; kept as given, read once as a widget\'s page opens (`view=widget`): a comma list of `play` and `next`, the key circles drawn; anything else in it is left out' },
  { name: 'ink', class: 'view', absent: 'the ring\'s own colours (`look=ring`), the page\'s pale (`--pale`) on the plain looks', written: 'never; kept as given, read once as a widget\'s page opens (`view=widget`): the colour of every line, six hex digits without the hash; anything else reads as absent' },
  { name: 'out', class: 'view', absent: 'a media element on an Apple phone, straight out elsewhere', written: 'never; kept as given' },
  // round japanese (his word 11-03: "expose an URL query param so deep link could lead to interactively japanese edition"):
  // the page's language for the visit, presentation and never music (`words.ts`)
  { name: 'lang', class: 'view', absent: 'the About\'s choice on this device, else the browser\'s languages (the first the page speaks), else English', written: 'never by the page; kept as given while the page writes its own place, so a reload speaks it; taken off by a pick in About and by the refusal of a tag no column speaks; never on a shared link (the share circle\'s Copy link writes the track\'s rows only)' },
  { name: 'latency', class: 'view', absent: 'the playback hint', written: 'never; kept as given' },
  // star-keys round 3 (prototype only): which of the icon variants the ring's love key and the panel's scroll draw
  { name: 'heart', class: 'view', absent: 'the pick (`HEART_PICK`, heart-glyph.ts)', written: 'never; kept as given, read once as the page opens' },
  { name: 'scroll', class: 'view', absent: 'the pick (`SCROLL_PICK`, scroll-glyph.ts)', written: 'never; kept as given, read once as the page opens' },
  ...BYPASS_NAMES.map((name) => ({ name, class: 'bypass' as const, absent: 'the stage in the chain', written: 'never; kept as given' })),
  // D1: how far a library turn's row leaks beyond its place, 0..1 (`src/library-draw.ts`)
  // DNB-CLEAN: a listening link's desk, the machine view's solo and mute by layer or instrument (`control.ts`)
  { name: 'solo', class: 'private', absent: 'nothing soloed', written: 'never; kept as given, read once as the page opens (the private tier only)' },
  // round machine-midi (his words 11-14): the marks on the track circles the machine view has turned off or changed, read at the whole ring's size (`ring.ts`, `lane-marks.ts`)
  { name: 'lanemark', class: 'private', absent: 'the marks on the track circles (an off lane faded, a changed lane a bright stroke past twelve)', written: 'never; kept as given, read once as the page opens (the private tier only): `off` (no mark)' },
  { name: 'mute', class: 'private', absent: 'nothing muted', written: 'never; kept as given, read once as the page opens (the private tier only)' },
  // PLAN-LIBRARY phase 5: a playlist link (`src/playlist-link.ts`), in the order its writer writes it, `id` last
  { name: 'list', class: 'list', absent: 'the name "Shared list" where `play` is given; else no playlist link', written: 'only by Share on a playlist, first' },
  { name: 'play', class: 'list', absent: 'no playlist link', written: 'only by Share on a playlist: the tracks, `~` between, each `seed-theme-birds;row:value@v`' },
  { name: 'names', class: 'list', absent: 'no labels', written: 'only by Share on a playlist, always: the labels, `~` between, empty for none' },
  { name: 'id', class: 'list', absent: 'a new playlist (its name with " 2" where taken)', written: 'only by Share on a playlist, last: the UUID without its dashes' },
  // round pl-link (his word 10-26): a track copied while it played in a Featured playlist names that playlist, so the
  // page opened on it plays the track in the list and the list's next after it (`featured.ts`, `featuredPlace`)
  { name: 'in', class: 'context', absent: 'the track alone: the seed\'s own next theme follows it', written: 'last, as the playlist\'s key from `featured.json` (`vibe`, `drive`, `ambient`: a constant per list, his word 10-31; its UUID is never written nor read here): on the address while the track plays in a Featured playlist that holds it (a first run, an `in` link opened, a row pressed, a step and the seam\'s hand-over, a reload; round featured-address), and taken off when it leaves the list (the dice, a bird moved, a typed seed, a track played outside it); by a track\'s Copy link (the share circle\'s Copy link and Copy at m:ss, a row\'s Copy link) while that track is in a Featured playlist it plays in or is shown in. Your own playlists never write it (their ids are local). A key this edition lacks (a UUID too), or a list without that track, plays the plain track and comes off the address' },
  // pass 2 of trance-drawn (11-04): a groove sketch for his A/B (`src/groove-sketch.ts`)
  { name: 'groove', class: 'private', absent: 'the theme\'s own kit', written: 'never; kept as given, read as the plans are made (the private tier only): `uplifting` (the off-beat hat opened, a clap on two and four, the sixteenths quieter, the kick 1.5 dB down)' },
  // round bigbeat (11-05): the big beat sketch for his A/B (`src/big-beat-sketch.ts`)
  { name: 'rig', class: 'private', absent: 'the theme\'s own bass', written: 'never; kept as given, read as the plans are made (the private tier only): `2` (the bass on every kick, breathing once a bar)' },
  { name: 'snare', class: 'private', absent: 'the broken kit\'s own snare, refit to the big beat benchmark', written: 'never; kept as given, read as the plans are made (the private tier only): `a` (the break snare before the refit), `house` (the house snare at the broken kit too), `squash` (the refit squashed harder), `low` (the refit tuned low)' },
  { name: 'linelevel', class: 'private', absent: 'a struck saw bass line takes back on the trim the level its top adds over the plain sub', written: 'never; kept as given, audio only (the private tier only): `off` (the level as it played before round trance-bass-level, the take-back left off); any other value reads as absent' },
  { name: 'rootlevel', class: 'private', absent: 'Root under 100 % gives back on the trim the level its lean on the bass and the low shelf takes', written: 'never; kept as given, audio only (the private tier only): `off` (the level as it played before round root-level, the give-back left off); any other value reads as absent' },
  { name: 'loud', class: 'private', absent: 'the break kit\'s room under the limiter as its row sets it', written: 'never; kept as given in a dev or preview build: decibels (0-12) a theme the break kit plays is aimed and trimmed under the loudness model, 0 the model itself' },
  { name: 'kit', class: 'private', absent: 'the kit in front plays the break\'s kit, balance, room and bus', written: 'never; kept as given, read as the plans are made (the private tier only): `house` (the kit in front as it played before round breaks-kit: the house kick and hats, the balance, the room and no bus)' },
  { name: 'bus', class: 'private', absent: 'the kit\'s bus the row picks', written: 'never; kept as given, read as the plans are made (the private tier only): `a`, `b` or `c` (the break\'s bus lighter or heavier: the grit, the glue, the pump), `d` or `e` (the whole break roughed: sampled, driven, squashed, the bass driven), `off` (no bus)' },
  { name: 'hats', class: 'private', absent: 'the break kit\'s hats ring on to their next hit, and where the held rule glues the kit they are layered over it, never squeezed with it', written: 'never; kept as given, audio only (the private tier only): `b` (the held kit without its glue), `c` (the tails alone, the hats squeezed with the glued kit), `before` (the hats as they played before round breaks-hats), `short` or `long` (the tail rings to 20 dB under the hit, or falls slower); any other value reads as absent' },
  { name: 'held', class: 'private', absent: 'where a held layer leads a theme the break kit plays (it sounds through most of the first groove\'s first phrase), the theme keeps its own mix: its own bass line and entry, the ringing open hat, the held layers, keys and hats up against the kit, no pump', written: 'never; kept as given, read as the plans are made (the private tier only): `off` (the break kit\'s own mix there too)' },
  { name: 'voices', class: 'private', absent: 'a place\'s held lane, struck lane, bass and seam sweeps play the voices the house draws there', written: 'never; kept as given, read as the plans are made (the private tier only): `big` (where a place names voices of its own, they play in the house\'s place, drawn by the birds: a scene a theme, a family a lane, the letter the birds stand nearest)' },
  { name: 'mix', class: 'private', absent: 'the mix as the theme\'s place gives it', written: 'never; kept as given, read as the plans are made (the private tier only): the mix review\'s sketches, joined with a dot: `kick`, `kicksoft` (the house kick with a pitch sweep, full and half), `shelf` (the master\'s low shelf 3 dB further down), `mid` (its mid bell 3.5 dB down), `sublow` (the bass line a fourth down), `bassup` (a fifth up), `air` (the kit\'s short room longer and fuller)' },
  { name: 'reach', class: 'private', absent: 'the style\'s own reach (house-v2: 0, today\'s band); a release build never reads it', written: 'only by the private tier\'s slider in the machine view; kept as given' },
  // round audio-slack: a check's render made to fall behind, for the slowdown watch (`src/render-stress.ts`)
  { name: 'stress', class: 'view', absent: 'no stress', written: 'never; kept as given, read once as the context is made; never on a shared link' },
]);

export const ROW: Record<string, LinkRow> = Object.fromEntries(LINK_ROWS.map((r) => [r.name, r]));
export const SOUND = LINK_ROWS.filter((r) => r.class === 'sound').map((r) => r.name);

/**
 * **The engines a link can name, and what each reads a missing sound
 * parameter as.** The version token is what a link carries, the number bare
 * (`v=2`: Eugene, 09-23, *"just `?v=2&seed=5555`, the shortest form
 * possible"*); the strategy id is what the code calls it (`house-v2`). One row per strategy,
 * and `tools/check-link.ts` holds it to `STRATEGIES` both ways.
 *
 * `absent` is part of the engine and frozen with it: a link written under v2
 * that leaves `development` off means `base` for as long as v2 exists, even if
 * a later engine reads a missing development as something else. The spell's
 * absence is the engine's own house (`strategy.spell.HOUSE`), which the check
 * holds to house-v2's plan lock; the theme is written when it is not the first
 * (K34).
 */
export interface Version {
  ver: string;
  strategy: string;
  absent: { recipe: string | null; accompaniment: Accompaniment; development: Development };
}

export const VERSIONS: readonly Version[] = Object.freeze([
  Object.freeze({ ver: '1', strategy: 'house-v1', absent: Object.freeze({ recipe: null, accompaniment: 'base', development: 'base' }) }),
  Object.freeze({ ver: '2', strategy: 'house-v2', absent: Object.freeze({ recipe: null, accompaniment: 'base', development: 'base' }) }),
]) as readonly Version[];

/**
 * **The engine a bare link plays: house-v2, in every build** (Eugene, 09-23:
 * *"we should have the default engine as v2 for now"*). One named field, here
 * and nowhere else — not a build flag, and not the table's order: `VERSIONS`
 * keeps the record first because the composer's `DEFAULT_STRATEGY` (what an
 * absent strategy resolves to everywhere that is not a listener's address bar,
 * and which never moves) is the record, and `tools/check-link.ts` holds both.
 * A written link names its engine and does not care what this says; moving it
 * to a v3 some day moves bare links only, and the check's default-shift proof
 * is the promise that it moves nothing else.
 */
export const DEFAULT_VER = '2';

/** The strategy id a bare link plays: `DEFAULT_VER`'s. */
export function pageDefault(): string {
  return versionOf(DEFAULT_VER, VERSIONS)!.strategy;
}

/** The version a `v` value names: its number, or a strategy id as a fallback. */
export function versionOf(value: string | null | undefined, versions: readonly Version[] = VERSIONS): Version | null {
  const key = String(value ?? '').trim();
  if (!key) return null;
  return versions.find((v) => v.ver === key) ?? versions.find((v) => v.strategy === key) ?? null;
}

/** The token a strategy is written as; an id with no row is written as itself. */
export const verOf = (strategy: string, versions: readonly Version[] = VERSIONS): string =>
  versions.find((v) => v.strategy === strategy)?.ver ?? strategy;

/** The address, or a given query string, as parameters. The one place either is parsed. */
export function linkQuery(search?: string | null): URLSearchParams {
  return new URLSearchParams(search ?? (typeof location !== 'undefined' ? location.search : ''));
}

/**
 * One parameter as the address gives it, by a name the table has. For the
 * readers that validate their own values (`developmentFor` throws on a mode it
 * does not know, and a check holds it to that). A name with no row throws: a
 * parameter is read through the table or not at all.
 */
export function linkRaw(name: string, search?: string | null): string | null {
  if (!ROW[name]) throw new Error(`link: no row for ?${name}= in LINK_ROWS`);
  return linkQuery(search).get(name);
}

/**
 * A sound parameter as the page plays it: what the address says, or — where it
 * says nothing — what the link's engine reads a missing one as. The engine is
 * the one the link names, or the page's default for a bare link.
 */
export function linkValue(name: 'recipe' | 'accompaniment' | 'development', search?: string | null,
  opts: { pageDefault?: string; versions?: readonly Version[] } = {}): string | null {
  const raw = linkRaw(name, search);
  if (raw !== null) return raw;
  const versions = opts.versions ?? VERSIONS;
  const v = versionOf(linkRaw('v', search), versions) ?? versionOf(opts.pageDefault ?? pageDefault(), versions);
  return v ? v.absent[name] : null;
}
