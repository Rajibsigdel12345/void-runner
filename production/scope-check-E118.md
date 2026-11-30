# Scope check + open record - E118 (G118.0: wave identity - composition across the funnel)

## Summary (Epic definition, opened I732, FROZEN)
E118 = improvement-void-runner-more-content.md Phase 2 (P0: "waves have
recognizable identities - composition over random spawns"). The only
intentional composition system in the game - the E115 encounter layer
(src/core/encounter.js, 6 archetypes of extra spawns + rockMult) - is DORMANT
IN REAL PLAY: cfg.encounter.firstWave is 20, but sweep731 (30 fresh seeds)
median death is wave 10, deepest run wave 14, no run past wave 16 - the
encounter layer never activates. Waves 1-19 have no composition identity
beyond the roster unlock ladder. E118 (a) re-gates the encounter layer from
w10 (= cfg.arenaBands.firstWave = cfg.waveEndless.first, the existing
"endgame begins" boundary from E117), (b) weights the archetype pick by the
two E117 arena bands so each band's waves lean into a different composition
register, and (c) makes the identity legible with a one-line wave-banner
sub-label (the I631 cleared-bonus sub-line mechanism).

ZERO new GLB (fits the 27,878 B headroom; code-only growth), ZERO new
enemies (the roster is complete enough for Phase 2's identity goal),
ZERO new SFX (house rule), endless-only (campaign + replay stay NEUTRAL via
the existing game.js L1693 guard), waves 1-9 bit-identical (NEUTRAL below
w10; the roster teach-ladder is the early identity), the 10-lever tuning set
FROZEN untouched (E110 final state), and the encounter pick stays a local
RNG of (runSeed, wave) - never the shared run stream (the warden extra's
placement draw is the one pre-existing shared-stream touch, unchanged).

Ponytail win: the encounter layer, the band table (cfg.arenaBands), the
banner sub-line mechanism (I631), and the locale machinery (STRINGS en/zh/ja)
all already exist. E118 is a re-gate + a weighted pick + one label line. No
new system, no new render pass, no new draw calls.

## Phases
- I732 / ST-684 (this round): open + scope check (docs-only; this doc
  FROZEN). Also: delete the two orphan fragment lines at the active.md tail
  (introduced by 5a5fba3 / I726, not by I731 - see iterations.md I732).
- I733 / ST-685: full-funnel encounter + band-weighted profiles
  (encounter.js weighted pick + cfg.encounter.firstWave 10 + profiles +
  tests/encounter.test.js).
- I734 / ST-686: identity banner sub-line (game.js wave payload +
  waveBanner.js + strings en/zh/ja).
- I735 / ST-687: G118.0 close (fresh kit cloned from .evidence/I731/; 6/6
  gate; 30-seed sweep band 73400 or 73500 MEASUREMENT ONLY [tuning program
  ENDED E110 - data, not a gate]; CLOSE FLOOR E118 re-measure).

Each phase = ONE atomic commit + push (house pattern).

## Data (source-verified, disk-confirmed at I732)
- src/core/encounter.js (4,583 B, pure, DOM-free): shared frozen NEUTRAL
  object (archetype 'NONE', no alloc below firstWave); FROZEN 6-archetype
  table: SWARM {wasp 2, drone 1; rockMult 0.8} / SIEGE {gunship 1, hauler 1,
  batter 1; 1.25} / AMBUSH {phantom 1, stinger 1, pulse 1; 1.0} / HUNTER
  {hunter 2, aegis 1; 0.9} / ELITE {warden 1, aegis 1, batter 1; 1.1} / MIXED
  {none; 1.0}; NON_MIXED = the 5 non-MIXED in that order; pickArchetype(r,
  mixedWeight, a0, a1): raw MIXED when r.next() < mixedWeight else uniform
  over NON_MIXED; a conflicted pick (same archetype within minGap) re-picks
  from the pool minus the two previous archetypes (MIXED never re-picked, so
  MIXED frequency stays exactly mixedWeight); per-wave LOCAL RNG
  ((runSeed ^ Math.imul(w, 0x9e3779b9)) >>> 0) - never the shared run RNG;
  the minGap memory is an ordered re-derivation walk firstWave..wave
  (stateless); NEW_TYPE_KEY clips aegis/pulse/batter extras below their own
  firstWave (data-driven from cfg).
- Encounters are endless-only: game.js L89 wires waves.onEncounter;
  L1692-1695 _encounterForWave returns null for campaign + replay.
- waves.js L167/L224: activeEnc = onEncounter(wave) (breather + normal
  paths); L168/L225 encMult = activeEnc.rockMult applied to the wave's rock
  toSpawn, skipped on breather waves.
- game.js L291: _spawnEncounterExtras(wv.startedWave) at wave start, after
  the standard spawners; L1701-1708 iterates extras; L1717-1753
  _spawnEncounterOne mirrors each type's standard spawner gates (firstWave +
  boss-wave skip list wasp/phantom/hauler/batter/aegis/pulse + _zoneAllows);
  the warden extra's rim placement draws the SHARED run RNG (the placement
  IS the spawn) - the only shared-stream contact in the layer.
