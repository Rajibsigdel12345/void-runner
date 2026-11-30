// ST-676: the Brood Carrier (boss variant 4, the summoner) - unit tests. LF, node --test.
import test from "node:test";
import assert from "node:assert/strict";
import { CONFIG } from "../src/core/config.js";
import { Brood, broodHpForWave } from "../src/core/brood.js";
import { World } from "../src/core/game.js";
import { RNG } from "../src/core/rng.js";
import { v2, v2Len } from "../src/core/math.js";

const DT = 0.016;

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

function offFrom(dir, la) {
  const mx = Math.cos(la), my = Math.sin(la);
  return Math.atan2(dir.x * my - dir.y * mx, dir.x * mx + dir.y * my);
}

test("config: the brood block shape and values", () => {
  const c = CONFIG.brood;
  assert.equal(c.hpBase, 75);
  assert.equal(c.hpStep, 9);
  assert.equal(c.hpStepWave, 5);
  assert.equal(c.hpAnchorWave, 20);
  assert.equal(c.hpCap, 110);
  assert.equal(c.radius, 3.2);
  assert.equal(c.score, 1200);
  assert.equal(c.splitCount, 2);
  assert.equal(c.splitSize, "M");
  assert.equal(c.enterTime, 1.0);
  assert.equal(c.orbitSpeed, 0.5);
  assert.equal(c.hatchMin, 4.5);
  assert.equal(c.hatchMax, 6.0);
  assert.equal(c.hatchTelegraph, 0.8);
  assert.equal(c.hatchPhase2Mult, 0.75);
  assert.equal(c.phase2HpFrac, 0.5);
  assert.equal(c.minionCap, 6);
  assert.equal(c.volleyEvery, 3.4);
  assert.equal(c.volleyCount, 5);
  assert.equal(c.volleySpeed, 7.0);
  assert.equal(c.volleyRadius, 0.30);
  assert.equal(c.volleySpread, 0.30);
  assert.equal(c.body, 0x2a5438, "bio-green hull (I724 palette gate, WITH MEASUREMENT .evidence/I724/luma_g1-g4.json)");
  assert.equal(c.core, 0x59e08d, "bio-green core");
  assert.equal(c.rim, 0x59e08d, "bio-green rim");
  assert.equal(typeof c.renderLumaGain, "number", "renderLumaGain present (placeholder until the ladder audit)");
  assert.ok(Array.isArray(CONFIG.fx.palette.brood) && CONFIG.fx.palette.brood.length === 3, "fx.palette.brood triple");
});

test("hp curve: broodHpForWave - base at the anchor, +9 per 5 waves, capped", () => {
  assert.equal(broodHpForWave(CONFIG, 19), 75, "no scale before the anchor wave");
  assert.equal(broodHpForWave(CONFIG, 20), 75, "the debut wave pays the base");
  assert.equal(broodHpForWave(CONFIG, 25), 84);
  assert.equal(broodHpForWave(CONFIG, 30), 93);
  assert.equal(broodHpForWave(CONFIG, 35), 102);
  assert.equal(broodHpForWave(CONFIG, 40), 110, "capped");
  assert.equal(broodHpForWave(CONFIG, 45), 110, "still capped");
  assert.equal(broodHpForWave(CONFIG, 1000), CONFIG.brood.hpCap);
});

test("rotation: the % 5 boss variant order - monolith, splicer, wraith, brood, singularity", () => {
  const w = freshWorld(301);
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
  assert.equal(w.boss.kind, "wraith");
  assert.equal(w.bossSpawnCount, 3);
  drainToDeath(w);
  w.spawnBossForWave(20);
  assert.equal(w.boss.kind, "brood", "the 4th boss is the Brood Carrier (variant 3)");
  assert.equal(w.boss.maxHp, 75, "debut HP at wave 20");
  assert.equal(w.bossSpawnCount, 4);
  drainToDeath(w);
  w.spawnBossForWave(25);
  assert.equal(w.boss.kind, "singularity", "variant 4 is the Singularity (ST-677)");
  assert.equal(w.boss.maxHp, 80, "debut HP at wave 25");
  assert.equal(w.bossSpawnCount, 5);
});

