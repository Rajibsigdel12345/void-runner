# Scope check + open record - E117 (G117.0: arena atmosphere + obstacle deepening)

## Summary (Epic definition, opened I727, FROZEN)
E117 = the arena-variety front slice of improvement-void-runner-more-content.md
Phase 6 (section 8, P2: 'distinct visual identities ... environmental
mechanics only when they create useful gameplay decisions') combined with the
obstacle deepening the user elevated to the front of the queue: late-game
endless runs (wave 10+, where the funnel actually lives - sweep725 median
death wave 10, deepest w15) are visually flat (identity arena tint, one
5-rock cap belt, bare starfield). E117 gives the endless arena two
recognizable late-run identities (Nebula Drift w10-19 / Debris Sea w20+) and
deepens the existing obstacle class (the indestructible asteroid belt,
ST-138/139) instead of inventing a new one.

ALL PROCEDURAL. ZERO new GLB (no ceiling pressure beyond code bytes),
ZERO new SFX (house rule), endless-only gates, waves 1-9 bit-identical
(null-theme no-op idiom), the 10-lever tuning set FROZEN untouched (E110
final state: P2 6.0 / P3 2.6 / Q1 0.7 / R1 3.0 / S1 0.67 / G1 5.0 / K1 6.0 /
T1b 18 / K1b 0.9, enrage 9), campaign path untouched (zoneEnter stays
campaign-gated), no new environment mechanic (no visibility fog, no gravity
fields - deferred per Phase 6 'gradually' requirement).

Ponytail win: the campaign zone-identity machinery (ST-455:
src/core/zonePalette.js + src/render/zoneTheme.js) is already wired in
main.js and idle in endless - E117 re-targets the same crossfade driver from
wave bands instead of zones. No new render pipeline, no new paint pass
besides one optional Points layer.

## Phases
- I727 / ST-679 (this round): open + scope check (docs-only; this doc
  FROZEN).
- I728 / ST-680: endless wave-band atmosphere palettes (src/core/arenaBand.js
  + cfg.arenaBands + the main.js 'wave' hook).
- I729 / ST-681: late-wave belt deepening + wreckage cluster
  (cfg.belt.lateMax/cluster + game.js spawnBeltForWave + asteroidRenderer
  pool cap).
- I730 / ST-682: nebula dust layer (src/render/nebulaDust.js + zoneTheme
  painter wiring; render-only).
- I731 / ST-683: G117.0 close (fresh kit cloned from .evidence/I726/; 6/6
  gate; 30-seed sweep band 73000 MEASUREMENT ONLY; CLOSE FLOOR E117
  re-measure).

Each phase = ONE atomic commit + push (house pattern).

## Data (source-verified, disk-confirmed at I727)
- main.js: L1139 'wave' event -> banner.showWave(e.data.n, e.data.mod,
  e.data.endless) [game.js L269 emits 'wave' UNCONDITIONALLY on wave start -
  it fires during REPLAY too (replayMode L160 on the same World), so the
  band gate must include !world.replayMode, mirroring the encounter.js
  NEUTRAL guard at game.js L1673]; L1158 'themeSwap' (campaign stage tint,
  applyTheme) / L1159 'zoneEnter' (campaign-gated
  zoneTheme.setTarget(zoneThemeFor(...), motionOff) - the template for the
  new endless branch); L226 themeDome (320 u); L231-240 applyTheme
  (zoneTheme.cancel() = immediate identity - run start / menu / stage wins);
  L259 vista; L261-279 createZoneTheme(paint, blendDur, bases, setStars):
  painter writes themeDome opacity/visible/color + grid + floorDisc +
  arenaRing.tickMesh() accent + vista tint, bases {sky 0x000000, grid
  0xffffff, floor 0xffffff, accent 0xdfe9ff}, setStars = discrete star
  tint (3 uniform layers); L1468 zoneTheme.update(dt, motionOff)
  (motionOff L472); L456 replayView / L459 runSeed.
- src/core/zonePalette.js (64 lines, pure): zoneThemeFor(paletteId,
  palettes) -> sanitized 5-channel theme {sky,stars,grid,floor,accent} or
  null (null/unknown/empty = identity, E60); themeState L46 (opacity =
  DOME_OPACITY 0.6 at L27, else 0); blendState; lerpHex.
- src/render/zoneTheme.js (38 lines): createZoneTheme(paint, blendDur,
  bases, setStars) -> {setTarget(theme, snap), update(dt, rm) [idle = zero
  work at t>=1], cancel() = setTarget(null,true), state()}.
- src/core/config.js: L486-494 belt {fromWave 8, max 5, size 'M', speed
  [0.5, 1.1]} (ST-138 comment: indestructible, never splits, bomb-proof,
  survives ship contact); L1613 zoneTheme {blendDur: 2.5}; L1319
  starfield {seed 1337}; L1503 campaign 'Debris Field' zone (waves 6-10,
  teal) - NAME COLLISION NOTE: the endless band-2 name is 'Debris Sea'
  (deliberately distinct, ember accent 0xffb457 vs the campaign zone's
  teal).
- src/core/game.js: L269 'wave' emit; L273 spawnBeltForWave call; L580-582
  belt bullet hit (bullet consumed, 'beltHit' emitted, no score/split);
  L602-618 ship contact (belt rock survives, full damage path); L624-635
  spawnBeltForWave body: wave < fromWave early return; n = belt count;
  n >= b.max early return; field.spawn(b.size, 1, null, {ship, min:10},
  false, null, 0, false, true) [shared this.rng]; ang = rng.next()*2pi + sp
  = rng.range(speed[0], speed[1]) -> drift vel. L1673 encounter NEUTRAL
  guard mode != endless || replayMode (the template for the band gate).
- src/render/asteroidRenderer.js: L27 pool cap
  CONFIG.asteroid.maxConcurrent + CONFIG.belt.max (ST-139 - MUST grow with
  the late cap); L46 matBelt (0x2a313d metalness 0.9, emissive 0x2f6fd0);
  L119 belt emissive hum 0.4..0.85; L126 material priority belt > golden >
  straggler > normal.
- src/render/starfield.js: L57 makeGlowTexture (soft radial CanvasTexture -
  currently NOT exported; ST-682 exports it, one-word change, behavior
  unchanged).
- SFX: main.js L477 SFX_CUES (beltHit -> 'shieldHit' steel clink, reused;
  no new SFX this epic).
- Headroom: dist 7,265,179 B / 222 files (I726 close = current HEAD
  5a5fba3); ceiling 7,400,000 B; close target 7,297,600 B; headroom to
  close target = 32,421 B.

## ST-680 (I728) - endless wave-band atmosphere palettes
Distinct late-run arena identities on the EXISTING zone-theme crossfade
driver. Player-facing: the arena visibly shifts register at wave 10 and
wave 20 - the late funnel (where everyone dies) stops looking like the
early waves.
FROZEN design:
- src/core/arenaBand.js NEW (pure core, DOM-free):
  bandThemeForWave(wave, cfg) -> null when cfg.arenaBands is absent or wave
  < cfg.arenaBands.firstWave (no-alloc NEUTRAL idiom); otherwise the
  covering band's palette via zoneThemeFor('band'+(i+1),
  {['band'+(i+1)]: band.palette}) - sanitization reused, NOT
  re-implemented. Band i covers (bands[i-1].to, bands[i].to]; a wave beyond
  the last 'to' takes the last band.
