// ST-727 (E131): DEBRIS TIDE - config sanity, 0 ctor draws + lazy arm,
// CAUSAL w19 A/B (4000 steps, rng stream untouched, never armed),
// forceTide 0-draw determinism, arm -> tideSurge exactly arm s later + line
// geometry (5 rocks, gap 3, |E| = 30, axis-aligned), exactly one
// [arm, surge, end] per cycle over 3 cycles + rearm band 18-26, exactly 3
// draws/cycle, no-RNG-in-step + pure path identity, band gate w19 silent /
// w20 active, w28 live-surge clear, contact one-hit-per-surge, hitRock hp 4
// + bullet radius + dead unhittable, campaign neutral (seeds 7871-7883)
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../src/core/game.js";
import { TideField } from "../src/core/debrisTide.js";
import { RNG } from "../src/core/rng.js";
import { CONFIG } from "../src/core/config.js";

const NEUTRAL = { thrust: { x: 0, y: 0 }, aimPoint: null, firing: false };
const DT = 1 / 60;
const S = CONFIG.debrisTide;
const CTX20 = { wave: 22, shipPos: { x: 999, y: 999 }, shipR: 0.5 };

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

test("tide: config sanity (seed 7871)", () => {
  assert.equal(S.firstWave, 20, "band-1 debut");
  assert.equal(S.lastWave, 27, "band-1 end (w28+ = The Hollow)");
  assert.ok(S.idleMin > 0 && S.idleMax > S.idleMin, "idle band sane");
  assert.equal(S.arm, 1.5, "telegraph is 1.5 s");
  assert.equal(S.count, 5, "a line of 5");
  assert.equal(S.gap, 3, "gap 3 u");
  assert.equal(S.speed, 9, "9 u/s crossing");
  assert.equal(S.hp, 4, "hp 4 (cannon 1 dmg -> 4 hits)");
  assert.equal(S.r, 1.1, "rock radius 1.1");
  assert.ok(S.offsetMax > 0, "signed offset band");
  assert.equal(S.color, 0xd8a878, "band-1 warm register");
  assert.ok(S.renderLumaGain > 0, "luma gain positive");
});

test("tide: ctor draws NO rng, lazy arm (seed 7872)", () => {
  const rng = new RNG(7872);
  const s0 = rng._s;
  const f = new TideField(rng, CONFIG);
  assert.equal(rng._s, s0, "ctor draws nothing");
  assert.equal(f.phase, "idle");
  assert.equal(f.armed, false, "arms on the first eligible step");
});

test("tide: CAUSAL - w19 world stream untouched, never armed (seed 7873)", () => {
  const a = parkedWorld(7873, 19);
  const b = parkedWorld(7873, 19);
  b.tide = { step: () => ({ hit: null, events: [] }), reset: () => {} };
  for (let i = 0; i < 4000; i++) { a.step(DT, NEUTRAL); b.step(DT, NEUTRAL); } // ~66 s
  assert.equal(a.rng._s, b.rng._s, "the tide decides nothing on the World's stream at w19");
  const evs = a.drainEvents();
  assert.ok(!evs.some((e) => e.type.startsWith("tide")), "no tide events below the band");
  assert.equal(a.tide.phase, "idle");
  assert.equal(a.tide.armed, false, "never armed below w20");
});

test("tide: forceTide 0-draw determinism; 1 draw on cycle-end rearm (seed 7874)", () => {
  function run() {
    const rng = new RNG(7874);
    const f = new TideField(rng, CONFIG);
    const s0 = rng._s;
    f.forceTide(0.9, 2.0);
    assert.equal(rng._s, s0, "forceTide draws nothing");
    const evs = [];
    let draws = 0;
    const nxt = rng.next.bind(rng);
    rng.next = () => { draws++; return nxt(); };
    for (let i = 0; i < 900; i++) for (const e of f.step(DT, CTX20).events) evs.push(e.type);
    return { evs, draws, f };
  }
  const a = run(), b = run();
  assert.deepEqual(a.evs, b.evs, "same seed + force = identical event stream");
  assert.deepEqual(b.evs, ["tideArm", "tideSurge", "tideEnd"], "one full forced cycle");
  assert.equal(a.draws, 1, "the only draw is the cycle-end rearm");
  assert.equal(a.f.phase, "idle");
});

