# Scope check + close record - E116 (G3: boss variety, Brood Carrier + Singularity)

## Epic definition (opened I719, FROZEN)
E116 = boss variety per `improvement-void-runner-more-content.md` section 5 + VOID_RUNNER_POLISH_ROADMAP.md: add the 4th (BROOD CARRIER, summoner) and 5th (SINGULARITY, area control) bosses to the endless rotation, completing the 5-boss rotation (Monolith heavy / Splicer splitter / Wraith pursuer / Brood summoner / Singularity area control). Assets ALLOWED per the content plan: 2 new Blender GLBs via the I609/ST-574 encode pipeline. Monolith + Splicer + Wraith + campaign/Prime/Archon UNTOUCHED. The I718 CLOSE FLOOR was 312 B < 102,400 B -> the cut ladder C1..C5 was invoked with C1-first; E116 executes C1..C4 FIRST (I720-I723, one fresh iteration each, restoring 183,512 B of GLB bytes as headroom for the two new boss GLBs). C5 (encounter off, MIXED only) is NOT part of E116 (it would remove E115 shipped content - explicit user approval only if ever invoked).

## Phases
- I719/ST-671 OPEN (this commit, docs-only): this scope check FROZEN + 7-doc bookkeeping.
- I720/ST-672 C1 PULSE procedural (delete enemy_pulse.glb; the procedural renderer becomes permanent).
- I721/ST-673 C2 AEGIS procedural (delete enemy_aegis.glb).
- I722/ST-674 C3 Wraith -> boss.glb retint (delete boss_wraith.glb; the Wraith renders as the monolith geometry with the wraith palette, I553 pattern).
- I723/ST-675 C4 BATTER procedural (delete enemy_batter.glb; at C4 the fleet returns to the pre-E115 206,655 t / 34 GLB state).
- I724/ST-676 BROOD CARRIER (summoner boss, GLB; the rotation %3 -> %5 lands here).
- I725/ST-677 SINGULARITY (area-control boss, GLB; variant 4).
- I726/ST-678 G116.0 close (gate kit cloned from .evidence/I718/; sweep band 72500 MEASUREMENT-ONLY).

