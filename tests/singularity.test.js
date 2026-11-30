// ST-677: the Singularity (boss variant 4, the area controller) - unit tests. LF, node --test.
import test from "node:test";
import assert from "node:assert/strict";
import { CONFIG } from "../src/core/config.js";
import { Singularity, singularityHpForWave } from "../src/core/singularity.js";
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

test("config: the singularity block shape and values", () => {
  const c = CONFIG.singularity;
  assert.equal(c.hpBase, 80);
  assert.equal(c.hpStep, 10);
  assert.equal(c.hpStepWave, 5);
  assert.equal(c.hpAnchorWave, 25);
  assert.equal(c.hpCap, 120);
  assert.equal(c.radius, 3.4);
  assert.equal(c.score, 1300);
  assert.equal(c.splitCount, 3);
  assert.equal(c.splitSize, "M");
  assert.equal(c.enterTime, 1.0);
  assert.equal(c.driftSpeed, 1.0);
  assert.equal(c.anchorDist, 8.0);
  assert.equal(c.anchorSpin, 0.15);
  assert.equal(c.wellMin, 6.0);
  assert.equal(c.wellMax, 8.0);
  assert.equal(c.wellTelegraph, 1.6);
  assert.equal(c.wellActive, 3.0);
  assert.equal(c.wellRadius, 5.5);
  assert.equal(c.wellMinDist, 10.0);
  assert.equal(c.wellMaxDist, 14.0);
  assert.equal(c.wellCap, 2);
  assert.equal(c.wellPhase2Mult, 0.8);
  assert.equal(c.wellLead, 1.6);
  assert.equal(c.boltEvery, 3.5);
  assert.equal(c.boltTelegraph, 0.6);
  assert.equal(c.boltTelePhase2Mult, 0.8);
  assert.equal(c.boltSpeed, 8.0);
  assert.equal(c.boltRadius, 0.30);
  assert.equal(c.phase2HpFrac, 0.5);
  assert.equal(c.body, 0x1c4a36, "teal-green obsidian hull (I725 FROZEN WITH MEASUREMENT, see the config renderLumaGain comment)");
  assert.equal(c.core, 0xf8f9ff, "white-hot core");
  assert.equal(c.rim, 0x59d8b0, "teal accent rim (no-op render - config identity only, I725)");
  assert.equal(c.renderLumaGain, 4.0, "renderLumaGain FROZEN 4.0 WITH MEASUREMENT (tight-window audit .evidence/I725/luma_sing_st4.json)");
  assert.deepEqual(CONFIG.fx.palette.singularity, [0xd9fff1, 0x59d8b0, 0x1c4a36], "fx.palette.singularity triple (I725 luma freeze)");
});

test("hp curve: singularityHpForWave - base at the anchor, +10 per 5 waves, capped", () => {
  assert.equal(singularityHpForWave(CONFIG, 24), 80, "no scale before the anchor wave");
  assert.equal(singularityHpForWave(CONFIG, 25), 80, "the debut wave pays the base");
  assert.equal(singularityHpForWave(CONFIG, 30), 90);
  assert.equal(singularityHpForWave(CONFIG, 35), 100);
  assert.equal(singularityHpForWave(CONFIG, 40), 110);
  assert.equal(singularityHpForWave(CONFIG, 45), 120, "capped");
  assert.equal(singularityHpForWave(CONFIG, 1000), CONFIG.singularity.hpCap);
});

test("rotation: the % 5 boss variant order - monolith, splicer, wraith, brood, singularity", () => {
  const w = freshWorld(501);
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
  assert.equal(w.boss.kind, "brood");
  assert.equal(w.bossSpawnCount, 4);
  drainToDeath(w);
  w.spawnBossForWave(25);
  assert.equal(w.boss.kind, "singularity", "variant 4 is the Singularity (ST-677)");
  assert.equal(w.boss.maxHp, 80, "debut HP at wave 25");
  assert.equal(w.bossSpawnCount, 5);
});

test("fairness: stationary ship at center - the well lands at the clamped distance along the boss to ship line", () => {
  const sg = new Singularity(new RNG(11), CONFIG, v2(8, 0), 80);
  const t = sg._pickWellTarget(v2(0, 0), v2(0, 0), CONFIG.singularity);
  const d = Math.hypot(t.x, t.y);
  assert.ok(Math.abs(d - 10) < 1e-9, "boss within 10 u of the ship - clamped to the min distance (got " + d.toFixed(3) + ")");
  assert.ok(v2Len(t) <= 18.5 + 1e-9, "inside the arena clamp circle");
  assert.ok(t.x < 0, "aimed away from the boss (the boss to ship direction)");
});

