// ST-702 (I750): Drone Companion power-up - orbiting support drone, wave-gated drop (w8+).
// The base 7-type drop table must stay bit-identical below the gate (I130 zero-weight rule).
import test from "node:test";
import assert from "node:assert/strict";
import { PowerUpField, POWERUP_TYPES } from "../src/core/powerups.js";
import { World } from "../src/core/game.js";
import { DroneAlly, pickTarget } from "../src/core/droneAlly.js";
import { RNG } from "../src/core/rng.js";
import { CONFIG } from "../src/core/config.js";
import { v2 } from "../src/core/math.js";

const DT = 1 / 60;
const NOINTENT = { thrust: v2(0, 0), aimPoint: null, firing: false };
const FAR = { pos: v2(100, 100) }; // outside the arena: no pickup, no magnet

test("config: drone is a timed orbiting-ally type, wave-gated w8 with weight 8", () => {
  const t = CONFIG.powerup.types.drone;
  assert.equal(t.dur, 10);
  assert.equal(t.orbitR, 1.6);
  assert.equal(t.spin, 1.6);
  assert.equal(t.range, 10);
  assert.equal(t.interval, 0.5);
  assert.equal(t.dmg, 1);
  assert.equal(CONFIG.powerup.firstWave.drone, 8);
  assert.equal(CONFIG.powerup.waveWeights.drone, 8);
  assert.ok(POWERUP_TYPES.includes("drone"));
  assert.ok(POWERUP_TYPES[POWERUP_TYPES.length - 5] === "drone", "fifth-to-last (type order is a pin; ST-732/I802 appended nova, ST-733/I803 appended phase, ST-734/I806 appended repair, ST-735/I807 appended mirror LAST)");
  assert.ok(CONFIG.powerup.weights.drone === undefined, "base weights table untouched (7 types)");
  assert.equal(CONFIG.fx.palette.pickup.drone, 0xffe08a, "pickup palette pin");
});

test("bit-identity: no wave arg and waves below the gate roll the base 7-type table", () => {
  const f = new PowerUpField(new RNG(20755), CONFIG);
  const seq = (wave) => {
    const ff = new PowerUpField(new RNG(20755), CONFIG);
    const out = [];
    for (let i = 0; i < 200; i++) out.push(ff.pickType(wave));
    return out;
  };
  const ref = seq(undefined);
  assert.deepEqual(seq(0), ref, "wave 0 === no wave arg");
  assert.deepEqual(seq(1), ref, "wave 1 === no wave arg");
  assert.deepEqual(seq(3), ref, "wave 3 (below BOTH gates) === no wave arg");
  assert.ok(ref.every((t) => t !== "drone"), "drone never rolls pre-gate");
  const seq4 = seq(4); // overcharge gate open, drone gate closed
  assert.deepEqual(seq(7), seq4, "wave 7 === wave 4 (drone adds nothing below its gate)");
});

test("wave >= gate: drone rolls at its weight and the rest rescale (30k rolls)", () => {
  const f = new PowerUpField(new RNG(20756), CONFIG);
  const counts = {};
  const N = 30000;
  for (let i = 0; i < N; i++) {
    const t = f.pickType(8);
    counts[t] = (counts[t] || 0) + 1;
  }
  const dr = (counts.drone || 0) / N;
  assert.ok(Math.abs(dr - 8 / 108) < 0.02, "drone share ~8/108 (got " + dr.toFixed(3) + ")");
});

test("refresh, never stack: a second pickup resets the timer to dur", () => {
  const f = new PowerUpField(new RNG(20757), CONFIG);
  f.apply("drone");
  for (let i = 0; i < 180; i++) f.step(DT, FAR); // 3 s of the 10 s timer
  const mid = f.timeLeft.drone;
  assert.ok(mid > 6.5 && mid <= 7 + 1e-6, "partway through the timer (got " + mid.toFixed(4) + ")");
  f.apply("drone");
  assert.equal(f.timeLeft.drone, CONFIG.powerup.types.drone.dur, "reset to full dur, no stack");
});