- config.js NEW block arenaBands: { firstWave: 10, bands: [
  { to: 19, name: 'Nebula Drift',
    palette: { sky: 0x070a14, stars: 0xcfe0ff, floor: 0x2a2438,
               grid: 0x1a1830, accent: 0x8a7dff } },   // violet
  { to: Infinity, name: 'Debris Sea',
    palette: { sky: 0x0a0705, stars: 0xffd8b0, floor: 0x33241a,
               grid: 0x241812, accent: 0xffb457 } } ] } // ember
  (5 channels only - zone-theme shape; no 6th channel added to
  zonePalette.js; accents deliberately distinct from the campaign
  drift-2/3/4 accents).
- main.js: inside the existing 'wave' event branch (L1139), after the
  banner line: if (world.mode === 'endless' && !world.replayMode)
  zoneTheme.setTarget(bandThemeForWave(e.data.n, CONFIG), motionOff);
  (+ one import).
- NO banner sub-line, NO strings, NO SFX (ponytail: the tint shift is the
  signal; a band-name banner is a deferred nicety).
Tests (tests/arenaBand.test.js NEW, ~8): null when cfg.arenaBands absent;
null for wave < firstWave (w9); band-1 at w10 and w19; band-2 at w20 and
w100; sanitized 0..0xffffff ints, 5 channels exactly; determinism
deep-equal across calls; unknown wave shape never throws.
Bit-identical argument: w1-9 -> null target = identity no-op (run start
already at identity via applyTheme cancel); causal483/495 pilot dies wave
2; replay guarded.

