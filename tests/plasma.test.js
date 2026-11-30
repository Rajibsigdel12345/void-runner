// ST-696 (I744): Plasma Launcher tests - the slow heavy orb detonates on impact (or
// life expiry) and pays out a radius-damage pass over the rock + enemy fields. The
// default Auto-Cannon must stay bit-identical (no blast field in its spec).
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../src/core/game.js";
import { RNG } from "../src/core/rng.js";
import { CONFIG } from "../src/core/config.js";
import { v2 } from "../src/core/math.js";
import { weaponSpecFor } from "../src/core/weapons.js";

const DT = 1 / 60;
const NOINTENT = { thrust: v2(0, 0), aimPoint: null, firing: false };

test("spec: plasma is a slow heavy AoE bolt (3 level rows, radius in the 2.5-3.5 band)", () => {
  const p = weaponSpecFor(CONFIG, "plasma");
  assert.equal(p.kind, "plasma");
  assert.equal(p.blastRadius, 3.0);
  assert.ok(p.blastRadius >= 2.5 && p.blastRadius <= 3.5, "blast radius in band");
  assert.equal(p.bulletSpeed, 25);
  assert.ok(p.bulletSpeed < CONFIG.weapon.bulletSpeed, "slower than the cannon");
  assert.equal(p.maxBullets, 4, "low in-flight cap");
  assert.equal(p.dmg, 1);
  const rows = CONFIG.weapons.plasma.levels;
  assert.equal(rows.length, 3);
  for (const r of rows) assert.ok(r.blastRadius >= 2.5 && r.blastRadius <= 3.5, "row radius in band");
  assert.deepEqual(rows.map((r) => r.dmg), [1, 2, 2], "per-wave dmg ramp");
});

test("default-neutral: the cannon spec has no blast and cannon fire never detonates", () => {
  const c = weaponSpecFor(CONFIG, "cannon");
  assert.deepEqual(c, { ...CONFIG.weapon, kind: "cannon" });
  assert.equal(c.blastRadius, undefined, "no blast field on the cannon spec");
  const w = new World(new RNG(7441));
  w.begin();
  for (const r of w.field.rocks) r.dead = true;
  w.ship.aim = 0;
  w.fireWeapon();
  for (let i = 0; i < 90; i++) {
    w.step(DT, NOINTENT);
    for (const r of w.field.rocks) r.dead = true;
  }
  assert.ok(!w.events.some((e) => e.type === "plasmaBlast"), "cannon bolts never detonate");
  assert.ok(!w.weapons.bullets.some((b) => !b.dead), "cannon bolts clean up as before");
});

test("blast boundary: a rock at exactly radius + rock.radius is IN (<=), +0.5 is OUT", () => {
  const w = new World(new RNG(7442));
  w.begin();
  for (const r of w.field.rocks) r.dead = true;
  w.field.compact();
  const S = CONFIG.asteroid.sizes.S.radius;
  const near = w.field.spawn("S", 1, { x: 3.0 + S, y: 0 });
  near.vel = v2(0, 0);
  const far = w.field.spawn("S", 1, { x: 3.5 + S, y: 0 });
  far.vel = v2(0, 0);
  w._plasmaBlast(0, 0, 3.0, 1);
  assert.ok(near.dead, "exact-boundary rock is blasted (inclusive)");
  assert.ok(!far.dead, "the +0.5 rock is outside");
  assert.ok(w.events.some((e) => e.type === "kill" && e.data.size === "S"), "the kill rides the score pipeline");
});

function blastStream(seed) {
  const w = new World(new RNG(seed));
  w.begin();
  for (const r of w.field.rocks) r.dead = true;
  w.field.compact();
  const a = w.field.spawn("S", 1, { x: 2.5, y: 0 });
  a.vel = v2(0, 0);
  const b = w.field.spawn("M", 1, { x: -2.0, y: 1.5 });
  b.vel = v2(0, 0);
  const n0 = w.events.length;
  w._plasmaBlast(0, 0, 3.0, 1);
  return w.events.slice(n0).map((e) => ({ type: e.type, pos: e.data.pos, points: e.data.points, combo: e.data.combo }));
}

test("blast determinism: same seed -> same event stream", () => {
  const A = blastStream(7443);
  const B = blastStream(7443);
  assert.deepEqual(A, B);
  assert.ok(A.length >= 3, "plasmaBlast + 2 kills (got " + A.length + ")");
});

