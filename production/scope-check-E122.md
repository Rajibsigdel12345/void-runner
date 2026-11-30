# Scope check + open record - E122 (G122.0: Energy Storm + Ruined Station)

## Summary (Epic definition, opened I752, FROZEN)
E122 = content plan Phase 6 completion (Arena and environmental variety, P2) - the last
unfinished plan phase. improvement-void-runner-more-content.md section 8 lists six candidate
environments. Auditing the list against what is real:
- Deep Void - baseline arena. SHIPS (ST-001).
- Nebula - SHIPS (E117, I728/I730): arena band 0 "Nebula Drift" w10-19 (violet register) +
  render-only nebula dust shell (dustSeed 24801, 140 sprites + I739 inner ember haze 48).
- Debris Field - SHIPS (E117 band 1 "Debris Sea" w20+ ember register + I729 belt deepening;
  E119 I737 wreck: collidable drifting station wreck, wave 16+, one at a time).
- Gravitational Rift - SHIPS (E119, I738): telegraphed outward repulsion field, w20+,
  pressure hazard (no damage).
- Energy Storm - GAP. This epic.
- Ruined Station - GAP. This epic.

E122 ships the two genuine gaps, both late-band so the early run is untouched:
- Energy Storm (ST-705, I753): periodic telegraphed lightning-strike hazard, w24+, endless-only.
  A DAMAGE hazard (one life per strike) - the counter-verb to the rift (pressure, no damage)
  and to the vortex (w8 pull, no damage).
