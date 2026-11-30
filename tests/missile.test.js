// ST-695 (I743): Homing Missiles tests - dedicated seeker bolt (kind-gated homing, no
// MAGNET needed), slower/weaker than the cannon, 3-in-flight magazine, World-level
// fire + an actual homing kill.
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../src/core/game.js";
import { RNG } from "../src/core/rng.js";
import { CONFIG } from "../src/core/config.js";
import { v2 } from "../src/core/math.js";
import { Weapons, weaponSpecFor } from "../src/core/weapons.js";

const DT = 1 / 60;
const NOINTENT = { thrust: v2(0, 0), aimPoint: null, firing: false };

test("spec: missile is a dedicated seeker (slower, weaker, turns harder, sees farther)", () => {
  const m = weaponSpecFor(CONFIG, "missile");
  assert.equal(m.kind, "missile");
  assert.equal(m.bulletSpeed, 22);
  assert.ok(m.bulletSpeed < CONFIG.weapon.bulletSpeed, "slower than the cannon");
  assert.equal(m.maxBullets, 3, "limited magazine");
  assert.equal(m.dmg, 2, "low per-shot damage");
  assert.ok(m.homing.turn > CONFIG.weapon.homing.turn, "turns harder than MAGNET");
  assert.ok(m.homing.range > CONFIG.weapon.homing.range, "sees farther than MAGNET");
});

test("spec: cannon spec is bit-identical to the base weapon config", () => {
  assert.deepEqual(weaponSpecFor(CONFIG, "cannon"), { ...CONFIG.weapon, kind: "cannon" });
});

test("weapons: a missile converges on a rock off its flight line (no MAGNET)", () => {
  const w = new Weapons(CONFIG, weaponSpecFor(CONFIG, "missile"));
  const b = w.fire({ x: 0, y: 0 }, 0);
  assert.ok(b, "fired");
  const rock = { pos: { x: 10, y: 5 }, dead: false };
  let minD = Infinity;
  for (let i = 0; i < 180; i++) {
    w.step(DT, false, [rock]); // homing arg false: the missile seeks on its own kind
    minD = Math.min(minD, Math.hypot(b.pos.x - rock.pos.x, b.pos.y - rock.pos.y));
  }
  assert.ok(minD < 1.0, "came within 1.0 u of the rock (was " + minD.toFixed(3) + ")");
});

test("weapons: a missile executes a hard reverse (~117 degrees) and converges", () => {
  const w = new Weapons(CONFIG, weaponSpecFor(CONFIG, "missile"));
  const b = w.fire({ x: 0, y: 0 }, 0);
  const rock = { pos: { x: -4, y: 8 }, dead: false }; // behind-left: big turn, still in seeker range
  let minD = Infinity;
  for (let i = 0; i < 240; i++) {
    w.step(DT, false, [rock]);
    minD = Math.min(minD, Math.hypot(b.pos.x - rock.pos.x, b.pos.y - rock.pos.y));
  }
  assert.ok(minD < 1.0, "came within 1.0 u after the reverse (was " + minD.toFixed(3) + ")");
});

test("weapons: the magazine caps in-flight missiles at 3", () => {
  const w = new Weapons(CONFIG, weaponSpecFor(CONFIG, "missile"));
  w.fire({ x: 0, y: 0 }, 0);
  w.step(0.45);
  w.fire({ x: 0, y: 0 }, 0);
  w.step(0.45);
  w.fire({ x: 0, y: 0 }, 0);
  assert.equal(w.count, 3);
  w.step(0.45);
  assert.equal(w.fire({ x: 0, y: 0 }, 0), null, "at cap -> no shot");
});

test("world: missile fireWeapon emits a seeker at entry dmg (wave 1)", () => {
  const w = new World(new RNG(21));
  w.begin();
  w.setWeapon("missile");
  w.ship.aim = 0;
  w.fireWeapon();
  const b = w.weapons.bullets[w.weapons.bullets.length - 1];
  assert.ok(b, "missile fired");
  assert.equal(b.kind, "missile");
  assert.equal(b.dmg, 2, "wave 1 row has no dmg -> entry dmg 2");
  assert.equal(b.pierce, 0, "wave 1 row has no pierce -> entry pierce 0");
  assert.ok(Math.abs(b.vel.x - CONFIG.weapons.missile.bulletSpeed) < 1e-9);
});

test("world: a fired missile homes in and destroys a rock", () => {
  const w = new World(new RNG(22));
  w.begin();
  const sp = w.ship.pos;
  const r = w.field.spawn("S", 1, { x: sp.x + 10, y: sp.y + 4 });
  r.vel = v2(0, 0);
  for (const x of w.field.rocks) if (x.id !== r.id) x.dead = true; // isolate the target
  w.setWeapon("missile");
  w.ship.aim = 0; // off-axis: the kill requires steering, not a straight shot
  w.fireWeapon();
  let steps = 0;
  while (w.field.rocks.some((x) => x.id === r.id && !x.dead) && steps < 240) {
    w.step(DT, NOINTENT);
    steps++;
  }
  assert.ok(steps < 240, "rock destroyed in time (steps " + steps + ")");
  assert.ok(!w.field.rocks.some((x) => x.id === r.id && !x.dead), "target rock gone");
});