import { test } from "node:test";
import assert from "node:assert/strict";
import { beltCapFor, beltPoolCap, beltClusterSlots } from "../src/core/beltDeepen.js";
import { CONFIG } from "../src/core/config.js";

const B = CONFIG.belt;

test("beltCapFor: base max below the first lateMax rung (w1, w19)", () => {
  assert.equal(beltCapFor(1, B), 5);
  assert.equal(beltCapFor(19, B), 5);
  assert.equal(beltCapFor(0, B), 5);
});

test("beltCapFor: follows the lateMax table (w20 -> 8, w29 -> 8, w30 -> 9, w50 -> 9)", () => {
  assert.equal(beltCapFor(20, B), 8);
  assert.equal(beltCapFor(29, B), 8);
  assert.equal(beltCapFor(30, B), 9);
  assert.equal(beltCapFor(50, B), 9);
});

test("beltCapFor: belt without lateMax stays at the base max", () => {
  assert.equal(beltCapFor(99, { max: 4 }), 4);
});

test("beltPoolCap: the highest rung (9), and base max when lateMax is absent", () => {
  assert.equal(beltPoolCap(B), 9);
  assert.equal(beltPoolCap({ max: 5 }), 5);
});

const CL = { count: 3, spacing: 4.5, minShipDist: 10 };

test("beltClusterSlots: even ring - 3 slots at spacing from the anchor at 120-degree steps", () => {
  const ship = { x: 0, y: 0 };
  const slots = beltClusterSlots(ship, CL, 0, 0.5, 26); // u=0 -> angle 0, v=0.5 -> rad 15 (no flip)
  const ax = 15, ay = 0;
  assert.equal(slots.length, 3);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const ex = ax + Math.cos(a) * 4.5, ey = ay + Math.sin(a) * 4.5;
    assert.ok(Math.abs(slots[i].x - ex) < 1e-9 && Math.abs(slots[i].y - ey) < 1e-9, "slot " + i);
  }
});

test("beltClusterSlots: ship-avoid flip reflects the radial shortfall past minShipDist (no draws)", () => {
  const ship = { x: 0, y: 0 };
  // v = 9/140 -> rad = 8 + (9/140)*14 = 8.9 (< 10) -> flipped to 2*10 - 8.9 = 11.1
  const slots = beltClusterSlots(ship, CL, 0, 9 / 140, 26);
  const rad = 2 * CL.minShipDist - (8 + (9 / 140) * 14); // reflected anchor radius
  const d = Math.sqrt(slots[0].x * slots[0].x + slots[0].y * slots[0].y);
  assert.ok(Math.abs(rad - 11.1) < 1e-9, "flipped anchor radius = " + rad);
  assert.ok(Math.abs(d - (rad + 4.5)) < 1e-9, "slot0 dist from ship = " + d);
  // anchor itself: the first slot sits on +x at anchor+spacing
  assert.ok(Math.abs(slots[0].x - (rad + 4.5)) < 1e-9, "anchor radius after flip = " + slots[0].x);
});

test("beltClusterSlots: no flip when the anchor is already beyond minShipDist", () => {
  const slots = beltClusterSlots({ x: 0, y: 0 }, CL, 0, 0.7, 26); // rad = 8 + 0.7*14 = 17.8 (no flip, no arena clamp)
  const rad = 8 + 0.7 * 14;
  assert.ok(Math.abs(slots[0].x - (rad + 4.5)) < 1e-9, "anchor stays at 17.8, got " + slots[0].x);
});

test("beltClusterSlots: every slot clamped inside the arena (ship at the rim, anchor outward)", () => {
  const ship = { x: 25, y: 0 };
  const slots = beltClusterSlots(ship, CL, 0, 1.0, 26); // u=0 -> +x (outward), rad = 22
  for (const s of slots) {
    const d = Math.sqrt(s.x * s.x + s.y * s.y);
    assert.ok(d <= 26 - 1.5 + 1e-9, "slot outside arena: " + d);
  }
});

test("beltClusterSlots: deterministic - same inputs, same slots", () => {
  const a = beltClusterSlots({ x: 3, y: -4 }, CL, 0.31, 0.77, 26);
  const b = beltClusterSlots({ x: 3, y: -4 }, CL, 0.31, 0.77, 26);
  assert.deepEqual(a, b);
});
