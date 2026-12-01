// ST-726 (E130): SKY EVENTS - ambient sky theatre: config sanity, 0 ctor
// draws, the causal world-stream test (the World's own rng is NEVER touched
// by the sky), no-RNG-in-step pure timing, exactly one [skyEvent,
// skyEventEnd] pair per forced cycle (comet + flash), exactly 4 sub-RNG
// draws per spawn cycle, first-idle band, rearm band, reset, force-hook
// determinism (0 draws), campaign NEUTRAL (seeds 7851-7862)
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../src/core/game.js";
import { SkyEventsField } from "../src/core/skyEvents.js";
import { RNG } from "../src/core/rng.js";
import { CONFIG } from "../src/core/config.js";

const NEUTRAL = { thrust: { x: 0, y: 0 }, aimPoint: null, firing: false };
const DT = 1 / 60;
const S = CONFIG.sky;
const CTX = { wave: 3, shipPos: { x: 999, y: 999 } };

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

test("sky: config sanity (seed 7851)", () => {
  assert.equal(S.cometWeight, 0.5, "half the sky is comets");
  assert.ok(S.firstMin > 0 && S.firstMax > S.firstMin, "first-idle band sane");
  assert.ok(S.rearmMin > 0 && S.rearmMax > S.rearmMin, "rearm band sane");
  assert.ok(S.rearmMin >= S.firstMin, "rearm never faster than the debut");
  assert.equal(2 * S.comet.radius, 80, "one diameter = 80 u");
  assert.ok(S.comet.height > 0, "comet flies above the arena");
  assert.ok(S.comet.durMin > 0 && S.comet.durMax > S.comet.durMin, "comet dur band sane");
  assert.equal(S.comet.color, 0xcfe4ff, "pale ice register");
  assert.ok(S.flash.radiusMin > 0 && S.flash.radiusMax > S.flash.radiusMin, "flash radius band sane");
  assert.ok(S.flash.height > 0 && S.flash.height < S.comet.height, "flash sits low on the horizon, below the comet");
  assert.ok(S.flash.dur > 0, "flash has a duration");
  assert.equal(S.flash.color, 0xffd9b0, "warm ember register");
  assert.ok(S.renderLumaGain > 0, "luma gain positive");
});

test("sky: ctor draws NO rng, sub-stream lazy (seed 7852)", () => {
  const rng = new RNG(7852);
  const s0 = rng._s;
  const f = new SkyEventsField(rng, CONFIG);
  assert.equal(rng._s, s0, "ctor draws nothing");
  assert.equal(f.subRng, null, "sub-stream arms on the first idle step");
  assert.equal(f.phase, "idle");
  assert.equal(f._armed, false);
});

test("sky: CAUSAL - the World's own rng stream is never touched (seed 7853)", () => {
  const a = parkedWorld(7853, 3);
  const b = parkedWorld(7853, 3);
  b.sky = { step: () => ({ events: [] }), reset: () => {} }; // the sky goes silent in B
  for (let i = 0; i < 4000; i++) { a.step(DT, NEUTRAL); b.step(DT, NEUTRAL); } // ~66 s of endless play
  assert.equal(a.rng._s, b.rng._s, "the sky decides nothing on the World's stream");
  const evs = a.drainEvents();
  const starts = evs.filter((e) => e.type === "skyEvent").length;
  const ends = evs.filter((e) => e.type === "skyEventEnd").length;
  assert.ok(starts >= 1, "A saw at least one sky event");
  assert.ok(ends >= 1, "A saw the matching end");
  assert.ok(ends === starts || ends === starts - 1, "at most one event still live at the window edge");
});

