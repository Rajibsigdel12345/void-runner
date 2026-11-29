# E107 scope check - K1b splicer.armSpin 1.2 -> 0.9: single-lever round ON THE SHIPPED base, adjudicated on the FROZEN permanent band 67000

Opened I679 (ST-637). Follows the I678 close (E106 G106.0 CLOSED, SHIP variant: CLOSEGATE678 6/6 = 5/6 EXACT + 1 documented re-pin [pwa491 manifest '../'], dist 6,968,184 B / 205, CLOSE FLOOR E106 = 329,416 B WITH MEASUREMENT).

## Why this round (the E104 measured lesson + the E106 ship)
- The E104 measurement (WITH MEASUREMENT): T1 splicer.maxHp 30 -> 24 MOVED THE WALL - SPLICER primary 11/30 -> 7/30 (sweep668). The E104 lesson: the wave-10 Splicer wall is a TTK wall, not a bolt-speed wall (E103 measured K1 bolt-speed 7.0 -> 6.0 UNCHANGED at 11/30).
- The E106 ship (sweep670, band 67000): the 8-lever set P2+P3+Q1+R1+S1+G1+K1+T1 accepted under the FROZEN OPTION B instrument - (b) SPLICER 6/30 (BEST EVER in the 10-point lineage 7/7/7/11/11/7/8/6... incl. the no-lever baseline 11 and the pre-TTK 13) + (d) reach13 6/30 + (e) GATE676 6/6 EXACT -> ACCEPT, first ship in the E95-E105 series. The wall now stands at 6/30 ON THE PERMANENT INSTRUMENT.
- K1b (armSpin 1.2 -> 0.9) is the PRE-REGISTERED deferral from E104/E105/E106 (the "alternate axis" after TTK): the spiral-arm rotation. A slower arm writes a WIDER spiral - the same bolts, the same cadence, but the threads sit further apart, so the weave is looser. This is the first NEW lever on the bench since E95: everything before it was a re-landing of the same 8-lever set under different adjudicators.
- The E107 question (report-level): does the slower arm reduce the SPLICER wave-10 primary on band 67000 from 6/30 to <= 5/30 without moving the median out of the 8-10 band? The adjudication gates are the FROZEN Option-B template - UNCHANGED thresholds (no loosening, no tightening, no new band).

## The lever (single; on the shipped base)
- K1b splicer.armSpin 1.2 -> 0.9 (config.js:340, full-line pair incl. the trailing comment; the ONLY change in the round).
- Phase2 FROZEN: armSpinMult 1.5 stays - so the enrage arm also slows (1.2 x 1.5 = 1.8 -> 0.9 x 1.5 = 1.35 rad/s). Documented single-knob consequence; the sweep reaches enrage (late wave-10+ fights) so the effect is measured, not hidden.
- Shipped base (unchanged, FROZEN for this round): P2 boss.burst.speed 6.0 / P3 boss.fireEvery 2.6 / Q1 splicer.spiralEvery 0.7 / R1 enemyBullets.life 3.0 / S1 wave.bossContentFrac 0.67 / G1 gunship.boltSpeed 5.0 / K1 splicer.boltSpeed 6.0 / T1 splicer.maxHp 24 + e351a92 manifest fix.

## Wall record (measured; 13-sweep table)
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
- sweep670 (identical set, FIXED BAND 67000, E106 OPTION B = THE SHIP): 30/30 died / median 10 / reach13 6/30 / SPLICER 6/30 (BEST EVER) / B56 8/30 / M56 0/30 / gunship 4/30 / H 12/30 / w10 17 started / 7 cleared / wall ms 9,812 / primary tally {"rock_M":4,"MONOLITH":6,"SPLICER":6,"bullet_unknown":4,"gunship":4,"rock_S":5,"sentry":1} / best seed 67012 wave 15 (293,473/826) - the E107 starting record (shipped base, permanent instrument).

