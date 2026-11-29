# NOTICE — Mobile bug patch (SIDE CONVERSATION, 2026-11-29)

> Fold-in note for the main thread. This patch was authored and committed in a SIDE
> conversation. It is independent of the E107 lever round. It does NOT touch
> src/core/config.js, waves.js, any test file, or any I-number. Assign it an I-number
> in production/iterations.md at the next bookkeeping step.

## What (2 mobile fixes)
User report: "on mobile the D-pad controls don't work, and there's a black thing on the
bottom covering the game screen."

- **Bug 1 — D-pad / thrust stick dead on touch.** Root cause: no `touch-action: none`
  anywhere, so the browser's default pan/scroll intercepted the left-half drag and fired
  `pointercancel`, resetting the stick. Fix: `touch-action: none` (+ `overscroll-behavior: none`)
  on `html, body`, `#app`, and `canvas` (index.html <style>).
- **Bug 2 — black band on the bottom.** Root cause: the renderer was sized to the LAYOUT
  viewport (`window.innerWidth/innerHeight`) with `viewport-fit=cover`, so the canvas bottom
  sat under the mobile browser toolbar / iOS home-indicator. Fix: size to `window.visualViewport`
  (the actually-visible rectangle) and re-anchor `#app` to `visualViewport.offsetLeft/offsetTop`
  (src/main.js). Re-flows on the visualViewport `resize`/`scroll` events (URL bar show/hide).

## Files touched (2)
- index.html — 3 lines: +touch-action / +overscroll-behavior.
- src/main.js — new `viewSize()` + `placeApp()` helpers; 5 call sites switched from
  innerWidth/innerHeight to the visual viewport (initial setSize, camera init aspect,
  applyDprForTier, the resize handler [now `onViewportChange()` + visualViewport listeners],
  onCtxRestored).

## Verification
- `npm test` 1261/1261 green (run twice on the final tree).
- `node --check src/main.js` OK.
- `npm run build` exit 0; vendor 4/4 EXACT (A65DE049A7F38B40 / 7AB0784CD2532367 /
  F549248412C62B9A / 7FF9ACF50F006017).
- dist = **6,968,622 B / 205 files = +438 B vs the I678 baseline 6,968,184**. Headroom to the
  7,400,000 ceiling = 431,378 B (>> 102,400 close-floor -> cut ladder NOT invoked).
- Real-code logic test of the shipped `viewSize()`/`placeApp()` (4 scenarios): desktop
  bit-identical (visualViewport == inner, offset 0 -> #app full window at 0,0), mobile
  re-anchor (canvas 600 not layout 838, #app shifted below the 238px bar), no-visualViewport
  fallback (== inner), both-axis offsets. ALL PASS.
- **Desktop bit-identical by construction:** in a headless Chrome fixed viewport
  `visualViewport === {innerWidth, innerHeight, offset 0}`, so the playframe / pixel-stability
  pins should be unaffected. The live headless-Chrome boot battery was NOT re-run here
  (no playwright-core in this env, and the shared Playwright browser belongs to the main
  thread) — please confirm at the next close-gate (K3 / playframe491).

## Deferred to the main thread (queued for a cgs scope-check, NOT done here)
1. **PUBG-style right-side camera-slide** — right zone is currently aim + fire-while-held;
   the camera is ship-driven (chase/cockpit) with no player-look. Adding free right-drag
   camera is a control-architecture change (cockpit would need its own mapping, since
   first-person only sees ahead). Needs a scope-check.
2. **Dedicated on-screen FIRE button** (instead of hold-to-fire) — mobile input design
   change; scope-check.

## NOT touched
- src/core/config.js — left at HEAD (armSpin 1.2). The in-flight E107 K1b lever (0.9) was
  reverted to 1.2 by the main thread's own working-tree restore during this session; I did
  not and would not commit it.
- No I-number claimed, no iterations.md / AGENTS.md chain edit (kept for the main thread's
  single-threaded bookkeeping).

## Commit scope
This commit stages ONLY: index.html, src/main.js, and this note file. Never `git add -A`/`-a`
(config.js stays out).