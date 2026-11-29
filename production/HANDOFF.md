# HANDOFF - resume point for a continuing agent (updated 2026-11-29 at I702)

E:\Game is the ORIGINAL Void Runner (arena version). The forward-flight redesign is being
built as a NEW project at E:\VoidRunnerFlight (per void_runner_redesign.md, committed to this
repo as the pivot record). E113 is being closed out in place: Findings A, B and C have all
landed (I700 / I701b / I702); what remains is the G113.0 close (I703), then E114, E115.

## Resume point (if the user asks to continue THIS project)

- Last landed: I702/ST-655 (E113 Finding C - short-viewport HUD collision: the combo heat bar
  yields to the tutorial hint). State: npm test 1,291/1,291, dist 7,069,862 B / 209 files,
  ceiling 7,400,000 B.
- E113 (polish P1) is IN PROGRESS at the close:
  - Finding A (ST-653): LANDED (I700).
  - Finding B (ST-654, first-boss teaching toast): LANDED (I701b).
  - Finding C (ST-655, HUD collision at short viewports): LANDED (I702) - tutorialHint get
    active() + hud.js 1-line opts.comboMuted opacity gate + main.js wire; PROBE702 PASS 10/10
    (720x360 collision band, real Enter-key start path).
  - Close (ST-656 / G113.0): PENDING - full 6/6 close-gate kit (pattern:
    .evidence/I696/run_close696.cjs; spawns node scripts/serve.mjs <port> [root], kills own
    servers; ports: causal495 :4200 root=dist / causal483 + playframe483/491 :5173 src root
    / pwa491 :5199 root=dist / fleet628 :4200 root=dist, harness .evidence/I696/glbsmoke696.mjs).
    PRE-RUN re-verify the 6 markers vs .evidence/I696/*.out (sizes: causal495 2,673 B /
    causal483 368 B score 13,350 / playframe483 + playframe491 6,442 B / pwa491 919 B
    "SUMMARY 11/11" / fleet628 716 B, 34/34 GLB, 206,655 t, console 0-0); all 6 expected
    EXACT zero re-pins (zero core sim touched all of E113). Fresh dist re-measure WITH
    MEASUREMENT; CLOSE FLOOR E113 = 7,400,000 - fresh dist (at 7,069,862 -> headroom 330,138
    B >= 102,400 B floor -> cut ladder NOT invoked); 7-file house bookkeeping; ONE atomic
    commit (docs only) + push.
- After E113: E114 (polish P2: audio + performance / cross-device QA, roadmap sections 7-8)
  then E115 (content milestone 1: roster audit -> 3 new enemy archetypes + 1 new boss,
  section 13). Integration order: POLISH first, then content.

## Standing rules (unchanged)

- Quality bar 4-point per AGENTS.md: npm test green / npm run build succeeds / headless smoke
  where rendering changed / dist under ceiling.
- Iteration log entry per change (production/iterations.md), "Next:" line is the resume pointer.
- Close floors + cut ladder, sweep-with-measurement + straight C1 revert discipline - all
  documented in the epic entries; do not weaken tests, do not re-land a reverted lever set
  without a new hypothesis.
- .evidence/ is gitignored by design (local working evidence).
