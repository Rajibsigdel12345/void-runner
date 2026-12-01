# Scope check - E134: THE SHARD SPIRES (G134.0) - FROZEN

User request (2026-12-02 session, autonomous atmosphere/obstacle thread): continue without stops; give the game more atmosphere and obstacles. Rationale (measured against sweep794, the current shipped-tree baseline): band 0 (w10-19, "Nebula Drift") is the band players actually reach - median death wave 9.5, 10/30 runs start at w11, 5/30 at w12, 4/30 at w13 - yet it is the hazard-lightest band in the arena (only the w11+ one-hit ionBank slow and the render-only waygate). Every later band carries a signature hazard (rift/station/tide w20+, storm/gate/chasm w28+, turbine/sweep/shock w40+, well w50+). E134 gives band 0 its signature hazard: the Shard Spires.

Base: I794 CLOSED + pushed (c8471d1). dist 7,639,054 B / 257 files. npm test 1,662/1,662. CEILING 8,000,000 B (close target 7,897,600 B; headroom 258,546 B).

Asset policy (user directive, stated 4x: online stores FIRST, slight mods allowed, procedural fallback): the Blender MCP asset libraries were re-checked at I795 - all three OFF (polyhaven/sketchfab/polypizza; addon v2.0, Blender 5.2.3 LTS; cannot be toggled from the agent, the user must tick them in the Blender N-panel) -> documented non-deviation (I773 + E133 precedent). Proceeding procedural per the user's own fallback rule; if the libraries are re-enabled, a store pass for a crystal-shard GLB can run in a later iteration. NO new GLB.

## P1 (I796): ST-730 THE SHARD SPIRES (core + FX; endless-only band-0 signature hazard)

Spec (frozen):
- Gate: endless-only, firstWave 13, lastWave 19. Band-exit force-ends the live event (gate/chasm pattern).
- Lifecycle: idle (seeded 14-22 s rearm) -> telegraph 1.2 s (floor ring + glints, NO damage) -> active 3.5 s -> retract. Active: 3-5 vertical shard slabs (hex prism columns, base r 0.9, height 6) rise at a seeded anchor (d 6-16 from origin, >= 8 from ship at telegraph) with slabs spread at r 2.6 around the anchor.
- Interaction: ONE hit per event, invuln-gated in game.js (shipDamage() + knock AWAY from the nearest slab, source 'spires'). No pull, no movement, no bullet interaction - documented decision: the slabs are a wall to route around, distinct from well=pull / tide=surge / chasm=swallow.
- RNG: lazy-arm (tide/storm/gate/gravWell pattern). The ctor draws NOTHING (World construction stream byte-identical). Per cycle: 1 rearm draw + 1 count draw + 2 per slab (angle + distance) <= 12 draws. step() draws nothing outside the cycle.
- Color: 0x2ad4c8 (teal crystal). AND-test vs all 4 bullet colors + gravWell on the LUMA axis, pre-computed WITH MEASUREMENT: cannon 0x7fe4ff dluma 33.5, rail 0xffffff dluma 80.0, plasma 0xffc24a dluma 24.2, missile 0x9d7bff dluma 35.2, gravWell 0xff7a8a dluma 23.4 - all >= 20 clean. renderLumaGain FROZEN WITH MEASUREMENT at I796 (luma-gate probe; band-0 backdrop sky 0x070a14 / floor 0x2a2438; Meridian precedent: hazard-vs-backdrop dluma >= 40, p90 < 245, clipFrac 0).
- Geometry: procedural THREE.CylinderGeometry(0.25, 0.9, 6, 6) [hex prism], flatShading + emissive tip (MeshStandardMaterial, emissive 0x2ad4c8); one shared geometry + one shared material; pooled slab meshes; group.visible=false at rest -> +0 draw calls at rest, 3-5 during active, exact reclaim on end (gravWellFx pattern).
- SFX: REUSE the vortex family like every band hazard (ST-697..ST-728 precedent): spiresTelegraph -> 'vortexTelegraph', spiresStart -> 'vortexStart', spiresEnd silent (tideEnd/gravWellEnd precedent). CUE_NAMES stays 34 (no new synthesized cues; 2 new entries in the event-to-cue map only).
- Config: src/core/config.js spires: block next to gravWell: (L1390): { firstWave: 13, lastWave: 19, intervalMin: 14, intervalMax: 22, telegraph: 1.2, duration: 3.5, countMin: 3, countMax: 5, spreadR: 2.6, slabR: 0.9, height: 6, anchorMin: 6, anchorMax: 16, minDistFromShip: 8, color: 0x2ad4c8, renderLumaGain: <frozen at ship> }.
- Files:
  1. src/core/shardSpires.js - SpiresField (DOM-free; states idle/telegraph/active; ctor(cfg, rng) draws nothing; step(edt, { wave, shipPos, shipR }) advances the lifecycle, emits spiresTelegraph/spiresStart/spiresEnd with pos + slabs data; band-exit force-end; reset()).
  2. src/render/shardSpiresFx.js - createSpiresFx(scene, cfg): pooled slabs + floor telegraph ring + glints; onTelegraph/onStart/onEnd; +0 draw calls at rest.
  3. src/core/config.js - the spires block.
  4. src/core/game.js - wiring mirroring the tide/gravWell block (import, ctor, step gated by this.mode === 'endless' && !this.replayMode, event drain, hit -> shipDamage() + knock + source 'spires', reset()).
  5. src/main.js - createSpiresFx at init; event branches spiresTelegraph/spiresStart/spiresEnd; +2 SFX_CUES entries (vortex family); fxCount-gated telegraph wisp particles (the L1387 precedent).
  6. tests/shardSpires.test.js - ~12 seeded unit tests: ctor no-draw, lifecycle ordering, telegraph no-damage, active one-hit only, count 3-5, anchor/spread bounds, minDistFromShip re-roll, band-exit force-end, reset, no RNG draws outside the cycle.
