// ST-668: the Wraith (boss variant 3, the pursuit boss) - unit tests. LF, node --test.
import test from "node:test";
import assert from "node:assert/strict";
import { CONFIG } from "../src/core/config.js";
import { Wraith, wraithHpForWave } from "../src/core/wraith.js";
import { World } from "../src/core/game.js";
import { RNG } from "../src/core/rng.js";
import { v2, v2Len } from "../src/core/math.js";

function freshWorld(seed) {
  const w = new World(new RNG(seed), CONFIG);
  w.begin();
  w.field.clear();
  w.waves.state = "idle"; // freeze the director
  w.ship.invuln = 1e9; // the ship never dies in these scripts
  return w;
}

function drainToDeath(w) {
  for (let i = 0; i <= w.boss.maxHp; i++) {
    w.weapons.bullets.push({ id: 9000 + i, pos: { x: w.boss.pos.x, y: w.boss.pos.y }, radius: 5, dead: false });
  }
  w.resolveBulletBoss();
}

test("config: the wraith block shape and values", () => {
  const c = CONFIG.wraith;
  assert.equal(c.hpBase, 70);
  assert.equal(c.hpStep, 8);
  assert.equal(c.hpStepWave, 5);
  assert.equal(c.hpAnchorWave, 5);
  assert.equal(c.hpCap, 100);
  assert.equal(c.radius, 3.0);
  assert.equal(c.score, 1100);
  assert.equal(c.splitCount, 3);
  assert.equal(c.splitSize, "M");
  assert.equal(c.enterTime, 1.0);
  assert.equal(c.speed, 4.2);
  assert.equal(c.turnRate, 2.4);
  assert.equal(c.burstEvery, 2.2);
  assert.equal(c.burstCount, 3);
  assert.equal(c.burstSpeed, 10.0);
  assert.equal(c.burstRadius, 0.22);
  assert.equal(c.burstSpread, 0.16);
  assert.equal(c.blinkMin, 3.5);
  assert.equal(c.blinkMax, 4.5);
  assert.equal(c.telegraphDur, 0.7);
  assert.equal(c.blinkMinDist, 18);
  assert.equal(c.blinkMaxDist, 24);
  assert.equal(c.blinkAngleMin, 50);
  assert.equal(c.blinkAngleMax, 80);
  assert.equal(c.minBlinkGap, 3.0);
  assert.equal(c.settleDur, 0.5);
  assert.equal(c.minShipDist, 10);
  assert.equal(c.body, 0x3a2f4a, "dark purple-violet hull");
  assert.equal(c.core, 0xd84bff, "magenta core FROZEN");
  assert.equal(c.rim, 0xd84bff, "magenta rim FROZEN");
  assert.equal(typeof c.renderLumaGain, "number", "renderLumaGain present (placeholder until the ladder audit)");
  assert.ok(Array.isArray(CONFIG.fx.palette.wraith) && CONFIG.fx.palette.wraith.length === 3, "fx.palette.wraith triple");
});

test("hp curve: wraithHpForWave - base before the anchor, +8 per 5 waves, capped", () => {
  assert.equal(wraithHpForWave(CONFIG, 4), 70, "no scale before the anchor wave");
  assert.equal(wraithHpForWave(CONFIG, 5), 70, "the anchor wave pays the base");
  assert.equal(wraithHpForWave(CONFIG, 10), 78);
  assert.equal(wraithHpForWave(CONFIG, 15), 86, "the debut wave");
  assert.equal(wraithHpForWave(CONFIG, 20), 94);
  assert.equal(wraithHpForWave(CONFIG, 25), 100, "capped");
  assert.equal(wraithHpForWave(CONFIG, 40), 100, "still capped");
  assert.equal(wraithHpForWave(CONFIG, 1000), CONFIG.wraith.hpCap);
});

test("rotation: the % 5 boss variant order - monolith, splicer, wraith, brood, monolith", () => {
  const w = freshWorld(201);
  w.spawnBossForWave(5);
  assert.equal(w.boss.kind, "monolith");
  assert.equal(w.bossSpawnCount, 1);
  drainToDeath(w);
  assert.equal(w.boss, null);
  w.spawnBossForWave(10);
  assert.equal(w.boss.kind, "splicer");
  assert.equal(w.bossSpawnCount, 2);
  drainToDeath(w);
  w.spawnBossForWave(15);
  assert.equal(w.boss.kind, "wraith", "the 3rd boss is the Wraith (variant 2)");
  assert.equal(w.boss.maxHp, 86, "debut HP at wave 15");
  assert.equal(w.bossSpawnCount, 3);
  drainToDeath(w);
  w.spawnBossForWave(20);
  assert.equal(w.boss.kind, "brood", "the 4th boss is the Brood Carrier (variant 3)");
  assert.equal(w.boss.maxHp, 75, "debut HP at wave 20");
  assert.equal(w.bossSpawnCount, 4);
});

