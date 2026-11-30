// ST-690: gravitational rift - periodic repulsion field: no telegraph below
// w20, interval window, rock/ship push OUTWARD, phase ordering, durations,
// rearm, determinism (seeds 81-88)
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../src/core/game.js";
import { RiftField } from "../src/core/rift.js";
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

test("rift: config sanity (seed 81)", () => {
  const r = CONFIG.rift;
  assert.ok(r.firstWave >= 15, "engages above the wreck debut");
  assert.ok(r.intervalMin > 0 && r.intervalMax > r.intervalMin, "interval band sane");
  assert.ok(r.telegraph > 0 && r.duration > 0, "phases have duration");
  assert.ok(r.radius < CONFIG.arena.radius, "disk fits the arena");
  assert.ok(r.pushShip < CONFIG.ship.accel, "ship can always overpower the push");
  assert.ok(r.pushShip > CONFIG.vortex.pullShip, "counter-verb reads stronger than the pull");
  assert.ok(r.pushRocks > 0 && r.minDistFromShip > 0, "push and spawn safety positive");
});

test("rift: no telegraph before firstWave, then one inside the roll window (seed 82)", () => {
  const w = parkedWorld(82, CONFIG.rift.firstWave - 1);
  for (let i = 0; i < 30 * 60; i++) w.step(DT, NEUTRAL);
  const early = w.drainEvents().filter(e => e.type === "riftTelegraph");
  assert.equal(early.length, 0, "wave " + (CONFIG.rift.firstWave - 1) + " is below firstWave");
  w.waves.wave = CONFIG.rift.firstWave;
  let hit = -1;
  for (let i = 0; i < 24 * 60; i++) {
    w.step(DT, NEUTRAL);
    const evs = w.drainEvents();
    if (evs.some(e => e.type === "riftTelegraph")) { hit = i + 1; break; }
  }
  assert.ok(hit > 0, "telegraphed within 24s");
  const lo = CONFIG.rift.intervalMin * 60, hi = CONFIG.rift.intervalMax * 60;
  assert.ok(hit >= lo - 2 && hit <= hi + 2, "first telegraph inside the roll window (step " + hit + ")");
  const f = w.rift;
  assert.equal(f.phase, "telegraph");
  const d = Math.hypot(f.pos.x, f.pos.y);
  const maxD = CONFIG.arena.radius - CONFIG.rift.radius - 4;
  assert.ok(d <= maxD + 1e-9, "disk fully inside the arena");
  const shipD = Math.hypot(f.pos.x - w.ship.pos.x, f.pos.y - w.ship.pos.y);
  assert.ok(shipD >= CONFIG.rift.minDistFromShip - 1e-9, "spawned away from the ship");
});

test("rift: pushes rocks inside the radius AWAY from center, none outside (seed 83)", () => {
  const f = new RiftField(new RNG(83), CONFIG);
  f.activateAt(0, 0);
  const inside = { dead: false, pos: { x: 8, y: 0 }, vel: { x: 0, y: 0 } };
  const outside = { dead: false, pos: { x: 20, y: 0 }, vel: { x: 0, y: 0 } };
  const atEdge = { dead: false, pos: { x: CONFIG.rift.radius, y: 0 }, vel: { x: 0, y: 0 } };
  const deadRock = { dead: true, pos: { x: 4, y: 0 }, vel: { x: 0, y: 0 } };
  f.step(DT, { wave: 20, shipPos: { x: 100, y: 0 }, rocks: [inside, outside, atEdge, deadRock] });
  assert.ok(inside.vel.x > 0 && inside.vel.y === 0, "pushed away from the center");
  const mag = Math.hypot(inside.vel.x, inside.vel.y);
  assert.ok(Math.abs(mag - CONFIG.rift.pushRocks * DT) < 1e-9, "push magnitude = pushRocks * dt");
  assert.equal(outside.vel.x, 0);
  assert.equal(outside.vel.y, 0);
  assert.equal(atEdge.vel.x, 0, "at the exact radius edge: no push");
  assert.equal(deadRock.vel.x, 0, "dead rocks skipped");
});

test("rift: ship inside the radius is pushed away from it, clamped at maxSpeed (seed 84)", () => {
  const w = parkedWorld(84, 20);
  w.ship.pos = { x: 5, y: 0 };
  w.ship.vel = { x: 0, y: 0 };
  w.rift.activateAt(10, 0);
  w.step(DT, NEUTRAL);
  assert.ok(w.ship.vel.x < 0, "drifts away from the rift (the rift sits at +x)");
  const mag = Math.hypot(w.ship.vel.x, w.ship.vel.y);
  assert.ok(mag <= CONFIG.ship.maxSpeed + 1e-9, "never exceeds maxSpeed");
  for (let i = 0; i < 60; i++) w.step(DT, NEUTRAL); // 1s of sustained push
  const sp = Math.hypot(w.ship.vel.x, w.ship.vel.y);
  assert.ok(sp <= CONFIG.ship.maxSpeed + 1e-9, "still clamped after 1s of push");
});

