# E109 scope check - T1b-16 splicer.maxHp 18 -> 16: single-lever round on the shipped 10-lever base, adjudicated on the FROZEN permanent band 67000

Opened I685 (ST-643). Follows the I684 close (E108 G108.0 CLOSED, ACCEPT: T1b splicer.maxHp 24 -> 18 shipped; dist 6,971,083 B / 206; CLOSE FLOOR E108 = 326,517 B WITH MEASUREMENT; CLOSEGATE684 6/6 = 5/6 EXACT + 1 documented re-pin [pwa491 manifest ../]).

## Why this round (the TTK gradient continued: 6/30 -> 3/30)
- The E108 measurement (WITH MEASUREMENT): T1b splicer.maxHp 24 -> 18 BROKE THE 6/30 PLATEAU - SPLICER primary 6/30 -> 3/30 on the permanent band 67000 (sweep683 vs sweep670/680) - the largest single-step move in the TTK lineage and the only lever lineage that has ever moved the wall.
- The E108 scope-check pre-registered exactly this continuation: "T1b-16 variant (maxHp 18 -> 16, only if the 18 result shows the gradient continuing)" - and sweep683 MET that condition (3/30 < 6/30; plus reach13 10/30 = lineage best on the same step).
- The 15-point SPLICER lineage: 11/13/6/5/7/7/7/7/11/11/7/8/6/6/3 (sweep 642/647/649/650/651/653/659/661/664/667/668/669/670/680/683) - the pre-TTK 11-13 cluster vs the post-TTK band, and the last three points 6/6/3 are the TTK gradient itself: 30 -> 24 (E104: 11 -> 7 on its band) then 24 -> 18 (E108: 6 -> 3 on the permanent band). One step remains at 16 before the round's question inverts to "is TTK saturated".
- Mechanism (verified in src/core/splicer.js, splicerHpForWave): wave < hpFirstWave (15) -> maxHp; else min(hpCap 72, maxHp + floor((wave-15)/boss.everyWave) * hpStep 8). So 18 -> 16 is -2 ABSOLUTE on every splicer spawned (waves 10-15: -11% relative; above wave 15 the step curve is parallel, still -2).
- The E109 question (report-level): does T1b-16 maxHp 18 -> 16 push the SPLICER wave-10 primary BELOW the current 3/30 (<= 2/30) on band 67000 without moving the median out of the 8-10 band? If it no-ops at 3/30, TTK is saturated and E110 takes the documented accept-the-wall decision with two consecutive data points (3/30 @18, 3/30 @16).

## The lever (single; on the shipped base)
- T1b-16 splicer.maxHp 18 -> 16 (config.js:327, full-line pair incl. the trailing comment; the ONLY config change in the round).
- ONE test re-pin (pre-registered): tests/splicer.test.js:29 `assert.equal(s.maxHp, 18);` -> `assert.equal(s.maxHp, 16);` - the ONLY literal splicer maxHp pin in tests/ (verified on disk this session; every other maxHp reference is data-driven or a different boss).
- Mechanism (data-driven): every splicer hp -2 (waves 10-15: 18 -> 16, -11%); enrage threshold ceil(0.5 x maxHp) = 9 -> 8; hpCap 72 binds only above wave ~50 - never reached in the sweep; the demo pilot's damage rate is constant, so the splicer's presence (spiral + aimed-bolt exposure) shortens ~11% - the T1 mechanism one step deeper.
- Cheapness cost (the explicit price, pre-registered): T1b-16 weakens the Splicer on EVERY boss wave, not only wave 10 - cumulative across the lineage: 30 -> 16 = -47% vs the pre-T1 original. That is the designed cost of buying the wall down; it is recorded as part of the ACCEPT decision and watched via the (c) median + the upper R-FLAG (>= 11).
- Shipped base (unchanged, FROZEN for this round): P2 boss.burst.speed 6.0 / P3 boss.fireEvery 2.6 / Q1 splicer.spiralEvery 0.7 / R1 enemyBullets.life 3.0 / S1 wave.bossContentFrac 0.67 / G1 gunship.boltSpeed 5.0 / K1 splicer.boltSpeed 6.0 / T1b maxHp 18 = the lever site / K1b splicer.armSpin 0.9.

