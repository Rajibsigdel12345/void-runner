// ST-669 (I717, E115) + ST-685 (I733, E118): the encounter layer - unit tests.
// Pure-core (no three, no DOM). Fifteen frozen checks over the design
// decisions (I717 baseline + I733 band-weighted profiles, WITH MEASUREMENT):
//   1-2 NEUTRAL identity (below firstWave=10 / disabled / missing cfg)
//   3-4 determinism (identical across calls + seeds; real archetype at/above firstWave)
//   5a  pinned LEGACY sequence (seed 71501, waves 20-49, no-profiles cfg = I717 bit-identical)
//   5b  pinned CONFIG sequence (seed 71501, waves 20-49, band-weighted profiles WITH MEASUREMENT;
//        ST-709 re-pin: w28-39 on the band-2 HUNTER/ELITE row; ST-714 re-pin: w40-49 on the
//        band-3 The Updraft row - 1 wave changed (w42 SWARM->SIEGE), w20-39 byte-identical to the
//        pre-I762 pin (proves the band split at w39/w40 is clean))
//   6   30-seed distribution w10-49 (cap <= 40% per archetype + minGap holds)
//   7   clipping w10-49 (new-type extras respect their firstWave)
//   8   boundedness w10-49 (archetype in table; rockMult + extras == table row)
//   9   wiring (a): a NEUTRAL hook is bit-identical to no hook (waves 1-25)
//  10   wiring (b): rockMult scales toSpawn on a non-breather, not the breather
//  11   wiring (c): World gate (endless live = real; campaign + replay = null)
//  12   ST-685 band 0 (w10-19) profile - AMBUSH+HUNTER dominate
//  13   ST-685 band 1 (w20-27) profile - SIEGE+ELITE dominate (ST-709 re-pin: band 1 caps at w27)
//  13b  ST-709 band 2 (w28-49) profile - HUNTER most-frequent non-MIXED (30 seeds)
//  13d  ST-728 band 4 (w50-59) profile - HUNTER most-frequent non-MIXED (100 seeds: HUNTER 254 vs ELITE 236 WITH MEASUREMENT)
//  14   ST-685 legacy fallback - profiles without arenaBands = the I717 uniform pick
//  15   ST-685 legacy fallback - a wave below arenaBands.firstWave stays uniform

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NEUTRAL, ARCHETYPES, encounterForWave } from '../src/core/encounter.js';
import { WaveDirector } from '../src/core/waves.js';
import { AsteroidField } from '../src/core/asteroids.js';
import { RNG } from '../src/core/rng.js';
import { CONFIG } from '../src/core/config.js';
import { World } from '../src/core/game.js';

const DT = CONFIG.wave.intermission + 0.01;

test('encounter (1): NEUTRAL identity - waves below firstWave (10) are the shared object', () => {
  for (let w = 1; w <= 9; w++) {
    assert.strictEqual(encounterForWave(1, w, CONFIG), NEUTRAL);
  }
});

test('encounter (2): NEUTRAL identity - disabled + missing cfg', () => {
  const disabled = { ...CONFIG, encounter: { enabled: false, firstWave: 20 } };
  assert.strictEqual(encounterForWave(1, 25, disabled), NEUTRAL);
  assert.strictEqual(encounterForWave(1, 25, {}), NEUTRAL);
});

test('encounter (3): determinism - identical across calls and seeds', () => {
  for (const s of [1, 999983, 71501]) {
    for (let w = 10; w <= 49; w++) {
      assert.deepEqual(encounterForWave(s, w, CONFIG), encounterForWave(s, w, CONFIG));
    }
  }
});

test('encounter (4): determinism - a real (non-NEUTRAL) archetype at/above firstWave', () => {
  for (const s of [1, 999983, 71501]) {
    for (let w = 10; w <= 49; w++) {
      const e = encounterForWave(s, w, CONFIG);
      assert.notStrictEqual(e, NEUTRAL);
      assert.notEqual(e.archetype, 'NONE');
    }
  }
});

