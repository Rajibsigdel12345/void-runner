# E110 scope check - the accept-the-wall round: accept the wave-10 Splicer wall and the wave-5/6 B56 floor, FROZEN the 10-lever set as the final tuning state, and pivot the tuning program to the post-wall (wave 13+) curve

Opened I689 (ST-646). Follows the I688 close (E109 G109.0 CLOSED; T1b-16 C1 NO-OP at (b) 3/30 vs <= 2/30 TIGHTENED = TTK SATURATION; dist 6,973,356 B / 207; CLOSE FLOOR E109 = 324,244 B WITH MEASUREMENT; CLOSEGATE688 6/6 = 5/6 EXACT + 1 documented re-pin [pwa491 manifest ../ since e351a92]).

## Why this round (the two-point saturation record pre-registered exactly this decision)
- scope-check-E109.md pre-registered the E110 artifact verbatim at I686: "If it no-ops at 3/30, TTK is saturated and E110 takes the documented accept-the-wall decision with two consecutive data points (3/30 @18, 3/30 @16)." sweep687 delivered exactly that: (b) SPLICER 3/30, identical to sweep683's 3/30 one TTK step up (maxHp 18).
- The TTK gradient, measured point by point on the FROZEN permanent band 67000: maxHp 30 -> 24 (E104, sweep668): SPLICER primary 11/30 (sweep667) -> 7/30 - the first lever in 12 rounds to move the wall. maxHp 24 -> 18 (E108, sweep683): 6/30 (sweep670/680) -> 3/30 - broke the 6/30 plateau. maxHp 18 -> 16 (E109, sweep687): 3/30 -> 3/30 - NO-OP. The gradient ran 11 -> 7 -> 6 -> 3 and stopped; the two consecutive 3/30 points (3/30 @18 sweep683 + 3/30 @16 sweep687) are the saturation record.
- The 16-point SPLICER lineage (sweep 642/647/649/650/651/653/659/661/664/667/668/669/670/680/683/687): 11/13/6/5/7/7/7/7/11/11/7/8/6/6/3/3 - the pre-TTK cluster (6-13) vs the post-TTK floor (3/3).
- Mechanism floor (src/core/splicer.js, splicerHpForWave): at maxHp 18 (enrage threshold ceil(0.5 x 18) = 9), the demo pilot's time-to-kill is already short enough that the surviving 3/30 SPLICER-primary deaths are exposure deaths (spiral threading + aimed-bolt geometry), not kill-time deaths. The remaining splicer levers (Q5 orbitSpeed 0.5 -> 0.35 [confound], enterTime 1.2 -> 1.6) would weaken the encounter geometry on EVERY boss wave - a cumulative cheapness cost now at maxHp 18 (30 -> 18 = -40% HP) - to chase a 1/30 delta on an accepted 3/30.
- The (a) B56 floor has the same shape: 4 consecutive 8/30 (sweep670/680/683/687). E100's structural finding stands: the wave-5/6 residual is a construction problem (sweep687 tally: bullet_unknown 6/30 + MONOLITH 5/30 + M56 5/30 + M56' 8/30), not a bolt-lever problem. The Monolith-primary wall is gone (0/30 since R1, sweep659+).
- 16 rounds (E95-E109) have now measured this wall from every axis available in the lever space (burst count/speed/spin, fire cadence, bolt speed/life, spiral cadence, aim cadence, arm geometry, content taper, TTK). Every axis either moved the wall and then saturated (TTK) or was a measured no-op (the rest, WITH MEASUREMENT). Continuing the lever series against an accepted floor is the over-engineering this scope check exists to stop.

## Verdict (FROZEN at open - this IS the E110 decision)
1. WALL ACCEPTED: the wave-10 Splicer wall is ACCEPTED at SPLICER primary 3/30 on the FROZEN permanent band 67000 (evidence: the two-point TTK saturation record above + the 16-pt lineage + the E104 measured lesson [TTK was the binding constraint; it is now saturated at its floor]).
2. FLOOR ACCEPTED: the wave-5/6 band is ACCEPTED at B56 8/30 (4 consecutive 8/30; residual = the measured construction mix bullet_unknown 6/30 + MONOLITH 5/30, sweep687).
3. FINAL TUNING STATE: the shipped 10-lever set is FROZEN: P2 6.0 / P3 2.6 / Q1 0.7 / R1 3.0 / S1 0.67 / G1 5.0 / K1 6.0 / T1b 18 [supersedes T1 24] / K1b 0.9 (enrage 9). No further Splicer/Monolith/bolt lever rounds are pre-registered.
4. LEVER DEMOTION: Q5 orbitSpeed 0.5 -> 0.35 [confound] / enterTime 1.2 -> 1.6 / P6 enemyBullets.speed 9 -> 8 / P5 everyMult 0.65 -> 0.75 [vetoed with measurement] / P4 [DEMOTED] / S1 variant -> demoted from the tuning program to the E111+ backlog; pullable only via a new scope check if the I690 post-wall analysis or a future wall requires it.
5. BAND: 67000 stays the FROZEN permanent instrument (no new band - REJECTED).

