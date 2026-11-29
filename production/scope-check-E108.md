# E108 scope check - T1b splicer.maxHp 24 -> 18: single-lever round on the measured 6/30 plateau, adjudicated on the FROZEN permanent band 67000

Opened I682 (ST-640). Follows the I681 close (E107 G107.0 CLOSED, SHIP variant: CLOSEGATE681 6/6 = 5/6 EXACT + 1 documented re-pin [pwa491 manifest ../], dist 6,968,622 B / 205, CLOSE FLOOR E107 = 328,978 B WITH MEASUREMENT).

## Why this round (the TTK gradient + the 6/30 plateau)
- The E104 measurement (WITH MEASUREMENT): T1 splicer.maxHp 30 -> 24 MOVED THE WALL - SPLICER primary 11/30 -> 7/30 (sweep668). TTK is the ONLY lever lineage that has ever moved the wave-10 Splicer wall (SPLICER lineage 14-point: 642 11 / 647 13 / 649 6 / 650 5 / 651 7 / 653 7 / 659 7 / 661 7 / 664 11 / 667 11 / 668 7 / 669 8 / 670 6 / 680 6 - the pre-TTK 11-13 cluster vs the post-TTK 6-8 band; cadence, bolt-speed, and arm-geometry levers all measured-ineffective on it).
- The E106/E107 ship (sweep670 + sweep680, band 67000): the 9-lever set P2+P3+Q1+R1+S1+G1+K1+T1+K1b stands shipped; the wall is a MEASURED 6/30 PLATEAU on the permanent instrument - two independent runs on the same 30 seeds both read 6/30 (sweep670 K1-base, sweep680 +K1b), so the band is stable and 6/30 is not seed noise.
- K1 (bolt speed, E103: 11/30 unchanged) and K1b (arm geometry, E107: 6/30 -> 6/30) are both measured-ineffective on the wall. The only axis with a measured gradient is TTK, and one step remains on that axis at its current value (24).
- The E108 question (report-level): does T1b maxHp 24 -> 18 push the SPLICER wave-10 primary BELOW the 6/30 plateau (<= 5/30) on band 67000 without moving the median out of the 8-10 band (upper R-FLAG >= 11 added as the cheapness review)? The adjudication gates are the Option-B template with (b) TIGHTENED 7 -> 5 (rationale below); all other thresholds unchanged.

## The lever (single; on the shipped base)
- T1b splicer.maxHp 24 -> 18 (config.js:327, full-line pair incl. the trailing comment; the ONLY config change in the round).
- ONE test re-pin (pre-registered): tests/splicer.test.js:29 `assert.equal(s.maxHp, 24);` -> `assert.equal(s.maxHp, 18);` - the ONLY literal splicer maxHp pin in tests/ (verified on disk this session; every other maxHp reference is data-driven or a different boss).
- Mechanism (data-driven): wave-10 splicer hp 24 -> 18 (-25%); enrage threshold ceil(0.5 x maxHp) = 12 -> 9; the whole splicerHpForWave curve shifts down by 6 (hpCap 72 binds only above wave ~50 - never reached in the sweep); the demo pilot's damage rate is constant, so the splicer's presence (spiral + aimed-bolt exposure) shortens ~25% - the T1 mechanism one step deeper.
- Cheapness cost (the explicit price, pre-registered): T1b weakens the Splicer on EVERY boss wave, not only wave 10 - every splicer fight from wave 10 up takes a -25% hp hit. That is the designed cost of buying the wall down; it is recorded as part of the ACCEPT decision and watched via the (c) median + the NEW upper R-FLAG.
- Shipped base (unchanged, FROZEN for this round): P2 boss.burst.speed 6.0 / P3 boss.fireEvery 2.6 / Q1 splicer.spiralEvery 0.7 / R1 enemyBullets.life 3.0 / S1 wave.bossContentFrac 0.67 / G1 gunship.boltSpeed 5.0 / K1 splicer.boltSpeed 6.0 / K1b splicer.armSpin 0.9 (+ T1 maxHp 24 = the lever site).