- SMOKE796 (headless SwiftShader ?fx=webgl, clone the smoke791/smoke793 pattern): A MENU at rest +0 draws + console 0-0 / B force-arm the field at a banded seed: slab material hex === 0x2ad4c8 + luma-gate probe (dlumaVsBg >= 40, p90 < 245, clipFrac 0) FROZEN WITH MEASUREMENT + telegraph visible +0 extra draws / C active phase: 3-5 slab draw calls MEASURED + exact reclaim on end / D 0 console errors / 0 NaN.
- Tests: ~12 new (new core module); 1,662 + ~12 green.
- dist: +2 files + wiring ~ +8-12 KB expected (~7,647,000-7,651,000 B / 259 files). WITH MEASUREMENT at ship; CEILING 8,000,000 untouched (headroom 258,546 B).

NOT doing (ponytail): no store GLB (libs OFF - procedural hex prisms; one geometry, one material); no damage beyond ONE hit (band 0 is the teaching band; invuln-gated); no bullet interaction (a wall to route around, not a target); no pull/movement/multi-hit (distinct from well/tide/chasm by documented decision); no campaign/replay impact (endless-gated + lazy-arm ctor); no new SFX (CUE_NAMES stays 34); no new draw calls at rest.

## P2 (I797): G134.0 CLOSE

Kit cloned from .evidence/I794/ -> .evidence/I797/ (count-asserted reps only: runner header, sweep band 79500 [fresh], CLOSE-E134 report line, spires appended to the sweep tree list x2). 6 markers VERBATIM: causal483 368 B / causal495 2,673 B uv=3 / playframe483 6,523 B / playframe491 6,442 B / pwa491 919 B / fleet628 1,234 B (41/41 GLB / 222,237 t / 98 meshes - NO new GLB, NO fleet re-pin). Sweep band 79500 (30 seeds) MEASUREMENT ONLY (the tuning program ended at E110): FROZEN PREDICTION 30/30 died / median ~w9.5 / spires appearance LOW (only the ~4/30 reach13 runs can see w13-19). CLOSE FLOOR E134 = 7,897,600 - dist (must be >= 102,400 B, else the cut ladder: C1 spires off - NOT expected to be needed). Push at close.