## Data (source-verified, disk-confirmed at I719)
- Boss dispatch game.js L669-708: L671 campaign early-return; L672 `wave % b.everyWave !== 0 || this.boss` guard; L674 `const variant = this.bossSpawnCount % 3;` (read BEFORE L705 `bossSpawnCount++`); L677 radius line; L685-691 Monolith Prime (campaign final) branch UNTOUCHED; L692-700 variant branches; L707 `emit('bossSpawn', {pos,wave,hp,kind})`. everyWave 5 -> bosses w5, w10, w15, w20, w25...
- Rotation math: %3 -> %5 (0 Monolith / 1 Splicer / 2 Wraith / 3 Brood / 4 Singularity). w5/w10/w15 mapping IDENTICAL (counts 0/1/2); divergence starts w20: w20 Brood (3), w25 Singularity (4), w30 Monolith (5%5=0). At I724, variant 4 = Monolith placeholder (documented, until I725 lands Singularity as variant 4).
- Wraith pattern to clone (src/core/wraith.js, 181 lines, DOM-free/three-free): `wraithHpForWave(cfg,wave)` pure = min(hpCap, hpBase + floor(max(0,wave-hpAnchorWave)/hpStepWave) * hpStep); the class owns pos/hp/radius/alive/hitFlash/entered/kind/score/splitCount/splitSize/rot/state + PUBLIC telegraph timers (blinkTeleT); LOCAL PRNG: the constructor draws one seed from the world rng, step() draws ONLY the local rng; step(dt, shipPos, shipVel) returns ONE event object; World owns fired bolts/score via seam events.
- config.wraith at config.js L368-404 (disk-confirmed): hpBase 70 / hpStep 8 / hpStepWave 5 / hpAnchorWave 5 / hpCap 100 / radius 3.0 / score 1100 / split 3 M / speed 4.2 / turnRate 2.4 / burstEvery 2.2 / burstCount 3 / burstSpeed 10 / burstRadius 0.22 / burstSpread 0.16 / blinkMin 3.5 / blinkMax 4.5 / telegraphDur 0.7 / blinkMinDist 18 / blinkMaxDist 24 / body 0x3a2f4a / core+rim 0xd84bff / renderLumaGain 2.0.
- bossMesh.js (400 lines): sync() L227-329 variant flags L229-233; radius line L234; bodyHex L242 (wraith via _wraithBodyEmissive = body * renderLumaGain); coreHex L254; rimHex L259; wraith lock ring L300-310 (reads public blinkTeleT, reuses the ringFlash mesh); useGLB L335 / useArchonGLB L356 / useWraithGLB L368-378 (name-lookup stash VR_Wraith_Hull/Crown/Core + COLOR_0-safe); setBossGeometry L379-393: target = variant==='wraith' ? wraithGeo : ... - if wraithGeo is null (GLB never loaded) there is NO geometry swap, but the `else if (variant==='wraith')` branch L387-390 STILL applies the wraith palette.
- C3 mechanism (verified): deleting boss_wraith.glb + the loader entry (assetLoader L49) + main.js L339 branch makes wraithGeo null forever -> the Wraith renders as the monolith boss.glb mesh with the wraith palette. ZERO bossMesh.js changes needed. I553 retint precedent.
- C1/C2/C4 mechanism (verified): the renderers are created unconditionally (main.js L297-299); the GLB swaps in via the onAsset branches L335-337. Deleting the file + assetLoader ASSETS entry (L45-47) + the main.js branch = procedural renderer permanent. ZERO core/config/behavior changes (render-only, no RNG).
- GLB sizes on disk (measured at I719): enemy_pulse.glb 36,324 / enemy_aegis.glb 39,900 / enemy_batter.glb 42,164 / boss_wraith.glb 65,124 B = 183,512 B total.
- Tris: pulse 1,728 / aegis 2,046 / batter 2,176 / wraith 3,294 = 9,244; 215,899 - 9,244 = 206,655 = EXACTLY the pre-E115 fleet state (the chain self-verifies at C4). Meshes: 78 = 69 + 2+2+2+3 -> 69 after C1..C4.
- Test pins (measured): assetPerf.test.js BUDGET L50-56 {totalFilesKB 4675, totalGeoKB 7734, perFileKB 1605, totalTris 215899, perFileMats 5} - each field an `[I### RE-PIN WITH MEASUREMENT old -> new]` chain, NEW pins PREPEND; L58 count test 'exactly 38 GLB assets (36 models + arena ring) (I451 -> I716)'; withColor test L93-96 = 37-entry sorted list including boss_wraith.glb / enemy_aegis.glb / enemy_batter.glb / enemy_pulse.glb (-> 33 after the C-rungs). assetGlbs.test.js per-asset blocks (caps: pulse 46,000 / aegis 46,000 / batter 49,000 / wraith 240,000 + node names + per-prim tris + extent p10/p50/p90 from probe713-716). e8cBatch.test.js L65/L74 (count 2 -> Wraith; 2%5=2, so e8cBatch stays EXACT, comment-only). regressionA.test.js L152 `['monolith','splicer','wraith'][i % 3]` -> re-pin to a %5 array at I724. No glbsmoke unit test in tests/ (headless harness artifacts only).
- Pre-computed C-rung assetPerf chain (re-pins WITH MEASUREMENT at each landing): totalFilesKB 4675 -> 4639 (4,750,648 B) -> 4599 (4,710,748 B) -> 4537 (4,645,624 B) -> 4496 (4,603,460 B); totalTris 215,899 -> 214,171 -> 212,125 -> 208,831 -> 206,655; count 38 -> 37 -> 36 -> 35 -> 34; withColor 37 -> 33.
- Enemy spawn constraints for Brood minions: drone (W8, hp 1, 200 pts, cap 6) / stinger (W7, hp 2, 250, cap 2) - both pre-date w20; World.spawn() returns null at cap (self-caps). Ship top speed 14 u/s. fleet628 pin state (I718): 38/38 GLB / 215,899 t / 78 meshes / console 0-0.