test("hatch cadence: long sim - repeated hatches with the frozen telegraph", () => {
  const b = new Brood(new RNG(7), CONFIG, v2(20, 0), 100);
  let hatches = 0, sawTele = false, teleMax = -1;
  for (let i = 0; i < 6000; i++) {
    const ev = b.step(DT, v2(30, 0), v2(0, 0), 0);
    if (ev.hatch) {
      hatches++;
      assert.ok(ev.hatch.count >= 1 && ev.hatch.count <= 3, "hatch count in 1..3");
    }
    if (b.hatchTeleT >= 0) { sawTele = true; teleMax = Math.max(teleMax, b.hatchTeleT); }
  }
  assert.ok(hatches >= 6, "6000 steps hatch several times (got " + hatches + ")");
  assert.ok(sawTele, "the hatch telegraph was visible");
  assert.ok(teleMax <= CONFIG.brood.hatchTelegraph + 1e-9, "telegraph never exceeds 0.8 s");
});

test("partial hatches: the minion cap trims the hatch (re-roll at the cap)", () => {
  function firstHatch(minions, seed) {
    const b = new Brood(new RNG(seed), CONFIG, v2(20, 0), 100);
    for (let i = 0; i < 1000; i++) {
      const ev = b.step(DT, v2(30, 0), v2(0, 0), minions);
      if (ev.hatch) return ev.hatch;
    }
    return null;
  }
  assert.equal(firstHatch(0, 31).count, 3, "no minions alive - full hatch");
  assert.equal(firstHatch(4, 31).count, 2, "4 alive - partial hatch");
  assert.equal(firstHatch(5, 31).count, 1, "5 alive - minimal hatch");
  assert.equal(firstHatch(6, 31), null, "cap alive - re-roll, no hatch in 16 s");
});

test("volley spread: 5 lead-aimed bolts over +/- 0.30 rad (6 in phase 2)", () => {
  const b = new Brood(new RNG(9), CONFIG, v2(20, 0), 100);
  const ship = { x: 34, y: 12 };
  let dirs = null;
  for (let i = 0; i < 2000 && !dirs; i++) {
    const e = b.step(DT, ship, v2(0, 0), 0);
    if (e.volley) dirs = e.volley;
  }
  assert.ok(dirs, "the first volley fired");
  assert.equal(dirs.length, 5, "5 bolts in phase 1");
  const la = Math.atan2(ship.y - b.pos.y, ship.x - b.pos.x);
  for (const d of dirs) {
    assert.ok(Math.abs(v2Len(d) - 1) < 1e-9, "unit direction");
    assert.ok(Math.abs(offFrom(d, la)) <= CONFIG.brood.volleySpread + 1e-9, "within the spread");
  }
  assert.ok(Math.abs(offFrom(dirs[0], la) - CONFIG.brood.volleySpread) < 1e-9, "first bolt at the +spread edge");
  assert.ok(Math.abs(offFrom(dirs[dirs.length - 1], la) + CONFIG.brood.volleySpread) < 1e-9, "last bolt at the -spread edge");
  b.hp = b.maxHp * 0.5; // hpFrac 0.5 <= 0.5 -> phase 2 on the next step
  dirs = null;
  for (let i = 0; i < 4000 && !dirs; i++) {
    const e = b.step(DT, ship, v2(0, 0), 0);
    if (e.volley) dirs = e.volley;
  }
  assert.ok(dirs, "the phase-2 volley fired");
  assert.equal(b.phase, 2, "phase 2 engaged at hpFrac 0.5");
  assert.equal(dirs.length, 6, "6 bolts in phase 2");
});

test("phase 2: one-way at hpFrac 0.5 - the hatch timer x0.75 once", () => {
  const b = new Brood(new RNG(3), CONFIG, v2(20, 0), 100);
  b.step(DT, v2(30, 0), v2(0, 0), 0);
  const t0 = b.hatchTimer;
  assert.ok(t0 >= 4.5 - DT - 1e-9 && t0 <= 6.0 - DT + 1e-9, "the timer ticked exactly once");
  b.hp = 49; // 0.49 <= 0.5 -> phase 2 on the next step
  b.step(DT, v2(30, 0), v2(0, 0), 0);
  assert.equal(b.phase, 2, "phase 2 engaged");
  assert.ok(Math.abs(b.hatchTimer - (t0 * 0.75 - DT)) < 1e-9, "x0.75 applied once, then a normal tick");
  b.hp = 99; // recovering does NOT leave phase 2 (one-way)
  b.step(DT, v2(30, 0), v2(0, 0), 0);
  assert.equal(b.phase, 2, "one-way: phase 2 sticks");
});

