# Scope check - E128: WEAPON DAMAGE TYPES + ATMOSPHERE & OBSTACLES VI - CHASM (G128.0) - FROZEN

User request (content plan Phase 4 follow-up + 2026-12-01 session): the armory got distinct faces at E126 (I771: per-weapon muzzle VFX / voices / projectile identity / railPierce), but the DAMAGE still behaves the same - "they all look the same and does not do extra damage type nor vfx or anything". The plasma's "explosive" is a bullet-damage event with a violet ring; the missile is a slow cannon bolt with an exhaust wisp. Give the weapons real damage types with visible detonations. Continuation: Atmosphere & Obstacles VI - the band map has a gap (band 2 "The Hollow" w28-39 has only the gate).

Base: I775 CLOSED + pushed (9c3ec41). dist 7,611,258 B / 249 files. npm test 1,578/1,578. CLOSE FLOOR E127 = 286,342 B. CEILING 8,000,000 B (close target 7,897,600 B).

## P1 (I777): WEAPON DAMAGE TYPES - missile splash + visible detonations (ponytail: reuse the blast pipeline)

1. MISSILE SPLASH (new damage rule):
   - config.weapons.missile: new entry `blastRadius: 1.6` + per-level `blastRadius` { L1 1.6, L2 1.8, L3 2.0 } (resolution pattern identical to plasma's blastRadius: lv.blastRadius ?? entry.blastRadius).
   - game.js resolveBulletRocks(): a second death pass immediately after the plasma pass - `b.kind === 'missile' && b.dead && !b.blastDone && !b.negated && !b.absorbed` -> `b.blastDone = true`; call the shared blast at the death point. Every death cause counts (hit / life expiry); negated (aegis arc ate it) and absorbed (wreck fuel-siphoned) get NO splash.
   - The existing `_plasmaBlast(x, y, radius, dmg)` gains ONE optional 5th arg `eventName = 'plasmaBlast'` (method name kept - smallest diff; it is the shared blast now). Plasma calls stay byte-identical (event name unchanged). The missile pass calls it with 'missileSplash'.
   - Splash semantics = the existing blast body verbatim: radius pass over rocks via _applyRockHit (belt/shield rules preserved) + all enemy fields (one-hit: destroy + death event; multi-hit: hit(dmg) + queue drain; warden/bosses/wrecks/mines/ship excluded by design - plasma rule unchanged). Splash dmg = missile dmg (entry 2). Splash hits ALL surviving targets in radius including a still-alive primary (honest AoE - the missile's tactical face: weak vs one big target, lethal vs clusters).
   - Cannon: no blast (byte-identical). Rail: unchanged (pierce + ice sparks only). Plasma: unchanged.
2. VISIBLE DETONATION VFX (render-only, 0 asset bytes):
   - NEW src/render/detonationFx.js: pooled shockwave ring + flash, 2 variants - plasma (violet family, ring expands to ~3.2x blast radius, ~0.35 s) and missile (amber family, ring to ~1.8, ~0.2 s). Canvas radial-gradient texture (dust-shell/ionBank technique), AdditiveBlending depthWrite off. Pool 4: +0 draw calls at rest, +2 max per active detonation.
   - Wired on 'plasmaBlast' + 'missileSplash' events in main.js. renderLumaGain FROZEN WITH MEASUREMENT at ship (luma-audit 5-gain ladder, I774/I768 pattern; I764 transient-FX waiver precedent).
3. SFX (2 new cues):
   - audio.js: 'plasmaDetonate' (sine ~120->40 Hz, 0.3 s, low boom) + 'missileBoom' (~80->30 Hz, 0.25 s).
   - main.js event map: 'plasmaBlast': 'mine' -> 'plasmaDetonate' (the dedicated boom IS the fix for "the plasma does not detonate") + 'missileSplash': 'missileBoom'.
   - audio.test.js CUE_NAMES re-pin 32 -> 34 WITH MEASUREMENT.
4. STRINGS: armory descriptions en/zh/ja - missile gains splash-on-impact, plasma gains explosive AoE wording (find existing keys at implementation; text-only change).
5. TESTS: NEW tests/weaponDamage.test.js - missile splash kills in-radius / not beyond / no splash when negated / no splash when absorbed / life-expiry missile still splashes / cannon + plasma never emit missileSplash / plasma event name stays 'plasmaBlast' / config pins (blastRadius 1.6/1.8/2.0, splash dmg == missile dmg).
6. SMOKE777 gate: real loop - plasma detonation ring + flash draw-call delta, missile splash kill + missileBoom cue, rail/cannon untouched, 0 console errors / 0 NaN.
7. NOT doing (ponytail, rejected + documented): burn/DoT (per-enemy state across ~15 fields) and enemy knockback (field steering overwrites vel).
8. ASSETS: procedural (canvas textures + pooled meshes). Asset-store recon: free-store "explosion VFX" packs are baked sprite sheets (wrong register for the flat-color arena) or GPU particle systems (architecturally incompatible with the pool) - documented at I777.

## P2 (I778): ATMOSPHERE & OBSTACLES VI - CHASM (band 2 "The Hollow", w30+)

Band map (E122-E127 audit): band 0 Nebula Drift w10-19 [waygate + ION BANK], band 1 Debris Sea w20-27 [wreck/rift/storm], band 2 The Hollow w28-39 [GATE only - the gap], band 3 The Updraft w40+ [sweep/shock]. CHASM = the new verb OPEN: the floor opens under where you stand. The Hollow's cold/dead identity = a pit of nothing. The gate blocks, the chasm swallows.

- Design (FROZEN): endless-only, non-boss, w30+, one active at a time.
  - Seeded cycle: anchor (angle draw + radius <= 20 draw) -> telegraph 1.5 s (crack/ring warning, NO collision) -> OPEN ~5 s (ship inside pit r 3.5 = ONE ship hit; 1.8 s invuln soaks repeats - the shock house pattern) -> close 0.8 s fade (no collision) -> rearm 18-30 s seeded.
  - Bullets ABSORBED (fall in, no score) - house pattern (wreck/gate/sweep/shock/ionBank). Rocks/enemies pass through (documented).
  - Emits 'hit' with source: 'chasm' (shock/ionBank pattern).
- CORE: NEW src/core/chasm.js ChasmField (mirror shock.js: ctor 0 draws, ~4 draws/cycle, NO RNG in step, forceChasm hook) + NEW tests/chasm.test.js (~14 tests, seeds 7781-7794).
- RENDER: NEW src/render/chasmFx.js - procedural dark disc + glowing edge ring (canvas radial gradient, 2 meshes, +0 draw calls at rest, +2 live). Band-2 cold register (accent 0xcfd8ff family); renderLumaGain FROZEN WITH MEASUREMENT; AND-test vs fleet + band-2 backdrop (I768 waiver only for a pre-validated accent family).
- SFX: REUSE - 'chasmOpen': 'vortexTelegraph', 'chasmExpand': 'vortexStart' (I768/I773 precedent; main.js event map). No new cues.
- Campaign + replay NEUTRAL; no pin window reaches w30+.
- ASSETS: procedural. Asset-store recon documented (same flat-color in-arena pipeline argument as E127).

## P3 (I779): G128.0 CLOSE
Kit .evidence/I779/ cloned from .evidence/I775/; 6-harness re-run, expect 6/6 EXACT zero re-pins (no GLB added -> fleet628 unchanged 41 GLB / 222,237 t / 98 prims). Fresh 30-seed sweep band 77900 MEASUREMENT ONLY. CLOSE FLOOR E128 = 7,897,600 - dist; cut ladder if floor < 102,400 B (expected: NOT invoked).

## Phases + budget
- I776 OPEN (docs-only, dist byte-identical) -> I777 P1 SHIP -> I778 P2 SHIP -> I779 G128.0 CLOSE.
- dist budget: B0 7,611,258 / 249. P1 ~ +15-25 KB code-only (+1 dist file: dist/src/render/detonationFx.js; 0 asset bytes). P2 ~ +20-30 KB / +2 files (dist/src/core/chasm.js + dist/src/render/chasmFx.js). Expected final < 7,670,000 << close target 7,897,600. CEILING 8,000,000 HOLDS; no re-pin pre-registered (no GLB lands).

## CLOSED (I779, G128.0)

Closed with CLOSEGATE779 6/6 EXACT zero re-pins (kit .evidence/I779/ cloned from I775, 6 markers verbatim). sweep779 band 77900 MEASUREMENT ONLY: 30/30 died / median w10 / B56 6/30 / SPLICER 5/30 / reach13 3/30 / H primary 10/30 (0.333) / deepest 77924 w14 / chasm 0/30 [no run reached w31 - frozen prediction met]. dist byte-identical 7,617,612 B / 251; CLOSE FLOOR E128 = 7,897,600 - 7,617,612 = 279,988 B >= 102,400 B floor, cut ladder NOT invoked; CEILING 8,000,000 HOLDS; npm test 1,600/1,600. E128 CLOSED; NEXT = E129 WEAPON DIFFERENTIATION open [user ask: distinct projectile shapes + TRUE per-weapon damage types (rail pierce, plasma burn/DoT) + stronger per-weapon impact VFX; Blender MCP asset lib + free stores FIRST].
