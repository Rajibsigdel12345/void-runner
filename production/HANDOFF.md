# HANDOFF - resume point for a continuing agent (written 2026-11-29)

E:\Game is the ORIGINAL Void Runner (arena version). The forward-flight redesign is being
built as a NEW project at E:\VoidRunnerFlight (per void_runner_redesign.md, committed to this
repo as the pivot record). On 2026-11-29 the user asked to continue THIS project from this
handoff: E113 is resumed in place (Finding B re-landed at I701b); E113 source changes are in
scope again, E114/E115 remain queued.

## Resume point (if the user asks to continue THIS project)

- Last landed: I701b/ST-654 (E113 Finding B re-land - first-boss teaching toast). State:
  npm test 1,291/1,291, dist 7,069,793 B / 209 files, ceiling 7,400,000 B.
- E113 (polish P1) is IN PROGRESS mid-epic:
  - Finding A (ST-653): LANDED (I700).
  - Finding B (ST-654, first-boss teaching toast): LANDED at I701b (re-landed from
    .evidence/I701/candFixed.js as the byte-level source of truth after the I701 C1 revert;
    VISMOKE701 PASS 5/5 - toast 'BOSS \u00b7 64 HP \u00b7 IT TELEGRAPHS BEFORE EACH RING \u00b7 KEEP MOVING',
    {hp} == boss.maxHp, 0 console errors).
  - Finding C (ST-655, HUD collision at short viewports): pending - spec in the I699
    scope-check entry (production/scope-check-E113.md): tutorialHint get active() + hud.js
    1-line opts.comboMuted opacity gate + main.js hudOpts.comboMuted = hint.active.
  - Close (ST-656 / G113.0): pending - full 6/6 close-gate kit, PRE-RUN marker re-verify vs
    .evidence/I696/*.out (I632 lesson), dist re-measure WITH MEASUREMENT; all 6 close-gate
    markers expected EXACT zero re-pins (zero core sim touched; causal483 score 13,350).
- After E113: E114 (polish P2: audio + performance / cross-device QA) then E115 (content
  milestone 1: roster audit -> 3 new enemy archetypes + 1 new boss, per the content roadmap
  committed 953008a). Integration order: POLISH first, then content.

## Standing rules (unchanged)

- Quality bar 4-point per AGENTS.md: npm test green / npm run build succeeds / headless smoke
  where rendering changed / dist under ceiling.
- Iteration log entry per change (production/iterations.md), "Next:" line is the resume pointer.
- Close floors + cut ladder, sweep-with-measurement + straight C1 revert discipline - all
  documented in the epic entries; do not weaken tests, do not re-land a reverted lever set
  without a new hypothesis.
- .evidence/ is gitignored by design (local working evidence).
