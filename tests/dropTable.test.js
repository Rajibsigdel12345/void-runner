// ST-130: power-up drop table + lifetime tests. I130 rebalanced the drop pool:
// (1) a weighted 7-type table replaces the uniform 1/7 roll, (2) abandoned drops
// now expire (dropLife) so a single uncollected drop can no longer clog the
// maxActiveDrops=1 pool forever (playtest data: realized rate 1.0% vs nominal 25%).
import test from "node:test";
import assert from "node:assert/strict";
import { PowerUpField, POWERUP_TYPES } from "../src/core/powerups.js";
import { RNG } from "../src/core/rng.js";
import { CONFIG } from "../src/core/config.js";
import { v2 } from "../src/core/math.js";
import { World } from "../src/core/game.js"; // I806/ST-734 (E137 P1): heal/bonus branch tests

const DT = 1 / 60;
const FAR = { pos: v2(100, 100) }; // outside the arena: no pickup, no magnet

test("drop table: config weights cover all 7 types, positive integers, sum 100", () => {
  const w = CONFIG.powerup.weights;
  assert.equal(Object.keys(w).length, 7);
  let sum = 0;
  for (const t of Object.keys(w)) {
    assert.ok(Number.isInteger(w[t]) && w[t] > 0, t + " weight must be a positive integer");
    sum += w[t];
  }
  assert.equal(sum, 100, "weights sum to 100 (percentages)");
});

test("drop table: deterministic type sequence for a fixed seed", () => {
  const cfg = { ...CONFIG, powerup: { ...CONFIG.powerup, dropChance: 1, maxActiveDrops: 100000 } };
  const seq = (seed) => {
    const f = new PowerUpField(new RNG(seed), cfg);
    const out = [];
    for (let i = 0; i < 50; i++) out.push(f.maybeDrop(v2(0, 0)).type);
    return out;
  };
  assert.deepEqual(seq(1234), seq(1234), "same seed -> same sequence");
  assert.notDeepEqual(seq(1234), seq(1235), "different seed -> different sequence");
});

test("drop table: distribution tracks the weights (20k draws)", () => {
  const cfg = { ...CONFIG, powerup: { ...CONFIG.powerup, dropChance: 1, maxActiveDrops: 100000 } };
  const f = new PowerUpField(new RNG(42), cfg);
  const counts = {};
  const N = 20000;
  for (let i = 0; i < N; i++) {
    const t = f.maybeDrop(v2(0, 0)).type;
    counts[t] = (counts[t] || 0) + 1;
  }
  for (const t of Object.keys(CONFIG.powerup.weights)) {
    const share = (counts[t] || 0) / N;
    const expected = CONFIG.powerup.weights[t] / 100;
    assert.ok(Math.abs(share - expected) < 0.02, t + " share " + share.toFixed(3) + " vs expected " + expected);
  }
});

test("drop table: a zero-weight type never rolls and the rest rescale", () => {
  const cfg = {
    ...CONFIG,
    powerup: { ...CONFIG.powerup, dropChance: 1, maxActiveDrops: 100000, weights: { ...CONFIG.powerup.weights, slowmo: 0 } },
  };
  const f = new PowerUpField(new RNG(7), cfg);
  let sawOther = false;
  for (let i = 0; i < 3000; i++) {
    const t = f.maybeDrop(v2(0, 0)).type;
    assert.notEqual(t, "slowmo", "slowmo has zero weight");
    if (t !== "slowmo") sawOther = true;
  }
  assert.ok(sawOther, "other types still roll");
});

test("drop lifetime: expires exactly at dropLife and frees the pool", () => {
  const cfg = { ...CONFIG, powerup: { ...CONFIG.powerup, dropChance: 1, drift: 0 } };
  const f = new PowerUpField(new RNG(5), cfg);
  const d = f.maybeDrop(v2(0, 0));
  assert.ok(d);
  const L = CONFIG.powerup.dropLife;
  for (let i = 0; i < Math.ceil(L / DT) - 1; i++) f.step(DT, FAR);
  assert.equal(f.count, 1, "alive just before dropLife");
  f.step(DT, FAR);
  assert.equal(f.count, 0, "expired at dropLife");
  assert.ok(f.maybeDrop(v2(0, 0)), "pool freed after expiry");
});

