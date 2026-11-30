# Scope check + open record - E121 (G121.0: Power-ups, the second wave)

## Summary (Epic definition, opened I748, FROZEN)
E121 = content plan Phase 5 (Power-ups and temporary abilities, P1).
improvement-void-runner-more-content.md section 7 lists seven power-up candidates. Seven pickups
already ship (rapid, spread, shield, bomb, magnet, overdrive, slowmo). Auditing the list against
what is real:
- Overdrive (score x2, 6 s) - SHIPS (ST-057).
- Magnet Field - SHIPS (ST-177).
- Emergency Shield - SHIPS (the shield pickup).
- Overcharge (weapon damage x2, 8 s) - GAP. This epic.
- Drone Companion (orbiting support drone, 10 s) - GAP. This epic.
- Nova Burst (radial blast) - REJECTED: the shipped BOMB already shatters every rock on screen
  AND buys 1.0 s of invulnerability, a strict superset of a ship-centered radial blast. A nova
  would let the bomb dominate; the nova is dead weight.
- Phase Shift (pass hazards) - DEFERRED: pass-through is de-facto invulnerability, the exact thing
  the plan's own requirements say not to build; the aegis/wraith/wreck collision blast radius is
  also undefined.

E121 ships the two genuine gaps, both wave-gated so the early run is untouched:
- Overcharge, firstWave 4, drop weight 10 (0 below wave 4).
- Drone Companion, firstWave 8, drop weight 8 (0 below wave 8).

Code-only. No new GLB (procedural glyphs + one procedural drone mesh), no new SFX (house rule).
CEILING 7,600,000 B holds.

## Phases
- I748 (ST-700) - OPEN: this file + 7-doc bookkeeping. docs-only.
- I749 (ST-701) - Overcharge: weapon damage x2 for 8 s.
- I750 (ST-702) - Drone Companion: one orbiting drone auto-fires the nearest rock/ship for 10 s.
- I751 (ST-703) - G121.0 CLOSE: clone kit from .evidence/I747/ -> run_close751.cjs + sweep751.mjs
  band 75100, 30 seeds, MEASUREMENT ONLY (tuning ended E110). CLOSEGATE751 6/6. CLOSE FLOOR =
  7,497,600 - final dist. ONE commit + push.

## Data (source-verified, disk-confirmed at I748)
- dist 7,371,412 B / 230 files; CEILING 7,600,000 B; close target 7,497,600 B; headroom 126,188 B.
- npm test 1,478/1,478. HEAD fb7d5de.
- src/core/powerups.js: POWERUP_TYPES (7, frozen), TIMED (6, frozen, all but bomb), pickType() =
  ONE weighted RNG draw, "zero-weight types never roll", maybeDrop(pos, dropMul) (2 args today),
  timeLeft init in the constructor AND in clear().
- src/core/config.js powerup (L1148): weights {rapid 20, spread 20, shield 15, magnet 15, bomb 10,
  overdrive 10, slowmo 10} sum 100; a types table; no firstWave, no waveWeights today.
- src/core/game.js: fireWeapon() L567 extra.dmg seam (ST-694); maybeDrop called at EXACTLY two
  sites - L608 (bombBlast) + L659 (_applyRockHit), both rock-kill paths, both wrapped in the
  bossrush drops=false guard; get wave() = this.waves.wave (L111).
- src/render/powerupMesh.js: TYPES {color,emissive,make} + LETTERS (R/S/H/B/M/O/T); per-type GLB
  emblems optional (procedural fallback).
- src/render/hud.js: PU_STYLE {letter,color} drives the timer chips; timeLeft[t] read per frame.
- src/render/bulletPool.js: setLevel(level, overdrive) recolors the shared head + trail.
- src/core/strings.js: hud.pu.* in en (L111) / zh (L393) / ja (L666).

## ST-701 (I749) - Overcharge  [FROZEN]
Weapon damage x2 for 8 s. A late-run offense pickup.
- config: powerup.types.overcharge { dur: 8, mult: 2 }.
- powerups.js: POWERUP_TYPES += 'overcharge'; TIMED += 'overcharge'; timeLeft (ctor + clear) +=
  overcharge: 0.
- Wave-gated weight WITHOUT touching the base 7/100 table (pin-safety load-bearing): new
  config.powerup.firstWave { overcharge: 4, drone: 8 } + config.powerup.waveWeights
  { overcharge: 10, drone: 8 }. pickType(wave) adds waveWeights[t] only when wave >= firstWave[t];
  below the gate the type's weight is 0, so the base table is bit-identical (ONE RNG draw, same
  total 100) and dropTable.test.js (7 types, sum 100) needs no edit.
- game.js: thread this.wave into both maybeDrop sites (3rd arg); fireWeapon multiplies extra.dmg
  by pt.overcharge.mult when powerups.active('overcharge').
- Scope of the multiplier: the player's cannon/rail/missile/plasma only. NOT drone bullets, NOT
  the bomb, NOT enemy weapons.
