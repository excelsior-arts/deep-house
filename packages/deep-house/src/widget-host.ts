// **The widget and the page that frames it** (round widget; `widget-mode.ts` says what the widget's page is). Only on
// a widget's page, and only where it is framed (`window.parent !== window`), the page and its host speak in messages of
// one shape, versioned: `{ deepHouse: 1, kind, … }`. `notes/rounds/widget.md` is the contract a host is built from.
//
// In, heard only from the window that frames this page (`event.source === window.parent`), from any origin, since
// nothing here is private and the commands are the ones a hand on the ring has, plus a level; a kind not known here is
// left alone:
//   `play`, `pause`, `next`   what the ring's own keys do (`WidgetRing`, ring.ts: the same calls, no second road)
//   `track { value, from }`   the playlist's track of that number, from one: mixed in while the set sounds, and while it
//                             does not, the track Play will start; `from: 'main'` enters at its first main part
//   `mixsec` on `track` and `next`  how long this one change takes, in seconds until the arriving track takes over, 1 to 30;
//                             without it, or where it is no number, the address's `mixsec`, and without that the page's own 14
//   `volume { value }`        the level the page leaves at, 0 to 1, eased so it never clicks (`control.setLevel`)
//
// Out, to the window that frames this page, for any origin:
//   `ready { version, protocol }`   once it can take commands
//   `state { playing, line, link, index, count }` on every change: whether it sounds, the line under the ring as the
//                                   page words it (a playlist's name and "2 of 5"), or null where none is drawn, the
//                                   page's own link to the track that plays, for the host to offer in a new tab, and the
//                                   line's two numbers (the place from one, the tracks), null outside a playlist
//   `pressed`                       a hand pressed anything in the frame (the host may take its keyboard back)
//   `blocked`                       `play` was asked and the browser would not start sound without a press inside the
//                                   frame; the start is let go, so the ring shows Play, and a press on it starts
//   `failed { reason }`             the page cannot play at all

import type { Control, Readout } from './control.ts';
import { mixSecOf } from './performance.ts';
import { cleanLink } from './share-link.ts';

/** The ring's own answers to its keys (ring.ts), so a message is the press it names and nothing else. */
export interface WidgetRing {
  /** whether the ring draws the set as sounding (a start asked counts, as on its key) */
  sounding(): boolean;
  /** the key at twelve, pressed: Play where it shows Play, Pause where it shows Pause */
  toggle(): void;
  /** the Next key, pressed; `mixsec` is how long this one change takes (`null`: as the page has it) */
  next(mixsec: number | null): void;
}

/** The protocol's number: a message without it, or with another, is not this page's. */
export const PROTOCOL = 1;
/**
 * **How long a `play` waits before it says `blocked`** (ms): a context the browser lets start is running well inside
 * this (80 ms to a second after the resume, measured headless in K42); one still suspended at the end of it is waiting
 * for a press inside the frame, which is what the host is told.
 */
const BLOCKED_MS = 1200;

type Said = { kind: string; [k: string]: unknown };

/** How long the page waits for its grounds to read clear before it shows itself anyway (ms). */
const CLEAR_WAIT_MS = 4000;

/**
 * **Shown once drawn** (the owner, 12-19: "maybe there's still a way to always start in transparent mode so there was
 * no blink in the background whatsoever"). The head's script holds the widget's root see-through (`index.html`). It is
 * let go at the first animation frame at which the ring has drawn (the ring's own frame runs first in each, since it
 * asked first) and the page's grounds read clear, so a ground some sheet still lays over the page (a dark-theme
 * extension's own, before it has read the page's lock) is never shown; failing that, after `CLEAR_WAIT_MS`. Resolves a
 * frame later, when the ring is on the screen. Animation frames come whether or not the frame has the focus.
 */
export function whenDrawn(): Promise<void> {
  const root = document.documentElement;
  // a ground reads clear when it paints nothing (the body's own backdrop, `back=disc`, is the host's ask and counts)
  const clear = (e: Element | null) => {
    if (!e || (e === document.body && root.dataset.back === 'disc')) return true;
    const c = getComputedStyle(e);
    return c.backgroundImage === 'none' && /^(transparent|rgba\(.*,\s*0\))$/.test(c.backgroundColor);
  };
  const t0 = performance.now();
  return new Promise((done) => {
    const look = () => {
      if (!(clear(root) && clear(document.body) && clear(document.getElementById('stage'))) && performance.now() - t0 < CLEAR_WAIT_MS) {
        requestAnimationFrame(look);
        return;
      }
      root.style.removeProperty('opacity');
      requestAnimationFrame(() => done());
    };
    requestAnimationFrame(look);
  });
}

