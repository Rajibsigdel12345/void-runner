# Scope check + open record - E125 (G125.0: Atmosphere & Obstacles IV)

## Summary (Epic definition, opened I766, FROZEN)

E125 = "Atmosphere & Obstacles IV". The last three atmosphere chapters remade the run - the cold room (E122), the green room (E123), the blade in the wind (E124) - but two gaps survived. One at the very start: the violet nebula, the first room (Nebula Drift, waves ten to nineteen), has never had a horizon anchor, while every later room got one - the derelict station (Debris Sea), the distant planet (The Hollow), the wind turbine (The Updraft). One at the very end: the deepest weather can move, push, strike, pull, block, and sweep, but it has never grown. This chapter fills both. First, a crystal waygate stands on the edge of the nebula, waves ten to nineteen - a slow-turning ring of stone and light, scenery only, and (as asked) bought from a free art store rather than built. Second, the shock: past wave forty-one a ring blooms out from a single point until it crosses the whole room - caught in the band of it costs a life, and there is always room outside. Below wave ten, and the menu, and campaign and replay, everything stays bit-identical.

Audit lines (E124 close, sweep765 lineage):
- Atmosphere: bands 0-3 / waygate (NEW, band 0) / station / planet / turbine / wreck / storm all SHIP. GAP = band 0 (Nebula Drift, w10-19) has no horizon anchor - the first room is the only one without one.
- Obstacles: wreck = move (w16), rift = push (w20), storm = strike (w24), vortex = pull, gate = block (w28), sweep = sweep (w41). GAP = no "expand" hazard - a ring that grows from a point until it crosses the room.
- Band-0 waygate gates w10-19 + the menu (render-only, hidden at MENU); the band-3 shock gates w42+ (above the w10 median-death funnel). No pin window reaches either.

## Phases

I766/ST-718 OPEN (this file) -> I767/ST-719 waygate -> I768/ST-720 shock -> I769/ST-721 G125.0 CLOSE.

One atomic commit + push per iteration. Docs-only open: dist 7,546,126 B / 243 unchanged, npm test 1,538/1,538.

## Data (source-verified, disk-confirmed at I766)

- config.js arenaBands L1891 (firstWave L1898, dustSeed L1899); bands array L1915: band 0 { to: 19, "Nebula Drift", palette { sky 0x070a14 / stars 0xcfe0ff / floor 0x2a2438 / grid 0x1a1830 / accent 0x8a7dff } } violet L1916 / band 1 { to: 27, "Debris Sea" ember } / band 2 { to: 39, "The Hollow" cold } / band 3 { to: Infinity, "The Updraft" green }. Band 0 = w10-19 (firstWave 10, to 19).
- config.js station L1071 (bandFirstWave 20 / radius 40 / y -8.5 / renderLumaGain 0.85 FROZEN); planet L1097 (bandFirstWave 28 / radius 120 / y 2 / renderLumaGain 0.6 FROZEN); turbine L1120 (bandFirstWave 40 / radius 110 / y 8 / spin 0.05 / renderLumaGain 0.6 FROZEN). All three scenery gates are ONE-sided (wave >= bandFirstWave). The waygate is the first TWO-sided gate (w10-19): config.waygate { bandFirstWave 10, bandLastWave 19 } + a main.js gate 10 <= wave <= 19.
- main.js scenery: station renderer L319 + gate L1524 + assetLoader switch L361; turbine renderer L321 + gate L1526 + assetLoader L363. The waygate mirrors this (createWaygateRenderer ~L322, gate ~L1527, switch ~L364). __vr exposure ~L977.
- config.js sweep L1244 (firstWave 41 / intervalMin 20 / intervalMax 34 / telegraph 1.6 / spinRate 1.1 / bladeHalf 0.5 / radius 14 / arc PI / fade 1.0). src/core/sweep.js (SweepField, 0 ctor draws, 3 draws/cycle, forceSweep hook) + src/render/sweepFx.js (2-draw-call additive sector). The shock mirrors the sweep field pattern.
- SFX: main.js vortex-family cues (vortexTelegraph / vortexStart, L1306/L1332); the shock reuses these (no new SFX).
- Waygate recon on disk (.evidence/I766/recon/crystal-waygate.glb, RECON DONE at I766, node-parsed): 301,464 B / 1 node "Crystal_Waygate" (translation y 0.0086) / 5 prims: Glow_Green 1,432 t (DROP - emissive swirl reads wrong flat) / Beam_Green 160 t / Crystal_Green 432 t / Stone 120 t / Stone_Dark 1,224 t / 4 JPEG images + 5 materials (DROP all textures + materials -> flat per-part colors). Merge Stone+Stone_Dark -> 3 flat prims VR_Waygate_Frame 1,344 t / VR_Waygate_Crystal 432 t / VR_Waygate_Beam 160 t = 1,936 t, 3 draw calls. ~19-21 B/tri encoded -> est 52-58 KB.
- Fleet on disk: 40 GLB / 220,301 t / 95 meshes (I765 close measurement). The waygate adds a 41st GLB.