test("life expiry: an orb with nothing to hit detonates at the end of its life", () => {
  const w = new World(new RNG(7444));
  w.begin();
  for (const r of w.field.rocks) r.dead = true;
  w.setWeapon("plasma");
  w.ship.aim = 0;
  w.fireWeapon();
  let blast = null;
  for (let i = 0; i < 120 && !blast; i++) {
    w.step(DT, NOINTENT);
    for (const r of w.field.rocks) r.dead = true;
    blast = w.events.find((e) => e.type === "plasmaBlast");
  }
  assert.ok(blast, "the orb detonated");
  assert.equal(blast.data.radius, 3.0, "wave-1 radius");
  assert.equal(blast.data.dmg, 1, "wave-1 dmg");
  w.step(DT, NOINTENT);
  assert.ok(!w.weapons.bullets.some((b) => b.kind === "plasma"), "the detonated orb is gone after the next compact");
});

function injectFake(w, flag) {
  w.weapons.bullets.push({ id: 999, kind: "plasma", dead: true, blastDone: false, [flag]: true, pos: { x: 5, y: 0 }, vel: v2(0, 0), radius: 0.34, blastRadius: 3.0, dmg: 1 });
}

test("negated / absorbed orbs do not detonate (and are still removed)", () => {
  for (const flag of ["negated", "absorbed"]) {
    const w = new World(new RNG(7445));
    w.begin();
    for (const r of w.field.rocks) r.dead = true;
    const r0 = w.field.spawn("S", 1, { x: 5, y: 0 });
    r0.vel = v2(0, 0);
    injectFake(w, flag);
    const n0 = w.events.length;
    w.resolveBulletRocks();
    assert.ok(!w.events.slice(n0).some((e) => e.type === "plasmaBlast"), flag + ": no detonation");
    assert.ok(!r0.dead, flag + ": the in-radius rock is untouched");
    assert.ok(!w.weapons.bullets.some((b) => b.id === 999), flag + ": the dead orb is removed");
  }
});

test("rock AoE reuses the score pipeline (kills + combo growth across the blast)", () => {
  const w = new World(new RNG(7446));
  w.begin();
  for (const r of w.field.rocks) r.dead = true;
  w.field.compact();
  const a = w.field.spawn("S", 1, { x: 2.0, y: 0 });
  a.vel = v2(0, 0);
  const b = w.field.spawn("S", 1, { x: -2.0, y: 0 });
  b.vel = v2(0, 0);
  w._plasmaBlast(0, 0, 3.0, 1);
  const kills = w.events.filter((e) => e.type === "kill");
  assert.equal(kills.length, 2);
  assert.ok(kills[1].data.combo > kills[0].data.combo, "combo grows across the blast kills");
  assert.ok(kills.every((k) => k.data.points > 0), "both kills pay");
});

test("enemy AoE: one-hit fields destroy, multi-hit damage, phantom cloak gate", () => {
  const w = new World(new RNG(7447));
  w.begin();
  for (const r of w.field.rocks) r.dead = true;
  const d0 = { id: 901, dead: false, pos: { x: 1, y: 0 }, radius: 0.6, vel: v2(0, 0) };
  w.drones.drones.push(d0);
  w._plasmaBlast(0, 0, 3.0, 1);
  assert.ok(d0.dead, "the one-hit drone is destroyed");
  assert.ok(w.events.some((e) => e.type === "kill" && e.data.size === "drone" && e.data.drone), "drone kill rides the pipeline");
  assert.ok(w.events.some((e) => e.type === "droneExplode"), "drone death FX emitted");
  const g = { id: 902, dead: false, hp: 2, hitFlash: 0, pos: { x: 2, y: 0 }, radius: 1.0, vel: v2(0, 0) };
  w.gunships.gunships.push(g);
  w._plasmaBlast(0, 0, 3.0, 1);
  assert.ok(!g.dead, "a dmg-1 blast leaves the hp-2 gunship alive");
  assert.equal(g.hp, 1);
  assert.ok(w.events.some((e) => e.type === "gunshipHit"), "non-lethal hits drain immediately");
  w._plasmaBlast(0, 0, 3.2, 2);
  assert.ok(g.dead, "the lethal blast kills the gunship");
  const gk = w.events.find((e) => e.type === "kill" && e.data.size === "gunship");
  assert.ok(gk && gk.data.gunship, "gunship kill flag");
  assert.ok(w.events.some((e) => e.type === "gunshipDeath"), "gunship death FX");
  const pHidden = { id: 903, dead: false, opacity: 0, hp: 2, hitFlash: 0, pos: { x: 1, y: 1 }, radius: 0.8, vel: v2(0, 0) };
  const pSeen = { id: 904, dead: false, opacity: 1, hp: 1, hitFlash: 0, pos: { x: -1, y: 1 }, radius: 0.8, vel: v2(0, 0) };
  w.phantoms.phantoms.push(pHidden, pSeen);
  w._plasmaBlast(0, 0, 3.2, 2);
  assert.ok(!pHidden.dead, "a cloaked phantom (opacity <= target) is untouched");
  assert.ok(pSeen.dead, "a visible phantom is hit");
});
