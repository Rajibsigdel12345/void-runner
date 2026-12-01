# Scope check + open record - E124 (G124.0: Atmosphere & Obstacles III)

## Summary (Epic definition, opened I761, FROZEN)

E124 = "Atmosphere & Obstacles III". E123 gave the deep run (wave 28+) its own cold register - The Hollow - a distant planet, and the debris gate. But The Hollow now runs to infinity, so the deepest runs (wave 40+) still wear the same cold room with no new weather and no new danger. E124 adds three things, all gated w40+ (band 3) or w41+, all endless-only: a third arena band ("The Updraft", a green register), a distant wind turbine anchoring that band (render-only scenery, asset-store-first), and the sweep - a telegraphed rotating blade that costs a life if it crosses you while it turns (the missing verb: the wreck moves, the rift pushes, the storm strikes, the vortex pulls, the gate blocks - the sweep sweeps). Everything below wave 40 is bit-identical; the median-death w10 funnel is untouched; the turbine is hidden at the menu.

Audit lines (E123 close, sweep760 lineage):
- Atmosphere: bands 0-2 / wreck / storm / station / planet all SHIP. GAP = no own identity for the DEEPEST run (w40+): The Hollow runs to Infinity and the horizon is empty past the planet.
- Obstacles: wreck = moving (w16), rift = push (w20), storm = strike (w24), vortex = pull, gate = block (w28). GAP = no rotating "sweep" hazard.
- Every E124 element gates at w40+/w41+ or below the menu/replay gates: no pin window (I130) reaches it.

## Phases

I761/ST-713 OPEN (this file) -> I762/ST-714 band 3 -> I763/ST-715 turbine -> I764/ST-716 sweep -> I765/ST-717 G124.0 CLOSE.

One atomic commit + push per iteration. Docs-only open: dist 7,510,945 B / 239 unchanged, npm test 1,521/1,521.

## Data (source-verified, disk-confirmed at I761)

- config.js arenaBands L1846 (firstWave 10, dustSeed 24801); bands array L1870-1877: band 0 { to: 19, "Nebula Drift" violet } / band 1 { to: 27, "Debris Sea" ember } / band 2 { to: Infinity, "The Hollow" cold }.
- config.js encounter.profiles L332-339: 3 rows, row index = arenaBands band index.
- src/core/arenaBand.js bandThemeForWave(wave, cfg): band i covers (bands[i-1].to, bands[i].to]; beyond the last to = the last band; wave < firstWave -> null. Capping bands[2].to at 39 + adding bands[3] { to: Infinity } is therefore AUTOMATIC: band 2 = w28-39, band 3 = w40+.
- config.js station L1069 (bandFirstWave 20 / radius 40 / y -8.5 / spin 0.02 / lumaGain 0.85 FROZEN); planet L1096 (bandFirstWave 28 / radius 120 / y 2 / spin 0.008 / lumaGain 0.6 FROZEN); gate L1196 (firstWave 28 / ring R 14 / 26 colliders). The turbine mirrors the station/planet scenery pattern.
- main.js: station scenery gate L1506 (st===PLAYING && mode==="endless" && wave >= CONFIG.station.bandFirstWave -> update; hidden = +0 draw calls); __vr exposure L967. The turbine + sweep gate on the same pattern.
- Pin safety: the run rng is reseeded AFTER World construction on every path (erases any ctor draws); causal483 (368 B, 13,350) byte-identical since I711; every E124 gate (w40+/w41+, turbine hidden at MENU) is above every pin window (I130).
- Turbine on disk (.evidence/I763/three-blade-wind-turbine.glb, RECON DONE at I761): 173,096 B raw / 1,236 t / 3 nodes [Wind_Turbine 710 + Nacelle 161 @ (0,82,0) + Rotor 365 @ (0,0,4.4)], vinish.dev "solar-and-wind-power" CC BY 4.0. Has an animatable Rotor node. ~19-21 B/tri encoded -> ~24 KB post-encode (well under the ~157 KB landing target).
- Fleet on disk: 39 GLB / 219,265 t / 92 meshes / 4,930,960 B (I760 close measurement).

