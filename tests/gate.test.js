// ST-711 (E123): DEBRIS GATE - static-gap damage ring w28+: config sanity,
// no-arm below firstWave, phase cycle order, 26 deterministic colliders,
// gap chord, exactly-one-hit, rearm band, reset, forceAt determinism,
// solid-hold band, full-world life cost + invuln soak (seeds 7591+)
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../src/core/game.js";
import { GateField, gateColliders } from "../src/core/gate.js";
import { RNG } from "../src/core/rng.js";
import { CONFIG } from "../src/core/config.js";

const TAU = Math.PI * 2;
const NEUTRAL = { thrust: { x: 0, y: 0 }, aimPoint: null, firing: false };
const DT = 1 / 60;
const G = CONFIG.gate;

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

function angDist(a) { // wrapped angular distance from the gap center
  const d = ((a % TAU) + TAU) % TAU;
  return Math.min(d, TAU - d);
}

test("gate: config sanity (seed 7591)", () => {
  assert.equal(G.firstWave, 28, "w28 debut (The Hollow)");
  assert.equal(G.firstWave % CONFIG.boss.everyWave, 3, "non-boss debut");
  assert.ok(G.intervalMin > 0 && G.intervalMax > G.intervalMin, "interval band sane");
  assert.ok(G.telegraph > 0, "telegraph positive");
  assert.ok(G.lifetimeMax > G.lifetimeMin > 0, "lifetime band sane");
  assert.ok(G.ringRadius > G.colliderR, "ring wider than its segments");
  assert.ok(G.gapHalf > 0 && 2 * G.gapHalf < TAU, "gap arc sane");
  assert.ok(G.stepFactor <= 1, "coverage factor sane");
  assert.equal(G.maxConcurrent, 1, "one gate at a time");
  // gap chord: 2 * 14 * sin(0.4) = 11.0 u
  assert.ok(Math.abs(2 * G.ringRadius * Math.sin(G.gapHalf) - 10.9037) < 0.001, "gap chord 2*14*sin(0.4) = 10.90 u (~11.0 spec)");
});

test("gate: ctor + below-gate steps draw NO rng (seed 7592)", () => {
  const rng = new RNG(7592);
  const s0 = rng._s;
  const f = new GateField(rng, CONFIG);
  assert.equal(rng._s, s0, "ctor draws nothing");
  for (let i = 0; i < 100 * 60; i++) f.step(DT, { wave: G.firstWave - 1, shipPos: { x: 0, y: 0 } });
  assert.equal(rng._s, s0, "w27 steps stay on the idle no-draw path");
  assert.equal(f.phase, "idle");
  assert.equal(f.gates, 0);
  assert.equal(f.colliders.length, 0);
});

test("gate: telegraph -> solid -> fade -> end order, rearm in-band (seed 7593)", () => {
  const f = new GateField(new RNG(7593), CONFIG);
  const ctx = { wave: 40, shipPos: { x: 0, y: 0 } };
  f.forceAt(0.7);
  const seen = [];
  let rearmRoll = null;
  for (let i = 0; i < 40 * 60; i++) {
    const out = f.step(DT, ctx);
    for (const e of out.events) {
      seen.push(e.type);
      if (e.type === "gateEnd") rearmRoll = f.nextIn;
    }
  }
  assert.deepEqual(seen, ["gateTelegraph", "gateSolid", "gateFade", "gateEnd"], "phase order");
  assert.equal(f.phase, "idle");
  assert.equal(f.colliders.length, 0, "colliders cleared after end");
  assert.ok(rearmRoll !== null, "rearm happened");
  assert.ok(rearmRoll >= G.intervalMin - 1e-9 && rearmRoll <= G.intervalMax + 1e-9, "re-armed in-band");
});