test("drop lifetime: a pickup before expiry still applies the effect", () => {
  const cfg = { ...CONFIG, powerup: { ...CONFIG.powerup, dropChance: 1, drift: 0 } };
  const f = new PowerUpField(new RNG(6), cfg);
  const d = f.maybeDrop(v2(0, 0));
  const L = CONFIG.powerup.dropLife;
  for (let i = 0; i < Math.ceil(L / DT) - 5; i++) f.step(DT, FAR);
  const ups = f.step(DT, { pos: v2(0, 0) }); // ship on top of the drop
  assert.equal(ups.length, 1, "one pickup");
  assert.equal(f.count, 0);
  const applied = d.type === "bomb" ? f.takeInstant() === "bomb" : f.active(d.type);
  assert.ok(applied, "effect applied on pickup (" + d.type + ")");
});

test("drop cap: a full pool returns null without perturbing the RNG", () => {
  const f = new PowerUpField(new RNG(9), CONFIG);
  while (f.count < 1) f.maybeDrop(v2(0, 0));
  const s1 = f.rng._s;
  assert.equal(f.maybeDrop(v2(0, 0)), null, "null at the cap");
  assert.equal(f.rng._s, s1, "no RNG draws at the cap");
  assert.equal(f.count, 1);
});


// ST-732 (I802): NOVA BURST - the 10th drop type: instant (like bomb), wave-gated w12.
test("nova: config pin (instant, wave-gated w12, fourth-to-last in the type order)", () => {
  const t = CONFIG.powerup.types.nova;
  assert.equal(t.dur, 0, "nova is instant (no active timer, like bomb)");
  assert.equal(t.radius, 6.5);
  assert.equal(t.invuln, 0.6);
  assert.equal(CONFIG.powerup.firstWave.nova, 12);
  assert.equal(CONFIG.powerup.waveWeights.nova, 6);
  assert.equal(CONFIG.powerup.weights.nova, undefined, "base weights table untouched (7 types)");
  assert.ok(POWERUP_TYPES.includes("nova"));
  assert.equal(POWERUP_TYPES[POWERUP_TYPES.length - 4], "nova", "nova is fourth-to-last in the type order (pin; I803/ST-733 appended phase, I806/ST-734 appended repair, I807/ST-735 appended mirror LAST)");
  assert.equal(CONFIG.fx.shakeTable.nova, 0.82, "shake rung (0.8 bulwarkDeath < 0.82 < 0.85 gunshipDeath)");
  assert.equal(CONFIG.fx.flashTable.nova, 0.3, "flash rung (below the bomb 0.35)");
  assert.equal(CONFIG.fx.palette.pickup.nova, 0x7d9dff, "pickup color");
});

test("nova: apply queues an instant, not a timed effect (no timeLeft key)", () => {
  const f = new PowerUpField(new RNG(5), CONFIG);
  f.apply("nova");
  assert.equal(f.active("nova"), false, "no active nova timer");
  assert.ok(!Object.prototype.hasOwnProperty.call(f.timeLeft, "nova"), "no timeLeft.nova property (not in TIMED)");
  assert.equal(f.takeInstant(), "nova", "queued instant resolves");
  assert.equal(f.takeInstant(), null, "one-shot");
  f.apply("bomb");
  f.apply("nova");
  assert.equal(f.takeInstant(), "nova", "last instant wins (single slot)");
});

test("nova: pre-gate waves never roll nova and the base table still rolls", () => {
  const f = new PowerUpField(new RNG(11), CONFIG);
  const seen = {};
  for (const wave of [0, 3, 5, 8, 11]) {
    for (let i = 0; i < 3000; i++) {
      const t = f.pickType(wave);
      assert.notEqual(t, "nova", "nova rolled pre-gate at wave " + wave);
      seen[t] = (seen[t] || 0) + 1;
    }
  }
  assert.ok(seen.rapid > 0 && seen.spread > 0 && seen.bomb > 0, "base types still roll pre-gate: " + JSON.stringify(seen));
});