## Wall record (measured; 15-sweep table)
- sweep642 (baseline, no levers): median 9 / reach13 1/30 / SPLICER 11/30 / B56 10/30 / w10 cleared 1/30 / H 21/30 / wall ms 5,649.
- sweep647 (P2+P3): median 10 / reach13 2/30 / SPLICER 13/30 / B56 4/30 / w10 cleared 5/30 / wall ms 5,483.
- sweep649 (Q1): median 9 / reach13 2/30 / SPLICER 6/30 / B56 12/30 / w10 cleared 3/30 / wall ms 5,458.
- sweep650 (Q1+Q2): median 8 / reach13 3/30 / SPLICER 5/30 / B56 13/30 / w10 cleared 3/30 / wall ms 4,919 (Q2 REJECTED).
- sweep651 (P2+P3+Q1): median 10 / reach13 2/30 / SPLICER 7/30 / B56 8/30 / w10 started 17 / cleared 3 / H 10/30 / wall ms 5,302.
- sweep653 (+P4): 30/30 died / median 10 / reach13 2/30 / SPLICER 7/30 / B56 12/30 / wall ms 4,748 (P4 DEMOTED).
- sweep659 (P2+P3+Q1+R1): 30/30 / median 10 / reach13 5/30 / SPLICER 7/30 / B56 8/30 / M56 0/30 / H 7/30 / w10 cleared 5/30 / wall ms 20,531.
- sweep661 (+S1@0.67): 30/30 / median 9.5 / reach13 3/30 / SPLICER 7/30 / B56 5/30 / M56 3/30 / H 11/30 / w10 cleared 8/30 / wall ms 7,866.
- sweep664 (+G1): 30/30 / median 10 / reach13 6/30 / SPLICER 11/30 / B56 5/30 / gunship 1/30 / H 16/30 / w10 21 started / 7 cleared / wall ms 8,638.
- sweep667 (+K1): 30/30 / median 10 / reach13 5/30 / SPLICER 11/30 (UNCHANGED - K1 did NOT move the wall) / B56 3/30 / gunship 1/30 / H 14/30 / w10 21 started / 9 cleared / wall ms 6,777.
- sweep668 (+T1, seeds 66800): 30/30 / median 9.5 / reach13 5/30 / SPLICER 7/30 (MOVED THE WALL 11 -> 7) / B56 8/30 / gunship 3/30 / H 9/30 / w10 15 started / 6 cleared / wall ms 5,025.
- sweep669 (identical set, seeds 66900, E105 OPTION A): 30/30 / median 10 / reach13 5/30 / SPLICER 8/30 (the (b) BOUNDARY) / B56 6/30 / gunship 4/30 / H 14/30 (strict 13/30) / w10 19 started / 9 cleared / wall ms 17,552.
- sweep670 (identical set, FIXED BAND 67000, E106 OPTION B = THE SHIP): 30/30 died / median 10 / reach13 6/30 / SPLICER 6/30 (BEST EVER AT THE TIME) / B56 8/30 / M56 0/30 / gunship 4/30 / H 12/30 / w10 17 started / 7 cleared / wall ms 9,812 / primary tally {"rock_M":4,"MONOLITH":6,"SPLICER":6,"bullet_unknown":4,"gunship":4,"rock_S":5,"sentry":1} / best seed 67012 wave 15 (293,473/826).
- sweep680 (+K1b, FIXED BAND 67000, E107 = THE SHIP): 30/30 died / median 10 / reach13 7/30 / SPLICER 6/30 (PLATEAU CONFIRMED - second independent 6/30 on the band) / B56 8/30 / M56' 8/30 / gunship 4/30 / H 12/30 / w10 17 started / 7 cleared / wall ms 5,569 / primary tally {"SPLICER":6,"MONOLITH":6,"bullet_unknown":5,"rock_M":2,"phantom":1,"gunship":4,"rock_S":4,"wasp":1,"sentry":1} / best seed 67005 wave 14 (228,016/658).
- sweep683 (+T1b, FIXED BAND 67000, E108 = THE SHIP): 30/30 died / median 10 / reach13 10/30 (LINEAGE BEST) / SPLICER 3/30 (BROKE THE 6/30 PLATEAU) / B56 8/30 / M56 5/30 / M56' 8/30 / gunship 3/30 / H 10/30 / w10 17 started / 7 cleared / wall ms 15,380 / primary tally {"gunship":3,"MONOLITH":7,"bullet_unknown":5,"phantom":2,"sentry":2,"wasp":3,"rock_S":4,"rock_M":1,"SPLICER":3} / best seed 67004 wave 18 (379,610/1,020) - the E109 starting record (shipped 10-lever base, permanent instrument).

Lineages (15-point, sweep order 642/647/649/650/651/653/659/661/664/667/668/669/670/680/683):
- SPLICER: 11/13/6/5/7/7/7/7/11/11/7/8/6/6/3 (pre-TTK 11-13 cluster vs post-TTK 6-8 band; last three = the TTK gradient 6/6/3)
- B56: 10/4/12/13/8/12/8/5/5/3/8/6/8/8/8 (best 3, worst 13)
- median: 9/10/9/8/10/10/10/9.5/10/10/9.5/10/10/10/10 (band 8-10)
- reach13: 1/2/2/3/2/2/5/3/6/5/5/5/6/7/10 (climbing since sweep659; 10/30 = lineage best)

