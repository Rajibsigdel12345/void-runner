# E106 scope check - Option-B fixed-seed-band validation: re-land P2+P3+Q1+R1+S1+G1+K1+T1 in ONE pass, adjudicated on pre-registered band 67000

Opened I676 (ST-634). Follows the I675 close (E105 G105.0 CLOSED: CLOSEGATE675 6/6 EXACT zero re-pins, CLOSE FLOOR E105 = 329,615 B WITH MEASUREMENT, dist 6,967,985 B / 205 fresh re-measured; byte-identical I673->I675).

## Why this round (the E105 outcome / the (b) boundary finding)
- The E105 lever round (I674, sweep669, fresh 66900 band) adjudicated the IDENTICAL 8-lever set (P2+P3+Q1+R1+S1+G1+K1+T1) under the FIXED OPTION A acceptance: (b) SPLICER 8/30 GATE FAIL (<= 7/30), (d) reach13 5/30 PASS, (e) GATE673 6/6 EXACT, (a) B56 6/30 + (c) median 10 comparability-only (no R-FLAG) -> frozen straight C1 (byte-identical).
- The (b) boundary finding (measured): the same 8-lever set measured 7/30 on band 66800 (sweep668) and 8/30 on band 66900 (sweep669). T1's TTK fix (11/30 -> 7-8/30) is real; the failure is the adjudicator: a hard <= 7/30 on 30 fresh seeds per round sits AT the seed-variance boundary (SPLICER lineage 7/7/7/11/11/7/8).
- Series record (measured, per the AGENTS.md close-floor chain): E95-E105 = 11 lever rounds, zero shipped sets. 3 were true lever/wall failures (E95 P1 - every metric worse; E102/E103 - the pre-TTK Splicer wall at (b) 11/30); 8 were adjudication-boundary losses on metrics at a one-seed distance or with no causal path from that round's levers (E96 (d) reach13 2/30 one seed short; E97/E99/E100 (a) B56 seed band 12-13/30; E101 (c) median 9.5; E104 (a) 8/30 + (c) 9.5 coin flip while the wall moved 11/30 -> 7/30; E105 (b) 8/30 one seed over). The fresh-seed coin flip is the series-level constraint, now measured twice over (E104: (a)/(c); E105: (b)).
- E106 = the fixed-seed-band validation round (E105's pre-registered fallback, now the natural response): pre-register a fixed seed band BEFORE any run; adjudicate (b) on that band; the result is a deterministic, reproducible fact (seeded RNG, cap-bounded harness), not a per-round coin flip.

## The E105 finding (measured, WITH MEASUREMENT)
- sweep669 record (the E106 starting record, .evidence/I674/results669.txt): 30/30 died, median 10, reach13 5/30, B56 6/30 (M56 2/30, M56' 6/30), SPLICER 8/30, w10 19 started / 9 cleared, H 14/30 (strict 13/30), wall ms 17,552. Tally (primary) {"MONOLITH":6,"SPLICER":8,"bullet_unknown":7,"sentry":1,"gunship":4,"rock_M":1,"rock_S":3}. Acceptance as-run: (a) 6/30 comparability-only / (b) FAIL 8/30 / (c) 10 comparability-only / (d) PASS 5/30 / (e) PASS 6/6 EXACT -> straight C1.
- The (b) boundary (the design input): same set, band 66800 = 7/30 (sweep668) / band 66900 = 8/30 (sweep669). SPLICER lineage (primary): 651 7 / 659 7 / 661 7 / 664 11 / 667 11 / 668 7 / 669 8.
- Baseline reference (no-lever set, sweep642): SPLICER 11/30, reach13 1/30, median 9.

## THE E106 DESIGN QUESTION - decision + pre-registration
- Problem: per-round fresh-seed adjudication at a boundary threshold. E105 fixed (a)/(c) (comparability-only) but (b) itself is AT the boundary: 7 on one band, 8 on the next. Re-running E105 with fresh seeds only redraws the same coin.
- Decision (PRE-REGISTERED, FROZEN): OPTION B - FIXED SEED BAND 67000+i (i = 0..29). Adjudicate (b) SPLICER <= 7/30 and (d) reach13 >= 3/30 ON BAND 67000. The thresholds are UNCHANGED (no loosening): the fix is the instrument, not the bar.
- Band selection discipline (FROZEN): band 67000 is FRESH - never run on any lever set (bands used to date: 64200/64700/64900/65000/65100/65300/65900/66100/66400/66700/66800/66900). Band 66800 is explicitly NOT eligible: it measured 7/30 on this exact set at sweep668 - pre-registering a band already known to pass is post-hoc selection, exactly the bias the freeze protocol exists to prevent.
- Answers to E105's three Option-B objections (pre-registered at E105 open, WITH MEASUREMENT):
  - (i) "two sweeps per round" - does NOT occur: the gates are ABSOLUTE (SPLICER <= 7/30 vs the measured no-lever baseline 11/30; reach13 >= 3/30 vs baseline 1/30), not relative to a band base, so NO band-base validation sweep is needed. One sweep per round - the same process cost as E98-E105.
  - (ii) "band selection is one draw of the same seed variance" - ACKNOWLEDGED, retained as R-1. The draw is agreed BEFORE the outcome is seen, and the band becomes a PERMANENT INSTRUMENT: every E106+ round is measured on the same band 67000, so cross-round comparisons are apples-to-apples and a pass/fail is a stable fact (no redraws). The series-level alternative (fresh seeds per round) is the measured-worse adjudicator: 11 rounds, zero ships, 8 boundary losses.
  - (iii) "second frozen document surface" - does NOT occur: the band + the acceptance live in this scope check's frozen-acceptance section. One surface.
- R-FLAG + (a)/(c) comparability: RETAINED from E105 (they are now the standing measurement instrument, unchanged).

## The lever set (re-landed; identical to I671/I674; NO new lever)
- P2 boss.burst.speed 7.0 -> 6.0 (config.js:306) / P3 boss.fireEvery 2.2 -> 2.6 (config.js:281) / Q1 splicer.spiralEvery 0.6 -> 0.7 (config.js:340) / R1 enemyBullets.life 4.0 -> 3.0 (config.js:770) / S1 wave.bossContentFrac 0.67 (new config.js line after :215; WaveDirector.contentFor boss-wave taper + isBossWave in waves.js) / G1 gunship.boltSpeed 5.5 -> 5.0 (config.js:496) / K1 splicer.boltSpeed 7.0 -> 6.0 (config.js:341, measured constant) / T1 splicer.maxHp 30 -> 24 (config.js:326, measured effective: SPLICER 11/30 -> 7-8/30).
- Why the whole set (not T1 alone): the set is the measured base (sweep667/668/669 ran on it); dismantling it re-exposes the wave-8 gunship wall (G1's job) and confounds the Splicer measurement (the E104 R-6 note, standing). The round's verdict is the set's verdict.
- Why NO new lever this round: the round is about the INSTRUMENT (the band), not a new lever. K1b (armSpin 1.2 -> 0.9) is the next single-lever round on whatever base ships (E107) - a concurrent K1b here would be a second concurrent SPLICER lever = attribution confound (the P4 lesson).

## Wall record (measured; 12-sweep table)
- sweep642 (baseline, no levers): median 9 / reach13 1/30 / SPLICER 11/30 / B56 10/30 / w10 cleared 1/30 / H 21/30 / wall ms 5,649.
- sweep647 (P2+P3): median 10 / reach13 2/30 / SPLICER 13/30 / B56 4/30 / w10 cleared 5/30 / wall ms 5,483.
- sweep649 (Q1): median 9 / reach13 2/30 / SPLICER 6/30 / B56 12/30 / w10 cleared 3/30 / wall ms 5,458.
- sweep650 (Q1+Q2): median 8 / reach13 3/30 / SPLICER 5/30 / B56 13/30 / w10 cleared 3/30 / wall ms 4,919 (Q2 REJECTED).
- sweep651 (P2+P3+Q1): median 10 / reach13 2/30 / SPLICER 7/30 / B56 8/30 / w10 started 17 / cleared 3 / H 10/30 / wall ms 5,302.
- sweep653 (+P4): 30/30 died / median 10 / reach13 2/30 / SPLICER 7/30 / B56 12/30 / wall ms 4,748 (P4 DEMOTED).
- sweep659 (P2+P3+Q1+R1): 30/30 / median 10 / reach13 5/30 / SPLICER 7/30 / B56 8/30 / M56 0/30 / H 7/30 / w10 cleared 5/30 / wall ms 20,531.
- sweep661 (+S1@0.67): 30/30 / median 9.5 / reach13 3/30 / SPLICER 7/30 / B56 5/30 / M56 3/30 / H 11/30 / w10 cleared 8/30 / wall ms 7,866 ((c) FAIL -> C1).
- sweep664 (+G1, the E102 set): 30/30 / median 10 / reach13 6/30 / SPLICER 11/30 / B56 5/30 / M56 3/30 / gunship 1/30 / H 16/30 / w10 21 started / 7 cleared / wall ms 8,638 ((b) FAIL 11/30 -> C1).
- sweep667 (+K1, the E103 set): 30/30 / median 10 / reach13 5/30 / SPLICER 11/30 (UNCHANGED vs sweep664 - K1 did NOT move the wall) / B56 3/30 / M56 3/30 / gunship 1/30 / H 14/30 / w10 21 started / 9 cleared / wall ms 6,777 ((b) FAIL 11/30 -> C1).
- sweep668 (+T1, the E104 set): 30/30 / median 9.5 / reach13 5/30 / SPLICER 7/30 (MOVED THE WALL: 11/30 -> 7/30) / B56 8/30 / M56 1/30 / M56' 8/30 / gunship 3/30 / H 9/30 / w10 15 started / 6 cleared / wall ms 5,025 ((a) FAIL 8/30 + (c) FAIL 9.5 -> straight C1).
- sweep669 (identical set, fresh 66900 band, the E105 OPTION A round): 30/30 / median 10 / reach13 5/30 / SPLICER 8/30 (the (b) BOUNDARY: 7/30 on 66800) / B56 6/30 / M56 2/30 / M56' 6/30 / gunship 4/30 / H 14/30 (strict 13/30) / w10 19 started / 9 cleared / wall ms 17,552 ((b) FAIL 8/30 -> straight C1; THE E106 record - the (b) boundary finding).

## The harness section (sweep670 = content-asserted clone of sweep669.mjs - ZERO logic changes)
- The re-landed set is IDENTICAL to I671/I674's lever-applied tree, so sweep669.mjs's harness (kiter, cap 36,000 ticks @ 1/60, BULLET_LIFE_TICKS 3/DT for R1, attribution BASE_SPEEDS [6,8,9,10,15] + resolve s===6) is exactly right for sweep670 as-is.
- Label fixes ONLY (I583/I570 lesson - ALL label occurrences verified on disk this session; the I677 clone asserts every occurrence PRE-RUN before first run):
  - 66900 (4x) -> 67000
  - sweep669 (5x) -> sweep670
  - results669.txt (1x) -> results670.txt
  - run_gate673.cjs (1x) -> run_gate676.cjs
  - I674 (7x total; 2x as "I674 E105" -> "I677 E106") -> I677
  - comment "deferrals to E105" (1x) -> "deferrals to E106" (cosmetic)
  - RESIDUAL CHECK: the clone contains ZERO lines matching 66900|sweep669|results669|run_gate673|I674.
- rules670.md = content-asserted clone of rules669.md (8,853 B on disk; 66900 x6 / sweep669 x10 / I674 x8 / E105 x9; the fixed band 67000 + the frozen acceptance incl. comparability-only (a)/(c) + R-FLAG + the wall definitions + the death-source tally format + the per-wave started/cleared table + the harness-inherited note), FROZEN PRE-RUN in .evidence/I677/, line-asserted before first run.
- Name note: run_gate670.cjs (E104's gate clone, .evidence/I671/) coexists with sweep670.mjs - distinct file names, no collision; run_gate670.cjs does not appear in sweep669.mjs, so the residual check above is complete.

## Test-pinning map (identical to I671/I674's 24-site patch; all occurrence==1 on disk, CRLF-aware)
Re-land (13 sites - the EXACT I668/I671/I674 set):
1-5. bossBurst.test.js: :28 b.speed 7.0 -> 6.0 [P2] + 4 geometry sites (ring cos/sin, offset cos/sin) "x 7.0" -> "x 6.0" [P2].
6-8. e9Batch.test.js: the data-driven life test (loop bound + final step, the single "4.0" reference) [R1] + rim-cull title + premise comment (assert unchanged) [R1].
9-11. endless.test.js: :40 contentFor(10) 14 -> 9 / :42 contentFor(50) cap -> 24 [S1] + :111 director-run wave-10 14 -> 9 (the I662 amendment) [S1].
12. config.js:496 gunship boltSpeed 5.5 -> 5.0 [G1] - the config lever itself (re-land).
13. gunship.test.js:34 boltSpeed 5.5 -> 5.0 [G1].
T1 (1 test site):
14. splicer.test.js:29 "assert.equal(s.maxHp, 30);" -> "assert.equal(s.maxHp, 24);" (occurrence==1; the file is LF; single-line pair - no CRLF concerns).
Config (8 sites): :281 fireEvery 2.2 -> 2.6 / :306 burst.speed 7.0 -> 6.0 / :326 maxHp 30 -> 24 (full-line pair incl. comment) / :340 spiralEvery 0.6 -> 0.7 / :341 boltSpeed 7.0 -> 6.0 / :496 boltSpeed 5.5 -> 5.0 / :770 life 4.0 -> 3.0 / NEW line after :215 wave.bossContentFrac 0.67.
waves.js (2 sites): contentFor boss-wave taper + isBossWave (from S1).
Total 24 sites over 7 files - patch677.cjs = content-asserted clone of patch674.cjs (6,221 B on disk, 24 occurrence-asserted pairs; dry-run first; every occurrence==1 re-verified on disk at I677).
NOT re-pinned (verified I670/I671 sessions, unchanged): splicer.test.js :40-44 (hp curve data-driven - holds at 24) / :92-103 (enrage model data-driven) / :123 + :140 (constructor INPUTS) / :157-171 (gap/steady-state data-driven); e8cBatch.test.js :150-155 / :169 (splicerHpForWave <= bossHpForWave invariant holds at 24 at every wave 10..500) / :174-175 / :385 (data-driven); bossTally.test.js :47/:97 "hp: 52" synthetic input; bossPhase2.test.js :223 data-driven; campaignBoss.js 0 references to cfg.splicer (own cb.hp[level] table - grep-verified; the campaign boss is NOT affected by T1).

## Scope Fit
- Code-only: 8 config lines (re-land P2 :306 / P3 :281 / Q1 :340 / K1 :341 / G1 :496 / R1 :770 + S1 NEW :216 bossContentFrac 0.67 + T1 :326 maxHp 30 -> 24) + 2 waves.js sites (contentFor taper + isBossWave, from S1) + 14 test re-pin sites in ONE pass - IDENTICAL to I671/I674's applied patch. NO new lever this round. No Blender (fleet FROZEN), no new dist files (205).
- I676 = docs-only -> dist byte-identical 6,967,985 B / 205. I677 = CODE change -> dist delta NON-zero expected (a few hundred B - config value lines + waves.js taper; test/harness files are not shipped); budget +1,000 B worst case, measured.

## Research (FROZEN at open I676)
- cgs-scope-check + cgs-balance-check applied (scope pre-registration, cut ladder, measurement protocol; the instrument fix is a measurement-METHOD decision derived from the in-repo 12-sweep record + the (b) boundary finding, not a pre-round hypothesis - the cgs-balance-check measurement-over-invention rule).
- NO new external research this round: the round is a re-adjudication of a measured lever set under a pre-registered instrument; the in-repo sweep record supersedes (E101/E102/E104/E105 finding: no purpose-matched content).

## Landing plan (PRE-REGISTERED)
- ST-634 (I676): this open - scope FROZEN (docs-only, dist byte-identical).
- ST-635 (I677): apply the set ONE pass (patch677.cjs = content-asserted clone of patch674.cjs, 24 sites over 7 files, dry-run first) + fresh lever-applied npm test (expected 1,261/1,261; any additional red beyond the 14 pre-registered sites = AMENDMENT, recorded) + GATE676 (clone .evidence/I674/run_gate673.cjs -> run_gate676.cjs, label GATE676, OUTDIR .evidence/I677/, PRE-RUN 6/6 marker re-verify against the current gate .outs in .evidence/I675/) + sweep670 (clone per the harness section; seeds 67000+i; rules670.md FROZEN PRE-RUN, line-asserted before first run [I583/I570]) + acceptance (a)-(e) incl. R-FLAG. NO escalation lever pre-registered.
- ST-636 (I678): ACCEPT path: G106.0 close gate (clone the I675 close kit -> run_close678.cjs, label CLOSEGATE678, OUTDIR .evidence/I678/, PRE-RUN 6/6 marker re-verify against the I677 GATE676 .out files) + CLOSE FLOOR E106 WITH MEASUREMENT + AGENTS.md refresh (item-4 chain + CLOSE FLOOR E106 clause [E105 demoted to prior]) - this is a SHIP round (dist grows a few hundred B; the lever set lands in the shipped tree). FAIL path: C1 (frozen, below) + G106.0 close on the restored tree (byte-identical pattern, E96-E105 precedent).

## Frozen bounds
- splicer block: EXACTLY three changes - maxHp 30 -> 24 [T1] + spiralEvery 0.6 -> 0.7 [Q1] + boltSpeed 7.0 -> 6.0 [K1]. Frozen: radius 2.6 / hpFirstWave 15 / hpStep 8 / hpCap 72 / holdRadius 11 / orbitSpeed 0.5 [Q5] / spin 0.4 / enterTime 1.2 / arms 2 / armSpin 1.2 [K1b - E107's single-lever round on whatever base ships] / aimEvery 2.6 / score 600 / split 2xM / the entire phase2 block.
- wave block / gunship block / boss block / enemyBullets / mines / hp scale both blocks / warden / other enemy blocks / spawn mix / E94 pacing / campaign (flightPath / levelState / campaign boss / checkpoint / storage) / vendor / PWA / audio / camera / input / all 34 GLBs (201,245 t) frozen - bossContentFrac 0.67 re-landed is the ONLY wave-block change; gunship boltSpeed 5.5 -> 5.0 the ONLY gunship-block change; boss burst.speed 7.0 -> 6.0 [P2] + fireEvery 2.2 -> 2.6 [P3] the ONLY boss-block changes; enemyBullets life 4.0 -> 3.0 [R1] the ONLY enemyBullets-block change.

## Frozen acceptance (FROZEN)
- (a) B56: COMPARABILITY-ONLY (measured + reported + lineage-tracked; NON-gating). Lineage reference (12-point): 10/4/12/13/8/12/8/5/5/3/8/6 (best 3, worst 13).
- (b) SPLICER wave-10 primary kills <= 7/30 ON FIXED BAND 67000 [GATE].
- (c) median death wave: COMPARABILITY-ONLY (measured + reported + lineage-tracked; NON-gating). Lineage reference: band 8-10.
- (d) >= 3/30 reach wave >= 13 ON FIXED BAND 67000 [GATE].
- (e) 6-harness gate EXACT [GATE: causal483 13,350 / playframe A 22/92,435 + P 11/2,076 / B 52/200,808 / pwa491 11/11 / fleet628 34/34 GLB 201,245 t / causal495 3-arm - the re-landed set verified EXACT at GATE670 (I671) and GATE673 (I674), so all EXPECTED EXACT unchanged; the pre-registered re-pin contingency stays documented but is NOT expected to fire].
- R-FLAG (non-gating): (a) B56 >= 14/30 (beyond the 12-point lineage worst 13) or (c) median <= 7 (2+ below the lineage band floor 8) -> REGRESSION-FLAG note in the sweep record for the next round's review.
- Frozen adjudication (FROZEN): (b) FAIL -> straight C1. (d) FAIL -> straight C1. (e) any gate non-EXACT -> C1. (b)+(d)+(e) all PASS -> ACCEPT (ship; -> I678 close). R-FLAG never gates. NO escalation lever.

## Measurement protocol
- sweep670: 30 seeds 67000+i (FIXED BAND, pre-registered at open), full director + kiter, cap 36,000 ticks @ 1/60, headless node (in-process, zero servers/tabs); rules670.md FROZEN PRE-RUN in .evidence/I677/; harness = content-asserted clone of sweep669.mjs, zero logic changes (labels + seeds only, per the harness section).
- Gate harnesses (ST-635 + ST-636): causal495 (dist :4200) / causal483 (dev :5173, DEMO PILOT) / playframe491 (dev :5173) / playframe483 (shares the playframe491 windows) / pwa491 (dist :5199) / fleet628 (34/34 GLB / 201,245 t).
- Every run: wall ms + per-run lines + tallies recorded in .evidence/I677/results670.txt.

## Budget (pre-registered)
- Start (I675 close, fresh dist re-measured): 6,967,985 B / 205 files.
- Close target: 7,297,600 B (7,400,000 ceiling - 102,400 B close-floor).
- Envelope at open: 329,615 B.
- ST-635 expected delta: a few hundred B (config.js value lines + waves.js taper; test/harness files not shipped to dist). Worst-case budget: +1,000 B (measured, documented).
- Cut ladder floor: 102,400 B (never cross the close target).

## Cut ladder (pre-registered)
- C1 (frozen): git restore src/core/config.js src/core/waves.js tests/bossBurst.test.js tests/e9Batch.test.js tests/endless.test.js tests/gunship.test.js tests/splicer.test.js (ONE atomic restore of ALL SEVEN - reverts P2, P3, Q1, R1, S1, G1, K1, T1 and all 14 re-pins; sweep670.mjs is .evidence scratch, not committed, so the harness needs no revert) + accept-with-documentation + deferrals to E107 WITH the sweep670 record: K1b (Q3 armSpin 1.2 -> 0.9 - on whatever base ships; if the set C1s, E107 decides between set + K1b as the verdict unit vs a gate re-tune (b) <= 8/30 on the same band - E107's scope decision, NOT pre-registered here) / splicer.enterTime 1.2 -> 1.6 / Q5 (orbitSpeed 0.5 -> 0.35) / P5 (everyMult 0.65 -> 0.75) / P6 (enemyBullets.speed 9 -> 8) / P4 DEMOTED / S1 variant (deeper 0.5 taper or wave-5-only).
- No second fiddle: one pass per landing; each ladder invocation recorded as an AMENDMENT.

## REJECTED at open
- Fresh-seed re-adjudication (an E105 re-run): REJECTED - the (b) boundary finding (7/30 on 66800 / 8/30 on 66900, identical set) is a coin flip a third fresh-seed run would simply redraw; it consumes a round without moving the instrument.
- Gate loosening (b) <= 7/30 -> <= 8/30 on fresh seeds: REJECTED - loosening the bar to fit one draw measures luck, not the wall; the fixed band keeps the threshold honest (a pass on a pre-registered band is a deterministic, re-checkable fact).
- Pre-registering band 66800 (measured 7/30 on this exact set at sweep668): REJECTED - post-hoc selection (choosing the passing band already seen to pass); the measured band-pass is the coin-flip evidence, not a verdict.
- K1b armSpin 1.2 -> 0.9 as a concurrent E106 lever: REJECTED - a SECOND concurrent SPLICER lever = attribution confound (the P4 lesson); the round is about the instrument, not a new lever. If (b) passes on 67000, K1b comes to the shipped base in E107 as a clean single-lever round.
- Two sweeps per round (band-base validation + lever sweep): REJECTED - the gates are ABSOLUTE (vs the measured no-lever baselines SPLICER 11/30 / reach13 1/30), not relative to a band base; no base run is needed; one sweep per round.

## Deferrals (out of E106, queue intact)
- K1b splicer.armSpin 1.2 -> 0.9 (primary Splicer geometry variant - the single-lever round on whatever base ships) / Q5 splicer.orbitSpeed 0.5 -> 0.35 / P5 burst.everyMult 0.65 -> 0.75 / P6 enemyBullets.speed 9 -> 8 (boss-aimed-bolt semantics) / P4 burst.offsetSpin 0.45 -> 0.30 (DEMOTED) / S1 variant (deeper 0.5 or wave-5-only) IF (a) R-FLAGS / splicer.enterTime 1.2 -> 1.6 / (E107 decision, NOT pre-registered) gate re-tune (b) <= 8/30 on band 67000 IF the set fails the band.

## Risks
- R-1: band-level variance - band 67000 is ONE 30-seed draw; if the set's true SPLICER mean is ~7-8/30, the band could draw 9/30 and the round C1s even though the set "works on average". Mitigation (documented): the band is a PERMANENT INSTRUMENT - E107+ re-tests variants on the same band, so a fail is a stable fact, not a redraw; the series-level alternative (fresh seeds per round) is the measured-worse adjudicator (11 rounds E95-E105, zero ships, 8 boundary losses).
- R-2: attribution - if (b) passes, the verdict is "set + T1", not "T1 alone" (documented; the set is the measured base; the verdict is about what ships).
- R-3: S1 is MODE-SHARED (campaign boss waves taper too) - no campaign test pins boss-wave rock content (level-flow.test.js pins only w.field.count == 0); T1 is mode-gated in practice (campaignBoss.js 0 references to cfg.splicer, grep-verified). The fresh lever-applied npm test (the designed catch) is the final arbiter, campaign suite included.
- R-4: gate (e) - the re-landed set verified EXACT at GATE670 (I671) and GATE673 (I674); the set's material is wave-5+ (boss taper) and wave-8+ (gunship/Splicer) - no gate harness reaches those waves (causal495/483 demo pilot ends wave 2; playframe B frame 50 wave 1) -> all 6 EXPECTED EXACT unchanged. If any gate shifts, that is UNEXPECTED -> C1 input.
- R-5: re-pin correctness - 24 sites, every string occurrence==1 verified on disk (CRLF-aware; splicer.test.js is LF); the pre-registered fresh lever-applied npm test catches a wrong re-pin; C1's atomic restore covers all seven files.
- R-6: (a)/(c) comparability + R-FLAG retained from E105 (the standing instrument); if a future round R-FLAGS, that is a review input, not a verdict.
- R-7: sweep670 harness label drift - the clone MUST pass the residual check (zero lines matching 66900|sweep669|results669|run_gate673|I674) before first run (the I583/I570 lesson).
- R-8: band permanence - band 67000 is FROZEN for the E106+ series; changing the band requires its own scope check (NOT pre-registered); cross-round comparisons within the series are apples-to-apples (same band).

## Verification evidence (measured this session, I676)
- I675 close (lineage anchor): CLOSEGATE675 6/6 EXACT zero re-pins (causal495 3-arm + causal483 EXACT 13,350; playframe483/491 EXACT A 22/92,435 + P 11/2,076 / B 52/200,808; pwa491 11/11 console 0/0; fleet628 34/34 GLB / 201,245 t console 0/0); dist 6,967,985 B / 205 fresh re-measured; CLOSE FLOOR E105 329,615 B WITH MEASUREMENT; npm test 1,261/1,261 (inherited - zero src change I674 -> I676).
- sweep669 record (the E106 starting record, .evidence/I674/results669.txt): 30/30 died, median 10, reach13 5/30, B56 6/30 (M56 2/30, M56' 6/30), SPLICER 8/30, w10 19 started / 9 cleared, H 14/30 (strict 13/30), wall ms 17,552, tally (primary) {"MONOLITH":6,"SPLICER":8,"bullet_unknown":7,"sentry":1,"gunship":4,"rock_M":1,"rock_S":3}; acceptance as-run: (a) 6/30 comparability-only / (b) FAIL 8/30 / (c) 10 comparability-only / (d) PASS 5/30 / (e) PASS 6/6 EXACT -> straight C1.
- config.js (CRLF-aware, post-I674-C1 base values verified on disk this session): :281 fireEvery 2.2 / :306 burst.speed 7.0 / :326 splicer.maxHp 30 (the only other maxHp = boss :270 64) / :340 spiralEvery 0.6 / :341 splicer.boltSpeed 7.0 / :496 gunship boltSpeed 5.5 / :770 life 4.0; bossContentFrac ABSENT (occurrence 0).
- sweep669.mjs (on disk, 19,422 B) - the sweep670 clone base; label occurrences verified on disk this session: 66900 x4 / sweep669 x5 / results669.txt x1 / run_gate673.cjs x1 / "I674 E105" x2 (I674 x7 total) / "deferrals to E105" x1 / 66800 x0 / sweep668 x0.
- rules669.md (on disk, 8,853 B) - the rules670.md clone base; 66900 x6 / sweep669 x10 / I674 x8 / E105 x9.
- patch674.cjs (on disk, 6,221 B) - the 24-site patch template (the I677 clone re-asserts all 24 pair occurrences on disk).
- run_gate673.cjs (on disk, 4,839 B) - the GATE676 clone base; run_close675.cjs (5,116 B) + measuredist675.cjs (1,005 B) - the I678 close-kit clone base.
- Band 67000 UNMEASURED: sweep seed bands used to date = 64200/64700/64900/65000/65100/65300/65900/66100/66400/66700/66800/66900 (in-repo sweep record).
- scope-check-E106.md ABSENT before this write (this file, NEW).

## DoD
- ST-634 (I676): 7-file bookkeeping + scope-check-E106.md FROZEN, ONE atomic commit, dist byte-identical 6,967,985 B / 205, npm test 1,261/1,261 (inherited), vendor 4/4 + decoder D428E73A000057C6.
- ST-635 (I677): lever pass (8 config lines + 2 waves.js sites) + 14 re-pins + fresh lever-applied npm test 1,261/1,261 + GATE676 6/6 + sweep670 record (band 67000) + acceptance (a)-(e) verdict (OR AMENDMENT for additional red sites; a (b) or (d) gate failure -> straight C1).
- ST-636 (I678): G106.0 close gate 6/6 + CLOSE FLOOR E106 WITH MEASUREMENT + AGENTS.md refresh (accept: SHIP round, dist grows a few hundred B; fail: byte-identical C1 pattern).

## Next owner
- ST-635 (I677) per the landing plan.
