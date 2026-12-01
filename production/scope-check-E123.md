# Scope check + open record - E123 (G123.0: Atmosphere & Obstacles II)

## Summary (Epic definition, opened I756, FROZEN)

E123 = "Atmosphere & Obstacles II". The deep run (wave 28+) still has no identity of its own: the Debris Sea band runs to infinity, the horizon stays empty, and the obstacle set (wreck = moving, rift = push, storm = strike, vortex = pull) has no static blocker with a route choice. E123 adds three things, all gated w28+ or band-2-only, all endless-only: a second arena band ("The Hollow"), a distant planet anchoring that band (render-only scenery), and a debris gate - a static damage ring with a single gap (go through / go around / wait for the fade). The early game (everything below w28) is bit-identical; the median-death w10 funnel is untouched.

Audit lines (E122 close, sweep755 lineage):
- Atmosphere: dust+haze / bands / wreck / storm / station all SHIP. GAP = no own identity for the deep run (w28+): the Debris Sea runs to Infinity and the horizon is empty past the station.
- Obstacles: wreck = moving (w16), rift = push (w20), storm = strike (w24), vortex = pull. GAP = no static blocker with a route choice.
- Every E123 element gates at w28+ or below the menu/replay gates: no pin window (I130) reaches it.

## Phases

I756/ST-708 OPEN (this file) -> I757/ST-709 band 2 -> I758/ST-710 planet -> I759/ST-711 gate -> I760/ST-712 G123.0 CLOSE.

One atomic commit + push per iteration. Docs-only open: dist 7,453,395 B / 235 unchanged, npm test 1,505/1,505.

## Data (source-verified, disk-confirmed at I756)

- config.js arenaBands (L1796): firstWave 10, dustSeed 24801, dust 140 + haze 48; bands array L1820-1823: { to: 19, name "Nebula Drift" (violet) } / { to: Infinity, name "Debris Sea" (ember) }.
- config.js encounter.profiles L333-337: 2 rows, row index = arenaBands band index.
- config.js wreck L1043 (firstWave 16 / maxConcurrent 1 / radius 3.2 / lumaGain 0.57 FROZEN); station L1069 (bandFirstWave 20 / radius 40 / y -8.5 / spin 0.02 / lumaGain 0.85 FROZEN); rift L1139; storm L1155 (24 / 12-20 / 1.3 / 0.5 / 2.4 / 8); ship { radius 0.9, invulnTime 1.8, knockback 7, maxSpeed 14 }.
- src/core/arenaBand.js bandThemeForWave(wave, cfg): band i covers (bands[i-1].to, bands[i].to]; beyond the last to = the last band; wave < firstWave -> null (no identity). Adding a bands[2] row is therefore AUTOMATIC: band 1 = w20-27, band 2 = w28+.
- main.js zoneTheme painter L278-291: one config row re-targets every themed surface (dome sky / grid / floor / arena-ring ticks / vista tint / discrete star tint / dust setTintFrom(s) + setOpacity(s.opacity*0.18); nebulaDust.js L70 tint = mix(painted sky, accent, 0.5)) -> band 2 needs ZERO code beyond the config rows.
- game.js: fields ctor L79-85 (wrecks/storm/rift take the shared run rng); storm step block L288 (mode==="endless" && !replayMode gate, drain events -> emit, hit -> shipDamage() -> scoreKeeper.onDamage() -> emit("hit", {source}) -> ship.damage(knock) -> _onLivesZero()); resolveBulletWrecks() L565 (silent absorption: no SFX / no kill / no score / no killFeed); resets L2573-2575.
- main.js: station scenery gate L1506 (st===PLAYING && mode==="endless" && wave >= CONFIG.station.bandFirstWave -> update(dt, bandActive, motionOff); hidden = +0 draw calls); __vr exposure L967 (stationRenders already listed).
- Pin safety: the run rng is reseeded AFTER World construction on every path (erases any ctor draws); causal483 (368 B, 13,350) byte-identical since I711; every E123 gate (w28+, planet hidden at MENU) is above every pin window (I130).