test("blink: long sim - repeated blinks with the frozen telegraph and the safe landing", () => {
  const w = new Wraith(new RNG(11), CONFIG, v2(18, 0), 100);
  const ship = v2(8, 0), shipVel = v2(0, 0);
  const R = CONFIG.arena.radius - CONFIG.wraith.radius; // 23
  let blinks = 0, prevBlinkT = -1e9, t = 0, teleFrom = null;
  for (let i = 0; i < 10000; i++) {
    const ev = w.step(0.016, ship, shipVel);
    if (ev.blinkStart) teleFrom = { x: w.pos.x, y: w.pos.y };
    if (ev.blink) {
      blinks++;
      assert.ok(t - prevBlinkT >= CONFIG.wraith.minBlinkGap - 1e-6, "min gap between blinks");
      prevBlinkT = t;
      assert.ok(teleFrom, "every blink is preceded by its telegraph");
      assert.ok(Math.abs(ev.blink.from.x - teleFrom.x) < 1e-9 && Math.abs(ev.blink.from.y - teleFrom.y) < 1e-9, "the telegraph froze the position");
      assert.ok(Math.hypot(ev.blink.to.x - ship.x, ev.blink.to.y - ship.y) >= CONFIG.wraith.minShipDist - 1e-9, "the landing keeps the ship distance");
      teleFrom = null;
    }
    assert.ok(v2Len(w.pos) <= R + 1e-9, "in-arena at step " + i);
    t += 0.016;
  }
  assert.ok(blinks >= 5, "blinks in 160 s: " + blinks);
});

test("burst: the lead cadence - three unit directions every burstEvery, gated on the entrance", () => {
  const w = new Wraith(new RNG(14), CONFIG, v2(12, 8), 100);
  const ship = v2(-6, 5), shipVel = v2(2, -1);
  let bursts = 0, prevT = -1e9, t = 0;
  for (let i = 0; i < 6000; i++) {
    const ev = w.step(0.016, ship, shipVel);
    if (ev.burst) {
      bursts++;
      assert.ok(t - prevT >= CONFIG.wraith.burstEvery - 0.016 - 1e-9, "burst cadence (discrete-step tolerance) at step " + i);
      prevT = t;
      assert.equal(ev.burst.length, CONFIG.wraith.burstCount, "three bolts per burst");
      for (const d of ev.burst) assert.ok(Math.abs(Math.hypot(d.x, d.y) - 1) < 1e-9, "unit direction");
    }
    t += 0.016;
  }
  assert.ok(bursts >= 20, "bursts in 96 s: " + bursts);
});

test("world: bossWraithBurst fires three bolts from the boss at burstSpeed", () => {
  const w = freshWorld(401);
  w.boss = new Wraith(new RNG(7), CONFIG, v2(10, 0), 5);
  w.boss.entered = 1;
  const c0 = w.enemyBullets.count;
  w.bossWraithBurst([{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }]);
  assert.equal(w.enemyBullets.count, c0 + 3, "three new enemy bolts");
  const ev = w.drainEvents().find((e) => e.type === "wraithBurst");
  assert.ok(ev, "the wraithBurst event");
  assert.equal(ev.data.fired, 3);
  const newBolts = w.enemyBullets.bullets.slice(-3);
  for (const b of newBolts) {
    assert.ok(Math.abs(v2Len(b.vel) - CONFIG.wraith.burstSpeed) < 1e-9, "burstSpeed");
    assert.ok(Math.abs(b.radius - CONFIG.wraith.burstRadius) < 1e-9, "burstRadius");
  }
});

test("death: a killed Wraith pays its score, tags the events, and splits into three M rocks", () => {
  const w = freshWorld(402);
  w.boss = new Wraith(new RNG(8), CONFIG, v2(10, 0), 86);
  const m0 = w.field.rocks.filter((r) => !r.dead && r.size === "M").length;
  const s0 = w.score;
  drainToDeath(w);
  assert.equal(w.boss, null, "the boss is gone");
  const evs = w.drainEvents();
  const death = evs.find((e) => e.type === "bossDeath");
  assert.ok(death, "the bossDeath event");
  assert.equal(death.data.kind, "wraith");
  const kill = evs.find((e) => e.type === "kill");
  assert.ok(kill, "the kill event");
  assert.equal(kill.data.kind, "wraith");
  assert.equal(kill.data.boss, true);
  assert.ok(kill.data.points >= CONFIG.wraith.score, "the headline kill score");
  assert.ok(w.score > s0, "the score increased");
  assert.equal(w.field.rocks.filter((r) => !r.dead && r.size === "M").length, m0 + 3, "three M rocks");
});

test("settle: the post-blink settle window is not a valid target", () => {
  const w = new Wraith(new RNG(12), CONFIG, v2(15, 5), 100);
  const ship = v2(0, 0);
  let guard = 0;
  while (w.state !== "settle" && guard++ < 2000) w.step(0.016, ship, v2(0, 0));
  assert.equal(w.state, "settle", "reached the settle window");
  const hp0 = w.hp;
  for (let i = 0; i < 20; i++) assert.equal(w.hit(), false, "settle: not a target");
  assert.equal(w.hp, hp0, "no HP lost");
  assert.equal(w.hitFlash, 0, "no flash");
});