## Pin / gate expectations (WITH MEASUREMENT at each ship)

- causal483/495 EXACT: both pins die at wave 2 (score 13350 / wave-2 pins) - spires gate at wave 13 and the ctor draws nothing, so the pinned sim stream is bit-identical. Verify, do not assume.
- playframe483/491 EXACT, zero re-pins: the A window is MENU (no World); the B window is wave 1 (reseed 71200/71201) - spires cannot arm before wave 13, and at rest the group is visible=false (+0 draws). Verify, do not assume.
- pwa491 11/11 EXACT (static manifest). fleet628 41/41 GLB / 222,237 t / 98 meshes EXACT (NO new GLB). CUE_NAMES stays 34.
- spires 0x2ad4c8 + renderLumaGain FROZEN WITH MEASUREMENT (the luma-gate probe at ship).
- dist WITH MEASUREMENT at each ship; CEILING 8,000,000 HOLDS (no re-pin expected).

## SHIPPED (I796, P1)

- P1 SHIPPED as frozen: THE SHARD SPIRES (band-0 w13-19 signature hazard) - SpiresField core [endless-only 13<=w<=19, lazy-arm ctor 0 draws, 10-14 seeded draws/cycle, telegraph 1.2 s no-damage, active 3.5 s: 3-5 hex slabs r 0.9 h 6 at ring spreadR 2.6 around seeded anchor d 6-16 >= 8 from ship, ONE invuln-gated hit knock-away, band-exit force-end, forceActive test seam] + procedural hex prisms [one CylinderGeometry(0.25,0.9,6,6) one flat MeshStandardMaterial 0x2ad4c8, 5 pooled slabs sunk y=-8, ring RingGeometry(2.8,2.95,48) additive; +0 draws at rest, +2 telegraph / +6 active measured SMOKE796] + vortex-family SFX reuse [CUE_NAMES stays 34: spiresTelegraph -> vortexTelegraph, spiresStart -> vortexStart] + 13 seeded tests [7951-7964]; renderLumaGain 0.6 FROZEN WITH MEASUREMENT [luma_audit796 ladder 0.3->22.93 / 0.45->44.19 / 0.6->67.65 / 0.8->89.69 / 1.0->104.53 all clipFrac 0, hue 176.5, bg p50 76.35, dlumaVsBg 67.65 >= 40]; SMOKE796 PASS 9/9; NO new GLB [Blender MCP libs re-checked ALL OFF at I795, documented non-deviation, procedural per the user's fallback rule]; npm test 1,675/1,675; dist 7,639,054 -> 7,645,209 B / 259 (+6,155 B / +2 files).

## CLOSED (I797, G134.0)

- P2 (I797) G134.0 CLOSE: CLOSEGATE797 6/6 EXACT zero re-pins (kit cloned from the I794 close kit, 6 markers verbatim, all .out MD5-identical - I796 is endless-only wave-13+ lazy-arm, causal pilots die wave 2, playframe windows frozen wave-1, no pinned path can arm the field or consume its RNG); sweep797 band 79500 MEASUREMENT ONLY: 30/30 died, median wave 10, wave 5-6 band 3 of 30 (inside the E110 accepted floor 8/30), SPLICER 6 of 30, reach13 5 of 30, deepest 79512 wave 15 261,998 pts 701 kills (79505 w12 200,716 567 kills / 79500 w13 189,818 541 kills / 79509 w13 186,432 517 kills); kill mix SPLICER 6 / rock_S 6 / gunship 4 / rock_M 3 / bullet_unknown 4 / MONOLITH 2 / ionBank 2 / phantom 1 / rock_L 1 / sentry 1; spires 0/30 killing blows [the one-hit band-0 hazard: 5 of 30 reached its w13-19 band, none died to it]; dist byte-identical 7,645,209 B / 259; CLOSE FLOOR E134 = 7,897,600 - 7,645,209 = 252,391 B >= 102,400 B floor, cut ladder NOT invoked; CEILING 8,000,000 HOLDS; npm test 1,675/1,675; E134 CLOSED.