test("sky: forced comet - pure timing, no draws while live, one end (seed 7854)", () => {
  const rng = new RNG(7854);
  const s0 = rng._s;
  const f = new SkyEventsField(rng, CONFIG);
  f.forceComet(0.8, 3.6);
  assert.equal(rng._s, s0, "force draws nothing");
  assert.equal(f.phase, "live");
  let ends = 0, nextAtEnd = null;
  for (let i = 1; i <= 900; i++) {
    const o = f.step(DT, CTX);
    if (f.phase === "live") {
      assert.equal(f.subRng, null, "no sub-stream draw while live (i=" + i + ")");
      assert.ok(Math.abs(f.age - i * DT) < 1e-9, "age accumulates as i*DT");
    }
    for (const e of o.events) if (e.type === "skyEventEnd") { ends++; nextAtEnd = f._next; }
  }
  assert.equal(ends, 1, "exactly one skyEventEnd across the 15 s");
  assert.equal(f.phase, "idle");
  assert.equal(nextAtEnd, S.rearmMin, "the forced rearm (rearmMin) is what holds at the end moment");
  assert.equal(rng._s, s0, "the World's stream was never touched");
});

test("sky: exactly one [skyEvent, skyEventEnd] pair per forced comet (seed 7855)", () => {
  const f = new SkyEventsField(new RNG(7855), CONFIG);
  f.forceComet(1.2, 3.4);
  let starts = 0, ends = 0, startData = null;
  for (let i = 0; i < 1200; i++) {
    const o = f.step(DT, CTX);
    for (const e of o.events) {
      if (e.type === "skyEvent") { starts++; startData = e.data; }
      if (e.type === "skyEventEnd") ends++;
    }
  }
  assert.equal(starts, 1, "one skyEvent");
  assert.equal(ends, 1, "one skyEventEnd");
  assert.equal(startData.type, "comet");
  assert.equal(startData.angle, 1.2);
  assert.equal(startData.dur, 3.4);
  assert.ok(startData.dur >= S.comet.durMin && startData.dur <= S.comet.durMax, "dur in band");
});

test("sky: forced flash lifecycle - pair, dur 2.5, radius passthrough (seed 7856)", () => {
  const f = new SkyEventsField(new RNG(7856), CONFIG);
  f.forceFlash(2.1, 38);
  let starts = 0, ends = 0, startData = null, nextAtEnd = null;
  for (let i = 0; i < 600; i++) {
    const o = f.step(DT, CTX);
    for (const e of o.events) {
      if (e.type === "skyEvent") { starts++; startData = e.data; }
      if (e.type === "skyEventEnd") { ends++; nextAtEnd = f._next; }
    }
  }
  assert.equal(starts, 1);
  assert.equal(ends, 1);
  assert.equal(startData.type, "flash");
  assert.equal(startData.angle, 2.1);
  assert.equal(startData.dur, S.flash.dur, "flash duration is the frozen 2.5 s");
  assert.equal(startData.radius, 38, "radius passthrough");
  assert.equal(nextAtEnd, S.rearmMin, "rearm is the forced rearmMin (in band)");
});

test("sky: exactly 4 sub-RNG draws per spawn cycle (seed 7857)", () => {
  const f = new SkyEventsField(new RNG(7857), CONFIG);
  f.step(DT, CTX); // arms the sub-stream (1 draw, outside the wrap)
  assert.ok(f.subRng, "sub-stream armed");
  let draws = 0;
  const onNext = f.subRng.next.bind(f.subRng);
  f.subRng.next = () => { draws++; return onNext(); }; // range() funnels through next: wrap ONLY next
  let firstSpawn = -1, secondSpawn = -1;
  for (let i = 0; i < 300 * 60 && secondSpawn < 0; i++) {
    const o = f.step(DT, CTX);
    for (const e of o.events) {
      if (e.type !== "skyEvent") continue;
      if (firstSpawn < 0) firstSpawn = draws;
      else { secondSpawn = draws; break; }
    }
    if (secondSpawn >= 0) break;
  }
  assert.ok(firstSpawn >= 0 && secondSpawn >= 0, "two spawns observed");
  assert.equal(firstSpawn, 4, "the first wrapped spawn is exactly 4 draws (type/angle/param2/rearm)");
  assert.equal(secondSpawn - firstSpawn, 4, "every cycle costs exactly 4 draws");
});