test("fairness: rim ships with tangential velocity - the ship is never inside the well at telegraph start", () => {
  for (let seed = 1; seed <= 3; seed++) {
    const sg = new Singularity(new RNG(seed), CONFIG, v2(20, 0), 80);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const ship = { x: 22 * Math.cos(a), y: 22 * Math.sin(a) };
      const vel = { x: -6 * Math.sin(a), y: 6 * Math.cos(a) };
      const t = sg._pickWellTarget(ship, vel, CONFIG.singularity);
      assert.ok(v2Len(t) <= 18.5 + 1e-9, "the center stays inside the arena clamp circle");
      const d = Math.hypot(t.x - ship.x, t.y - ship.y);
      assert.ok(d >= 5.5 + 0.9 - 1e-9, "dist(ship, well) >= wellRadius + shipRadius (got " + d.toFixed(3) + ")");
    }
  }
});

test("cap: with 2 active wells the new telegraph re-rolls (no emit, deterministic band)", () => {
  const sg = new Singularity(new RNG(5), CONFIG, v2(12, 0), 80);
  let minTimer = Infinity, lowSeen = false, recovered = 0;
  for (let i = 0; i < 4000; i++) {
    const ev = sg.step(DT, v2(0, 0), v2(0, 0), 2);
    assert.equal(ev.wellTele, null, "no well telegraph at the cap");
    minTimer = Math.min(minTimer, sg.wellTimer);
    if (sg.wellTimer < 1) lowSeen = true;
    if (lowSeen && sg.wellTimer >= 6) recovered++;
  }
  assert.ok(minTimer > -DT - 1e-9, "the re-roll fires on the step that crosses zero");
  assert.ok(recovered >= 1, "the timer re-rolled back into the 6-8 s band");
});

test("bolt: the collapse bolt telegraphs 0.6 s then fires a unit lead-aimed direction", () => {
  const sg = new Singularity(new RNG(7), CONFIG, v2(12, 0), 80);
  const ship = { x: 2, y: 6 };
  let dir = null, sawTele = false, teleMax = -1, firedAt = null;
  for (let i = 0; i < 3000; i++) {
    const ev = sg.step(DT, ship, v2(0, 0), 0);
    if (sg.boltTeleT >= 0) { sawTele = true; teleMax = Math.max(teleMax, sg.boltTeleT); }
    if (ev.boltDir) { dir = ev.boltDir; firedAt = { x: sg.pos.x, y: sg.pos.y }; break; }
  }
  assert.ok(dir, "the first collapse bolt fired");
  assert.ok(sawTele, "the aim telegraph was visible");
  assert.ok(teleMax <= 0.6 + 1e-9, "telegraph never exceeds 0.6 s");
  assert.ok(Math.abs(v2Len(dir) - 1) < 1e-9, "unit direction");
  const la = Math.atan2(ship.y - firedAt.y, ship.x - firedAt.x);
  const ba = Math.atan2(dir.y, dir.x);
  let da = Math.abs(ba - la);
  if (da > Math.PI) da = Math.PI * 2 - da;
  assert.ok(da < 0.2, "aimed at the ship at fire time (got " + da.toFixed(3) + " rad)");
});

test("phase 2: one-way at hpFrac 0.5 - the well timer x0.8 once", () => {
  const sg = new Singularity(new RNG(3), CONFIG, v2(12, 0), 100);
  sg.step(DT, v2(0, 0), v2(0, 0), 0);
  const t0 = sg.wellTimer;
  sg.hp = 50; // 0.5 <= 0.5 -> phase 2 on the next step
  sg.step(DT, v2(0, 0), v2(0, 0), 0);
  assert.equal(sg.phase, 2, "phase 2 engaged");
  assert.ok(Math.abs(sg.wellTimer - (t0 * 0.8 - DT)) < 1e-9, "x0.8 applied once, then a normal tick");
  sg.hp = 99; // recovering does NOT leave phase 2 (one-way)
  sg.step(DT, v2(0, 0), v2(0, 0), 0);
  assert.equal(sg.phase, 2, "one-way: phase 2 sticks");
});

test("world: ONE hit per well entry (mine-like; re-entry re-arms; no DoT)", () => {
  const w = freshWorld(601);
  w.boss = new Singularity(new RNG(19), CONFIG, v2(20, 0), 100);
  w.boss.wellTimer = 1e9; // silence the machines - the zones are scripted
  w.boss.boltTimer = 1e9;
  w.ship.invuln = 0;
  const lives0 = w.lives;
  w.wells.push({ pos: { x: 0, y: 0 }, r: 5.5, teleT: 0, activeT: 10.0, hitDone: false });
  w.ship.pos.x = 1; w.ship.pos.y = 0; // inside the zone
  w.singularityWellsTick(DT);
  assert.equal(w.lives, lives0 - 1, "entry: one hit");
  for (let i = 0; i < 100; i++) { w.ship.pos.x = 1; w.ship.pos.y = 0; w.singularityWellsTick(DT); }
  assert.equal(w.lives, lives0 - 1, "no DoT while inside");
  w.ship.pos.x = 12; w.ship.pos.y = 0; w.ship.invuln = 0; // exit (invuln cleared so the re-arm branch runs)
  w.singularityWellsTick(DT);
  assert.equal(w.lives, lives0 - 1, "exit: no hit, zone re-armed");
  w.ship.pos.x = 1; w.ship.pos.y = 0;
  w.singularityWellsTick(DT);
  assert.equal(w.lives, lives0 - 2, "re-entry re-arms: a second entry hits again");
  const evs = w.drainEvents();
  const hit = evs.find((e) => e.type === "hit" && e.data.source === "singularity");
  assert.ok(hit, "hit event tagged source singularity");
});

