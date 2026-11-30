// ST-705: energy storm - periodic damage strike: no telegraph below w24,
// interval window, exactly-one-hit-per-strike, phase ordering, rearm, arena
// clamp, determinism (seeds 81-90)
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../src/core/game.js";
import { StormField } from "../src/core/storm.js";
import { RNG } from "../src/core/rng.js";
import { CONFIG } from "../src/core/config.js";

const NEUTRAL = { thrust: { x: 0, y: 0 }, aimPoint: null, firing: false };
const DT = 1 / 60;

/** World with the wave director parked at `wave` (no new waves start). */
function parkedWorld(seed, wave) {
  const w = new World(new RNG(seed), CONFIG);
  w.begin();
  w.waves.wave = wave;
  w.waves.state = "intermission";
  w.waves.intermission = 1e6;
  w.field.clear();
  return w;
}

test("storm: config sanity (seed 81)", () => {
  const s = CONFIG.storm;
  assert.ok(s.firstWave > CONFIG.rift.firstWave, "debuts after the rift");
  assert.ok(s.firstWave % CONFIG.boss.everyWave !== 0, "debut is not a boss wave");
  assert.ok(s.intervalMin > 0 && s.intervalMax > s.intervalMin, "interval band sane");
  assert.ok(s.telegraph > 0 && s.strikeDur > 0, "phases have duration");
  assert.ok(s.radius < CONFIG.arena.radius, "strike fits the arena");
  assert.ok(s.minDistFromShip > 0, "spawn safety positive");
});

test("storm: no telegraph before firstWave (seed 82)", () => {
  const w = parkedWorld(82, CONFIG.storm.firstWave - 1);
  for (let i = 0; i < 30 * 60; i++) w.step(DT, NEUTRAL);
  const early = w.drainEvents().filter(e => e.type === "stormTelegraph");
  assert.equal(early.length, 0, "wave " + (CONFIG.storm.firstWave - 1) + " is below firstWave");
  assert.equal(w.storm.strikes, 0, "no strike landed below the gate");
});

test("storm: telegraph -> start -> end order, rearm in-band (seed 83)", () => {
  const f = new StormField(new RNG(83), CONFIG);
  const ctx = { wave: 40, shipPos: { x: 0, y: 0 } };
  f.rearm();
  f.nextIn = 0.05;
  const seen = [];
  let rearmRoll = null;
  for (let i = 0; i < 600; i++) {
    const out = f.step(DT, ctx);
    for (const e of out.events) {
      seen.push(e.type);
      if (e.type === "stormEnd") rearmRoll = f.nextIn;
    }
  }
  assert.deepEqual(seen, ["stormTelegraph", "stormStart", "stormEnd"], "phase order");
  assert.equal(f.phase, "idle");
  assert.ok(rearmRoll !== null, "rearm happened");
  assert.ok(rearmRoll >= CONFIG.storm.intervalMin - 1e-9 && rearmRoll <= CONFIG.storm.intervalMax + 1e-9, "re-armed in-band");
});

test("storm: exactly one hit per strike, none outside the radius (seed 84)", () => {
  const f = new StormField(new RNG(84), CONFIG);
  const ship = { x: 0, y: 0 };
  f.strikeAt(0, 0);
  const a = f.step(DT, { wave: 40, shipPos: ship });
  assert.ok(a.hit, "first step inside the radius reports a hit");
  const b = f.step(DT, { wave: 40, shipPos: ship });
  assert.equal(b.hit, null, "second step inside reports no hit (consumed)");
  // a fresh strike, ship outside the radius -> no hit
  f.strikeAt(0, 0);
  const c = f.step(DT, { wave: 40, shipPos: { x: CONFIG.storm.radius + 2, y: 0 } });
  assert.equal(c.hit, null, "ship outside the radius is not hit");
});

test("storm: spawn clamps to the arena and stays away from the ship (seed 85)", () => {
  const f = new StormField(new RNG(85), CONFIG);
  const ship = { x: 3, y: 2 };
  f.rearm();
  f.nextIn = 0;
  const maxD = CONFIG.arena.radius - CONFIG.storm.radius - 4;
  for (let i = 0; i < 40 * 60 && f.phase === "idle"; i++) {
    f.step(DT, { wave: 40, shipPos: ship });
    if (f.phase !== "idle") {
      const d = Math.hypot(f.pos.x, f.pos.y);
      assert.ok(d <= maxD + 1e-9, "strike fully inside the arena");
      const sd = Math.hypot(f.pos.x - ship.x, f.pos.y - ship.y);
      assert.ok(sd >= CONFIG.storm.minDistFromShip - 1e-9, "spawned away from the ship");
      break;
    }
  }
  assert.notEqual(f.phase, "idle", "spawned within the window");
});

test("storm: reset clears phase and strikes, re-arms (seed 86)", () => {
  const f = new StormField(new RNG(86), CONFIG);
  f.strikeAt(1, 1);
  f.step(DT, { wave: 40, shipPos: { x: 0, y: 0 } });
  f.strikes = 5;
  f.reset();
  assert.equal(f.phase, "idle");
  assert.equal(f.strikes, 0);
  assert.equal(f.hitDone, false);
  assert.ok(f.nextIn >= CONFIG.storm.intervalMin - 1e-9 && f.nextIn <= CONFIG.storm.intervalMax + 1e-9, "re-armed in-band after reset");
});

test("storm: two runs with the same seed are deterministic (seed 87)", () => {
  const run = () => {
    const f = new StormField(new RNG(87), CONFIG);
    const ctx = { wave: 40, shipPos: { x: 0, y: 0 } };
    const log = [];
    for (let i = 0; i < 40 * 60; i++) {
      const out = f.step(DT, ctx);
      for (const e of out.events) log.push(e.type + "@" + (e.data.pos ? Math.round(e.data.pos.x * 100) + "," + Math.round(e.data.pos.y * 100) : ""));
    }
    return log;
  };
  assert.deepEqual(run(), run(), "event stream (types + spawn positions) is seed-pinned");
});

test("storm: full world - a strike under the ship costs one life, invuln soaks the next (seed 90)", () => {
  const w = parkedWorld(90, CONFIG.storm.firstWave);
  w.livesMgr.count = 3;
  w.ship.invuln = 0;
  w.storm.strikeAt(w.ship.pos.x, w.ship.pos.y);
  w.step(DT, NEUTRAL);
  assert.equal(w.lives, 2, "first strike under the ship costs one life");
  // the ship is now invulnerable (post-hit); a second immediate strike is soaked
  w.storm.strikeAt(w.ship.pos.x, w.ship.pos.y);
  w.step(DT, NEUTRAL);
  assert.equal(w.lives, 2, "invulnerability soaks the follow-up strike");
});