## C1 PULSE procedural (I720, ST-672)
ONE atomic commit: delete assets/enemy_pulse.glb + assetLoader L47 entry + main.js L337 onAsset branch + drop the pulse block from assetGlbs.test.js + assetPerf re-pins [totalFilesKB 4675 -> 4639 (4,750,648 B measured), totalTris 215,899 -> 214,171, count 38 -> 37, withColor 37 -> 36] + totalGeoKB measured re-pin. The pulse renderer (createPulseRenderer, main.js L34/L299) becomes permanent - it already runs as the procedural fallback. ZERO core/config/behavior changes (render-only, no RNG). Acceptance: npm test green + build exit 0 + dist B0/B1 WITH MEASUREMENT + headless probe (console 0-0 / PLAYING / no NaN).

## C2 AEGIS procedural (I721, ST-673)
Same shape: delete assets/enemy_aegis.glb + assetLoader L46 + main.js L336 + drop the aegis block from assetGlbs.test.js + assetPerf [totalFilesKB 4639 -> 4599 (4,710,748 B), totalTris 214,171 -> 212,125, count 37 -> 36, withColor 36 -> 35] + totalGeoKB measured re-pin. Same acceptance.

## C3 Wraith -> boss.glb retint (I722, ST-674)
Delete assets/boss_wraith.glb + assetLoader L49 + main.js L339 branch + drop the wraith block from assetGlbs.test.js + assetPerf [totalFilesKB 4599 -> 4537 (4,645,624 B), totalTris 212,125 -> 208,831, count 36 -> 35, withColor 35 -> 34] + totalGeoKB measured re-pin. wraithGeo stays null forever -> setBossGeometry L387-390 still applies the wraith palette to the monolith boss.glb geometry (I553 pattern). ZERO bossMesh.js changes. C3 additionally force-spawns a wraith to verify the retint render (headless probe). Same acceptance.

## C4 BATTER procedural (I723, ST-675)
Delete assets/enemy_batter.glb + assetLoader L45 + main.js L335 + drop the batter block from assetGlbs.test.js + assetPerf [totalFilesKB 4537 -> 4496 (4,603,460 B), totalTris 208,831 -> 206,655, count 35 -> 34, withColor 34 -> 33] + totalGeoKB measured re-pin. At C4 the fleet returns to the pre-E115 state: 34 GLB / 206,655 t / 69 meshes = the chain self-verifies WITH MEASUREMENT. Same acceptance. Cumulative restored: 183,512 B of GLB bytes.

