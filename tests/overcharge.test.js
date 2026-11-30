// ST-701 (I749): Overcharge power-up - weapon dmg x2 for 8 s, wave-gated drop (w4+).
// The base 7-type drop table must stay bit-identical below the gate (I130 zero-weight rule).
import test from "node:test";
import assert from "node:assert/strict";
import { PowerUpField, POWERUP_TYPES } from "../src/core/powerups.js";
import { World } from "../src/core/game.js";
import { RNG } from "../src/core/rng.js";
import { CONFIG } from "../src/core/config.js";
import { v2 } from "../src/core/math.js";

const DT = 1 / 60;
const NOINTENT = { thrust: v2(0, 0), aimPoint: null, firing: false };
const FAR = { pos: v2(100, 100) }; // outside the arena: no pickup, no magnet

test("config: overcharge is a timed x2 weapon-dmg type, wave-gated w4 with weight 10", () => {
  const t = CONFIG.powerup.types.overcharge;
  assert.equal(t.dur, 8);
  assert.equal(t.mult, 2);
  assert.equal(CONFIG.powerup.firstWave.overcharge, 4);
  assert.equal(CONFIG.powerup.waveWeights.overcharge, 10);
  assert.ok(POWERUP_TYPES.includes("overcharge"));
  assert.ok(CONFIG.powerup.weights.overcharge === undefined, "base weights table untouched (7 types)");
});

test("bit-identity: no wave arg and waves below the gate roll the base 7-type table", () => {
  const seq = (wave) => {
    const f = new PowerUpField(new RNG(20749), CONFIG);
    const out = [];
    for (let i = 0; i < 200; i++) out.push(f.pickType(wave));
    return out;
  };
  const ref = seq(undefined);
  assert.deepEqual(seq(0), ref, "wave 0 === no wave arg");
  assert.deepEqual(seq(1), ref, "wave 1 === no wave arg");
  assert.deepEqual(seq(3), ref, "wave 3 (just below the gate) === no wave arg");
  assert.ok(ref.every((t) => t !== "overcharge"), "overcharge never rolls pre-gate");
  assert.ok(new Set(ref).size >= 4, "the base table still spreads across types");
});

test("wave >= gate: overcharge rolls at its weight and the rest rescale (20k rolls)", () => {
  const f = new PowerUpField(new RNG(20750), CONFIG);
  const counts = {};
  const N = 20000;
  for (let i = 0; i < N; i++) {
    const t = f.pickType(4);
    counts[t] = (counts[t] || 0) + 1;
  }
  const oc = (counts.overcharge || 0) / N;
  assert.ok(Math.abs(oc - 10 / 110) < 0.02, "overcharge share ~10/110 (got " + oc.toFixed(3) + ")");
  const rapid = (counts.rapid || 0) / N;
  assert.ok(Math.abs(rapid - 20 / 110) < 0.02, "rapid rescales to ~20/110 (got " + rapid.toFixed(3) + ")");
});

test("refresh, never stack: a second pickup resets the timer to dur", () => {
  const f = new PowerUpField(new RNG(20751), CONFIG);
  f.apply("overcharge");
  for (let i = 0; i < 150; i++) f.step(DT, FAR); // 2.5 s of the 8 s timer
  const mid = f.timeLeft.overcharge;
  assert.ok(mid > 5 && mid <= 5.5 + 1e-6, "partway through the timer (got " + mid.toFixed(4) + ")");
  f.apply("overcharge"); // refresh
  assert.equal(f.timeLeft.overcharge, CONFIG.powerup.types.overcharge.dur, "reset to full dur, no stack");
});

test("dmg: a shot fired while overcharge is active carries x2 dmg (cannon base 1)", () => {
  for (const oc of [false, true]) {
    const w = new World(new RNG(20752));
    w.begin();
    for (const r of w.field.rocks) r.dead = true;
    w.field.compact();
    if (oc) w.powerups.apply("overcharge");
    w.ship.aim = 0;
    w.fireWeapon();
    const b = w.weapons.bullets.find((x) => !x.dead);
    assert.ok(b, "a bullet fired");
    assert.equal(b.dmg, oc ? 2 : 1, (oc ? "overcharge" : "base") + " bullet dmg");
  }
});

test("dmg: overcharge exhausts a shielded rock (armor 2) in one hit; a base shot only chips it", () => {
  const mk = (oc) => {
    const cfg = { ...CONFIG, asteroid: { ...CONFIG.asteroid, shielded: { ...CONFIG.asteroid.shielded, armor: 2 } } };
    const w = new World(new RNG(20753), cfg);
    w.begin();
    for (const r of w.field.rocks) r.dead = true;
    w.field.compact();
    const rock = w.field.spawn("M", 1, { x: 3.0, y: 0 }, null, false, null, 0, true);
    assert.ok(rock, "shielded rock spawned");
    rock.vel = v2(0, 0);
    if (oc) w.powerups.apply("overcharge");
    w.ship.aim = 0;
    w.fireWeapon();
    for (let i = 0; i < 60; i++) w.step(DT, NOINTENT);
    return rock;
  };
  const base = mk(false);
  assert.ok(!base.dead, "base shot: armor 2 -> 1, the rock survives");
  assert.equal(base.armor, 1);
  const oc = mk(true);
  assert.ok(oc.dead, "overcharge shot: armor 2 -> 0, the rock is destroyed");
});

test("no extra RNG draws: the wave arg changes nothing at the drop cap", () => {
  const f = new PowerUpField(new RNG(20754), CONFIG);
  while (f.count < 1) f.maybeDrop(v2(0, 0), 1, 4);
  const s1 = f.rng._s;
  assert.equal(f.maybeDrop(v2(0, 0), 1, 4), null, "null at the cap");
  assert.equal(f.rng._s, s1, "no RNG draws at the cap (wave arg)");
});