## ST-714 (I762) - Band 3 "The Updraft"  [FROZEN]

Code-only.

- bands[2].to: Infinity -> 39 (The Hollow becomes w28-39); new bands[3] = { to: Infinity, name: "The Updraft", palette: { sky: 0x060a0a, stars: 0xd0ffe0, floor: 0x141e1c, grid: 0x0e1614, accent: 0x5cffc8 } } - a green register (deep near-black sky with a green cast / pale green-white stars / dark slate-green floor / bright green-cyan accent). Hue 0x5cffc8 ~165 deg is well separated from violet band-0 (270) / ember band-1 (40) / cold band-2 (230) accents; high-luma accent keeps enemy readability in the dark (band-2 high-luma precedent); name distinct from all campaign zones.
- encounter.profiles[3] = { SWARM: 1, SIEGE: 3, AMBUSH: 2, HUNTER: 4, ELITE: 3 } (the deepest band: heavy + targeted, heavier still than band 2).
- No strings (band names are never surfaced), no SFX, no GLB, no new module.
- Pre-registered test re-pins WITH MEASUREMENT (I757 band-2 precedent): arenaBand bands test (band 2 The Hollow now w28-39, band 3 The Updraft w40+); encounter (5b) seed-71501 pinned sequence regenerated (w40-49 pick from profiles[3], w28-39 byte-identical); encounter (13)/(13b) dominance split -> add (13c) band 3 w40-49.
- SMOKE762: bandThemeForWave(39) = The Hollow ints EXACT / bandThemeForWave(40) = The Updraft ints EXACT / w99 == w40 / w28-39 == band 2 / profiles[3] row selected at w40 / dust tint = lerpHex(sky, accent, 0.5). ~+1-3 KB.

## ST-715 (I763) - Wind Turbine  [FROZEN]

Render-only GLB scenery anchoring The Updraft (the deep-run equivalent of the planet anchoring The Hollow / the station anchoring the Debris Sea). No collision / no hp / no SFX / no strings / no procedural fallback (GLB load-fail = nothing drawn).

- ASSET-STORE-FIRST (hard user preference): the turbine is ALREADY reconed from vinish.dev "solar-and-wind-power" CC BY 4.0 (.evidence/I763/three-blade-wind-turbine.glb) - a CC BY 4.0 store asset, the I754/I758 precedent, NOT built from scratch. Slight adaptation allowed (palette to fit band 3).
- Adaptation: VR_Turbine_Base / VR_Turbine_Nacelle / VR_Turbine_Rotor flat nodes (no Mat suffix); decimate/encode to <= ~7,500 t (it is 1,236 t - no decimate needed) / <= ~25 KB post-encode; I609 encode pattern (.evidence/I609/encode609.cjs) + glbtris608.cjs + per-asset pin + file cap pin, all WITH MEASUREMENT; renderLumaGain FROZEN WITH MEASUREMENT (luma audit vs the full fleet at band-3 sky/floor, E57 rule-1 AND-test; station 0.85 / planet 0.6 / gate 0.3 precedents).
- Rotor node spins (slow, RM-safe); base/nacelle static.
- config.turbine { bandFirstWave: 40, radius: 110, y: 8, spin: 0.05, renderLumaGain: <FROZEN at SMOKE>, partColors } - radius 110 (band-3 horizon, inside the 320 u dome, near the planet 120 / far outside rim 26 / dust 45-95 / station 40); y 8 (horizon, above the floor); RM-safe spin.
- main.js: assetLoader entry "turbine"; gate = the station L1506 pattern with wave >= CONFIG.turbine.bandFirstWave (BAND-3 GATE w40+); hidden at MENU / PAUSED / campaign / replay / below w40 = +0 draw calls (GLBSMOKE atomic renderer.info delta). __vr.turbineRenders exposure. NEW turbineMesh.js (Rotor-node rotation).
- fleet628 DOCUMENTED RE-PIN PRE-REGISTERED: 39 -> 40 GLB / 219,265 + turbine t / 92 + n meshes (pre-measure on disk at I763, I760 precedent). assetPerf RE-PINS WITH MEASUREMENT.
- ~+25-40 KB GLB + 3-5 KB code (+1 file).

