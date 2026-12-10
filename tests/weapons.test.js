// ST-007: weapons core tests
import test from 'node:test';
import assert from 'node:assert/strict';
import { Weapons, weaponSpecFor } from '../src/core/weapons.js';
import { CONFIG } from '../src/core/config.js';
import { v2 } from '../src/core/math.js';

const DT = 1 / 60;

test('weapons: fire respects fireInterval cadence', () => {
  const w = new Weapons();
  const b1 = w.fire(v2(0, 0), 0);
  assert.ok(b1, 'first shot fires');
  assert.equal(w.fire(v2(0, 0), 0), null, 'immediate second shot blocked by cooldown');
  w.step(CONFIG.weapon.fireInterval + 1e-6);
  assert.ok(w.fire(v2(0, 0), 0), 'fires again after interval');
});

test('weapons: rateMul halves cooldown at 2x', () => {
  const w = new Weapons();
  w.fire(v2(0, 0), 0, 2);
  w.step(CONFIG.weapon.fireInterval / 2 + 1e-6);
  assert.ok(w.fire(v2(0, 0), 0), '2x rate allows fire at half interval');
});

test('weapons: bullet cap enforced', () => {
  const w = new Weapons();
  for (let i = 0; i < CONFIG.weapon.maxBullets; i++) w._spawn(v2(0, 0), 0);
  assert.equal(w.count, CONFIG.weapon.maxBullets);
  w.cooldown = 0;
  assert.equal(w.fire(v2(0, 0), 0), null, 'no fire at cap');
});

test('weapons: bullets cull after bulletLife', () => {
  const w = new Weapons();
  w.fire(v2(0, 0), 0);
  for (let i = 0; i < Math.ceil(CONFIG.weapon.bulletLife / DT) + 1; i++) w.step(DT);
  assert.equal(w.count, 0, 'all bullets culled');
});

test('weapons: bullet moves along velocity', () => {
  const w = new Weapons();
  const b = w.fire(v2(0, 0), 0); // +x
  w.step(0.5);
  assert.ok(Math.abs(b.pos.x - CONFIG.weapon.bulletSpeed * 0.5) < 1e-9);
  assert.ok(Math.abs(b.pos.y) < 1e-9);
});

test('weapons: spread fires n bullets across arc, one cooldown', () => {
  const w = new Weapons();
  const fired = w.fireSpread(v2(0, 0), 0, 3, 0.35);
  assert.equal(fired.length, 3);
  // angle offsets: -0.35, 0, +0.35 -> vel.y signs
  assert.ok(fired[0].vel.y < 0 && fired[1].vel.y === 0 && fired[2].vel.y > 0);
  assert.equal(w.fire(v2(0, 0), 0), null, 'spread consumed the cooldown cycle');
});

test('weapons: markHit removes bullet', () => {
  const w = new Weapons();
  const b = w.fire(v2(0, 0), 0);
  w.markHit(b.id);
  w.step(DT);
  assert.equal(w.count, 0);
});

test('weapons: clear resets everything', () => {
  const w = new Weapons();
  w.fire(v2(0, 0), 0);
  w.clear();
  assert.equal(w.count, 0);
  assert.equal(w.cooldown, 0);
  assert.ok(w.fire(v2(0, 0), 0), 'can fire after clear');
});
// ST-694 (I742): weapon loadout registry + railgun spec (unit level).
test("weaponSpecFor: cannon spec is bit-identical to CONFIG.weapon + kind", () => {
  const spec = weaponSpecFor(CONFIG, "cannon");
  for (const k of Object.keys(CONFIG.weapon)) assert.equal(spec[k], CONFIG.weapon[k], k + " matches base");
  assert.equal(spec.kind, "cannon");
  assert.ok(!CONFIG.weapon.dmg, "base weapon carries no dmg key (cannon = default 1 at spawn)");
});

test("weaponSpecFor: rail spec overrides cadence/speed/dmg/pierce", () => {
  const spec = weaponSpecFor(CONFIG, "rail");
  assert.equal(spec.kind, "rail");
  assert.equal(spec.fireInterval, 0.5);
  assert.equal(spec.bulletSpeed, 52);
  assert.equal(spec.bulletLife, 1.4);
  assert.equal(spec.bulletRadius, 0.3);
  assert.equal(spec.maxBullets, 16);
  assert.equal(spec.dmg, 3);
  assert.equal(spec.pierce, 1);
  assert.equal(spec.levels.length, 3);
});

