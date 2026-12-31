// snare-real (11-05), scratch: the proof that the link digest's moves are the snare's sound and nothing else. For
// every digest row of one tree, a normalised program: the snare's rows named as one ('snare'), the settings without
// the snare's block, the routing without the snare's rows; printed one line a row (link, hash), so two trees' outputs
// diff to the rows whose music moved otherwise. Set rows (themes > 1) are skipped: their themes are rows of their own.
//   node tools/snare-real-proof.ts <tree> > out.txt
import crypto from 'node:crypto';
const T = process.argv[2];
const { rowsAll, playedOnce } = await import(`${T}/packages/deep-house/tools/link-digest.ts`);
const { programOf } = await import(`${T}/packages/deep-house/src/performance.ts`);
const q = <X>(f: () => X): X => { const a = console.log, b = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = a; console.warn = b; } };
const SN = new Set(['snare', 'snareBreak', 'snareBreakTight', 'snareBreakFat', 'snareBreakDry', 'snareBreakBig']);
for (const row of rowsAll() as any[]) {
  if (row.group === 'lists' || row.themes) continue;
  const { plan } = q(() => playedOnce(row.link)) as any;
  const pr: any = q(() => programOf(plan));
  const { snare, ...settings } = pr.settings;
  const routing = Object.fromEntries(Object.entries(pr.routing ?? {}).filter(([k]) => !SN.has(k)));
  const events = pr.events.map((e: any) => (SN.has(e.voice) ? { ...e, voice: 'snare', drawn: undefined } : { ...e, drawn: undefined }));
  const snares = pr.events.filter((e: any) => SN.has(e.voice)).length;
  const h = crypto.createHash('sha256').update(JSON.stringify({ ...pr, settings, routing, events })).digest('hex').slice(0, 16);
  console.log(`${row.group}\t${row.link}\t${h}\t${snares}`);
}