test('encounter (5a): pinned LEGACY sequence - seed 71501, waves 20-49, no-profiles cfg (I717 bit-identical)', () => {
  const legacy = { ...CONFIG, encounter: { enabled: true, firstWave: 20, minGap: 2, mixedWeight: 0.25 } };
  const PIN = {
    20: { archetype: 'ELITE', rockMult: 1.1, extras: { warden: 1, batter: 1 } },
    21: { archetype: 'HUNTER', rockMult: 0.9, extras: { hunter: 2 } },
    22: { archetype: 'MIXED', rockMult: 1, extras: {} },
    23: { archetype: 'SIEGE', rockMult: 1.25, extras: { gunship: 1, hauler: 1, batter: 1 } },
    24: { archetype: 'HUNTER', rockMult: 0.9, extras: { hunter: 2, aegis: 1 } },
    25: { archetype: 'MIXED', rockMult: 1, extras: {} },
    26: { archetype: 'SWARM', rockMult: 0.8, extras: { wasp: 2, drone: 1 } },
    27: { archetype: 'AMBUSH', rockMult: 1, extras: { phantom: 1, stinger: 1, pulse: 1 } },
    28: { archetype: 'HUNTER', rockMult: 0.9, extras: { hunter: 2, aegis: 1 } },
    29: { archetype: 'ELITE', rockMult: 1.1, extras: { warden: 1, aegis: 1, batter: 1 } },
    30: { archetype: 'AMBUSH', rockMult: 1, extras: { phantom: 1, stinger: 1, pulse: 1 } },
    31: { archetype: 'SIEGE', rockMult: 1.25, extras: { gunship: 1, hauler: 1, batter: 1 } },
    32: { archetype: 'ELITE', rockMult: 1.1, extras: { warden: 1, aegis: 1, batter: 1 } },
    33: { archetype: 'HUNTER', rockMult: 0.9, extras: { hunter: 2, aegis: 1 } },
    34: { archetype: 'MIXED', rockMult: 1, extras: {} },
    35: { archetype: 'ELITE', rockMult: 1.1, extras: { warden: 1, aegis: 1, batter: 1 } },
    36: { archetype: 'SWARM', rockMult: 0.8, extras: { wasp: 2, drone: 1 } },
    37: { archetype: 'HUNTER', rockMult: 0.9, extras: { hunter: 2, aegis: 1 } },
    38: { archetype: 'ELITE', rockMult: 1.1, extras: { warden: 1, aegis: 1, batter: 1 } },
    39: { archetype: 'MIXED', rockMult: 1, extras: {} },
    40: { archetype: 'HUNTER', rockMult: 0.9, extras: { hunter: 2, aegis: 1 } },
    41: { archetype: 'AMBUSH', rockMult: 1, extras: { phantom: 1, stinger: 1, pulse: 1 } },
    42: { archetype: 'SWARM', rockMult: 0.8, extras: { wasp: 2, drone: 1 } },
    43: { archetype: 'SIEGE', rockMult: 1.25, extras: { gunship: 1, hauler: 1, batter: 1 } },
    44: { archetype: 'MIXED', rockMult: 1, extras: {} },
    45: { archetype: 'ELITE', rockMult: 1.1, extras: { warden: 1, aegis: 1, batter: 1 } },
    46: { archetype: 'SIEGE', rockMult: 1.25, extras: { gunship: 1, hauler: 1, batter: 1 } },
    47: { archetype: 'HUNTER', rockMult: 0.9, extras: { hunter: 2, aegis: 1 } },
    48: { archetype: 'SWARM', rockMult: 0.8, extras: { wasp: 2, drone: 1 } },
    49: { archetype: 'MIXED', rockMult: 1, extras: {} },
  };
  for (let w = 20; w <= 49; w++) {
    assert.deepEqual(encounterForWave(71501, w, legacy), PIN[w], 'wave ' + w + ' deviates from the pinned LEGACY sequence');
  }
});

