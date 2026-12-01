# Scope check - E130: SKY EVENTS (G130.0) - FROZEN

User request (2026-12-02 session): the ambient atmosphere line continues - give the endless arena a little sky life. E129 resolved the plasma/ammo complaint (distinct projectile shapes, per-weapon impact, the plasma burn); this one is pure scenery: rare, unthreatening sky events ABOVE the arena - a COMET streaks a high chord and a soft FLASH blooms low on the horizon - every few tens of seconds, no sound, no damage, nothing to fear or forage. The sky is a backdrop that occasionally breathes.

Asset policy (user directive: Blender MCP asset library + free stores FIRST, slight mods allowed): Blender MCP asset libs all OFF (documented non-deviation since I773 - the N-panel MCP sidebar toggles are off in the addon). NO new GLB: the sky theatre is procedural sprites + one open-ended cylinder (the pooled-primitive / canvas-glow architecture; avoids the I609 encode + per-asset pins + fleet628 re-pin chain).

Base: I783 CLOSED + pushed (969ed2f). dist 7,619,355 B / 251 files. npm test 1,622/1,622. CLOSE FLOOR E129 = 278,245 B. CEILING 8,000,000 B (close target 7,897,600 B).

## P1 (I785): AMBIENT SKY EVENTS (endless-only, pure VFX, zero sim / damage / balance)

1. src/core/skyEvents.js - SkyEventsField. A PRIVATE seeded sub-RNG (SALT 0x5a5031e0, ctor 0 draws) rolls rare events above the arena; the World's own rng stream is NEVER touched (causal-safe even mid-run; the app re-seeds after every reset - ionBank precedent). Exactly 4 sub-RNG draws per spawn: type (cometWeight 0.5), param1 (sky-plane angle), param2 (comet dur | flash radius), rearm interval.
   - COMET: R 40 sky-plane circle, world-Y 20, a diameter through the center, dur 3.2-4.5 s -> speed 80/dur (exactly one diameter).
   - FLASH: R 36-40, world-Y 6, dur 2.5 s (a soft horizon bloom).
   - idle 14-22 s first, 24-44 s rearm; forceComet/forceFlash 0-draw hooks.
   - The core decides WHEN and WHAT only; the render layer draws. No ship interaction, no bullets, no score, no SFX (CUE_NAMES stays 34).
2. src/render/skyEventsFx.js - render-only. Starfield glow canvas radial gradient (makeGlowTexture), additive, depthWrite off, frustumCulled off.
   - COMET: a pale head Sprite (0xcfe4ff x gain) at world-Y 20 + ONE world-oriented open-ended cylinder trail (Y-axis aligned to the travel direction in the XZ plane) = +2 draw calls while live.
   - FLASH: one warm Sprite (0xffd9b0 x gain) low on the horizon at world-Y 6 = +1.
   - Hidden at rest (group.visible false, exact reclaim) = +0 draw calls. FADE_IN 0.4 / FADE_OUT 0.5 (ionBank precedent). Mirrors the pure chord path (entry + dir * speed * age) - render-only math, zero per-frame allocs.
3. config.js: new sky: { firstMin/firstMax 14/22, rearmMin/rearmMax 24/44, cometWeight 0.5, comet{radius 40, height 20, durMin 3.2, durMax 4.5, color 0xcfe4ff}, flash{radiusMin 36, radiusMax 40, height 6, dur 2.5, color 0xffd9b0}, renderLumaGain 0.6 placeholder -> FROZEN WITH MEASUREMENT (luma_audit785 5-gain ladder 0.3/0.45/0.6/0.8/1.0, core-p90 criterion p90 < 245 + clipFrac < 0.05; I764 waiver: full-fleet AND-test waived, transient additive sky theatre above the arena) }.
4. game.js: import + ctor this.sky = new SkyEventsField(rng, cfg) + endless-only step gate (this.mode==='endless' && !this.replayMode) emitting skyEvent/skyEventEnd + reset(). Campaign + replay NEUTRAL (no presence).
5. main.js: import + createSkyEventsFx(scene) + 5 hide chains + probe + 2 event branches + PLAYING update (frozen while paused).
6. tests/skyEvents.test.js: 12 tests (7851-7862) incl. THE causal world-stream test (World A normal vs World B with sky no-op'd: wA.rng._s === wB.rng._s over 60 s+).
7. Evidence: smoke785.mjs (at-rest hidden, forceComet live +2 draws, exact reclaim, forceFlash +1, ship finite, 0 console errors, 0 NaN) + luma_audit785.mjs (5-gain ladder, subject = comet head + trail).

NOT doing (ponytail): no gameplay effect / damage / score / power-up / SFX; no campaign or replay presence; no new GLB; no new model.

## P2 (I786): G130.0 CLOSE

Kit cloned from .evidence/I783/ -> .evidence/I786/; sweep band 78600 MEASUREMENT ONLY (30 seeds); CLOSE FLOOR E130 = 7,897,600 - dist (must be >= 102,400 B else the cut ladder); push at close only.

## Pin / gate expectations (WITH MEASUREMENT at each ship)

- causal483/495 EXACT (the sky uses a PRIVATE sub-stream; the main rng stream is untouched - verify, do not assume).
- playframe483/491 EXACT: at the pinned frames (t ~ 2.5-3.0 s, wave 1) the first sky event has not fired (>= 14 s away), so the sky group is hidden = +0 draw calls. Re-pin contingency WITH MEASUREMENT handled at I786 close (do NOT lower firstMin).
- renderLumaGain FROZEN WITH MEASUREMENT at I785 (5-gain ladder; the comet is the brightest sky element; the flash's 0.5 opacity + dimmer palette is clip upper-bounded).
- pwa491 11/11 EXACT. fleet628 41 GLB / 222,237 t / 98 prims EXACT (NO new GLB - procedural only). CUE_NAMES stays 34 (NO new SFX).
- SMOKE785 headless SwiftShader ?fx=webgl: +2 comet / +1 flash draw calls, exact reclaim, console 0-0, no NaN.
- dist WITH MEASUREMENT at each ship; CEILING 8,000,000 HOLDS, re-pin higher only if running dist > close target 7,897,600 B.

## Phases + budget

I784 OPEN (docs-only, this iteration) / I785 P1 SHIP / I786 P2 CLOSE. Zero new assets, zero new SFX, zero new draw calls at rest; code + tests only.

## CLOSED (I786, G130.0)

- P1 (I785) SHIPPED as frozen: SkyEventsField + skyEventsFx, 12 tests 7851-7862, SMOKE785 PASS 10/10, luma_audit785 5-gain ladder -> renderLumaGain 0.6 FROZEN, dist 7,619,355 -> 7,624,169 B / 253 (+4,814 B / +2 files), npm test 1,622 -> 1,634/1,634.
- P2 (I786) G130.0 CLOSE: CLOSEGATE786 6/6 EXACT zero re-pins (kit cloned from the I783 close kit, 6 markers verbatim); sweep786 band 78600 MEASUREMENT ONLY: 30/30 died / median w9 / B56 9/30 / SPLICER 5/30 / reach13 2/30 / H primary 10/30 (0.333) / deepest 78619 w14 236,360 pts / chasm 0/30 (no run reached w31); dist byte-identical 7,624,169 B / 253; CLOSE FLOOR E130 = 7,897,600 - 7,624,169 = 273,431 B >= 102,400 B floor, cut ladder NOT invoked; CEILING 8,000,000 HOLDS; npm test 1,634/1,634; E130 CLOSED.