## The E109 design question - decision + pre-registration
- Problem: the wall stands at a measured 3/30 on the permanent band; the only axis with a measured gradient is TTK; the round's job is ONE step deeper on that axis (T1b-16) and, if TTK proves saturated at 16, the documented accept-the-wall decision for E110 with a two-point saturation record.
- Decision (PRE-REGISTERED, FROZEN): ONE lever - T1b-16 splicer.maxHp 18 -> 16 (+ the one pre-registered test re-pin). Adjudicated on the Option-B template with (b) TIGHTENED to <= 2/30: the wall now stands at 3/30, so a no-op 3/30 must not ship - shipping 16 with no measured gain would pay the cumulative cheapness cost (30 -> 16 = -47%) for nothing, and a saturated TTK at 16 is precisely the fact E110 needs to accept the wall. (d) reach13 >= 3/30 + (e) 6-harness EXACT UNCHANGED. (a) B56 + (c) median = COMPARABILITY-ONLY (non-gating, measured + reported + lineage-tracked) + R-FLAG: B56 >= 14/30 (beyond the 15-point lineage worst 13) OR median <= 7 (2+ below the band floor 8) OR median >= 11 (beyond the lineage max 10; cheapness review - a too-weak splicer shows up as the median drifting above the band).
- Band discipline (FROZEN): band 67000 is the PERMANENT INSTRUMENT (E106 pre-registration) - reused as-is, no new band, no re-selection. Cross-round comparability is the point: sweep670/680/683 on the SAME 30 seeds vs sweep686 (T1b-16).
- Direction note (honest framing, measured): with (b) tightened, this round is a TRUE PROBE - PASS requires a sub-3/30 move (<= 2/30); a no-op 3/30 FAILS -> C1 and the shipped 10-lever base (T1b 18) stands, and E110 gets the two-point saturation record (3/30 @18, 3/30 @16). That is the correct property of the round's actual question ("is TTK saturated at 18?").

## The harness section
- sweep686.mjs = content-asserted clone of .evidence/I683/sweep683.mjs [19,422 B, sha256-16 6A12715973AF518B] (make_sweep686.cjs; every swap occurrence-asserted; ZERO logic changes):
  1. "I683 E108" -> "I686 E109" (2)
  2. "ST-626/I683" -> "ST-626/I686" (1)
  3. "E103/I683" -> "E103/I686" (2)
  4. ".evidence/I683/rules683.md" -> ".evidence/I686/rules686.md" (2)
  5. "rules683" -> "rules686" (2 remaining)
  6. "sweep683" -> "sweep686" (5)
  7. "results683" -> "results686" (1)
  8. "run_gate683" -> "run_gate686" (1)
  9. "deferrals to E109" -> "deferrals to E110" (1)
  Residual I683 after swaps 1-4: 0 (7 = 2 + 1 + 2 + 2). Band 67000 UNCHANGED - NO seed swap (the SEEDS line stays byte-identical: `const SEEDS = Array.from({ length: 30 }, (_, i) => 67000 + i);`; 67000 x4 stays; ST-626 x2 stays; the E103 round-identity tokens stay).
  Residual check (PRE-RUN, I583/I570): zero lines matching I683|sweep683|results683|rules683|run_gate683; I686 = 7; sweep686 = 5; 67000 = 4; ST-626 = 2; BASE_SPEEDS [6, 8, 9, 10, 15] + resolve s===6 + SEEDS line present.
