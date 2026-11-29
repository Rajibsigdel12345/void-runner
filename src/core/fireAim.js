// Void Runner - fire-button drag aim (I693, side patch 5). Pure core (NO three.js, NO DOM):
// - createDragDelta(): a relative-drag px delta accumulator for the on-screen FIRE button
//   (the render-layer fireButton.js mirrors the input.js right-zone accumulator pattern;
//   this is the testable home of the accumulate/consume logic).
// - pickAimSource(): deterministic aim-source selection for resolveAimPoint - the right-zone
//   finger wins when BOTH are down (bit-identical existing path); the fire button only aims
//   when the right zone is free. Returns 'right' | 'fire' | null.
export function createDragDelta() {
  let dx = 0;
  let dy = 0;
  return {
    add(px, py) { dx += px; dy += py; },
    take() { const t = { dx, dy }; dx = 0; dy = 0; return t; },
    has() { return dx !== 0 || dy !== 0; },
    clear() { dx = 0; dy = 0; },
  };
}
export function pickAimSource(rightDown, fireDown) {
  if (rightDown) return 'right'; // right-zone finger priority: existing I685 behavior unchanged
  if (fireDown) return 'fire';
  return null;
}