- config.js (line refs disk-verified 2026-11-30): encounter block L266-277
  {enabled, firstWave 20 (L274), minGap 2, mixedWeight 0.25}; arenaBands
  L1632 {firstWave 10 (L1639), dustSeed 24801, bands: [to 19 Nebula Drift
  accent 0x8a7dff / to Infinity Debris Sea accent 0xffb457]}; waveEndless
  first 10 (L219-228).
- Roster firstWave table (disk-verified): hunter 6 / stinger 7 / mine 5 /
  gunship 8 / drone 8 / vortex 8 / flyer 9 / sentry 11 / wasp 12 / pod 13 /
  phantom 13 / hauler 16 / bulwark 17 / sweeper 18 / beacon 19 / batter 20 /
  aegis 22 / pulse 24; warden has NO firstWave (separate gate, L472).
  Consequence for band 0 (w10-19): SIEGE degrades to gunship until w16,
  AMBUSH to stinger until w13 then phantom+stinger (pulse clipped to w24),
  HUNTER to hunter x2 (aegis clipped to w22), ELITE to warden only, SWARM to
  drone until w12 then wasp V-packs + drone - every archetype degrades
  gracefully via the existing clip, no code needed.
- Banner: waveBanner.js startWave(n, mod, endless) builds parts[] into the
  sub-line text (the I631 cleared-bonus sub-line is the precedent); main.js
  L1148 consumes the 'wave' event (banner.showWave(e.data.n, e.data.mod,
  e.data.endless)); game.js L270 emits 'wave' {n, mod, endless}.
- Strings: src/core/strings.js STRINGS {en, zh, ja}; hud.mod.* precedent at
  en L106-109 / zh L369-372; t(key) fallback chain en -> ''.
- GATE FACT (drives the pre-registration): .evidence/I491/playframe491.mjs
  Part B = a 52-wave ENDLESS run (reseed 71201, 52/200,808, fx=high two-
  pass). Lowering encounter.firstWave 20 -> 10 makes w10-19 non-NEUTRAL and
  reshuffles the re-derivation walk that also feeds w20+ picks -> Part B
  WILL change.

## ST-685 (I733) - full-funnel encounter + band-weighted profiles
FROZEN design:
- cfg.encounter.firstWave: 20 -> 10 (aligns arenaBands.firstWave 10 +
  waveEndless.first 10).
