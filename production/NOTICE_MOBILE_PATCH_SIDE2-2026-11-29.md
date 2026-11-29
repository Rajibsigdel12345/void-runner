# NOTICE — Mobile control redesign (SIDE WORK, 2026-11-29, patch 2)

> Fold-in note for the main thread. This patch lands the two mobile-control items
> DEFERRED by NOTICE_MOBILE_PATCH_SIDE-2026-11-29.md (aca5103) — (1) PUBG-style
> right-side aim slide, (2) dedicated on-screen FIRE button — plus a third
> user-directed control fix (chase thrust nose-relative) and a placeApp v2
> hardening. It does NOT touch src/core/config.js or src/core/waves.js, claims no
> I-number, and does not touch the E108 lever in flight.

## What

1. **Right zone = aim only (PUBG-style slide).** The right-zone finger steers the
   camera/nozzle aim and NO LONGER fires. (src/render/input.js: the rightFiring path
   is removed; the right zone sets the pointer NDC exactly as before, ST-322 48 px
   above the fingertip.)
2. **Dedicated on-screen FIRE button** (NEW file src/render/fireButton.js;
   coarse-pointer only — zero DOM on mouse/keyboard). Shown while PLAYING,
   bottom-right (right: 80px + safe-area, clears the pause button at right: 16px),
   76 px circle, drives input.setTouchFire(true/false). Release keeps the 0.22 s
   FIRE_TAIL tap guarantee (>= 1 bullet per tap). stopPropagation keeps the button's
   pointer events out of the window zone logic (no pause gesture, no aim point);
   window-level pointerup/pointercancel/blur catch a finger that slides off
   mid-hold (no stuck trigger).
3. **Chase thrust nose-relative** (src/main.js `it =` line): chase mode now rotates
   the raw thrust by world.ship.aim through the existing cockpitThrust (same
   function cockpit uses), so W = the ship's nose at ANY heading — fixes the
   user-reported 180deg inversion ("a key moves right, W moves back, S moves
   forward") that happened whenever the nose pointed away from screen-up. Identity
   at the default aim -PI/2 (nose-up) keeps the common case bit-identical
   (cockpitThrust(sa=-1, ca=0) -> (tx, ty) unchanged); thrust MAGNITUDE is
   rotation-invariant, so flame/engine-trail are untouched. Applies to desktop and
   mobile chase alike. The scripted-intent path bypasses this line (causal harness
   untouched).
4. **Left stick no longer steers the aim** (src/main.js resolveAimPoint: the
   touchDrag branch is removed) — the left zone THRUSTS only; aim is owned by the
   right-zone finger (touch) or the mouse pointer.
5. **placeApp v2** (src/main.js): the WHOLE UI is anchored to the visual viewport by
   translating document.body (width/height + translate3d) instead of re-anchoring
   only #app. A transformed element is the containing block for ALL
   position:fixed descendants (canvas, HUD screens, stick, fire/pause buttons,
   flash/vignette), so canvas and HUD can never desync — this removes the black
   band that sat above the mobile nav pane. Desktop: visualViewport == inner,
   offset 0 -> translate3d(0,0,0) + body sized to the viewport = bit-identical
   layout. + index.html: body { transform-origin: 0 0; } anchors that transform.
6. **Menu on short viewports** (src/render/screens.js CSS + .vr-menu-board class on
   the top-5 card): the menu no longer scrolls on small phones (overflow hidden +
   compact paddings, title font, board padding, safe-area insets) — the whole menu
   fits instead of clipping/scrolling.

## Files touched (6, one new)

- src/render/fireButton.js (NEW)
- src/render/input.js — setTouchFire API; right zone aim-only
- src/main.js — fireBtn wiring (coarse only) + placeApp v2 + chase thrust
  nose-relative + resolveAimPoint touchDrag branch removed
- src/render/screens.js — short-viewport menu CSS + .vr-menu-board
- index.html — body transform-origin line
- tests/touchZones.test.js — 3 ST-268 tests updated to the new contract + 1 NEW
  test (setTouchFire held / tail only on release / blur clears both)

## Verification

- npm test 1,262/1,262 GREEN, 0 fail (23.0 s) on the final tree (1,261 + 1 new).
- node --check src/main.js src/render/input.js src/render/fireButton.js
  src/render/screens.js: OK.
- npm run build: exit 0; vendor 4/4 EXACT (A65DE049A7F38B40 / 7AB0784CD2532367 /
  F549248412C62B9A / 7FF9ACF50F006017) + decoder D428E73A000057C6 29,256 B.
- dist = 6,971,083 B / 206 files = +2,461 B / +1 file vs the I681 ship baseline
  6,968,622 / 205 (fireButton.js new + wiring). Headroom to the 7,400,000 ceiling
  = 428,917 B (>> 102,400 close-floor).
- Desktop bit-identical by construction: coarse=false -> fireBtn null (zero DOM);
  placeApp v2 -> translate3d(0,0,0); chase thrust identity at the default aim
  -PI/2 (nose-up). The live headless-Chrome battery is confirmed at the next gate
  (playframe491 / fleet628) per the aca5103 precedent.

## NOT touched

- src/core/config.js, src/core/waves.js — zero core-sim change. The sweep pilot is
  scripted intent (input.js bypassed); the causal/playframe harnesses use the
  scripted-intent path that bypasses the changed `it =` line.
- No I-number claimed, no iterations.md / AGENTS.md chain edit (kept for the main
  thread's single-threaded bookkeeping; assign the I-number at the next
  bookkeeping step, the aca5103/I680a pattern).

## Commit scope

This commit stages ONLY the 6 code/test files + this note. Never `git add -A`.