## ST-709 (I757) - Band 2 "The Hollow"  [FROZEN]

Code-only.

- bands[1].to: Infinity -> 27; new bands[2] = { to: Infinity, name: "The Hollow", palette: { sky: 0x0a0a0e, stars: 0xffffff, floor: 0x1e1e26, grid: 0x14141a, accent: 0xcfd8ff } } - cold near-black / pure-white stars / pale cold white-blue accent, high luma -> trivially clears the E57 rule-1 AND-test; name distinct from the campaign "Debris Field" teal (config comment L1801-1802 already anticipates band 2).
- encounter.profiles[2] = { SWARM: 2, SIEGE: 2, AMBUSH: 2, HUNTER: 4, ELITE: 2 } (HUNTER/ELITE-heavy deep run).
- No strings (band names are never surfaced), no SFX, no GLB, no new module.
- SMOKE757: bandThemeForWave(27) = ember ints EXACT / bandThemeForWave(28) = the cold row ints EXACT; stars 0xffffff; dust tint = mix(0x0a0a0e, 0xcfd8ff, 0.5); profile row 2 selected at w28. ~+2-4 KB.

## ST-710 (I758) - Distant Planet  [FROZEN]

Render-only GLB scenery anchoring The Hollow (the deep-run equivalent of the station anchoring the Debris Sea). No collision / no hp / no SFX / no strings / no procedural fallback (GLB load-fail = nothing drawn).