- NEW cfg.encounter.profiles: array of 2 weight objects indexed by the
  arenaBands band index (arenaBands stays the SINGLE source of truth for
  band edges - no duplicated band table):
  - profiles[0] (band 0, w10-19, Nebula Drift - dark violet nebula,
    visibility-impairing register): {SWARM 2, SIEGE 1, AMBUSH 3, HUNTER 3,
    ELITE 1} - fast, multi-directional threats (plan: 7-10 "faster threats",
    11-15 "multiple roles in one wave").
  - profiles[1] (band 1, w20+, Debris Sea - dense belt): {SWARM 1, SIEGE 3,
    AMBUSH 1, HUNTER 1, ELITE 3} - sustained ranged pressure + target
    selection under obstacle density (plan: 16-20 "elite encounters").
- Band index for wave W: the first i with W < bands[i].to (bands cumulative
  from arenaBands.firstWave; W beyond the last to -> last band). When
  arenaBands is absent/disabled or W < arenaBands.firstWave: no profile ->
  legacy uniform pick (the current behavior, bit-identical sequence).
- pickArchetype(r, mixedWeight, a0, a1, weights): raw draw unchanged
  (r.next() < mixedWeight -> MIXED); otherwise ONE cumulative weighted draw
  over NON_MIXED in the frozen order (t = r.next() * total; walk the
  weights). Conflicted re-pick: same cumulative weighted walk over the pool
  minus the two conflicting archetypes. MIXED is never produced by a
  re-pick, so MIXED frequency stays exactly mixedWeight (invariant kept).
- minGap 2 and mixedWeight 0.25 unchanged. Determinism: same
  (runSeed, wave, cfg) -> same result; local RNG only.
- Tests (extend tests/encounter.test.js, currently 11): NEUTRAL below w10;
  w10-19 picks use profile 0 (30-seed sample: AMBUSH+HUNTER dominant);
  w20+ picks use profile 1 (SIEGE+ELITE dominant); cfg without arenaBands
  -> the legacy pinned w20-49 sequence (seed 71501) is UNCHANGED (guards
  the default path bit-for-bit); minGap holds under weights; 30-seed
  distribution cap <= 40% per archetype still holds; new-type clipping
  unchanged (no aegis < 22, no pulse < 24, no batter < 20); determinism
  across repeated calls.
- Files: src/core/encounter.js, src/core/config.js, tests/encounter.test.js.

## ST-686 (I734) - identity banner sub-line
FROZEN design:
- game.js L270 'wave' payload gains enc: the archetype string when
  waves.activeEnc exists AND the wave is not a boss wave AND the archetype
  is one of the 5 non-MIXED; otherwise null (boss waves, NEUTRAL, and MIXED
  get no sub-line - the boss banner already owns those moments).
- waveBanner.js startWave gains the 4th arg: one parts.push(t('hud.enc.' +
  enc.toLowerCase())) when enc is non-null. Same sub-line mechanism as the
  I631 cleared bonus. Zero new DOM nodes.
- Strings (5 keys x 3 locales): hud.enc.swarm 'SWARM' / '蜂群' /
  'スウォーム'; hud.enc.siege 'SIEGE' / '围攻' / '包囲'; hud.enc.ambush
  'AMBUSH' / '伏击' / '伏撃'; hud.enc.hunter 'HUNTER' / '猎杀' / '狩り';
  hud.enc.elite 'ELITE' / '精英' / 'エリート'.
- Files: src/core/game.js, src/render/waveBanner.js, src/core/strings.js.

## Shared implementation constraints
- Core stays pure (no three, no DOM); banner work is render-only.
- The warden extra's placement remains the layer's only shared-run-RNG
  contact; no other shared-stream draw is introduced.
- The standard spawner gates are untouched; _spawnEncounterOne keeps
  mirroring them (the clip does the wave-gating of extras).
- No SFX, no GLB, no new draw calls, no new DOM nodes.
- The 10-lever tuning set (E110 FROZEN) is untouched - this is composition,
  not pacing tuning.
- Campaign + replay paths stay NEUTRAL (existing guards, L1693 + the
  endless-only wiring at L89).

