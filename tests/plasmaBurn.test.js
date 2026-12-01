// ST-725 (I782, E129 P2): plasma BURN - a true plasma blast ignites every rock SURVIVOR;
// the smolder is a rocks-only DoT (1.5 dps over 1.2 s = 1.8 -> exactly ONE 1-damage tick),
// belt rocks excluded (theater), missile splash never ignites, no RNG anywhere in the burn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/core/game.js';
import { RNG } from '../src/core/rng.js';
import { v2 } from '../src/core/math.js';
import { CONFIG } from '../src/core/config.js';

const DT = 1 / 60;
const NOINTENT = { thrust: v2(0, 0), aimPoint: null, firing: false };

function fresh(seed) {
  const w = new World(new RNG(seed));
  w.begin();
  for (const r of w.field.rocks) r.dead = true; // clear the opening rim - the probe is ours alone
  w.field.compact();
  return w;
}

function shieldedAt(w, x, y) {
  const r = w.field.spawn('M', 1, { x, y }, null, false, null, 0, true, false);
  r.vel = v2(0, 0);
  return r;
}

function plainAt(w, x, y) {
  const r = w.field.spawn('S', 1, { x, y });
  r.vel = v2(0, 0);
  return r;
}

function beltAt(w, x, y) {
  const r = w.field.spawn('S', 1, { x, y }, null, false, null, 0, false, true);
  r.vel = v2(0, 0);
  return r;
}

test('plasmaBurn 7811: spec {dur 1.2, dps 1.5, max 24} and 1 <= dps*dur < 2 (exactly one tick per burn)', () => {
  const b = CONFIG.weapons.plasma.burn;
  assert.equal(b.dur, 1.2);
  assert.equal(b.dps, 1.5);
  assert.equal(b.max, 24);
  assert.ok(b.dps * b.dur >= 1 && b.dps * b.dur < 2, 'the smolder pays out exactly once');
});

test('plasmaBurn 7812: a true plasma blast ignites the shielded survivor - one burn, one plasmaBurn event at the rock', () => {
  const w = fresh(7812);
  const r = shieldedAt(w, 8, 0);
  w._plasmaBlast(7, 0, 3.0, 1);
  assert.equal(r.armor, 2, 'the blast itself took one armor');
  assert.equal(w.plasmaBurns.length, 1, 'exactly one burn');
  assert.deepEqual(w.plasmaBurns[0], { id: r.id, t: 0, acc: 0 });
  const evs = w.drainEvents().filter(e => e.type === 'plasmaBurn');
  assert.equal(evs.length, 1, 'one plasmaBurn event');
  assert.equal(evs[0].data.pos.x, r.pos.x);
  assert.equal(evs[0].data.pos.y, r.pos.y);
});

test('plasmaBurn 7813: a plain rock has no blast survivor - it dies to the blast, no burn, no event', () => {
  const w = fresh(7813);
  const r = plainAt(w, 8, 0);
  w._plasmaBlast(7, 0, 3.0, 1);
  assert.ok(r.dead, 'the plain rock is destroyed');
  assert.equal(w.plasmaBurns.length, 0, 'no burn on the dead');
  assert.equal(w.drainEvents().find(e => e.type === 'plasmaBurn'), undefined);
});

test('plasmaBurn 7814: belt rocks are excluded - the blast clinks, the belt does not smolder', () => {
  const w = fresh(7814);
  const r = beltAt(w, 8, 0);
  w._plasmaBlast(7, 0, 3.0, 1);
  assert.ok(!r.dead, 'the belt is indestructible');
  assert.equal(w.plasmaBurns.length, 0, 'no burn - a smoldering belt would be theater');
  assert.ok(w.drainEvents().find(e => e.type === 'beltHit'), 'the clink still lands');
});

test('plasmaBurn 7815: a 1.5 s smolder pays exactly ONE armor tick, then cools out', () => {
  const w = fresh(7815);
  const r = shieldedAt(w, 8, 0);
  w._plasmaBlast(7, 0, 3.0, 1);
  w.drainEvents(); // the blast s own rockShieldHit baseline
  for (let i = 0; i < 90; i++) w.step(DT, NOINTENT); // 1.5 s > dur 1.2
  assert.equal(r.armor, 1, '3 -> 2 by the blast, 2 -> 1 by the one tick');
  assert.equal(w.plasmaBurns.length, 0, 'the smolder expired within dur');
  const ticks = w.drainEvents().filter(e => e.type === 'rockShieldHit');
  assert.equal(ticks.length, 1, 'exactly one burn tick beyond the blast');
});

test('plasmaBurn 7816: a missile splash NEVER ignites - honest AoE, no burn', () => {
  const w = fresh(7816);
  const r = shieldedAt(w, 8, 0);
  w._plasmaBlast(7, 0, 1.6, 2, 'missileSplash');
  assert.equal(r.armor, 1, 'the splash still absorbed two armor');
  assert.equal(w.plasmaBurns.length, 0, 'no burn from a splash');
  assert.equal(w.drainEvents().find(e => e.type === 'plasmaBurn'), undefined);
});

