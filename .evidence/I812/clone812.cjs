// I812 (G138.0 close): kit clone from the I808 close-gate kit, occurrence-asserted swaps only.
const fs = require('fs');
const cp = require('fs');
const crypto = require('crypto');

fs.mkdirSync('.evidence/I812/markers', { recursive: true });

// 1. markers: copy from I808/markers, MD5-verify each against the I808 RUN OUTPUT (root .out)
const MARKERS = ['causal483', 'causal495', 'playframe483', 'playframe491', 'pwa491', 'fleet628'];
for (const m of MARKERS) {
  const mk = fs.readFileSync('.evidence/I808/markers/' + m + '.out');
  const run = fs.readFileSync('.evidence/I808/' + m + '.out');
  const a = crypto.createHash('md5').update(mk).digest('hex');
  const b = crypto.createHash('md5').update(run).digest('hex');
  if (a !== b) throw new Error('marker ' + m + ' differs from I808 run output');
  fs.writeFileSync('.evidence/I812/markers/' + m + '.out', mk);
  console.log('marker OK ' + m + ' ' + mk.length + ' B md5 ' + a.slice(0, 8));
}

// 2. pwa491 harness: copy unchanged (I491 original + one-token start_url '../' re-pin, per I808)
fs.copyFileSync('.evidence/I808/pwa808.mjs', '.evidence/I812/pwa808.mjs');
console.log('pwa808.mjs copied');

// 3. sweep clone
let sw = fs.readFileSync('.evidence/I808/sweep808.mjs', 'utf8');
const swaps = [
  ['CLONE of the I804 sweep with occurrence-asserted label swaps only', 'CLONE of the I808 sweep with occurrence-asserted label swaps only', 1],
  ['80800', '81200', null], // band 80800 / seeds 80800+i / provenance note - exact 5-digit token
  ['sweep808', 'sweep812', null],
  ['results808', 'results812', null],
  ['I808', 'I812', null],
  ['G137.0', 'G138.0', null],
  ['CLOSE-E137', 'CLOSE-E138', null],
  ['/ mirror power-up w15+ [I807: 10 s rim reflection via weapons.step 4th arg reflect-once, cue mirrorOn, double-arc emblem K, zero GLB]',
   '/ mirror power-up w15+ [I807: 10 s rim reflection via weapons.step 4th arg reflect-once, cue mirrorOn, double-arc emblem K, zero GLB] / hazard FX vocabulary P1 telegraph grammar [I810: fxGrammar.js pure math TEL_RATE 2 one heartbeat for danger + 9 module swaps, zero sim, zero GLB] / hazard FX vocabulary P2 zone silhouettes [I811: storm strike column + gravWell inward-spiral spin, render-only, zero sim, zero GLB]', 2],
];
for (const [find, rep, want] of swaps) {
  const n = sw.split(find).length - 1;
  if (want !== null && n !== want) throw new Error('sweep: want ' + want + ' hits for ' + find.slice(0, 50) + ', got ' + n);
  if (n === 0) throw new Error('sweep: 0 hits for ' + find.slice(0, 50));
  sw = sw.split(find).join(rep);
}
fs.writeFileSync('.evidence/I812/sweep812.mjs', sw);
console.log('sweep812.mjs written');

// 4. close-gate runner clone
let r = fs.readFileSync('.evidence/I808/run_close808.cjs', 'utf8');
// header: replace the two leading comment lines
r = r.replace(/^\/\/[^\n]*\n\/\/[^\n]*\n/,
  '// I812 (G138.0 close, E138 CLOSED): close-gate runner cloned from the I808 runner (occurrence-asserted swaps only: header, PRE-RUN, OUTDIR/PFDIR I808 -> I812, CLOSEGATE808 -> CLOSEGATE812). E138 = HAZARD FX VOCABULARY [I810 P1: fxGrammar.js pure math TEL_RATE 2 one heartbeat for danger + 9 telegraphed-module swaps; I811 P2: storm strike column + gravWell inward-spiral spin + ship-hit tell verified, no rung; both render-only, zero core/config/RNG/GLB/SFX].\n' +
  '// PRE-RUN: 6 EXACT markers in .evidence/I812/markers/ (byte-identical to the I808 close-gate run outputs, MD5-verified this session: causal483 368 B / causal495 2,673 B uv=3 / playframe483 6,523 B / playframe491 6,442 B / pwa491 919 B / fleet628 1,234 B [41/41 GLB 222,237 t 98 meshes]). E138 is render-only and every hazard debuts w11+ (the causal pilots die wave 2, playframe windows are frozen wave-1 frames, fleet has no GLB) -> EXPECTED: 6/6 EXACT, zero re-pins.\n');
const rSwaps = [
  ['console.log("PRERUN 6/6', 'console.log("PRERUN 6/6', 1], // sentinel
];
// PRE-RUN log line: rewrite the whole statement (non-greedy up to free");)
r = r.replace(/console\.log\("PRERUN 6\/6[\s\S]*?free"\);/,
  'console.log("PRERUN 6/6 markers re-verified against .evidence/I812/markers/ (byte-identical to the I808 run outputs, MD5-verified this session); E138 = HAZARD FX VOCABULARY [I810 telegraph grammar + I811 zone silhouettes], render-only and hazard debuts w11+ (causal pilots die wave 2, playframe frozen wave-1) -> EXPECTED: 6/6 EXACT, zero re-pins; pwa491 harness = I812/pwa808.mjs (I491 original + one-token start_url re-pin to \'../\'); ports 4200/5173/5199 free");');
r = r.split('.evidence/I808/').join('.evidence/I812/');
if (!r.includes('.evidence/I812/pwa808.mjs')) throw new Error('pwa path swap failed');
r = r.split('CLOSEGATE808').join('CLOSEGATE812');
fs.writeFileSync('.evidence/I812/run_close812.cjs', r);
console.log('run_close812.cjs written');

// 5. verify no stale tokens remain
for (const f of ['.evidence/I812/run_close812.cjs', '.evidence/I812/sweep812.mjs']) {
  const s = fs.readFileSync(f, 'utf8');
  const stale = [];
  if (s.includes('I808/') && f.includes('run_close')) stale.push('I808/ path');
  if (s.includes('CLOSEGATE808')) stale.push('CLOSEGATE808');
  if (s.includes('80800')) stale.push('80800');
  if (s.includes('CLOSE-E137')) stale.push('CLOSE-E137');
  console.log(f, stale.length ? 'STALE: ' + stale.join(', ') : 'clean');
}