## ST-716 (I764) - Sweep  [FROZEN]

Rotating "sweep" DAMAGE hazard. Ghost blade telegraph (no collision) -> the blade sweeps across (one hit per pass if it crosses you, source "sweep") -> 1.0 s fade -> rearm. Verb: SWEEP (the counter to the static gate / the moving wreck).

- config.sweep { firstWave: 41, intervalMin: 20, intervalMax: 34, telegraph: 1.6, spinRate: 1.1, bladeHalf: 0.5, radius: 14, arc: 3.14159, fade: 1.0, maxConcurrent: 1 }. 41 % boss.everyWave(5) = 1 -> non-boss debut (wreck/storm/gate pattern). Radius 14 = the arena rim (the blade reaches the edge, like the gate ring).
- NEW src/core/sweep.js SweepField (DOM-free, storm/gate pattern): ctor draws NOTHING (lazy arm on the first eligible w41+ step; the run rng reseeds after World construction on every path). idle (20-34 s) -> spawn (event sweepTelegraph) -> telegraph 1.6 s (NO collision; the blade ghost shows the start angle + sweep direction) -> sweep (the blade angle rotates from start to start + arc at spinRate rad/s over arc/spinRate ~2.86 s; ship polar angle within bladeHalf rad of the blade angle AND ship dist from center < radius -> exactly one hit, knock FROM the blade toward the ship, the 1.8 s invuln soaks repeats; bullets consumed on contact = wreck pattern: silent, no score; rocks pass through - hazard, not rock field, documented) -> fade 1.0 s (event sweepFade, no collision) -> idle (event sweepEnd, rearm). Only draws = start angle (1) + arc direction (1) + rearm interval (1). step(dt, ctx) -> {hit, events}, ctx = {wave, shipPos}; reset(); forceSweep(startAngle, dir) test/SMOKE hook.
- game.js (5 points, storm/gate mirror): import / ctor after gate / step block at the storm L288 pattern (endless + !replayMode) / resolveBulletSweep() in the bullet chain (silent absorption) / reset at the resets block.
- NEW src/render/sweepFx.js (gateFx/stormFx pattern): telegraph = ghost blade sector on the arena plane (faint 0x9fe8d0) + start-angle bracket 0x5cffc8; sweep = the solid blade sector (0x5cffc8 x renderLumaGain FROZEN WITH MEASUREMENT, E57 AND-test at SMOKE); 1.0 s fade; hidden at rest = +0 draw calls. Blade visual = a thin triangle/sector mesh (ONE draw call) - ASSET-STORE-FIRST recon at I764 for a blade/propeller GLB (itch.io CC0 -> Kenney -> Blender last resort), <= 1,500 t / <= 40 KB post-encode; DOCUMENTED FALLBACK (zero new bytes, sim-identical): procedural thin triangle sector if no blade fits (the gate pillar -> torus-chunk precedent).
- SFX REUSE only: sweepTelegraph -> "vortexTelegraph", sweep -> "vortexStart". No new SFX. No strings (hazard precedent).
- NEW tests/sweep.test.js ~12 (fixed seeds): below-gate no-op (stream vs control RNG); full phase cycle + event order; telegraph no-collision; one-hit per sweep (2nd soaked); angular hit boundary; radius boundary; knock direction; bullets consumed no-score; rearm interval band; reset; forceSweep; campaign/replay neutral.
- ~+6-10 KB code (+ optional <= 40 KB blade GLB).

## Documented cuts

- No campaign band/turbine/sweep (endless-only, like wreck/storm/station/planet/gate).
- No new SFX anywhere in E124 (reuse only).
- The sweep does not collide with rocks (hazard, not rock field).
- The turbine has no collision and no fallback visual.
- No strings for the band or the sweep (band names and hazards are never surfaced).
- Phase 4 (Chain Lightning/Beam) and Phase 5 (Phase Shift) remain DEFERRED - do not open without user sign-off.

## Shared implementation constraints

