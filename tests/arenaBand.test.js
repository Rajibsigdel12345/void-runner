import { test } from "node:test";
import assert from "node:assert/strict";
import { bandThemeForWave } from "../src/core/arenaBand.js";
import { CONFIG } from "../src/core/config.js";

test("bandThemeForWave: null when cfg.arenaBands absent", () => {
  assert.equal(bandThemeForWave(50, { foo: 1 }), null);
  assert.equal(bandThemeForWave(50, null), null);
  assert.equal(bandThemeForWave(50, {}), null);
});

test("bandThemeForWave: null for wave below firstWave (w9 and w1)", () => {
  assert.equal(bandThemeForWave(9, CONFIG), null);
  assert.equal(bandThemeForWave(1, CONFIG), null);
  assert.equal(bandThemeForWave(0, CONFIG), null);
});

test("bandThemeForWave: band-1 at w10, w15, w19 (band edge inclusive)", () => {
  const p1 = CONFIG.arenaBands.bands[0].palette;
  for (const w of [10, 15, 19]) {
    assert.deepEqual(bandThemeForWave(w, CONFIG), p1);
  }
});

test("bandThemeForWave: band-1 at w20, w25 (ST-709 re-pin: band 1 now caps at w27)", () => {
  const p1 = CONFIG.arenaBands.bands[1].palette;
  for (const w of [20, 25]) {
    assert.deepEqual(bandThemeForWave(w, CONFIG), p1);
  }
});

test("bandThemeForWave: band-2 The Hollow at w28, w39 (ST-714 re-pin: band 2 now caps at w39)", () => {
  const p2 = CONFIG.arenaBands.bands[2].palette;
  for (const w of [28, 39]) {
    assert.deepEqual(bandThemeForWave(w, CONFIG), p2);
  }
});

test("bandThemeForWave: band-3 The Updraft at w40, w49 (ST-728: band 3 caps at w49)", () => {
  const p3 = CONFIG.arenaBands.bands[3].palette;
  for (const w of [40, 49]) {
    assert.deepEqual(bandThemeForWave(w, CONFIG), p3);
  }
});

test("bandThemeForWave: band-4 The Meridian at w50, w100 (ST-728)", () => {
  const p4 = CONFIG.arenaBands.bands[4].palette;
  for (const w of [50, 100]) {
    assert.deepEqual(bandThemeForWave(w, CONFIG), p4);
  }
});

test("bandThemeForWave: exactly 5 channels, all 0..0xffffff ints", () => {
  for (const w of [10, 19, 20, 100]) {
    const t = bandThemeForWave(w, CONFIG);
    assert.ok(t);
    assert.deepEqual(Object.keys(t).sort(), ["accent", "floor", "grid", "sky", "stars"]);
    for (const ch of Object.keys(t)) {
      const v = t[ch];
      assert.ok(Number.isInteger(v) && v >= 0 && v <= 0xffffff, ch + " = " + v);
    }
  }
});

test("bandThemeForWave: sanitizes bad palette rows (NaN/overflow/garbage never leak)", () => {
  const cfg = { arenaBands: { firstWave: 10, bands: [{ to: 19, palette: { sky: NaN, stars: -5, floor: 0x2000000, grid: "x", accent: 0.4 } }] } };
  const t = bandThemeForWave(10, cfg);
  assert.ok(t);
  assert.equal(t.sky, 0);
  assert.equal(t.stars, 0);
  assert.equal(t.floor, 0xffffff);
  assert.equal(t.grid, 0);
  assert.equal(t.accent, 0); // round(0.4) = 0
});

test("bandThemeForWave: deterministic - deep-equal across repeated calls", () => {
  assert.deepEqual(bandThemeForWave(20, CONFIG), bandThemeForWave(20, CONFIG));
  assert.deepEqual(bandThemeForWave(12, CONFIG), bandThemeForWave(12, CONFIG));
});

test("bandThemeForWave: odd wave shapes never throw (NaN/Infinity/negative/string/null)", () => {
  for (const w of [NaN, Infinity, -Infinity, -1, "12", null, undefined]) {
    assert.doesNotThrow(() => bandThemeForWave(w, CONFIG));
  }
});
