// **Where a voice's top ends** (round eli-build-filter, 11-11): the corner over which a low-pass finds a thousandth of
// the voice's power (−30 dB), measured off the page as it plays the voice, and written on the rows as `topHz`.
//
// Why: a filter the form moves on the melodic bus (the breakdown's opening carried on the bus, the build's macro
// opening) moves the voices under its corner and nothing else. A voice whose body is computed dark (an amp and a
// cabinet, a tape, a sampler: its top baked into the buffer) has nothing over 4-5 kHz, so the last octaves of an opening
// written for the house's strings and piano move nothing on it: Drive - Eli's Ignition's breakdown stopped opening four
// bars before its build under the place's tape pad. The generator reads the fact and lays the opening inside the band
// the bus's voices have (`castTopOf`, `fitToCast` in src/sweep.ts).
//
// Measured for the voices a place's own row draws on the melodic bus (`recipes/arrangement/place-voices.json`): their
// top is the row's, whatever the room. The house's voices get their air from the room (the strings' breath, the piano's
// hammer are a place's writing), so no one number is theirs; they carry no fact, and a bus with one on it is open.
//
//   node tools/voice-tops.ts --site <private build> --port 7798            measure, print the table
//   node tools/voice-tops.ts --site <private build> --port 7798 --write    ...and write `topHz` on the rows
//   node tools/voice-tops.ts --site <dir> --port 7798 --only-also --also strings,brightPianoBreak --link '<link>'
//                                         other voices (a house voice by its timbre), for a report; never written
//
// The page is the link's (default: a Breaks theme with the place's voices), so the room is a place's own. Each voice
// plays the link's own notes of its layer (the pad's chord at the breakdown's second half, the keys' riff at the
// build), its sends off, through the theme's graph with no automation; the window is two bars from the first note.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveSite } from './imprint/render.ts';
import { playwright, launchOptions, renice } from '@deep-house/engine/harness';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SOUNDS = path.join(HERE, '..', '..', 'engine', 'sounds');
const PLACE_VOICES = path.join(HERE, '..', 'recipes', 'arrangement', 'place-voices.json');
const arg = (k: string, d: string | null = null) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const site = arg('site')!, port = +arg('port', '7798')!;
const link = arg('link', 'seed=1&v=2&theme=16&spell=ro:0.76,gl:0.20,sp:1.00')!;
const write = process.argv.includes('--write');
const also = (arg('also', '') ?? '').split(',').filter(Boolean);
/** the share of the power a low-pass at the top may take */
export const TOP_SHARE = 0.001;
/** the top is rounded to this many hertz, so a render's last bits never move a row */
const ROUND_HZ = 50;
/** the layers on the melodic bus whose notes the form's filters move (the bass is the floor, the fx are gestures) */
const LAYERS = ['pad', 'keys'];

// every sound row, by id
const rows = new Map<string, { file: string; row: any }>();
for (const dir of fs.readdirSync(SOUNDS)) {
  const d = path.join(SOUNDS, dir);
  if (!fs.statSync(d).isDirectory()) continue;
  for (const f of fs.readdirSync(d)) {
    if (!f.endsWith('.json')) continue;
    const file = path.join(d, f);
    const row = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (row.kind === 'sound') rows.set(row.id, { file, row });
  }
}
// the voices the place rows draw
const drawn = new Set<string>();
const walk = (o: unknown): void => {
  if (Array.isArray(o)) { o.forEach(walk); return; }
  if (!o || typeof o !== 'object') return;
  for (const [k, v] of Object.entries(o)) { if ((k === 'v' || k === 'clean') && typeof v === 'string') drawn.add(v); else walk(v); }
};
walk(JSON.parse(fs.readFileSync(PLACE_VOICES, 'utf8')));
const placeVoices = [...drawn].filter((v) => LAYERS.includes(rows.get(v)?.row.descriptor?.layer)).sort();
const wanted = process.argv.includes('--only-also') ? also : [...placeVoices, ...also];

const RENDER = async (job: { voice: string; layer: string; bus: string; level: string; timbre: string | null }) => {
  const dh = (window as any).deepHouse; const program = dh.programOf(dh.track); const bs = program.barSeconds;
  // the link's own notes of the layer: its first chord at or after the breakdown's middle for a held layer, the build's riff for the keys
  const secs = dh.track.arrangement.sections; const kind = job.layer === 'pad' ? 'breakdown' : 'build';
  const sec = secs.find((s: any) => s.kind === kind) ?? secs.find((s: any) => s.kind === 'main');
  const from = (job.layer === 'pad' ? sec.startBar + Math.floor(sec.bars / 2) : sec.startBar) * bs;
  const first = program.events.find((e: any) => e.layer === job.layer && typeof e.p?.midi === 'number' && e.t >= from - 1e-6);
  if (!first) return null;
  const t0 = first.t, t1 = t0 + 2 * bs;
  const notes = program.events.filter((e: any) => e.layer === job.layer && typeof e.p?.midi === 'number' && e.t >= t0 - 1e-6 && e.t < t1);
  const events = notes.map((e: any, i: number) => {
    const { fx: _fx, reverb: _r, delay: _d, hall: _h, room: _o, ...p } = e.p;
    return { ...e, i, voice: job.voice, bus: job.bus, level: job.level, t: e.t - t0, onset: e.onset - t0, duck: false,
      p: { ...p, ...(job.timbre ? { timbre: job.timbre } : {}), reverb: 0, delay: 0 } };
  });
  const slice = { ...program, events, automation: [], duck: [], duration: t1 - t0 + 0.5 };
  const buf = await dh.renderProgram(slice, { sampleRate: 48000 });
  const L = buf.getChannelData(0), R = buf.getChannelData(1), n = Math.round((t1 - t0) * 48000);
  const m = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = 0.5 * (L[i] + R[i]);
  const bytes = new Uint8Array(m.buffer); let s = '';
  for (let i = 0; i < bytes.length; i += 4096) s += String.fromCharCode(...bytes.subarray(i, Math.min(bytes.length, i + 4096)));
  return { b64: btoa(s), notes: events.length };
};