- ASSET-STORE-FIRST (hard user preference): itch.io CC0/CC-BY low-poly planet/moon first (vinish.dev CC BY 4.0 precedent, I754), Kenney next, other free stores third; Blender MCP = documented last resort only. Style: low-poly, flat-shaded, readable at distance; photo-textured 4K = off-style.
- Adaptation: VR_Planet_* flat nodes, no Mat suffix; <= 4,000 tris / <= ~100 KB post-encode; cold slate body (+ optional faint ice cap/ring - must sit BELOW band-2 sky/floor luma); renderLumaGain FROZEN WITH MEASUREMENT (luma audit vs the full fleet at band-2 sky/floor, E57 rule-1 AND-test; I737 wreck 0.57 / I754 station 0.85 precedents). I609 encode pattern + glbtris608 + per-asset pin + file cap pin, all WITH MEASUREMENT.
- config.planet { bandFirstWave: 28, radius: 120, y: 2, spin: 0.008, renderLumaGain: <FROZEN at SMOKE>, partColors } - radius 120 (inside the 320 u dome, far outside the rim 26 / dust 45-95 / station 40); y 2 (horizon, ABOVE the floor - unlike the station); RM-safe spin.
- main.js: assetLoader entry "planet"; gate = the station L1506 pattern with wave >= CONFIG.planet.bandFirstWave (BAND-2 GATE w28+ - documented freeze refinement of the open draft's "no wave gate": the planet is The Hollow's anchor and appears WITH the band); hidden at MENU / PAUSED / campaign / replay / below w28 = +0 draw calls (GLBSMOKE atomic renderer.info delta). __vr.planetRenders exposure.
- fleet628 DOCUMENTED RE-PIN PRE-REGISTERED: 38 -> 39 GLB / 218,193 + planet t / 84 + n meshes. assetPerf RE-PINS WITH MEASUREMENT.
- CEILING RE-PIN FIRES HERE (UNCONDITIONAL, per the I755 close C3 deferral): 7,600,000 -> 7,800,000 B WITH MEASUREMENT at the first E123 GLB landing. New close target 7,697,600 B. CLOSE FLOOR >= 102,400 B iff close dist <= 7,595,200 B. (Update the AGENTS.md dist-chain clause in I758's bookkeeping.)
- ~+60-110 KB GLB + 3-5 KB code.

## ST-711 (I759) - Debris Gate  [FROZEN]

Static route-choice DAMAGE obstacle. Ghost ring telegraph (no collision) -> solid (one hit per contact, source "gate") -> 18-30 s hold -> 1.0 s fade. Verb: BLOCK (gap through / go around / wait for the fade).

- config.gate { firstWave: 28, intervalMin: 25, intervalMax: 40, telegraph: 2.0, lifetimeMin: 18, lifetimeMax: 30, ringRadius: 14, gapHalf: 0.4, colliderR: 1.6, stepFactor: 0.95, maxConcurrent: 1 }. 28 % 5 = 3 -> non-boss debut (wreck/storm pattern).
- Ring centered on arena center (0,0) - NO spawn-position RNG: only draws = gap angle (1) + lifetime (1) + rearm interval (1). Collider list DETERMINISTIC from config: n = ceil((2*pi - 2*gapHalf) / (2*colliderR*stepFactor/ringRadius)) = 26 circles of r 1.6 on the circle r 14, skipping the gap arc 2*gapHalf rad centered on the gap angle. Gap chord = 2*14*sin(0.4) = 11.0 u (6.2x the ship radius 0.9).
- NEW src/core/gate.js GateField (DOM-free; storm/rift pattern): ctor draws NOTHING (lazy arm on the first eligible w28+ step); idle (25-40 s) -> spawn (event gateTelegraph) -> telegraph 2.0 s (NO collision) -> solid (event gateSolid; ship in a collider -> exactly one hit, knock FROM the collider center, the 1.8 s invuln soaks repeats; bullets consumed on contact = wreck pattern: silent, no score; rocks pass through - hazard, not rock field, documented) -> fade 1.0 s (event gateFade, no collision) -> idle (event gateEnd, rearm). step(dt, ctx) -> {hit, events}, ctx = {wave, shipPos}; reset(); forceAt(gapAngle) test/SMOKE hook.
- game.js (5 points, storm/wreck mirror): import / ctor after storm (L85) / step block at the L288 pattern (endless + !replayMode) / resolveBulletGates() in the bullet chain (L565 pattern) / reset at L2573-2575.
- NEW src/render/gateFx.js (stormFx pattern): telegraph = ghost arc ring on the arena plane (thetaStart/thetaLength matched to the collider ring, faint 0x8f9dcf) + gap bracket ticks 0xcfd8ff; solid = blocker visual; 1.0 s fade; hidden at rest = +0 draw calls. Blocker visual = InstancedMesh (ONE draw call, all 26) of a single ruin pillar/broken-arch GLB - ASSET-STORE-FIRST recon at I759 (itch.io CC0 ruins/columns -> Kenney -> Blender last resort), <= 2,000 t / <= 60 KB post-encode, flat 0x3a3f55 x renderLumaGain FROZEN WITH MEASUREMENT (E57 AND-test at SMOKE). DOCUMENTED FALLBACK (zero new bytes, sim-identical): procedural 8-seg torus-chunk if no pillar fits.
- SFX REUSE only: gateTelegraph -> "vortexTelegraph", gateSolid -> "vortexStart". No new SFX. No strings (hazard precedent).
- NEW tests/gate.test.js ~12 (fixed seeds): below-gate no-op (stream vs control RNG); full phase cycle + event order; collider count 26 EXACT (deterministic); gap chord 11.0; exactly-one-hit (2nd soaked); hit consumed; knock direction; bullets consumed no-score; rearm band; reset; forceAt; campaign/replay neutral.
- Perf note (documented): worst case ~60 bullets x 26 circles at w28+ only - negligible; SMOKE asserts the frame budget is unchanged. ~+6-10 KB code (+ <=60 KB pillar).

## Documented cuts

- No campaign band/planet/gate (endless-only, like wreck/storm/station).
- No new SFX anywhere in E123 (reuse only).
- The gate does not collide with rocks (hazard, not rock field).
- The planet has no collision and no fallback visual.
- Phase 4 (Chain Lightning/Beam) and Phase 5 (Phase Shift) remain DEFERRED to E124+ - do not open without user sign-off.

## Shared implementation constraints

- Core modules stay DOM-free (gate.js is pure logic; gateFx.js is render-only).
- I609 encode pattern for any new GLB: .evidence/I609/encode609.cjs (INDICES mode only for index views, byteStride on ALL views, logical main bufferView fields, double-encode determinism check); then glbtris608.cjs + per-asset pins WITH MEASUREMENT; MAX_FILE_BYTES 1,658,000; ~19-21 B/tri encoded.
- New field ctors draw NOTHING (storm/rift pattern); the run rng reseeds after World construction on every path.
- Every luma tint clears the fleet AND-test at SMOKE (E57 rule 1) before the gain is frozen.
- Docs: BOM/LF preservation per the house table; active.md = CRLF no-BOM no-trailing-newline; CHANGELOG = BOM+LF no trailing newline.

## Gate impact (PRE-REGISTERED)

- causal483 (dies W2) / causal495 / playframe491 B (~w1): bit-identical (w << 28).
- playframe483 A (MENU): bit-identical - planet hidden at MENU.
- pwa491: DOM-only.
- fleet628: DOCUMENTED RE-PIN (pre-registered at ST-710/ST-711): 38 -> 39 GLB [+1 pillar if it lands -> 40], 218,193 + planet t (+ pillar t), 84 + n meshes.
- Any OTHER pin moving = C1 revert, NOT re-pin.

## Byte budget

- I757 ~+2-4 KB (code only). I758 ~+60-110 KB GLB + 3-5 KB code. I759 ~+6-10 KB code (+ <=60 KB pillar).
- Ceiling re-pin fires at I758: 7,600,000 -> 7,800,000 B WITH MEASUREMENT; new close target 7,697,600 B.
- Projected close dist ~7,620,000-7,660,000 -> projected floor ~40-75 KB < 102,400 B -> the cut ladder IS expected at G123.0 (or a documented accept WITH MEASUREMENT - E116 32,421 B / E117 27,878 B precedents).
- B0/B1 dist re-baseline per story (line-ending drift is real: git-invisible under autocrlf).

## Cut ladder (G123.0 only, if CLOSE FLOOR < 102,400 B)

- C1 decimate the pillar to <= 1,200 t (~-30 KB; only if the pillar landed).
- C2 decimate the planet to <= 2,500 t (~-40 KB).
- C3 drop the pillar -> procedural torus-chunk (~-60 KB, sim-identical).
- C4 drop the planet (git revert I758) ONLY on explicit user request (it is the centerpiece).
- I718 precedent: "the ladder is permission, not obligation" - a documented accept WITH MEASUREMENT is a valid outcome.

## C1 revert plan

- Each story is ONE atomic commit.
- I757 revert = config rows only (encounter falls back to the band-1 profile; the game stays valid).
- I758 revert = GLB + loader entry + planetMesh.js + gate + re-pins + AGENTS ceiling clause (the revert restores the 7,600,000 ceiling line).
- I759 revert = gate.js + gateFx.js (+ pillar GLB if landed) + wiring + tests.

## Scope fit / Recommendation

- 3 iterations of implementation + 1 close iteration; every element is small and isolated (1 config row set / 1 scenery GLB / 1 hazard module).
- The w28+ gate keeps every pin untouched; acceptance = unit tests + SMOKE forced triggers (sweeps die at w10 by design - no in-band measurement is possible and none is claimed).
- PROCEED as frozen.

## Risks

- Asset-store availability unverified -> recon at I758/I759 with the documented fallbacks (Blender last resort / procedural pillar).
- Band-2 tints and the planet/pillar gains must clear the fleet luma AND-test at SMOKE; a collision = re-bake, not a re-pin.
- w28+ is rarely reached by real runs -> SMOKE forced triggers are the acceptance instrument.
- Line-ending drift can move dist bytes -> B0/B1 re-baseline per story.

## Next owner

I757/ST-709 (Band 2 "The Hollow") first. ONE atomic commit + push per story. Then I758, I759, I760 (G123.0 CLOSE, kit from .evidence/I755/, sweep760 band 76000 30 seeds MEASUREMENT ONLY, CLOSEGATE760 6/6 [fleet628 documented re-pin, other 5 EXACT]).
