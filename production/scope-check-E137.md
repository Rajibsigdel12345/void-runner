# Scope check - E137: PICKUP ECONOMY III - Repair + Mirror (G137.0) - FROZEN

User request (2026-12-03, continued NO-STOPS thread): keep shipping player-facing content epics autonomously. E136 shipped the two field-changing drops (nova burst, phase shift); the next seam in the pickup economy is the two missing answers to the run's two biggest questions - "how do I survive?" (REPAIR) and "what do I do with the arena around me?" (MIRROR). Both ride the existing wave-gate machinery (zero-weight pre-gate, bit-identical before the gate), both are procedural, zero new GLB [Blender MCP asset libraries re-verified ALL OFF this session - documented non-deviation per the I773/I795/I798/I799/I801 precedent; the stores-first rule falls back to the procedural idiom].

Base: I804 / G136.0 CLOSED + pushed (ef03ab8). dist 7,648,551 B / 259 files. npm test 1,692/1,692. CUE_NAMES 38. CEILING 8,000,000 B (close target 7,897,600 B; headroom ~249 KB).

## Recon (deeded pipeline reads; every anchor re-verified on the live tree this session, re-verify each needle at edit time)

- src/core/config.js: powerup block L1441-1468. types L1453-1465 (phase LAST at L1464) -> append `repair` (I806) then `mirror` (I807). firstWave L1466 { overcharge 4, drone 8, nova 12, phase 10 } -> add `repair: 8`, `mirror: 15`. waveWeights L1467 { overcharge 10, drone 8, nova 6, phase 6 } -> add `repair: 7`, `mirror: 6`. fx.palette.pickup L1686 one-liner (11 hexes, phase last) -> append `repair: 0xff8fb0` (I806), `mirror: 0xdfe9ff` (I807). fx.flashTable L1512 nova 0.3 - DO NOT TOUCH. config.weights (7 keys, sum 100) UNTOUCHED (dropTable.test.js pins key-count + sum).
- src/core/lives.js (17 lines): class Lives { constructor(max); get alive; damage(); reset() } -> add `heal()` next to damage(): `if (this.count < this.max) this.count += 1; return this.count;`.
- src/core/powerups.js: L9 POWERUP_TYPES frozen 11 ([..., 'nova', 'phase']) -> append 'repair' (I806), 'mirror' (I807). L10 TIMED frozen 9 -> append 'mirror' ONLY (I807; repair is instant like bomb/nova). L17 ctor + L154 clear() both carry the literal timeLeft object -> add `mirror: 0` in BOTH (I807). Rim-bounce rule L116-126 (dot>0 reflect + push-back) is the template for the mirror reflect. pickType wave-gating: new type with no weights entry but firstWave/waveWeights entries = zero weight pre-gate = bit-identical.
- src/core/weapons.js: _spawn() L54-70 bullet object -> add `bounces: 0`. step(dt, homing=false, rocks=null) L74-110 -> add 4th param `mirror = null`; after the pos integration (L104-105) and BEFORE `b.life -= dt` (L106): if `mirror && b.bounces < mirror.bounces` and `md = hypot(b.pos.x, b.pos.y) > mirror.radius` -> radial normal n, dot = vel.n, **only when dot > 0** (bullet actually leaving): reflect `vel -= 2*dot*n`, clamp pos to n * mirror.radius, `b.bounces++`. The dot>0 guard is deliberate: a homing missile can be outside the rim while turning back INWARD - clamping/consuming its bounce there would teleport it; with the guard it flies back naturally and keeps its one reflection for a real exit. Deterministic, no RNG.
- src/core/game.js: L122 livesMgr. L454 `this.weapons.step(dt, this.powerups.active('magnet'), this.field.rocks);` -> 4th arg (I807): `this.powerups.active('mirror') ? { bounces: this.cfg.powerup.types.mirror.bounces, radius: this.cfg.arena.radius } : null` (cfg.arena.radius = 26 verified; allyWeapons L455 UNTOUCHED - mirror is player bullets only). L465-470 takeInstant dispatch (nova branch L468) -> add `else if (inst === 'repair') this.repairPickup();` (I806). New method repairPickup() next to novaBlast (L809-831, emit pattern `{ pos: { x, y }, ... }`): `healed = count < max; if (healed) heal(); else scoreKeeper.bonus(points); emit('repair', { pos, healed })`. src/core/score.js bonus(pts) L64 = flat, overdrive-multiplied, no combo touch - correct for the full-lives branch.
- src/render/powerupMesh.js: TYPES L35-47 ({color, emissive, make} per type; nova = single extruded 8-point star Shape L45, phase = ghost dome L46) -> add `repair` (I806: single extruded cross via one THREE.Shape - NOT a Group), `mirror` (I807: single double-arc via one THREE.Shape/Torus pair merged into one geometry). LETTERS L49 -> add `repair: '+'` (I806, NOT 'R'), `mirror: 'K'` (I807, NOT 'M'). L55 loop builds badge sprites for every TYPES key - a new type MUST have both TYPES and LETTERS entries. GLB emblems exist only for the 7 original types (assetLoader.js L22-28); overcharge/drone/nova/phase are procedural-only, so repair/mirror procedural-only is consistent.
- src/render/audio.js: CUES L12 (38 keys verified; novaBurst L64, phaseIn L65) -> append `repairChime` (I806), `mirrorOn` (I807) after L65.
- src/main.js: SFX_CUES L536 (has nova: 'novaBurst') -> add `repair: 'repairChime'` (I806) - plays on the new 'repair' event. NO SFX_CUES entry for mirror (timed; no separate event - phase precedent: the pickup ternary handles it). L1206 pickup SFX ternary -> add `...==='mirror' ? 'mirrorOn' :` branch (I807). L1208 haptics `e.type==='powerup' ? 'pickup'` auto-covers both pickups. L1313 FX generic pickup sparkle `palette.pickup[e.data.type]` auto-covers - no dedicated FX branch for either type.
- src/render/hud.js: PU_STYLE L11-21 (timed types only; phase last) -> add `mirror: { letter: 'K', color: '#dfe9ff' }` (I807 only; repair is instant = no chip, nova precedent).
- src/core/strings.js: hud.pu.* en L115-124 / zh L405-414 / ja L686-695 (phase last in each) -> add `hud.pu.repair` (I806) + `hud.pu.mirror` (I807) to ALL THREE locales (strings.test.js enforces cross-locale key parity). en REPAIR / MIRROR; zh 修复 / 镜像; ja 修復 / ミラー. hud.pu.* is consumed by HUD chips only - repair's string is parity-only (nova precedent).