/** The power spectrum of one window (Hann, zero-padded to a power of two), by an in-place radix-2 transform. */
function power(x: Float32Array): { p: Float64Array; hz: number } {
  let N = 1; while (N < x.length) N <<= 1;
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0; i < x.length; i++) re[i] = x[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (x.length - 1)));
  for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= N; len <<= 1) {
    const a = (-2 * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < N; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
  const p = new Float64Array(N / 2); for (let i = 0; i < N / 2; i++) p[i] = re[i] * re[i] + im[i] * im[i];
  return { p, hz: 48000 / N };
}
/** The corner over which the share `TOP_SHARE` of the power above 200 Hz lies. */
function topOf(x: Float32Array): number {
  const { p, hz } = power(x);
  const lo = Math.ceil(200 / hz);
  let all = 0; for (let i = lo; i < p.length; i++) all += p[i];
  let above = 0;
  for (let i = p.length - 1; i >= lo; i--) { above += p[i]; if (above >= TOP_SHARE * all) return Math.round((i * hz) / ROUND_HZ) * ROUND_HZ; }
  return 0;
}

const server = await serveSite(port, site) as { close: () => void };
const { pw } = await playwright();
const opts = launchOptions('chromium');
const browser = await pw.chromium.launch({ ...opts, args: [...(opts.args || []), '--disable-gpu', '--mute-audio'] });
renice(browser);
const found: Record<string, number> = {};
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${port}/index.html?out=silent&${link}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => (window as any).deepHouse?.track?.arrangement, null, { timeout: 60000 });
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  for (const v of wanted) {
    // a house voice asked by its timbre (`strings`) plays through the voice that renders it
    const own = rows.get(v)?.row;
    const host = own ? null : [...rows.values()].find((r) => r.row.descriptor?.timbres?.[v])?.row;
    const d = (own ?? host)?.descriptor;
    if (!d) { console.log(`${v}: no row`); continue; }
    const r = await page.evaluate(RENDER, { voice: (own ?? host).id, layer: d.layer, bus: d.bus, level: d.level, timbre: host || (d.timbres?.[v] && d.layer === 'pad') ? v : null });
    if (!r) { console.log(`${v}: the link plays no ${d.layer} notes`); continue; }
    const top = topOf(new Float32Array(new Uint8Array(Buffer.from(r.b64, 'base64')).buffer));
    found[v] = top;
    const facts = d.timbres?.[v] ?? {};
    console.log(`${v.padEnd(22)} ${String(d.layer).padEnd(5)} ${String(top).padStart(6)} Hz   (its corner ${facts.brightnessHz ?? '-'} Hz, ${r.notes} notes)${placeVoices.includes(v) ? '' : '   not written: a house voice'}`);
  }
} finally { await browser.close(); server.close(); }

if (write) {
  // written into the row's text beside the timbre's brightness, so the row's own spelling of its numbers stands
  let n = 0;
  for (const v of placeVoices) {
    const top = found[v];
    const rec = rows.get(v);
    if (!top || !rec?.row.descriptor?.timbres?.[v] || rec.row.descriptor.timbres[v].topHz === top) continue;
    const text = fs.readFileSync(rec.file, 'utf8');
    const at = text.indexOf(`"${v}": {`, text.indexOf('"timbres": {'));
    const close = text.indexOf('}', at);
    const block = text.slice(at, close);
    const had = /\n(\s*)"topHz": [\d.]+,/.exec(block);
    const bright = /\n(\s*)"brightnessHz": [\d.]+,/.exec(block);
    if (at < 0 || (!had && !bright)) { console.log(`${v}: no timbre block to write in`); continue; }
    const next = had ? block.replace(had[0], `\n${had[1]}"topHz": ${top},`) : block.replace(bright![0], `${bright![0]}\n${bright![1]}"topHz": ${top},`);
    fs.writeFileSync(rec.file, text.slice(0, at) + next + text.slice(close));
    n++;
  }
  console.log(`wrote topHz on ${n} rows`);
}