test("gate: 26 deterministic colliders, all on r 14, none inside the gap (seed 7594)", () => {
  const f = new GateField(new RNG(7594), CONFIG);
  f.forceAt(1.1);
  const cols = f.colliders;
  assert.equal(cols.length, 26, "n = ceil((2PI - 0.8) / (2*1.6*0.95/14)) = 26");
  for (const c of cols) {
    assert.ok(Math.abs(Math.hypot(c.x, c.y) - G.ringRadius) < 1e-9, "on the ring");
    const a = Math.atan2(c.y, c.x);
    assert.ok(angDist(a - 1.1) > G.gapHalf - 1e-9, "outside the gap arc");
  }
  // pure: same layout from a fresh field, no rng involved
  assert.deepEqual(gateColliders(1.1, CONFIG), gateColliders(1.1, CONFIG), "pure + deterministic");
});

test("gate: exactly one hit per gate, none outside the segment (seed 7595)", () => {
  const f = new GateField(new RNG(7595), CONFIG);
  f.forceAt(0);
  f.timer = 0; // skip the telegraph -> next step goes solid
  const col = f.colliders[0];
  const on = { x: col.x, y: col.y };
  f.step(DT, { wave: 40, shipPos: on }); // telegraph -> solid transition step (no hit check)
  const a = f.step(DT, { wave: 40, shipPos: on });
  assert.ok(a.hit, "solid step on a collider reports a hit");
  const b = f.step(DT, { wave: 40, shipPos: on });
  assert.equal(b.hit, null, "second step on the same gate reports no hit (hitDone)");
  // ship in the gap (gapAngle = 0 -> point (14, 0)) is safe
  f.forceAt(0);
  f.timer = 0;
  f.step(DT, { wave: 40, shipPos: { x: G.ringRadius, y: 0 } }); // transition
  const c = f.step(DT, { wave: 40, shipPos: { x: G.ringRadius, y: 0 } });
  assert.equal(c.hit, null, "gap passage is safe");
});

test("gate: the hit point is the collider center (seed 7596)", () => {
  const f = new GateField(new RNG(7596), CONFIG);
  f.forceAt(2.2);
  f.timer = 0;
  const col = f.colliders[3];
  f.step(DT, { wave: 40, shipPos: { x: col.x, y: col.y } }); // transition
  const out = f.step(DT, { wave: 40, shipPos: { x: col.x, y: col.y } });
  assert.ok(out.hit, "hit reported");
  assert.ok(Math.abs(out.hit.x - col.x) < 1e-9 && Math.abs(out.hit.y - col.y) < 1e-9, "knock source = collider center");
});

test("gate: no hits during telegraph or fade (seed 7597)", () => {
  const f = new GateField(new RNG(7597), CONFIG);
  f.forceAt(0);
  const col = f.colliders[0];
  const on = { x: col.x, y: col.y };
  for (let i = 0; i < Math.ceil(G.telegraph / DT); i++) {
    const out = f.step(DT, { wave: 40, shipPos: on });
    assert.equal(out.hit, null, "telegraph phase never hits");
  }
  // run the solid to its end, then sit on the collider through the fade
  for (let i = 0; i < 40 * 60 && f.phase !== "idle"; i++) {
    const out = f.step(DT, { wave: 40, shipPos: on });
    if (f.phase === "fade") assert.equal(out.hit, null, "fade phase never hits");
  }
});

test("gate: rearm band - nothing before 25 s, something by 40.5 s (seed 7598)", () => {
  const f = new GateField(new RNG(7598), CONFIG);
  f.forceAt(0.3);
  f.phase = "fade";
  f.timer = 0; // next step -> gateEnd + rearm
  const ctx = { wave: 40, shipPos: { x: 0, y: 0 } };
  f.step(0.5, ctx); // gateEnd
  let seen = 0;
  const count = (out) => { for (const e of out.events) if (e.type === "gateTelegraph") seen++; };
  for (let i = 0; i < 49; i++) count(f.step(0.5, ctx)); // up to 24.5 s
  assert.equal(seen, 0, "no telegraph before the 25 s floor");
  for (let i = 0; i < 32; i++) count(f.step(0.5, ctx)); // to 40.5 s
  assert.ok(seen >= 1, "re-armed within the 40 s ceiling");
});