test("nova: post-gate weight 6/130 share over 20k draws (seed 12)", () => {
  const f = new PowerUpField(new RNG(12), CONFIG);
  let nova = 0;
  for (let i = 0; i < 20000; i++) if (f.pickType(12) === "nova") nova++;
  const p = nova / 20000;
  assert.ok(Math.abs(p - 6 / 137) < 0.01, "nova share " + p + " ~ 0.0438 (I803/ST-733: phase fw10 active at w12; I806/ST-734: repair fw8 also active, +7 to the denominator)");
});

test("nova: pickType determinism (same seed equal, diff seed unequal at w15)", () => {
  const a = new PowerUpField(new RNG(777), CONFIG);
  const b = new PowerUpField(new RNG(777), CONFIG);
  const c = new PowerUpField(new RNG(778), CONFIG);
  const seq = (f) => { const out = []; for (let i = 0; i < 50; i++) out.push(f.pickType(15)); return out; };
  assert.deepEqual(seq(a), seq(b), "same seed -> same sequence");
  assert.notDeepEqual(seq(c), seq(a), "different seed -> different sequence");
});
// ST-733 (I803): PHASE SHIFT - the 11th drop type: 5 s intangibility, wave-gated w10.
test("phase: config pin (5 s, wave-gated w10, third-to-last in the type order)", () => {
  const t = CONFIG.powerup.types.phase;
  assert.equal(t.dur, 5, "phase lasts 5 s");
  assert.equal(CONFIG.powerup.firstWave.phase, 10);
  assert.equal(CONFIG.powerup.waveWeights.phase, 6);
  assert.equal(CONFIG.powerup.weights.phase, undefined, "base weights table untouched (7 types)");
  assert.ok(POWERUP_TYPES.includes("phase"));
  assert.equal(POWERUP_TYPES[POWERUP_TYPES.length - 3], "phase", "phase is third-to-last in the type order (pin; I806/ST-734 appended repair, I807/ST-735 appended mirror LAST)");
  assert.equal(CONFIG.fx.palette.pickup.phase, 0xd0ffd8, "pickup color (luma 242.2 < 250, distinct from magnet 0x69f0ae)");
});

test("phase: pre-gate waves never roll phase and the base table still rolls", () => {
  const f = new PowerUpField(new RNG(71), CONFIG);
  const seen = {};
  for (const wave of [0, 3, 5, 8, 9]) {
    for (let i = 0; i < 3000; i++) {
      const t = f.pickType(wave);
      assert.notEqual(t, "phase", "phase rolled pre-gate at wave " + wave);
      seen[t] = (seen[t] || 0) + 1;
    }
  }
  assert.ok(seen.rapid > 0 && seen.spread > 0 && seen.bomb > 0, "base types still roll pre-gate: " + JSON.stringify(seen));
});

test("phase: post-gate weight 6/124 share over 20k draws at w10 (seed 72)", () => {
  const f = new PowerUpField(new RNG(72), CONFIG);
  let n = 0;
  for (let i = 0; i < 20000; i++) if (f.pickType(10) === "phase") n++;
  const p = n / 20000;
  assert.ok(Math.abs(p - 6 / 131) < 0.01, "phase share " + p + " ~ 0.0458 (at w10: base 100 + overcharge 10 + drone 8 + repair 7 + phase 6; nova fw12 not yet)");
});

test("phase: is a timed effect with refresh-no-stack", () => {
  const f = new PowerUpField(new RNG(73), CONFIG);
  f.apply("phase");
  assert.equal(f.timeLeft.phase, 5, "timed: own property 5");
  assert.ok(f.active("phase"));
  assert.equal(f.takeInstant(), null, "not an instant");
  f.step(3, null);
  assert.equal(f.timeLeft.phase, 2);
  f.apply("phase");
  assert.equal(f.timeLeft.phase, 5, "refresh, never stack (not 8)");
});


// ST-734 (I806): REPAIR - the 12th drop type: instant heal-or-bonus, wave-gated w8.
const NEUTRAL = { thrust: { x: 0, y: 0 }, aimPoint: null, firing: false };
function parkedWorld(seed) {
  const w = new World(new RNG(seed));
  w.begin();
  w.waves.state = "intermission";
  w.waves.intermission = 100;
  return w;
}