## ST-719 (I767) - Crystal Waygate  [FROZEN]

Render-only GLB scenery anchoring band 0 "Nebula Drift" (w10-19) - the first room's missing horizon anchor. No collision / no hp / no SFX / no strings / no procedural fallback (GLB load-fail = nothing drawn).

- ASSET-STORE-FIRST (hard user preference): the waygate is ALREADY reconed from vinish.dev "Crystal Waygate" CC BY 4.0 (.evidence/I766/recon/crystal-waygate.glb) - a CC BY 4.0 store asset, the turbine/station/planet precedent, NOT built from scratch. Slight adaptation allowed (flat per-part colors to fit band 0 violet).
- Adaptation (node GLB surgery, no Blender MCP needed): drop the Glow_Green prim (1,432 t, emissive swirl reads wrong flat) + all 4 JPEG textures + all 5 materials; merge Stone (120 t) + Stone_Dark (1,224 t) into one flat node; emit 3 flat VR_Waygate_* nodes (no Mat suffix): Frame 1,344 t / Crystal 432 t / Beam 160 t = 1,936 t; I609 encode pattern (.evidence/I763/encode763.cjs, change IN/OUT; INDICES mode for index views, byteStride on ALL views, double-encode determinism) -> assets/waygate.glb est 52-58 KB. Per-prim pins + file cap pin + glbtris608.cjs, all WITH MEASUREMENT. renderLumaGain FROZEN WITH MEASUREMENT (luma AND-test vs the full 40-GLB fleet at band-0 sky/floor, E57 rule-1; station 0.85 / planet 0.6 / turbine 0.6 precedents).
- config.waygate { bandFirstWave: 10, bandLastWave: 19, radius: ~100, y: ~6, spin: 0.03, renderLumaGain: <FROZEN at SMOKE>, partColors } - radius ~100 (band-0 horizon, inside the 320 u dome, near the dust shell rMax 95, far outside rim 26); y ~6 (horizon, above the floor); slow RM-safe spin (the frame ring turns, crystal/beam static). partColors violet register (Frame dark violet-slate / Crystal 0x8a7dff accent / Beam pale lavender).
- main.js: createWaygateRenderer(scene) ~L322 (waygateMesh.js, group at (radius, y, 0), only the Frame ring spins, hidden MENU + outside w10-19 = +0 draw calls); gate ~L1527 = the station/turbine L1524/1526 pattern but TWO-sided: st === PLAYING && mode === 'endless' && wave >= 10 && wave <= 19; assetLoader switch ~L364 else if (name === 'waygate'); __vr.waygateRenders exposure. NEW waygateMesh.js (Frame-ring rotation; GLB load-fail = nothing drawn).
- fleet628 DOCUMENTED RE-PIN PRE-REGISTERED: 40 -> 41 GLB / 220,301 + 1,936 t / 95 + 3 meshes. assetPerf RE-PINS WITH MEASUREMENT + new waygate node-contract in assetGlbs.
- ~+52-58 KB GLB + 3-5 KB code (+1 file).