test("tide: arm -> tideSurge exactly arm s later + line geometry (seed 7875)", () => {
  const f = new TideField(new RNG(7875), CONFIG);
  const A = 0.7, OFF = 2.5;
  f.forceTide(A, OFF);
  let armAt = -1, surgeAt = -1, surgeData = null;
  for (let i = 1; i <= 300; i++) {
    for (const e of f.step(DT, CTX20).events) {
      if (e.type === "tideArm" && armAt < 0) armAt = i * DT;
      if (e.type === "tideSurge") { surgeAt = i * DT; surgeData = e.data; }
    }
  }
  assert.equal(armAt, DT, "tideArm on the first step");
  assert.ok(Math.abs(surgeAt - S.arm) <= DT, "surge drops exactly arm s after the arm (got " + surgeAt + ")");
  const d = { x: Math.cos(A), y: Math.sin(A) };
  const R = surgeData.rocks;
  assert.equal(R.length, 5, "5 rocks");
  assert.equal(surgeData.dir.x, d.x, "dir = (cos a, sin a)");
  assert.equal(surgeData.speed, S.speed);
  assert.ok(Math.abs(Math.hypot(R[0].x, R[0].y) - 30) < 1e-9, "head entry on the r 30 circle");
  for (let i = 0; i < 4; i++) {
    const dx = R[i].x - R[i + 1].x, dy = R[i].y - R[i + 1].y;
    assert.ok(Math.abs(Math.hypot(dx, dy) - S.gap) < 1e-9, "gap " + S.gap + " u (i=" + i + ")");
    assert.ok(Math.abs(dx / S.gap - d.x) < 1e-9 && Math.abs(dy / S.gap - d.y) < 1e-9, "axis-aligned (i=" + i + ")");
  }
});

test("tide: exactly one [arm, surge, end] per cycle; rearm band 18-26 (seed 7876)", () => {
  const f = new TideField(new RNG(7876), CONFIG);
  const armsT = [], endsT = [];
  let surges = 0;
  for (let i = 1; i <= 12000 && endsT.length < 3; i++) {
    const t = i * DT;
    for (const e of f.step(DT, CTX20).events) {
      if (e.type === "tideArm") armsT.push(t);
      if (e.type === "tideSurge") surges++;
      if (e.type === "tideEnd") endsT.push(t);
    }
  }
  assert.equal(armsT.length, 3, "three arms observed");
  assert.equal(surges, 3, "one surge per cycle");
  assert.equal(endsT.length, 3, "one end per cycle");
  for (let k = 1; k < armsT.length; k++) {
    const gap = armsT[k] - endsT[k - 1];
    assert.ok(gap >= S.idleMin - DT, "rearm >= " + S.idleMin + " s (got " + gap + ")");
    assert.ok(gap <= S.idleMax + DT, "rearm <= " + S.idleMax + " s (got " + gap + ")");
  }
});

test("tide: exactly 3 draws per cycle (seed 7877)", () => {
  const f = new TideField(new RNG(7877), CONFIG);
  let draws = 0;
  const nxt = f.rng.next.bind(f.rng);
  f.rng.next = () => { draws++; return nxt(); }; // range() funnels through next: wrap ONLY next
  let firstArm = -1, prev = -1;
  for (let i = 0; i < 12000; i++) {
    const before = draws;
    for (const e of f.step(DT, CTX20).events) {
      if (e.type !== "tideArm") continue;
      if (firstArm < 0) firstArm = draws;
      else assert.equal(draws - prev, 3, "every cycle costs exactly 3 draws (rearm + axis + offset)");
      prev = draws;
    }
    if (draws - firstArm >= 3 * 3) break; // three cycles
  }
  assert.equal(firstArm, 3, "first arm = rearm(1) + axis(1) + offset(1)");
  assert.ok(draws - firstArm >= 6, "at least two full cycles drawn");
});

test("tide: no RNG in step + pure path identity (seed 7878)", () => {
  const f = new TideField(new RNG(7878), CONFIG);
  f.forceTide(2.2, -4.0);
  let sSurge = null, sEnd = null;
  for (let i = 0; i < 900; i++) {
    const sBefore = f.rng._s;
    const o = f.step(DT, CTX20);
    if (f.phase === "surge") {
      if (sSurge === null) sSurge = f.rng._s;
      const t = S.speed * f.age;
      for (const rk of f.rocks) {
        const px = rk.entry.x + f.dir.x * t, py = rk.entry.y + f.dir.y * t;
        assert.ok(Math.abs(rk.pos.x - px) < 1e-9 && Math.abs(rk.pos.y - py) < 1e-9,
          "pure path identity (rock " + rk.i + ")");
      }
    }
    for (const e of o.events) if (e.type === "tideEnd") sEnd = sBefore;
    if (sEnd !== null) break;
  }
  assert.ok(sSurge !== null, "surge observed");
  assert.equal(sEnd, sSurge, "the whole surge drew nothing (rearm happens WITH the end)");
});

