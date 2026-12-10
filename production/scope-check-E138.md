# Scope check - E138: Hazard FX Vocabulary - one visual language for danger (G138.0) - FROZEN

User request (2026-12-10, post-E137 backlog review): the codebase review surfaced that the arena's hazards read as interchangeable colored rings - 7 of the 11 hazard FX modules are a Circle+Ring additive disc, and the telegraph grammar has silently drifted module-by-module (pulse rate 2.0 / 2.5 / 3.0x, three opacity-ramp families, one triple-pulse outlier). E138 codifies the vocabulary: ONE shared telegraph heartbeat, one canonical zone language, and distinct active silhouettes per hazard. Render-only, code-only, zero GLB (Blender MCP asset libraries all OFF - documented non-deviation per the I773/I795/I798/I799/I801/I805 precedent; nothing in this epic needs a mesh asset, and the stores-first rule has no store query to make).

Base: I808 / G137.0 CLOSED + pushed (0b56d29). dist 7,650,490 B / 259 files. npm test 1,708/1,708. CUE_NAMES 40. CEILING 8,000,000 B (close target 7,897,600 B; CLOSE FLOOR E137 247,110 B; headroom ~247 KB).

## Recon (deeded pipeline reads; every anchor re-verified on the live tree this session, re-verify each needle at edit time)

- The 11 hazard FX modules (src/render/, 84-137 lines each, 1,045 total): ZONE family (static area, position-punishing) = riftFx 108 / stormFx 116 / gravWellFx 84 / chasmFx 104 / ionBankFx 89 (4 of 5 are circle+ring additive discs; ionBank is a Plane disc that drifts in with NO telegraph - by design, it is a moving bank). PASS family (traversing) = shockFx 90 (cylinder wall) / sweepFx 97 (blade sector) / gateFx 122 (ring + pillars) / debrisTideFx 137 (band + rocks). OBSTACLE family = shardSpiresFx 98 (hex prisms; its floor ring is the only telegraph) / wreck (no FX module - solid mesh).
- MEASURED telegraph divergence (all anchors live): pulse = (t * rate / telDur) % 1 with rate 2 = riftFx.js:92 / stormFx.js:93 / gravWellFx.js:69 / shardSpiresFx.js:77, rate 2.5 = gateFx.js:100 / sweepFx.js:72 / shockFx.js:67, rate 3 = chasmFx.js:82 (the outlier). Ramp forms: scale 0.35+0.65p (rift/gravWell ring growth) vs scale 0.55+0.45p (shardSpiresFx.js:78) vs opacity (0.15+0.35u)(1-0.5p) (chasmFx.js:83 / gateFx.js:101 / sweepFx.js:73 / shockFx.js:68) vs storm's own 0.4+0.3(1-p) (stormFx.js:94). The ONE element all 8 share: u = min(1, t/telDur).
- config.js shakeTable L1481 / flashTable L1510 - the single hit-feedback integration point; every hazard already rides it (I764/I768/I774/I778/I788/I791/I796 precedents).
- All 11 modules share one shape: phase machine mirroring the core state (idle|telegraph|active-ish|fade), group.visible toggle, +0 draw calls at rest (SMOKE774/778/791/796 verified the exact-reclaim pattern).
- NO shared FX grammar module exists today - each module inlines its own telegraph math.
- Hazard debut waves (config.js, verified): ionBank w11 (L1352) / spires w13-19 (L1396) / wreck w16 (L1221 comment) / rift w20 (L1376) / tide w20 (L1221) / storm w24 (L1239) / gate w28 (L1260) / chasm w31 (L1329) / sweep w41 (L1283) / shock w42 (L1306) / gravWell w50 (L1391). ALL >= w11: no causal pilot (dies w2) and no frozen wave-1 playframe window can ever see a hazard FX.

## P1 (I810): ST-736 shared telegraph grammar

New src/render/fxGrammar.js (~40 lines, PURE math, no THREE import): telPulse(t, telDur, rate=2) -> the single warning heartbeat; zoneRing(u, pulse) / bandFlash(u, pulse) -> the two canonical ramp forms, exported so each module's existing form is preserved by name. Then swap the 8 telegraphed modules to call it - per-module diff 2-4 lines. The ONE deliberate visual change: pulse rate unified to 2.0 (the majority + the 'two warning pulses' intent comments); chasm 3 -> 2 and gate/sweep/shock 2.5 -> 2. Opacity/ramp FORMS stay per-module (storm keeps its cold-register formula). +0 draw calls, +0 GLB, +0 SFX, no core/config/RNG change (pure render). New tests/fxGrammar.test.js (~8 tests, DOM-free pure math: pulse period, ramp endpoints, rate table).

## P2 (I811): ST-737 zone silhouettes + ship-hit tell

- Active-silhouette accents inside the frozen palette (no new hex unless a luma gate is run WITH MEASUREMENT): stormFx strike column (vertical cylinder on the existing bolt path, +1 draw call DURING strike only, exact reclaim after) + gravWellFx inward-spin accent (the vortex idiom; riftFx's header already documents outward-vs-inward as the deliberate register). chasm / rift / ionBank keep their silhouettes (dark pit normal-blend / outward flare / drifting bank - already distinct).
- Ship-hit vs terrain-hit clarity: VERIFY in smoke that each hazard's contact tell reads distinct from a rock hit via the existing shake/flash energy levels; add shakeTable/flashTable rungs ONLY if smoke measures masking (re-pin WITH MEASUREMENT if so - documented deviation).

## NOT doing (ponytail)

No new GLB/texture/post-FX pass, no new SFX cue (CUE_NAMES stays 40), no shakeTable/flashTable rung unless smoke measures masking, no core/config/RNG change, no campaign/replay change (all hazard FX is endless-gated at its main.js wiring point - verified per module), no wave-palette change (every renderLumaGain frozen value untouched; no re-bake unless a new hex lands), no menu/setting/i18n change, no module restructure (phase machines stay per-module; only the telegraph math + silhouette accents change), no ionBank telegraph invented (drift-in is its identity), no E139 content.

## Pin / gate expectations (WITH MEASUREMENT at close)

- npm test 1,708 -> ~1,716 (+8 fxGrammar). CUE_NAMES 40 UNCHANGED; dropTable/overdrive/drone/audio pins UNCHANGED (no drop/audio change). fleet628 UNCHANGED (41/41 GLB / 222,237 t / 98 meshes - zero GLB).
- Close gate (G138.0, I812): kit cloned from .evidence/I808/ (6 markers: causal483 368 B / causal495 2,673 B / playframe483 6,523 B / playframe491 6,442 B / pwa491 919 B / fleet628 1,234 B), sweep band 81200 (30 fresh seeds = MEASUREMENT ONLY; tuning program ended E110, 10-lever FROZEN). EXPECT 6/6 EXACT zero re-pins: every hazard debuts w11+ (recon table) so no causal w2-dead pilot and no frozen w1 playframe can move; fleet628 unchanged (0 GLB). If any marker moves -> C1-restore WITH MEASUREMENT before proceeding (the E95-E105 lesson).
- CLOSE FLOOR E138 = 7,897,600 - final dist; code-only growth expected ~4-8 KB total -> floor expected ~239-243 KB >> 102,400 B, cut ladder NOT invoked. CEILING 8,000,000 HOLDS.

## Iter layout

I809 OPEN (docs-only: this file + log paragraph) -> I810 P1 SHIP telegraph grammar -> I811 P2 SHIP zone silhouettes -> I812 G138.0 CLOSE.