- Ruined Station (ST-706, I754): a large derelict station, render-only band-1 (w20+ "Debris
  Sea") identity anchor placed just outside the arena rim. Asset-STORE-FIRST per user
  directive (Kenney CC0 / itch.io before any Blender build).
- G122.0 close (ST-707, I755).

Phase 8 design requirements met: hazards telegraphed + avoidable (1.3 s ring, 8 u
minDistFromShip, one strike = one life); readability preserved (station is render-only,
outside the rim; the wreck keeps the obstacle role); sim/render separated (storm.js pure
core; station render-only); geometry profiled (tri budget + assetPerf pins WITH MEASUREMENT).

## Phases
- I752 (ST-704) - OPEN: this file + 7-doc bookkeeping. docs-only.
- I753 (ST-705) - Energy Storm: telegraphed strike hazard, w24+.
- I754 (ST-706) - Ruined Station: band-1 render-only identity GLB (asset-store-first).
- I755 (ST-707) - G122.0 CLOSE: clone kit from .evidence/I751/ -> run_close755.cjs +
  sweep755.mjs band 75500, 30 seeds, MEASUREMENT ONLY (tuning ended E110). CLOSEGATE755 6/6
  (fleet628 documented re-pin PRE-REGISTERED; other 5 EXACT). CLOSE FLOOR vs the close
  target (7,697,600 if the pre-registered ceiling re-pin fires, else 7,497,600). ONE commit + push.

## Data (source-verified, disk-confirmed at I752)
- dist 7,374,756 B / 231 files; CEILING 7,600,000 B; close target 7,497,600 B;
  CLOSE FLOOR E121 122,844 B. npm test 1,497/1,497. HEAD 2e12dbe.
- Fleet pins: 37/37 GLB / 216,809 t / 78 meshes (fleet628, 1,417 B). assetPerf: totalFilesKB
  4698 / totalGeoKB 7762 / totalTris 216,809 / perFileKB 1,605 / MAX_FILE_BYTES 1,658,000.
- src/core/rift.js (133 lines) = the storm template: constructor calls rearm() [1 rng draw];
  eligible(wave); step(dt, ctx) -> {push, events}; spawn(ctx) disk-clamped [R = arena.radius
  - radius - 4] + minDistFromShip (bounded 10 tries, 2 rng draws/try); reset(); activateAt(x,y)
  test hook. No RNG in step outside spawn/rearm (both gated by eligibility for the first spawn).
- game.js: L36 import RiftField / L83 this.rift = new RiftField(rng, cfg) [SHARED run rng] /
  L273-284 step + push application (maxSpeed clamp before ship.step) / L2556 reset (FULL reset
  only, NOT the checkpoint path). Ship-damage flow L1409-1421 (resolveShipWarden):
  isInvulnerable/lives guard -> shipDamage() -> scoreKeeper.onDamage() -> emit('hit',
  {pos, knock, lives, source}) -> ship.damage(knock) -> _onLivesZero().
- main.js: L41-42 FX imports / L437-438 createVortexFx+createRiftFx / L501 SFX_CUES
  (vortexTelegraph / vortexStart exist; storm reuses both) / L720/723/752/879/1357 the 5
  vortexFx.hide()+riftFx.hide() reset sites / L1291-1292 hazard particle bursts /
  L1316-1321 FX event chain (onTelegraph/onStart/onEnd) / L1525-1526 PLAYING-gated FX updates.
- config.js: arena.radius 26; rift (L1113: firstWave 20 / interval 14-22 / telegraph 1.2 /
  duration 6.0 / radius 9 / minDistFromShip 5); wreck (L1043: firstWave 16 / maxConcurrent 1);
  arenaBands (L1754: firstWave 10; band 0 'Nebula Drift' to w19 violet / band 1 'Debris Sea'
  to Infinity ember accent 0xffb457).
- Pin-safety mechanism (RESOLVED at I752, disk-verified): the shared run rng is what game.js
  passes to every field constructor, BUT main.js calls world.reseed(seed) AFTER World
  construction on EVERY path - live begin L687 / restart L704 / daily L703 / replay L715 -
  which erases all constructor-time draws. Empirical: the causal483 marker (368 B, score
  13,350) is byte-identical across 7 consecutive closes (I711 -> I751), including E115
  (Batter/Aegis/Pulse constructors) and E119 (Wreck + Rift constructors). Step-time draws
  only occur at wave >= firstWave - above every pin window (I130).

## ST-705 (I753) - Energy Storm  [FROZEN]
A periodic telegraphed lightning strike: a cold blue-white discharge that marks a small disk,
then strikes once. One life per strike; always dodgeable.
- config: storm { firstWave: 24, intervalMin: 12, intervalMax: 20, telegraph: 1.3,
  strikeDur: 0.5, radius: 2.4, minDistFromShip: 8 }.
  W24 is a valid non-boss debut (24 % boss.everyWave 5 = 4 - wreck debut pattern).
- NEW src/core/storm.js StormField (DOM-free, three-free; 1:1 structural mirror of RiftField):
  - constructor(rng, cfg) + rearm() - 1 rng draw at construction (safe: erased by the
    post-construction reseed, see Data).
  - idle (seeded 12-20 s band) -> spawn(ctx): 2 rng draws (angle + distance), disk fully
    inside the arena [R = arena.radius - radius - 4], center >= minDistFromShip from the
    ship, bounded re-roll < 10 tries -> telegraph (1.3 s, event stormTelegraph) -> strike
    (0.5 s, event stormStart) -> idle (event stormEnd, rearm).
  - Strike damage: while the strike phase is active and the ship is inside the radius and the
    strike has not yet hit, step() reports hit = {x, y} EXACTLY ONCE (the field consumes the
    hit at report time; the 2 s post-hit invuln window (>> 0.5 s strike) makes consume-on-
    report and consume-on-apply indistinguishable - documented).
  - step(dt, ctx) -> {hit, events}; ctx = {wave, shipPos}; no rocks (the storm does not push
    rocks - it is a damage event, not a field force; documented).
  - reset(); strikeAt(x, y) test/SMOKE hook (activateAt mirror: forces the strike phase at a
    point, skips scheduling).
- game.js (4 points, rift mirror): import / this.storm = new StormField(rng, cfg) after the
  rift line / step + event drain (L273-274 pattern) / on hit: the resolveShipWarden damage
  flow with knock FROM the strike center and source 'storm' / this.storm.reset() at L2556
  (FULL reset only).
- Render NEW src/render/stormFx.js (riftFx.js mirror): telegraph = a growing disk ring on the
  arena plane at the target, electric blue-white 0xbfe3ff (deliberately COLD against the
  band-1 ember identity - the storm reads as a discharge, the rift as heat); strike = a
  jagged 3D line from y ~ 14 down to the target (6 segments, render-LOCAL LCG jitter -
  render-layer non-determinism is acceptable; the sim stays deterministic; additive material,
  ~0.3 s flash decay). Hidden at rest -> 0 draw calls; ~2 draw calls active. PLAYING-gated
  update; hide() at all 5 reset sites (next to riftFx.hide()); motion-gated (reduced motion:
  static ring + straight line, no flicker).
- SFX: REUSE only (house rule): SFX_CUES += stormTelegraph: 'vortexTelegraph',
  stormStart: 'vortexStart'. NO new SFX.
- No strings (no toast - the rift precedent; documented decision).
- Tests NEW tests/storm.test.js (~14, fixed seed): below-gate no-op (no step-time draws,
  stream position check vs a control RNG); idle -> telegraph -> strike -> idle transitions;
  exactly-one-hit-per-strike; hit consumed (second step reports null); arena clamp +
  minDistFromShip; rearm interval band; reset; event order (telegraph before start before
  end); strikeAt hook; campaign/replay neutral (structural: endless-only gate in game.js).
- ~+10-14 KB total (storm.js ~2 KB + stormFx.js ~2.5 KB + wiring ~1 KB + tests ~2.5 KB).

## ST-706 (I754) - Ruined Station  [FROZEN]
A large derelict station as the band-1 (w20+ "Debris Sea") identity anchor. RENDER-ONLY:
no collision - the obstacle role is already owned by the wreck (ST-689); a second large
collider would double the dodge-reading load and the plan's "obstacles integrated into the
arena" is already satisfied (documented decision).
- Asset-store-FIRST (user directive): Kenney "Space Station" (CC0, kenney.nl direct download)
  is the first candidate; itch.io CC0 station packs are the fallback; a Blender MCP build is
  the documented last resort only if no store asset fits.
- Adaptation: node names VR_Station_*; decimate to <= ~7,500 tris (at ~21 B/tri ->
  <= ~157 KB post-encode; file cap MAX_FILE_BYTES 1,658,000 is trivially respected);
  tint to the band-1 ember palette (dark-iron body + ember accent, wreck palette family
  0x8a6a48/0x2a2420/0xffb457), renderLumaGain FROZEN WITH MEASUREMENT (luma audit vs the
  18+ fleet targets, E57 rule-1 AND-test; the I737 wreck precedent: gain 0.57 passed);
  I609 meshopt encode (.evidence/I609/encode609.cjs pattern: INDICES mode, byteStride on ALL
  views, logical main bufferView fields, double-encode determinism check) + glbtris608.cjs
  + per-asset pin WITH MEASUREMENT.
- main.js: assetLoader entry ('station'); band hook - visible in band 1 ONLY (endless w20+),
  hidden at band 0 / MENU / PAUSED / rest -> 0 draw-call delta at rest (GLBSMOKE atomic
  renderer.info delta pattern); placement just outside the arena rim (r ~ 38-46, i.e.
  arena.radius 26 + 12..20), y skimming below the arena plane, slow spin 0.02 rad/s
  (frozen under reduced motion).
- fleet628 DOCUMENTED RE-PIN WITH MEASUREMENT (PRE-REGISTERED here): 37/37 -> 38/38 GLB,
  216,809 + station tris, 78 + n meshes.
- assetPerf RE-PINS WITH MEASUREMENT: totalFilesKB / totalGeoKB / totalTris / withColor list
  (only if COLOR_0 lands) / perFileKB 1,605 (station << cap) / MAX_FILE_BYTES unchanged.
- CEILING RE-PIN PRE-REGISTERED (E115 pattern): 7,600,000 -> 7,800,000 WITH MEASUREMENT at
  the first GLB landing (I754) IF the running dist > 7,497,600 (the old close target).
  New close target 7,697,600 B. (Expected to fire: station ~150-170 KB over the I753 tree.)
- ~+150-175 KB (GLB) + ~3-5 KB code.

## Documented cuts
- No campaign bands (Phase 6 is endless-arena identity; the campaign has its own 5-zone
  identity system, E64/E75).
- No new SFX (house rule; the storm reuses the vortex cues).
- No station collision (the wreck owns the obstacle role).
- No storm in campaign / boss-rush / replay (endless-only; same NEUTRAL rule as wreck/rift).
- Chain Lightning / Beam weapons (Phase 4) + Phase Shift power-up (Phase 5) remain DEFERRED
  E123+ candidates - not reopened here.

## Shared implementation constraints
- Core stays DOM-free + three-free; tunables in config.js; all randomness in rng.js.
- Pin safety: the storm's w24+ gate and the station's w20+ band hook both sit above every
  pin window (causal483 dies W2; causal495 early window; playframe483 A = MENU + P early;
  playframe491 B ~ w1). Constructor-time draws are erased by the post-construction reseed
  (main.js L687/L703-704/L715). I130.
- The 10-lever pacing set is FROZEN (E110) - E122 does not touch pacing.
- Every GLB lands via the I609 encode pattern; the per-asset test pins re-run WITH MEASUREMENT.

## Gate impact (PRE-REGISTERED)
Expected per pin:
- causal483 (pilot dies W2, 13,350) - wave 2 < wave 20 < wave 24 -> bit-identical.
- causal495 (uv=3, 2,673) - early window, below both gates -> bit-identical.
- playframe483 A (MENU window, 92,435) + P (11/2,076) - no gameplay -> bit-identical.
- playframe491 B (~wave 1, reseed 71201) - wave 1 < 20 < 24 -> bit-identical.
- pwa491 (11/11 static) - DOM -> bit-identical.
- fleet628 (37/37 GLB / 216,809 t / 78 meshes) - +1 GLB -> DOCUMENTED RE-PIN WITH
  MEASUREMENT (pre-registered in ST-706).
Any OTHER pin moving is a C1 revert, NOT a re-pin.

## Byte budget
- I753: ~+10-14 KB.
- I754: ~+150-175 KB (GLB) + ~3-5 KB code.
- Projected close dist ~7,535,000-7,565,000 B -> the pre-registered ceiling re-pin to
  7,800,000 B fires at the I754 landing (running > 7,497,600); new close target 7,697,600;
  projected CLOSE FLOOR ~130-160 KB >= 102,400 -> cut ladder NOT expected to be invoked.
- B0/B1 re-verify per story (line-ending drift guard).

## Cut ladder (G122.0 only, if CLOSE FLOOR < 102,400 B)
- C1 - decimate the station to <= 4,000 tris (~-75 KB).
- C2 - storm: drop the telegraph ring mesh, keep the strike line only (~-1.5 KB).
- C3 - drop the Ruined Station entirely (git revert I754; render-only, zero sim impact).

## C1 revert plan
Each story = ONE atomic commit; C1 revert = git revert of that commit.
- I753 storm: storm.js + stormFx.js + game/main wiring + tests - self-contained.
- I754 station: GLB + loader entry + band hook + pin re-pins - self-contained.

## Scope fit / Recommendation
Plan section 8 acceptance criteria are met: recognizable identities (cold blue-white
discharge vs the rift's ember push; the station anchors the Debris Sea), gradual
introduction (both late-band: w20+ band / w24+ hazard), telegraphed + avoidable hazards
(1.3 s telegraph, 8 u clearance, one strike = one life, the strike circle is ~3.4x the
ship radius - dodgeable), performance stable (storm 0-2 draw calls, 0 at rest; station 1
static draw call, band-gated, 0 at rest), sim/render separated. RECOMMEND proceed.

## Risks
- Kenney "Space Station" availability/style unverified -> verify at I754 (kenney.nl direct
  download); documented fallbacks (itch.io CC0 -> Blender MCP last resort).
- Station tri budget -> decimate to <= ~7,500 t; the per-asset pin keeps it honest.
- The station tint must clear the fleet luma AND-test (I737 precedent); the storm
  blue-white 0xbfe3ff must clear the same AND-test at the SMOKE luma probe (band 1 frame,
  strike active on/off delta).
- The storm's w24+ debut will rarely be reached by auto-pilot sweeps (median w10 death) ->
  acceptance = unit tests + SMOKE forced strike via strikeAt(); the sweep is MEASUREMENT
  ONLY (the E119 wreck/rift precedent: "no run reached w16+, so no sightings in-band
  (REPORTED ONLY)").
- The ceiling re-pin is expected to fire (running > 7,497,600) - pre-registered above; the
  close target moves to 7,697,600.
- Line-ending drift -> B0/B1 per story.

## Next owner
I753/ST-705 (Energy Storm) first. ONE atomic commit + push per story.