test("repair: config pin (instant, wave-gated w8, second-to-last in the type order)", () => {
  const t = CONFIG.powerup.types.repair;
  assert.equal(t.dur, 0, "repair is instant (no active timer, like bomb)");
  assert.equal(t.points, 250, "at-max bonus is 250 flat");
  assert.equal(CONFIG.powerup.firstWave.repair, 8);
  assert.equal(CONFIG.powerup.waveWeights.repair, 7);
  assert.equal(CONFIG.powerup.weights.repair, undefined, "base weights table untouched (7 types)");
  assert.ok(POWERUP_TYPES.includes("repair"));
  assert.equal(POWERUP_TYPES[POWERUP_TYPES.length - 2], "repair", "repair is second-to-last in the type order (pin; I807/ST-735 appended mirror LAST)");
  assert.equal(CONFIG.fx.palette.pickup.repair, 0xff8fb0, "pickup color (rose, luma 169.2)");
  const f = new PowerUpField(new RNG(21), CONFIG);
  f.apply("repair");
  assert.ok(!Object.prototype.hasOwnProperty.call(f.timeLeft, "repair"), "no timeLeft.repair property (not in TIMED)");
  f.step(0.5, null);
  assert.equal(f.active("repair"), false, "no active timer ever");
});

test("repair: apply queues an instant, not a timed effect (one-shot, single slot)", () => {
  const f = new PowerUpField(new RNG(31), CONFIG);
  f.apply("repair");
  assert.equal(f.takeInstant(), "repair", "queued instant resolves");
  assert.equal(f.takeInstant(), null, "one-shot");
  f.apply("bomb");
  f.apply("repair");
  assert.equal(f.takeInstant(), "repair", "last instant wins (single slot)");
});

test("repair: pre-gate waves never roll repair and the base table still rolls", () => {
  const f = new PowerUpField(new RNG(41), CONFIG);
  const seen = {};
  for (const wave of [0, 2, 4, 5, 7]) {
    for (let i = 0; i < 3000; i++) {
      const t = f.pickType(wave);
      assert.notEqual(t, "repair", "repair rolled pre-gate at wave " + wave);
      seen[t] = (seen[t] || 0) + 1;
    }
  }
  assert.ok(seen.rapid > 0 && seen.spread > 0 && seen.bomb > 0, "base types still roll pre-gate: " + JSON.stringify(seen));
});

test("repair: post-gate weight 7/125 share over 20k draws at w8 (seed 42)", () => {
  const f = new PowerUpField(new RNG(42), CONFIG);
  let n = 0;
  for (let i = 0; i < 20000; i++) if (f.pickType(8) === "repair") n++;
  const p = n / 20000;
  assert.ok(Math.abs(p - 7 / 125) < 0.01, "repair share " + p + " ~ 0.056 (at w8: base 100 + overcharge 10 + drone 8 + repair 7)");
});

test("repair: heal branch restores one life below max (no score)", () => {
  const w = parkedWorld(51);
  w.livesMgr.count = 1;
  const s0 = w.scoreKeeper.score;
  w.powerups.apply("repair");
  w.step(DT, NEUTRAL);
  assert.equal(w.livesMgr.count, 2, "one life restored");
  assert.equal(w.scoreKeeper.score, s0, "no bonus when the heal lands");
});

test("repair: bonus branch at max lives (flat 250, count unchanged)", () => {
  const w = parkedWorld(52);
  w.livesMgr.count = w.livesMgr.max;
  const s0 = w.scoreKeeper.score;
  w.powerups.apply("repair");
  w.step(DT, NEUTRAL);
  assert.equal(w.livesMgr.count, w.livesMgr.max, "count unchanged at max");
  assert.equal(w.scoreKeeper.score, s0 + 250, "flat 250 bonus");
});

test("repair: one-shot via step (no repeat effect on later frames)", () => {
  const w = parkedWorld(53);
  w.livesMgr.count = w.livesMgr.max;
  const s0 = w.scoreKeeper.score;
  w.powerups.apply("repair");
  w.step(DT, NEUTRAL);
  assert.equal(w.scoreKeeper.score, s0 + 250, "bonus paid once");
  w.step(DT, NEUTRAL);
  w.step(DT, NEUTRAL);
  assert.equal(w.scoreKeeper.score, s0 + 250, "no repeat effect on later frames");
});