test("death: the brood splits into 2 M rocks and pays the headline score", () => {
  const w = freshWorld(401);
  w.boss = new Brood(new RNG(19), CONFIG, v2(20, 0), 100);
  const m0 = w.field.rocks.filter((r) => !r.dead && r.size === "M").length;
  const s0 = w.score;
  drainToDeath(w);
  assert.equal(w.boss, null, "the brood is gone");
  const evs = w.drainEvents();
  const death = evs.find((e) => e.type === "bossDeath");
  assert.ok(death, "bossDeath event");
  assert.equal(death.data.kind, "brood", "variant tag");
  const kill = evs.find((e) => e.type === "kill");
  assert.ok(kill, "kill event");
  assert.equal(kill.data.kind, "brood");
  assert.equal(kill.data.boss, true);
  assert.ok(kill.data.points >= CONFIG.brood.score, "headline score");
  assert.ok(w.score > s0, "score advanced");
  const m1 = w.field.rocks.filter((r) => !r.dead && r.size === "M").length;
  assert.equal(m1, m0 + 2, "2 M rocks on death");
});

test("determinism: the LOCAL hatch PRNG (same seed, same life)", () => {
  function runBrood(seed) {
    const b = new Brood(new RNG(seed), CONFIG, v2(14, 6), 100);
    let t = 0, volleys = 0, hatches = [];
    for (let i = 0; i < 4000 && b.alive; i++) {
      const ev = b.step(DT, { x: 6 + Math.sin(t) * 2, y: -4 + Math.cos(0.7 * t) * 2 }, { x: Math.cos(t), y: -Math.sin(t) }, 0);
      if (ev.volley) volleys++;
      if (ev.hatch) hatches.push([ev.hatch.x, ev.hatch.y, ev.hatch.count]);
      t += DT;
    }
    return JSON.stringify({ pos: [b.pos.x, b.pos.y], rot: b.rot, phase: b.phase, hatchTimer: b.hatchTimer, volleys, hatches });
  }
  assert.equal(runBrood(555), runBrood(555), "same seed - identical");
  assert.notEqual(runBrood(555), runBrood(556), "different seed - different");
});

test("orbit: the slow 0.5 rad/s circuit around the arena center", () => {
  const b = new Brood(new RNG(4), CONFIG, v2(20, 0), 100);
  const a0 = b.orbitAngle;
  for (let i = 0; i < 2000; i++) b.step(DT, v2(0, 0), v2(0, 0), 0);
  assert.ok(v2Len(b.pos) <= CONFIG.arena.radius - CONFIG.brood.radius + 1e-6, "stays inside the arena rim");
  assert.ok(Math.abs(b.orbitAngle - a0 - 2000 * CONFIG.brood.orbitSpeed * DT) < 1e-3, "0.5 rad/s orbit");
  assert.ok(Math.abs(v2Len(b.pos) - 20) < 1e-6, "orbit radius held (20 < clamp 22.8)");
});

test("world seams: broodVolley fires the bolts, broodHatch places the minions", () => {
  const w = freshWorld(501);
  w.boss = new Brood(new RNG(5), CONFIG, v2(10, 0), 5);
  const c0 = w.enemyBullets.count;
  w.broodVolley([{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }]);
  assert.equal(w.enemyBullets.count, c0 + 3, "3 bolts fired");
  const last3 = w.enemyBullets.bullets.slice(-3);
  for (const blt of last3) {
    assert.ok(Math.abs(v2Len(blt.vel) - CONFIG.brood.volleySpeed) < 1e-9, "bolt speed");
    assert.ok(Math.abs(blt.radius - CONFIG.brood.volleyRadius) < 1e-9, "bolt radius");
  }
  const d0 = w.drones.drones.length, s0 = w.stingers.stingers.length;
  w.broodHatch({ x: 15, y: 5, count: 3 });
  assert.equal(w.drones.drones.length, d0 + 2, "2 drones hatched");
  assert.equal(w.stingers.stingers.length, s0 + 1, "1 stinger hatched");
  const evs = w.drainEvents();
  const vev = evs.filter((e) => e.type === "broodVolley");
  assert.equal(vev.length, 1, "one broodVolley event");
  assert.equal(vev[0].data.fired, 3, "fired=3");
  const hev = evs.filter((e) => e.type === "broodHatch");
  assert.equal(hev.length, 1, "one broodHatch event");
  assert.equal(hev[0].data.count, 3, "count=3");
});

test("always targetable: the hatch telegraph is not invulnerability", () => {
  const b = new Brood(new RNG(17), CONFIG, v2(20, 0), 100);
  let teleHits = 0, guard = 0;
  while (b.alive && guard++ < 20000) {
    b.step(DT, v2(30, 0), v2(0, 0), 0);
    if (b.hatchTeleT >= 0) { b.hit(); teleHits++; }
  }
  assert.ok(teleHits > 0, "hits landed during the telegraph");
  assert.equal(b.alive, false, "killed");
  assert.equal(b.hp, 0, "hp at zero");
});

