// **The hats' tails, hit by hit** (round breaks-hats, 11-23): a lab tool, in no gate.
// Plans a link's theme as the page plays it and either lists what it strikes on the top (`--mode events`), or renders a
// window of it (`--mode render`) as stems: the kit's hats alone, the drums (kick, snare, clap, hats, percussion), and the
// mix, each a 32-bit float WAV at 48 kHz, with the hat events' times beside them, for `ops/breaks-hats-pics.py`.
//
//   node tools/breaks-hats-probe.ts --site <built site> --port 7521 --links "name|link;name|link" --mode events|render
//        [--bars 8:10 (from:count, per link: "name|link|from:count")] [--stems hats,drums,mix,nohats,mixnohats,hit0..]
//        [--patch '<json merged into the program's settings, null takes a key away>'] --out <dir>
//
// Silent: headless Chromium with --mute-audio, the page at out=silent, everything rendered offline.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { playwright, launchOptions, bodyOf, renice } from '@deep-house/engine/harness';

const arg = (k: string, d: string | null = null) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };

type Job = { name: string; seed: string; theme: number; search: string; from: number | null; count: number };

function jobs(): Job[] {
  const out: Job[] = [];
  for (const x of arg('links')!.split(/\s*;\s*/).filter(Boolean)) {
    const [name, l, w] = x.split('|');
    const s = l.includes('?') ? l.slice(l.indexOf('?') + 1) : l;
    const q = new URLSearchParams(s);
    const [from, count] = (w ?? arg('bars', '-1:2')!).split(':').map(Number);
    out.push({ name, seed: q.get('seed')!, theme: Math.max(0, Number(q.get('theme') || 1) - 1), search: `?${s}`, from: from < 0 ? null : from, count });
  }
  return out;
}

/** Runs in the page. */
const PAGE = async (job: Job & { mode: string; stems: string[]; patch: any }) => {
  const D = (window as any).deepHouse;
  const cast = D.recipesFor({ masterSeed: job.seed, strategy: 'house-v2', search: job.search });
  const opts = { strategy: 'house-v2', search: job.search, spell: cast.spell, recipe: cast.track };
  const track = D.planTheme(job.seed, job.theme, opts);
  const program = D.programOf(track);
  const bs = track.barSeconds;
  const sections = track.arrangement.sections.map((s: any) => ({ kind: s.kind, startBar: s.startBar, bars: s.bars }));
  const topish = (e: any) => /hat|ride|crash|cymbal|shaker|tick|top/i.test(`${e.voice} ${e.layer}`);
  const kitOf = (e: any) => (/^hat/.test(e.voice) || e.voice === 'ride') && !String(e.by ?? '').startsWith('top-voices/');
  if (job.mode === 'events') {
    const count = new Map<string, any>();
    for (const e of track.events) {
      if (!topish(e)) continue;
      const k = `${e.voice}|${e.layer}|${e.by ?? ''}`;
      const c = count.get(k) ?? { voice: e.voice, layer: e.layer, by: e.by ?? null, n: 0, keys: new Set<string>(), first: e.t, sample: null as any };
      c.n++; for (const kk of Object.keys(e)) c.keys.add(kk); if (!c.sample) c.sample = e;
      count.set(k, c);
    }
    const pe = program.events.filter((e: any) => /hat|ride|crash|cymbal|shaker/i.test(e.voice)).slice(0, 6);
    const settings = program.settings ?? track.settings ?? null;
    return { bpm: track.bpm, barSeconds: bs, bars: track.bars, sections, place: track.place ?? track.placeId ?? null,
      events: [...count.values()].map((c) => ({ ...c, keys: [...c.keys] })), programSample: pe,
      programKeys: Object.keys(program), hats: settings?.hats ?? null, kitHats: settings?.kitHats ?? settings?.hatsKit ?? null,
      settingsKeys: settings ? Object.keys(settings) : null, master: settings?.master ?? null, sidechain: settings?.sidechain ?? null,
      kitLines: Object.keys(program.automation ?? {}).filter((k) => /kit|duck|tops|glue/i.test(k)) };
  }
  // render: a window of bars, as stems
  let from = job.from;
  if (from == null) { const m = sections.filter((s: any) => /main|drop/.test(s.kind)).sort((a: any, b: any) => b.bars - a.bars)[0]; from = m.startBar; }
  const t0 = from! * bs, t1 = Math.min((from! + job.count) * bs, program.duration);
  const kitTimes = new Map<string, number[]>();
  for (const e of track.events) if (kitOf(e)) (kitTimes.get(e.voice) ?? kitTimes.set(e.voice, []).get(e.voice)!).push(e.t);
  const isKit = (e: any) => { const ts = kitTimes.get(e.voice); if (!ts) return false; const t = e.t + t0; return ts.some((x) => Math.abs(x - t) < 1e-3); };
  const drumLayers = new Set(['kick', 'snare', 'clap', 'hats', 'hat', 'perc', 'shaker', 'sixteenths', 'drums', 'toms', 'cymbals', 'ride', 'crash']);
  const isDrum = (e: any) => drumLayers.has(e.layer) || /^(kick|snare|clap|hat|ride|crash|rim|tom|shaker|perc|conga|bongo|tick|wood|cowbell|tamb)/i.test(e.voice);
  const sr = 48000;
  const out: Record<string, string[]> = {};
  const enc = (chs: Float32Array[]) => {
    const n = chs[0].length, f = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { f[2 * i] = chs[0][i]; f[2 * i + 1] = chs[1][i]; }
    const bytes = new Uint8Array(f.buffer); const chunks: string[] = [];
    for (let o = 0; o < bytes.length; o += 1 << 20) { let s = ''; const end = Math.min(bytes.length, o + (1 << 20)); for (let i = o; i < end; i += 4096) s += String.fromCharCode(...bytes.subarray(i, Math.min(end, i + 4096))); chunks.push(btoa(s)); }
    return chunks;
  };
  // `--patch '{"master":{"kitBus":{"glue":null}}}'`: the program's settings with a measured move on them (null takes a key away)
  const merge = (a: any, b: any): any => { if (b === null) return undefined; if (typeof b !== 'object' || Array.isArray(b) || typeof a !== 'object' || a == null) return b;
    const o = { ...a }; for (const [k, v] of Object.entries(b)) { const m = merge(a[k], v); if (m === undefined) delete o[k]; else o[k] = m; } return o; };
  const sliced = D.sliceProgram(program, { from: t0, to: t1, tail: 0.01 });
  const base = job.patch ? { ...sliced, settings: merge(sliced.settings, job.patch) } : sliced;
  const hatEvents: any[] = [];
  for (const e of base.events) if (isKit(e) || /hat|ride|crash|cymbal/i.test(e.voice)) hatEvents.push({ t: e.t, voice: e.voice, kit: isKit(e), vel: e.vel ?? e.p?.vel ?? null, gain: e.gain ?? e.p?.gain ?? null, t10: e.t10 ?? e.p?.t10 ?? null, p: e.p ?? e.params ?? null });
  for (const which of job.stems) {
    let p = base;
    if (which === 'hats') p = { ...base, events: base.events.filter((e: any) => isKit(e)).map((e: any, i: number) => ({ ...e, i })) };
    else if (which === 'tops') p = { ...base, events: base.events.filter((e: any) => /hat|ride|crash|cymbal|shaker/i.test(e.voice)).map((e: any, i: number) => ({ ...e, i })) };
    // one kit strike alone (`hit3`: the window's fourth), for its envelope without the next strike over its tail
    else if (/^hit\d+$/.test(which)) { const k = +which.slice(3), e = base.events.filter((e: any) => isKit(e))[k]; p = { ...base, events: e ? [{ ...e, i: 0 }] : [] }; }
    // the drums and the mix without the kit's hats: drums - nohats is the hats as the bus plays them beside the kick and snare
    else if (which === 'nohats') p = { ...base, events: base.events.filter((e: any) => isDrum(e) && !isKit(e)).map((e: any, i: number) => ({ ...e, i })) };
    else if (which === 'mixnohats') p = { ...base, events: base.events.filter((e: any) => !isKit(e)).map((e: any, i: number) => ({ ...e, i })) };
    else if (which === 'drums') p = { ...base, events: base.events.filter((e: any) => isDrum(e)).map((e: any, i: number) => ({ ...e, i })) };
    if (!p.events.length) continue;
    const buf = await D.renderProgram(p, { sampleRate: sr });
    out[which] = enc([buf.getChannelData(0), buf.getChannelData(1)]);
  }
  return { bpm: track.bpm, barSeconds: bs, from, count: job.count, t0, sections, hatEvents, eventSample: base.events.slice(0, 3), wavs: out };
};

