// ST-730 (E134): SHARD SPIRES - config sanity, 0 ctor draws + lazy arm,
// CAUSAL w12/w20 A/B (4000 steps, rng stream untouched, never armed),
// forceActive 0-draw determinism (1 draw on the cycle-end rearm), idle ->
// spawn telegraph/start/end timing + in-band anchor + count 3-5, spawn
// re-roll keeps the anchor >= minDistFromShip + deterministic, telegraph
// NO damage, one slab hit per event (knock from the nearest slab),
// 10-14 draws/cycle, w12 silent, reset re-arms in-band, band exit (w20)
// ends a live event + disarms (seeds 7951-7964)
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../src/core/game.js";
import { SpiresField } from "../src/core/shardSpires.js";
import { RNG } from "../src/core/rng.js";
import { CONFIG } from "../src/core/config.js";

const NEUTRAL = { thrust: { x: 0, y: 0 }, aimPoint: null, firing: false };
const DT = 1 / 60;
const S = CONFIG.spires;
const CTX15 = { wave: 15, shipPos: { x: 999, y: 999 }, shipR: 0.5 };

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

test("spires: config sanity (seed 7951)", () => {
  assert.equal(S.firstWave, 13, "band-0 Nebula Drift debut (w13)");
  assert.equal(S.lastWave, 19, "band-0 is a closed band (w13-19)");
  assert.equal(S.intervalMin, 14, "rearm band min");
  assert.equal(S.intervalMax, 22, "rearm band max");
  assert.equal(S.telegraph, 1.2, "1.2 s telegraph (no damage)");
  assert.equal(S.duration, 3.5, "3.5 s active slabs");
  assert.equal(S.countMin, 3, "slab count min");
  assert.equal(S.countMax, 5, "slab count max");
  assert.equal(S.spreadR, 2.6, "slab spread radius around the anchor");
  assert.equal(S.slabR, 0.9, "one-hit slab radius");
  assert.equal(S.height, 6, "slab height");
  assert.equal(S.anchorMin, 6, "anchor band min");
  assert.equal(S.anchorMax, 16, "anchor band max");
  assert.equal(S.minDistFromShip, 8, "spawn re-roll distance");
  assert.equal(S.color, 0x2ad4c8, "band-0 teal crystal register");
  assert.ok(S.renderLumaGain > 0, "luma gain positive");
});

test("spires: ctor draws NO rng, lazy arm (seed 7952)", () => {
  const rng = new RNG(7952);
  const s0 = rng._s;
  const f = new SpiresField(rng, CONFIG);
  assert.equal(rng._s, s0, "ctor draws nothing");
  assert.equal(f.phase, "idle");
  assert.equal(f.armed, false, "arms on the first eligible step");
});

test("spires: CAUSAL - w12 and w20 world streams untouched, never armed (seed 7953)", () => {
  for (const wave of [12, 20]) {
    const a = parkedWorld(7953, wave);
    const b = parkedWorld(7953, wave);
    b.spires = { step: () => ({ hit: null, events: [] }), reset: () => {} };
    for (let i = 0; i < 4000; i++) { a.step(DT, NEUTRAL); b.step(DT, NEUTRAL); } // ~66 s
    assert.equal(a.rng._s, b.rng._s, "the spires decide nothing on the World's stream at w" + wave);
    const evs = a.drainEvents();
    assert.ok(!evs.some((e) => e.type.startsWith("spires")), "no spires events at w" + wave);
    assert.equal(a.spires.phase, "idle");
    assert.equal(a.spires.armed, false, "never armed at w" + wave);
  }
});

test("spires: forceActive 0-draw determinism; 1 draw on the cycle-end rearm (seed 7954)", () => {
  function run() {
    const rng = new RNG(7954);
    const f = new SpiresField(rng, CONFIG);
    const s0 = rng._s;
    f.forceActive(6, 0, 4);
    assert.equal(rng._s, s0, "forceActive draws nothing");
    const evs = [];
    let draws = 0;
    const nxt = rng.next.bind(rng);
    rng.next = () => { draws++; return nxt(); };
    for (let i = 0; i < 300; i++) for (const e of f.step(DT, CTX15).events) evs.push(e.type);
    return { evs, draws, f };
  }
  const a = run(), b = run();
  assert.deepEqual(a.evs, b.evs, "same seed + force = identical event stream");
  assert.deepEqual(b.evs, ["spiresEnd"], "one forced active event runs to its end");
  assert.equal(a.draws, 1, "the only draw is the cycle-end rearm");
  assert.equal(a.f.phase, "idle");
});

