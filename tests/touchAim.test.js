// I685 (side patch 3): pure relative-drag touch-aim step tests (DOM-free, no three)
import test from 'node:test';
import assert from 'node:assert/strict';
import { touchAimStep } from '../src/core/touchAim.js';

const SENS = 0.15;

test('touchAimStep: screen-right = camera right (-sin a, cos a); screen-up = forward (cos a, sin a)', () => {
  const out = { x: 0, y: 0 };
  // a = -PI/2: forward = (0,-1), camera right = (1,0)
  const p1 = { x: 0, y: 0 };
  touchAimStep(p1, -Math.PI / 2, 10, 0, SENS, out); // 10 px right
  assert.ok(Math.abs(out.x - 1.5) < 1e-12 && Math.abs(out.y) < 1e-12, 'right at a=-PI/2: ' + out.x + ',' + out.y);
  const p2 = { x: 0, y: 0 };
  touchAimStep(p2, -Math.PI / 2, 0, -10, SENS, out); // 10 px up (clientY grows down)
  assert.ok(Math.abs(out.x) < 1e-12 && Math.abs(out.y + 1.5) < 1e-12, 'up at a=-PI/2: ' + out.x + ',' + out.y);
  // a = PI: forward = (-1,0), camera right = (0,-1)
  const p3 = { x: 0, y: 0 };
  touchAimStep(p3, Math.PI, 0, -10, SENS, out); // 10 px up
  assert.ok(Math.abs(out.x + 1.5) < 1e-9 && Math.abs(out.y) < 1e-9, 'up at a=PI: ' + out.x + ',' + out.y);
  const p4 = { x: 0, y: 0 };
  touchAimStep(p4, Math.PI, 10, 0, SENS, out); // 10 px right
  assert.ok(Math.abs(out.x) < 1e-9 && Math.abs(out.y + 1.5) < 1e-9, 'right at a=PI: ' + out.x + ',' + out.y);
});

test('touchAimStep: zero delta = identity (no movement, no drift)', () => {
  const out = { x: 99, y: -99 };
  const p = { x: 3, y: 4 };
  touchAimStep(p, 0.7, 0, 0, SENS, out);
  assert.equal(out.x, 3);
  assert.equal(out.y, 4);
});

test('touchAimStep: rotation-invariant magnitude |out - aimPt| = sens * |drag|', () => {
  const out = { x: 0, y: 0 };
  for (const a of [0, Math.PI / 3, -Math.PI / 2, Math.PI - 0.4]) {
    const p = { x: 7, y: -2 };
    touchAimStep(p, a, 30, -12, SENS, out);
    const moved = Math.hypot(out.x - p.x, out.y - p.y);
    assert.ok(Math.abs(moved - SENS * Math.hypot(30, 12)) < 1e-9, 'magnitude at a=' + a + ': ' + moved);
  }
});

test('touchAimStep: opposite drags cancel exactly (PUBG-style relative feel)', () => {
  const out = { x: 0, y: 0 };
  const p = { x: 1, y: 1 };
  touchAimStep(p, 0.3, 10, 5, SENS, out);
  const x1 = out.x, y1 = out.y;
  touchAimStep({ x: x1, y: y1 }, 0.3, -10, -5, SENS, out);
  assert.ok(Math.abs(out.x - 1) < 1e-12 && Math.abs(out.y - 1) < 1e-12, 'round trip: ' + out.x + ',' + out.y);
});