- The harness reads the LIVE config (the splicer reads CONFIG at spawn; ZERO logic references to maxHp in the harness). T1b-16 needs NO harness change.
- rules686.md = freshly written (rules686.src.txt -> LF-normalized rules686.md), FROZEN PRE-RUN in .evidence/I686/, line-asserted before first run: header (I686/ST-644/E109, T1b-16 single lever on the shipped 10-lever base) + 30 FIXED seeds 67000+i + GATE686 + frozen acceptance (b)/(d)/(e) gates ((b) TIGHTENED <= 2/30) + (a)/(c) comparability + R-FLAG (incl. the upper median flag) + metric definitions identical to rules683.md sec.3 WITH sweep683 added to every metric record + adjudication (ALL GATES PASS -> ACCEPT, ship T1b-16 -> I687 close; (b) or (d) FAIL or (e) non-EXACT -> straight C1: git restore src/core/config.js tests/splicer.test.js) + baselines section (sweep647..sweep683).
- Gate harness: GATE686 = run_gate686.cjs (content-asserted clone of .evidence/I683/run_gate683.cjs [4,822 B, sha256-16 0165F21C6399E084]: header rewrite for the T1b-16 round + OUTDIR .evidence/I686/ + labels GATE686 + pwa491 harness -> .evidence/I686/pwa491.mjs [byte-identical copy of .evidence/I683/pwa491.mjs, 5,725 B sha256-16 330BA467064292B3 - the manifest ships with ../, so the gate measures against the shipped manifest state]) + PRE-RUN 6/6 marker re-verification against .evidence/I684/*.out + ports 4200/5173/5199 free-verified.
- Naming note: GATE686/sweep686 are named on the lever-round iteration I686 (the E107/E108 pattern: GATE683/sweep683 @ I683); the close at I687 = CLOSEGATE687 (run_close687.cjs, kit clone of .evidence/I684/run_close684.cjs [5,181 B, sha256-16 A861A427FDEDBB6D], OUTDIR .evidence/I687/). No collisions with existing .evidence files.

## Test-pinning map (ONE pre-registered re-pin - verified on disk this session)
- tests/splicer.test.js:29 `  assert.equal(s.maxHp, 18);` - the ONLY literal splicer maxHp pin in tests/. Re-pinned to 16 in the SAME pass as the config change.
- Every other maxHp reference is data-driven (reads CONFIG at test time) and passes at 16 unchanged: splicer.test.js:21/42-44/92-93 / e8cBatch.test.js:155/174-177/385 (174-175 assert splicerHpForWave vs CONFIG.splicer.maxHp - both sides data-driven) / boss.test.js:52-55/114-121/131-132 (Monolith) / bossPhase2.test.js:102 (Monolith 64) / bossTally.test.js:31 (Monolith 40) / stages.test.js:139/176/196 (campaign 96/175/76) / campaignBoss.test.js (campaign) / e8cBatch.test.js:377-385 (warden/monolith/splicer contracts, data-driven).
- Therefore I686 = ONE full-line pair in config.js:327 + ONE line in splicer.test.js:29. No waves.js changes, no other test changes, no other config changes.
- NOT touched (frozen at shipped values): every other splicer field (hpFirstWave 15 / hpStep 8 / hpCap 72 / radius 2.6 / score 600 / split 2xM / holdRadius 11 / orbitSpeed 0.5 / spin 0.4 / enterTime 1.2 / arms 2 / armSpin 0.9 / spiralEvery 0.7 / boltSpeed 6.0 / aimEvery 2.6 / the entire phase2 block incl. armSpinMult 1.5) + the shipped 9-lever set + the whole rest of config.js.

## Scope Fit
- Code-only: config.js:327 (one full-line pair) + tests/splicer.test.js:29 (one line). No Blender (fleet FROZEN), no new dist files (206).
- I685 = docs-only -> dist byte-identical 6,971,083 B / 206. I686 = CODE (one value line + one test line) -> dist EXPECTED byte-identical (same-width value swap "18" -> "16"; the minifier strips comments; the test file never ships to dist - only config.js lands in the bundle). I687 = close (accept: byte-identical expected; C1: byte-identical restore).

## Research (FROZEN at open I685)
- cgs-scope-check + cgs-balance-check applied (scope pre-registration, cut ladder, measurement protocol; the single-lever attribution discipline is the P4 lesson - one SPLICER lever per round).
- NO new external research: the lever is the pre-registered TTK-axis continuation (E104 T1 + E108 T1b shipped the first two steps; T1b-16 deferred since E108) on the measured in-repo lineage (15-sweep table above); the in-repo record supersedes (E101/E102/E104/E105 finding: no purpose-matched external content).

## Landing plan (PRE-REGISTERED)
- ST-643 (I685): this open - scope FROZEN (docs-only, dist byte-identical 6,971,083 B / 206).
- ST-644 (I686): T1b-16 ONE pass (patch686.cjs: TWO occurrence-asserted full-line swaps - config.js:327 full-line pair + splicer.test.js:29; dry-run first) + lever-applied npm test (expected 1,262/1,262 GREEN after the re-pin; any additional red = AMENDMENT, recorded) + build 0 vendor 4/4 (A65DE049A7F38B40 / 7AB0784CD2532367 / F549248412C62B9A / 7FF9ACF50F006017 + decoder D428E73A000057C6 29,256 B) + dist measured (byte-identical expected) + GATE686 6/6 (PRE-RUN markers vs .evidence/I684/*.out) + sweep686 (band 67000; rules686.md FROZEN PRE-RUN, line-asserted) + frozen Option-B adjudication with the TIGHTENED (b) <= 2/30. NO escalation lever pre-registered.
- ST-645 (I687): G109.0 close gate (kit clone of the I684 close kit -> run_close687.cjs, label CLOSEGATE687, OUTDIR .evidence/I687/, PRE-RUN 6/6 markers vs .evidence/I686/*.out, pwa491 = byte-identical I683 clone) + CLOSE FLOOR E109 WITH MEASUREMENT + AGENTS.md refresh (item-4 chain append + CLOSE FLOOR E109 clause [E108 demoted to prior]). ACCEPT path: T1b-16 ships (dist byte-identical expected). FAIL path: C1 (below) + G109.0 close on the restored tree (byte-identical pattern).

## Frozen bounds
- splicer block: EXACTLY ONE change - maxHp 18 -> 16 [T1b-16]. Frozen: everything else in the block (see the Test-pinning map "NOT touched" list) + the shipped 9-lever set at its shipped values (P2 6.0 / P3 2.6 / Q1 0.7 / R1 3.0 / S1 0.67 / G1 5.0 / K1 6.0 / T1b 18 = the lever site / K1b 0.9) + T1b's comment history is replaced by T1b-16's (full-line pair swap).
- test files: EXACTLY ONE change - splicer.test.js:29 (18 -> 16). Frozen: every other test file.
- wave block / gunship block / boss block / enemyBullets / mines / hp scale both blocks / warden / other enemy blocks / spawn mix / E94 pacing / campaign (flightPath / levelState / campaign boss / checkpoint / storage) / vendor / PWA / audio / camera / input / all 34 GLBs (201,245 t) FROZEN.

## Frozen acceptance (FROZEN - the Option-B template, (b) TIGHTENED for the TTK gradient)
- (a) B56: COMPARABILITY-ONLY (measured + reported + lineage-tracked; NON-gating). Lineage reference (15-point): 10/4/12/13/8/12/8/5/5/3/8/6/8/8/8 (best 3, worst 13).
- (b) SPLICER wave-10 primary kills <= 2/30 ON FIXED BAND 67000 [GATE - TIGHTENED from 5: the wall now stands at 3/30 (sweep683) and a no-op must not ship - shipping 16 with no measured gain pays the cumulative cheapness cost (30 -> 16 = -47%) for nothing; see the design question].
- (c) median death wave: COMPARABILITY-ONLY (measured + reported + lineage-tracked; NON-gating). Lineage reference: band 8-10 (15-point: 9/10/9/8/10/10/10/9.5/10/10/9.5/10/10/10/10).
- (d) >= 3/30 reach wave >= 13 ON FIXED BAND 67000 [GATE - unchanged; lineage 1/2/2/3/2/2/5/3/6/5/5/5/6/7/10].
- (e) 6-harness gate EXACT [GATE: causal483 13,350 / playframe A 22/92,435 + P 11/2,076 / B 52/200,808 / pwa491 11/11 (the I678 documented re-pin ../) / fleet628 34/34 GLB 201,245 t / causal495 3-arm - all EXPECTED EXACT unchanged: T1b-16 is wave-10+ Splicer material and no gate harness reaches wave 10 (causal495/483 demo pilot ends wave 2; playframe B frame 50 wave 1)].
- R-FLAG (non-gating): (a) B56 >= 14/30 (beyond the 15-point lineage worst 13) OR (c) median <= 7 (2+ below the lineage band floor 8) OR (c) median >= 11 (beyond the lineage max 10; a CHEAPNESS review input - a too-weak splicer shows up as the median drifting above the band) -> REGRESSION/CHEAPNESS-FLAG note in the sweep record for the next round's review.
- Frozen adjudication (FROZEN): (b) FAIL -> straight C1. (d) FAIL -> straight C1. (e) any gate non-EXACT -> C1. (b)+(d)+(e) all PASS -> ACCEPT (ship T1b-16; -> I687 close). R-FLAG never gates. NO escalation lever. If 16 no-ops at 3/30, E110 takes the documented accept-the-wall decision WITH the two-point saturation record (3/30 @18 sweep683, 3/30 @16 sweep686).

## Measurement protocol
- sweep686: 30 seeds 67000+i (FROZEN PERMANENT BAND - the same 30 seeds as sweep670/680/683), full director + kiter, cap 36,000 ticks @ 1/60, headless node (in-process, zero servers/tabs); rules686.md FROZEN PRE-RUN in .evidence/I686/; harness = content-asserted clone of sweep683.mjs, zero logic changes (labels only, per the harness section).
- Gate harnesses (ST-644 + ST-645): causal495 (dist :4200) / causal483 (dev :5173, DEMO PILOT) / playframe491 (dev :5173) / playframe483 (shares the playframe491 windows) / pwa491 (dist :5199, the I683 documented re-pin clone) / fleet628 (34/34 GLB / 201,245 t).
- Every run: wall ms + per-run lines + tallies recorded in .evidence/I686/results686.txt.

## Budget (pre-registered)
- Start (I684 close, fresh dist re-measured): 6,971,083 B / 206 files.
- Close target: 7,297,600 B (7,400,000 ceiling - 102,400 B close-floor).
- Envelope at open: 326,517 B.
- ST-644 expected delta: 0 B (byte-identical expected - same-width value swap "18" -> "16", comments stripped by the minifier; the test file never ships to dist). Worst-case budget: +100 B (measured, documented).
- Cut ladder floor: 102,400 B (never cross the close target).

## Cut ladder (pre-registered)
- C1 (frozen): git restore src/core/config.js tests/splicer.test.js (TWO files - the round touches nothing else; sweep686.mjs is .evidence scratch, not committed, so the harness needs no revert) + accept-with-documentation + deferrals to E110 WITH the sweep686 record: (i) accept-the-wall + wave-13+ depth study (reach13 10/30 lineage best - the pilot already reaches wave 18 in the best seed; what kills past 13 is the next wall) / (ii) wave-5/6 residual: bullet_unknown 5/30 + rock_M 1/30 + M56 5/30 + M56' 8/30 (sweep683) / (iii) dist-determinism hardening (.gitattributes eol pin; the I680 re-baseline exposed the line-ending drift) / mobile follow-ups [NOTICE series] / splicer.enterTime 1.2 -> 1.6 / Q5 splicer.orbitSpeed 0.5 -> 0.35 (confound watch) / P5 burst.everyMult 0.65 -> 0.75 (vetoed with measurement) / P6 enemyBullets.speed 9 -> 8 (boss-aimed-bolt semantics) / P4 burst.offsetSpin 0.45 -> 0.30 (DEMOTED) / S1 variant (deeper 0.5 taper or wave-5-only). NO gate re-tune pre-registered: the (b) tightening is the E109 design decision (a no-op must not ship), frozen at open.
- No second fiddle: one pass per landing; each ladder invocation recorded as an AMENDMENT.

## REJECTED at open
- T1b-14 (maxHp 18 -> 14, two-step): REJECTED - one step per round on the measured axis (the P4 lesson + the T1/T1b precedent: 30 -> 24 -> 18 were single steps); 14 would skip the 16 data point and pay -53% cumulative cheapness before the gradient is known to continue; 14 is NOT deferred (if 16 moves the wall, E110 decides 14 as a fresh variant WITH the sweep686 record).
- A second concurrent lever (enterTime, Q5, or the dist-determinism hardening alongside T1b-16): REJECTED - the P4 lesson, measured: one SPLICER lever per round; a concurrent pair makes the verdict unattributable (sweep653: +P4 confounded the shape-lever verdict). The dist-determinism hardening (.gitattributes eol pin) is a separate non-lever track and needs its own scope-check when it lands.
- Keeping (b) at <= 5/30 (template unchanged from E108): REJECTED - at 5/30 a no-op 3/30 would ship, paying the cumulative cheapness cost (30 -> 16 = -47%) for zero measured gain; the round's actual question is "is TTK saturated at 18?" and the gate must encode it. This is the ONLY threshold change from the Option-B template, frozen at open.
- A new seed band (e.g. 68600): REJECTED - band 67000 is the FROZEN permanent instrument (E106 pre-registration); a new band breaks cross-round comparability (sweep670/680/683 are the reference) and is post-hoc selection in all but name.
- Accept-the-wall as the E109 design (skip TTK, go straight to wave-13+ depth / wave-5/6 residual): REJECTED at open - the TTK gradient is the only measured mover and one step remains on the axis (3/30 is not zero; the E108 step moved it 6 -> 3); "accept the wall" becomes the DOCUMENTED E110 decision, made WITH the sweep686 record (if T1b-16 is a no-op, the wall is TTK-saturated and acceptance is the measured choice with a two-point record).
- Blender asset work / new dist files: REJECTED - the fleet is FROZEN; code-only round (206 files).

## Deferrals (out of E109, queue intact)
- (i) accept-the-wall + wave-13+ depth study (reach13 10/30 lineage best; sweep683 best seed 67004 wave 18 = the pilot already reaches wave 18 - what kills past 13 is the next wall) / (ii) wave-5/6 residual: bullet_unknown 5/30 + rock_M 1/30 + M56 5/30 + M56' 8/30 (sweep683) / (iii) dist-determinism hardening (.gitattributes eol pin; the I680 re-baseline exposed the +/-11 KB line-ending drift) / mobile follow-ups [NOTICE series] / splicer.enterTime 1.2 -> 1.6 / Q5 splicer.orbitSpeed 0.5 -> 0.35 (confound watch) / P5 burst.everyMult 0.65 -> 0.75 (vetoed with measurement) / P6 enemyBullets.speed 9 -> 8 (boss-aimed-bolt semantics) / P4 burst.offsetSpin 0.45 -> 0.30 (DEMOTED) / S1 variant (deeper 0.5 or wave-5-only) IF (a) R-FLAGS.

## Risks
- R-1: the tightened (b) (5 -> 2) makes a no-op FAIL: if T1b-16 lands at 3/30, C1 restores the shipped 10-lever base (T1b 18) and E110 decides accept-the-wall with the two-point saturation record. That is the DESIGNED outcome for a saturated TTK, not a harness failure.
- R-2: cheapness drift - T1b-16 shifts the whole splicer hp curve down by 2 more (every boss wave, not only wave 10); cumulative 30 -> 16 = -47% vs the pre-T1 original. If the (c) median rises to >= 11 (the upper R-FLAG), that is a cheapness review input for E110 - non-gating, but recorded.
- R-3: gate (e) neutral by construction - T1b-16 is wave-10+ Splicer material; causal495/483 demo pilot ends wave 2; playframe B frame 50 wave 1 -> all 6 EXPECTED EXACT, zero re-pins. If any gate shifts, that is UNEXPECTED -> C1 input.
- R-4: single-site patch correctness - both full-line swaps occurrence==1 verified on disk (CRLF-aware); the fresh lever-applied npm test (1,262) is the designed catch; C1's atomic restore is two files.
- R-5: sweep686 label drift - the clone MUST pass the residual check (zero lines matching I683|sweep683|results683|rules683|run_gate683; 67000 STAYS - the frozen band) before first run (the I583/I570 lesson).
- R-6: byte-identical dist expectation - "18" -> "16" is same-width and the minifier strips the comment -> dist expected byte-identical 6,971,083 B / 206 (the test file never ships to dist); if non-identical, measure + document (still inside the +100 B worst-case budget).
- R-7: band permanence - band 67000 FROZEN for the E106+ series; changing the band requires its own scope check (NOT pre-registered).
- R-8: enrage interaction - at 16 the enrage threshold is ceil(16 x 0.5) = 8 (was 9); the phase2 block is untouched (frozen), so the enrage timing is a data-driven consequence measured in the sweep (late wave-10+ fights reach enrage), not hidden. Phase2 triggers at the frozen hpFrac 0.5, so the trigger FRACTION is unchanged - the only timing change is the -2 absolute.

## Verification evidence (measured this session, I685)
- git: HEAD 60579db (I684 close = origin/main, rev-list 0/0; verified), worktree clean after the I684 commit.
- dist: 6,971,083 B / 206 files (I684 close re-measure, byte-identical to I683 ship). CLOSE FLOOR E108 = 7,297,600 - 6,971,083 = 326,517 B WITH MEASUREMENT.
- config.js (CRLF, BOM 18 FEFF): :327 `    maxHp: 18,         // E108 (ST-641) T1b: 24 -> 18 TTK (wave-10 Splicer wall 6/30 plateau: -25% spiral+aimed exposure on every boss wave; enrage threshold 12 -> 9; cheapness documented in scope-check-E108.md)` - the full-line pair occurrence==1; the rest of the splicer block per the Frozen bounds (hpFirstWave 15 / hpStep 8 / hpCap 72 / radius 2.6 / score 600 / split 2xM / holdRadius 11 / orbitSpeed 0.5 / spin 0.4 / enterTime 1.2 / arms 2 / armSpin 0.9 / spiralEvery 0.7 / boltSpeed 6.0 / aimEvery 2.6 / phase2 {hpFrac 0.5, orbitSpeedMult 1.4, armSpinMult 1.5, spiralEveryMult 0.65, aimEveryMult 0.7, spin 1.2}).
- grep tests/*.test.js: the ONLY literal splicer maxHp pin is splicer.test.js:29 `assert.equal(s.maxHp, 18);` - all other maxHp references data-driven or other bosses (Monolith 64/40, campaign 96/175/76, warden).
- sweep683.mjs (.evidence/I683/, 19,422 B, sha256-16 6A12715973AF518B) - the sweep686 clone base; label occurrences verified on disk: I683 x7 (line 1 "I683 E108" x1 / line 85 "E103/I683" x1 / line 129 "E103/I683" x1 / line 244 ".evidence/I683/rules683.md" x1 / line 308 x2 ["I683 E108" + "ST-626/I683"] / line 309 ".evidence/I683/rules683.md" x1) / "I683 E108" x2 / "ST-626/I683" x1 / "E103/I683" x2 / ".evidence/I683/rules683.md" x2 / rules683 x4 (2 full-path + 2 bare) / sweep683 x5 / results683 x1 (line 329) / run_gate683 x1 / "deferrals to E109" x1 (line 1) / 67000 x4 / ST-626 x2 / BASE_SPEEDS [6, 8, 9, 10, 15] + s===6 resolve + SEEDS line (line 11) present.
- run_gate683.cjs (.evidence/I683/, 4,822 B, sha256-16 0165F21C6399E084) - the GATE686 clone base. .evidence/I683/pwa491.mjs (5,725 B, sha256-16 330BA467064292B3) - the pwa491 clone source (the documented re-pin ../). run_close684.cjs (.evidence/I684/, 5,181 B, sha256-16 A861A427FDEDBB6D) - the I687 close-kit clone base.
- sweep683 record (.evidence/I683/results683.txt) - the shipped 10-lever base on band 67000: 30/30 died, median 10, reach13 10/30 (lineage best), SPLICER 3/30 (broke the 6/30 plateau), B56 8/30, M56 5/30, M56' 8/30, gunship 3/30, H 10/30, w10 17 started / 7 cleared, wall ms 15,380, primary tally {"gunship":3,"MONOLITH":7,"bullet_unknown":5,"phantom":2,"sentry":2,"wasp":3,"rock_S":4,"rock_M":1,"SPLICER":3}, best seed 67004 wave 18 (379,610/1,020) - the E109 starting record (permanent instrument).
- I684 close: dist 6,971,083 B / 206 (fresh re-measure); CLOSE FLOOR E108 = 326,517 B WITH MEASUREMENT; CLOSEGATE684 6/6 = 5/6 EXACT + 1 documented re-pin [pwa491 manifest ../]; vendor 4/4 EXACT A65DE049A7F38B40 / 7AB0784CD2532367 / F549248412C62B9A / 7FF9ACF50F006017 + decoder D428E73A000057C6 29,256 B.
- Bookkeeping tails verified on disk: iterations ends "Docs-only: dist byte-identical 6,971,083 B / 206. NEXT I685 = ST-643 E109 OPEN (scope-check WITH the sweep683 record)." (no trailing NL); epics ends "P4 DEMOTED / S1 variant - band 67000 permanent).\n"; stories ends "NEXT I685 = ST-643 E109 OPEN (scope-check WITH the sweep683 record).\n"; active ends "P4 DEMOTED / S1 variant - band 67000 permanent.\n"; timeline ends "ound has to decide we can afford to pay.\n"; CHANGELOG "## [Unreleased]" occ==1; AGENTS.md open-clause anchor "CLOSE FLOOR unchanged until I684);" occ==1.
- scope-check-E109.md ABSENT before this write (this file, NEW).

## DoD
- ST-643 (I685): 7-file bookkeeping + scope-check-E109.md FROZEN, ONE atomic commit (8 paths: 7 modified + 1 NEW), dist byte-identical 6,971,083 B / 206, npm test 1,262/1,262 (inherited - zero src change), vendor 4/4 + decoder D428E73A000057C6.
- ST-644 (I686): T1b-16 ONE pass (config.js:327 full-line pair + splicer.test.js:29 re-pin) + lever-applied npm test 1,262/1,262 (the re-pin lands in the same pass; any ADDITIONAL red = AMENDMENT, recorded) + build 0 vendor 4/4 + dist measured (byte-identical expected) + GATE686 6/6 + sweep686 record (band 67000) + frozen Option-B verdict with the TIGHTENED (b) <= 2/30 (OR AMENDMENT; (b) or (d) or (e) FAIL -> straight C1).
- ST-645 (I687): G109.0 close gate 6/6 + CLOSE FLOOR E109 WITH MEASUREMENT + AGENTS.md refresh (accept: T1b-16 ships, dist byte-identical expected; fail: byte-identical C1 pattern).

## Next owner
- ST-644 (I686) per the landing plan.

## Numbering correction (appended at I686 tracking)

This document was drafted in the I685 session under pre-shift numbering (open = I685, lever round = I686, close = I687). The I685 mobile side patch (ST-644) then took the I685 slot, so every iteration reference in this document shifts by +1; the story numbers are unchanged (ST-643 = open, ST-644 = lever round, ST-645 = close):
- Open = I686 (ST-643, this tracking).
- Lever round = I687 (ST-644): harness sweep687 / rules687 / GATE687 in .evidence/I687/ (the clone-swap list shifts accordingly: sweep686 -> sweep687, rules686 -> rules687, GATE686 -> GATE687, .evidence/I686/ -> .evidence/I687/, harness-label I686 -> I687; occurrence-asserted as pre-registered). The pre-run 6/6 marker set is .evidence/I685/*.out (the CLOSEGATE685 set, the most recent close-gate outputs after the side patch).
- Close = I688 (ST-645): CLOSEGATE688 (run_close688.cjs) with OUTDIR .evidence/I688/.
- Everything else in this document is unchanged and stands frozen: the lever (T1b-16 splicer.maxHp 18 -> 16, config.js:327 full-line pair), the FROZEN permanent band 67000 (the SEEDS line stays byte-identical; a new band was REJECTED - any band-68700 wording outside this document is superseded), the frozen acceptance ((b) TIGHTENED <= 2/30 + (d) reach13 >= 3/30 + (e) 6-harness EXACT; (a)/(c) comparability-only + R-FLAG), the adjudication, the ONE pre-registered test re-pin (tests/splicer.test.js:29), and the scope fit (dist byte-identical expected).