test("spires: idle -> spawn: telegraph then start then end, in-band anchor, count 3-5 (seed 7955)", () => {
  const f = new SpiresField(new RNG(7955), CONFIG);
  let telAt = -1, telData = null, startAt = -1, endAt = -1, startSlabs = null;
  for (let i = 1; i <= 4000; i++) {
    const t = i * DT;
    for (const e of f.step(DT, CTX15).events) {
      if (e.type === "spiresTelegraph" && telAt < 0) { telAt = t; telData = e.data; }
      if (e.type === "spiresStart" && startAt < 0) { startAt = t; startSlabs = e.data.slabs.length; }
      if (e.type === "spiresEnd" && endAt < 0) endAt = t;
    }
    if (endAt >= 0) break;
  }
  assert.ok(telAt >= 0, "a telegraph occurred");
  assert.equal(telData.in, S.telegraph, "telegraph carries the warn duration");
  assert.ok(telData.count >= S.countMin && telData.count <= S.countMax, "count in 3-5 (got " + telData.count + ")");
  const d = Math.hypot(telData.anchor.x, telData.anchor.y);
  assert.ok(d >= S.anchorMin - 1e-9 && d <= S.anchorMax + 1e-9, "anchor within the d band (got " + d + ")");
  assert.equal(startSlabs, telData.count, "start carries the rolled slab count");
  assert.ok(Math.abs(startAt - (telAt + S.telegraph)) <= DT + 1e-9, "start drops telegraph s after the telegraph (+/- 1 step)");
  assert.ok(Math.abs(endAt - (startAt + S.duration)) <= DT + 1e-9, "end drops duration s after the start (+/- 1 step)");
});

test("spires: spawn re-roll keeps the anchor >= minDistFromShip, deterministic (seed 7956)", () => {
  function place() {
    const f = new SpiresField(new RNG(7956), CONFIG);
    f.rearm();    // arm (this draw precedes the counter)
    f.nextIn = 0; // force the spawn on the next step
    return f;
  }
  const ctx = { wave: 15, shipPos: { x: 0, y: 0 }, shipR: 0.5 };
  const f = place();
  let draws = 0;
  const nxt = f.rng.next.bind(f.rng);
  f.rng.next = () => { draws++; return nxt(); };
  f.step(DT, ctx); // idle -> spawn
  const d = Math.hypot(f.anchor.x, f.anchor.y);
  assert.ok(d >= S.minDistFromShip - 1e-9, "re-rolled until >= " + S.minDistFromShip + " from the ship (got " + d + ")");
  assert.ok(d <= S.anchorMax + 1e-9, "still inside the anchor band");
  assert.equal(f.phase, "telegraph");
  const f2 = place(); f2.step(DT, ctx);
  assert.equal(f2.anchor.x, f.anchor.x, "same seed + ship = identical anchor x");
  assert.equal(f2.anchor.y, f.anchor.y, "same seed + ship = identical anchor y");
  assert.ok(draws >= 4 && draws <= 22, "spawn draws are bounded (got " + draws + ")");
});

test("spires: telegraph is NO damage even with the ship on a slab (seed 7957)", () => {
  const f = new SpiresField(new RNG(7957), CONFIG);
  f.rearm(); f.nextIn = 0;
  const o1 = f.step(DT, CTX15);
  assert.ok(o1.events.some((e) => e.type === "spiresTelegraph"), "spawned into telegraph");
  const slab = f.slabs[0];
  const ctx = { wave: 15, shipPos: { x: slab.x, y: slab.y }, shipR: 0.5 };
  let hit = null;
  for (let i = 0; i < 72; i++) { const o = f.step(DT, ctx); if (o.hit) hit = o.hit; } // 1.2 s of telegraph
  assert.equal(hit, null, "no hit during the 1.2 s telegraph");
  assert.equal(f.phase, "active", "the telegraph expires into active");
});

test("spires: exactly one slab hit per event, from the nearest slab (seed 7958)", () => {
  const f = new SpiresField(new RNG(7958), CONFIG);
  f.forceActive(10, 0, 4); // slabs at (10,-2.6) (12.6,0) (10,2.6) (7.4,0)
  const ctx = { wave: 15, shipPos: { x: 11.9, y: 0 }, shipR: 0.5 };
  const o1 = f.step(DT, ctx);
  assert.ok(o1.hit, "touching a slab (d 0.7 < 0.9+0.5) hits once");
  assert.equal(o1.hit.x, 12.6, "the hit point is the nearest slab");
  assert.equal(o1.hit.y, 0, "the hit point is the nearest slab");
  const o2 = f.step(DT, ctx);
  assert.equal(o2.hit, null, "no second hit (hitDone)");
});

