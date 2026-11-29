# Scope check + close record - E113 (G2: polish P1, HUD/threat readability + onboarding)

## Epic definition (opened I699, FROZEN)
E113 = polish P1, per VOID_RUNNER_POLISH_ROADMAP.md section 5 (visual clarity
and HUD polish) + section 6 (onboarding and first-run experience). Scope =
PRESENTATION ONLY: strings, two tutorial overlays, one toast, one HUD opacity
gate, one README line. Zero core simulation, zero balance (10-lever set
FROZEN at E110/I691), zero assets, zero new draw calls, zero new DOM beyond
the existing toast channel.

Roadmap integration (both documents committed at 953008a; user order:
integrate into further work sessions):
- Polish roadmap: P0 combat feel (E111, CLOSED I696) + P0 difficulty (E112,
  CLOSED I698) done; E113 = P1 (sections 5+6); E114 queued = P2 audio +
  performance / cross-device QA (sections 7-8).
- Content roadmap (improvement-void-runner-more-content.md): milestone 1
  (section 13, the encounter ecosystem: enemy roster audit -> 3 new enemy
  archetypes + 1 new boss + intentional wave compositions) queued as E115+
  AFTER the polish gates pass [integration order per 953008a: POLISH first,
  then content roster audit; polish roadmap section 12 "Do not begin by
  adding content"].

## Phases
- I700 / ST-653 (Finding A): mobile control docs reconcile.
- I701 / ST-654 (Finding B): first-boss teaching beat.
- I702 / ST-655 (Finding C): HUD collision at short viewports.
- I703 / ST-656: G113.0 close (full 6/6 gate kit; PRE-RUN marker re-verify
  vs .evidence/I696/*.out per the I632 lesson; dist re-measure WITH
  MEASUREMENT; 7-file bookkeeping; AGENTS dist-chain clause; CLOSE FLOOR E113).

## Data (source-verified findings, all disk-confirmed before I699)
Finding A - stale touch-control docs (roadmap section 6.3 names this exact
mismatch): the implementation is left-drag thrust / right-drag aim /
dedicated FIRE button (hold to fire, drag to aim) / 2-finger pause, but:
- tutorialOverlay.js L61-66 touch branch: 3 rows [left_zone =
  ctrl.drag_fly "drag to fly", right_zone = ctrl.aim_fire "aim + fire",
  two_fingers = ctrl.pause]; no FIRE row.
- screens.js L97 controlRows() touch branch: the SAME stale 3 rows; its
  grid is 4 columns (2 keycap/value pairs), a 4th pair fits.
- tutorialHint.js L20-22: hardcoded English "LEFT: DRAG TO FLY / RIGHT:
  AIM + FIRE / 2-FINGER PAUSE" (tutorialHint.js is NOT in strings.test.js
  FILES - hardcoded English stays allowed).
- README.md L36: "Basic touch fallback: tap = fire, drag = thrust,
  two-finger tap = pause." - the pre-fire-button model.
- strings.js anchors: en ctrl.drag_fly L24, ctrl.aim_fire L25; zh L271/L273;
  ja L505/L506; KEYCAPS en block L726-743 (left_zone L740 / right_zone
  L741 / two_fingers L742), zh L757-759, ja L774-776; no fire_btn keycap in
  any locale.
Finding B - no first-boss teaching beat (I697/I698 residual): the wave-5
Monolith debut is a zero-margin first-boss fight (sweep697 F3: 28/30
completed, 12.60 s median, hits 0x1 / 1x17 / 2x12 of 3; F5: every 5-6 kill
sits in that window); no teaching text exists; the bossSpawn chain at
main.js L1120 already carries e.data.hp (used by banner.showBoss), and the
splicer toast shows the toast-on-bossSpawn pattern to mirror.
Finding C - HUD collision at short viewports: tutorialHint sits at
bottom:9% and the hud.js combo heatWrap at bottom:26px center - on
<=360 px-tall mobile they overlap during the first wave of every run (the
hint shows every startRun, main.js L649); the hud.js render combo c>1
branch sets heatWrap.style.opacity "1" unconditionally; hudOpts is
module-scope L1275 with best set in syncVisuals L1294 and
hud.render(world, hudOpts) at L1313; the hint object is module-scope L419
(in scope at that line).

## Frozen constraints honored
- 10-lever set FROZEN (E110/I691): no balance lever touched; presentation
  != balance (polish roadmap section 3 implementation constraint).
- No test weakening: strings.test.js only GAINS value pins.
- User anti-pattern "feels like waiting forever": no dead time - the
  teaching beat reuses the existing 3 s toast (no pause, no new overlay).
- Determinism: zero core sim -> causal483 score 13,350 and all 6 close-gate
  markers expected EXACT at G113.0, zero re-pins.

## Per-finding acceptance + test pins
- A (I700): 4 touch rows in BOTH tutorialOverlay.js and screens.js
  [left_zone = "drag to thrust", right_zone = "drag to aim", fire_btn =
  "hold to fire, drag to aim", two_fingers = "pause"]; strings reword
  ctrl.drag_fly "drag to fly" -> "drag to thrust" + ctrl.aim_fire "aim +
  fire" -> "drag to aim" in all 3 locales; NEW ctrl.fire_hold + NEW
  KEYCAPS.fire_btn in all 3 locales (key-identical; zh/ja values per the
  I700 strings.js edit - locale key-identity + placeholder-set identity are
  asserted by strings.test.js); tutorialHint touch line rewritten to the
  real model; README L36 rewritten to the real model; strings.test.js
  GAINS value pins for every reworded/new key (CALL_RE auto-verifies the
  new kcap("fire_btn") / t("ctrl.fire_hold") call sites in the listed
  FILES).
- B (I701): main.js module-scope let _bossTeachShown = false; reset in BOTH
  startRun (L645-646 zone) and restartRun (L665-666 zone); in the bossSpawn
  handler AFTER the splicer toast: endless-only, once per run:
  _bossTeachShown = true + toast(tr("toast.boss_teach", { hp: e.data.hp
  })). strings NEW toast.boss_teach, en "BOSS . {hp} HP . IT TELEGRAPHS
  BEFORE EACH RING . KEEP MOVING" (zh/ja per the I701 edit, {hp} mirrored);
  strings.test.js pin for toast.boss_teach + {hp} placeholder identity.
  SMOKE: headless ONE tab, reuse the .evidence/I695 __vr.advance() bot to
  reach the Monolith (endless wave 5), assert #adaptive-toast text = the
  teaching line; fall back to a direct toast-text assertion only if the bot
  is flaky, and document it.
- C (I702): tutorialHint.js gains get active() { return on; } on the
  returned object; hud.js ONE line in the c>1 branch: heatWrap opacity =
  (opts.comboMuted === true) ? "0" : "1" (the mult on the score line and
  the lastComboBar discipline are untouched); main.js after the L1294
  hudOpts.best set: hudOpts.comboMuted = hint.active; PROBE: headless,
  hint.active true + combo > 1 -> heatWrap opacity "0"; after hint expiry
  -> "1".

## Gate impact (expected at G113.0, PRE-RUN re-verified vs .evidence/I696)
All 6 close-gate markers EXACT, zero re-pins: causal495 2,673 B /
causal483 368 B (score 13,350) / playframe483 A 22-92,435 + P 11-2,076 /
playframe491 6,442 B / pwa491 919 B (11/11) / fleet628 716 B (34/34 GLB,
206,655 t, console 0-0). Vendor shas + decoder untouched.

## Byte budget
Est. +2-4 KB code-only (strings x3 + main + hud + 2 overlays + README +
tests). Headroom 331,116 B vs the 7,400,000 B ceiling. NO ceiling change.
CLOSE FLOOR E113 = 7,400,000 - fresh dist at I703 (WITH MEASUREMENT).

## C1 revert plan
Each phase is ONE atomic commit; C1 = git restore of the touched files of
the phase (byte-identical, house pattern).
