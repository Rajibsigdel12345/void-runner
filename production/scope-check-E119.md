# Scope check + open record - E119 (G119.0: Atmosphere & Obstacles)

## Summary (Epic definition, opened I736, FROZEN)
E119 = improvement-void-runner-more-content.md Phase 6 (P2: "Give stages
or runs distinct visual identities, introducing environmental mechanics
only when they create useful gameplay decisions") + the user-stated
priority (atmosphere + obstacles). E117 gave the late run two visual
registers (band 0 Nebula Drift violet, band 1 Debris Sea ember;
arenaBands + nebulaDust) and E118 gave the waves a composition identity -
but the arena itself is still an empty bowl in every wave. E119 adds (a)
the Drifting Wreck - a large, slow, drifting station hull that crosses
the arena (the plan's "Ruined Station" + "Debris Field" candidates fused):
a physical thing to fly around that absorbs your bullets; (b) the
Gravitational Rift - a repulsion zone, the counter-verb to the wave-8
vortex pull (the plan's "Gravitational Rift" candidate); (c) a band-1
ember haze pass so the Debris Sea's register is actually felt.

ONE new GLB (the wreck; I609 meshopt-encoded before landing + glbtris608 +
per-asset pins WITH MEASUREMENT + luma gate - the I713-I725 chain, all
precedent). ZERO new enemies (roster FROZEN). ZERO new SFX (house rule).
Endless-only (campaign + replay stay NEUTRAL via the game.js L1692-1695
guard). Waves 1-15 bit-identical (NEUTRAL: wreck debuts w16, rift w20).
The 10-lever tuning set FROZEN untouched (E110 final state; sweeps are
MEASUREMENT ONLY).

Ponytail win: the ship-hit pipeline (life + knockback 7 + invuln 1.8 s),
the vortex hazard skeleton (telegraph + timed field + minDistFromShip +
no-RNG-in-step), the nebulaDust render-only shell, and the whole asset
chain (Blender headless bmesh -> I609 encode -> probe pins -> luma gate)
all already exist. E119 = one obstacle class + one field config block +
one render tweak. No new system shape.

## Phases
- I736 / ST-688 (this round): open + scope check (docs-only; this doc
  FROZEN).
- I737 / ST-689: Drifting Wreck (Blender headless bmesh -> 3-node GLB ->
  I609 encode -> glbtris608 + per-asset pins -> luma gate ->
  src/core/wreck.js WreckField + render + config + game.js wiring +
  strings toast; CEILING re-pin 7,400,000 -> 7,600,000 WITH
  MEASUREMENT fires at this landing).
- I738 / ST-690: Gravitational Rift (cfg.rift + core field + render +
  game.js wiring; pure code).
- I739 / ST-691: band-1 ember haze (nebulaDust render-only).
- I740 / ST-692: G119.0 close (kit cloned from .evidence/I735/; 6/6 gate;
  30-seed sweep band 73700 MEASUREMENT ONLY; CLOSE FLOOR E119 re-measure
  vs the new close target 7,497,600).

Each phase = ONE atomic commit + push (house pattern).

## Data (source-verified, disk-confirmed at I736)
- dist 7,271,188 B / 225 files (HEAD 6356f3d / I735, byte-identical);
  close target 7,297,600; headroom 26,412 B.
- game.js L1675-1677 spawnPulseForWave gate: wave < firstWave or
  wave % boss.everyWave -> return BEFORE any RNG draw - the exact pattern
  the WreckField spawner and the rift spawner mirror.
- game.js L1692-1695 _encounterForWave: mode !== 'endless' || replayMode
  -> null - the endless-only guard the new spawners mirror.
- Boss rotation game.js L704-709: variant = bossSpawnCount % 5 (0
  Monolith / 1 Splicer / 2 Wraith / 3 Brood / 4 Singularity) - wave 15
  (the 3rd boss) = variant 2 Wraith, so wave 16 is a clean non-boss
  debut for the wreck.
- Ship config (config.js L126-134, disk-verified): accel 26, maxSpeed
  14, radius 0.9, invulnTime 1.8, knockback 7, lives 3 - the wreck
  collision reuses the existing ship-hit pipeline (lose 1 life +
  knockback 7 + invuln 1.8 s); no new damage model.
- arena.radius = 26 (config.js, disk-verified) - the wreck entry at r 27
  is just outside the play boundary; its inner edge (27 - 3.2 = 23.8)
  already overlaps the arena at spawn, so the spawn reads as "it has
  already drifted in".
- Vortex precedent (config.js L1013-1026): firstWave 8, intervalMin 12 /
  intervalMax 20 seeded, telegraph 1.0, duration 4.5, radius 11,
  pullRocks 1.6, pullShip 2.4 (~9% of accel), minDistFromShip 6 - the
  rift is the repulsion answer to this pull field (distinct verb,
  distinct color/shape).
- arenaBands (config.js L1644+): firstWave 10, dustSeed 24801, dust
  {count 96, rMin 45 rMax 95, yMin -8 yMax 20, spin 0.02, parallax 0.12,
  size 2.2}; bands: to 19 'Nebula Drift' 0x8a7dff / to Infinity 'Debris
  Sea' 0xffb457. src/render/nebulaDust.js (3,755 B, render-only, ONE
  additive THREE.Points shell; 0 draw calls at rest / MENU / band 0;
  I730 delta-exactly-1 invariant).
- Asset kit precedent (.evidence/I725/, disk-verified):
  build_singularity.py (16,339 B; Blender 5.2.3 headless bmesh:
  box/pyramid/torus/ring-loft primitives, per-node tri aim, cleanup +
  triangulate + bevel, export_yup=True) + encode725.cjs (6,350 B; I609:
  INDICES mode only for index views, byteStride on ALL views, double-
  encode determinism check) + probe725.cjs (4,888 B; per-prim tris +
  facet percentiles) + nodetris.cjs (488 B; read-only tris probe) +
  luma_sing725.mjs / luma_singfinal.json (luma gate) + glbsmoke725.mjs.
  singularity.glb 86,860 B pre-encode -> 67,536 B landed (I609). Blender
  5.2.3 is winget-installed on this machine (I725 shipped via the same
  route); the exact blender.exe path is resolved at ST-689 build time.
- Asset pins (tests/, disk-verified): assetPerf.test.js L51-54
  totalFilesKB 4629 / totalGeoKB 7676 / totalTris 213413, glbs.length 36
  assert, COLOR_0 withColor deepEqual (35 files; wreck.glb joins it if
  COLOR_0 is baked - the I713-I725 all-prim pattern is expected);
  assetGlbs.test.js per-asset test block (boss_brood L1359-1378 =
  template: nodes, per-node tris EXACT, extents, all-prim COLOR_0; the
  I716/I725 pattern: no BUDGETS-object key, per-prim pins in the
  dedicated block) + per-GLB cap; fleet628 gate marker 36/36 GLB /
  213,413 t / 75 meshes.
- Funnel (sweep735, MEASUREMENT, band 73400): 30/30 died, median death
  w10, deepest w15 261,152 pts / 739 kills, no run past w15. Wreck (w16+)
  and rift (w20+) sit ABOVE the median-death funnel - visible mostly to
  deep runs. Accepted: the wreck's slow drift-in from the rim IS its
  telegraph, and the plan asks environmental mechanics be introduced
  "only when they create useful gameplay decisions" - not before the
  base loop is learned.

## ST-689 (I737) - the Drifting Wreck
FROZEN design:
- Asset: assets/wreck.glb, a flat 3-node GLB: VR_Wreck_Hull (broken
  station ring + hub, ~2,400 t) / VR_Wreck_Debris (scattered slabs,
  ~600 t) / VR_Wreck_Core (damaged reactor, ~300 t) = ~3,000-3,300 t,
  ~60 KB encoded. Blender headless bmesh build adapted from
  .evidence/I725/build_singularity.py (proven template on this machine).
  I609 encode FIRST -> node .evidence/I608/glbtris608.cjs + per-asset
  pins WITH MEASUREMENT (probe725 pattern) -> luma gate (I725 pattern:
  AND-test vs sky/floor p50 + all 17 fleet targets; renderLumaGain
  freeze WITH MEASUREMENT).
- Pin re-pins (disk-verified current values): assetPerf.test.js
  totalFilesKB 4629 +wreckKB / totalGeoKB 7676 +wreckGeoKB / totalTris
  213413 +wreckTris / glbs 36 -> 37 / withColor 35 -> 36 (wreck bakes
  COLOR_0 per the I713-I725 pattern); assetGlbs.test.js new 'wreck.glb'
  test block (nodes, per-node tris EXACT, extents, all-prim COLOR_0);
  per-GLB cap <= 240,000 B holds (wreck ~60 KB); perFileKB 1,605 holds;
  perFileMats 5 holds (3 materials).
- Core: src/core/wreck.js WreckField (DOM-free, pure). One wreck at a
  time. Spawn: wave >= 16, never boss waves, only when no wreck is live,
  seeded cooldown 18-30 s between wrecks (draw at spawn only - mirror
  spawnPulseForWave: firstWave + boss check BEFORE any RNG draw; no RNG
  in step).
- Motion: a PURE path function pos(t) - no per-frame integration, no RNG
  in step. Entry at r 27 at a seeded angle, a chord across the arena, a
  perpendicular wobble amplitude <= 1.2 u, speed 2.3-2.7 u/s, spin
  0.1-0.3 rad/s, exit when |pos| > 30. Determinism: same (runSeed,
  spawnOrder) -> same wreck.
- Collision: ship (r 0.9) vs wreck (r ~3.2) -> the existing ship-hit
  pipeline: lose 1 life + knockback 7 + invuln 1.8 s. Player bullets are
  ABSORBED by the wreck (no new SFX - house rule; the wreck has no hp and
  cannot be destroyed; no killFeed entry - not a killable entity). Rocks
  and enemies pass through (documented tradeoff: the wreck is a ship
  hazard, not a full collision world).
- Render: GLB via assetLoader (procedural fallback); the wreck tint reads
  the band-1 ember accent so it sits in the Debris Sea register. A
  one-time teaching toast on first sighting reusing the E113 first-boss
  toast mechanism (strings en/zh/ja; 3 keys).
- Files: assets/wreck.glb, src/core/wreck.js, src/render/wreckMesh.js,
  src/core/config.js (cfg.wreck), src/core/game.js (spawn + resolve),
  src/render/assetLoader.js, src/main.js wiring, src/core/strings.js
  (toast only).
- Tests: tests/wreck.test.js (pure core: path determinism, firstWave /
  boss gate, cooldown, collision math ship r 0.9 / wreck r 3.2,
  no-RNG-in-step invariant - the I713-I725 test pattern) + the asset pin
  re-pins above.

## ST-690 (I738) - the Gravitational Rift
FROZEN design:
- Pure code (~2-4 KB minified), no GLB, no SFX.
- cfg.rift: firstWave 20 (the Debris Sea band, above the wreck debut),
  intervalMin 14 / intervalMax 22 (seeded roll between rifts), telegraph
  1.2 s (the ring grows + color-shifts BEFORE the push engages),
  duration 6.0 s, radius 9 (tighter than the vortex 11 - the rift pushes
  OUT), pushShip 3.2 u/s^2 outward (~12% of ship.accel 26 - counterable;
  slightly stronger than the vortex pull 2.4 because repulsion reads
  weaker than attraction at equal magnitude), pushRocks 0.8 u/s^2,
  minDistFromShip 5, one rift at a time.
- REPULSION, not attraction: the vortex (w8, pull IN) is the teach, the
  rift (w20, push OUT) is the counter-verb. Color/shape distinct from
  the vortex (check the vortex render file at impl; the rift reads
  hot/ember against the vortex's cold register, matching its band-1
  home).
- Core: a timed field (telegraph -> active -> done). The ship push
  applies while inside the radius and the field is active; rocks get
  pushRocks (no rock damping - the same boundedness argument as the
  vortex 4.5 s phase). No damage source (pressure hazard, always
  dodgeable - the plan's "telegraphed avoidable hazards" acceptance).
- Endless-only, w20+ (waves < 20 NEUTRAL). The rift may overlap a boss
  wave (the vortex precedent allows overlap; documented).
- Files: src/core/config.js (cfg.rift), src/core/game.js (field step +
  push), src/render/ (rift ring + disk glow; ~2 draw calls while active,
  0 at rest), tests/rift.test.js (timing, radius math, push magnitude,
  NEUTRAL below w20, determinism).

## ST-691 (I739) - band-1 ember haze
FROZEN design:
- Render-only, sim untouched, zero core files touched.
- The Debris Sea (band 1, w20+) gets an ember haze pass: nebulaDust
  count 96 -> ~140 and/or one extra inner additive Points shell (budget:
  +1 draw call max, active only in band 1).
- The I730 invariants hold: 0 draw calls at rest / MENU / band 0, the
  isolated dustSeed 24801 (no sim-stream draw), spin frozen under
  reduced motion, parallax 0.12 unchanged.
- Luma gate WITH MEASUREMENT (the haze must not push sky p50 out of the
  fleet AND-test band - the I713-I725 luma chain; a budgeted re-bake is
  NOT consumed - if the haze fails the gate, ST-691 falls back to
  count-only, no new shell).
- Files: src/render/nebulaDust.js, src/core/config.js (arenaBands.dust
  band-1 override or a haze block).

## ST-692 (I740) - G119.0 close
FROZEN design:
- Kit cloned from .evidence/I735/ (markers/ 6 .out: causal483 368 B /
  causal495 2,673 B [uv=3] / playframe483 6,523 B A 22/92,435 + P
  11/2,076 / playframe491 6,442 B B 52/200,808 / pwa491 919 B 11/11 /
  fleet628 1,057 B 36/36 GLB 213,413 t 75 meshes [-> 37/37 + wreck
  t/meshes, documented re-pin] / run_close735.cjs / glbsmoke735.mjs /
  sweep735.mjs).
- 6/6 gate; sweep FRESH band 73700 (30 seeds, DT 1/60, cap 36,000
  ticks) MEASUREMENT ONLY (the tuning program ENDED at E110 - data, not
  a gate).
- CLOSE FLOOR E119 re-measured vs the NEW close target 7,497,600
  (7,600,000 ceiling - 102,400) - projected ~150,000 B (expected, no
  documented-accept needed).

## Shared implementation constraints
- Core stays pure (no three, no DOM); wreck/rift render is render-only.
- All randomness through the seeded src/core/rng.js; spawn-time draws
  only; NO RNG in any step function (the I713-I725 invariant; the wreck
  pos(t) is a pure function).
- Endless-only: the new spawners mirror the game.js L1692-1695 mode
  !== 'endless' || replayMode guard. Campaign + replay stay NEUTRAL.
- Waves 1-15 bit-identical (wreck w16+, rift w20+).
- The 10-lever tuning set (E110 FROZEN) is untouched.
- No new SFX (house rule), no new enemies, no roster change.
- GLB discipline (ST-689): I609 encode FIRST -> glbtris608 + per-asset
  pins WITH MEASUREMENT -> luma gate -> then landing.

## Gate impact (PRE-REGISTERED)
- fleet628: DOCUMENTED RE-PIN WITH MEASUREMENT at G119.0 - 36/36 ->
  37/37 GLB, 213,413 -> ~216,700 t, 75 -> 78 meshes (wreck 3 nodes; the
  I713-I725 re-pin pattern).
- causal483 (13,350) / causal495 (uv=3): pilots die wave 2-3 -> EXACT
  expected (wreck w16+, rift w20+).
- playframe483 / playframe491 (A 22/92,435 + P 11/2,076 / B
  52/200,808): the wreck (w16+) and rift (w20+) DO change these runs ->
  DOCUMENTED RE-PIN WITH MEASUREMENT PRE-REGISTERED for both, with delta
  decomposition (waves 1-15 bit-identical argument + wreck pos(t) / rift
  timing locally re-derivable per seed).
- pwa491 (11/11): EXACT (static).

## Byte budget
- ST-689: wreck GLB ~60 KB + wreck.js / wreckMesh.js / config / strings
  ~10-15 KB source -> projected ~+65-75 KB minified+asset.
- ST-690 / ST-691: ~+2-5 KB minified.
- Projected dist ~7,341,000-7,350,000 > close target 7,297,600 (headroom
  26,412 B) -> the CEILING re-pin 7,400,000 -> 7,600,000 B WITH
  MEASUREMENT FIRES at the ST-689 GLB landing (pre-registered here,
  guaranteed by the projection). New close target 7,497,600 -> projected
  close floor ~150,000 B >= 102,400 B -> clean close expected, no
  documented-accept.
- perFileKB 1,605 / MAX_FILE_BYTES 1,890,000 / per-GLB cap 240,000 B all
  hold (wreck ~60 KB, 3 materials).

## Cut ladder (G119.0 only, if CLOSE FLOOR < 102,400 B)
- C1: wreck tri target down to ~2,000 t (hull-only, drop the debris
  node) - ~-20 KB.
- C2: rift deferred to E120 (self-contained: cfg.rift + field step +
  render) - or, if the wreck is the problem, wreck deferred and the rift
  kept (the rift is ~4 KB; the wreck is the ~65 KB).
- The cut ladder is not expected to be invoked at the projected
  ~150,000 B floor.

## C1 revert plan
- C1 = a one-file GLB swap (wreck v2 at ~2,000 t) + the asset-pin
  re-measure WITH MEASUREMENT - no core revert needed. If a full wreck
  revert were ever needed: the wreck.js / wreckMesh.js / config /
  game.js hunks revert (the game.js wiring is a spawner + resolve call,
  isolated like the I713-I725 enemy wiring).

## Scope fit / Recommendation
- Plan Phase 6 P2 is exactly this epic: "recognizable identities,
  meaningful but not overwhelming differences, telegraphed avoidable
  hazards, stable performance, controls unchanged." The wreck is the
  plan's "Ruined Station" + "Debris Field" candidates fused into one
  obstacle; the rift is the plan's "Gravitational Rift" candidate
  (repulsion, distinct from the vortex pull); the haze is the band-1
  visual identity close-out of E117.
- Waves 1-15 deliberately untouched (the teach-ladder + the E117/E118
  identity work owns them). The funnel data says deep runs are rare
  (median death w10) - accepted: the obstacles are the endgame's face,
  and their slow telegraph (the wreck's rim drift-in, the rift's 1.2 s
  grow) keeps them avoidable when they do appear.
- Deferred (documented, not scoped): weapons 2-3 (plan Phase 4), arcade
  modes (plan Phase 3), the plan's remaining Phase 6 candidates (Energy
  Storm / Deep Void identity) to E120+.
- RECOMMEND: proceed - the arena is the last unworked surface, the user
  named it a priority, and every building block (ship-hit pipeline,
  vortex field skeleton, nebulaDust shell, the I713-I725 asset chain)
  already exists.

## Risks
- Wreck + boss overlap: the wreck spawns only on non-boss waves but can
  be LIVE when the next boss spawns (transit ~22-26 s across the chord
  vs the 5-wave boss cadence). FROZEN: the wreck stays live through boss
  waves (it is environmental, not a wave entity). Documented cut if
  playtest disagrees: despawn the wreck on boss-wave start (one line).
- Wreck collision fairness: r 3.2 vs ship r 0.9; closing rate <= ~16.7
  u/s (ship 14 + wreck 2.7); the wreck's telegraph (the ~10 s visible
  drift-in from the r 27 rim) is far outside the reaction window; invuln
  1.8 s + knockback 7 keep a clipped hit from chaining.
- Rift push 3.2 u/s^2: applied as a force into the ship physics (damped
  by the existing damping 1.6), not a velocity set - always counterable
  by thrust (~12% of accel); bounded the way the vortex 4.5 s phase is
  bounded.
- The playframe A/B re-pins will be multi-wave diffs - decompose WITH
  MEASUREMENT at G119.0 (waves 1-15 bit-identical + wreck/rift locally
  re-derivable per seed, so the delta is attributable).
- Luma: the wreck is a large dark object - the I725 luma gate
  (sky/floor p50 AND-test vs all fleet targets) catches a wreck that
  muddies the palette; a budgeted re-bake is available, not consumed.
- Blender build: the I725 script is the proven template on this machine;
  the exact blender.exe path is resolved at build time (winget-installed
  5.2.3; I725 shipped via the same route).

## Next owner
- I737 / ST-689 (Drifting Wreck: locate blender.exe -> bmesh build from
  the I725 template -> 3-node GLB ~3,000-3,300 t -> I609 encode ->
  glbtris608 + per-asset pins WITH MEASUREMENT -> luma gate ->
  WreckField + render + config + game.js wiring + strings toast; CEILING
  re-pin 7,400,000 -> 7,600,000 B WITH MEASUREMENT fires at this
  landing). ONE atomic commit + push.