test("weaponSpecFor: unknown key falls back to the cannon base", () => {
  const spec = weaponSpecFor(CONFIG, "nonsense");
  assert.equal(spec.kind, "cannon");
  assert.equal(spec.fireInterval, CONFIG.weapon.fireInterval);
  assert.equal(spec.bulletSpeed, CONFIG.weapon.bulletSpeed);
});

test("weapons: rail spec fires at 0.5 cadence with rail bolt fields", () => {
  const w = new Weapons(CONFIG, weaponSpecFor(CONFIG, "rail"));
  // game.js fireWeapon passes the entry dmg/pierce as extra - mirror that contract here
  const extra = { dmg: weaponSpecFor(CONFIG, "rail").dmg, pierce: weaponSpecFor(CONFIG, "rail").pierce };
  const b = w.fire(v2(0, 0), 0, 1, extra);
  assert.ok(b, "rail bolt fires");
  assert.equal(b.kind, "rail");
  assert.equal(b.dmg, 3);
  assert.equal(b.pierce, 1);
  assert.equal(b.life, 1.4);
  assert.ok(Math.abs(b.vel.x - 52) < 1e-9, "bolt speed 52");
  assert.equal(w.fire(v2(0, 0), 0), null, "blocked by the 0.5 cooldown");
  w.step(0.5 + 1e-6);
  assert.ok(w.fire(v2(0, 0), 0), "fires again after 0.5");
});

test("weapons: markHit spends one pierce then kills the bolt", () => {
  const w = new Weapons(CONFIG, weaponSpecFor(CONFIG, "rail"));
  const extra = { dmg: weaponSpecFor(CONFIG, "rail").dmg, pierce: weaponSpecFor(CONFIG, "rail").pierce };
  const b = w.fire(v2(0, 0), 0, 1, extra);
  w.markHit(b.id);
  assert.equal(w.count, 1, "pierce 1 -> survives the first hit");
  assert.equal(w.bullets[0].pierce, 0);
  w.markHit(b.id);
  w.step(DT); // dead bullets compact on step
  assert.equal(w.count, 0, "second hit kills it");
});

test("weapons: default no-spec cannon bullet is dmg 1 pierce 0 kind cannon", () => {
  const w = new Weapons();
  const b = w.fire(v2(0, 0), 0);
  assert.equal(b.dmg, 1);
  assert.equal(b.pierce, 0);
  assert.equal(b.kind, "cannon");
});

// I807/ST-735 (E137 P2): MIRROR rim reflection (weapons.step 4th arg {bounces, radius})
const MIR = { bounces: 1, radius: 2 };

test('weapons: mirror reflects an outward rim bullet once (specular, snapped to rim)', () => {
  const w = new Weapons();
  const b = w.fire(v2(0, 0), 0); // +x
  b.pos.x = MIR.radius + 0.1; // just outside the rim, moving out
  const sp = Math.hypot(b.vel.x, b.vel.y);
  w.step(DT, false, null, MIR);
  assert.equal(b.bounces, 1, 'reflected once');
  assert.ok(Math.abs(b.pos.x - MIR.radius) < 1e-9, 'snapped back onto the rim');
  assert.ok(b.vel.x < 0, 'radial velocity reversed (inward)');
  assert.ok(Math.abs(Math.hypot(b.vel.x, b.vel.y) - sp) < 1e-9, 'speed preserved');
  // budget spent: a second rim crossing passes through
  b.pos.x = MIR.radius + 0.5;
  w.step(DT, false, null, MIR);
  assert.equal(b.bounces, 1, 'budget exhausted - no second reflection');
});

test('weapons: mirror null leaves the bullet unreflected (pre-mirror path bit-identical)', () => {
  const w = new Weapons();
  const b = w.fire(v2(0, 0), 0);
  b.pos.x = MIR.radius + 0.1;
  w.step(DT, false, null, null);
  assert.equal(b.bounces, 0, 'no bounce spent');
  assert.ok(b.pos.x > MIR.radius, 'passed straight through the rim');
  assert.ok(b.vel.x > 0, 'velocity unchanged');
});

test('weapons: inward-moving bullet beyond the rim is spared (dot>0 guard)', () => {
  const w = new Weapons();
  const b = w.fire(v2(0, 0), 0);
  b.pos.x = MIR.radius + 0.5;
  b.vel.x = -Math.abs(b.vel.x); // heading inward (e.g. a homing missile turning back)
  w.step(DT, false, null, MIR);
  assert.equal(b.bounces, 0, 'inward bullet not reflected');
  assert.ok(b.vel.x < 0, 'velocity unchanged');
});