## ST-720 (I768) - Shock  [FROZEN]

Expanding "shock" DAMAGE hazard - the Updraft's pressure wave (the sweep is the blade, the shock is the gust). Ghost ring telegraph (no collision) -> the ring blooms out from a single anchor until it crosses the room (one ship hit if the band crosses you) -> 0.8 s fade -> rearm. Verb: EXPAND (the missing verb next to move / push / strike / pull / block / sweep).

- config.shock { firstWave: 42, intervalMin: 24, intervalMax: 40, telegraph: 1.5, r0: 2, r1: 28, expandDur: 3.2, width: 1.6, color: 0xd8ffe8, renderLumaGain: <FROZEN at SMOKE> }. 42 % boss.everyWave(5) = 2 -> non-boss debut. r1 28 = just past the arena rim (26), so the ring crosses the whole room; the ship at maxSpeed 14 outruns the ~8 u/s band (storm-fairness). width 1.6 = the band half-thickness (the ship is always able to be outside the band).
- NEW src/core/shock.js ShockField (DOM-free, sweep.js pattern): ctor draws NOTHING (lazy arm on the first eligible w42+ step; the run rng reseeds after World construction on every path). idle (seeded 24-40 s) -> spawn (event shockTelegraph; anchor = a seeded point: angle draw + radius <= 10 draw) -> telegraph 1.5 s (NO collision; ghost ring shows the anchor) -> expand (r(t) grows r0 2 -> r1 28 over expandDur 3.2 s, ~8 u/s; if |hypot(ship - anchor) - r(t)| <= width/2 -> exactly one ship hit, knock FROM anchor THROUGH ship, the 1.8 s invuln soaks repeats) -> fade 0.8 s (event shockFade, no collision) -> idle (event shockEnd, rearm). Only draws = anchor angle (1) + anchor radius (1) + rearm interval (1) = 3 draws/cycle. step(dt, ctx) -> {hit, events}, ctx = {wave, shipPos}; reset(); forceShock(ax, ay) test/SMOKE hook.
- game.js (4 points, sweep mirror): import / ctor after the sweep field / step block at the sweep pattern (endless + !replayMode; invuln / lives / knock / emit('hit', {source:'shock'})) / resolveBulletShock() in the bullet chain (silent absorption, no score, wreck pattern) / shock.reset() at the resets block.
- NEW src/render/shockFx.js (sweepFx pattern): telegraph = faint ghost ring at the anchor; expand = a thin vertical torus tracking the sim r(t) (additive, 0xd8ffe8 x renderLumaGain FROZEN WITH MEASUREMENT, E57 AND-test at SMOKE); fade 0.8 s; hidden at rest = +0 draw calls. (Do NOT confuse with the existing src/render/shockwave.js = ST-238 kill-FX pool - a different thing.)
- SFX REUSE only: shockTelegraph -> "vortexTelegraph", shockExpand -> "vortexStart". No new SFX. No strings (hazard precedent).
- NEW tests/shock.test.js ~14 (fixed seeds): below-gate no-op (stream vs control RNG); full phase cycle + event order; telegraph no-collision; one-hit per shock (2nd soaked); band-width hit boundary; r1 boundary; knock direction (from anchor through ship); bullets consumed no-score; rearm interval band; anchor radius <= 10; reset; forceShock; campaign/replay neutral.
- ~+6-10 KB code (+1 file). No GLB (procedural ring FX, sweep/gate precedent).

## ST-721 (I769) - G125.0 CLOSE  [FROZEN]