test("spires: count 3-5 + slabs within spreadR of the anchor (seeds 7959-7960)", () => {
  for (const seed of [7959, 7960]) {
    const f = new SpiresField(new RNG(seed), CONFIG);
    f.rearm(); f.nextIn = 0;
    const o = f.step(DT, CTX15);
    const tel = o.events.find((e) => e.type === "spiresTelegraph");
    assert.ok(tel, "telegraph on the first in-band step");
    assert.ok(tel.data.count >= S.countMin && tel.data.count <= S.countMax, "count in band (got " + tel.data.count + ")");
    assert.equal(f.slabs.length, tel.data.count, "slab list matches the rolled count");
    const d = Math.hypot(f.anchor.x, f.anchor.y);
    assert.ok(d >= S.anchorMin - 1e-9 && d <= S.anchorMax + 1e-9, "anchor in the d band (got " + d + ")");
    for (const s of f.slabs) {
      const ds = Math.hypot(s.x - f.anchor.x, s.y - f.anchor.y);
      assert.ok(ds <= S.spreadR + 1e-9, "slab within spreadR of the anchor (got " + ds + ")");
    }
  }
});

test("spires: 10-14 draws per cycle (rearm 1 + anchor 2 + count 1 + 2 per slab) (seed 7961)", () => {
  const f = new SpiresField(new RNG(7961), CONFIG);
  let draws = 0;
  const nxt = f.rng.next.bind(f.rng);
  f.rng.next = () => { draws++; return nxt(); }; // range() funnels through next: wrap ONLY next
  const telAt = [];
  for (let i = 0; i < 12000; i++) {
    for (const e of f.step(DT, CTX15).events) if (e.type === "spiresTelegraph") telAt.push(draws);
    if (telAt.length >= 4) break;
  }
  assert.ok(telAt.length >= 4, "at least four cycles");
  assert.ok(telAt[0] >= 10 && telAt[0] <= 14, "first telegraph costs 10-14 draws (got " + telAt[0] + ")");
  for (let i = 1; i < telAt.length; i++) {
    const d = telAt[i] - telAt[i - 1];
    assert.ok(d >= 10 && d <= 14 && d % 2 === 0, "every cycle costs 10/12/14 draws (got " + d + ")");
  }
});

test("spires: w12 stays idle, 0 events, 0 draws, never armed (seed 7962)", () => {
  const rng = new RNG(7962);
  const f = new SpiresField(rng, CONFIG);
  const s0 = rng._s;
  const evs = [];
  for (let i = 0; i < 1800; i++) for (const e of f.step(DT, { wave: 12, shipPos: { x: 999, y: 999 }, shipR: 0.5 }).events) evs.push(e.type);
  assert.equal(evs.length, 0, "no events below the band");
  assert.equal(rng._s, s0, "0 draws below the band");
  assert.equal(f.phase, "idle");
  assert.equal(f.armed, false, "never armed below w13");
});

test("spires: reset re-arms with an in-band countdown (seed 7963)", () => {
  const f = new SpiresField(new RNG(7963), CONFIG);
  f.reset();
  assert.equal(f.armed, true, "reset arms immediately");
  assert.ok(f.nextIn >= S.intervalMin - 1e-9 && f.nextIn <= S.intervalMax + 1e-9, "nextIn in band (got " + f.nextIn + ")");
  assert.equal(f.phase, "idle");
});

test("spires: band exit (w20) ends a live event + disarms, silent after (seed 7964)", () => {
  const f = new SpiresField(new RNG(7964), CONFIG);
  f.forceActive(6, 0, 4); // phase active
  const ctx = { wave: 20, shipPos: { x: 999, y: 999 }, shipR: 0.5 };
  const evs = f.step(DT, ctx).events;
  assert.ok(evs.some((e) => e.type === "spiresEnd"), "band exit emits spiresEnd");
  assert.equal(f.phase, "idle");
  assert.equal(f.armed, false, "disarmed at the band exit");
  assert.equal(f.slabs.length, 0, "slabs cleared");
  for (let i = 0; i < 600; i++) assert.equal(f.step(DT, ctx).events.length, 0, "silent after the exit");
});