## The E107 design question - decision + pre-registration
- Problem: the wall stands at 6/30 on the permanent band; the shipped set is the measured base; the round's job is the next single lever on that base (K1b, pre-registered since E104).
- Decision (PRE-REGISTERED, FROZEN): ONE lever - K1b splicer.armSpin 1.2 -> 0.9. Adjudicated on the FROZEN OPTION B template: (b) SPLICER <= 7/30 + (d) reach13 >= 3/30, both ON BAND 67000, + (e) 6-harness EXACT. (a) B56 + (c) median = COMPARABILITY-ONLY (non-gating, measured + reported + lineage-tracked) + R-FLAG. Thresholds UNCHANGED - the instrument and the bar both stand.
- Band discipline (FROZEN): band 67000 is the PERMANENT INSTRUMENT (E106 pre-registration) - reused as-is, no new band, no re-selection. Bands used to date: 64200/64700/64900/65000/65100/65300/65900/66100/66400/66700/66800/66900 + 67000 (frozen). Cross-round comparability is the point: sweep670 (6/30) vs sweep680 (K1b) on the SAME 30 seeds.
- Direction note (honest framing, measured): the (b) gate ALREADY PASSES at 6/30. K1b's measured risk is REGRESSION (6/30 -> 7-8/30 = FAIL -> C1), not rescue. That is the correct property of a single-lever probe on a passing wall: if the geometry axis does not help, the shipped base stands untouched.

## The harness section
- sweep680.mjs = content-asserted clone of .evidence/I677/sweep670.mjs [19,422 B] (make_sweep680.cjs; every swap occurrence-asserted; ZERO logic changes):
  1. "I677 E106" -> "I680 E107" (2)
  2. "E103/I677" -> "E103/I680" (2)
  3. "ST-626/I677" -> "ST-626/I680" (1)
  4. ".evidence/I677/rules670.md" -> ".evidence/I680/rules680.md" (2)
  5. "rules670.md" -> "rules680.md" (2 remaining)
  6. "sweep670" -> "sweep680" (5)
  7. "results670" -> "results680" (1)
  8. "run_gate676" -> "run_gate680" (1)
  9. "deferrals to E106" -> "deferrals to E108" (1)
  Band 67000 UNCHANGED - NO seed swap (the FROZEN permanent instrument; the SEEDS line stays byte-identical: `const SEEDS = Array.from({ length: 30 }, (_, i) => 67000 + i);`).
  Residual check (PRE-RUN, I583/I570): zero lines matching sweep670|results670|run_gate676|rules670|I677; E103 = 9 (round-identity tokens stay); I680 = 7; 67000 = 4; sweep680 = 5; BASE_SPEEDS [6, 8, 9, 10, 15] + resolve s===6 + SEEDS line present.