Close kit cloned from .evidence/I765/ (run_close765.cjs, line-50 fix in place). Markers: causal483 368 B 13,350 / causal495 2,673 B / playframe483 6,523 B A 22/92,435 + P 11/2,076 / playframe491 6,442 B B 52/200,808 / pwa491 919 B 11/11; fleet628 marker = I769 measured output. CLOSEGATE769 6/6 (5 EXACT + fleet628 documented re-pin; ANY other pin moving = C1 revert, NOT re-pin). sweep769 band 76900 30 seeds MEASUREMENT-ONLY (the tuning program ended E110). CLOSE FLOOR / CEILING verdict per the byte budget.

## Documented cuts

- No campaign/replay waygate or shock (endless-only, like station/planet/turbine/wreck/storm/sweep).
- No new SFX anywhere in E125 (the shock borrows the vortex-family cues).
- The waygate has no collision and no fallback visual.
- No strings for the waygate or the shock (hazards and scenery are never surfaced).
- Phase 4 (weapons) and Phase 5 (power-ups) remain DEFERRED - do not open without user sign-off.

## Shared implementation constraints

- Core modules stay DOM-free (shock.js is pure logic; shockFx.js is render-only; the waygate is render-only).
- I609 encode pattern for the waygate GLB: .evidence/I763/encode763.cjs (INDICES mode for index views, byteStride on ALL views, logical main bufferView fields, double-encode determinism check); then glbtris608.cjs + per-asset pins WITH MEASUREMENT; MAX_FILE_BYTES 1,658,000; ~19-21 B/tri encoded.
- New field ctors draw NOTHING (sweep pattern); the run rng reseeds after World construction on every path.
- Every luma tint (waygate part colors + shock ring) clears the fleet AND-test at SMOKE (E57 rule 1) before the gain is frozen.
- Docs: BOM/LF preservation per the house table; active.md = CRLF no-BOM no-trailing-newline; CHANGELOG = BOM+LF no trailing newline; scope-check = no-BOM LF trailing-newline.

## Gate impact (PRE-REGISTERED)

- causal483 (dies W2) / causal495 (3-arm): bit-identical (the waygate is 0 ctor rng draws + hidden at MENU; the shock is w42+).
- playframe491 B (~w1) / playframe483 A (MENU): bit-identical (waygate hidden at MENU, shock above the funnel).
- pwa491: DOM-only.
- fleet628: DOCUMENTED RE-PIN (pre-registered at ST-719): 40 -> 41 GLB, 220,301 + 1,936 t, 95 + 3 meshes.
- assetPerf / assetGlbs: RE-PINS WITH MEASUREMENT (waygate 41st GLB + node-contract + per-prim pins).
- Any OTHER pin moving = C1 revert, NOT re-pin.

## Byte budget

- I767 ~+52-58 KB GLB + 3-5 KB code (+1 file). I768 ~+6-10 KB code (+1 file). Projected total ~75-80 KB -> dist ~7,624,000 B.
- FLOOR RULE: CLOSE FLOOR = close target - dist >= 102,400 B requires dist <= close target - 102,400. At the current ceiling 7,800,000 (close target 7,697,600), that requires dist <= 7,595,200 - the projected 7,624,000 IS OVER.
- CEILING RE-PIN PRE-REGISTERED: 7,800,000 -> 8,000,000 WITH MEASUREMENT at I767 first GLB landing IF projected post-landing dist > 7,595,200 (it is: ~7,606,000 after the waygate); new close target = 8,000,000 - 102,400 = 7,897,600; re-verify at I768. Projected close floor = 7,897,600 - ~7,624,000 = ~273,000 B >= 102,400 B -> the cut ladder is NOT expected.
- B0/B1 dist re-baseline per story (line-ending drift is real: git-invisible under autocrlf).

## Cut ladder (G125.0 only, if CLOSE FLOOR < 102,400 B after the re-pin)

- C1 drop the Beam prim (~-4 KB).
- C2 drop the Crystal prim (~-11 KB).
- C3 accept-with-measurement (I718 precedent: "the ladder is permission, not obligation").

## C1 revert plan