test('encounter (5b): pinned CONFIG sequence - seed 71501, waves 20-49, band-weighted profiles (ST-685, I733 WITH MEASUREMENT)', () => {
  const PIN = {
    20: { archetype: "ELITE", rockMult: 1.1, extras: { warden: 1, batter: 1 } },
    21: { archetype: "SIEGE", rockMult: 1.25, extras: { gunship: 1, hauler: 1, batter: 1 } },
    22: { archetype: "MIXED", rockMult: 1, extras: {} },
    23: { archetype: "HUNTER", rockMult: 0.9, extras: { hunter: 2, aegis: 1 } },
    24: { archetype: "ELITE", rockMult: 1.1, extras: { warden: 1, aegis: 1, batter: 1 } },
    25: { archetype: "MIXED", rockMult: 1, extras: {} },
    26: { archetype: "SIEGE", rockMult: 1.25, extras: { gunship: 1, hauler: 1, batter: 1 } },
    27: { archetype: "AMBUSH", rockMult: 1, extras: { phantom: 1, stinger: 1, pulse: 1 } },
    28: { archetype: "HUNTER", rockMult: 0.9, extras: { hunter: 2, aegis: 1 } },
    29: { archetype: "ELITE", rockMult: 1.1, extras: { warden: 1, aegis: 1, batter: 1 } },
    30: { archetype: "AMBUSH", rockMult: 1, extras: { phantom: 1, stinger: 1, pulse: 1 } },
    31: { archetype: "SIEGE", rockMult: 1.25, extras: { gunship: 1, hauler: 1, batter: 1 } },
    32: { archetype: "ELITE", rockMult: 1.1, extras: { warden: 1, aegis: 1, batter: 1 } },
    33: { archetype: "AMBUSH", rockMult: 1, extras: { phantom: 1, stinger: 1, pulse: 1 } },
    34: { archetype: "MIXED", rockMult: 1, extras: {} },
    35: { archetype: "ELITE", rockMult: 1.1, extras: { warden: 1, aegis: 1, batter: 1 } },
    36: { archetype: "SWARM", rockMult: 0.8, extras: { wasp: 2, drone: 1 } },
    37: { archetype: "HUNTER", rockMult: 0.9, extras: { hunter: 2, aegis: 1 } },
    38: { archetype: "ELITE", rockMult: 1.1, extras: { warden: 1, aegis: 1, batter: 1 } },
    39: { archetype: "MIXED", rockMult: 1, extras: {} },
    40: { archetype: "HUNTER", rockMult: 0.9, extras: { hunter: 2, aegis: 1 } },
    41: { archetype: "AMBUSH", rockMult: 1, extras: { phantom: 1, stinger: 1, pulse: 1 } },
    42: { archetype: "SIEGE", rockMult: 1.25, extras: { gunship: 1, hauler: 1, batter: 1 } },
    43: { archetype: "HUNTER", rockMult: 0.9, extras: { hunter: 2, aegis: 1 } },
    44: { archetype: "MIXED", rockMult: 1, extras: {} },
    45: { archetype: "ELITE", rockMult: 1.1, extras: { warden: 1, aegis: 1, batter: 1 } },
    46: { archetype: "AMBUSH", rockMult: 1, extras: { phantom: 1, stinger: 1, pulse: 1 } },
    47: { archetype: "HUNTER", rockMult: 0.9, extras: { hunter: 2, aegis: 1 } },
    48: { archetype: "SWARM", rockMult: 0.8, extras: { wasp: 2, drone: 1 } },
    49: { archetype: "MIXED", rockMult: 1, extras: {} },
  };
  for (let w = 20; w <= 49; w++) {
    assert.deepEqual(encounterForWave(71501, w, CONFIG), PIN[w], 'wave ' + w + ' deviates from the pinned CONFIG sequence');
  }
});
test('encounter (6): 30-seed distribution - cap <= 40% per archetype + minGap holds', () => {
  const total = {};
  let cells = 0, gapViolations = 0;
  for (let s = 1; s <= 30; s++) {
    let a0 = null, a1 = null;
    for (let w = 10; w <= 49; w++) {
      const e = encounterForWave(s, w, CONFIG);
      total[e.archetype] = (total[e.archetype] || 0) + 1;
      cells++;
      if (e.archetype === a1 || e.archetype === a0) gapViolations++;
      a0 = a1; a1 = e.archetype;
    }
  }
  assert.equal(cells, 1200);
  assert.equal(gapViolations, 0, 'minGap 2 was violated (same archetype within 2 waves)');
  for (const [k, v] of Object.entries(total)) {
    assert.ok(v / cells <= 0.40, k + ' ' + v + '/' + cells + ' > 40% cap');
  }
});

test('encounter (7): clipping - new-type extras respect their firstWave (30 seeds)', () => {
  for (let s = 1; s <= 30; s++) {
    for (let w = 10; w <= 49; w++) {
      const e = encounterForWave(s, w, CONFIG);
      if ('aegis' in e.extras) assert.ok(w >= CONFIG.aegis.firstWave, 'aegis at wave ' + w + ' < ' + CONFIG.aegis.firstWave);
      if ('pulse' in e.extras) assert.ok(w >= CONFIG.pulse.firstWave, 'pulse at wave ' + w + ' < ' + CONFIG.pulse.firstWave);
      if ('batter' in e.extras) assert.ok(w >= CONFIG.batter.firstWave, 'batter at wave ' + w + ' < ' + CONFIG.batter.firstWave);
    }
  }
});

test('encounter (8): boundedness - archetype in table; rockMult + extras == table row', () => {
  const keys = Object.keys(ARCHETYPES);
  for (let s = 1; s <= 30; s++) {
    for (let w = 10; w <= 49; w++) {
      const e = encounterForWave(s, w, CONFIG);
      assert.ok(keys.includes(e.archetype), 'unknown archetype ' + e.archetype);
      assert.equal(e.rockMult, ARCHETYPES[e.archetype].rockMult, 'rockMult deviates at wave ' + w);
      for (const [type, n] of Object.entries(e.extras)) {
        assert.equal(n, ARCHETYPES[e.archetype].extras[type], 'extra ' + type + ' deviates at wave ' + w);
      }
    }
  }
});

