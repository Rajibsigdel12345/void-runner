# Scope check + open record - E120 (G120.0: Loadout & Arcade Modes)

## Summary (Epic definition, opened I741, FROZEN)
E120 = improvement-void-runner-more-content.md Phase 4 (P1: Weapons and
combat variety) + Phase 7 (P2: Arcade modes and replayability). (The
active.md line reads "Phase 4 weapons 2-3 / Phase 3 arcade modes";
Phase 3 = Boss variety. The arcade-modes phase is Phase 7 - the
"Phase 3" in active.md is a typo. E120 = Phase 4 + Phase 7.)

E115 gave the late run its enemy roster + encounter layer; E117-E119
gave the arena bands + identity + obstacles. The weapon is still the
single Auto-Cannon (wave-scaled L1->L2->L3) and the only run shapes
are endless / campaign / the daily seeded run. E120 fills the two
remaining P1/P2 content gaps the plan names: (a) 2-3 new selectable
weapons that fill real gaps (not redundant); (b) 2 new arcade modes
(Time Attack, Boss Rush) plus an audit-and-strengthen of the existing
Daily run (not a rebuild - the plan's own instruction).

The audit (below) drives the picks. The one existing weapon is a single
auto-cannon whose wave levels only change bullet COUNT/ARC/RATE (ST-122);
every bullet does 1 damage. "Spread" is already a POWER-UP (and L2/L3
spread by arc), so the plan's "Spread Cannon" candidate is redundant ->
rejected. The real gaps are: no high-single-target-DPS weapon, no
dedicated tracking weapon (magnet is a temporary power-up on your own
bullets, not a missile), and no area weapon. E120 adds Railgun
(pierce/precision) + Homing Missiles (tracking) + Plasma Launcher (AoE)
as a per-run loadout (default = Auto-Cannon), plus the Time Attack and
Boss Rush run modes.

ONE weapon = ONE story. ONE mode = ONE story. ZERO new GLBs (all bullets
procedural, existing pools). ZERO new SFX (house rule). Code-only ->
CEILING stays 7,600,000 B (no GLB landing -> no pre-registered re-pin;
re-verify B0/B1 per story). Default endless path stays bit-identical
(loadout default = Auto-Cannon; new modes gate behind explicit selection;
the causal/playframe pins hold). The 10-lever tuning set stays FROZEN
(E110).

Ponytail win: the firing pipeline (weapons.js fire/fireSpread/step/
compact), the ST-122 level-table shape, the magnet homing math
(CONFIG.weapon.homing.turn/range), the boss-spawn pipeline + rotation
(game.js L704-709), the run-mode plumbing (startRun(mode) +
world.setMode + the daily sub-mode at main.js L672-674), and the
replay/share metadata (mode + dailyKey) ALL already exist. E120 = 3
bullet-type extensions + 1 loadout picker + 2 run-mode flags + a few
config blocks. No new system shape.

## Phases
- I741 / ST-693 (this round): open + scope check (docs-only; this doc
  FROZEN).
- I742 / ST-694: loadout foundation + Railgun (the per-run weapon picker
  in the menu + weapon dispatch + per-weapon level tables + bullet
  dmg/pierce plumbing in weapons.js + the Railgun + strings en/zh/ja +
  tests + SMOKE). The big one - establishes the framework the other two
  weapons and the modes' run-start hooks build on.
- I743 / ST-695: Homing Missiles weapon (reuses the loadout framework;
  dedicated homing projectiles + cooldown/limited count).
- I744 / ST-696: Plasma Launcher weapon (AoE projectile + impact
  radius-damage pass).
- I745 / ST-697: Time Attack mode (+ the small Daily audit/strengthen
  folded in).
- I746 / ST-698: Boss Rush mode.
- I747 / ST-699: G120.0 close (kit cloned from .evidence/I740/; 6/6 gate;
  30-seed sweep MEASUREMENT ONLY; CLOSE FLOOR E120 vs close target
  7,497,600).

Each phase = ONE atomic commit + push (house pattern).

## Data (source-verified, disk-confirmed at I741)
- dist 7,354,100 B / 230 files (HEAD 3a1ab1e / I740, byte-identical);
  CEILING 7,600,000; close target 7,497,600; headroom 143,500 B;
  cut-ladder floor 102,400 B.
- Weapon is a single auto-cannon. config.js L149-165 weapon:
  fireInterval 1/5.5, bulletSpeed 34, bulletLife 1.1, bulletRadius 0.18,
  maxBullets 64, homing {turn 3, range 8} (= the MAGNET power-up, not a
  weapon). ST-122 levels: L1 {minWave 1, count 1, arc 0, rateMul 1.0} /
  L2 {5, 2, 0.16, 1.0} / L3 {10, 3, 0.34, 1.15}. Every bullet does 1
  damage (game.js onPlayerBulletHit -> weapons.markHit).
- Firing lives in src/core/weapons.js (Weapons: fire / fireSpread /
  markHit / step / compact / bullets), driven by game.js fireWeapon()
  L549 via weaponSpec() L140 + weaponLevel() L134 (highest level whose
  minWave <= wave). The new weapons hook here.
- Power-ups config.js L1088-1110: rapid / spread / shield / magnet /
  bomb / overdrive / slowmo. spread = a power-up (dur 8, count 3,
  arc 0.35) -> the plan's "Spread Cannon" is redundant (spread power-up
  + L2/L3 arc already cover wide-angle). REJECTED.
