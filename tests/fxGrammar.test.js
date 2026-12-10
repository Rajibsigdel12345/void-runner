// I810 (E138 P1, ST-736): hazard FX vocabulary - shared telegraph grammar (pure math, DOM-free, no three)
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEL_RATE, telPulse, bandFlash, zoneRing } from '../src/render/fxGrammar.js';

test('TEL_RATE: one heartbeat for danger (unified 2.0)', () => {
  assert.equal(TEL_RATE, 2);
});

test('telPulse: quarter-window midpoint = 0.5 at rate 2', () => {
  assert.equal(telPulse(0.25, 1), 0.5); // t=telDur/4 -> (0.25*2/1)%1
});

test('telPulse: wraps at window edges (t=0 -> 0, t=telDur -> 0)', () => {
  assert.equal(telPulse(0, 1), 0);
  assert.equal(telPulse(1, 1), 0); // two full pulses across the window
  assert.equal(telPulse(1.5, 1), 0); // three pulses -> exact wrap
});

test('telPulse: stays in [0, 1) across a full window (100 samples)', () => {
  for (let i = 0; i <= 100; i++) {
    const p = telPulse((i / 100) * 2.0, 2.0);
    assert.ok(p >= 0 && p < 1, `pulse ${p} out of range at i=${i}`);
  }
});

test('telPulse: rate override reproduces the legacy per-module formulas', () => {
  // chasm's old triple pulse and gate/sweep/shock's old 2.5 pulse, byte-for-byte
  assert.equal(telPulse(0.31, 1.2, 3), (0.31 * 3 / 1.2) % 1);
  assert.equal(telPulse(0.77, 2.0, 2.5), (0.77 * 2.5 / 2.0) % 1);
});

test('bandFlash: endpoints (0.15 floor, 0.5 peak, 50% pulse dip)', () => {
  assert.equal(bandFlash(0, 0), 0.15);
  assert.equal(bandFlash(1, 0), 0.5);
  assert.equal(bandFlash(1, 1), 0.25); // peak ramp dipped by half
  assert.equal(bandFlash(0.5, 0.5), (0.15 + 0.35 * 0.5) * (1 - 0.5 * 0.5));
});

test('bandFlash: monotone ramp-in at zero pulse', () => {
  assert.ok(bandFlash(0.2, 0) < bandFlash(0.6, 0));
  assert.ok(bandFlash(0.6, 0) < bandFlash(1, 0));
});

test('zoneRing: grows 0.35 -> 1.0 while fading 0.7 -> 0', () => {
  const a = zoneRing(0);
  assert.equal(a.scale, 0.35);
  assert.equal(a.opacity, 0.7);
  const b = zoneRing(1);
  assert.equal(b.scale, 1.0);
  assert.equal(b.opacity, 0);
  const m = zoneRing(0.5);
  assert.equal(m.scale, 0.675);
  assert.equal(m.opacity, 0.35);
});

test('grammar is pure + deterministic (same inputs, same outputs)', () => {
  const run = () => [telPulse(0.42, 1.6), bandFlash(0.3, 0.7), zoneRing(0.9)];
  assert.deepEqual(run(), run());
});