function driveTo(hook, waveCleared) {
  const rng = new RNG(7), field = new AsteroidField(rng, CONFIG), d = new WaveDirector(rng, field, CONFIG);
  if (hook) d.onEncounter = hook;
  d.start();
  let g = 0;
  while (!(d.state === 'intermission' && d.wave === waveCleared) && g++ < 50000) {
    d.step(DT);
    if (d.state === 'active') field.clear();
  }
  return d;
}

test('encounter (9): wiring (a) - a NEUTRAL hook is bit-identical to no hook (waves 1-25)', () => {
  const rngA = new RNG(7), fieldA = new AsteroidField(rngA, CONFIG), dirA = new WaveDirector(rngA, fieldA, CONFIG);
  const rngB = new RNG(7), fieldB = new AsteroidField(rngB, CONFIG), dirB = new WaveDirector(rngB, fieldB, CONFIG);
  dirB.onEncounter = () => NEUTRAL;
  dirA.start(); dirB.start();
  let steps = 0;
  while (dirA.wave < 25 && steps++ < 200000) {
    dirA.step(DT); dirB.step(DT);
    fieldA.clear(); fieldB.clear();
    assert.equal(dirA.wave, dirB.wave);
    assert.equal(dirA.state, dirB.state);
    assert.equal(dirA.toSpawn, dirB.toSpawn);
  }
  assert.ok(dirA.wave >= 25, 'did not reach wave 25 (stuck at ' + dirA.wave + ')');
});

test('encounter (10): wiring (b) - rockMult scales toSpawn on a non-breather, not the breather', () => {
  const hook = (w) => (w >= 21 ? { archetype: 'SIEGE', extras: {}, rockMult: 1.25 } : null);
  const y21 = driveTo(hook, 20);
  y21.field.clear();
  for (let i = 0; i < y21.concurrentLimit; i++) y21.field.spawn('L', 1);
  y21.step(DT);
  assert.equal(y21.wave, 21);
  assert.equal(y21.toSpawn, Math.round(y21.contentFor(21) * 1), 'breather must stay rock-clean');
  const y22 = driveTo(hook, 21);
  y22.field.clear();
  for (let i = 0; i < y22.concurrentLimit; i++) y22.field.spawn('L', 1);
  y22.step(DT);
  assert.equal(y22.wave, 22);
  assert.equal(y22.toSpawn, Math.round(y22.contentFor(22) * 1.25), 'non-breather must be rock-scaled');
  const x22 = driveTo(null, 21);
  x22.field.clear();
  for (let i = 0; i < x22.concurrentLimit; i++) x22.field.spawn('L', 1);
  x22.step(DT);
  assert.equal(x22.wave, 22);
  assert.equal(x22.toSpawn, x22.contentFor(22), 'hookless must be unscaled');
});

test('encounter (11): wiring (c) - World gate (endless live = real; campaign + replay = null)', () => {
  const w = new World(new RNG(1));
  w.begin();
  const e25 = w._encounterForWave(25);
  assert.ok(e25, 'endless live run should yield an encounter at wave 25');
  assert.notEqual(e25.archetype, 'NONE');
  w.mode = 'campaign';
  assert.equal(w._encounterForWave(25), null, 'campaign must stay NEUTRAL');
  w.mode = 'endless';
  w.replayMode = true;
  assert.equal(w._encounterForWave(25), null, 'replay must stay NEUTRAL');
});

test('encounter (12): ST-685 band 0 (w10-19) profile - AMBUSH+HUNTER dominate among non-MIXED (30 seeds)', () => {
  const c = {};
  for (let s = 1; s <= 30; s++) {
    for (let w = 10; w <= 19; w++) {
      const a = encounterForWave(s, w, CONFIG).archetype;
      if (a !== 'MIXED') c[a] = (c[a] || 0) + 1;
    }
  }
  const fast = (c.AMBUSH || 0) + (c.HUNTER || 0);
  const rest = (c.SWARM || 0) + (c.SIEGE || 0) + (c.ELITE || 0);
  assert.ok(fast > rest, 'band 0 profile not dominant: AMBUSH+HUNTER ' + fast + ' vs rest ' + rest);
});

