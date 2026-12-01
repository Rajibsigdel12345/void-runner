// I777/ST-724 (E128 P1): weapon damage types - the missile SPLASHES on impact (radius-damage
// pass at the death point, splash dmg = the missile's own dmg, honest AoE), the plasma keeps
// its own event name + behavior, and cannon/rail never emit a detonation.
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../src/core/game.js";
import { RNG } from "../src/core/rng.js";
import { CONFIG } from "../src/core/config.js";
import { v2 } from "../src/core/math.js";
import { weaponSpecFor } from "../src/core/weapons.js";

const DT = 1 / 60;
const NOINTENT = { thrust: v2(0, 0), aimPoint: null, firing: false };

test("spec: the missile carries a splash radius (entry 1.6, rows 1.6/1.8/2.0)", () => {
  const m = weaponSpecFor(CONFIG, "missile");
  assert.equal(m.kind, "missile");
  assert.equal(m.blastRadius, 1.6);
  const rows = CONFIG.weapons.missile.levels;
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.map((r) => r.blastRadius), [1.6, 1.8, 2.0], "per-wave splash ramp");
  for (const r of rows) assert.ok(r.blastRadius >= 1.0 && r.blastRadius <= 2.5, "row radius in the missile band");
});

test("splash boundary: a rock at exactly radius + rock.radius is IN (<=), +0.5 is OUT", () => {
  const w = new World(new RNG(7771));
  w.begin();
  for (const r of w.field.rocks) r.dead = true;
  w.field.compact();
  const S = CONFIG.asteroid.sizes.S.radius;
  const near = w.field.spawn("S", 1, { x: 1.6 + S, y: 0 });
  near.vel = v2(0, 0);
  const far = w.field.spawn("S", 1, { x: 2.1 + S, y: 0 });
  far.vel = v2(0, 0);
  const n0 = w.events.length;
  w._plasmaBlast(0, 0, 1.6, 2, "missileSplash");
  const ev = w.events.slice(n0);
  assert.ok(near.dead, "exact-boundary rock is splashed (inclusive)");
  assert.ok(!far.dead, "the +0.5 rock is outside");
  assert.ok(ev.some((e) => e.type === "missileSplash"), "the event is named missileSplash");
  assert.ok(!ev.some((e) => e.type === "plasmaBlast"), "and it is NOT plasmaBlast");
  assert.equal(ev.find((e) => e.type === "missileSplash").data.radius, 1.6);
  assert.equal(ev.find((e) => e.type === "missileSplash").data.dmg, 2);
});

test("life expiry: a missile with nothing to hit splashes at the end of its life", () => {
  const w = new World(new RNG(7772));
  w.begin();
  for (const r of w.field.rocks) r.dead = true;
  w.setWeapon("missile");
  w.ship.aim = 0;
  w.fireWeapon();
  let splash = null;
  for (let i = 0; i < 200 && !splash; i++) {
    w.step(DT, NOINTENT);
    for (const r of w.field.rocks) r.dead = true;
    splash = w.events.find((e) => e.type === "missileSplash");
  }
  assert.ok(splash, "the missile splashed");
  assert.equal(splash.data.radius, 1.6, "wave-1 splash radius");
  assert.equal(splash.data.dmg, 2, "wave-1 splash dmg = the missile's own dmg");
  assert.ok(!w.events.some((e) => e.type === "plasmaBlast"), "no plasmaBlast from a missile");
  w.step(DT, NOINTENT);
  assert.ok(!w.weapons.bullets.some((b) => b.kind === "missile"), "the splashed missile is gone after the next compact");
});

function injectFake(w, flag) {
  w.weapons.bullets.push({ id: 999, kind: "missile", dead: true, blastDone: false, [flag]: true, pos: { x: 5, y: 0 }, vel: v2(0, 0), radius: 0.22, blastRadius: 1.6, dmg: 2 });
}

test("negated / absorbed missiles do not splash (and are still removed)", () => {
  for (const flag of ["negated", "absorbed"]) {
    const w = new World(new RNG(7773));
    w.begin();
    for (const r of w.field.rocks) r.dead = true;
    const r0 = w.field.spawn("S", 1, { x: 5, y: 0 });
    r0.vel = v2(0, 0);
    injectFake(w, flag);
    const n0 = w.events.length;
    w.resolveBulletRocks();
    assert.ok(!w.events.slice(n0).some((e) => e.type === "missileSplash"), flag + ": no splash");
    assert.ok(!r0.dead, flag + ": the in-radius rock is untouched");
    assert.ok(!w.weapons.bullets.some((b) => b.id === 999), flag + ": the dead missile is removed");
  }
});

test("cannon and rail never emit a detonation (byte-identical behavior stays quiet)", () => {
  for (const key of ["cannon", "rail"]) {
    const w = new World(new RNG(7774));
    w.begin();
    for (const r of w.field.rocks) r.dead = true;
    w.setWeapon(key);
    w.ship.aim = 0;
    w.fireWeapon();
    for (let i = 0; i < 120; i++) {
      w.step(DT, NOINTENT);
      for (const r of w.field.rocks) r.dead = true;
    }
    assert.ok(!w.events.some((e) => e.type === "missileSplash"), key + ": no missileSplash");
    assert.ok(!w.events.some((e) => e.type === "plasmaBlast"), key + ": no plasmaBlast");
  }
});

test("plasma is unchanged: its life-expiry orb still emits plasmaBlast, not missileSplash", () => {
  const w = new World(new RNG(7775));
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
  assert.ok(blast, "the plasma orb still detonates as plasmaBlast");
  assert.ok(!w.events.some((e) => e.type === "missileSplash"), "no missileSplash leak");
});

test("honest AoE: the splash hits a still-alive multi-HP target at the death point", () => {
  const w = new World(new RNG(7776));
  w.begin();
  for (const r of w.field.rocks) r.dead = true;
  const g = { id: 902, dead: false, hp: 3, hitFlash: 0, pos: { x: 1, y: 0 }, radius: 1.0, vel: v2(0, 0) };
  w.gunships.gunships.push(g);
  const n0 = w.events.length;
  w._plasmaBlast(0, 0, 1.6, 2, "missileSplash");
  assert.ok(!g.dead, "a dmg-2 splash leaves the hp-3 gunship alive");
  assert.equal(g.hp, 1, "the still-alive primary took the splash damage");
  assert.ok(w.events.slice(n0).some((e) => e.type === "gunshipHit"), "non-lethal splash hits drain immediately");
  w._plasmaBlast(0, 0, 1.6, 2, "missileSplash");
  assert.ok(g.dead, "the second splash kills it");
});

test("splash determinism: same seed -> same event stream", () => {
  function stream(seed) {
    const w = new World(new RNG(seed));
    w.begin();
    for (const r of w.field.rocks) r.dead = true;
    w.field.compact();
    const a = w.field.spawn("S", 1, { x: 1.0, y: 0 });
    a.vel = v2(0, 0);
    const b = w.field.spawn("S", 1, { x: -1.5, y: 0 });
    b.vel = v2(0, 0);
    const n0 = w.events.length;
    w._plasmaBlast(0, 0, 1.6, 2, "missileSplash");
    return w.events.slice(n0).map((e) => ({ type: e.type, points: e.data.points, combo: e.data.combo }));
  }
  const A = stream(7777);
  const B = stream(7777);
  assert.deepEqual(A, B);
  assert.ok(A.length >= 3, "missileSplash + 2 kills (got " + A.length + ")");
});
