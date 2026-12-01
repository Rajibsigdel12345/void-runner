# HANDOFF - resume point for a continuing agent (updated at I761, E124 OPEN)

E:\Game is the ORIGINAL Void Runner (arena version), three.js r187, no bundler.
Committed and pushed through ec2a08a = I760/ST-712 E123 CLOSED. This is I761 = E124 OPEN
(docs-only, one atomic commit + push). Working tree clean except untracked scratch files
(_*.cjs, I*-msg.txt) - do NOT clean or track them.

## Resume point

- Last closed: I760/ST-712 (E123 G123.0 close). Baseline: npm test 1,521/1,521,
  dist 7,510,945 B / 239 files, CEILING 7,800,000 B, close target 7,697,600 B,
  floor >= 102,400 B iff dist <= 7,595,200 B, CLOSE FLOOR E123 = 186,655 B.
- Fleet on disk: 39 GLB / 219,265 t / 92 meshes / 4,930,960 B.
- This iteration (I761) is E124 OPEN, docs-only: scope-check-E124.md FROZEN + 7-doc
  bookkeeping + this HANDOFF rewrite. dist byte-identical 7,510,945 B / 239, npm test 1,521/1,521.

## E124 plan (Atmosphere & Obstacles III, Phase 6 continuation, all w40+/w41+ endless-only)

- ST-714/I762 Band 3 "The Updraft" w40+ (code-only): config.arenaBands bands[2].to Infinity -> 39
  (The Hollow w28-39) + bands[3] { to: Infinity, name "The Updraft", palette { sky 0x060a0a /
  stars 0xd0ffe0 / floor 0x141e1c / grid 0x0e1614 / accent 0x5cffc8 } } + encounter.profiles[3]
  { SWARM 1 / SIEGE 3 / AMBUSH 2 / HUNTER 4 / ELITE 3 }. Pre-registered test re-pins WITH MEASUREMENT:
  arenaBand bands test / encounter (5b) seed-71501 (w40-49 change, w28-39 byte-identical) /
  encounter (13)/(13b) -> + (13c) band 3 w40-49. SMOKE762 band-theme ints EXACT.
- ST-715/I763 Wind Turbine band-3 render-only scenery (ASSET-STORE-FIRST): vinish.dev CC BY 4.0
  three-blade-wind-turbine.glb ALREADY RECONED at .evidence/I763/ (173,096 B raw / 1,236 t /
  3 nodes [Wind_Turbine 710 + Nacelle 161 @ (0,82,0) + Rotor 365 @ (0,0,4.4)], has a Rotor node).
  VR_Turbine_Base/Nacelle/Rotor flat nodes + I609 encode + glbtris608 + per-asset/file-cap pins
  + renderLumaGain FROZEN WITH MEASUREMENT (E57 AND-test). config.turbine { bandFirstWave 40,
  radius 110, y 8, spin 0.05 }. main.js station L1506 gate pattern, hidden at MENU = +0 draw calls,
  __vr.turbineRenders, NEW turbineMesh.js (Rotor spin). fleet628 DOCUMENTED RE-PIN PRE-REGISTERED
  39 -> 40 GLB / 219,265 + n t / 92 + n meshes (pre-measure on disk). assetPerf RE-PINS.
- ST-716/I764 Sweep w41+ rotating-blade DAMAGE (new verb "sweep"): NEW src/core/sweep.js
  SweepField (DOM-free, ctor draws NOTHING, lazy arm w41+, storm/gate pattern) + src/render/sweepFx.js
  (ghost blade telegraph -> rotating solid blade -> fade, 1 draw call) + config.sweep { firstWave 41,
  intervalMin 20 / Max 34, telegraph 1.6, spinRate 1.1, bladeHalf 0.5, radius 14, arc pi, fade 1.0 }.
  One-hit per pass, invuln soak, knock FROM blade, bullets consumed no-score, SFX reuse vortex cues,
  no new SFX / no strings. Store-first recon for a blade/propeller GLB; DOCUMENTED procedural
  thin-triangle-sector fallback (zero new bytes, sim-identical) if none fits. ~12 tests + SMOKE764.
- ST-717/I765 G124.0 CLOSE: kit from .evidence/I760/ (all 6 markers + kit760.cjs + sweep760.mjs),
  occurrence-asserted swaps; sweep765 band 76500 30 seeds MEASUREMENT ONLY; CLOSEGATE765 6/6
  (fleet628 documented re-pin 39 -> 40 GLB, other 5 EXACT). CLOSE FLOOR E124 expected >= 102,400 B.

## Standing rules (unchanged)

- Quality bar 4-point per AGENTS.md: npm test green / npm run build succeeds / headless smoke where
  rendering changed / dist under ceiling (7,800,000 B).
- Iteration log entry per change (production/iterations.md), the NEXT line is the resume pointer.
- ASSET-STORE-FIRST for any new GLB (vinish.dev / itch.io / Kenney first, slight modification OK,
  Blender/procedural from scratch ONLY as a documented last resort). Standing user directive.
- Core = src/core/ DOM-free; render = src/render/; tunables in src/core/config.js; all RNG via
  src/core/rng.js (new fields: ctor draws NOTHING, lazy arm at first eligible step; run rng reseeds
  after World construction on every path). Campaign/replay stay bit-identical (gate on
  mode==="endless" && !replayMode; wreck/storm/gate precedent).
- Every luma tint AND-test-clean (E57 rule 1, collision iff dluma <= 10 AND dhue <= 40) before the
  gain is frozen. Per-story dist B0/B1 re-baseline WITH MEASUREMENT (line-ending drift is real).
- ONE atomic commit + push per iteration. .evidence/I### force-tracked in each commit.
- Close gates: any pin move NOT pre-registered = C1 straight revert, not re-pin.
- Phase 4 (Chain Lightning/Beam) + Phase 5 (Phase Shift) remain DEFERRED without user sign-off -
  do NOT open them.

## Byte-state table (verified at I761)

- BOM + LF, trailing LF: AGENTS.md / production/epics.md / production/iterations.md (1 pre-existing
  lone CR - leave it) / production/stories.md / production/timeline.md.
- BOM + LF, NO trailing newline: CHANGELOG.md.
- NO BOM, CRLF, NO trailing newline: production/session-state/active.md.
- NO BOM, CRLF, trailing CRLF: production/HANDOFF.md (this file).
- NO BOM, LF, trailing LF: production/scope-check-*.md.
- CHANGELOG edit rule: replace the line-3 header "## [Unreleased] - I<prev>: ..." with the I<new>
  narrative, then insert a new " - I<new>: ..." bullet as line 4 (the I<prev> bullet already exists,
  do not duplicate). Player-facing prose in the header, measurement telegraph in the bullet.