## Wall record (measured; 14-sweep table)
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
- sweep670 (identical set, FIXED BAND 67000, E106 OPTION B = THE SHIP): 30/30 died / median 10 / reach13 6/30 / SPLICER 6/30 (BEST EVER) / B56 8/30 / M56 0/30 / gunship 4/30 / H 12/30 / w10 17 started / 7 cleared / wall ms 9,812 / primary tally {"rock_M":4,"MONOLITH":6,"SPLICER":6,"bullet_unknown":4,"gunship":4,"rock_S":5,"sentry":1} / best seed 67012 wave 15 (293,473/826).
- sweep680 (+K1b, FIXED BAND 67000, E107 = THE SHIP): 30/30 died / median 10 / reach13 7/30 / SPLICER 6/30 (PLATEAU CONFIRMED - second independent 6/30 on the band) / B56 8/30 / M56' 8/30 / gunship 4/30 / H 12/30 / w10 17 started / 7 cleared / wall ms 5,569 / primary tally {"SPLICER":6,"MONOLITH":6,"bullet_unknown":5,"rock_M":2,"phantom":1,"gunship":4,"rock_S":4,"wasp":1,"sentry":1} / best seed 67005 wave 14 (228,016/658) - the E108 starting record (shipped 9-lever base, permanent instrument).

## The E108 design question - decision + pre-registration
- Problem: the wall is a measured 6/30 plateau; the only axis with a measured gradient is TTK; the round's job is ONE step deeper on that axis (T1b) and, if TTK proves saturated, a documented accept-the-wall decision for E109.
- Decision (PRE-REGISTERED, FROZEN): ONE lever - T1b splicer.maxHp 24 -> 18 (+ the one pre-registered test re-pin). Adjudicated on the Option-B template with (b) TIGHTENED to <= 5/30: the wall stands at 6/30, so an unchanged 6/30 is a NO-OP and a no-op must not ship - shipping 18 with no measured gain would pay the cheapness cost for nothing, and a saturated TTK at 24 is precisely the fact E109 needs to accept the wall. (d) reach13 >= 3/30 + (e) 6-harness EXACT UNCHANGED. (a) B56 + (c) median = COMPARABILITY-ONLY (non-gating, measured + reported + lineage-tracked) + R-FLAG, with a NEW upper (c) flag >= 11 (cheapness review; lineage max is 10).
- Band discipline (FROZEN): band 67000 is the PERMANENT INSTRUMENT (E106 pre-registration) - reused as-is, no new band, no re-selection. Bands used to date: 64200/64700/64900/65000/65100/65300/65900/66100/66400/66700/66800/66900 + 67000 (frozen). Cross-round comparability is the point: sweep670/680 (6/30) vs sweep683 (T1b) on the SAME 30 seeds.
- Direction note (honest framing, measured): with (b) tightened, this round is a TRUE PROBE - PASS requires a sub-plateau move (<= 5/30); a no-op 6/30 FAILS -> C1 and the shipped base stands. That is the correct property of the round's actual question ("is TTK saturated at 24?").

## The harness section
- sweep683.mjs = content-asserted clone of .evidence/I680/sweep680.mjs [19,422 B, sha256-16 49BE27D294AF19FB] (make_sweep683.cjs; every swap occurrence-asserted; ZERO logic changes):
  1. "I680 E107" -> "I683 E108" (2)
  2. "ST-626/I680" -> "ST-626/I683" (1)
  3. "E103/I680" -> "E103/I683" (2)
  4. ".evidence/I680/rules680.md" -> ".evidence/I683/rules683.md" (2)
  5. "rules680" -> "rules683" (2 remaining)
  6. "sweep680" -> "sweep683" (5)
  7. "results680" -> "results683" (1)
  8. "run_gate680" -> "run_gate683" (1)
  9. "deferrals to E108" -> "deferrals to E109" (1)
  I680 residual after swaps 1-4: 0 (7 = 2 + 1 + 2 + 2). Band 67000 UNCHANGED - NO seed swap (the SEEDS line stays byte-identical: `const SEEDS = Array.from({ length: 30 }, (_, i) => 67000 + i);`; 67000 x4 stays; ST-626 x2 stays; the E103 round-identity tokens stay).
  Residual check (PRE-RUN, I583/I570): zero lines matching I680|sweep680|results680|rules680|run_gate680; I683 = 8; sweep683 = 5; 67000 = 4; BASE_SPEEDS [6, 8, 9, 10, 15] + resolve s===6 + SEEDS line present.