test("tide: band gate - w19 silent, w20 active (seed 7879)", () => {
  const f = new TideField(new RNG(7879), CONFIG);
  for (let i = 0; i < 60 * 60; i++) f.step(DT, { wave: 19, shipPos: { x: 999, y: 999 }, shipR: 0.5 });
  assert.equal(f.phase, "idle");
  assert.equal(f.armed, false, "w19: 60 s, never armed");
  const f2 = new TideField(new RNG(7879), CONFIG);
  let arm = -1;
  for (let i = 1; i <= 60 * 60 && arm < 0; i++) {
    for (const e of f2.step(DT, { wave: 20, shipPos: { x: 999, y: 999 }, shipR: 0.5 }).events)
      if (e.type === "tideArm") arm = i * DT;
  }
  assert.ok(arm >= S.idleMin, "w20: armed in band (got " + arm + ")");
});

test("tide: w28 live-surge clear - tideEnd + idle + disarmed, silent after (seed 7880)", () => {
  const f = new TideField(new RNG(7880), CONFIG);
  f.forceTide(0.3, 1.0);
  const ctx27 = { wave: 27, shipPos: { x: 999, y: 999 }, shipR: 0.5 };
  let surging = false;
  for (let i = 0; i < 200 && !surging; i++) {
    for (const e of f.step(DT, ctx27).events) if (e.type === "tideSurge") surging = true;
  }
  assert.ok(surging, "surge live at w27");
  const evs = f.step(DT, { wave: 28, shipPos: { x: 999, y: 999 }, shipR: 0.5 }).events;
  assert.ok(evs.some((e) => e.type === "tideEnd"), "band exit emits tideEnd");
  assert.equal(f.phase, "idle");
  assert.equal(f.armed, false, "disarmed at the band exit");
  assert.equal(f.rocks.length, 0, "rocks cleared");
  for (let i = 0; i < 30 * 60; i++) assert.ok(f.step(DT, { wave: 28, shipPos: { x: 999, y: 999 }, shipR: 0.5 }).events.length === 0, "silent after the exit");
});

test("tide: contact = one hit per surge, rock destroyed, no 2nd hit (seed 7881)", () => {
  const f = new TideField(new RNG(7881), CONFIG);
  f.forceTide(0, 0); // head enters at E = (-30, 0), line through the origin
  const ship = { x: 10, y: 0 };
  let hits = 0, dead = [], endAt = -1;
  for (let i = 0; i < 900; i++) {
    const o = f.step(DT, { wave: 22, shipPos: ship, shipR: 0.5 });
    if (o.hit) hits++;
    for (const e of o.events) {
      if (e.type === "tideRockDead") dead.push(e.data.i);
      if (e.type === "tideEnd") endAt = i;
    }
  }
  assert.equal(hits, 1, "exactly one ship hit across the whole surge");
  assert.deepEqual(dead, [0], "the head rock (i=0) was the one destroyed");
  assert.ok(endAt >= 0, "surge completed");
});

test("tide: hitRock hp 4, bullet radius honored, dead unhittable (seed 7882)", () => {
  const f = new TideField(new RNG(7882), CONFIG);
  f.forceTide(0.4, 0);
  for (let i = 0; i < 120 && f.phase !== "surge"; i++) f.step(DT, CTX20); // ride the arm (fp boundary: step 91)
  assert.equal(f.phase, "surge", "surge is live (age 0)");
  const e0 = f.rocks[0].entry;
  const r1 = f.hitRock(e0.x + 0.1, e0.y, 0.2, 1);
  assert.ok(r1, "bullet inside r + br hits");
  assert.equal(r1.i, 0);
  assert.equal(r1.destroyed, false, "hp 4 -> 3, not destroyed");
  assert.ok(f.hitRock(e0.x + 1.5, e0.y, 0.2, 1) === null, "1.5 > r + br(1.3): missed");
  assert.ok(f.hitRock(e0.x + 0.1, e0.y, 0.2, 1), "hit 2");
  assert.ok(f.hitRock(e0.x + 0.1, e0.y, 0.2, 1), "hit 3");
  const r4 = f.hitRock(e0.x + 0.1, e0.y, 0.2, 1);
  assert.equal(r4.destroyed, true, "4th hit destroys");
  assert.ok(f.hitRock(e0.x + 0.1, e0.y, 0.2, 1) === null, "dead rock is unhittable");
});

test("tide: campaign world stays NEUTRAL (seed 7883)", () => {
  const w = new World(new RNG(7883));
  w.begin("campaign");
  w.waves.wave = 22;
  for (let i = 0; i < 20 * 60; i++) w.step(DT, NEUTRAL);
  const evs = w.drainEvents();
  assert.ok(!evs.some((e) => e.type.startsWith("tide")), "no tide events in campaign");
  assert.equal(w.tide.phase, "idle");
  assert.equal(w.tide.armed, false, "never armed in campaign (0 draws)");
});