test("gate: reset clears everything and re-arms in-band (seed 7599)", () => {
  const f = new GateField(new RNG(7599), CONFIG);
  f.forceAt(1.5);
  f.step(DT, { wave: 40, shipPos: { x: 0, y: 0 } });
  f.gates = 7;
  f.reset();
  assert.equal(f.phase, "idle");
  assert.equal(f.colliders.length, 0);
  assert.equal(f.gates, 0);
  assert.equal(f.hitDone, false);
  assert.equal(f.pending.length, 0);
  assert.ok(f.nextIn >= G.intervalMin - 1e-9 && f.nextIn <= G.intervalMax + 1e-9, "re-armed in-band after reset");
});

test("gate: forceAt is deterministic and draws no rng (seed 7600)", () => {
  const r1 = new RNG(7600), r2 = new RNG(7600);
  const f1 = new GateField(r1, CONFIG);
  const f2 = new GateField(r2, CONFIG);
  const s0 = r1._s;
  f1.forceAt(1.3);
  f2.forceAt(1.3);
  assert.equal(r1._s, s0, "forceAt draws nothing");
  assert.deepEqual(f1.colliders, f2.colliders, "identical layout");
  assert.deepEqual(f1.drain(), f2.drain(), "identical events");
});

test("gate: seeded cycles - every solid hold stays in the lifetime band (seed 7601)", () => {
  const f = new GateField(new RNG(7601), CONFIG);
  const ctx = { wave: 40, shipPos: { x: 0, y: 0 } };
  const holds = [];
  let solidAt = null;
  let clock = 0;
  for (let i = 0; i < 400 * 60; i++) {
    clock += DT;
    const out = f.step(DT, ctx);
    for (const e of out.events) {
      if (e.type === "gateSolid") solidAt = clock;
      if (e.type === "gateFade" && solidAt !== null) { holds.push(clock - solidAt); solidAt = null; }
    }
  }
  assert.ok(holds.length >= 3, "several full cycles in 400 s, got " + holds.length);
  for (const h of holds) assert.ok(h >= G.lifetimeMin - 1e-6 && h <= G.lifetimeMax + 1e-6, "solid hold in [18, 30]");
});

test("gate: full world - solid segment under the ship costs one life, invuln soaks the next (seed 7602)", () => {
  const w = parkedWorld(7602, G.firstWave);
  w.livesMgr.count = 3;
  w.ship.invuln = 0;
  const ga = 0.9;
  const a0 = ga + G.gapHalf;
  w.ship.pos.x = Math.cos(a0) * G.ringRadius;
  w.ship.pos.y = Math.sin(a0) * G.ringRadius;
  w.gates.forceAt(ga);
  // drain the telegraph (2.0 s), no life lost; then one solid step
  let i = 0;
  while (w.gates.phase !== "solid" && i < 140) { w.step(DT, NEUTRAL); i++; }
  assert.equal(w.lives, 3, "telegraph does not damage");
  w.step(DT, NEUTRAL);
  const hits = w.drainEvents().filter(e => e.type === "hit");
  assert.equal(w.lives, 2, "solid segment under the ship costs one life");
  assert.ok(hits.some(e => e.data.source === "gate"), "hit source is 'gate'");
  // ship now invulnerable (post-hit) AND the gate instance already hit: follow-up is soaked
  w.step(DT, NEUTRAL);
  assert.equal(w.lives, 2, "invulnerability soaks the follow-up");
});

test("gate: endless-only - campaign world stays NEUTRAL (seed 7603)", () => {
  const w = new World(new RNG(7603));
  w.begin("campaign");
  w.waves.wave = G.firstWave + 2;
  const s0 = w.rng._s;
  for (let i = 0; i < 20 * 60; i++) w.step(DT, NEUTRAL);
  assert.equal(w.gates.gates, 0, "campaign raises no gates");
  assert.equal(w.gates.phase, "idle");
  assert.equal(w.gates.colliders.length, 0);
  // the gate field itself must not have consumed campaign-rng draws via step
  assert.equal(w.gates.armed, false, "never armed in campaign (no rearm draw)");
});