## ST-681 (I729) - late-wave belt deepening + wreckage cluster
The asteroid belt (ST-138) is the existing obstacle class: indestructible,
bomb-proof, damages the ship. E117 raises its late-game presence and adds
one recognizable landmark.
FROZEN design:
- config.js belt block EXTENDED (belt.max 5 untouched):
  lateMax: [ { wave: 20, max: 8 }, { wave: 30, max: 9 } ]  // on-screen cap
  cluster: { firstWave: 20, count: 3, spacing: 4.5, minShipDist: 10,
             driftScale: 0.25 }
- game.js spawnBeltForWave:
  cap = beltCapFor(wave) - inline table lookup over cfg.belt.lateMax
  (no rng, no alloc beyond a number; falls back to b.max when lateMax
  absent). The existing 'n >= b.max' early return becomes 'n >= cap'.
  NEW once-per-run wreckage cluster, BEFORE the per-wave add:
  if (cl && !this._beltClusterDone && wave >= cl.firstWave) {
    this._beltClusterDone = true;
    const a0 = this.rng.next() * Math.PI * 2;
    const rad = this.rng.range(12, 16);            // 2 draws total, always
    let ax = Math.cos(a0)*rad, ay = Math.sin(a0)*rad;
    // deterministic ship-avoidance (NO draw): flip to the far side
    if (dist(anchor, ship) < cl.minShipDist) { ax = -ax; ay = -ay; }
    for (i = 0; i < cl.count; i++) {
      if (n >= cap) break;
      const a = a0 + i * (Math.PI * 2 / cl.count); // even ring, no draws
      pos = anchor + polar(a, cl.spacing / 2);
      r = field.spawn(b.size, 1, null, {pos, min: 0}, false, null, 0, false, true);
      if (!r) break;
      const sp = this.rng.range(b.speed[0], b.speed[1]) * cl.driftScale; // 1 draw, only on success
      r.vel = v2(Math.cos(a)*sp, Math.sin(a)*sp);
      n++;
    }
  }
  At w20 in a fresh run n = 5 (the old cap) -> exactly 3 cluster rocks
  (n 5 -> 8 = cap), the per-wave add then skips (n >= cap). Total belt
  rocks never exceed the late cap (<= 9 at w30+).
- asteroidRenderer.js L27 pool cap: maxConcurrent + beltMax where
  beltMax = max(belt.max, ...belt.lateMax.map(t => t.max)) = 9.
Tests (tests/lateBelt.test.js NEW, ~8): beltCapFor table (w8/w19 -> 5,
w20/w29 -> 8, w30/w100 -> 9, lateMax absent -> 5); cluster exactly 3 on
the first eligible wave (fresh run n=5 -> n=8); exactly once per run
(second eligible wave adds 0 cluster rocks); cluster rocks belt-flagged
(indestructible path, no split on bullet hit); total belt count <= cap at
w30+ (<= 9); no cluster (and no extra rng draws) below firstWave -
bit-identical check: a seeded World stepped to wave 19 has the same
belt-rock set + rng stream as the pre-change behavior; cluster anchor
respects minShipDist (flipped case).
Bit-identical argument: all changes gate at wave >= 20; causal pins die
wave 2; the rng stream below w20 is untouched (anchor draws only fire at
w20).

## ST-682 (I730) - nebula dust layer (render-only)
Atmosphere depth for the band palettes: a slow parallax dust shell so the
late arena has volume, not just tint.
FROZEN design:
- src/render/nebulaDust.js NEW: createNebulaDust(scene, seed) ->
  { update(dt, t, camera, motionOff), setTintFrom(paintedState),
    setOpacity(o) }. ONE additive THREE.Points layer, ~96 sprites on a
  shell r 45-95 / y -8..20 (arena radius 320 dome stays behind it),
  positions from a seeded src/core/rng.js instance (deterministic,
  no per-frame alloc); sprite = starfield.js makeGlowTexture (exported
  this story, behavior unchanged); depthWrite false, frustumCulled false,
  additive blending; slow spin (motionOff = frozen) + camera parallax
  (small fixed factor on camera position).
  setOpacity: group.visible = opacity > 0.001 -> 0 draw calls at
  rest / MENU / band 0. setTintFrom: uniform tint = mix(s.sky, s.accent,
  0.5) - NO new palette channel (uses the painted state the zoneTheme
  painter already computes).
- main.js: const dust = createNebulaDust(scene, CONFIG.arenaBands &&
  CONFIG.arenaBands.dustSeed ?? 24801); the zoneTheme painter gains two
  lines (dust.setTintFrom(s); dust.setOpacity(s.opacity * 0.18)); dust.
  update(...) next to zoneTheme.update (L1468).