test('plasmaBurn 7817: a negated plasma bolt detonates nothing - no blast, no burn', () => {
  const w = fresh(7817);
  const r = shieldedAt(w, 8, 0);
  w.weapons.bullets.push({ id: 999, kind: 'plasma', dead: true, blastDone: false, negated: true, pos: { x: 5, y: 0 }, vel: v2(0, 0), radius: 0.34, blastRadius: 3.0, dmg: 1 });
  w.resolveBulletRocks();
  const evs = w.drainEvents();
  assert.equal(r.armor, 3, 'untouched');
  assert.equal(evs.find(e => e.type === 'plasmaBlast'), undefined, 'no detonation');
  assert.equal(w.plasmaBurns.length, 0, 'no burn');
});

test('plasmaBurn 7818: the ledger caps at 24 - belt pressure wins, overflow ignitions drop', () => {
  const w = fresh(7818);
  const saved = w.cfg.asteroid.maxConcurrent;
  w.cfg.asteroid.maxConcurrent = 99; // room for the 26-rock ring (the field cap is not the burn cap)
  try {
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      shieldedAt(w, 12 + Math.cos(a) * 1.2, Math.sin(a) * 1.2);
    }
    w._plasmaBlast(12, 0, 3.0, 1);
  } finally {
    w.cfg.asteroid.maxConcurrent = saved; // CONFIG is shared in-process - always restore
  }
  const alive = w.field.rocks.filter(r => !r.dead && r.shielded);
  assert.equal(alive.length, 26, 'the ring survived the blast');
  assert.equal(w.plasmaBurns.length, 24, 'the burn cap is exactly 24');
});

test('plasmaBurn 7819: a burn on a dead rock reclaims itself on the next tick', () => {
  const w = fresh(7819);
  const r = shieldedAt(w, 8, 0);
  w._plasmaBlast(7, 0, 3.0, 1);
  assert.equal(w.plasmaBurns.length, 1, 'lit');
  w._applyRockHit(r.id, 2); // shatters the survivor outright
  assert.ok(r.dead);
  w.step(DT, NOINTENT);
  assert.equal(w.plasmaBurns.length, 0, 'reclaimed - the smolder follows its rock to the grave');
});

test('plasmaBurn 7820: re-ignition refreshes (t=0, ledger kept, no stacking) and the tick kills through the shatter pipeline', () => {
  const w = fresh(7820);
  const r = shieldedAt(w, 8, 0);
  w._plasmaBlast(7, 0, 3.0, 1); // armor 3 -> 2, burn lit
  for (let i = 0; i < 30; i++) w.step(DT, NOINTENT); // 0.5 s -> acc 0.75
  const b0 = w.plasmaBurns[0];
  assert.ok(Math.abs(b0.acc - 0.75) < 1e-9, 'ledger accrues at dps, no tick yet');
  w._plasmaBlast(8, 0, 3.0, 1); // armor 2 -> 1, refresh
  assert.equal(w.plasmaBurns.length, 1, 'still ONE burn - no stacking');
  assert.equal(w.plasmaBurns[0].t, 0, 'the smolder restarted');
  assert.equal(w.plasmaBurns[0].acc, b0.acc, 'the damage ledger was kept');
  const ignitions = w.drainEvents().filter(e => e.type === 'plasmaBurn');
  assert.equal(ignitions.length, 1, 'a refresh does not re-emit');
  for (let i = 0; i < 20; i++) w.step(DT, NOINTENT); // 0.5 s more -> acc 1.25 -> tick
  assert.ok(r.dead, 'the tick shatters the armor through zero');
  assert.equal(w.plasmaBurns.length, 0, 'reclaimed in the same tick as the kill');
  const kill = w.drainEvents().find(e => e.type === 'kill');
  assert.ok(kill, 'the shatter paid');
  assert.equal(kill.data.shielded, true, 'and it paid as a shielded shatter');
});

test('plasmaBurn 7821: two identical seeds -> identical burn (0.833 s: past the tick, within dur)', () => {
  function run(seed) {
    const w = fresh(seed);
    const r = shieldedAt(w, 8, 0);
    w._plasmaBlast(7, 0, 3.0, 1);
    w.drainEvents();
    for (let i = 0; i < 50; i++) w.step(DT, NOINTENT);
    const evs = w.drainEvents();
    const kills = evs.filter(e => e.type === 'kill' && e.data.pos.x === r.pos.x && e.data.pos.y === r.pos.y).length;
    return { armor: r.armor, burns: w.plasmaBurns.length, kills };
  }
  const a = run(7821);
  const b = run(7821);
  assert.deepEqual(a, b, 'deterministic');
  assert.deepEqual(a, { armor: 1, burns: 1, kills: 0 });
});