## P1 (I806): ST-734 REPAIR - instant heal-or-bonus

config: `types.repair = { dur: 0, points: 250 }`; `firstWave.repair = 8`; `waveWeights.repair = 7`. NOT in TIMED (instant, takeInstant single-slot, one-shot - bomb/nova shape).
lives.js: heal() method (count < max -> +1, returns new count).
game.js: takeInstant dispatch `else if (inst === 'repair') this.repairPickup();` + repairPickup(): if livesMgr.count < max -> heal() (restore 1 life); else scoreKeeper.bonus(250). Emit `this.emit('repair', { pos: {x, y}, healed })`.
Color 0xff8fb0 rose, MEASURED luma 169.2, hue 342.4 deg. Separation: vs overdrive 0xff4dd8 (313 deg / luma ~125) dhue 29.3 deg + dluma ~44 + cross emblem vs hex-prism + '+' vs 'O' badges differ; documented, acceptable - the rose hue zone is squeezed between bomb 0 deg and overdrive 313 deg, no hue satisfies >= 30 deg from both, luma/sat carry the separation (phase-vs-magnet dhue 12 deg shipped precedent).
Emblem: procedural plus/cross - ONE extruded cross shape (THREE.Shape 12-vert plus outline, ExtrudeGeometry ~0.12 deep, same idiom as the nova star), letter '+'.
Audio: repairChime {sine, f0 523, f1 784, dur 0.30, gain 0.20, min 0.10} - rising C5->G5 heal motif (under bomb 0.55 / novaBurst 0.40).
No shake/flash rungs (verified: no shakeTable/flashTable pins need re-pin). No dedicated FX branch - the L1313 generic pickup sparkle covers it via the new palette.pickup.repair hex.
~8 seeded tests (dropTable + lives/game style): config pin (dur 0 / points 250 / fw 8 / ww 7 / color 0xff8fb0 / NOT in TIMED, hasOwnProperty timeLeft absent), pre-gate w1-7 never roll (5 waves x 3000) + base types still roll, post-gate share 7/125 @w8 over 20k draws (+-0.01), heal branch (count<max -> count+1, no score), bonus branch (count==max -> scoreKeeper.bonus(250), count unchanged), one-shot via step (no timer, no second effect), determinism (same seed equal, diff seed unequal).

## P2 (I807): ST-735 MIRROR - timed rim reflection