- Modes: world.mode = endless | campaign (game.js L99, setMode L153-154
  clamps non-campaign -> endless). startRun(mode) main.js L665; the
  daily sub-mode (L672-674) reseeds to dailyForDate. New run modes
  (timeattack/bossrush) gate behind explicit selection -> default
  endless bit-identical.
- Daily seeded run ALREADY EXISTS (Phase 7 "audit, don't rebuild"):
  src/core/daily.js dailyKey/dailySeed/dailyRng/dailyForDate (fnv1a of
  CONFIG.daily.salt 'daily:v2' + 'YYYY-MM-DD'); storage.js L85
  'voidrunner.daily' per-day best; replay.js L157-158 preserves
  mode='daily' + dailyKey; share.js imports fnv1a from daily.js; menu
  refreshDailyMenu (main.js L644-651) shows today's best. Reproducible
  (seed derived from the date) + integrity (share preserves the key).
  "Strengthen" = at most a small clarity/verify pass; NO global
  leaderboard (needs a backend = out of scope).
- Boss rotation game.js L704-709: variant = bossSpawnCount % 5 (0
  Monolith / 1 Splicer / 2 Wraith / 3 Brood / 4 Singularity) - the Boss
  Rush cadence override reuses this pipeline.
- Menu: menuModel.js (ST-510, Enter = continue/start); mode select
  rendered by main.js. The loadout picker + the 2 new mode entries are
  menu-side additions.

## ST-694 (I742) - Loadout foundation + Railgun
FROZEN design:
- Loadout model (the framework): the player chooses ONE primary weapon
  at run start (a small weapon picker in the menu, before the run).
  Default = Auto-Cannon (the existing weapon) -> the default endless
  path is bit-identical. The choice is a fixed per-run input (like
  mode/seed) stored in the replay metadata, so replays + the daily run
  (always Auto-Cannon) stay reproducible. Last pick is remembered as a
  convenience SETTING (localStorage), NOT progression - no unlock
  gating, no rarity, no inventory (out of scope, plan s11).
- weapons.js plumbing: extend the bullet with per-bullet dmg (default
  1) + pierce (default 0). markHit decrements pierce instead of always
  killing the bullet when pierce > 0. Per-weapon level tables (each
  weapon keeps the ST-122 shape: minWave/count/arc/rateMul +
  weapon-specific fields). weaponSpec() returns the chosen weapon's
  level table.
- Railgun: a single high-damage bolt, low cadence (fireInterval ~2-3x
  slower than the cannon), dmg 4-8, pierce 1-2 (punches through 1-2
  targets on a line), bulletSpeed high (instant-feel), bulletLife
  short, thin/long projectile render (distinct from the cannon dot).
  Level table scales dmg/pierce by wave. Distinct tactical role: best
  vs heavy single targets + bosses + dense lines; weak vs swarms (low
  volume, no AoE).
- Menu picker + dispatch: a compact weapon selector in the menu (Auto-
  Cannon / Railgun now; missiles + plasma added in later stories - the
  picker is data-driven off a small registry so ST-695/696 only add a
  registry entry). startRun threads the chosen weapon into the world.
