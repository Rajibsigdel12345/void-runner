# Scope check + close record - E115 (G3: content milestone 1, encounter ecosystem)

## Epic definition (opened I712, FROZEN)
E115 = content milestone 1, per improvement-void-runner-more-content.md
section 13 (the P0 "recommended first milestone - expand the encounter
ecosystem"): enemy roster audit -> 3 new enemy archetypes + 1 new boss +
intentional wave compositions (the encounter layer). Assets ALLOWED here
(unlike E111-E114): 4 new Blender GLBs (3 enemies + 1 boss) through the
I609/ST-574 encoding pipeline.

Excluded (section 13 explicit list + user scope): new weapons, new
environments, new arcade modes, permanent progression, large-scale
refactoring unrelated to encounter support. The 10-lever tuning set stays
FROZEN at its E110 state untouched (P2 6.0 / P3 2.6 / Q1 0.7 / R1 3.0 /
S1 0.67 / G1 5.0 / K1 6.0 / T1b 18 / K1b 0.9, enrage 9). Waves 1-18 sim +
rng stay bit-identical: all new content gates at wave >= 20 (the three new
enemies' firstWave) or wave >= 15 (Wraith, at the existing boss cadence) -
the causal / playframe pins (pilot dies wave 2) are untouched.

Roster audit (source-verified, I712): the 13-ship fleet + 2 bosses cover:
fast flankers (stinger, phantom, wasp), ranged pressure (sentry, gunship,
sweeper), armored tanks (warden, hauler, bulwark), self-shield (bulwark
only), splitter boss (Splicer). Gaps = the roles the content plan names:
Artillery Drone (nothing holds distance past 15 u), Shield Carrier / escort
(nothing protects another enemy), Disruptor (no debuff enemy), and the boss
archetype The Wraith - Pursuer (Monolith = stationary heavy, Splicer =
spiral splitter; no pursuit boss). FROZEN selection: BATTER (artillery
kiter), AEGIS (shield escort), PULSE (disruptor), WRAITH (pursuer boss).

## Phases
- I712 / ST-664 (this round): open + scope check (docs-only; this doc
  FROZEN).
- I713 / ST-665: BATTER (artillery kiter) - FIRST GLB landing; the
  pre-registered ceiling check runs here.
- I714 / ST-666: AEGIS (shield escort).
- I715 / ST-667: PULSE (disruptor); palette gate = in-game ladder audit vs
  sentry (the I381/I383 method).
- I716 / ST-668: WRAITH (pursuer boss; the % 3 rotation in game.js).
- I717 / ST-669: encounter layer (src/core/encounter.js + waves wiring).
- I718 / ST-670: G115.0 close (fresh kit from .evidence/I711/; 6/6 gate;
  30-seed sanity sweep band 71500 vs the sweep683 baseline [reach13 10/30
  / SPLICER 3/30] - MEASUREMENT only, the tuning program ended at E110).

Each phase = ONE atomic commit + push (house pattern).

## Data (source-verified, disk-confirmed at I712)
- Boss rotation: game.js L621-655 spawnBossForWave: L623 campaign
  early-return; L624 `wave % b.everyWave !== 0 || this.boss` guard; L626
  `const useSplicer = this.bossSpawnCount % 2 === 1;` (the % 2 line being
  changed); L635-641 Monolith Prime (campaign final) branch; L642-648
  variant branches; L652 `bossSpawnCount++`; L654
  `emit('bossSpawn', {pos,wave,hp,kind})`. Endless bosses every 5 waves
  (cfg.boss.everyWave 5) -> waves 5, 10, 15, ... alternate
  Monolith/Splicer today.
- NEUTRAL idiom: director.js L41-43
  `NEUTRAL_ADJ = Object.freeze({wave:0, lull:false, p:0, L:0, d:1, b:1, drop:1, mod:'none', reason:'off'})`
  - the encounter layer reuses this no-alloc / no-log / no-rng idiom.
- Ship accel hook: ship.js L20 `step(dt, thrust = v2(), aimPoint = null)`;
  L22-23 `vel += thrust * c.accel * dt` - the PULSE slow applies to c.accel
  via one new ship state (slowFactor/slowUntil).
- Wave-start application sites: waves.js L164 / L219
  `this.toSpawn = this.activeAdj ? Math.round(this.contentFor(this.wave) * this.activeAdj.d) : this.contentFor(this.wave);`
  (normal intermission L161-169 + stall-advance L217-225); L231-235
  `_modFor` (breather waves mod-free, ST-092/ST-242).
- Existing enemy config blocks (config.js; for spawn constraints + the
  ladder audit): warden L353 (armor 6 + hp 12, 400 pts, r 1.7, speed 2.4,
  turn 1.5, splitCount 2, renderLumaGain 3.13) / mine L387 (W5, 150, 0.9,
  1, 10) / drone L402 (W8, 200, 0.7, 1, 6) / stinger L418 (W7, 250, 0.8,
  1, 2) / hunter L443 (W6, 300, 0.8, 1, 2) / gunship L472 (W8, hp 10, 600,
  1.6, 1, 1) / sentry L503 (W11, hp 3, 1.1, 2, 2) / wasp L538 (W12, hp 1,
  100, 0.45, 3, 6) / pod L565 (W13, hp 4, 300, 1.2, 1, 2) / phantom L590
  (W13, hp 2, 250, 0.5, 1, 2) / hauler L625 (W16, hp 12, 400, 1.1, 1, 1) /
  bulwark L656 (W17, hp 18, 500, 1.2, 1, 1; shieldArc 0.8727 [~50 deg], 6
  negations -> 1.5 s stun, bolt 6.0 s, cap 18) / sweeper L689 (W18, hp 3,
  225, 0.9, 1, 2) / beacon L718 (W19, hp 8, 750, 1.4, 1, 1).
- Fleet test pins: tests/assetPerf.test.js L50-56 BUDGET
  {totalFilesKB:4496, totalGeoKB:7512, perFileKB:1605, totalTris:206655,
  perFileMats:5} (each field carries an [I### RE-PIN WITH MEASUREMENT old
  -> new] chain; new pins PREPEND) + L58 count test 'exactly 34 GLB assets
  (32 models + arena ring)' + L59 comment. tests/assetGlbs.test.js L23
  BUDGETS (per-asset), L24 MAX_FILE_BYTES 1890000; per-asset pattern:
  remaster4Bake(file, key) -> fileSize cap -> meshStats -> node names +
  count (flat set) -> mat names + count -> totalTris == BUDGETS.x ->
  per-prim tris exact -> primExtents 10% bands.
- GLB smoke known set (I711): {glbCount:34, readyN:34, totalTris:206655,
  meshes:69, badFloats:0, consoleErrN:0, consoleWarnN:0, state:PLAYING} -
  meshes = unique-geometry (buffer-level) count -> +9 expected at close
  (2+2+2+3 from the frozen node sets).
- Ship top speed 14 u/s (the BATTER catchable-backoff math).

## BATTER (I713, ST-665) - artillery kiter
Role: the only enemy that holds distance past 15 u (roster gap 1). Player
response: close, dodge the aimed heavy bolt, or trade.
Behavior (FROZEN):
- Strafe band: holds 17-22 u from the ship (tangential orbit).
- dist < 15 u -> back off at <= 4.0 u/s (catchable vs the ship's 14 u/s -
  the player can always close).
- dist > 24 u -> re-approach.
- Attack: 1.1 s charge telegraph (glow + scale-up) -> one heavy aimed bolt
  7.0 u/s, boltRadius 0.45; cooldown 2.8 s.
Stats (FROZEN): hp 8 / r 1.3 / 450 pts / firstWave 20 / perWave 1 /
maxConcurrent 1 (pool 3, start hidden).
Palette (pre-audit; the ladder audit at landing is the gate): body
0xe280a8 rose (luma ~162, hue ~335.5; clears wasp ~175 by Delta-luma 13
and drone ~180 by Delta-18) + dark 0x5c3346 + threat-red telegraph.
Asset: assets/enemy_batter.glb - nodes VR_Batter_Hull + VR_Batter_Barrel
(2 nodes / 2 materials), tri aim ~1,800 (1,500 + 300) / hard cap 2,400 /
file <= 200 KB.

## AEGIS (I714, ST-666) - shield escort
Role: first enemy that protects ANOTHER (roster gap 2; the content plan's
Shield Carrier, escort variant). Player response: pick the escort off
first or break through the arc.
Behavior (FROZEN):
- Guard target = the nearest LIVING non-boss enemy as ESCORT; if none is
  alive, the spawn is skipped (early-return BEFORE any rng draw - no
  waste).
- Orbit 2.5-3.5 u behind the escort at 3.0 u/s (escort-relative).
- 60-degree negation arc THROUGH the escort (bulwark-style: bullets
  entering the arc on the far side of the escort are negated;
  negations++).
- 8 negations -> 1.8 s stun (no shield, no move) + one slow bolt; then the
  negation counter resets.
- Escort dies -> panic flee (radial away) -> self-destruct at 4 s (visual
  burst + destroy SFX only; no damage).
Stats (FROZEN): hp 3 / r 0.9 / 350 pts / firstWave 22 / perWave 1 /
maxConcurrent 1 (pool 3, start hidden).
Palette (FROZEN): body 0x66a8bc ice-cyan (luma ~150, hue ~194) + dark
0x2c4a55; arc emissive <= 1.0; stun telegraph threat-red.
Asset: assets/enemy_aegis.glb - nodes VR_Aegis_Body + VR_Aegis_Shield
(2/2), tri aim ~1,600 (1,200 + 400) / hard 2,200 / file <= 200 KB.

## PULSE (I715, ST-667) - disruptor
Role: first debuff enemy (roster gap 3). Player response: prioritize or
evade the ring before it crosses.
Behavior (FROZEN):
- Drift in at 1.2 u/s, then anchor (stops).
- 1.4 s telegraph (core glow + ring pre-scale) -> ring expands at 10 u/s
  out to 14 u.
- Ring crossing the ship -> ship accel x 0.55 for 1.3 s, NO damage (ONE
  new ship state: slowFactor/slowUntil applied to c.accel in ship.step).
- Cooldown 4.5 s; max 1 ring in flight.
Stats (FROZEN): hp 2 / r 0.8 / 250 pts / firstWave 24 / perWave 1 /
maxConcurrent 2 (pool 4, start hidden).
Palette (FROZEN fix - original candidate rejected): original 0x8a8f3a
(luma 131.8, hue 63.5) REJECTED - AND-rule collision vs sentry (rendered
p50 luma ~137-140, hue ~41): Delta-luma 5.2 < 10 AND Delta-hue 22.5 < 40.
Frozen acceptance: PULSE rendered p50 luma in [150, 158] (Delta >= 10 vs
the sentry upper bound 140) OR hue >= 81 deg (Delta >= 40 from 41) -
EITHER axis suffices. Candidate 0x99a03c (luma ~151, hue ~64) is accepted
ONLY IF the I381/I383-method in-game ladder audit (run at I715, rendered
p50 in the actual pipeline) confirms it; otherwise one re-bake iteration
(risk noted). Dark 0x3d4020; ring identity-hue, threat-red in the final
0.4 s.
Asset: assets/enemy_pulse.glb - nodes VR_Pulse_Core + VR_Pulse_Ring (2/2),
tri aim ~1,400 (1,100 + 300) / hard 2,000 / file <= 200 KB.

## WRAITH (I716, ST-668) - pursuer boss
Role: 3rd boss variant (content plan section 5 boss archetype 3: The
Wraith - Pursuer; fast, repositioning, tests tracking + aim; telegraphed,
never instant).
Implementation (FROZEN):
- src/core/wraith.js, kind 'wraith'. HP: wraithHpForWave(wave) =
  min(100, 70 + floor((wave-5)/5) x 8) -> W15 debut = 86.
- Rotation: game.js L626 `const useSplicer = this.bossSpawnCount % 2 === 1;`
  -> 3-way `const variant = this.bossSpawnCount % 3` (0 = Monolith /
  1 = Splicer / 2 = Wraith). L623 campaign early-return + L635-641 Prime
  branch UNTOUCHED. Pre-registered intent: the % 3 change reassigns every
  endless W15+ variant (W15 was Splicer, becomes Wraith; W20 Monolith;
  W25 Splicer; ...) - intended content change; the causal pins die at wave
  2, before the first boss, so markers stay EXACT.
- Behavior: homing 4.2 u/s, turn 2.4 rad/s. Every 2.2 s: 3-bolt lead burst
  at 10 u/s, boltRadius 0.22. Every 3.5-4.5 s: 0.7 s phase-lock
  telegraph (lock-on glow) -> BLINK to 18-24 u away at a random +50-80
  deg off the current ship vector.
- Blink constraints (FROZEN): no blink < 3 s after the previous blink;
  max 1 blink in flight; post-blink position never < 10 u from the ship;
  0.5 s settle after landing (not a valid target window).
- Death: 3 M rocks; 1100 pts; radius 3.0.
- Visuals: magenta rim 0xd84bff (hue ~287; distinct from Monolith 0x9a5bff
  and Splicer 0x2dd4bf - audit at landing) + hull 0x3a2f4a.
Asset: assets/boss_wraith.glb - 3 nodes: VR_Wraith_Hull (~1,800) +
VR_Wraith_Crown (~600) + VR_Wraith_Core (~400) = 2,800 aim / 3,600 hard /
file <= 240 KB.

## Encounter layer (I717, ST-669)
- src/core/encounter.js - PURE (no three, no DOM), unit-testable.
- API: encounterForWave(runSeed, wave, cfg) -> {archetype, extras,
  rockMult} or the FROZEN NEUTRAL shared object (no alloc / no log / no
  rng - the director.js NEUTRAL_ADJ idiom) when wave <
  cfg.encounter.firstWave (20) or disabled or replayMode.
- Randomness: a LOCAL `new RNG(derivedSeed)` derived from (runSeed, wave)
  - never the shared this.rng; identical (runSeed, wave) -> identical
  encounter (determinism pin).
- cfg.encounter = {firstWave: 20, minGap: 2, mixedWeight: 0.25}.
- FROZEN archetype table (extras = extra spawns ON TOP of the standard
  wave content; rockMult scales the wave's rock spawns):
  - SWARM: wasp +2 / drone +1 / rock 0.8
  - SIEGE: gunship +1 / hauler +1 / batter +1 / rock 1.25
  - AMBUSH: phantom +1 / stinger +1 / pulse +1 / rock 1.0
  - HUNTER: hunter +2 / aegis +1 / rock 0.9
  - ELITE: warden +1 / aegis +1 / batter +1 / rock 1.1
  - MIXED: no extras / rock 1.0 (the 0.25 mixedWeight keeps baseline
    waves in the mix)
- No same archetype within minGap 2 waves (archetype memory in waves.js).
- New-type extras clipped by firstWave (no aegis < 22, pulse < 24,
  batter < 20).
- Application: wave-start only. New enemies via _spawnBatter/_spawnAegis/
  _spawnPulse with early-return BEFORE any rng draw (self-caps: the
  existing spawn() returns null when a type is full). Existing-type extras
  = extra calls into the existing spawners. rockMult rides the existing
  modifierFor/_modFor chain (waves.js L231-235; breather waves stay
  mod-free per ST-092/ST-242).
- tests/encounter.test.js - 6 FROZEN classes: (1) NEUTRAL below firstWave
  / disabled / replay; (2) determinism deep-equal across two
  constructions; (3) pinned sequence: seed 71501, waves 20-49 (recorded
  at implementation); (4) 30-seed distribution: no archetype > 40%;
  (5) clipping: no aegis < 22, pulse < 24, batter < 20; (6) boundedness
  vs the frozen table (extra counts + rockMult values from the table
  only).

## Shared implementation constraints (all phases)
- Procedural fallback MANDATORY (the existing per-type fallback pattern).
- Pools start hidden (0 draw calls at boot; the warm gate compiles them).
- No new SFX (reuse the destroy/alarm/bossWarn families).
- strings.js en/zh/ja + strings.test.js GAIN pins: kill-feed / banner
  names (BATTER / AEGIS / PULSE / WRAITH).
- All _spawnX() early-return BEFORE any rng draw.
- GLB contract (house): VR_ node naming, NEUTRAL COLOR_0 bake (grayscale
  in [0.30, 1.55] for the identity palette), flat node set (no root
  group), Y-up, no rig, <= 3 materials, per-node tri pins + 10% extent
  bands WITH MEASUREMENT at every landing (glbtris608.cjs + probe).
- ONE atomic commit per phase; C1 = git restore the phase's files.

## Frozen constraints honored
- The 10-lever tuning set FROZEN at E110 is untouched (no config lever
  moves in E115).
- Waves 1-18 sim + rng bit-identical: (a) new enemies firstWave >= 20,
  (b) encounter NEUTRAL below 20, (c) early-return-before-rng + local
  PRNG, (d) Wraith = 3rd boss variant at wave 15, the causal pilot dies
  wave 2.
- Pin safety (why the 5 gameplay markers + pwa491 stay EXACT): causal483
  = the demo pilot reseed(30201) dies wave 2 (31.18 s, 63 kills, 171
  shots, 13,350 pts); causal495 = the same x 3 arms; playframe483 A =
  MENU-window reseed 71200 (22/92,435 + P 11/2,076); playframe491 B =
  reseed 71201 wave-1-only ~3 s (52/200,808); pwa491 = 11/11, no
  gameplay.
- Endless invariants: campaign code untouched (L623 + the Prime branch);
  replay mode gets NEUTRAL encounters.

## Per-story acceptance + test pins
- ST-665 (I713): GLB contract per-asset pin block (BUDGETS entry, file
  cap, nodes / mats, per-node tris, extents) + assetPerf BUDGET prepend +
  count test 34 -> 35 + glbsmoke clone + npm test green + build + dist
  B0/B1 WITH MEASUREMENT + the ceiling check (pre-registered rule) +
  headless probe (batter visible wave 20+, 0 console errors / NaN,
  ladder audit render) + batter behavior unit tests (backoff band, bolt
  cadence, early-return-before-rng).
- ST-666 (I714): same pin pattern (35 -> 36) + aegis tests (escort pick,
  arc negation 8 -> stun, escort death -> flee -> self-destruct,
  spawn-skip with no living non-boss).
- ST-667 (I715): same pin pattern (36 -> 37) + palette gate: the
  rendered-p50 ladder audit vs sentry passes the frozen acceptance (luma
  in [150,158] OR hue >= 81) + pulse tests (anchor, ring expansion, slow
  state 1.3 s, cooldown, max 1 ring).
- ST-668 (I716): same pin pattern (37 -> 38) + wraith tests (hp formula
  W15 = 86, rotation % 3 mapping, blink constraint set, burst cadence,
  3-rock death) + campaign / Prime path regression (campaign
  early-return unchanged).
- ST-669 (I717): the 6 frozen encounter test classes + waves-wiring
  regression (breather mod-free, wave-start-only application) + no new
  SFX / strings GAIN pins.
- ST-670 (I718): close gate per the Gate-impact section; 30-seed sweep
  band 71500 = MEASUREMENT only (no gates - the tuning program ended at
  E110); CLOSE FLOOR E115 = effective ceiling - fresh dist; cut ladder
  only if < 102,400 B.

## Gate impact (G115.0, PRE-REGISTERED)
- 5 gameplay markers + pwa491: ALL EXACT, zero re-pins (pin safety above).
- fleet628: DOCUMENTED RE-PIN WITH MEASUREMENT - 34/34 -> 38/38 GLB,
  206,655 -> measured t, meshes 69 -> 78 EXPECTED (69 + 2 + 2 + 2 + 3 from
  the frozen node sets; re-verified on disk at close - the harness reports
  the unique-geometry count).
- Per GLB landing (I713-I716): assetPerf BUDGET chain prepend
  (totalFilesKB / totalGeoKB / totalTris) + count test 34 -> 35 -> 36 ->
  37 -> 38 + glbsmoke occurrence-asserted clone (glbCount / readyN /
  totalTris / meshes) + assetGlbs NEW block (BUDGETS entry + file cap +
  nodes / mats + per-node tris + extents). perFileKB 1605 / perFileMats 5
  stay unless measured otherwise (each new file <= 240 KB << 1.605 MB;
  each <= 3 materials).

## Byte budget + pre-registered ceiling renegotiation
- Rate: ~17 B/tri (I695 precedent: 5,410 t -> +92,824 B).
- GLBs at aim: batter ~1,800 t + aegis ~1,600 t + pulse ~1,400 t + wraith
  ~2,800 t = 7,600 t -> ~130 KB total (hard caps 200/200/200/240 KB).
- Code (3 enemy modules + wraith + encounter + wiring + strings + tests):
  ~40-45 KB.
- Total projection: ~170-220 KB vs the 324,829 B headroom to the close
  target (7,400,000 - 102,400 - 7,072,771).
- PRE-REGISTERED RULE (E69 section 5 pattern, AGENTS quality bar item 4):
  at the FIRST GLB landing (I713), measure B0/B1, project all 4 landings
  forward; if the projected final dist > 7,297,600 B (close target),
  re-pin the ceiling 7,400,000 -> 7,600,000 B WITH MEASUREMENT in the same
  iteration (the E75 D3 precedent re-registered 6,100,000 -> 7,400,000 the
  same way). If the total growth stays <= ~225 KB, the ceiling stays
  7,400,000.

## Cut ladder (G115.0 only, if the close floor < 102,400 B)
- C1: PULSE procedural-only (drop the GLB, keep the behavior).
- C2: AEGIS procedural-only.
- C3: Wraith GLB -> the boss.glb retint fallback (the I553 pattern).
- C4: BATTER procedural-only.
- C5: encounter layer off (MIXED only) - keeps the 4 new types, loses the
  compositions.

## C1 revert plan
Each phase = ONE atomic commit; C1 = git restore the phase's touched files
(byte-identical, house pattern - the sweep644/647/649-668 precedent).

## Scope fit / cut / deferral / risks (cgs-scope-check contract)
- Scope fit: FITS section 13 exactly (tasks 1-8 all covered: the audit in
  this doc; the 3 archetypes BATTER/AEGIS/PULSE; the 1 boss WRAITH; the
  compositions = the encounter table; determinism = the 6 frozen test
  classes; "test an encounter independently" = the pure-core
  encounterForWave unit tests; the human-playtest exit criterion = the
  device-qa checklist + the I718 sanity sweep).
- Cut option: the 5-rung ladder above (each rung keeps the behavior and
  drops only the GLB or the layer).
- Deferral: content plan phases 4-7 (weapons, power-ups, arenas, modes)
  -> E116+; the Brood Carrier + Singularity bosses (section 5 archetypes
  2 and 4) -> E116+ boss variety; the Splitter / Armored-Brute roles
  (section 3) are already covered (Splicer splits; warden / hauler
  armored) - no action.
- Risks: (1) PULSE may need a 2nd bake cycle if 0x99a03c fails the
  rendered audit (budgeted in the I715 story); (2) GLB size overrun ->
  the E89/E93 trim-ladder precedent (re-bake with lower subdiv) - the hard
  caps are the gate; (3) the fleet628 re-pin is expected and
  pre-registered (not a failure); (4) encounter extras vs per-type
  maxConcurrent self-caps -> extras clip silently (bounded, by design);
  (5) the % 3 boss rotation reassigns W15+ variants - intended,
  pre-registered; the campaign + Prime paths are untouched.
- Verification evidence (this round): source facts verified on disk at
  I712 (game.js L621-655; config.js enemy blocks; director.js L41-43;
  ship.js L20-23; waves.js L164/219/231-235; the two test pin files; the
  I711 glbsmoke known set). Docs-only round: zero src, dist
  byte-identical 7,072,771 B / 209, npm test 1,298/1,298 unchanged.
- Next owner: I713 / ST-665 BATTER (the first GLB landing - the
  pre-registered ceiling check runs there).