- The harness reads the LIVE config (zero logic references to armSpin - verified: the single armSpin occurrence in sweep670.mjs is a header comment). K1b needs NO harness change.
- rules680.md = freshly written (rules680.src.txt -> LF-normalized rules680.md), FROZEN PRE-RUN in .evidence/I680/, line-asserted before first run: header (I680/ST-638/E107, K1b single lever on the shipped base) + 30 FIXED seeds 67000+i + GATE680 + frozen acceptance (b)/(d)/(e) gates + (a)/(c) comparability + R-FLAG + metric definitions identical to rules670.md sec.3 WITH sweep670 added to every metric record + adjudication (ALL GATES PASS -> ACCEPT, ship K1b -> I681 close; (b) or (d) FAIL or (e) non-EXACT -> straight C1: git restore src/core/config.js) + baselines section (sweep647..sweep670).
- Gate harness: GATE680 = run_gate680.cjs (content-asserted clone of .evidence/I677/run_gate676.cjs [4,839 B]: header rewrite for the K1b round + OUTDIR .evidence/I680/ + labels GATE680 + pwa491 harness -> .evidence/I680/pwa491.mjs [byte-identical copy of the I678 documented re-pin 5,725 B - the manifest now ships with '../', so the gate measures against the shipped manifest state]) + PRE-RUN 6/6 marker re-verification against .evidence/I678/*.out + ports 4200/5173/5199 free-verified.
- Name note: run_gate680.cjs / sweep680.mjs / results680.txt - no collisions with existing .evidence files (sweep670.mjs, run_gate676.cjs, run_gate670.cjs [E104] all distinct).

## Test-pinning map (ZERO re-pins - verified on disk this session)
- grep tests/*.test.js for 'armSpin' = ZERO references. splicer.test.js arm assertions are data-driven: :34 (arms >= 1, reads CONFIG) / :65-71 (one bolt per arm per shot, arms data-driven) / :75-86 (the two arms fire PI apart - an offset check, independent of armSpin) / :168 (steady-state formula = (arms/spiralEvery + 1/aimEvery) * e.life - no armSpin term).
- Therefore I680 = ONE line changed in ONE file: config.js:340 full-line pair (value + trailing comment). No test changes, no waves.js changes, no other config changes.
- NOT touched (frozen at shipped values): every other splicer field (radius 2.6 / hpFirstWave 15 / hpStep 8 / hpCap 72 / holdRadius 11 / orbitSpeed 0.5 / spin 0.4 / enterTime 1.2 / arms 2 / aimEvery 2.6 / the entire phase2 block incl. armSpinMult 1.5 / score 600 / split 2xM) + the shipped 8-lever set + the whole rest of config.js.

## Scope Fit
- Code-only: config.js:340 (one full-line pair). No Blender (fleet FROZEN), no new dist files (205).
- I679 = docs-only -> dist byte-identical 6,968,184 B / 205. I680 = CODE (one value line) -> dist EXPECTED byte-identical (same-width value swap "1.2" -> "0.9"; the minifier strips comments; if non-identical, measured + documented). I681 = close (accept: byte-identical expected; C1: byte-identical restore).

## Research (FROZEN at open I679)
- cgs-scope-check + cgs-balance-check applied (scope pre-registration, cut ladder, measurement protocol; the single-lever attribution discipline is the P4 lesson - one SPLICER lever per round).
- NO new external research: the lever is the pre-registered deferral (E104/E105/E106) on the measured in-repo lineage (13-sweep table above); the in-repo record supersedes (E101/E102/E104/E105 finding: no purpose-matched external content).

## Landing plan (PRE-REGISTERED)
- ST-637 (I679): this open - scope FROZEN (docs-only, dist byte-identical 6,968,184 B / 205).
- ST-638 (I680): K1b ONE pass (patch680.cjs: single occurrence-asserted full-line pair in config.js:340; dry-run first) + lever-applied npm test (expected 1,261/1,261 GREEN, zero re-pins pre-registered; any additional red = AMENDMENT, recorded) + build 0 vendor 4/4 (A65DE049A7F38B40 / 7AB0784CD2532367 / F549248412C62B9A / 7FF9ACF50F006017 + decoder D428E73A000057C6 29,256 B) + dist measured (byte-identical expected) + GATE680 6/6 (PRE-RUN markers vs .evidence/I678/*.out) + sweep680 (band 67000; rules680.md FROZEN PRE-RUN, line-asserted) + frozen Option-B adjudication. NO escalation lever pre-registered.
- ST-639 (I681): G107.0 close gate (kit clone of the I678 close kit -> run_close681.cjs, label CLOSEGATE681, OUTDIR .evidence/I681/, PRE-RUN 6/6 markers vs .evidence/I680/*.out, pwa491 = byte-identical I678 clone) + CLOSE FLOOR E107 WITH MEASUREMENT + AGENTS.md refresh (item-4 chain append + CLOSE FLOOR E107 clause [E106 demoted to prior]). ACCEPT path: K1b ships (dist byte-identical expected). FAIL path: C1 (below) + G107.0 close on the restored tree (byte-identical pattern).

## Frozen bounds
- splicer block: EXACTLY ONE change - armSpin 1.2 -> 0.9 [K1b]. Frozen: everything else in the block (see the Test-pinning map "NOT touched" list) + the shipped 8-lever set at its shipped values (P2 6.0 / P3 2.6 / Q1 0.7 / R1 3.0 / S1 0.67 / G1 5.0 / K1 6.0 / T1 24).
- wave block / gunship block / boss block / enemyBullets / mines / hp scale both blocks / warden / other enemy blocks / spawn mix / E94 pacing / campaign (flightPath / levelState / campaign boss / checkpoint / storage) / vendor / PWA / audio / camera / input / all 34 GLBs (201,245 t) FROZEN.

## Frozen acceptance (FROZEN - the Option-B template, thresholds UNCHANGED)
- (a) B56: COMPARABILITY-ONLY (measured + reported + lineage-tracked; NON-gating). Lineage reference (13-point): 10/4/12/13/8/12/8/5/5/3/8/6/8 (best 3, worst 13).
- (b) SPLICER wave-10 primary kills <= 7/30 ON FIXED BAND 67000 [GATE].
- (c) median death wave: COMPARABILITY-ONLY (measured + reported + lineage-tracked; NON-gating). Lineage reference: band 8-10.
- (d) >= 3/30 reach wave >= 13 ON FIXED BAND 67000 [GATE].
- (e) 6-harness gate EXACT [GATE: causal483 13,350 / playframe A 22/92,435 + P 11/2,076 / B 52/200,808 / pwa491 11/11 (the I678 documented re-pin '../') / fleet628 34/34 GLB 201,245 t / causal495 3-arm - all EXPECTED EXACT unchanged: K1b is wave-10+ Splicer material and no gate harness reaches wave 10 (causal495/483 demo pilot ends wave 2; playframe B frame 50 wave 1)].
- R-FLAG (non-gating): (a) B56 >= 14/30 (beyond the 13-point lineage worst 13) or (c) median <= 7 (2+ below the lineage band floor 8) -> REGRESSION-FLAG note in the sweep record for the next round's review.
- Frozen adjudication (FROZEN): (b) FAIL -> straight C1. (d) FAIL -> straight C1. (e) any gate non-EXACT -> C1. (b)+(d)+(e) all PASS -> ACCEPT (ship K1b; -> I681 close). R-FLAG never gates. NO escalation lever.

## Measurement protocol
- sweep680: 30 seeds 67000+i (FROZEN PERMANENT BAND - the same 30 seeds as sweep670), full director + kiter, cap 36,000 ticks @ 1/60, headless node (in-process, zero servers/tabs); rules680.md FROZEN PRE-RUN in .evidence/I680/; harness = content-asserted clone of sweep670.mjs, zero logic changes (labels only, per the harness section).
- Gate harnesses (ST-638 + ST-639): causal495 (dist :4200) / causal483 (dev :5173, DEMO PILOT) / playframe491 (dev :5173) / playframe483 (shares the playframe491 windows) / pwa491 (dist :5199, the I678 documented re-pin clone) / fleet628 (34/34 GLB / 201,245 t).
- Every run: wall ms + per-run lines + tallies recorded in .evidence/I680/results680.txt.

## Budget (pre-registered)
- Start (I678 close, fresh dist re-measured): 6,968,184 B / 205 files.
- Close target: 7,297,600 B (7,400,000 ceiling - 102,400 B close-floor).
- Envelope at open: 329,416 B.
- ST-638 expected delta: 0 B (byte-identical expected - same-width value swap, comments stripped by the minifier). Worst-case budget: +100 B (measured, documented).
- Cut ladder floor: 102,400 B (never cross the close target).

## Cut ladder (pre-registered)
- C1 (frozen): git restore src/core/config.js (ONE file - the round touches no test files and no waves.js; sweep680.mjs is .evidence scratch, not committed, so the harness needs no revert) + accept-with-documentation + deferrals to E108 WITH the sweep680 record: splicer.enterTime 1.2 -> 1.6 / Q5 (orbitSpeed 0.5 -> 0.35) / P5 (everyMult 0.65 -> 0.75, vetoed with measurement) / P6 (enemyBullets.speed 9 -> 8) / P4 DEMOTED / S1 variant (deeper 0.5 taper or wave-5-only). NO gate re-tune pre-registered: the (b) gate already PASSES the shipped base at 6/30 - if K1b regresses it, that is the gate doing its job, and E108 decides.
- No second fiddle: one pass per landing; each ladder invocation recorded as an AMENDMENT.

## REJECTED at open
- K1b + a second concurrent Splicer lever (enterTime or Q5): REJECTED - the P4 lesson, measured: one SPLICER lever per round; a concurrent pair makes the verdict unattributable (sweep653: +P4 on the Q1 base MOVED B56 8 -> 12 while the SPLICER wall held - the shape lever's effect was confounded).
- A new seed band (e.g. 68000): REJECTED - band 67000 is the FROZEN permanent instrument (E106 pre-registration); a new band breaks cross-round comparability (sweep670's 6/30 is the reference) and is post-hoc selection in all but name.
- Gate loosening or tightening (b) <= 7/30: REJECTED - the thresholds are frozen at the Option-B values; this round moves one config value, nothing else.
- phase2 armSpinMult 1.5 -> 1.2 (the enrage-only variant): REJECTED - a second knob on the same axis inside one round = attribution confound; the enrage multiplier is part of the enrage identity; K1b's enrage effect (1.8 -> 1.35 rad/s) is a documented single-knob consequence and the sweep measures it.
- Blender asset work / new dist files: REJECTED - the fleet is FROZEN; code-only round (205 files).

## Deferrals (out of E107, queue intact)
- splicer.enterTime 1.2 -> 1.6 / Q5 splicer.orbitSpeed 0.5 -> 0.35 / P5 burst.everyMult 0.65 -> 0.75 (vetoed with measurement) / P6 enemyBullets.speed 9 -> 8 (boss-aimed-bolt semantics) / P4 burst.offsetSpin 0.45 -> 0.30 (DEMOTED) / S1 variant (deeper 0.5 or wave-5-only) IF (a) R-FLAGS.

## Risks
- R-1: (b) already passes at 6/30 - K1b's measured risk is regression (7-8/30 -> FAIL -> C1), not rescue. Correct property of a probe on a passing wall: the shipped base stands if the geometry axis does not help.
- R-2: (a)/(c) comparability + R-FLAG retained from E105/E106 (the standing instrument); if a threshold trips, that is a review input, not a verdict.
- R-3: K1b also slows the enrage arm (phase2 0.9 x 1.5 = 1.35 rad/s vs 1.8) - documented single-knob consequence; no gate reaches enrage (wave 10+).
- R-4: gate (e) neutral by construction - K1b is wave-10+ Splicer material; causal495/483 demo pilot ends wave 2; playframe B frame 50 wave 1 -> all 6 EXPECTED EXACT, zero re-pins. If any gate shifts, that is UNEXPECTED -> C1 input.
- R-5: single-site patch correctness - the full-line pair occurrence==1 verified on disk (CRLF-aware); the fresh lever-applied npm test (1,261) is the designed catch; C1's atomic restore is one file.
- R-6: sweep680 label drift - the clone MUST pass the residual check (zero lines matching sweep670|results670|run_gate676|rules670|I677; 67000 STAYS - the frozen band) before first run (the I583/I570 lesson).
- R-7: byte-identical dist expectation - "1.2" -> "0.9" is same-width and the minifier strips the comment -> dist expected byte-identical 6,968,184 B / 205; if non-identical, measure + document (still inside the +100 B worst-case budget).
- R-8: band permanence - band 67000 FROZEN for the E106+ series; changing the band requires its own scope check (NOT pre-registered).

## Verification evidence (measured this session, I679)
- git: HEAD 469933ccee192ba6fa8665782bf3fd147328acce (I678 close, pushed; remote verified at I678 via git ls-remote), worktree clean.
- config.js (CRLF): :340 `    armSpin: 1.2,      // rad/s the arm rotates (spiral tightness)` (the ONLY armSpin in config.js; :347 `armSpinMult: 1.5` is the frozen phase2 multiplier).
- grep tests/*.test.js 'armSpin' = ZERO references (splicer.test.js arm assertions data-driven: :34 / :65-71 / :75-86 PI-offset / :168 steady-state formula without armSpin).
- sweep670.mjs (.evidence/I677/, 19,422 B) - the sweep680 clone base; label occurrences verified on disk: I677 E106 x2 / E103/I677 x2 / ST-626/I677 x1 / .evidence/I677/rules670.md x2 / rules670.md x4 total (2 full-path) / deferrals to E106 x1 / run_gate676 x1 / sweep670 x5 / results670 x1 / 67000 x4 / armSpin x1 (header comment only - ZERO logic references; the harness reads live config) / GATE676 x0 / I678 x0 / E107 x0 / sweep680 x0.
- run_gate676.cjs (.evidence/I677/, 4,839 B) - the GATE680 clone base; .evidence/I678/pwa491.mjs (5,725 B) - the pwa491 clone source (the documented re-pin '../'; all other 10 checks byte-identical to the I491 original).
- sweep670 record (.evidence/I677/results670.txt) - the shipped base on band 67000: 30/30 died, median 10, reach13 6/30, SPLICER 6/30, B56 8/30, M56 0/30, w10 17 started / 7 cleared, H 12/30, wall ms 9,812, primary tally {"rock_M":4,"MONOLITH":6,"SPLICER":6,"bullet_unknown":4,"gunship":4,"rock_S":5,"sentry":1}, best seed 67012 wave 15 (293,473/826) - the E107 starting record.
- I678 close: dist 6,968,184 B / 205 (fresh re-measure); CLOSE FLOOR E106 = 329,416 B WITH MEASUREMENT; CLOSEGATE678 6/6 = 5/6 EXACT + 1 documented re-pin; vendor 4/4 EXACT A65DE049A7F38B40 / 7AB0784CD2532367 / F549248412C62B9A / 7FF9ACF50F006017 + decoder D428E73A000057C6 29,256 B.
- Bookkeeping tails verified on disk: epics ends "NEXT I679 = ST-637 E107 OPEN (...; band 67000 FROZEN permanent instrument).\n"; stories ends "...+ push (the push also ships e351a92 to origin).\n"; iterations ends "...AGENTS.md chain append + commit + push)." (no trailing NL); timeline ends "on the base we just shipped.\n"; active ends "...[I679 E107 open docs-only = unchanged 6,968,184 / 205; no CLOSE FLOOR change] + commit + push.\n"; CHANGELOG "## [Unreleased]" occ==1; AGENTS.md chain anchor "); CLOSE FLOOR E106 = 329,416 B measured at G106.0 (I678:" occ==1 (48,502 B).
- scope-check-E107.md ABSENT before this write (this file, NEW).

## DoD
- ST-637 (I679): 7-file bookkeeping + scope-check-E107.md FROZEN, ONE atomic commit (8 paths: 7 modified + 1 NEW), dist byte-identical 6,968,184 B / 205, npm test 1,261/1,261 (inherited - zero src change), vendor 4/4 + decoder D428E73A000057C6.
- ST-638 (I680): K1b ONE pass (config.js:340 full-line pair) + lever-applied npm test 1,261/1,261 (zero re-pins expected; any additional red = AMENDMENT, recorded) + build 0 vendor 4/4 + dist measured (byte-identical expected) + GATE680 6/6 + sweep680 record (band 67000) + frozen Option-B acceptance verdict (OR AMENDMENT; (b) or (d) or (e) FAIL -> straight C1).
- ST-639 (I681): G107.0 close gate 6/6 + CLOSE FLOOR E107 WITH MEASUREMENT + AGENTS.md refresh (accept: K1b ships, dist byte-identical expected; fail: byte-identical C1 pattern).

## Next owner
- ST-638 (I680) per the landing plan.