## BROOD CARRIER (I724, ST-676) - summoner boss
- src/core/brood.js (DOM-free/three-free, wraith.js pattern), kind 'brood'. HP: `broodHpForWave(cfg,wave)` = min(110, 75 + floor(max(0,wave-15)/5) * 9) -> W20 debut = 75.
- Rotation lands here: game.js L674 %3 -> %5; variant 3 -> Brood; variant 4 -> Monolith placeholder (until I725). Campaign L671 + Prime L685-691 UNTOUCHED.
- Movement: slow orbit around the arena center at 0.5 rad/s (drift; the body faces the ship; distinct from the Monolith's static stance).
- Attack A - HATCH (signature; every 4.5-6.0 s, LOCAL PRNG like blinkRng): 0.8 s telegraph (public `hatchTeleT`; lock-ring pattern on the ringFlash mesh) -> deploys 3 minions: 2 drones + 1 stinger via the standard World spawn path at the boss pos with radial outward velocity; minion cap 6 alive (partial hatch when slots are limited; cap-full -> no hatch, re-roll timer).
- Attack B - POD VOLLEY (every 3.4 s): 5 slow heavy bolts (r 0.30, 7.0 u/s) spread +/- 0.30 rad at the ship - a dodgeable wall with gaps.
- Phase 2 (hpFrac <= 0.5, one-way, boss.phase idiom): hatch interval * 0.75, volley + 1 bolt. Death: 2 M rocks; 1200 pts (heaviest kill in the rotation - milestone reward); radius 3.2.
- step() returns `{ hatch: {x,y}|null, volley: dirs[]|null }`; World owns minion spawns + bolts (wraith seam pattern).
- Visuals: green identity (rim 0x59e08d family / hull 0x2f4a3a) + PALETTE GATE at landing (I381/I383 rendered-luma ladder audit vs the 18 fleet targets, I716 method - freeze the first clean rung; must be distinct from Monolith purple 0x9a5bff / Splicer teal 0x2dd4bf / Wraith magenta 0xd84bff / Prime gold).
- Asset: assets/boss_brood.glb - 3 nodes VR_Brood_Hull (~1,800) + VR_Brood_Pod (~600) + VR_Brood_Core (~400) = 2,800 aim / 3,600 hard / <= 240 KB (~55 KB expected at the 19.8 B/tri wraith calibration; I609 encode609.cjs: INDICES mode only for index views, byteStride on ALL views, logical main bufferView fields, double-encode determinism check; then glbtris608.cjs + per-prim probe WITH MEASUREMENT).
- bossMesh.js: isBrood branch (radius/body/core/rim lines + hatch lock ring via public hatchTeleT) + useBroodGLB + setBossGeometry('brood'). config.brood block mirrors the wraith structure. fx palette CONFIG.fx.palette.brood + strings en/zh/ja GAIN pins (BROOD) + main.js onAsset + bossSpawn kind + sync timers. No new SFX (reuse the bossWarn/alarm/destroy families). Blender MCP available - verify the connection first (mcp__blender__get_addon_status); house GLB contract: VR_ node names, NEUTRAL COLOR_0 grayscale bake [0.25,1.55], flat node set, Y-up, no rig, <= 3 materials.
- Procedural fallback MANDATORY: broodGeo null -> monolith geometry + brood palette (C3 pattern), so the boss always renders.
- Tests brood.test.js (~12): hp formula W20=75; %5 rotation mapping (w20=brood, w25=monolith placeholder); hatch cadence + 0.8 s telegraph; minion cap 6 + partial hatch; 5-bolt volley; phase-2 hatch * 0.75; 2-rock death; LOCAL-PRNG determinism (two constructions deep-equal).

## SINGULARITY (I725, ST-677) - area-control boss
- src/core/singularity.js, kind 'singularity'. HP: min(120, 80 + floor(max(0,wave-15)/5) * 10) -> W25 debut = 80. variant 4 -> Singularity (replaces the I724 placeholder).
- Movement: quasi-static - slow drift 1.0 u/s toward a slowly rotating anchor 8 u from spawn (pinned feel; NOT a chaser).
- Attack A - HAZARD WELL (signature; every 6-8 s, LOCAL PRNG): 1.6 s telegraph (threat-red expanding warning ring at the target, bossTelegraph ringWarn pattern) -> 3.0 s active hazard field, radius 5.5 u. Target = lead-aimed ship position, clamped [10, 14] u from the ship, inside the arena (center >= zone.r + 2 from the boundary). ONE hit per ship entry (re-entry re-arms; mine-like; NO damage-over-time; NO physics pull). FAIRNESS (pre-registered property test): the ship is >= 10 u from the center at telegraph start (zone r 5.5); the 14 u/s ship covers 22.4 u in the 1.6 s telegraph; worst-case entry->exit transit = 11 u / 14 u/s ~ 0.79 s - escape is always possible.
- Cap: max 2 concurrent active wells (new telegraph skipped while at cap - deterministic).
- Attack B - COLLAPSE BOLT (every 3.5 s): 0.6 s aim telegraph (public `boltTeleT`; core red-lean Monolith pattern; aim ring via ringFlash reuse) -> one heavy bolt 8.0 u/s r 0.30 at the lead-aimed ship.
- Phase 2 (hpFrac <= 0.5): well interval * 0.8, bolt telegraph * 0.8. Death: 3 M rocks; 1300 pts (top of the rotation); radius 3.4.
- Ownership: World owns the zone list (<= 2 zones + 1 telegraph: {pos, r, teleT, activeT, hitDone}); singularity.js owns its timers + target-selection events `{ wellTele: {x,y}|null, boltDir: v2|null }`; ship-vs-zone = one circle test per zone per frame in World.update.
- Zone rendering: NEW small renderer src/render/singularityField.js - 2 pooled hidden zone units (telegraph ring + active disc each; 2 draw calls/unit, 0 at rest), scene-level (like the shockwave rings, never in the boss group).
- Visuals: indigo identity (rim 0x5b6cff family / hull 0x232a4a / white-hot core) + PALETTE GATE at landing (same ladder-audit method; distinct from Monolith purple dhue >= 8 etc.).
- Asset: assets/boss_singularity.glb - 3 nodes VR_Singularity_Hull (~1,800) + VR_Singularity_Crown (~600) + VR_Singularity_Core (~400) = 2,800 aim / 3,600 hard / <= 240 KB (~55 KB expected). bossMesh isSingularity branch + useSingularityGLB + setBossGeometry('singularity') + aim ring via boltTeleT. config.singularity block. fx palette + strings en/zh/ja (SINGULARITY). No new SFX.
- Procedural fallback MANDATORY: singularityGeo null -> monolith geometry + singularity palette (C3 pattern), so the boss always renders.
- Tests singularity.test.js (~14): hp W25=80; well fairness property (min 10 u at telegraph start + escape bound); one-hit-per-entry; cap 2 concurrent; 0.6 s bolt telegraph; phase-2 mults; 3-rock death; determinism.

## Shared implementation constraints (all phases)
- Pure-core modules (DOM-free/three-free, LOCAL PRNG, early-return before any rng draw, caps self-limiting).
- Procedural fallback MANDATORY: both new bosses fall back to a monolith-geometry retint like the C3 wraith, so the boss always renders.
- Pools start hidden (0 draw calls at boot).
- No new SFX; strings en/zh/ja GAIN pins.
- GLB contract: VR_ node names, NEUTRAL COLOR_0 grayscale bake [0.25,1.55], flat node set, Y-up, no rig, <= 3 materials, I609 encode pipeline + glbtris608.cjs + per-prim probe WITH MEASUREMENT.
- ONE atomic commit per phase; revert = git restore the phase's touched files (byte-identical house pattern).
- The 10-lever FROZEN set is untouched; Monolith/Splicer/Wraith behavior + campaign/Prime/Archon UNTOUCHED.

## Frozen constraints honored
- 10-lever set FROZEN (P2 6.0 / P3 2.6 / Q1 0.7 / R1 3.0 / S1 0.67 / G1 5.0 / K1 6.0 / T1b 18 / K1b 0.9, enrage 9) - zero changes.
- Monolith + Splicer + Wraith bosses + campaign levels + Monolith Prime + Archon UNTOUCHED.
- e8cBatch stays EXACT (2 % 5 = 2: the Wraith remains the 3rd dispatch at count 2) - comment-only.
- The C-rungs are render-only: no core, no config, no behavior, no RNG changes.

## Per-story acceptance + test pins
- Each C-rung: npm test green + build exit 0 (vendor 4/4 sha256-16 [three A65DE049A7F38B40 / core 7AB0784CD2532367 / webgpu F549248412C62B9A / tsl 7FF9ACF50F006017] + decoder D428E73A000057C6 29,256 B) + dist B0/B1 WITH MEASUREMENT + headless probe (glbsmoke clone on :4200: console 0-0 / PLAYING / no NaN; C3 additionally force-spawns a wraith to verify the retint render) + 7-doc bookkeeping + commit + push.
- Brood (I724): brood.test.js ~12 (listed above) + assetGlbs NEW block + assetPerf count 34 -> 35 + withColor + 1 + fleet628 intermediate re-pin (35 GLB / measured tris / 72 meshes) WITH MEASUREMENT.
- Singularity (I725): singularity.test.js ~14 (listed above) + assetGlbs NEW block + assetPerf count 35 -> 36 + withColor + 1 + fleet628 final re-pin (36 GLB / measured tris / 75 meshes) WITH MEASUREMENT.
- Close (I726): gate kit cloned from .evidence/I718/ (I703 lesson: every label verified ON DISK after writing); fleet628 re-pin re-verified ON DISK FIRST via glbtris608.cjs; 30-seed sweep band 72500 MEASUREMENT-ONLY.

## Gate impact (G116.0, PRE-REGISTERED)
- 5 gameplay markers + pwa491 = ALL EXACT zero re-pins (pin safety: w5/w10/w15 identical under %5; the new slots debut w20/w25; causal483 pilot dies W2 at 13,350 pts; playframe483/491 + pwa491 windows pre-boss).
- fleet628 DOCUMENTED RE-PIN WITH MEASUREMENT: 38/38 -> 36/36 GLB, 215,899 -> 206,655 + measured new boss tris (estimated 212,200-213,400), meshes 78 -> 75 (69 + 3 + 3), console 0-0 - re-verify ON DISK FIRST via `node .evidence/I608/glbtris608.cjs`.
- e8cBatch stays EXACT (2 % 5 = 2); regressionA re-pinned at I724 (brood slot in the %5 array) / I725 (singularity slot).
- Per-landing pins: assetPerf BUDGET chain prepend + count 34 -> 35 (I724) -> 36 (I725) + assetGlbs NEW blocks + withColor (33 after the C-rungs, + 2 at the landings = 35).

## Byte budget + pre-registered ceiling renegotiation
- C1..C4 restore 183,512 B -> dist ~7,113,776. Two boss GLBs ~55 KB each (19.8 B/tri calibration) + src delta ~7-12 KB each (I716 measured +7,420 B src beyond its GLB; Singularity adds the zone renderer) -> post-E116 dist ~7,244,000-7,266,000 < close target 7,297,600 -> CEILING STAYS 7,400,000.
- Rule: at the FIRST boss GLB landing (I724), measure B0/B1 + project the second; if the projected final > 7,297,600 B -> re-pin the ceiling 7,400,000 -> 7,600,000 B WITH MEASUREMENT in the same iteration (E75 D3 / E115 precedent).

## Cut ladder (invoked at E116 open per the I718 decision)
- The I718 CLOSE FLOOR was 312 B < 102,400 B -> C1..C5 invoked with C1-first. E116 executes C1..C4 (I720-I723, one fresh iteration each; 183,512 B cumulative restored, measured per rung). C5 (encounter off, MIXED only) is NOT part of E116 - it removes E115 shipped content, explicit user approval only.

## Close floor rule (G116.0, PRE-REGISTERED)
- Projected CLOSE FLOOR E116 ~28-54 KB, i.e. below the 102,400 B health floor. Rule: if the floor < 102,400 B -> DOCUMENTED ACCEPT WITH MEASUREMENT (the C-ladder C1..C4 was fully executed per the I718 decision as this epic's budget restoration; C5 = encounter-off removes E115 shipped content -> NOT a viable E116 cut without explicit user approval) + queue headroom remediation (further GLB consolidation / procedural options) in the E117 scope check.

## C1 revert plan
- Each phase = ONE atomic commit; revert = git restore the phase's touched files (byte-identical; sweep644/647/649-668 + I701 precedent).

## Scope fit / cut / deferral / risks (cgs-scope-check contract)
- Scope fit: matches improvement-void-runner-more-content.md section 5 exactly (archetype 1 Monolith UNTOUCHED; archetype 2 Brood = I724; archetype 4 Singularity = I725; archetype 3 Wraith shipped E115 I716). All 7 design requirements covered: distinct identity (palette gate + GLB), readable telegraphs (hatch lock ring / well warning ring / bolt aim ring), defined patterns + transitions (phase-2 one-way idiom), vulnerability feedback (hitFlash + standard damage), fair counterplay (well fairness property + dodgeable walls), performance budget (minion cap 6, well cap 2, 0 draw calls at rest), determinism (LOCAL PRNG + unit tests).
- Acceptance criteria: a different strategy per boss; attacks telegraphed + avoidable; scaling = HP curve + pattern mults, not health-only.
- Cut option: the C-ladder executed first (I720-I723); per-boss GLB-overshoot fallback = monolith-geometry retint for that boss (behavior stays).
- Deferral: content plan phases 4-7 (weapons, power-ups, arenas, modes) -> E117+.
- Risks: (1) floor < 102,400 B -> documented accept + E117 queue (pre-registered above); (2) Brood minions share caps with encounter-layer extras -> cap test pre-registered; (3) zone fairness -> property test; (4) palette collision -> AND luma-ladder audit at each landing.
