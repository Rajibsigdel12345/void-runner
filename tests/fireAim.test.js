// I693 (side patch 5): fire-button drag aim - pure core tests (DOM-free, no three)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDragDelta, pickAimSource } from '../src/core/fireAim.js';

test('createDragDelta: accumulate is additive (positive, negative, fractional)', () => {
  const d = createDragDelta();
  d.add(3, -2);
  d.add(-1.5, 4);
  d.add(2.25, 1);
  assert.equal(d.has(), true);
  const t = d.take();
  assert.ok(Math.abs(t.dx - 3.75) < 1e-12 && Math.abs(t.dy - 3) < 1e-12, 'sum: ' + t.dx + ',' + t.dy);
});

test('createDragDelta: take() consumes and zeros (second take = 0,0; has() false)', () => {
  const d = createDragDelta();
  d.add(10, 20);
  d.take();
  assert.equal(d.has(), false);
  const t2 = d.take();
  assert.equal(t2.dx, 0);
  assert.equal(t2.dy, 0);
});

test('createDragDelta: take() on a fresh accumulator = {0,0} (no drift, no throw)', () => {
  const d = createDragDelta();
  const t = d.take();
  assert.equal(t.dx, 0);
  assert.equal(t.dy, 0);
});

test('createDragDelta: clear() drops any pending delta', () => {
  const d = createDragDelta();
  d.add(5, 5);
  d.clear();
  assert.equal(d.has(), false);
  assert.equal(d.take().dx, 0);
});

test('pickAimSource: no finger down = null', () => {
  assert.equal(pickAimSource(false, false), null);
});

test('pickAimSource: right-zone finger only = right (existing I685 path)', () => {
  assert.equal(pickAimSource(true, false), 'right');
});

test('pickAimSource: fire button only = fire (I693 new path)', () => {
  assert.equal(pickAimSource(false, true), 'fire');
});

test('pickAimSource: BOTH down = right wins (priority rule; fire delta is consumed-but-discarded by the caller)', () => {
  assert.equal(pickAimSource(true, true), 'right');
});