test("orbit: deterministic angle advance, position = ship + polar(orbitR, angle); no rng", () => {
  const s = CONFIG.powerup.types.drone;
  const a = new DroneAlly(CONFIG);
  const b = new DroneAlly(CONFIG);
  const ship = { x: 2, y: -1 };
  for (let i = 0; i < 123; i++) {
    const sa = a.step(DT, ship, [], [], true);
    const sb = b.step(DT, ship, [], [], true);
    assert.equal(sa, null, "no shots without targets");
    assert.equal(sb, null, "no shots without targets");
    assert.ok(Math.abs(a.pos.x - b.pos.x) < 1e-12 && Math.abs(a.pos.y - b.pos.y) < 1e-12, "two allies agree (deterministic)");
  }
  const ang = s.spin * 123 * DT;
  assert.ok(Math.abs(a.pos.x - (ship.x + Math.cos(ang) * s.orbitR)) < 1e-9, "orbit x");
  assert.ok(Math.abs(a.pos.y - (ship.y + Math.sin(ang) * s.orbitR)) < 1e-9, "orbit y");
  // inactive: frozen (no fire, cooldown reset)
  a.cooldown = 0.3;
  assert.equal(a.step(DT, ship, [], [], false), null, "inactive: no shot");
  assert.equal(a.cooldown, 0, "inactive: cooldown reset");
});

test("targeting: nearest live rock within range; out-of-range and dead entries ignored", () => {
  const rocks = [
    { dead: false, pos: { x: 5, y: 0 } },
    { dead: true, pos: { x: 1, y: 0 } },   // dead - ignored
    { dead: false, pos: { x: 30, y: 0 } }, // out of range (10)
  ];
  const t = pickTarget({ x: 0, y: 0 }, rocks, [], 10);
  assert.equal(t.x, 5, "nearest live rock in range");
  assert.equal(t.kind, "rock");
  assert.equal(pickTarget({ x: 0, y: 0 }, rocks.slice(1), [], 10), null, "dead + out-of-range only -> null");
});

test("targeting: ships only when no rock in range", () => {
  const ships = [{ dead: false, pos: { x: 4, y: 0 } }, { dead: true, pos: { x: 1, y: 0 } }];
  const t = pickTarget({ x: 0, y: 0 }, [], ships, 10);
  assert.equal(t.x, 4, "nearest live ship");
  assert.equal(t.kind, "ship");
  const rocks = [{ dead: false, pos: { x: 7, y: 0 } }];
  assert.equal(pickTarget({ x: 0, y: 0 }, rocks, ships, 10).kind, "rock", "rock wins");
});

test("firing: one shot per interval, aimed at the target, dmg from config", () => {
  const s = CONFIG.powerup.types.drone;
  const a = new DroneAlly(CONFIG);
  const ship = { x: 0, y: 0 };
  const rock = { dead: false, pos: { x: 6, y: 0 } };
  const sh = a.step(DT, ship, [rock], [], true);
  assert.ok(sh, "first active frame: cooldown starts at 0 -> fires");
  assert.equal(sh.dmg, s.dmg, "dmg from config");
  // aimed along the drone->rock line
  const ang = Math.atan2(rock.pos.y - sh.y, rock.pos.x - sh.x);
  assert.ok(Math.abs(Math.atan2(Math.sin(ang - sh.angle), Math.cos(ang - sh.angle))) < 1e-9, "aimed at the rock");
  assert.equal(a.step(DT, ship, [rock], [], true), null, "second frame: inside the 0.5 s interval");
  for (let i = 0; i < 30; i++) if (a.step(DT, ship, [rock], [], true)) break;
  const sh2 = a.lastShot;
  assert.ok(sh2, "fires again once the interval elapses");
  assert.equal(sh2.dmg, s.dmg);
});