## Gate impact (PRE-REGISTERED)
- playframe491 Part B (52-wave endless run): DOCUMENTED RE-PIN WITH
  MEASUREMENT at G118.0 - w10-19 become non-NEUTRAL (weighted archetype
  picks, rockMult applied to w10-19 rock counts, warden extras may consume
  the shared rng) -> the A 22/92,435 + P 11/2,076 counters change.
  Precedent: playframe re-pins at I587/I621/I623/I634, all RE-PIN WITH
  MEASUREMENT with delta decomposition.
- playframe483: verify at G118.0 - if its Part B mirrors a long endless run
  the same documented re-pin applies; otherwise EXACT.
- causal483 (13,350) / causal495: pilots die wave 2 -> EXACT expected
  (encounter layer is w10+).
- pwa491 (11/11): EXACT. fleet628 (36 GLB / 213,413 t / 75 meshes): EXACT
  (no GLB).

## Byte budget
- I733: encounter.js ~+1.5 KB + config ~+0.8 KB + tests ~+2 KB source ->
  projected ~+2.5-3.5 KB minified.
- I734: banner + payload + 15 string keys -> projected ~+1.5-2 KB minified.
- Projected cumulative ~+4-5.5 KB -> dist ~7,274,000-7,275,500 < 7,297,600
  close target. CEILING STAYS 7,400,000 B; the 7,600,000 re-pin triggers
  only if running dist > 7,297,600 at a landing.
- CLOSE FLOOR E118 re-measured at G118.0; projected ~22-25 KB < 102,400 B
  floor -> DOCUMENTED ACCEPT expected (E116 32,421 B / E117 27,878 B
  precedent), cut ladder NOT expected to be invoked.

## Cut ladder (G118.0 only, if CLOSE FLOOR < 102,400 B)
- C1: drop the banner sub-line (ST-686 is self-contained: revert the
  banner arg + payload field + 15 string keys).
- C2: profiles -> flat (keep the full-funnel re-gate, drop the weighting -
  the legacy uniform pick).

## C1 revert plan
- C1 = revert of the single I734 commit (one file each: waveBanner.js,
  game.js, strings.js). Display-only - no gate re-pin needed unless the
  close gate catches the string bytes.

## Scope fit / Recommendation
- Plan Phase 2 P0 is exactly this epic. Waves 1-9 deliberately untouched:
  the roster teach-ladder IS the early identity (boss 5, mines 5, hunter 6,
  stinger 7, gunship 8, drones 8, vortex 8, flyer 9 - each config comment
  documents the teach order), and the house bit-identical invariant for
  pre-endgame waves holds.
- Deferred (documented, not scoped): weapons 2-3 (plan Phase 4), arcade
  modes (plan Phase 3), environment mechanics (plan Phase 6, "gradually").
- RECOMMEND: proceed - the gap is real (dormant layer + flat w10-19), the
  fix is small (re-gate + weights + one label), and it directly serves the
  user-prioritized atmosphere/obstacle work by giving the E117 bands a
  gameplay face to match their visual identity.

## Risks
- Warden extras at w10-19: the warden is a heavy threat, but the ELITE
  weight is 1/10 in profile 0 and the extra is guarded (non-boss waves only,
  one live warden at a time, standard placement do-loop).
- SWARM in w10-11 degrades to drone-only (wasp clips at w12) - graceful,
  data-driven, no empty-archetype state (the archetype still carries its
  rockMult + label).
- The playframe-B re-pin will be a large diff (52 waves) - decompose WITH
  MEASUREMENT at G118.0 (w1-9 bit-identical argument + archetype picks are
  locally re-derivable per wave, so the delta is attributable).
- Band-index coupling is one-directional: arenaBands owns the edges; if the
  bands ever gain a third entry, profiles[band] falls back to the legacy
  uniform pick (documented, tested).

## Next owner
- I733 / ST-685 (full-funnel encounter + band-weighted profiles; ONE atomic
  commit + push).