export function startWidgetHost(control: Control, ring: WidgetRing): void {
  const drawn = whenDrawn();
  let framed = false;
  try { framed = window.parent !== window; } catch (e) { framed = true; }
  if (!framed) return;
  const post = (kind: string, more: Record<string, unknown> = {}) => {
    try { window.parent.postMessage({ deepHouse: PROTOCOL, kind, ...more }, '*'); } catch (e) { /* a parent gone */ }
  };

  // ---- what the page says --------------------------------------------------------------------------------------
  const lineEl = document.getElementById('nowList');
  /** the line under the ring as the playlists drew it: its name and its place, or null where it is not drawn */
  const lineNow = (): string | null => {
    if (!lineEl || lineEl.hidden) return null;
    const parts = [lineEl.querySelector('.nlName'), lineEl.querySelector('.nlOf')].map((n) => (n?.textContent ?? '').trim()).filter(Boolean);
    return parts.length ? parts.join(' · ') : null;
  };
  /**
   * **The page's own link to what plays** (the owner, 12-19: "it will give them the URL for the same song to open in a
   * new browser tab, so they can potentially get to know the Deep House audio product as well"): the track's rows and
   * nothing else, on this page's own address, as Share's Copy link writes it (`cleanLink`); never the widget's view
   * rows, so it opens the page itself. From the track's start: a time would make every second a change of state.
   */
  const linkNow = (): string | null => {
    try { return cleanLink(control.linkPlaying(), `${location.origin}${location.pathname}`); } catch (e) { return null; }
  };
  let saidPlaying: boolean | null = null;
  let saidLine: string | null | undefined;
  let saidLink: string | null | undefined;
  let saidPlace: string | null = null;
  const sayState = (r: Readout | null = control.readout()) => {
    const playing = !!r && r.playing && !r.starting;
    const line = lineNow();
    const link = linkNow();
    const place = control.listPlace;
    const placeKey = place ? `${place.index}/${place.count}` : '';
    if (playing === saidPlaying && line === saidLine && link === saidLink && placeKey === saidPlace) return;
    saidPlaying = playing;
    saidLine = line;
    saidLink = link;
    saidPlace = placeKey;
    post('state', { playing, line, link, index: place?.index ?? null, count: place?.count ?? null });
  };

  // ---- a play the host asked for -------------------------------------------------------------------------------
  /** a `play` asked and not yet heard: when it was asked, and whether `blocked` has been said for it */
  let asked: { at: number; timer: number } | null = null;
  const ctxState = (): string => {
    const c = (control.state as { ctx?: AudioContext | null }).ctx;
    return c ? c.state : 'none';
  };
  function watchStart(r: Readout): void {
    if (!asked) return;
    if (r.playing && !r.starting) { clearTimeout(asked.timer); asked = null; return; }
    // a start that ended without a set, with a context that runs: not the browser's refusal, the page's
    if (!r.starting && !r.playing && ctxState() === 'running') {
      clearTimeout(asked.timer);
      asked = null;
      post('failed', { reason: 'start' });
    }
  }
  function askPlay(): void {
    if (ring.sounding()) return;
    if (asked) clearTimeout(asked.timer);
    ring.toggle();
    const mine = { at: performance.now(), timer: 0 };
    asked = mine;
    mine.timer = window.setTimeout(() => {
      if (asked !== mine) return;
      asked = null;
      const r = control.readout();
      if (r && r.playing && !r.starting) return;
      if (ctxState() === 'running') return;   // still building: it is not the browser holding it
      // **Let go, and say so**: the start would wait for a press anyway, and while it waits the ring's key shows
      // Pause, so the press the host asks for would pause it. Let go, the key shows Play and one press starts.
      if (ring.sounding()) control.stop();
      post('blocked');
    }, BLOCKED_MS);
  }

  /** the length a message states for its own change: a number, clamped as the address's is; anything else states none */
  const lengthOf = (d: Said): number | null => (typeof d.mixsec === 'number' ? mixSecOf(d.mixsec) : null);
  window.addEventListener('message', (e: MessageEvent) => {
    if (e.source !== window.parent) return;
    const d = e.data as Said | null;
    if (!d || typeof d !== 'object' || d.deepHouse !== PROTOCOL || typeof d.kind !== 'string') return;
    switch (d.kind) {
      case 'play': askPlay(); break;
      case 'pause': if (asked) { clearTimeout(asked.timer); asked = null; } if (ring.sounding()) ring.toggle(); break;
      case 'next': ring.next(lengthOf(d)); break;
      case 'track': if (typeof d.value === 'number') control.pickTrack(d.value, d.from === 'main', lengthOf(d)); break;
      case 'volume': { const v = Number(d.value); if (Number.isFinite(v)) control.setLevel(v); break; }
      default: break;   // a kind this page does not know: a newer host's, left alone
    }
  });

  // ---- a hand in the frame -------------------------------------------------------------------------------------
  const pressed = () => post('pressed');
  document.addEventListener('pointerdown', pressed, { capture: true });
  document.addEventListener('keydown', pressed, { capture: true });

  // ---- ready ---------------------------------------------------------------------------------------------------
  // said first, then the state as it stands, then every change of it
  // (commands are taken from here on; `ready` says the ring is on the screen, so a host may show the frame then)
  const Ctor = window.AudioContext || (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  void drawn.then(() => {
    post('ready', { version: typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '', protocol: PROTOCOL });
    control.subscribe((r) => { sayState(r); watchStart(r); });
    if (lineEl && typeof MutationObserver === 'function') {
      new MutationObserver(() => sayState()).observe(lineEl, { attributes: true, childList: true, subtree: true, characterData: true });
    }
    if (!Ctor) post('failed', { reason: 'audio' });
  });
}
