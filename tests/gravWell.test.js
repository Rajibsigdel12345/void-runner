// ST-728 (E132): GRAVITY WELL - config sanity, 0 ctor draws + lazy arm,
// CAUSAL w49 A/B (4000 steps, rng stream untouched, never armed),
// forceWell 0-draw determinism (1 draw on the cycle-end rearm), idle ->
// spawn telegraph/start/end timing + anchor d-band, spawn re-roll keeps the
// anchor >= minDistFromShip + deterministic, constant-tug pull within/outside
// radius, sd=0 (no pull, core hit fires), one core hit per well, exactly 3
// draws/cycle, w49 silent, reset re-arms in-band, band-exit ends a live well
// + disarms (seeds 7901-7913)
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../src/core/game.js";
import { GravWellField } from "../src/core/gravWell.js";
import { RNG } from "../src/core/rng.js";
import { CONFIG } from "../src/core/config.js";

const NEUTRAL = { thrust: { x: 0, y: 0 }, aimPoint: null, firing: false };
const DT = 1 / 60;
const S = CONFIG.gravWell;
const CTX52 = { wave: 52, shipPos: { x: 999, y: 999 }, shipR: 0.5 };

/** World with the wave director parked (no new waves start). */
function parkedWorld(seed, wave) {
  const w = new World(new RNG(seed), CONFIG);
  w.begin();
  w.waves.wave = wave;
  w.waves.state = "intermission";
  w.waves.intermission = 1e6;
  w.field.clear();
  return w;
}

test("well: config sanity (seed 7901)", () => {
  assert.equal(S.firstWave, 50, "band-4 The Meridian debut (w50+)");
  assert.equal(S.lastWave, undefined, "band 4 is open-ended (no lastWave)");
  assert.equal(S.intervalMin, 18, "rearm band min");
  assert.equal(S.intervalMax, 28, "rearm band max");
  assert.equal(S.telegraph, 1.2, "1.2 s telegraph (no pull)");
  assert.equal(S.duration, 4, "4.0 s active tug");
  assert.equal(S.pullShip, 2.2, "constant tug 2.2 u/s");
  assert.equal(S.radius, 12, "pull radius");
  assert.equal(S.coreR, 3, "one-hit core radius");
  assert.equal(S.anchorMin, 6, "anchor band min");
  assert.equal(S.anchorMax, 18, "anchor band max");
  assert.equal(S.minDistFromShip, 10, "spawn re-roll distance");
  assert.equal(S.color, 0xff7a8a, "band-4 crimson-coral register");
  assert.ok(S.renderLumaGain > 0, "luma gain positive");
});

test("well: ctor draws NO rng, lazy arm (seed 7902)", () => {
  const rng = new RNG(7902);
  const s0 = rng._s;
  const f = new GravWellField(rng, CONFIG);
  assert.equal(rng._s, s0, "ctor draws nothing");
  assert.equal(f.phase, "idle");
  assert.equal(f.armed, false, "arms on the first eligible step");
});

test("well: CAUSAL - w49 world stream untouched, never armed (seed 7903)", () => {
  const a = parkedWorld(7903, 49);
  const b = parkedWorld(7903, 49);
  b.gravWell = { step: () => ({ pull: null, hit: null, events: [] }), reset: () => {} };
  for (let i = 0; i < 4000; i++) { a.step(DT, NEUTRAL); b.step(DT, NEUTRAL); } // ~66 s
  assert.equal(a.rng._s, b.rng._s, "the well decides nothing on the World's stream at w49");
  const evs = a.drainEvents();
  assert.ok(!evs.some((e) => e.type.startsWith("gravWell")), "no gravWell events below the band");
  assert.equal(a.gravWell.phase, "idle");
  assert.equal(a.gravWell.armed, false, "never armed below w50");
});

