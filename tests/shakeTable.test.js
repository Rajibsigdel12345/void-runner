import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shakeEnergy } from '../src/core/shakeTable.js';
import { createShake } from '../src/core/fx.js';
import { RNG } from '../src/core/rng.js';
import { CONFIG } from '../src/core/config.js';

const T = CONFIG.fx.shakeTable;

// Behavior preservation: the unified table must carry the exact values the
// call sites used before ST-175 (6 hardcoded literals + 2 config values).
const PREVIOUS = {
  hit: 0.5,
  bomb: 1.0,
  mineExplode: 0.4,
  droneExplode: 0.35,
  bossSpawn: 0.7,
  bossDeath: 1.0,
  wardenSpawn: 0.5,
  wardenDeath: 0.8,
  stingerDeath: 0.6, // ST-229: charger burst rung (0.5 wardenSpawn < 0.6 < 0.8 wardenDeath)
  flyerDeath: 0.65, // ST-232: evasive-target kill rung (0.6 stingerDeath < 0.65 < 0.8 wardenDeath)
  hunterDeath: 0.55, // ST-418: stalker kill rung (0.35 droneExplode < 0.55 < 0.6 stingerDeath)
  gunshipDeath: 0.85, // ST-418: heavy bomber kill rung (0.8 wardenDeath < 0.85 < 1.0 bossDeath)
  gunshipSpawn: 0.55, // ST-418: heavy bomber arrival rung (0.5 wardenSpawn)
  sentryDeath: 0.7,    // ST-448: aimed shooter kill rung (0.65 flyerDeath < 0.7 < 0.8 wardenDeath)
  waspDeath: 0.3,      // ST-448: dasher kill rung (below 0.35 droneExplode)
  podDeath: 0.75,      // ST-448: splitter kill rung (0.7 sentryDeath < 0.75 < 0.8 wardenDeath)
  phantomDeath: 0.35,  // ST-484 (E69): cloaker kill rung (0.3 waspDeath < 0.35 < 0.4 mineExplode)
  haulerDeath: 0.7,     // ST-484 (E69): truck kill rung (0.65 flyerDeath < 0.7 < 0.75 podDeath)
  bulwarkDeath: 0.8,    // ST-484 (E69): enforcer kill rung (0.75 podDeath < 0.8 < 0.85 gunshipDeath)
  sweeperDeath: 0.45,   // ST-518 (E75): arc kill rung (0.4 mineExplode < 0.45 < 0.55 hunterDeath)
  beaconDeath: 0.9,     // ST-518 (E75): signal kill rung (0.85 gunshipDeath < 0.9 < 1.0 bossDeath)
  batterDeath: 0.88,    // ST-665 (E115): artillery kill rung (0.85 gunshipDeath < 0.88 < 0.9 beaconDeath)
  aegisDeath: 0.72,    // ST-666 (E115): escort kill rung (0.7 bossSpawn < 0.72 < 0.75 podDeath)
  pulseDeath: 0.72,   // ST-667 (E115): disruptor kill rung (0.7 bossSpawn < 0.72 < 0.75 podDeath)
  plasmaBlast: 0.3,   // ST-696 (I744): plasma detonation rung (= 0.3 waspDeath, below 0.35 droneExplode)
  missileSplash: 0.25, // I777/ST-724 (E128 P1): missile splash rung (below 0.3 plasmaBlast)
  nova: 0.82, // ST-732 (I802): nova blast rung (0.8 bulwarkDeath < 0.82 < 0.85 gunshipDeath)
};

test('the table is exactly the twenty-seven shaking events', () => {
  assert.deepEqual(Object.keys(T).sort(), Object.keys(PREVIOUS).sort());
});

test('every table value preserves the pre-ST-175 call-site value', () => {
  for (const k of Object.keys(PREVIOUS)) assert.equal(T[k], PREVIOUS[k], k);
});

test('table values are finite, in (0, 1]', () => {
  for (const [k, v] of Object.entries(T)) {
    assert.ok(Number.isFinite(v) && v > 0 && v <= 1, k);
  }
});

test('unknown events shake 0 (the table is the only source of shake)', () => {
  assert.equal(shakeEnergy('rockShieldHit', T), 0);
  assert.equal(shakeEnergy('droneDecay', T), 0);
  assert.equal(shakeEnergy('beltHit', T), 0);
  assert.equal(shakeEnergy('', T), 0);
  assert.equal(shakeEnergy(undefined, T), 0);
});

test('invalid tables shake 0 without throwing', () => {
  assert.equal(shakeEnergy('hit', null), 0);
  assert.equal(shakeEnergy('hit', undefined), 0);
  assert.equal(shakeEnergy('hit', 5), 0);
  assert.equal(shakeEnergy('hit', 'hit'), 0);
});

test('invalid entries (negative, NaN, non-number) shake 0', () => {
  assert.equal(shakeEnergy('a', { a: -0.5 }), 0);
  assert.equal(shakeEnergy('a', { a: NaN }), 0);
  assert.equal(shakeEnergy('a', { a: '0.5' }), 0);
  assert.equal(shakeEnergy('a', { a: null }), 0);
});

test('zero is a valid explicit no-shake entry', () => {
  const v = shakeEnergy('a', { a: 0 });
  assert.equal(v, 0);
  assert.ok(Object.is(v, 0));
});

test('integrates with createShake: table energy feeds the envelope', () => {
  const sh = createShake({ master: 1, decay: 6, amplitude: 0.5 }, new RNG(1));
  sh.trigger(shakeEnergy('hit', T));
  assert.equal(sh.magnitude(), 0.5);
  sh.trigger(shakeEnergy('bomb', T));
  assert.equal(sh.magnitude(), 1); // max-stacking: the deeper bomb wins
  const sh2 = createShake({ master: 0.5, decay: 6, amplitude: 0.5 }, new RNG(2));
  sh2.trigger(shakeEnergy('hit', T));
  assert.equal(sh2.magnitude(), 0.25); // master scale applies at trigger
});

test('master 0 envelope ignores the table', () => {
  const sh = createShake({ master: 0, decay: 6, amplitude: 0.5 }, new RNG(3));
  sh.trigger(shakeEnergy('bomb', T));
  assert.equal(sh.magnitude(), 0);
});