- Core modules stay DOM-free (sweep.js is pure logic; sweepFx.js is render-only; the turbine is render-only).
- I609 encode pattern for the turbine GLB: .evidence/I609/encode609.cjs (INDICES mode only for index views, byteStride on ALL views, logical main bufferView fields, double-encode determinism check); then glbtris608.cjs + per-asset pins WITH MEASUREMENT; MAX_FILE_BYTES 1,658,000; ~19-21 B/tri encoded.
- New field ctors draw NOTHING (storm/gate pattern); the run rng reseeds after World construction on every path.
- Every luma tint (turbine + sweep blade) clears the fleet AND-test at SMOKE (E57 rule 1) before the gain is frozen.
- Docs: BOM/LF preservation per the house table; active.md = CRLF no-BOM no-trailing-newline; CHANGELOG = BOM+LF no trailing newline.

## Gate impact (PRE-REGISTERED)

- causal483 (dies W2) / causal495 / playframe491 B (~w1): bit-identical (w << 40).
- playframe483 A (MENU): bit-identical - turbine hidden at MENU.
- pwa491: DOM-only.
- fleet628: DOCUMENTED RE-PIN (pre-registered at ST-715): 39 -> 40 GLB, 219,265 + turbine t, 92 + n meshes.
- Band-3 test re-pins (pre-registered at ST-714): arenaBand bands test / encounter (5b) seed-71501 / encounter (13)/(13b) -> (13c).
- Any OTHER pin moving = C1 revert, NOT re-pin.

## Byte budget

- I762 ~+1-3 KB (code only). I763 ~+25-40 KB GLB + 3-5 KB code (+1 file). I764 ~+6-10 KB code (+ optional <= 40 KB blade GLB, default procedural = none).
- CEILING 7,800,000 B HOLDS (no re-pin fires: the additions stay well under the ceiling).
- Projected close dist ~7,563,000-7,590,000 < close target 7,697,600; projected floor ~107,000-134,000 B >= 102,400 B -> the cut ladder is NOT expected at G124.0.
- B0/B1 dist re-baseline per story (line-ending drift is real: git-invisible under autocrlf).

## Cut ladder (G124.0 only, if CLOSE FLOOR < 102,400 B)

- C1 decimate the turbine to <= ~800 t (~-8 KB).
- C2 drop the blade GLB -> procedural sector (if the blade landed; ~-40 KB).
- C3 decimate the turbine to <= ~500 t.
- I718 precedent: "the ladder is permission, not obligation" - a documented accept WITH MEASUREMENT is a valid outcome.

## C1 revert plan

- Each story is ONE atomic commit.
- I762 revert = config rows only (bands[2].to back to Infinity; remove bands[3] + profiles[3]; the game stays valid).
- I763 revert = turbine GLB + loader entry + turbineMesh.js + config.turbine + re-pins.
- I764 revert = sweep.js + sweepFx.js (+ blade GLB if landed) + wiring + tests.

## Scope fit / Recommendation

- 3 iterations of implementation + 1 close iteration; every element is small and isolated (1 config row set / 1 scenery GLB / 1 hazard module).
- The w40+/w41+ gate keeps every pin untouched; acceptance = unit tests + SMOKE forced triggers (sweeps die at w10 by design - no in-band measurement is possible and none is claimed).
- PROCEED as frozen.

## Risks

- Turbine palette/luma gain and the sweep blade gain must clear the fleet luma AND-test at SMOKE; a collision = re-bake, not a re-pin.
- The store blade for the sweep may not fit -> the documented procedural sector fallback (zero new bytes, sim-identical).
- w40+ is rarely reached by real runs -> SMOKE forced triggers are the acceptance instrument.
- Line-ending drift can move dist bytes -> B0/B1 re-baseline per story.

## Next owner

I762/ST-714 (Band 3 "The Updraft") first. ONE atomic commit + push per story. Then I763, I764, I765 (G124.0 CLOSE, kit from .evidence/I760/, sweep765 band 76500 30 seeds MEASUREMENT ONLY, CLOSEGATE765 6/6 [fleet628 documented re-pin, other 5 EXACT]).