- The harness reads the LIVE config (the splicer reads CONFIG at spawn; ZERO logic references to maxHp in the harness). T1b needs NO harness change.
- rules683.md = freshly written (rules683.src.txt -> LF-normalized rules683.md), FROZEN PRE-RUN in .evidence/I683/, line-asserted before first run: header (I683/ST-641/E108, T1b single lever on the shipped 9-lever base) + 30 FIXED seeds 67000+i + GATE683 + frozen acceptance (b)/(d)/(e) gates ((b) TIGHTENED <= 5/30) + (a)/(c) comparability + R-FLAG (incl. the new upper median flag) + metric definitions identical to rules680.md sec.3 WITH sweep680 added to every metric record + adjudication (ALL GATES PASS -> ACCEPT, ship T1b -> I684 close; (b) or (d) FAIL or (e) non-EXACT -> straight C1: git restore src/core/config.js tests/splicer.test.js) + baselines section (sweep647..sweep680).
- Gate harness: GATE683 = run_gate683.cjs (content-asserted clone of .evidence/I680/run_gate680.cjs [4,015 B, sha256-16 41D354B0240B954E]: header rewrite for the T1b round + OUTDIR .evidence/I683/ + labels GATE683 + pwa491 harness -> .evidence/I683/pwa491.mjs [byte-identical copy of the I678 documented re-pin, 5,725 B sha256-16 330BA467064292B3 - the manifest ships with ../, so the gate measures against the shipped manifest state]) + PRE-RUN 6/6 marker re-verification against .evidence/I681/*.out + ports 4200/5173/5199 free-verified.
- Naming note: GATE683/sweep683 are named on the lever-round iteration I683 (the E107 pattern: GATE680/sweep680 @ I680); the close at I684 = CLOSEGATE684 (run_close684.cjs, kit clone of run_close681.cjs [5,070 B]). No collisions with existing .evidence files.

## Test-pinning map (ONE pre-registered re-pin - verified on disk this session)
- tests/splicer.test.js:29 `  assert.equal(s.maxHp, 24);` - the ONLY literal splicer maxHp pin in tests/. Re-pinned to 18 in the SAME pass as the config change.
- Every other maxHp reference is data-driven (reads CONFIG at test time) and passes at 18 unchanged: splicer.test.js:21/42-44/92-93 / e8cBatch.test.js:155/174-177/385 (174-175 assert splicerHpForWave vs CONFIG.splicer.maxHp - both sides data-driven) / boss.test.js:52-55/114-121/131-132 (Monolith) / bossPhase2.test.js:102 (Monolith 64) / bossTally.test.js:31 (Monolith 40) / stages.test.js:139/176/196 (campaign 96/175/76) / campaignBoss.test.js (campaign) / e8cBatch.test.js:377-385 (warden/monolith/splicer contracts, data-driven).
- Therefore I683 = ONE full-line pair in config.js:327 + ONE line in splicer.test.js:29. No waves.js changes, no other test changes, no other config changes.
- NOT touched (frozen at shipped values): every other splicer field (hpFirstWave 15 / hpStep 8 / hpCap 72 / radius 2.6 / score 600 / split 2xM / holdRadius 11 / orbitSpeed 0.5 / spin 0.4 / enterTime 1.2 / arms 2 / armSpin 0.9 / spiralEvery 0.7 / boltSpeed 6.0 / aimEvery 2.6 / the entire phase2 block incl. armSpinMult 1.5) + the shipped 8-lever set + the whole rest of config.js.

## Scope Fit
- Code-only: config.js:327 (one full-line pair) + tests/splicer.test.js:29 (one line). No Blender (fleet FROZEN), no new dist files (205).
- I682 = docs-only -> dist byte-identical 6,968,622 B / 205. I683 = CODE (one value line + one test line) -> dist EXPECTED byte-identical (same-width value swap "24" -> "18"; the minifier strips comments; the test file never ships to dist - only config.js lands in the bundle). I684 = close (accept: byte-identical expected; C1: byte-identical restore).

## Research (FROZEN at open I682)
- cgs-scope-check + cgs-balance-check applied (scope pre-registration, cut ladder, measurement protocol; the single-lever attribution discipline is the P4 lesson - one SPLICER lever per round).
- NO new external research: the lever is the pre-registered TTK-axis continuation (E104 T1 shipped the first step; 18/16 deferred since) on the measured in-repo lineage (14-sweep table above); the in-repo record supersedes (E101/E102/E104/E105 finding: no purpose-matched external content).

## Landing plan (PRE-REGISTERED)
- ST-640 (I682): this open - scope FROZEN (docs-only, dist byte-identical 6,968,622 B / 205).
- ST-641 (I683): T1b ONE pass (patch683.cjs: TWO occurrence-asserted full-line swaps - config.js:327 full-line pair + splicer.test.js:29; dry-run first) + lever-applied npm test (expected 1,261/1,261 GREEN after the re-pin; any additional red = AMENDMENT, recorded) + build 0 vendor 4/4 (A65DE049A7F38B40 / 7AB0784CD2532367 / F549248412C62B9A / 7FF9ACF50F006017 + decoder D428E73A000057C6 29,256 B) + dist measured (byte-identical expected) + GATE683 6/6 (PRE-RUN markers vs .evidence/I681/*.out) + sweep683 (band 67000; rules683.md FROZEN PRE-RUN, line-asserted) + frozen Option-B adjudication with the TIGHTENED (b). NO escalation lever pre-registered.
- ST-642 (I684): G108.0 close gate (kit clone of the I681 close kit -> run_close684.cjs, label CLOSEGATE684, OUTDIR .evidence/I684/, PRE-RUN 6/6 markers vs .evidence/I683/*.out, pwa491 = byte-identical I678 clone) + CLOSE FLOOR E108 WITH MEASUREMENT + AGENTS.md refresh (item-4 chain append + CLOSE FLOOR E108 clause [E107 demoted to prior]). ACCEPT path: T1b ships (dist byte-identical expected). FAIL path: C1 (below) + G108.0 close on the restored tree (byte-identical pattern).

## Frozen bounds
- splicer block: EXACTLY ONE change - maxHp 24 -> 18 [T1b]. Frozen: everything else in the block (see the Test-pinning map "NOT touched" list) + the shipped 8-lever set at its shipped values (P2 6.0 / P3 2.6 / Q1 0.7 / R1 3.0 / S1 0.67 / G1 5.0 / K1 6.0 / K1b 0.9) + T1's comment history is replaced by T1b's (full-line pair swap).
- test files: EXACTLY ONE change - splicer.test.js:29 (24 -> 18). Frozen: every other test file.
- wave block / gunship block / boss block / enemyBullets / mines / hp scale both blocks / warden / other enemy blocks / spawn mix / E94 pacing / campaign (flightPath / levelState / campaign boss / checkpoint / storage) / vendor / PWA / audio / camera / input / all 34 GLBs (201,245 t) FROZEN.

## Frozen acceptance (FROZEN - the Option-B template, (b) TIGHTENED for the TTK gradient)
- (a) B56: COMPARABILITY-ONLY (measured + reported + lineage-tracked; NON-gating). Lineage reference (14-point): 10/4/12/13/8/12/8/5/5/3/8/6/8/8 (best 3, worst 13).
- (b) SPLICER wave-10 primary kills <= 5/30 ON FIXED BAND 67000 [GATE - TIGHTENED from 7: the wall stands at 6/30 and a no-op must not ship; see the design question].
- (c) median death wave: COMPARABILITY-ONLY (measured + reported + lineage-tracked; NON-gating). Lineage reference: band 8-10 (14-point: 9/10/9/8/10/10/10/9.5/10/10/9.5/10/10/10).
- (d) >= 3/30 reach wave >= 13 ON FIXED BAND 67000 [GATE].
- (e) 6-harness gate EXACT [GATE: causal483 13,350 / playframe A 22/92,435 + P 11/2,076 / B 52/200,808 / pwa491 11/11 (the I678 documented re-pin ../) / fleet628 34/34 GLB 201,245 t / causal495 3-arm - all EXPECTED EXACT unchanged: T1b is wave-10+ Splicer material and no gate harness reaches wave 10 (causal495/483 demo pilot ends wave 2; playframe B frame 50 wave 1)].
- R-FLAG (non-gating): (a) B56 >= 14/30 (beyond the 14-point lineage worst 13) OR (c) median <= 7 (2+ below the lineage band floor 8) OR (c) median >= 11 (NEW upper flag - beyond the lineage max 10; a CHEAPNESS review input - a too-weak splicer shows up as the median drifting above the band) -> REGRESSION/CHEAPNESS-FLAG note in the sweep record for the next round's review.
- Frozen adjudication (FROZEN): (b) FAIL -> straight C1. (d) FAIL -> straight C1. (e) any gate non-EXACT -> C1. (b)+(d)+(e) all PASS -> ACCEPT (ship T1b; -> I684 close). R-FLAG never gates. NO escalation lever.

## Measurement protocol
- sweep683: 30 seeds 67000+i (FROZEN PERMANENT BAND - the same 30 seeds as sweep670/sweep680), full director + kiter, cap 36,000 ticks @ 1/60, headless node (in-process, zero servers/tabs); rules683.md FROZEN PRE-RUN in .evidence/I683/; harness = content-asserted clone of sweep680.mjs, zero logic changes (labels only, per the harness section).
- Gate harnesses (ST-641 + ST-642): causal495 (dist :4200) / causal483 (dev :5173, DEMO PILOT) / playframe491 (dev :5173) / playframe483 (shares the playframe491 windows) / pwa491 (dist :5199, the I678 documented re-pin clone) / fleet628 (34/34 GLB / 201,245 t).
- Every run: wall ms + per-run lines + tallies recorded in .evidence/I683/results683.txt.

## Budget (pre-registered)
- Start (I681 close, fresh dist re-measured): 6,968,622 B / 205 files.
- Close target: 7,297,600 B (7,400,000 ceiling - 102,400 B close-floor).
- Envelope at open: 328,978 B.
- ST-641 expected delta: 0 B (byte-identical expected - same-width value swap "24" -> "18", comments stripped by the minifier; the test file never ships to dist). Worst-case budget: +100 B (measured, documented).
- Cut ladder floor: 102,400 B (never cross the close target).

## Cut ladder (pre-registered)
- C1 (frozen): git restore src/core/config.js tests/splicer.test.js (TWO files - the round touches nothing else; sweep683.mjs is .evidence scratch, not committed, so the harness needs no revert) + accept-with-documentation + deferrals to E109 WITH the sweep683 record: T1b-16 variant (maxHp 18 -> 16, only if the 18 result shows the gradient continuing) / (ii) accept-the-wall + wave-13+ depth study (reach13 7/30) / (iii) wave-5/6 bullet_unknown + rock_M residual / dist-determinism hardening [NEW] / mobile camera-slide + FIRE button [NOTICE] / enterTime 1.2 -> 1.6 / Q5 (orbitSpeed 0.5 -> 0.35) / P5 (everyMult 0.65 -> 0.75, vetoed with measurement) / P6 (enemyBullets.speed 9 -> 8) / P4 DEMOTED / S1 variant (deeper 0.5 taper or wave-5-only). NO gate re-tune pre-registered: the (b) tightening is the E108 design decision (a no-op must not ship), frozen at open.
- No second fiddle: one pass per landing; each ladder invocation recorded as an AMENDMENT.

## REJECTED at open
- T1b-16 first (maxHp 24 -> 16): REJECTED - one step per round on the measured axis (the P4 lesson + the T1 precedent: 30 -> 24 was one step); 16 would skip the 18 data point and double the cheapness cost before the gradient is known to continue; 16 stays deferred as the E109 variant conditional on the sweep683 record.
- A second concurrent lever (enterTime or Q5 alongside T1b): REJECTED - the P4 lesson, measured: one SPLICER lever per round; a concurrent pair makes the verdict unattributable (sweep653: +P4 confounded the shape-lever verdict).
- Keeping (b) at <= 7/30 (template unchanged): REJECTED - at 7/30 a no-op 6/30 would ship, paying the cheapness cost for zero measured gain; the round's actual question is "is TTK saturated at 24?" and the gate must encode it. This is the ONLY threshold change from the Option-B template, frozen at open.
- A new seed band (e.g. 68000/68300): REJECTED - band 67000 is the FROZEN permanent instrument (E106 pre-registration); a new band breaks cross-round comparability (sweep670/680's 6/30 is the reference) and is post-hoc selection in all but name.
- Accept-the-wall as the E108 design (skip TTK, go straight to wave-13+ depth / wave-5/6 residual): REJECTED at open - the TTK gradient is the only measured mover and one step remains on the axis; "accept the wall" becomes the DOCUMENTED E109 decision, made WITH the sweep683 record (if T1b is a no-op, the wall is TTK-saturated at 24 and acceptance is the measured choice).
- Blender asset work / new dist files: REJECTED - the fleet is FROZEN; code-only round (205 files).

## Deferrals (out of E108, queue intact)
- T1b-16 variant (maxHp 18 -> 16, conditional on the sweep683 gradient) / (ii) accept-the-wall + wave-13+ depth study / (iii) wave-5/6 bullet_unknown + rock_M residual / dist-determinism hardening (the I680 re-baseline exposed the line-ending drift) / mobile PUBG-style right-side camera-slide + dedicated on-screen FIRE button (both NOTICE; both need scope-checks) / splicer.enterTime 1.2 -> 1.6 / Q5 splicer.orbitSpeed 0.5 -> 0.35 / P5 burst.everyMult 0.65 -> 0.75 (vetoed with measurement) / P6 enemyBullets.speed 9 -> 8 (boss-aimed-bolt semantics) / P4 burst.offsetSpin 0.45 -> 0.30 (DEMOTED) / S1 variant (deeper 0.5 or wave-5-only) IF (a) R-FLAGS.

## Risks
- R-1: the tightened (b) (7 -> 5) makes a no-op FAIL: if T1b lands at 6/30, C1 restores the shipped base and E109 decides accept-the-wall. That is the DESIGNED outcome for a saturated TTK, not a harness failure.
- R-2: cheapness drift - T1b shifts the whole splicer hp curve down by 6 (every boss wave, not only wave 10). If the (c) median rises to >= 11 (the new upper R-FLAG), that is a cheapness review input for E109 - non-gating, but recorded.
- R-3: gate (e) neutral by construction - T1b is wave-10+ Splicer material; causal495/483 demo pilot ends wave 2; playframe B frame 50 wave 1 -> all 6 EXPECTED EXACT, zero re-pins. If any gate shifts, that is UNEXPECTED -> C1 input.
- R-4: single-site patch correctness - both full-line swaps occurrence==1 verified on disk (CRLF-aware); the fresh lever-applied npm test (1,261) is the designed catch; C1's atomic restore is two files.
- R-5: sweep683 label drift - the clone MUST pass the residual check (zero lines matching I680|sweep680|results680|rules680|run_gate680; 67000 STAYS - the frozen band) before first run (the I583/I570 lesson).
- R-6: byte-identical dist expectation - "24" -> "18" is same-width and the minifier strips the comment -> dist expected byte-identical 6,968,622 B / 205 (the test file never ships to dist); if non-identical, measure + document (still inside the +100 B worst-case budget).
- R-7: band permanence - band 67000 FROZEN for the E106+ series; changing the band requires its own scope check (NOT pre-registered).
- R-8: enrage interaction - at 18 the enrage threshold is ceil(18 x 0.5) = 9 (was 12); the phase2 block is untouched (frozen), so the enrage timing is a data-driven consequence measured in the sweep (late wave-10+ fights reach enrage), not hidden.

## Verification evidence (measured this session, I682)
- git: HEAD ab1dce179951c103de26b2b16bcda702996a6b9e (I681 close, pushed; verified via git ls-remote), worktree clean.
- config.js (CRLF, BOM 18 FEFF): :327 `    maxHp: 24,         // E104 (ST-629) T1: 30 -> 24 TTK (wave-10 Splicer wall: -20% total spiral exposure, -21% enrage exposure)` - the full-line pair occurrence==1; :340 `armSpin: 0.9` (shipped K1b) and the rest of the block per the Frozen bounds.
- grep tests/*.test.js: the ONLY literal splicer maxHp pin is splicer.test.js:29 `assert.equal(s.maxHp, 24);` - all other maxHp references data-driven or other bosses (Monolith 64/40, campaign 96/175/76, warden).
- sweep680.mjs (.evidence/I680/, 19,422 B, sha256-16 49BE27D294AF19FB) - the sweep683 clone base; label occurrences verified on disk: I680 x7 (line 1 x1 / line 85 E103/I680 x1 / line 129 E103/I680 x1 / line 244 .evidence/I680/rules680.md x1 / line 308 x2 ["I680 E107" + "ST-626/I680"] / line 309 .evidence/I680/rules680.md x1) / "I680 E107" x2 / "ST-626/I680" x1 / "E103/I680" x2 / ".evidence/I680/rules680.md" x2 / rules680 x4 (2 full-path + 2 bare: line 272 + line 308) / sweep680 x5 (line 1 x2 incl. "WITH the sweep680 record") / results680 x1 (line 329) / run_gate680 x1 / "deferrals to E108" x1 (line 1) / 67000 x4 / ST-626 x2 / BASE_SPEEDS [6, 8, 9, 10, 15] + s===6 resolve + SEEDS line present.
- run_gate680.cjs (.evidence/I680/, 4,015 B, sha256-16 41D354B0240B954E) - the GATE683 clone base. .evidence/I681/pwa491.mjs (5,725 B, sha256-16 330BA467064292B3) - the pwa491 clone source (the documented re-pin ../). run_close681.cjs (.evidence/I681/, 5,070 B) - the I684 close-kit clone base.
- sweep680 record (.evidence/I680/results680.txt) - the shipped base on band 67000: 30/30 died, median 10, reach13 7/30, SPLICER 6/30, B56 8/30, M56' 8/30, gunship 4/30, H 12/30, w10 17 started / 7 cleared, wall ms 5,569, primary tally {"SPLICER":6,"MONOLITH":6,"bullet_unknown":5,"rock_M":2,"phantom":1,"gunship":4,"rock_S":4,"wasp":1,"sentry":1}, best seed 67005 wave 14 (228,016/658) - the E108 starting record (second independent 6/30 on the permanent band).
- I681 close: dist 6,968,622 B / 205 (fresh re-measure, pre- and post-CLOSEGATE681); CLOSE FLOOR E107 = 328,978 B WITH MEASUREMENT; CLOSEGATE681 6/6 = 5/6 EXACT + 1 documented re-pin; vendor 4/4 EXACT A65DE049A7F38B40 / 7AB0784CD2532367 / F549248412C62B9A / 7FF9ACF50F006017 + decoder D428E73A000057C6 29,256 B.
- Bookkeeping tails verified on disk: epics ends "NEXT I682 = ST-640 E108 OPEN (scope-check-E108.md: the 6/30 plateau decision - TTK deeper vs accept-the-wall vs wave-5/6 residual).\n"; stories ends "+ ONE atomic commit (7 docs files) + push.\n"; iterations ends "NEXT I682 = ST-640 E108 OPEN." (no trailing NL); timeline ends "on the table for the next round.\n"; active ends "+ ONE atomic commit (7 docs files) + push; NEXT I682 = ST-640 E108 OPEN (scope-check-E108.md).\n"; CHANGELOG "## [Unreleased]" occ==1; AGENTS.md chain anchor "); CLOSE FLOOR E107 = 328,978 B measured at G107.0 (I681:" occ==1 (49,922 B, BOM3, LF).
- scope-check-E108.md ABSENT before this write (this file, NEW).

## DoD
- ST-640 (I682): 7-file bookkeeping + scope-check-E108.md FROZEN, ONE atomic commit (8 paths: 7 modified + 1 NEW), dist byte-identical 6,968,622 B / 205, npm test 1,261/1,261 (inherited - zero src change), vendor 4/4 + decoder D428E73A000057C6.
- ST-641 (I683): T1b ONE pass (config.js:327 full-line pair + splicer.test.js:29 re-pin) + lever-applied npm test 1,261/1,261 (the re-pin lands in the same pass; any ADDITIONAL red = AMENDMENT, recorded) + build 0 vendor 4/4 + dist measured (byte-identical expected) + GATE683 6/6 + sweep683 record (band 67000) + frozen Option-B verdict with the TIGHTENED (b) <= 5/30 (OR AMENDMENT; (b) or (d) or (e) FAIL -> straight C1).
- ST-642 (I684): G108.0 close gate 6/6 + CLOSE FLOOR E108 WITH MEASUREMENT + AGENTS.md refresh (accept: T1b ships, dist byte-identical expected; fail: byte-identical C1 pattern).

## Next owner
- ST-641 (I683) per the landing plan.
