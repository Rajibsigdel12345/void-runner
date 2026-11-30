// ST-694 (I742): Railgun World-level tests - loadout clamp, entry dmg/pierce on
// fire, per-bullet dmg on armor + enemy fields, and a pierce bolt through a line.
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../src/core/game.js";
import { BatterField } from "../src/core/batter.js";
import { RNG } from "../src/core/rng.js";
import { CONFIG } from "../src/core/config.js";
import { v2 } from "../src/core/math.js";

const DT = 1 / 60;
const NOINTENT = { thrust: v2(0, 0), aimPoint: null, firing: false };

test("world: setWeapon clamps to the registry, default cannon", () => {
  const w = new World(new RNG(11));
  w.begin();
  assert.equal(w.weaponKey, "cannon");
  w.setWeapon("rail");
  assert.equal(w.weaponKey, "rail");
  w.setWeapon("nonsense");
  assert.equal(w.weaponKey, "cannon", "unknown key clamps to cannon");
});

test("world: rail fireWeapon emits a bolt at entry dmg/pierce (wave 1)", () => {
  const w = new World(new RNG(12));
  w.begin();
  w.setWeapon("rail");
  w.ship.aim = 0;
  w.fireWeapon();
  const b = w.weapons.bullets[w.weapons.bullets.length - 1];
  assert.ok(b, "rail bolt fired");
  assert.equal(b.kind, "rail");
  assert.equal(b.dmg, 3, "wave 1 row has no dmg -> entry dmg 3");
  assert.equal(b.pierce, 1, "wave 1 row has no pierce -> entry pierce 1");
  assert.ok(Math.abs(b.vel.x - CONFIG.weapons.rail.bulletSpeed) < 1e-9);
});

test("world: field hit applies bullet dmg - shielded armor math", () => {
  const w = new World(new RNG(15));
  w.begin();
  const r = w.field.spawn("M", 1, { x: 20, y: 0 }, null, false, null, 0, true);
  assert.equal(r.armor, CONFIG.asteroid.shielded.armor, "shielded rock spawns at full armor");
  let res = w.field.hit(r.id, 1);
  assert.equal(res.destroyed, false, "dmg 1 absorbs into armor 3");
  assert.equal(res.armorLeft, 2);
  res = w.field.hit(r.id, 3);
  assert.equal(res.destroyed, true, "dmg 3 exhausts the remaining armor 2");
});

test("world: rail bolt pierces two S rocks in a line", () => {
  const w = new World(new RNG(13));
  w.begin();
  const rA = w.field.spawn("S", 1, { x: 4, y: 0 });
  const rB = w.field.spawn("S", 1, { x: 8, y: 0 });
  rA.vel = v2(0, 0);
  rB.vel = v2(0, 0);
  w.weapons.bullets.push({ id: 900, pos: v2(2.5, 0), vel: v2(52, 0), life: 1.4, radius: 0.3, dmg: 3, pierce: 1, kind: "rail", dead: false });
  let steps = 0;
  while (w.weapons.bullets.some((b) => b.id === 900) && steps < 200) { w.step(DT, NOINTENT); steps++; }
  assert.ok(steps < 200, "bolt resolved in time");
  const alive = w.field.rocks.filter((r) => r.id === rA.id || r.id === rB.id);
  assert.equal(alive.length, 0, "both rocks destroyed by the one pierce bolt");
  assert.ok(!w.weapons.bullets.some((b) => b.id === 900), "bolt consumed once its pierce budget was spent");
});

test("batter: hit applies bullet dmg to hp", () => {
  const f = new BatterField(new RNG(14));
  const b = f.spawn();
  assert.equal(b.hp, CONFIG.batter.hp);
  const res = f.hit(b.id, 2);
  assert.equal(res.hp, CONFIG.batter.hp - 2, "dmg 2 lands");
  assert.equal(res.dead, false);
  const kill = f.hit(b.id, 9);
  assert.equal(kill.dead, true, "overkill destroys");
});
