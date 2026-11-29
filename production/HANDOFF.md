# HANDOFF - resume point for a continuing agent (written 2026-11-29)

E:\Game is the ORIGINAL Void Runner (arena version). It is FROZEN by user decision: the
forward-flight redesign is being built as a NEW project at E:\VoidRunnerFlight (per
void_runner_redesign.md, committed to this repo as the pivot record). This file is the only
intended addition to a frozen repo - docs only, zero source changes.

## Resume point (if the user asks to continue THIS project)

- Last landed: I700/ST-653 (E113 Finding A - touch-control docs reconcile) @ 887562c + pivot
  record. State: npm test 1,290/1,290, dist 7,069,306 B / 209 files, ceiling 7,400,000 B.
- E113 (polish P1) is PAUSED mid-epic:
  - Finding A (ST-653): LANDED (I700).
  - Finding B (ST-654, first-boss teaching toast): C1-REVERTED at I701 - the corruption was a
    patch-script bug (esbuild Unexpected end of file at 1596), NOT a design fault. The exact
    re-land recipe + byte-level diagnosis is in .evidence/I701/DIAGNOSIS.md (fixed line at
    .evidence/I701/fixedD_line.txt; candidate fixed file .evidence/I701/candFixed.js PASSES
    node --check). Next agent: re-apply Finding B using candFixed.js as the byte-level source
    of truth, NOT a fresh patch script.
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