## The E110 round (I690) - the post-wall (wave 13+) baseline, docs-only
- NO config change, NO test re-pin, NO new sweep: sweep683 ran on the shipped tree (maxHp 18 + the 9-lever set), band 67000, 30 seeds 67000+i, cap 36,000 ticks (.evidence/I683/results683.txt + sweep683.json) - it is the baseline instrument of the shipped state. A new sweep on the identical config would be a re-measurement, not a measurement.
- I690 writes the post-wall baseline analysis (docs-only; every number cited from on-disk records), covering:
  (a) post-wall depth on sweep683: 10/30 runs died at wave >= 13 - w13 x6 (67000 gunship, 67005 sentry, 67014 rock_M, 67020 wasp, 67023 wasp, 67027 rock_S) / w14 x1 (67011 phantom) / w15 x2 (67002 MONOLITH, 67028 MONOLITH) / w18 x1 (67004 phantom, 379,610 pts / 1,020 kills - the deepest run in the lineage). Post-wall killing-blow mix: MONOLITH 2 / phantom 2 / wasp 2 / gunship 1 / sentry 1 / rock_M 1 / rock_S 1 - a distributed mix with NO single post-wall wall (contrast: the wave-10 wall was a single class, SPLICER 3/30).
  (b) the post-wall funnel (sweep683 per-wave startedRuns): w10 17 -> w11 13 -> w12 12 -> w13 10 -> w14 4 -> w15 3 -> w16 1 -> w17 1 -> w18 1 (the w16-w18 singleton = seed 67004, the deepest run).
  (c) the splicer ramp curve (shipped; config.js + splicer.js: maxHp 18, hpFirstWave 15, hpStep 8, hpCap 72, boss.everyWave 5): 18 HP (waves 10-14) -> 26 (15-19) -> 34 (20-24) -> 42 (25-29) -> 50 (30-34) -> 58 (35-39) -> 66 (40-44) -> 72 cap (45+) = +44% at w15, +89% at w20, +133% at w25; the ramp is aligned to boss waves and linear until the cap. In the sweep683 record the SPLICER-primary deaths are all at wave 10-11 (67015 w10, 67021 w10, 67025 w11) - the splicer is not the post-wall killer in this record.
  (d) post-wall content (sweep683 plannedContent run0 + src/core/waves.js): w11 17 / w12 19 / w13 20 / w14 17 / w15 14 / w16 24 / w17 25 / w18 13 - content peaks at 20 (w13) and 24-25 (w16-17); endless-mode player power is pickup-driven (rapid/spread/shield/bomb/magnet/overdrive/slowmo), not wave-driven.
  (e) the E111 design-surface decision (I690 produces it, I691 records it). Candidate surfaces: (alpha) the splicer ramp curve fairness (post-wall TTK: the pilot's damage rate changes with pickups, so the wave-10 TTK gradient does NOT transfer past wave 15); (beta) the wave 13+ construction (content 20 -> 24-25 at w16-17 vs pickup-driven power); (gamma) the distributed post-wall threat (the funnel is the sum of accepted floors, not a new wall).
- Working hypothesis (FROZEN at open, confirmed or rejected at I690): the post-wall difficulty is a FUNNEL, not a wall - 17/30 reach w10, 10/30 reach w13, 1/30 reach w17 - and the tuning program's next target (if any) is the funnel's fairness, not a wall. If I690 confirms it, the tuning program ENDS at E110 and E111+ = player-facing work (the queued side patches) + optional hardening (.gitattributes eol pin).

## Frozen gates
- I689 (open, this): docs-only. 8 paths: 7 docs + NEW production/scope-check-E110.md (LF, no BOM, pure ASCII). dist byte-identical 6,973,356 B / 207 (re-measured at the I691 close). npm test 1,269/1,269 (no code change; re-run at close).
- I690 (round, docs-only): the post-wall baseline analysis must cite only on-disk records (results683.txt/sweep683.json, the sweep687 record, config.js, splicer.js, waves.js); no invented numbers; no code change; dist byte-identical.
- I691 (close): CLOSEGATE691 (occurrence-asserted clone of the I688 close kit -> .evidence/I691/): 6/6 = 5/6 EXACT + 1 documented re-pin (pwa491 ../ since e351a92; precedent G109.0/G108.0/G107.0) EXPECTED; fresh dist re-measure EXACT 6,973,356 B / 207 (vendor 4/4 + decoder D428E73A000057C6); CLOSE FLOOR E110 = 7,297,600 - 6,973,356 = 324,244 B (>= 102,400 B floor -> cut ladder NOT invoked).
- C1 fallback (frozen adjudication): any gate failure or doc drift -> straight C1 (git restore the docs; the restore target is the committed I689 tree). No escalation lever.

## REJECTED at open (frozen)
- A Q5 orbitSpeed 0.5 -> 0.35 lever sweep: confounded (moves splicer geometry on every boss wave; the wall is already accepted) - chasing a 1/30 delta on an accepted 3/30 for a cumulative cheapness cost, with no gate it can satisfy.
- Any new sweep on the shipped config: re-measurement, not measurement (sweep683 IS the shipped-tree baseline on band 67000).
- A new seed band: band 67000 stays FROZEN permanent.
- Any config change / test re-pin: the round is docs-only by construction.
- Blender asset work this block: fleet FROZEN (34 GLBs / 201,245 t); the enemy-model round is queued after the I689-I691 block.
- The cockpit-view critique side patch: queued after the I689-I691 block (user-requested; candidate mobile side patch 4).

## Post-block queue (for the record; unchanged)
1. Cockpit-view critique side patch (in-frame ship frame + cockpit-specific control mapping + the in-frame gun sight replacing the crosshair line).
2. Enemy spaceship model round (Blender; user: the current new enemies "do not look like good assets" - a modeling round; any new GLB = the I609 encode pattern .evidence/I609/encode609.cjs + glbtris re-pins WITH MEASUREMENT + the dist ceiling 7,400,000 B / current 6,973,356).
3. Dist-determinism hardening (.gitattributes eol pin).
4. Mobile follow-ups [NOTICE].