test("World: _shots() identity while the ally pool is empty; concat when non-empty", () => {
  const w = new World(new RNG(20758));
  w.begin();
  assert.equal(w._shots(), w.weapons.bullets, "empty ally pool -> the player array itself (zero alloc)");
  const b = w.allyWeapons.fire({ x: 1, y: 1 }, 0, 1, { dmg: 1 });
  assert.ok(b, "ally bullet fired");
  assert.notEqual(w._shots(), w.weapons.bullets, "non-empty ally pool -> concat");
  assert.equal(w._shots().length, w.weapons.bullets.length + 1);
  w.allyWeapons.clear();
  assert.equal(w._shots(), w.weapons.bullets, "cleared ally pool -> player array again");
});

test("World: onPlayerBulletHit marks the right pool; ally hits do not count player accuracy", () => {
  const w = new World(new RNG(20759));
  w.begin();
  const pb = w.weapons.fire({ x: 0, y: 0 }, 0);
  const ab = w.allyWeapons.fire({ x: 0, y: 1 }, 0, 1, { dmg: 1 });
  assert.ok(pb && ab);
  const hitsBefore = w.scoreKeeper.shotsHit;
  w.onPlayerBulletHit(ab.id);
  assert.ok(ab.dead, "ally bullet died on hit");
  assert.equal(w.scoreKeeper.shotsHit, hitsBefore, "ally hit does NOT count player accuracy");
  const p2 = w.weapons.bullets.find((x) => !x.dead);
  assert.ok(p2, "the player bullet is still live");
  w.onPlayerBulletHit(p2.id);
  assert.ok(p2.dead, "player bullet died on hit");
  assert.equal(w.scoreKeeper.shotsHit, hitsBefore + 1, "player hit counts accuracy");
});

test("World: a drone shot kills a rock (1 dmg) through the shared resolver passes", () => {
  const w = new World(new RNG(20760));
  w.begin();
  for (const r of w.field.rocks) r.dead = true;
  w.field.compact();
  const rock = w.field.spawn("S", 0, { x: 4, y: 0 }, null, false, null, 0, false);
  assert.ok(rock, "small rock spawned");
  rock.vel = v2(0, 0);
  const b = w.allyWeapons.fire(rock.pos, 0, 1, { dmg: 1 });
  assert.ok(b, "ally bullet fired at the rock");
  w.resolveBulletRocks();
  assert.ok(b.dead, "the bullet was consumed");
  assert.ok(rock.dead, "the rock is destroyed (1 dmg on an S rock)");
});

test("World.step wiring: the live ally shot fires from the drone position aimed at the target (pos/angle arg-order regression)", () => {
  const w = new World(new RNG(20761));
  w.begin();
  for (const r of w.field.rocks) r.dead = true;
  w.field.compact();
  const rock = w.field.spawn("S", 0, { x: 4, y: 0 }, null, false, null, 0, false);
  assert.ok(rock, "small rock spawned");
  rock.vel = v2(0, 0);
  w.powerups.apply("drone");
  w.step(DT, NOINTENT); // first active frame: cooldown 0 -> the live loop must fire
  const bs = w.allyWeapons.bullets;
  assert.ok(bs.length >= 1, "the live loop fired an ally bullet");
  const b = bs[bs.length - 1];
  assert.ok(isFinite(b.pos.x) && isFinite(b.pos.y), "bullet position finite (fire takes a {x,y} pos)");
  const s2 = CONFIG.powerup.types.drone;
  const orbitD = Math.hypot(b.pos.x - w.ship.pos.x, b.pos.y - w.ship.pos.y);
  assert.ok(Math.abs(orbitD - s2.orbitR) < 1e-6, "fired from the drone orbit (d=" + orbitD.toFixed(3) + ")");
  const want = Math.atan2(rock.pos.y - b.pos.y, rock.pos.x - b.pos.x);
  const got = Math.atan2(b.vel.y, b.vel.x);
  let dA = Math.abs(got - want); dA = Math.min(dA, Math.PI * 2 - dA);
  assert.ok(dA < 1e-9, "velocity aimed at the rock (dA=" + dA.toFixed(3) + ")");
  for (let i = 0; i < 60 && !rock.dead; i++) w.step(DT, NOINTENT);
  assert.ok(rock.dead, "the live loop's ally shot killed the rock");
  assert.ok(w.score > 0, "the kill scored");
});
