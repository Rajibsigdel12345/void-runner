# Scope check + close record - E112 (G2: wave 5 -> 6 transition)

## Epic definition (retroactive, opened I698)
E112 = polish P0 #2, difficulty and arcade balance, per
VOID_RUNNER_POLISH_ROADMAP.md section 4: reproduce and investigate the
wave 5 -> 6 difficulty transition WITH MEASUREMENT before changing any
value. Phase 1 executed at I697; this file written retroactively at the
I698 close.

## Phases
- Phase 1 (I697): sweep697 baseline characterization, 30 fresh seeds
  69700-69729, investigation only. Findings F1-F6 recorded in
  .evidence/I697-e112-g2/README.md.
- Phase 2 (I698): lever-space adjudication + G112.0 light close.
  Record in .evidence/I698-e112-g2-close/README.md.

## Frozen constraints honored
- 10-lever set FROZEN at E110/I691; no lever re-landed (tuning program
  ended).
- User anti-pattern: NO added dead time (a longer post-boss intermission
  would read as "waiting forever").
- Docs-only close: no 6/6 gate kit required (no code landed).

## Data (sweep697, 30 seeds 69700)
| metric | measured | accepted floor (E110, band 67000) |
|---|---|---|
| median death wave | 10 | 10 |
| H boss-class primary | 8/30 | - |
| B56 (band 69700) | 3/30 | 8/30 (band 67000) |
| reach13 | 9/30 | 5/30 |
| wave-5 hits taken 0/1/2 | 1/17/12 runs | - |
| wave-6 hits taken | 0 x27 runs | - |
| intermission 5 -> 6 | 2.22 s uniform | - |

## Adjudication
- (a) longer post-boss intermission: FALSED (F4 - dead time).
- (b) stronger wave-6 breather: FALSED (F4 - already 0 hits 27/27).
- (c) pre-boss warning beat: ALREADY EXISTS (I465/ST-433 B2, F6).
- (d) second (cautious) pilot profile: diagnostic, deferred to the
  content roadmap as its own spec.

## Verdict (CLOSED I698)
The wave 5 -> 6 recovery window is ADEQUATE WITH MEASUREMENT. Roadmap
hypotheses h1 (fast modifier) / h2 (object density) / h3 (clustered
hits) all FALSED. No pacing code shipped; every run byte-identical.
Residual: wave-5 first-boss onboarding -> E113 (polish P1).