- Bit-identical argument: band 0 / MENU -> painted opacity 0 -> dust
  invisible, 0 draw calls; no core sim touched.
Verification: smoke probe reports dust draw-call delta <= 1 and dust
visible only at w10+ (forced-wave probe).

## Shared implementation constraints
- Core modules DOM/three-free; new logic in src/core/ (arenaBand.js,
  beltCapFor + cluster inline in game.js); render in src/render/.
- All tunables in src/core/config.js, commented, data-driven.
- Randomness: shared this.rng ONLY at the existing wave-start call site
  (game.js L273) - the cluster draws happen in that same call, preserving
  the one-call-site rule; no RNG in any step/update path.
- Pools: dust layer hidden at rest; asteroid pool cap grows 5 -> 9 belt
  slots (measured).
- ONE atomic commit + push per phase; docs-only rounds keep dist
  byte-identical.
- E57 rule-1 AND-test is N/A (no new art / no new GLB / no new luma gain).

## Gate impact (PRE-REGISTERED)
- CLOSEGATE at I731: fleet628 EXPECTED FULLY EXACT (no GLB touched -
  36/36 GLB / 213,413 t / 75 meshes / console 0-0) - zero-re-pin close.
- causal483 13,350 / causal495 3-arm / playframe483 A 22/92,435 + P 11/
  2,076 / playframe491 B 52/200,808 / pwa491 11/11: EXACT expected
  (band 0 = identity no-op; dust invisible at opacity 0; belt gates w20+;
  causal pilot dies wave 2; replay guarded). IF any drift: DOCUMENTED
  RE-PIN WITH MEASUREMENT (precedents I695 fleet628 / G92.0 causal),
  never a silent change.
- npm test: 1,390 + ~8 (arenaBand) + ~8 (lateBelt) = ~1,406.
- Sweep band 73000 (30 seeds) MEASUREMENT ONLY at close - the post-w20
  belt deepening CHANGES the late funnel; that is data, not a gate
  (tuning program ENDED at E110).

## Byte budget
dist 7,265,179 B / 222 (I726 close, current HEAD 5a5fba3). Ceiling
7,400,000 B; close target 7,297,600 B; headroom to close target =
32,421 B. Projected E117 growth ~14.5 KB minified total (ST-680 bands
~5 KB incl. arenaBand.js + tests / ST-681 belt ~5 KB / ST-682 dust ~4.5 KB
nebulaDust.js) -> projected close ~7,280 KB < 7,297,600. CEILING STAYS
7,400,000 B. PRE-REGISTERED (E115 pattern): re-pin -> 7,600,000 B only if
running dist > 7,297,600 B at any landing.

## Cut ladder (G117.0 only, if CLOSE FLOOR < 102,400 B)
- C1: drop the nebula dust layer (ST-682) - render-only, self-contained
  revert of one commit.
- C2: drop the wreckage cluster, keep the lateMax cap scaling (ST-681
  partial - revert the cluster block + its tests, keep lateMax + pool cap).
- C3: drop the band-2 palette (Debris Sea), keep band-1 (Nebula Drift).

## C1 revert plan
Every story lands as ONE atomic commit + push; a failed story reverts via
the I671/I674 pattern (restore the exact pre-landing file set, re-measure
dist, book the byte-identical revert) - no partial reverts.

## Scope fit / Recommendation
PROCEED. All additions reuse shipped machinery (zoneTheme crossfade,
belt obstacle class, starfield glow sprite); each phase is a few KB of
code with a wave-gate that keeps waves 1-19 and every pin untouched; the
Phase 6 acceptance criteria are met at the identity level (recognizable
visual identities, stable performance, controls unchanged) with the
environment-mechanic half deferred deliberately (gradual per section 8).
Content plan section 10 checklist per addition: new decision = route
around denser / later belt + cluster (ST-681); distinguishable = yes
(existing belt visual, denser); fits loop / understandable /
deterministic / budgeted = yes.

## Risks
- A playframe pin that runs endless past wave 10/20 could drift on the
  band fade or belt stream -> documented re-pin with measurement (not a
  failure mode; the I731 close surfaces it).
- The post-w20 funnel shape changes (denser belt) -> sweep731 measures it;
  no gate (tuning program ended).
- Dust adds <= 1 draw call (measured in smoke); shell is 96 points,
  negligible memory.
- Headroom: if measured growth exceeds 32,421 B, the close floor dips
  under 102,400 B -> cut ladder C1/C2/C3 (all procedural, cheap to cut).

## Next owner
I728 / ST-680 = endless wave-band atmosphere palettes (implementation).