function wavF32(chunks: string[], sr = 48000): Buffer {
  const pcm = Buffer.concat(chunks.map((x) => Buffer.from(x, 'base64')));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * 8, 28); h.writeUInt16LE(8, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

async function main() {
  const site = path.resolve(arg('site')!), port = +arg('port', '7521')!, outDir = path.resolve(arg('out')!), mode = arg('mode', 'events')!;
  const stems = arg('stems', 'hats,drums,mix')!.split(',');
  fs.mkdirSync(outDir, { recursive: true });
  const server = http.createServer((req, res) => {
    const name = decodeURIComponent(new URL(req.url!, `http://127.0.0.1:${port}`).pathname);
    const file = path.join(site, name === '/' ? '/index.html' : name);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': file.endsWith('.html') ? 'text/html' : /\.(m?js|ts)$/.test(file) ? 'text/javascript' : file.endsWith('.json') ? 'application/json' : file.endsWith('.css') ? 'text/css' : file.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream' });
    res.end(bodyOf(file));
  });
  await new Promise<void>((r) => server.listen(port, '127.0.0.1', () => r()));
  const { pw } = await playwright();
  const opts = launchOptions('chromium');
  const browser = await pw.chromium.launch({ ...opts, args: [...(opts.args || []), '--disable-gpu', '--mute-audio'] });
  renice(browser);
  const facts: any[] = [];
  for (const j of jobs()) {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${port}/index.html?out=silent`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => (window as any).deepHouse, { timeout: 60000 });
    await page.evaluate(() => { (window as any).requestAnimationFrame = () => 0; });
    renice(browser);
    try {
      const r = await page.evaluate(PAGE, { ...j, mode, stems, patch: arg('patch') ? JSON.parse(arg('patch')!) : null });
      const slug = j.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (mode === 'render') {
        const { wavs, ...rest } = r;
        for (const [k, v] of Object.entries(wavs as Record<string, string[]>)) fs.writeFileSync(path.join(outDir, `${slug}-${k}.wav`), wavF32(v));
        facts.push({ ...j, slug, ...rest });
        console.log(`${j.name}: bars ${rest.from}..${rest.from + rest.count}, ${rest.hatEvents.length} hat hits, stems ${Object.keys(wavs).join(' ')}`);
      } else { facts.push({ ...j, slug, ...r }); console.log(`${j.name}: ${r.events.length} top voices`); }
    } catch (e) { console.log(`${j.name}: FAILED ${String((e as Error).message || e).slice(0, 400)}`); }
    await page.close();
  }
  await browser.close();
  server.close();
  fs.writeFileSync(path.join(outDir, `facts-${mode}.json`), JSON.stringify(facts, null, 1) + '\n');
  console.log(`wrote ${outDir}`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