- Strings: en/zh/ja for the picker labels + a one-time teaching toast
  (reuse the E113 first-boss toast mechanism; 3 keys/weapon).
- Files: src/core/weapons.js (dmg/pierce + per-weapon level tables),
  src/core/config.js (weapon registry + railgun table), src/core/game.js
  (fireWeapon dispatch + markHit pierce), src/render/ (rail bolt render,
  distinct from cannon dot), src/main.js (menu picker + startRun
  thread), src/core/strings.js, tests/weapons.test.js (+ new),
  tests/railgun.test.js.
- Tests: pierce math (bullet survives N hits), per-weapon level table
  resolution, loadout default = cannon (bit-identical argument),
  no-RNG-in-step unchanged, SMOKE probe.

## ST-695 (I743) - Homing Missiles
FROZEN design:
- Reuses the loadout framework (ST-694) - only a registry entry + a
  firing behavior + config + render + strings.
- Dedicated homing projectiles: slower than cannon bullets, turn toward
  the nearest enemy (reuse CONFIG.weapon.homing.turn/range math - the
  magnet steering, but as a WEAPON not a power-up), limited: a small
  magazine/cooldown (e.g. 3 in flight max, or a per-shot cooldown) so
  it's a deliberate tool, not an always-on. Level table scales
  count/cooldown by wave.
- Distinct role: best vs evasive/dashing targets + when accuracy is
  hard; weak vs big single HP (low per-shot dmg) and swarms (limited
  count).
- Files: weapons.js (homing step for missile bullets), config.js
  (missile table + registry), game.js (dispatch), render (missile trail,
  distinct), strings, tests (homing convergence, count cap,
  default-neutral).

## ST-696 (I744) - Plasma Launcher
FROZEN design:
- Reuses the framework. A slow, heavy projectile that explodes on impact
  (first hit or arena edge) for area damage in a radius
  (explodeRadius ~2.5-3.5), damaging all enemies in range (a small
  radius-damage pass over the rock + enemy fields). Low cadence. Level
  table scales radius/damage by wave.
- Distinct role: best vs clusters/swarms + splitting (one blast cracks a
  rock group); weak vs isolated single targets (overkill).
- Files: weapons.js (explode-on-impact + radius pass), config.js (plasma
  table + registry), game.js (dispatch + the one-time radius-damage
  resolve), render (plasma orb + a short expanding ring, ~1-2 draw calls
  per blast), strings, tests (blast radius math, single-blast
  determinism, no-RNG-in-step, default-neutral).
- Balance note (plan "no strictly-best weapon"): cannon = balanced auto
  / rail = precision / missile = tracking / plasma = AoE - each strong
  vs a different enemy mix; validated against early/mid/late waves per
  the plan's acceptance criteria.

## ST-697 (I745) - Time Attack (+ Daily audit/strengthen)
FROZEN design:
- New run mode timeattack (menu entry, startRun('timeattack'),
  world.setMode clamps to a time-attack flavor of endless). A fixed
  countdown (e.g. 180 s) shown in the HUD; the endless spawner runs the
  whole time; the run finalizes its score at T=0 (converts to GAME_OVER
  with the final score) regardless of remaining lives; lives still apply
  (dying early = game over early, as in endless). Reuses the endless
  wave director - no new content.
- Scoring rule is understandable: survive the clock, score as much as
  you can.
- Daily audit/strengthen (folded): confirm the daily seeded run is
  reproducible + the share preserves dailyKey (audit finding: YES -
  replay.js L157-158, share.js fnv1a). At most a 1-2 line clarity fix
  if the audit finds a gap (e.g. the share/badge text). NO global
  leaderboard (backend = out of scope). No new system.
- Files: config.js (timeattack.duration), game.js (countdown +
  finalize-at-0), main.js (mode entry + HUD countdown), render/HUD
  (countdown), strings, tests (finalize-at-0, lives-still-apply,
  default-neutral, daily-audit is a no-op verification).

## ST-698 (I746) - Boss Rush
FROZEN design:
- New run mode bossrush (menu entry). Consecutive boss encounters:
  collapse the boss cadence so a boss appears every "wave" (or every
  fixed few seconds), minimal intermission between bosses (limited
  recovery), reuse the boss pipeline + rotation (game.js L704-709
  Monolith/Splicer/Wraith/Brood/Singularity). Reduced recovery =
  short/zero intermission + optionally no power-up drops between
  bosses. Score = bosses defeated in order.
