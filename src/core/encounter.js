// ST-669 (E115): the encounter layer - intentional wave compositions.
// Pure: no three, no DOM, no shared state. encounterForWave(runSeed, wave, cfg)
// is a deterministic function of its arguments: a LOCAL RNG derived from
// (runSeed, wave) - never the shared run RNG - so identical (runSeed, wave)
// always yields the identical encounter (the determinism pin).
//
// The minGap ("no same archetype within N waves") memory is re-derived, not
// stored: to pick wave W's archetype the scan re-derives firstWave..W-1 with
// the same pure logic (recursion depth = minGap, cheap - a few draws/wave).
// This keeps the frozen signature stateless; the spec's "archetype memory in
// waves.js" is satisfied by derivation (documented I717 WITH MEASUREMENT).
//
// wave < firstWave / disabled -> NEUTRAL: a shared frozen object (the
// director.js NEUTRAL_ADJ idiom) - no allocation, no log, no RNG.

import { RNG } from './rng.js';

export const NEUTRAL = Object.freeze({
  archetype: 'NONE',
  extras: Object.freeze({}),
  rockMult: 1,
});

/** FROZEN 6-archetype table (scope-check-E115.md). extras = extra spawns ON
 * TOP of the standard wave content (one "unit" per type's standard single
 * spawn call - for the wasp, a unit is one V-pack of 3); rockMult scales the
 * wave's rock toSpawn at wave-start only. MIXED = the baseline wave kept in
 * the mix by cfg.encounter.mixedWeight. */
export const ARCHETYPES = Object.freeze({
  SWARM:  { extras: Object.freeze({ wasp: 2, drone: 1 }),                rockMult: 0.8 },
  SIEGE:  { extras: Object.freeze({ gunship: 1, hauler: 1, batter: 1 }), rockMult: 1.25 },
  AMBUSH: { extras: Object.freeze({ phantom: 1, stinger: 1, pulse: 1 }), rockMult: 1.0 },
  HUNTER: { extras: Object.freeze({ hunter: 2, aegis: 1 }),              rockMult: 0.9 },
  ELITE:  { extras: Object.freeze({ warden: 1, aegis: 1, batter: 1 }),   rockMult: 1.1 },
  MIXED:  { extras: Object.freeze({}),                                   rockMult: 1.0 },
});

const NON_MIXED = Object.freeze(['SWARM', 'SIEGE', 'AMBUSH', 'HUNTER', 'ELITE']);
// The E115 new types: their extras are clipped by their own firstWave (data-
// driven from cfg - no aegis < 22, no pulse < 24, no batter < 20 with the
// frozen config).
const NEW_TYPE_KEY = Object.freeze({ aegis: 'aegis', pulse: 'pulse', batter: 'batter' });

/** One wave's raw pick from the local PRNG: MIXED at mixedWeight, otherwise
 * uniform over the 5 compositions. A conflicted pick (same archetype within
 * minGap) re-picks uniformly from the 5 non-MIXED minus the conflicting
 * ones (>= 3 remain; MIXED is never produced by a re-pick, so its frequency
 * stays exactly the raw mixedWeight). */
function pickArchetype(r, mixedWeight, a0, a1) {
  const raw = r.next() < mixedWeight ? 'MIXED' : NON_MIXED[Math.floor(r.next() * NON_MIXED.length) % NON_MIXED.length];
  if (raw !== a0 && raw !== a1) return raw;
  const pool = NON_MIXED.filter(n => n !== a0 && n !== a1);
  return pool[Math.floor(r.next() * pool.length) % pool.length];
}

/** ST-669 (E115): the encounter for `wave` of a run started at `runSeed`.
 * @returns {object} {archetype, extras, rockMult} from the FROZEN table
 * (new-type extras clipped by their firstWave), or the shared NEUTRAL object
 * when wave < cfg.encounter.firstWave or the layer is disabled. */
export function encounterForWave(runSeed, wave, cfg = {}) {
  const e = cfg.encounter;
  if (!e || e.enabled === false) return NEUTRAL;
  const firstWave = e.firstWave != null ? e.firstWave : 20;
  const mixedWeight = e.mixedWeight != null ? e.mixedWeight : 0.25;
  const gap = e.minGap != null ? e.minGap : 2;
  if (wave < firstWave) return NEUTRAL;

  // Ordered re-derivation (the minGap memory): walk firstWave..wave, tracking
  // the two most recent archetypes. Deterministic in (runSeed, wave, cfg).
  let a0 = null, a1 = null; // archetype of wave-2 / wave-1 (null below firstWave)
  for (let w = firstWave; w <= wave; w++) {
    const r = new RNG((runSeed ^ Math.imul(w, 0x9e3779b9)) >>> 0);
    const back = gap >= 2 ? a0 : null; // minGap 2 = the two previous waves
    const name = pickArchetype(r, mixedWeight, back, a1);
    a0 = a1; a1 = name;
  }

  const row = ARCHETYPES[a1];
  const extras = {};
  for (const [type, n] of Object.entries(row.extras)) {
    const key = NEW_TYPE_KEY[type];
    if (key && wave < (cfg[key] ? cfg[key].firstWave : Infinity)) continue; // clip new types
    extras[type] = n;
  }
  return { archetype: a1, extras, rockMult: row.rockMult };
}
