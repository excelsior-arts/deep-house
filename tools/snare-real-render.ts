// snare-real (11-05), scratch: windows of a link's theme rendered on a built site, headless and silent (an
// OfflineAudioContext on the `out=silent` page), for the round's page and its pair checks. A trimmed copy of the
// piano-pool renderer with:
//   - `remap`: a voice to the voice it plays as ({ snareBreak: 'snareOld', snare: 'snareOld' } is local's snare);
//   - `down`: dB off the theme's trim, so a stem is read under the limiter;
//   - `only`: the layers kept (the kit alone: ['kick', 'clap', 'hats', 'shaker', 'perc']); `voices`: a regex of voices.
//
//   node tools/snare-real-render.ts <site> <port> <out> <jobs.json>
//
// jobs.json: [{ name, link, fromBar, toBar, remap?, only?, voices? }]
import fs from 'node:fs';
import { serveSite, openPage } from '../packages/deep-house/tools/imprint/render.ts';
import { recipesFor } from '../packages/deep-house/src/mix.ts';
import { linkRead } from '../packages/deep-house/src/link.ts';

const [site, port, out, jobsFile] = [process.argv[2], +process.argv[3], process.argv[4], process.argv[5]];
const jobs = JSON.parse(fs.readFileSync(jobsFile, 'utf8'));
fs.mkdirSync(out, { recursive: true });

const RENDER = async (job: any) => {
  const dh = (window as any).deepHouse;
  const t = dh.planTheme(job.seed, job.theme, job.opts);
  let program = dh.programOf(t);
  if (job.remap) program = { ...program, events: program.events.map((e: any) => job.remap[e.voice] ? { ...e, voice: job.remap[e.voice] } : e) };
  if (job.voices) { const re = new RegExp(job.voices); program = { ...program, events: program.events.filter((e: any) => re.test(e.voice)) }; }
  if (job.only) program = { ...program, events: program.events.filter((e: any) => job.only.includes(e.layer)) };
  // (`down`, dB) a stem read under the limiter's reach: the theme's trim lowered
  if (job.down) program = { ...program, trimDb: (program.trimDb ?? 0) - job.down };
  const bs = program.barSeconds;
  const from = job.fromBar ?? 0, to = job.toBar ?? t.bars;
  const tp = Math.max(0, from - 2) * bs, t0 = from * bs, t1 = to * bs + (job.tail ?? 0);
  const rate = job.rate ?? 44100;
  const slice = dh.sliceProgram(program, { from: tp, to: t1, tail: 0 });
  const buf = await dh.renderProgram(slice, { sampleRate: rate });
  const a = Math.round((t0 - tp) * rate), b = Math.min(buf.length, Math.round((t1 - tp) * rate));
  const L = buf.getChannelData(0).slice(a, b), R = buf.getChannelData(1).slice(a, b);
  const f = new Float32Array(L.length * 2);
  for (let i = 0; i < L.length; i++) { f[2 * i] = L[i]; f[2 * i + 1] = R[i]; }
  const bytes = new Uint8Array(f.buffer); const chunks: string[] = [];
  for (let o = 0; o < bytes.length; o += 1 << 20) { let s = ''; const end = Math.min(bytes.length, o + (1 << 20)); for (let i = o; i < end; i += 4096) s += String.fromCharCode(...bytes.subarray(i, Math.min(end, i + 4096))); chunks.push(btoa(s)); }
  const snares = program.events.filter((e: any) => /^snare/.test(e.voice) && e.t >= t0 && e.t < t1).length;
  return { chunks, rate, bpm: program.bpm, bs, snares, voices: [...new Set(program.events.filter((e: any) => e.t >= t0 && e.t < t1 && /^snare/.test(e.voice)).map((e: any) => e.voice))] };
};

function wav(buf: Buffer, rate: number) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + buf.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 8, 28); h.writeUInt16LE(8, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(buf.length, 40);
  return Buffer.concat([h, buf]);
}

const server = await serveSite(port, site) as { close: () => void };
const b = await openPage(port);
try {
  for (const job of jobs) {
    const file = `${out}/${job.name}.wav`;
    if (fs.existsSync(file) && !job.again) { console.log(job.name, 'kept'); continue; }
    const read = linkRead(`?${job.link}`);
    const L = read.link, seed = L.seed ?? '1';
    const cast = recipesFor({ masterSeed: seed, strategy: L.strategy, search: `?${read.search}` });
    const base = { seed, theme: L.theme, opts: { preset: 'auto', strategy: L.strategy, spell: cast.spell, recipe: cast.track, accompaniment: L.accompaniment, development: L.development } };
    const r = await b.page.evaluate(RENDER, { ...base, ...job });
    fs.writeFileSync(file, wav(Buffer.concat(r.chunks.map((c: string) => Buffer.from(c, 'base64'))), r.rate));
    console.log(job.name, `bars ${job.fromBar}-${job.toBar}`, `${r.snares} snare hits`, r.voices.join(','));
  }
} finally { await b.close(); server.close(); }