- Reuses the existing boss classes - no new boss, no new GLB.
- Files: config.js (bossrush cadence/intermission), game.js (boss-
  cadence override under mode 'bossrush'), main.js (mode entry + a
  "bosses defeated" HUD), strings, tests (cadence, rotation reuse,
  default-neutral).

## ST-699 (I747) - G120.0 close
FROZEN design:
- Kit cloned from .evidence/I740/ (markers/ 6 .out: causal483 / causal495
  / playframe483 / playframe491 / pwa491 / fleet628 [the 37/37 GLB /
  216,809 t / 78 meshes + wreck re-pin forward baseline]).
- 6/6 gate; sweep FRESH 30-seed band (738xx) MEASUREMENT ONLY (tuning
  ENDED E110 - data, not a gate). The new weapons/modes are player-
  optional + mode-gated, so the default endless runs in the sweep are
  bit-identical -> causal483/495 EXACT, playframe A/B EXACT (the sweep
  uses the default loadout = cannon; if the harness ever picked a new
  weapon/mode it's a documented re-pin - it will not).
- CLOSE FLOOR E120 re-measured vs close target 7,497,600.

## Shared implementation constraints
- Core stays pure (no three, no DOM); weapon/mode render is render-only.
- All randomness through the seeded src/core/rng.js; spawn-time draws
  only; NO RNG in any step (homing steering is a pure function of current
  state, not a per-frame draw).
- Default path bit-identical: loadout default = Auto-Cannon; timeattack/
  bossrush gate behind explicit selection; the daily run is always Auto-
  Cannon. The causal483/495 + playframe pins hold.
- The 10-lever tuning set (E110 FROZEN) is untouched.
- No new GLB, no new SFX (house rule), no roster change, no new boss.
- Determinism: a run's (seed, mode, weapon-loadout) fully determines it;
  stored in replay metadata (mode + dailyKey already are; weapon-loadout
  joins them).

## Gate impact (PRE-REGISTERED)
- No GLB lands -> CEILING stays 7,600,000 B, no re-pin. Close target
  stays 7,497,600.
- causal483 (13,350) / causal495 (uv=3): default-loadout endless runs ->
  EXACT expected (new weapons/modes are opt-in; the sweep uses the
  default cannon).
- playframe483 / playframe491 (A 22/92,435 + P 11/2,076 / B
  52/200,808): the default-loadout sweep runs stay bit-identical ->
  EXACT. If any harness path ever exercises a non-default weapon or a
  new mode, DOCUMENTED RE-PIN WITH MEASUREMENT (not expected).
- pwa491 (11/11): EXACT (static).
- fleet628 (37/37 / 216,809 t / 78 meshes): EXACT (no GLB).
- If the menu picker or mode entries change any pwa/DOM pin, that pin's
  marker is re-measured WITH MEASUREMENT at the close (declared, not a
  surprise).

## Byte budget
- ST-694 (loadout + railgun): weapons.js/plumbing ~+3-6 KB, config ~+1-2
  KB, render ~+1-2 KB, menu picker ~+2-4 KB, strings x3 ~+1-2 KB, tests
  (excluded from dist). -> ~+8-16 KB.
- ST-695 / ST-696 (each weapon): ~+4-8 KB each.
- ST-697 / ST-698 (each mode): ~+3-6 KB each (Time Attack a touch more
  for the countdown HUD).
- Projected total ~+30-60 KB -> dist ~7,384,000-7,414,000 B < close
  target 7,497,600 B (headroom 143,500 B). Clean close expected, no
  documented-accept, cut ladder not invoked. Re-verify B0/B1 WITH
  MEASUREMENT at each story.

## Cut ladder (G120.0 only, if CLOSE FLOOR < 102,400 B)
- C1: trim the newest/least-essential weapon's render/strings first
  (plasma is the last in, its AoE ring is the only multi-draw-call item)
  - ~-4-8 KB.
- C2: defer the second mode (Boss Rush) to E121 - ~-3-6 KB.
- Not expected to be invoked at the projected floor.

## C1 revert plan
- Each weapon is self-contained (config registry entry + a weapons.js
  behavior + render + strings). Reverting one weapon = remove its
  registry entry + its config block + its render branch + its strings -
  the loadout framework (ST-694) is independent and stays. No core
  revert needed beyond that hunk.

## Scope fit / Recommendation
- Plan Phase 4 (P1) "add a small number of weapons with distinct
  tactical purposes... initially select only two or three that fill
  gaps" - E120 adds exactly 3 (rail/missile/plasma) that each fill a
  confirmed gap; "Spread Cannon" rejected as redundant (spread is a
  power-up + L2/L3 arc), "Chain Lightning" + "Beam" deferred (higher
  impl surface: chain = multi-target instant resolution, beam =
  sustained-hold conflicts with the hold-to-fire cannon model).
- Plan Phase 7 (P2) "audit and strengthen the existing daily before
  creating overlapping systems" + "new modes must not fragment
  development before the primary mode is strong" - E120 adds 2
  genuinely-new modes (Time Attack, Boss Rush) that REUSE the endless
  wave director + the boss pipeline, and treats the Daily run as an
  audit (it already exists + is reproducible), NOT a rebuild.
- Acceptance criteria met: distinct tactical purposes (4-way loadout),
  no obvious best (each strong vs a different enemy mix, validated
  early/mid/late), readable (distinct projectile shapes + colors),
  meaningful upgrades (per-weapon wave level tables), deterministic +
  pool-backed + budgeted.
- Cut Option (if the full 3 weapons + 2 modes is too large for one
  epic): ship E120 = loadout + Railgun + Homing Missiles + Time Attack
  (2 clearest-gap weapons + 1 mode); defer Plasma + Boss Rush (+ any
  Daily-strengthen) to E121. The loadout framework (ST-694) is shared
  either way, so nothing is wasted.
- Deferral (to E121+, documented not scoped): Plasma Launcher + Boss
  Rush (if cut), the plan's Phase 5 power-ups (Overcharge etc. - a
  separate P1 phase), Phase 6 remaining arena candidates (Energy Storm /
  Deep Void), and the weapon candidates Chain Lightning + Beam.