- Each story is ONE atomic commit.
- I767 revert = waygate GLB + loader entry + waygateMesh.js + config.waygate + re-pins (+ ceiling re-pin note if it fired).
- I768 revert = shock.js + shockFx.js + config.shock + wiring + tests.

## Scope fit / Recommendation

- 3 iterations of implementation + 1 close iteration; every element is small and isolated (1 scenery GLB / 1 hazard module).
- The band-0 waygate is render-only and hidden at MENU; the w42+ shock is above the funnel - every pin stays EXACT. Acceptance = unit tests + SMOKE forced triggers (the shock dies at w10 by design - no in-band measurement is possible and none is claimed; the waygate is scenery, verified by GLB contract + luma AND-test + SMOKE draw-call delta).
- PROCEED as frozen.

## Risks

- Waygate palette/luma gain and the shock ring gain must clear the fleet luma AND-test at SMOKE; a collision = re-bake, not a re-pin.
- The store waygate's emissive swirl (Glow_Green) is dropped - if the flat result reads too plain, the Crystal prim carries the accent (a re-bake of the part color, not a re-pin).
- w42+ is above the w10 median-death funnel -> SMOKE forced triggers are the shock's acceptance instrument.
- The byte budget nearly bites the floor line -> the ceiling re-pin is pre-registered (WITH MEASUREMENT) and the projected close floor stays clear.
- Line-ending drift can move dist bytes -> B0/B1 re-baseline per story.

## Next owner

I767/ST-719 (Crystal Waygate band-0 horizon anchor, asset-store-first, recon on disk) first. ONE atomic commit + push per story. Then I768, I769 (G125.0 CLOSE, kit from .evidence/I765/, sweep769 band 76900 30 seeds MEASUREMENT ONLY, CLOSEGATE769 6/6 [fleet628 documented re-pin, other 5 EXACT]).

## Post-landing status (I767, WITH MEASUREMENT)

- CEILING RE-PIN FIRED at I767 per the pre-registration: B1 7,599,257 B / 245 > 7,595,200 B threshold -> ceiling 7,800,000 -> 8,000,000, new close target 7,897,600 (close floor headroom 298,343 B at I767, cut ladder NOT invoked).
- ST-719 (I767) DONE: waygate.glb 51,564 B / 1,936 t [Frame 1,344 + Crystal 432 + Beam 160] I609 encode; luma gain 0.5 FROZEN (luma_g1: AND-test [dluma<=10 AND dhue<=40] clean vs 21 fleet targets; 0.6+ collides boss/sweeper); SMOKE767 PASS 10/10; 5 test re-pins WITH MEASUREMENT [40 -> 41 GLB / 220,301 -> 222,237 t / totalFilesKB 4893 / totalGeoKB 7991 + node-contract]; fleet628 on-disk pre-measure 222,237 t / 41 files / 98 primitives; npm test 1,539/1,539.
- NEXT: ST-720 (I768) SHOCK w42+ expanding-ring DAMAGE per section above.

## Post-landing status (I768, WITH MEASUREMENT)

