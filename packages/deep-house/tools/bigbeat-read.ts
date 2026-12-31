// Lab tool (round bigbeat): a theme read as a producer reads a big beat record, off the plan the page plays. The
// sections and their bars, then per 8-bar block: the kit's figure (the block's first bar: kick, backbeat, hats),
// the bass (notes a bar, its pitches, its voice), the held and struck layers that sound, and the rim's marks.
//
//   node tools/bigbeat-read.ts --links "<link>;<link>" [--bars a-z]
// Since pass 2 the form is the place's own (`track.bigBeat` says what was drawn).
import { planOf, coordinateOf } from './like/features.ts';
import { barFigures } from './rhythm-count.ts';
import { marksOf } from '../src/ring-subsections.ts';

const arg = (k: string, d: string | null = null) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const quiet = <T,>(f: () => T): T => { const k = [console.log, console.info, console.warn]; console.log = console.info = console.warn = () => {}; try { return f(); } finally { [console.log, console.info, console.warn] = k; } };
const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const name = (m: number) => `${NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
type Ev = { t: number; layer?: string; voice: string; role?: string; p?: Record<string, unknown>; by?: string };

for (const link of (arg('links') ?? '').split(';').map((s) => s.trim()).filter(Boolean)) {
  const { track, program } = quiet(() => planOf(coordinateOf(link)));
  const bs = program.barSeconds as number, bars = track.bars as number;
  const events = program.events as Ev[];
  const fig = barFigures({ bars, barSeconds: bs, events } as never);
  const sections = track.arrangement.sections as Array<{ kind: string; startBar: number; bars: number; label?: string }>;
  console.log(`\n${link}: ${program.bpm} BPM, ${bars} bars, ${(bars * bs).toFixed(0)} s`);
  console.log('  form: ' + sections.map((s) => `${s.kind} ${s.startBar}-${s.startBar + s.bars} (${s.bars})`).join(' | '));
  const bb = (track as { bigBeat?: { ensemble: string; drawn: string[]; rig: string; corner: boolean } }).bigBeat;
  console.log(bb ? `  big beat: ensemble ${bb.ensemble}, drawn ${bb.drawn.join(' ')}, the bass ${bb.rig}${bb.corner ? ' (the corner: all)' : ''}` : '  big beat: not drawn');
  const marks = marksOf(track as never, bars);
  const span = arg('bars');
  if (span) {
    const [a, z] = span.split('-').map(Number);
    for (let b = a; b < z; b++) {
      const bass = events.filter((e) => e.layer === 'bass' && Math.floor(e.t / bs + 1e-6) === b).map((e) => `${name(Number(e.p?.midi))}@${Math.round((e.t / bs - b) * 16)}:${(Number(e.p?.dur) / bs * 16).toFixed(0)}${e.p?.movementHz ? '~' : ''}`);
      const loud = events.filter((e) => (e.layer === 'clap' || e.layer === 'kick') && Math.floor(e.t / bs + 1e-6) === b && Number(e.p?.gain ?? 1) > 1.01).length;
      console.log(`  ${String(b).padStart(3)} ${fig[b]}  bass ${bass.join(' ')}${loud ? `  (+${loud} louder)` : ''}`);
    }
    continue;
  }
  const barOf = (e: Ev) => Math.floor(e.t / bs + 1e-6);
  for (const s of sections) {
    for (let b0 = s.startBar; b0 < s.startBar + s.bars; b0 += 8) {
      const b1 = Math.min(b0 + 8, s.startBar + s.bars);
      const inBlock = events.filter((e) => barOf(e) >= b0 && barOf(e) < b1);
      const bass = inBlock.filter((e) => e.layer === 'bass');
      const bassNotes = bass.length / (b1 - b0);
      const pitches = [...new Set(bass.map((e) => name(Number(e.p?.midi))))];
      const bassVoices = [...new Set(bass.map((e) => e.voice))];
      const layers: Record<string, Set<string>> = {};
      for (const e of inBlock) if (!['kick', 'clap', 'hats', 'shaker', 'bass', 'sixteenths', 'fx'].includes(e.layer ?? '')) (layers[e.layer ?? '?'] ??= new Set()).add(e.voice);
      const fx = inBlock.filter((e) => e.layer === 'fx').map((e) => e.voice);
      const kitBars = new Set(inBlock.filter((e) => e.layer === 'kick').map(barOf)).size;
      const ms = marks.filter((m) => m.from >= b0 && m.from < b1).map((m) => `${m.kind} ${m.from}${m.to - m.from > 1 ? '-' + m.to : ''} ${m.label}`);
      console.log(`  ${s.kind.padEnd(9)} ${String(b0).padStart(3)}-${String(b1).padEnd(3)} t=${(b0 * bs).toFixed(0).padStart(3)}  ${fig[b0]}  kick in ${kitBars}/${b1 - b0} bars`);
      console.log(`            bass ${bassNotes.toFixed(1)}/bar [${pitches.join(' ')}] ${bassVoices.join(',')}  layers ${Object.entries(layers).map(([l, v]) => `${l}:${[...v].join('/')}`).join(' ')}${fx.length ? '  fx ' + [...new Set(fx)].join('/') : ''}`);
      if (ms.length) console.log(`            rim: ${ms.join('; ')}`);
    }
  }
}