test("telegraph: the position is frozen and the Wraith stays fully targetable", () => {
  const w = new Wraith(new RNG(13), CONFIG, v2(15, 0), 100);
  const ship = v2(0, 0), vel = v2(0, 0);
  let t0 = null;
  for (let i = 0; i < 1000 && !t0; i++) {
    const ev = w.step(0.016, ship, vel);
    if (ev.blinkStart) t0 = { x: w.pos.x, y: w.pos.y, hp: w.hp };
  }
  assert.ok(t0, "reached the telegraph");
  assert.ok(w.blinkTeleT > 0 && w.blinkTeleT <= CONFIG.wraith.telegraphDur, "blinkTeleT is public and counting down");
  w.step(0.016, ship, vel);
  w.step(0.016, ship, vel);
  assert.ok(Math.abs(w.pos.x - t0.x) < 1e-9 && Math.abs(w.pos.y - t0.y) < 1e-9, "position frozen");
  const hpBefore = w.hp;
  assert.equal(w.hit(), false, "a hit lands during the telegraph (not a kill at hp 100)");
  assert.equal(w.hp, hpBefore - 1, "the telegraph is fully targetable");
  assert.equal(w.hitFlash, 1);
});

test("hitFlash: set to 1 on a hit, decays at the enemyHitFlash rate", () => {
  const w = new Wraith(new RNG(16), CONFIG, v2(10, 0), 100);
  w.step(0.016, v2(0, 0), v2(0, 0));
  assert.equal(w.hitFlash, 0);
  assert.equal(w.hit(), false);
  assert.equal(w.hitFlash, 1);
  w.step(0.1, v2(0, 0), v2(0, 0));
  const expected = Math.max(0, 1 - CONFIG.fx.enemyHitFlash.decay * 0.1);
  assert.ok(Math.abs(w.hitFlash - expected) < 1e-9, "decay after 0.1 s");
  w.step(10, v2(0, 0), v2(0, 0));
  assert.equal(w.hitFlash, 0, "fully decayed");
});

test("determinism: same seed + same inputs -> identical machine; a different seed diverges", () => {
  function runWraith(seed) {
    const w = new Wraith(new RNG(seed), CONFIG, v2(14, 6), 100);
    const blinks = [];
    let bursts = 0, t = 0;
    for (let i = 0; i < 4000; i++) {
      const ship = { x: 6 + Math.sin(t) * 2, y: -4 + Math.cos(0.7 * t) * 2 };
      const vel = { x: Math.cos(t), y: -Math.sin(t) };
      const ev = w.step(0.016, ship, vel);
      if (ev.burst) bursts++;
      if (ev.blink) blinks.push([ev.blink.from.x, ev.blink.from.y, ev.blink.to.x, ev.blink.to.y]);
      t += 0.016;
    }
    return JSON.stringify({ pos: [w.pos.x, w.pos.y], rot: w.rot, state: w.state, burstTimer: w.burstTimer, blinkTimer: w.blinkTimer, sinceBlink: w.sinceBlink, bursts: bursts, blinks: blinks });
  }
  assert.equal(runWraith(4242), runWraith(4242), "seed 4242 is reproducible");
  assert.notEqual(runWraith(4242), runWraith(4243), "seed 4243 diverges");
});

test("world: the 3-arg dispatch drives bursts + blinks through the World (40 s script)", () => {
  const w = freshWorld(501);
  w.boss = new Wraith(new RNG(15), CONFIG, v2(15, 5), 100);
  const cap = CONFIG.enemyBullets.maxConcurrent;
  for (let i = 0; i < 2500; i++) {
    w.ship.pos.x = 4; w.ship.pos.y = -4; w.ship.vel.x = 0; w.ship.vel.y = 0;
    w.step(0.016, {});
    assert.ok(w.enemyBullets.count <= cap, "pool cap at step " + i);
  }
  const evs = w.drainEvents();
  const bursts = evs.filter((e) => e.type === "wraithBurst");
  const blinks = evs.filter((e) => e.type === "wraithBlink");
  const teles = evs.filter((e) => e.type === "wraithTelegraph");
  const settles = evs.filter((e) => e.type === "wraithSettleEnd");
  assert.ok(bursts.length >= 12, "wraithBurst events in 40 s: " + bursts.length);
  assert.ok(bursts.every((e) => e.data.fired === 3), "every burst fired three bolts");
  assert.ok(blinks.length >= 3, "wraithBlink events in 40 s: " + blinks.length);
  assert.equal(teles.length, blinks.length, "every blink has its telegraph");
  assert.equal(settles.length, blinks.length, "every blink ends in its settle");
});