- RECOMMEND: proceed. Every building block (firing pipeline, ST-122
  level shape, magnet homing math, boss pipeline + rotation, run-mode
  plumbing, replay/share metadata) already exists; E120 is 3 bullet-
  type extensions + 1 picker + 2 mode flags + a few config blocks,
  code-only, no GLB.

## Risks
- Bit-identical default is the load-bearing invariant. Any change to the
  default cannon's fire path, or a new spawn that draws RNG on the
  default path, breaks the causal/playframe pins. Mitigation: all new
  behavior is behind the opt-in loadout choice or a new mode; the
  Railgun story (ST-694) must re-run causal483/495 + playframe A/B and
  confirm EXACT before shipping.
- No-strictly-best is a balance target, not a test. The 4-way loadout
  can be dominated by one weapon. Mitigation: per-weapon level tables
  tuned so each is strongest vs a different enemy mix; validated against
  early/mid/late waves; the sweep at close is MEASUREMENT ONLY (data to
  inform a follow-up balance pass if needed, not a gate).
- Plasma AoE radius-damage is the one genuinely new sim pass (a blast
  touching multiple fields at once). Keep it a one-time resolve on
  impact, deterministic (order-independent within a fixed radius),
  tested in isolation.
- Boss Rush cadence reuses the boss pipeline with a collapsed cadence -
  must not leak into endless (mode-gated). Reduced-recovery fairness:
  keep bosses beatable (the existing boss HP/cadence are already
  tuned); the "limited recovery" is short intermission, not impossible.
- Menu growth: 1 weapon picker + 2 mode entries is a UI-surface change
  on a tight menu. Keep it compact; the short-viewport menu CSS (I683/
  I702) already handles the collision - verify in SMOKE.
- Line-ending / dist drift: old dist numbers are non-reproducible under
  CRLF drift (I680). Every story re-measures B0 (fresh HEAD build) vs
  B1.

## Next owner
- I742 / ST-694 (loadout foundation + Railgun: weapons.js dmg/pierce +
  per-weapon level tables + menu picker + fireWeapon dispatch + rail
  bolt render + strings en/zh/ja + tests; causal483/495 + playframe A/B
  must confirm EXACT default before ship). ONE atomic commit + push.