test("well: forceWell 0-draw determinism; 1 draw on the cycle-end rearm (seed 7904)", () => {
  function run() {
    const rng = new RNG(7904);
    const f = new GravWellField(rng, CONFIG);
    const s0 = rng._s;
    f.forceWell(6, 0);
    assert.equal(rng._s, s0, "forceWell draws nothing");
    const evs = [];
    let draws = 0;
    const nxt = rng.next.bind(rng);
    rng.next = () => { draws++; return nxt(); };
    for (let i = 0; i < 900; i++) for (const e of f.step(DT, CTX52).events) evs.push(e.type);
    return { evs, draws, f };
  }
  const a = run(), b = run();
  assert.deepEqual(a.evs, b.evs, "same seed + force = identical event stream");
  assert.deepEqual(b.evs, ["gravWellEnd"], "one forced active well runs to its end");
  assert.equal(a.draws, 1, "the only draw is the cycle-end rearm");
  assert.equal(a.f.phase, "idle");
});

test("well: idle -> spawn: telegraph then start then end, in-band anchor (seed 7905)", () => {
  const f = new GravWellField(new RNG(7905), CONFIG);
  let telAt = -1, telData = null, startAt = -1, endAt = -1;
  for (let i = 1; i <= 4000; i++) {
    const t = i * DT;
    for (const e of f.step(DT, CTX52).events) {
      if (e.type === "gravWellTelegraph" && telAt < 0) { telAt = t; telData = e.data; }
      if (e.type === "gravWellStart" && startAt < 0) startAt = t;
      if (e.type === "gravWellEnd" && endAt < 0) endAt = t;
    }
    if (endAt >= 0) break;
  }
  assert.ok(telAt >= 0, "a telegraph occurred");
  assert.equal(telData.in, S.telegraph, "telegraph carries the warn duration");
  const d = Math.hypot(telData.pos.x, telData.pos.y);
  assert.ok(d >= S.anchorMin - 1e-9 && d <= S.anchorMax + 1e-9, "anchor within the d band (got " + d + ")");
  assert.ok(Math.abs(startAt - (telAt + S.telegraph)) <= DT + 1e-9, "start drops telegraph s after the telegraph (+/- 1 step)");
  assert.ok(Math.abs(endAt - (startAt + S.duration)) <= DT + 1e-9, "end drops duration s after the start (+/- 1 step)");
});

test("well: spawn re-roll keeps the anchor >= minDistFromShip, deterministic (seed 7906)", () => {
  function place() {
    const f = new GravWellField(new RNG(7906), CONFIG);
    f.rearm();    // arm (this draw precedes the counter)
    f.nextIn = 0; // force the spawn on the next step
    return f;
  }
  const ctx = { wave: 52, shipPos: { x: 0, y: 0 }, shipR: 0.5 };
  const f = place();
  let draws = 0;
  const nxt = f.rng.next.bind(f.rng);
  f.rng.next = () => { draws++; return nxt(); };
  f.step(DT, ctx); // idle -> spawn
  const d = Math.hypot(f.pos.x, f.pos.y);
  assert.ok(d >= S.minDistFromShip - 1e-9, "re-rolled until >= " + S.minDistFromShip + " from the ship (got " + d + ")");
  assert.ok(d <= S.anchorMax + 1e-9, "still inside the anchor band");
  assert.equal(f.phase, "telegraph");
  const f2 = place(); f2.step(DT, ctx);
  assert.equal(f2.pos.x, f.pos.x, "same seed + ship = identical anchor x");
  assert.equal(f2.pos.y, f.pos.y, "same seed + ship = identical anchor y");
  assert.ok(draws >= 2 && draws <= 20, "spawn draws are bounded (got " + draws + ")");
});

test("well: constant tug toward the anchor within radius, none beyond (seed 7907)", () => {
  const f = new GravWellField(new RNG(7907), CONFIG);
  f.forceWell(10, 0);
  const o1 = f.step(DT, { wave: 52, shipPos: { x: 18, y: 0 }, shipR: 0.5 });
  assert.ok(o1.pull, "inside radius 12 (sd 8) -> pulled");
  assert.ok(Math.abs(o1.pull.x - -S.pullShip) < 1e-9 && Math.abs(o1.pull.y) < 1e-9, "pull = (-2.2, 0), toward the anchor");
  f.forceWell(10, 0);
  const o2 = f.step(DT, { wave: 52, shipPos: { x: 25, y: 0 }, shipR: 0.5 });
  assert.equal(o2.pull, null, "outside radius 12 (sd 15) -> no pull");
});