test("sky: first-idle band - no event before 14 s, one by 22 s (seed 7858)", () => {
  const f = new SkyEventsField(new RNG(7858), CONFIG);
  const d2 = 0.5;
  let firstAt = -1;
  for (let i = 1; i <= 60 && firstAt < 0; i++) {
    if (f.step(d2, CTX).events.some((e) => e.type === "skyEvent")) firstAt = i * d2;
  }
  assert.ok(firstAt >= S.firstMin, "nothing before " + S.firstMin + " s (got " + firstAt + ")");
  assert.ok(firstAt <= S.firstMax + d2, "something by " + (S.firstMax + d2) + " s (got " + firstAt + ")");
});

test("sky: rearm band - after a forced comet, the next one is 24-44 s out (seed 7859)", () => {
  const f = new SkyEventsField(new RNG(7859), CONFIG);
  f.forceComet(0.5, 3.2);
  const d2 = 0.5;
  let endAt = -1, nextAt = -1;
  for (let i = 1; i <= 140 && nextAt < 0; i++) {
    const o = f.step(d2, CTX);
    for (const e of o.events) {
      if (e.type === "skyEventEnd" && endAt < 0) endAt = i * d2;
      if (e.type === "skyEvent" && i > 1) nextAt = i * d2;
    }
  }
  assert.ok(endAt > 0 && nextAt > 0, "end + next both observed");
  const gap = nextAt - endAt;
  assert.ok(gap >= S.rearmMin, "rearm >= " + S.rearmMin + " s (got " + gap + ")");
  assert.ok(gap <= S.rearmMax + d2, "rearm <= " + (S.rearmMax + d2) + " s (got " + gap + ")");
});

test("sky: reset - nulls the sub-stream, no draws, re-arms next step (seed 7860)", () => {
  const rng = new RNG(7860);
  const f = new SkyEventsField(rng, CONFIG);
  f.forceComet(0.4, 3.3);
  for (let i = 0; i < 400; i++) f.step(DT, CTX); // end + idle steps (sub-stream armed, drew)
  assert.ok(f.subRng, "sub-stream was armed");
  assert.equal(f._armed, true);
  const rs = rng._s;
  f.reset();
  assert.equal(f.subRng, null, "sub-stream nulled");
  assert.equal(f.phase, "idle");
  assert.equal(f._armed, false, "will re-arm from the first band");
  assert.equal(rng._s, rs, "reset itself draws nothing");
  f.step(DT, CTX);
  assert.ok(f.subRng, "re-armed on the next step");
  assert.equal(f._armed, true);
});

test("sky: force hooks are deterministic and draw 0 (seed 7861)", () => {
  const FRESH_SUB = (new RNG((7861 ^ 0x5a5031e0) >>> 0))._s;
  function runForce() {
    const f = new SkyEventsField(new RNG(7861), CONFIG);
    const evs = [];
    f.forceComet(0.9, 3.7);
    for (let i = 0; i < 600; i++) for (const e of f.step(DT, CTX).events) evs.push(e);
    return { evs, f };
  }
  const a = runForce(), b = runForce();
  assert.deepEqual(a.evs, b.evs, "same seed + force = identical event stream");
  assert.equal(a.f.rng._s, new RNG(7861)._s, "the main stream is untouched");
  assert.equal(a.f.subRng ? a.f.subRng._s : FRESH_SUB, FRESH_SUB, "the sub-stream never drew");
  assert.equal(b.f.subRng ? b.f.subRng._s : FRESH_SUB, FRESH_SUB, "same for B");
});

test("sky: endless-only - campaign world stays NEUTRAL (seed 7862)", () => {
  const w = new World(new RNG(7862));
  w.begin("campaign");
  w.waves.wave = 12;
  for (let i = 0; i < 20 * 60; i++) w.step(DT, NEUTRAL);
  const evs = w.drainEvents();
  assert.ok(!evs.some((e) => e.type === "skyEvent" || e.type === "skyEventEnd"), "no sky events in campaign");
  assert.equal(w.sky.phase, "idle");
  assert.equal(w.sky.subRng, null, "never armed in campaign (no rearm draw)");
});
