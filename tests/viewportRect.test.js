// I694 (side patch 6): visual-viewport reconcile - pure core tests (DOM-free, no three)
import test from 'node:test';
import assert from 'node:assert/strict';
import { rectChanged } from '../src/core/viewportRect.js';

test('rectChanged: identical rects = false', () => {
  const r = { w: 390, h: 760, x: 0, y: 0 };
  assert.equal(rectChanged(r, { w: 390, h: 760, x: 0, y: 0 }), false);
});

test('rectChanged: height grew (URL bar collapsed) = true', () => {
  assert.equal(rectChanged({ w: 390, h: 670, x: 0, y: 0 }, { w: 390, h: 844, x: 0, y: 0 }), true);
});

test('rectChanged: width changed = true', () => {
  assert.equal(rectChanged({ w: 390, h: 844, x: 0, y: 0 }, { w: 389, h: 844, x: 0, y: 0 }), true);
});

test('rectChanged: offsetTop shifted (URL bar re-shown) = true', () => {
  assert.equal(rectChanged({ w: 390, h: 760, x: 0, y: 0 }, { w: 390, h: 760, x: 0, y: 94 }), true);
});

test('rectChanged: sub-eps jitter (0.3 px) = false (default eps 0.5 - no re-apply storm)', () => {
  assert.equal(rectChanged({ w: 390, h: 844, x: 0, y: 0 }, { w: 390.3, h: 844, x: 0, y: 0 }), false);
});

test('rectChanged: diff exactly at eps = false (strict >)', () => {
  assert.equal(rectChanged({ w: 390, h: 844, x: 0, y: 0 }, { w: 390.5, h: 844, x: 0, y: 0 }), false);
});

test('rectChanged: custom eps honored', () => {
  assert.equal(rectChanged({ w: 390, h: 844, x: 0, y: 0 }, { w: 390.6, h: 844, x: 0, y: 0 }, 1.0), false);
  assert.equal(rectChanged({ w: 390, h: 844, x: 0, y: 0 }, { w: 390.6, h: 844, x: 0, y: 0 }, 0.5), true);
});

test('rectChanged: null/undefined args = true (first tick or missing visualViewport fallback)', () => {
  const r = { w: 390, h: 844, x: 0, y: 0 };
  assert.equal(rectChanged(null, r), true);
  assert.equal(rectChanged(r, undefined), true);
  assert.equal(rectChanged(null, null), true);
});
