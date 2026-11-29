# HANDOFF - resume point for a continuing agent (updated 2026-11-29 at I703)

E:\Game is the ORIGINAL Void Runner (arena version). The forward-flight redesign is being
built as a NEW project at E:\VoidRunnerFlight (per void_runner_redesign.md, committed to this
repo as the pivot record). E113 is now CLOSED (I703); what remains is E114, then E115.

## Resume point (if the user asks to continue THIS project)

- Last landed: I703/ST-656 (E113 G113.0 close - E113 CLOSED). State: npm test 1,291/1,291,
  dist 7,069,862 B / 209 files, ceiling 7,400,000 B, CLOSE FLOOR E113 = 330,138 B
  (>= 102,400 B floor; cut ladder NOT invoked).
- E113 (polish P1: HUD/threat readability + onboarding) CLOSED - all presentation-only:
  - Finding A (ST-653, mobile control docs reconcile): LANDED (I700).
  - Finding B (ST-654, first-boss teaching toast): LANDED (I701b).
  - Finding C (ST-655, HUD collision at short viewports): LANDED (I702).
  - Close (ST-656 / G113.0): DONE (I703) - CLOSEGATE703 6/6 harness + 6/6 markers EXACT
    zero re-pins (gate outputs byte-identical to the established marker set), dist
    byte-identical WITH MEASUREMENT, docs-only commit + push. Clone label anomaly
    documented (cosmetic, gitignored .evidence; gate NOT re-run).
- NEXT: I704 = E114 OPEN (polish P2: audio + performance/cross-device QA,
  VOID_RUNNER_POLISH_ROADMAP.md sections 7-8): spec-first - scope-check-E114.md FROZEN,
  stories, own close-gate clone later. Then E115 = content milestone 1
  (improvement-void-runner-more-content.md: roster audit -> 3 new enemy archetypes +
  1 new boss + wave compositions, section 13). Integration order: POLISH first, then
  content.

## Standing rules (unchanged)

- Quality bar 4-point per AGENTS.md: npm test green / npm run build succeeds / headless
  smoke where rendering changed / dist under ceiling.
- Iteration log entry per change (production/iterations.md), "Next:" line is the resume
  pointer.
- Close floors + cut ladder, sweep-with-measurement + straight C1 revert discipline -
  all documented in the epic entries; do not weaken tests, do not re-land a reverted
  lever set without a new hypothesis.
- .evidence/ is gitignored by design (local working evidence).