test("repair: pickType determinism (same seed equal, diff seed unequal at w8)", () => {
  const a = new PowerUpField(new RNG(881), CONFIG);
  const b = new PowerUpField(new RNG(881), CONFIG);
  const c = new PowerUpField(new RNG(882), CONFIG);
  const seq = (f) => { const out = []; for (let i = 0; i < 50; i++) out.push(f.pickType(8)); return out; };
  assert.deepEqual(seq(a), seq(b), "same seed -> same sequence");
  assert.notDeepEqual(seq(c), seq(a), "different seed -> different sequence");
});

// I807/ST-735 (E137 P2): MIRROR - 10 s timed rim reflection, wave-gated w15, LAST in the type order
test("mirror: config pin (10 s timed, wave-gated w15, LAST in the type order)", () => {
  const t = CONFIG.powerup.types.mirror;
  assert.equal(t.dur, 10, "mirror lasts 10 s");
  assert.equal(t.bounces, 1, "one reflection per bullet");
  assert.equal(CONFIG.powerup.firstWave.mirror, 15);
  assert.equal(CONFIG.powerup.waveWeights.mirror, 6);
  assert.equal(CONFIG.powerup.weights.mirror, undefined, "base weights table untouched (7 types)");
  assert.ok(POWERUP_TYPES.includes("mirror"));
  assert.equal(POWERUP_TYPES[POWERUP_TYPES.length - 1], "mirror", "mirror is LAST in the type order (pin)");
  assert.equal(CONFIG.fx.palette.pickup.mirror, 0xdfe9ff, "pickup color (pale steel, luma 232.4)");
  const f = new PowerUpField(new RNG(8071), CONFIG);
  f.apply("mirror");
  assert.ok(Object.prototype.hasOwnProperty.call(f.timeLeft, "mirror"), "mirror is TIMED (timeLeft set, unlike instant repair)");
});

test("mirror: pre-gate waves never roll mirror and the base table still rolls", () => {
  const f = new PowerUpField(new RNG(8072), CONFIG);
  const seen = {};
  for (const wave of [0, 3, 5, 8, 14]) {
    for (let i = 0; i < 3000; i++) {
      const t = f.pickType(wave);
      assert.notEqual(t, "mirror", "mirror rolled pre-gate at wave " + wave);
      seen[t] = (seen[t] || 0) + 1;
    }
  }
  assert.ok(seen.rapid > 0 && seen.spread > 0 && seen.bomb > 0, "base types still roll pre-gate: " + JSON.stringify(seen));
});

test("mirror: post-gate weight 6/143 share over 20k draws at w15 (seed 8073)", () => {
  const f = new PowerUpField(new RNG(8073), CONFIG);
  let n = 0;
  for (let i = 0; i < 20000; i++) if (f.pickType(15) === "mirror") n++;
  const p = n / 20000;
  assert.ok(Math.abs(p - 6 / 143) < 0.01, "mirror share " + p + " ~ 0.042 (at w15: base 100 + overcharge 10 + drone 8 + nova 6 + phase 6 + repair 7 + mirror 6)");
});

test("mirror: active until expiry, refreshes (no stack), expires (seed 8074)", () => {
  const f = new PowerUpField(new RNG(8074), CONFIG);
  f.apply("mirror");
  assert.ok(f.active("mirror"), "active right after pickup");
  f.step(9, null);
  assert.ok(f.active("mirror"), "still active at 9 s");
  f.apply("mirror");
  f.step(9, null);
  assert.ok(f.active("mirror"), "refreshed - never stacks past dur");
  f.step(2, null);
  assert.equal(f.active("mirror"), false, "expired after refresh + 10 s");
});

test("mirror: determinism - same seed -> same w15 sequence (seeds 8075/8076)", () => {
  const a = new PowerUpField(new RNG(8075), CONFIG);
  const b = new PowerUpField(new RNG(8075), CONFIG);
  const c = new PowerUpField(new RNG(8076), CONFIG);
  const seq = (f) => { const out = []; for (let i = 0; i < 50; i++) out.push(f.pickType(15)); return out; };
  assert.deepEqual(seq(a), seq(b), "same seed -> same sequence");
  assert.notDeepEqual(seq(c), seq(a), "different seed -> different sequence");
});