test('encounter (13): ST-685 band 1 (w20-27) profile - SIEGE+ELITE dominate among non-MIXED (30 seeds)', () => {
  const c = {};
  for (let s = 1; s <= 30; s++) {
    for (let w = 20; w <= 27; w++) {
      const a = encounterForWave(s, w, CONFIG).archetype;
      if (a !== 'MIXED') c[a] = (c[a] || 0) + 1;
    }
  }
  const heavy = (c.SIEGE || 0) + (c.ELITE || 0);
  const rest = (c.SWARM || 0) + (c.AMBUSH || 0) + (c.HUNTER || 0);
  assert.ok(heavy > rest, 'band 1 profile not dominant: SIEGE+ELITE ' + heavy + ' vs rest ' + rest);
});

test('encounter (13b): ST-709 band 2 (w28-39) profile - HUNTER most-frequent non-MIXED archetype (ST-714: band 2 caps at w39, 30 seeds)', () => {
  const c = {};
  for (let s = 1; s <= 30; s++) {
    for (let w = 28; w <= 39; w++) {
      const a = encounterForWave(s, w, CONFIG).archetype;
      if (a !== 'MIXED') c[a] = (c[a] || 0) + 1;
    }
  }
  for (const k of ['SWARM', 'SIEGE', 'AMBUSH', 'ELITE']) {
    assert.ok((c.HUNTER || 0) > (c[k] || 0), 'band 2 profile not HUNTER-led: HUNTER ' + (c.HUNTER || 0) + ' vs ' + k + ' ' + (c[k] || 0));
  }
});

test('encounter (13c): ST-714 band 3 (w40-49) profile - HUNTER most-frequent non-MIXED archetype (100 seeds: band 3 is a tighter HUNTER/ELITE/SIEGE race, weights 4/3/3, than band 2, so a larger sample resolves the single-archetype lead: HUNTER 204 vs ELITE 194 WITH MEASUREMENT)', () => {
  const c = {};
  for (let s = 1; s <= 100; s++) {
    for (let w = 40; w <= 49; w++) {
      const a = encounterForWave(s, w, CONFIG).archetype;
      if (a !== 'MIXED') c[a] = (c[a] || 0) + 1;
    }
  }
  for (const k of ['SWARM', 'SIEGE', 'AMBUSH', 'ELITE']) {
    assert.ok((c.HUNTER || 0) > (c[k] || 0), 'band 3 profile not HUNTER-led: HUNTER ' + (c.HUNTER || 0) + ' vs ' + k + ' ' + (c[k] || 0));
  }
});

test('encounter (13d): ST-728 band 4 (w50-59) profile - HUNTER most-frequent non-MIXED archetype (100 seeds: weights {1,1,1,5,4}; HUNTER 254 vs ELITE 236 WITH MEASUREMENT)', () => {
  const c = {};
  for (let s = 1; s <= 100; s++) { for (let w = 50; w <= 59; w++) { const a = encounterForWave(s, w, CONFIG).archetype; if (a !== 'MIXED') c[a] = (c[a] || 0) + 1; } }
  for (const k of ['SWARM', 'SIEGE', 'AMBUSH', 'ELITE']) { assert.ok((c.HUNTER || 0) > (c[k] || 0), 'band 4 profile not HUNTER-led: HUNTER ' + (c.HUNTER || 0) + ' vs ' + k + ' ' + (c[k] || 0)); }
});

test('encounter (14): ST-685 legacy fallback - profiles without arenaBands = the I717 uniform pick (seed 71501, w20-49)', () => {
  const cfg = { ...CONFIG, arenaBands: undefined, encounter: { enabled: true, firstWave: 20, minGap: 2, mixedWeight: 0.25, profiles: CONFIG.encounter.profiles } };
  for (let w = 20; w <= 49; w++) {
    assert.deepEqual(encounterForWave(71501, w, cfg), encounterForWave(71501, w, { ...CONFIG, encounter: { enabled: true, firstWave: 20, minGap: 2, mixedWeight: 0.25 } }), 'wave ' + w + ' must fall back to the legacy uniform pick');
  }
});

test('encounter (15): ST-685 legacy fallback - a wave below arenaBands.firstWave stays uniform (s1-30, w10-29)', () => {
  const below = { ...CONFIG, arenaBands: { ...CONFIG.arenaBands, firstWave: 30 }, encounter: { ...CONFIG.encounter } };
  const uniform = { ...CONFIG, encounter: { enabled: true, firstWave: 10, minGap: 2, mixedWeight: 0.25 } };
  for (let s = 1; s <= 30; s++) {
    for (let w = 10; w <= 29; w++) {
      assert.deepEqual(encounterForWave(s, w, below), encounterForWave(s, w, uniform), 'seed ' + s + ' wave ' + w + ' must stay uniform below arenaBands.firstWave');
    }
  }
});