- Render: powerupMesh glyph violet 0xb06bff TetrahedronGeometry(0.55), letter C; hud PU_STYLE
  overcharge { letter C, color #b06bff }; fx.palette.pickup.overcharge 0xb06bff (collect sparkle);
  bulletPool setLevel gains an overcharge flag -> head + trail lerp to a hot white-gold
  (fx.palette.bulletOvercharge), render-only.
- Strings: hud.pu.overcharge en OVERCHARGE / zh 过载 / ja 過充電.
- Tests (fixed-seed): w<4 rolls bit-identical to the 7-type table; w>=4 overcharge reachable and
  rescales; refresh-never-stack; dmg mult on/off in a World fixture (rock-hit delta); no new RNG
  draw at the cap.

## ST-702 (I750) - Drone Companion  [FROZEN]
One orbiting gun-drone that hangs at the player's wing and shoots the nearest rock/ship for 10 s.
- config: powerup.types.drone { dur: 10, orbitR: 1.6, spin: 1.6, range: 10, interval: 0.5, dmg: 1 }.
- NEW src/core/droneAlly.js (DOM-free): deterministic orbit (angle advances by spin*dt; NO RNG in
  step). Target scan = nearest live rock, else nearest live ship, within range; fires a bullet
  every interval s on the cannon spec (dmg 1, bullet kind 'ally').
- game.js: a SECOND Weapons instance for the drone, bullets kind 'ally' folded into the EXISTING
  resolveBulletRocks / resolveBulletShips / resolveBulletAegis passes (so aegis negation applies).
  Drone kills score through the same onPlayerBulletHit pipeline (player shots, player score).
  No drone powerup drops (drops are rock-kill only).
- powerups.js: POWERUP_TYPES += 'drone'; TIMED += 'drone'; timeLeft += drone: 0.
- Render: powerupMesh glyph gold 0xffe08a thin torus ring, letter D; hud PU_STYLE drone
  { letter D, color #ffe08a }; fx.palette.pickup.drone 0xffe08a; drone = procedural octahedron
  0xfff3b0 (one pooled mesh, no GLB).
- Strings: hud.pu.drone en DRONE / zh 无人机 / ja ドローン.
- Tests: orbit is deterministic + no RNG in step; fires within range only; 'ally' bullets resolve
  against rocks/ships/aegis (negation applies); dur via timeLeft.drone; wave-gate w8.

## Documented cuts
- Nova Burst - REJECTED (bomb = strict superset).
- Phase Shift - DEFERRED (de-facto invulnerability vs the plan's own requirement; undefined
  aegis/wraith/wreck collision blast radius).
- No progression / meta layer in E121 (weapon levels + score already cover progression; the
  remaining content plan phases handle the rest).

## Shared implementation constraints
- Core stays DOM-free + three-free; tunables in config.js; all randomness in rng.js.
- ONE drop RNG draw preserved; zero-weight types never roll (I130); the base 7/100 table is
  bit-identical below the wave gates.
- The 10-lever pacing set is FROZEN (E110) - E121 does not touch pacing.
- No new GLB, no new SFX, no new boss, no new mode.
- bossrush drops=false already excludes both pickups from that mode.

## Gate impact (PRE-REGISTERED)
The six causal/pwa/fleet pins are all expected to stay EXACT (bit-identical):
- causal483 (pilot dies W2, 13,350) - wave 2 < wave 4 gate -> overcharge weight 0 -> bit-identical.
- causal495 (uv=3, 2,673) - early, below the gate.
- playframe483 A (MENU window, 92,435) + P (11/2,076) - no gameplay drops.
- playframe491 B (~wave 1, reseed 71201) - wave 1 < wave 4 -> bit-identical.
- pwa491 (11/11 static) - DOM; a chip-row touch is re-measured if it lands in a pin.
- fleet628 (37/37 GLB / 216,809 t / 78 meshes) - no new GLB.
If a pin moves it is a C1 revert, NOT a re-pin.

## Byte budget
- ST-701 ~+3-5 KB (powerups/config/game/mesh/hud/bulletPool/strings + tests).
- ST-702 ~+5-8 KB (droneAlly.js + wiring + tests).
- Total ~+8-13 KB -> projected close dist ~7,379,000-7,385,000 < 7,497,600.
- B0/B1 re-verify per story (line-ending drift guard).

## Cut ladder (G121.0 only, if CLOSE FLOOR < 102,400 B)
- C1 - gate overcharge/drone at w8/w12 (config-only) to shrink the late tail.
- C2 - drone dur 10 -> 8 / interval 0.5 -> 0.7.
- C3 - drop the overcharge bullet tint (-1 KB).
- C4 - defer Drone Companion (NOT viable without user approval; E116-C5 precedent).

## C1 revert plan
Each pickup is self-contained; reverting one is a git revert of its one commit. The wave param on
maybeDrop stays if the drone is kept (or is dropped with overcharge only if both revert).

## Scope fit / Recommendation
Plan section 5 requirements are met: each pickup is one word to understand, has a distinct
identity (damage vs extra gun), shows its duration in the chip row, refreshes (never stacks), and
drop rates cannot determine survivability (maxActiveDrops 1, 0.25 base, late wave gates). No
invulnerability, no unbounded damage. RECOMMEND proceed.

## Risks
- Bit-identical early path is load-bearing -> fixed-seed sub-gate test + EXACT pin checks per
  story.
- x2 damage is the same class as the shipped rapid/overdrive multipliers.
- Drone target scan is O(n) only while active; the 2nd bullet pool is capped by weapon.maxBullets.
- HUD +2 chips - verify the top-right row in SMOKE (short viewports).
- Line-ending drift -> B0/B1 per story.

## Next owner
I749/ST-701 (Overcharge) first. ONE atomic commit + push per story.