test("well: sd=0 -> no pull, but the core hit still fires (seed 7908)", () => {
  const f = new GravWellField(new RNG(7908), CONFIG);
  f.forceWell(0, 0);
  const o = f.step(DT, { wave: 52, shipPos: { x: 0, y: 0 }, shipR: 0.5 });
  assert.equal(o.pull, null, "sd 0 guards the pull (no division by zero)");
  assert.ok(o.hit, "core hit fires at sd 0");
  assert.equal(o.hit.x, 0);
  assert.equal(o.hit.y, 0);
});

test("well: exactly one core hit per well (seed 7909)", () => {
  const f = new GravWellField(new RNG(7909), CONFIG);
  f.forceWell(6, 0);
  const ctx = { wave: 52, shipPos: { x: 5, y: 0 }, shipR: 0.5 };
  const o1 = f.step(DT, ctx);
  assert.ok(o1.hit, "crossing the core (sd 1 < 3) hits once");
  assert.equal(o1.hit.x, 6);
  assert.equal(o1.hit.y, 0);
  const o2 = f.step(DT, ctx);
  assert.equal(o2.hit, null, "no second hit (hitDone)");
});

test("well: exactly 3 draws per cycle (rearm + anchor angle + anchor dist) (seed 7910)", () => {
  const f = new GravWellField(new RNG(7910), CONFIG);
  let draws = 0;
  const nxt = f.rng.next.bind(f.rng);
  f.rng.next = () => { draws++; return nxt(); }; // range() funnels through next: wrap ONLY next
  let firstTel = -1, prev = -1;
  for (let i = 0; i < 12000; i++) {
    for (const e of f.step(DT, CTX52).events) {
      if (e.type !== "gravWellTelegraph") continue;
      if (firstTel < 0) firstTel = draws;
      else assert.equal(draws - prev, 3, "every cycle costs exactly 3 draws (rearm + angle + dist)");
      prev = draws;
    }
    if (draws >= 9) break; // three cycles
  }
  assert.equal(firstTel, 3, "first telegraph = rearm(1) + angle(1) + dist(1)");
  assert.ok(draws - firstTel >= 6, "at least two full cycles drawn");
});

test("well: w49 stays idle, 0 events, 0 draws, never armed (seed 7911)", () => {
  const rng = new RNG(7911);
  const f = new GravWellField(rng, CONFIG);
  const s0 = rng._s;
  const evs = [];
  for (let i = 0; i < 1800; i++) for (const e of f.step(DT, { wave: 49, shipPos: { x: 999, y: 999 }, shipR: 0.5 }).events) evs.push(e.type);
  assert.equal(evs.length, 0, "no events below the band");
  assert.equal(rng._s, s0, "0 draws below the band");
  assert.equal(f.phase, "idle");
  assert.equal(f.armed, false, "never armed below w50");
});

test("well: reset re-arms with an in-band countdown (seed 7912)", () => {
  const f = new GravWellField(new RNG(7912), CONFIG);
  f.reset();
  assert.equal(f.armed, true, "reset arms immediately");
  assert.ok(f.nextIn >= S.intervalMin - 1e-9 && f.nextIn <= S.intervalMax + 1e-9, "nextIn in band (got " + f.nextIn + ")");
  assert.equal(f.phase, "idle");
});

test("well: band exit ends a live well + disarms, silent after (seed 7913)", () => {
  const f = new GravWellField(new RNG(7913), CONFIG);
  f.forceWell(6, 0); // phase active
  const ctx = { wave: 49, shipPos: { x: 999, y: 999 }, shipR: 0.5 };
  const evs = f.step(DT, ctx).events;
  assert.ok(evs.some((e) => e.type === "gravWellEnd"), "band exit emits gravWellEnd");
  assert.equal(f.phase, "idle");
  assert.equal(f.armed, false, "disarmed at the band exit");
  for (let i = 0; i < 600; i++) assert.equal(f.step(DT, ctx).events.length, 0, "silent after the exit");
});
