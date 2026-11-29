// Void Runner - visual-viewport rect comparison (I694, side patch 6). Pure core (NO three.js, NO DOM):
// - rectChanged(a, b, eps): true when either rect is missing or any of w/h/x/y differ by more than eps px.
//   The testable home of the compare logic behind the mobile viewport reconcile: main.js polls the live
//   visualViewport rect every 500 ms and re-applies placeApp ONLY when it actually changed - this catches
//   the missed visualViewport resize when the mobile URL bar collapses right after boot (the black band).
export function rectChanged(a, b, eps = 0.5) {
  if (!a || !b) return true;
  return Math.abs(a.w - b.w) > eps || Math.abs(a.h - b.h) > eps ||
    Math.abs(a.x - b.x) > eps || Math.abs(a.y - b.y) > eps;
}