test("rift: telegraph -> start -> end order, exact durations, fresh rearm (seed 85)", () => {
  const f = new RiftField(new RNG(85), CONFIG);
  const ctx = { wave: 20, shipPos: { x: 0, y: 0 }, rocks: [] };
  f.nextIn = 0.05;
  const seen = [];
  let pushSeen = false;
  let rearmRoll = null; // nextIn at the moment of riftEnd (before idle countdowns eat it)
  for (let i = 0; i < 600; i++) {
    const out = f.step(DT, ctx);
    for (const e of out.events) {
      seen.push(e.type);
      if (e.type === "riftTelegraph") {
        // park the ship 1u off the rift center so the push engages while active
        ctx.shipPos.x = e.data.pos.x + 1;
        ctx.shipPos.y = e.data.pos.y;
      }
      if (e.type === "riftEnd") rearmRoll = f.nextIn;
    }
    if (out.push) pushSeen = true;
  }
  assert.deepEqual(seen, ["riftTelegraph", "riftStart", "riftEnd"], "phase order");
  assert.equal(f.phase, "idle");
  assert.ok(rearmRoll !== null, "rearm happened");
  assert.ok(rearmRoll >= CONFIG.rift.intervalMin - 1e-9 && rearmRoll <= CONFIG.rift.intervalMax + 1e-9, "re-armed with a fresh roll in-band");
  assert.ok(pushSeen, "pushed the ship while active");
});

test("rift: full world cycle - no push during telegraph, net outward drift while active (seed 86)", () => {
  const w = parkedWorld(86, 20);
  w.ship.invuln = 999;
  let phase = "wait";
  let cx = 0, cy = 0;
  let pushSteps = 0, pushDotSum = 0, teleVelStart = 0, teleVelEnd = 0;
  for (let i = 0; i < 30 * 60; i++) {
    w.step(DT, NEUTRAL);
    for (const e of w.drainEvents()) {
      if (e.type === "riftTelegraph") {
        phase = "telegraph";
        teleVelStart = Math.hypot(w.ship.vel.x, w.ship.vel.y);
        const n = Math.hypot(w.ship.pos.x - e.data.pos.x, w.ship.pos.y - e.data.pos.y) || 1;
        cx = (w.ship.pos.x - e.data.pos.x) / n; // outward (away from the rift)
        cy = (w.ship.pos.y - e.data.pos.y) / n;
      } else if (e.type === "riftStart") { phase = "active"; teleVelEnd = Math.hypot(w.ship.vel.x, w.ship.vel.y); }
      else if (e.type === "riftEnd") phase = "done";
    }
    if (phase === "active") {
      const sp = Math.hypot(w.ship.vel.x, w.ship.vel.y);
      if (sp > 1e-6) {
        pushSteps++;
        pushDotSum += w.ship.vel.x * cx + w.ship.vel.y * cy;
      }
    }
  }
  assert.equal(phase, "done", "full cycle completed within 30s");
  assert.ok(teleVelEnd <= teleVelStart + 0.1, "rift adds no velocity during telegraph (coast+damp only: " + teleVelStart.toFixed(4) + " -> " + teleVelEnd.toFixed(4) + " u/s; a push bug would add ~3.8 u/s)");
  assert.ok(pushSteps > 20, "ship drifted while active (steps: " + pushSteps + ")");
  assert.ok(pushDotSum / pushSteps > 0, "net drift AWAY from the rift center");
});

test("rift: two runs with the same seed are deterministic (seed 88)", () => {
  const run = () => {
    const f = new RiftField(new RNG(88), CONFIG);
    const ctx = { wave: 20, shipPos: { x: 0, y: 0 }, rocks: [] };
    const log = [];
    for (let i = 0; i < 40 * 60; i++) {
      const out = f.step(DT, ctx);
      for (const e of out.events) log.push(e.type + "@" + (e.data.pos ? Math.round(e.data.pos.x * 100) + "," + Math.round(e.data.pos.y * 100) : ""));
    }
    return log;
  };
  assert.deepEqual(run(), run(), "event stream (types + spawn positions) is seed-pinned");
});