config: `types.mirror = { dur: 10, bounces: 1 }`; `firstWave.mirror = 15`; `waveWeights.mirror = 6`. IN TIMED (chip + drain bar via the PU_STYLE entry).
powerups.js: POWERUP_TYPES += mirror (LAST), TIMED += mirror, timeLeft.mirror: 0 in BOTH ctor + clear().
weapons.js: _spawn bounces: 0; step() 4th param mirror = {bounces, radius} | null; rim reflect-once with the dot>0 guard (recon above). Deterministic, no RNG.
game.js L454: pass `this.powerups.active('mirror') ? { bounces: types.mirror.bounces, radius: cfg.arena.radius } : null` - bit-identical when inactive (null).
Color 0xdfe9ff pale steel, MEASURED luma 232.4, hue 221.3 deg, sat 12.5% - chosen OVER the recon candidate 0xcfeaff (206.3 deg) to sit beside nova 0x7d9dff (225.2 deg / sat 51% / luma 157.3) with a huge luma+sat gap instead of wedging between slowmo 0x9fe8ff (194.4 deg) and shield 0x53d8ff (193.6 deg); the phase-vs-magnet precedent (dhue 12 deg shipped) justifies.
Emblem: procedural double-arc (two offset arcs in ONE geometry), letter 'K'.
Audio: mirrorOn {triangle, f0 1100, f1 550, dur 0.25, gain 0.14, min 0.10} - a descending glass tick (the reflection announcing itself). main.js L1206 ternary: mirror -> 'mirrorOn'.
HUD: PU_STYLE.mirror chip 'K' #dfe9ff + drain bar (auto via the chip builder).
~7 seeded tests: config pin (dur 10 / bounces 1 / fw 15 / ww 6 / color 0xdfe9ff / in TIMED), pre-gate w1-14 never roll (5 waves x 3000) + base types still roll, post-gate share 6/143 @w15 over 20k draws (+-0.01), reflect-once (bullet at the rim: reflects, bounces === 1, velocity mirrored, second rim contact does NOT re-reflect), inward-outside guard (bullet outside the rim moving inward is untouched, keeps its bounce), expiry at 10 s (step 10.1 s -> active false -> no reflect), mirror-off bit-identical (no 4th arg / null -> positions and velocities equal across N steps), no-RNG determinism.

## NOT doing (ponytail):

No new GLB, no texture, no post-FX pass, no new draw calls beyond the two pooled pickup emblems, no config.weights change (7-key base table untouched - extend via firstWave/waveWeights only), no shake/flash rungs, no dedicated FX branches, no ally/drone weapon interaction (mirror = player bullets only), no campaign/replay change (both ride the same powerup field - campaign-gated code untouched), no menu/setting changes, no i18n beyond the 2 hud.pu keys x3 locales, no E138 content.

## Pin / gate expectations (WITH MEASUREMENT at close)

Weight math (test-pin denominators): base 100 -> w4 +overcharge 10 -> w8 +drone 8 +repair 7 = 125 -> w10 +phase 6 = 131 -> w12 +nova 6 = 137 -> w15 +mirror 6 = 143.
Test re-pins, WITH MEASUREMENT (precedent I802/I803/I804):
- tests/overdrive.test.js L27: POWERUP_TYPES.length 11 -> 12 (I806) -> 13 (I807).
- tests/drone.test.js L27: length - 3 -> length - 4 (I806) -> length - 5 (I807).
- tests/dropTable.test.js L115 (nova order pin): length - 2 -> length - 3 (I806) -> length - 4 (I807).
- tests/dropTable.test.js L170 (phase order pin): length - 1 -> length - 2 (I806) -> length - 3 (I807).
- tests/dropTable.test.js L151 (nova share @w12): 6/130 -> 6/137 (I806; repair fw8 active at w12).
- tests/dropTable.test.js L192 (phase share @w10): 6/124 -> 6/131 (I806; repair fw8 active at w10).
- tests/audio.test.js L26-36 CUE_NAMES 38 -> 39 (I806 +repairChime) -> 40 (I807 +mirrorOn); L62 pins Object.keys(w).length === CUE_NAMES.length.
- shakeTable/flashTable: NO new rungs (repair has none; mirror has none) -> verified no re-pin needed.
Close gate (G137.0, I808): kit cloned from .evidence/I804/ (6 markers: causal483 368 B / causal495 2,673 B / playframe483 6,523 B / playframe491 6,442 B / pwa491 919 B / fleet628 1,234 B), sweep band 80800 (30 fresh seeds = MEASUREMENT ONLY; tuning program ended E110). EXPECT 6/6 EXACT zero re-pins: repair fw8 / mirror fw15 can never fall on the causal w2-dead pilots or the frozen w1 playframes (zero-weight pre-gate), and fleet628 is unchanged (E137 lands 0 GLB). If any marker moves -> C1-restore WITH MEASUREMENT before proceeding (the E95-E105 lesson).
CLOSE FLOOR E137 = 7,897,600 - final dist; code-only growth expected ~5-10 KB total -> floor expected >> 102,400 B, cut ladder not invoked.

## Iter layout

I805 OPEN (docs-only: this file + log lines) -> I806 P1 SHIP Repair -> I807 P2 SHIP Mirror -> I808 G137.0 CLOSE.