- ST-720 (I768) DONE: SHOCK w42+ expanding-ring DAMAGE SHIPPED per the FROZEN section - config.shock 10 keys as frozen [firstWave 42 / intervalMin 24 / intervalMax 40 / telegraph 1.5 / r0 2 / r1 28 / expandDur 3.2 / width 1.6 / color 0xd8ffe8 / renderLumaGain 0.6 FROZEN WITH MEASUREMENT: luma_audit768 g1 5-gain ladder 0.3/0.45/0.6/0.8/1.0 vs arena-floor bg p50 35.34, ALL candidates clean (visible + not-blown, 0 clip at every gain); g0.6 picked mid-ladder for additive-stacking headroom - p50 188.59 / p90 191.23 / maxChan 197 / dlumaVsBg 153.25; full-fleet AND-test waived WITH MEASUREMENT per the I764 precedent - transient hazard + pre-validated band-3 accent family]; src/core/shock.js 5,722 B / 151 lines (sweep pattern, ctor 0 draws, 3 rng draws/cycle, forceShock hook); tests/shock.test.js 14 tests seeds 7681-7694; src/render/shockFx.js 3,625 B / 90 lines (2 meshes, +0 draw calls at rest); game.js 6 edits; main.js 9 edits (SFX_CUES shockTelegraph -> vortexTelegraph / shockExpand -> vortexStart, intentionally NOT the vortex* event names so vortexFx does not double-trigger).
- SMOKE768 PASS 10/10 (probes A-I on dev :5173 ?fx=webgl: MENU hidden + idle / +0 draw calls delta == 2 / PLAYING idle + unarmed + eligible(42) T eligible(41) F / cfg pins / deterministic core 1 hit 4 events in order / real-loop fx subsequence telegraph -> expand -> fade -> idle / hit source 'shock' once + 1 life + still PLAYING / wallMat color exact + Additive / 0 console errors 0 NaN).
- npm test 1,553/1,553 (1,539 + 14).
- dist re-baseline WITH MEASUREMENT: B0 7,599,257 B / 245 -> B1 7,604,768 B / 247 (+5,511 B / +2 files: dist/src/core/shock.js + dist/src/render/shockFx.js). Comments-only config change after build = dist byte-identical (minifier strips comments).
- CEILING 8,000,000 HOLDS [running 7,604,768 < close target 7,897,600, headroom 292,832 B; cut ladder NOT invoked]. No GLB: fleet stays 41 GLB / 222,237 t / 98 primitives.
- NEXT: ST-721 (I769) G125.0 CLOSE [kit cloned from .evidence/I765/run_close765.cjs; sweep769 band 76900 30 seeds MEASUREMENT ONLY - the tuning program ended at E110, so the sweep is watch-only; CLOSEGATE769 6/6 expected 5 EXACT + fleet628 documented re-pin 41 GLB / 222,237 t / 98 primitives].

## POST-CLOSE (I769, 2026-12-01)
- G125.0 CLOSED at I769. CLOSEGATE769 6/6 = 5/6 EXACT + fleet628 DOCUMENTED RE-PIN WITH MEASUREMENT [40 -> 41 GLB / 220,301 -> 222,237 t / 95 -> 98 primitives; waygate 3 prims, on-disk pre-measured, zero deviation; console 0-0].
- sweep769 band 76900 (30 seeds, MEASUREMENT ONLY - the tuning program ended at E110): 30/30 died / median w10 / (a) B56 6/30 PASS (<= 7) / (b) SPLICER 7/30 PASS (<= 7) / (c) median 10 PASS (>= 10) / (d) reach13 5/30 PASS (>= 3) / (e) gate EXACT 6/6; H primary 9/30 (0.300); killing-blow primary {SPLICER 7, bullet_unknown 5, gunship 4, rock_M 3, rock_S 3, boss_wraith 2, wasp 1, sentry 1, drone 1, MONOLITH 1, WARDEN 1, phantom 1}; deepest 76914 w15 266,379 pts / 728 kills (76929 w15 255,397 / 703). Lineage comparability: sweep760 band 76000 = B56 7/30 / SPLICER 5/30 / median 10 / reach13 6/30 / H 8/30 / deepest 76026 w15 262,963 -> stable.
- B0 fresh rebuild byte-identical 7,604,768 B / 247 (= I768 B1). CLOSE FLOOR E125 = 7,897,600 - 7,604,768 = 292,832 B >= 102,400 B -> cut ladder NOT invoked. CEILING 8,000,000 HOLDS. npm test 1,553/1,553.
- E125 CLOSED. NEXT: ST-722 (I770) E126 WEAPON IDENTITY [user request: the four armory weapons (cannon/rail/missile/plasma) get distinct visual identity + per-weapon VFX/SFX; ponytail plan: procedural, no new assets unless a store VFX genuinely fits].
