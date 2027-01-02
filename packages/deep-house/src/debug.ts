import { strategyById } from './strategies/index.ts';
// The automation surface. Both faces install the same one, so a headless
// check can render bars and inspect the plan whichever page it opened.

import { generate } from './generator.ts';
import { settingsOf } from '@deep-house/engine/settings';
import { renderProgram } from '@deep-house/engine/scheduler';
import { compilePerformance, sliceProgram, programOf, sameFormTime } from './performance.ts';
import { planHere } from './plan-ask.ts';
import { planOffThread } from './plan-off-thread.ts';
import { schedule, firstEvent, offsetGrid } from '@deep-house/engine/schedule';
import { VOICES } from '@deep-house/engine/voices';
import { createMix, planTheme, recipesFor, renderMix, renderTrack, STYLE } from './mix.ts';
import { lateInfo, leadStats } from '@deep-house/engine/dsp';
import { dropInfo, spanning } from '@deep-house/engine/deck';
import { pianoCacheStats } from '@deep-house/engine/voices';
import { clockSource } from '@deep-house/engine/clock';
// The machine view's own meters, on the surface for one reason: the gate that
// proves they are not in the record renders a window of music twice, once with
// every one of them attached, and a scenario serialised into the page cannot
// import a module of ours. It is the *same* function the view calls, which is
// the whole point — a gate that attached its own analysers would prove a thing
// about analysers and nothing about the view.
import { attachTaps } from '@deep-house/engine/taps';
import type { GenerateOptions, Track } from './generator.ts';
import type { PlannedTheme } from './performance.ts';
import type { Control } from './control.ts';

export function installDebug(control: Control) {
  const surface = {
    // The record's music, house-v1 (`DEFAULT_STRATEGY`), and a `generate` bound
    // to it: a caller from outside the bundle — a scenario, the scene gate —
    // asks for a theme without naming a style. It is not what a bare link plays
    // (that is house-v2, `DEFAULT_VER`); a caller that wants the page's engine
    // passes its `style` (R129 of the reconciled review of 09-24).
    style: STYLE,
    generate: (opts: Partial<GenerateOptions> = {}) => generate({ style: STYLE, ...opts }),
    renderTrack,
    // The performance compiler and its two consumers, for the scene gate: a
    // theme is compiled once, a window of the program is sliced out of it and
    // that window is what gets rendered and metered. The suite used to slice
    // the *plan* and let the stage run again on a list nobody would play.
    compilePerformance,
    sliceProgram,
    renderProgram,
    planTheme,
    // **The planner's two halves** (the planning perf round, 10-12): a plan made
    // on this thread with the room's bypass folded in, and the same request
    // asked of the planner's worker, so a check can hold one to the other in
    // the browser that runs them (`tools/plan-perf.ts --identity`).
    planHere,
    planOffThread,
    // where a pull in place enters the plan it asked (`sameFormTime`): the second a pause keeps of a pull's
    // landing, read by a scenario against the transport's own (pause-smooth, 10-26)
    sameFormTime,
    programOfPlan: programOf,
    generationOf: (strategy: string) => strategyById(strategy).generation,
    recipesFor,
    renderMix,
    // A second set in the same context, for the transport scenarios: two rooms
    // at once is the thing round C's settings ownership is for, and from a
    // built page there is no `import '/src/mix.ts'` to reach for.
    createMix,
    // The room a plan is played in, as the frozen value `makeDeck`
    // and `renderTrack` each resolve for themselves. Before round C the live
    // table was not reachable from a built page at all and a scenario had to
    // infer the room from the track's overrides; this is the thing itself.
    settingsOf: (track: PlannedTheme) => settingsOf(track),
    // The program a plan plays as, compiled in its own room the way a deck,
    // the player and a render each compile it.
    programOf: (track: PlannedTheme) => compilePerformance(track, settingsOf(track)),
    // The one scheduling contract, and the registry of voice functions a
    // schedule is fired into. A transport scenario asks the first for what an
    // offline render of a theme would play and watches the second to see what a
    // live deck actually played, which is the only way to compare the two from
    // outside: both engines look a voice up in this very object at fire time.
    schedule,
    firstEvent,
    offsetGrid,
    // The notes a start inside a theme sounds first (D1b): what a deck laid
    // out from a point fires before the schedule, as copies that begin there.
    spanning,
    attachTaps,
    voices: VOICES,
    control,
    get mix() {
      return control.mix;
    },
    get track() {
      return control.track;
    },
    get state() {
      return control.state;
    },
    get readout() {
      return control.readout();
    },
    seekToBar(bar: number) {
      return control.seekToBar(bar);
    },
    // Notes the scheduler reached late, and the last one's shift, for the
    // bench; the lead the scheduler is managing; where the ticks come from.
    get late() {
      return lateInfo();
    },
    get leads() {
      return leadStats();
    },
    // What a stall cost: events the pump found more than a bar behind the
    // render head and dropped rather than fired at the head in a burst.
    get dropped() {
      return dropInfo();
    },
    // What the piano's string cache had to do, and how much of it was done
    // under the scheduler rather than ahead of it: `live` is the counter a
    // transport scenario watches, because a move that waits for the theme it
    // is going to never moves it.
    get piano() {
      return pianoCacheStats();
    },
    get clock() {
      return clockSource();
    },
  };
  window.deepHouse = surface;
  return surface;
}

export default installDebug;