test("world: the well zone lifecycle (telegraph, active, expire) and the concurrent cap", () => {
  const w = freshWorld(701);
  w.boss = new Singularity(new RNG(12), CONFIG, v2(20, 0), 100);
  w.boss.wellTimer = 1.2;
  w.boss.boltTimer = 1e9;
  let maxZones = 0, teles = 0;
  for (let i = 0; i < 1500; i++) {
    const wellsAlive = w.wells.reduce((a, z) => a + (z.teleT <= 0 ? 1 : 0), 0);
    const ev = w.boss.step(DT, w.ship.pos, w.ship.vel, wellsAlive);
    if (ev.wellTele) { w.singularityWellTelegraph(ev.wellTele); teles++; }
    w.singularityWellsTick(DT);
    maxZones = Math.max(maxZones, w.wells.length);
  }
  const evs = w.drainEvents();
  assert.ok(evs.some((e) => e.type === "singularityWell"), "singularityWell event emitted");
  assert.ok(evs.some((e) => e.type === "singularityWellActive"), "singularityWellActive event emitted");
  assert.ok(teles >= 2, "several telegraphs over 24 s (got " + teles + ")");
  assert.ok(maxZones >= 1, "at least one zone");
  assert.ok(maxZones <= 2, "cap respected (max " + maxZones + ")");
});

test("entrance gate: no wells or bolts until the 1.0 s entrance completes", () => {
  const sg = new Singularity(new RNG(21), CONFIG, v2(12, 0), 80);
  sg.wellTimer = 0.5;
  sg.boltTimer = 0.5;
  for (let i = 0; i < 40; i++) { // 0.64 s - still in the entrance
    const ev = sg.step(DT, v2(0, 0), v2(0, 0), 0);
    assert.equal(ev.wellTele, null);
    assert.equal(ev.boltDir, null);
    assert.ok(sg.boltTeleT < 0, "no bolt telegraph before the entrance");
  }
});

test("death: the singularity splits into 3 M rocks and pays the headline score", () => {
  const w = freshWorld(401);
  w.boss = new Singularity(new RNG(19), CONFIG, v2(20, 0), 100);
  const m0 = w.field.rocks.filter((r) => !r.dead && r.size === "M").length;
  const s0 = w.score;
  drainToDeath(w);
  assert.equal(w.boss, null, "the singularity is gone");
  const evs = w.drainEvents();
  const death = evs.find((e) => e.type === "bossDeath");
  assert.ok(death, "bossDeath event");
  assert.equal(death.data.kind, "singularity", "variant tag");
  const kill = evs.find((e) => e.type === "kill");
  assert.ok(kill, "kill event");
  assert.equal(kill.data.kind, "singularity");
  assert.equal(kill.data.boss, true);
  assert.ok(kill.data.points >= CONFIG.singularity.score, "headline score");
  assert.ok(w.score > s0, "score advanced");
  const m1 = w.field.rocks.filter((r) => !r.dead && r.size === "M").length;
  assert.equal(m1, m0 + 3, "3 M rocks on death");
});

test("drift: the quasi-static anchor loop stays pinned (pinned feel, NOT a chaser)", () => {
  const sg = new Singularity(new RNG(9), CONFIG, v2(20, 5), 80);
  sg.wellTimer = 1e9;
  sg.boltTimer = 1e9;
  for (let i = 0; i < 3750; i++) sg.step(DT, v2(0, 0), v2(0, 0), 0);
  assert.ok(v2Len(sg.pos) <= CONFIG.arena.radius - CONFIG.singularity.radius + 1e-9, "stays inside the arena rim");
  const d = Math.hypot(sg.pos.x - 20, sg.pos.y - 5);
  assert.ok(d <= 12, "quasi-static: never far from the spawn (got " + d.toFixed(2) + " u)");
});

test("determinism: the LOCAL well PRNG (same seed, same life)", () => {
  function runSg(seed) {
    const sg = new Singularity(new RNG(seed), CONFIG, v2(14, 6), 100);
    let t = 0, bolts = 0, wells = [];
    for (let i = 0; i < 4000; i++) {
      const ev = sg.step(DT, { x: 6 + Math.sin(t) * 2, y: -4 + Math.cos(0.7 * t) * 2 }, { x: Math.cos(t), y: -Math.sin(t) }, 0);
      if (ev.boltDir) bolts++;
      if (ev.wellTele) wells.push([Math.round(ev.wellTele.x * 100), Math.round(ev.wellTele.y * 100)]);
      t += DT;
    }
    return JSON.stringify({ pos: [sg.pos.x, sg.pos.y], phase: sg.phase, bolts, wells, wellTimer: sg.wellTimer });
  }
  assert.equal(runSg(41), runSg(41), "same seed - identical");
  assert.notEqual(runSg(41), runSg(42), "different seed - different");
});
