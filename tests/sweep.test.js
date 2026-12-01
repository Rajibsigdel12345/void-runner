// ST-716 (E124): SWEEP - rotating blade DAMAGE hazard w41+: config sanity,
// no-arm below firstWave, phase cycle order, exactly-one-hit, angular + radius
// boundaries, blade-anchor knock, no hit in telegraph/fade, bullet absorption,
// rearm band, reset, forceSweep determinism, full-world life cost + invuln
// soak, campaign NEUTRAL (seeds 7641+)
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../src/core/game.js";
import { SweepField, angDiff } from "../src/core/sweep.js";
import { RNG } from "../src/core/rng.js";
import { CONFIG } from "../src/core/config.js";

const NEUTRAL = { thrust: { x: 0, y: 0 }, aimPoint: null, firing: false };
const DT = 1 / 60;
const S = CONFIG.sweep;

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

test("sweep: config sanity (seed 7641)", () => {
  assert.equal(S.firstWave, 41, "w41 debut (The Updraft)");
  assert.equal(S.firstWave % CONFIG.boss.everyWave, 1, "non-boss debut");
  assert.ok(S.intervalMin > 0 && S.intervalMax > S.intervalMin, "interval band sane");
  assert.ok(S.telegraph > 0, "telegraph positive");
  assert.ok(S.radius > 0, "radius positive");
  assert.ok(S.bladeHalf > 0 && S.bladeHalf < S.arc, "blade band fits the sweep arc");
  assert.ok(Math.abs(S.arc - Math.PI) < 1e-4, "half-turn sweep");
  assert.ok(S.spinRate > 0, "spin positive");
  assert.equal(S.maxConcurrent, 1, "one sweep at a time");
});

test("sweep: ctor + below-gate steps draw NO rng (seed 7642)", () => {
  const rng = new RNG(7642);
  const s0 = rng._s;
  const f = new SweepField(rng, CONFIG);
  assert.equal(rng._s, s0, "ctor draws nothing");
  for (let i = 0; i < 100 * 60; i++) f.step(DT, { wave: S.firstWave - 1, shipPos: { x: 0, y: 0 } });
  assert.equal(rng._s, s0, "w40 steps stay on the idle no-draw path");
  assert.equal(f.phase, "idle");
  assert.equal(f.sweeps, 0);
  assert.equal(f.armed, false, "never armed below firstWave");
});

test("sweep: telegraph -> sweep -> fade -> end order, rearm in-band (seed 7643)", () => {
  const f = new SweepField(new RNG(7643), CONFIG);
  const ctx = { wave: S.firstWave, shipPos: { x: 0, y: 0 } };
  f.forceSweep(0.7, 1);
  const seen = [];
  let rearmRoll = null;
  for (let i = 0; i < 8 * 60; i++) {
    const out = f.step(DT, ctx);
    for (const e of out.events) {
      seen.push(e.type);
      if (e.type === "sweepEnd") rearmRoll = f.nextIn;
    }
  }
  assert.deepEqual(seen, ["sweepTelegraph", "sweepStart", "sweepFade", "sweepEnd"], "phase order");
  assert.equal(f.phase, "idle");
  assert.ok(rearmRoll !== null, "rearm happened");
  assert.ok(rearmRoll >= S.intervalMin - 1e-9 && rearmRoll <= S.intervalMax + 1e-9, "re-armed in-band");
});

test("sweep: exactly one hit per sweep, none outside the band (seed 7644)", () => {
  const ctx = { wave: S.firstWave, shipPos: { x: 0, y: 0 } };
  const f = new SweepField(new RNG(7644), CONFIG);
  f.forceSweep(0, 1);
  let i = 0;
  while (f.phase !== "sweep" && i < 200) { f.step(DT, ctx); i++; }
  const on = { x: Math.cos(f.bladeAngle) * 6, y: Math.sin(f.bladeAngle) * 6 };
  const a = f.step(DT, { wave: S.firstWave, shipPos: on });
  assert.ok(a.hit, "sweep step in the band reports a hit");
  const b = f.step(DT, { wave: S.firstWave, shipPos: on });
  assert.equal(b.hit, null, "second step reports no hit (hitDone)");
  // a ship 0.6 rad off the starting blade (band half 0.5) is safe at the start
  const f2 = new SweepField(new RNG(7644), CONFIG);
  f2.forceSweep(0, 1);
  i = 0;
  while (f2.phase !== "sweep" && i < 200) { f2.step(DT, ctx); i++; }
  const off = { x: Math.cos(0.6) * 6, y: Math.sin(0.6) * 6 };
  const c = f2.step(DT, { wave: S.firstWave, shipPos: off });
  assert.equal(c.hit, null, "0.6 rad off the blade (band half 0.5) is safe at the start");
});

test("sweep: angular boundary of the blade band + angDiff wrap (seed 7645)", () => {
  const f = new SweepField(new RNG(7645), CONFIG);
  f.forceSweep(0, 1); // blade pinned at angle 0 through the telegraph
  assert.equal(f.bladeAngle, 0);
  const at = (a, r) => f.contains(Math.cos(a) * r, Math.sin(a) * r);
  assert.ok(at(0, 6), "on the blade hits");
  assert.ok(at(S.bladeHalf - 0.01, 6), "just inside the half-width hits");
  assert.equal(at(S.bladeHalf + 0.01, 6), false, "just outside the half-width is safe");
  assert.equal(at(-(S.bladeHalf + 0.01), 6), false, "wrap-around outside is safe");
  assert.ok(Math.abs(angDiff(3.1, -3.1) + 0.083185) < 1e-5, "angDiff wraps to the shortest signed delta");
});

test("sweep: radius boundary (seed 7646)", () => {
  const f = new SweepField(new RNG(7646), CONFIG);
  f.forceSweep(0, 1);
  assert.ok(f.contains(13.9, 0), "inside the radius hits");
  assert.equal(f.contains(14.0, 0), false, "at the radius is safe (d >= radius)");
  assert.equal(f.contains(14.1, 0), false, "outside the radius is safe");
});

test("sweep: the knock source is the blade anchor (seed 7647)", () => {
  const f = new SweepField(new RNG(7647), CONFIG);
  f.forceSweep(1.3, -1);
  let i = 0;
  while (f.phase !== "sweep" && i < 200) { f.step(DT, { wave: S.firstWave, shipPos: { x: 0, y: 0 } }); i++; }
  const on = { x: Math.cos(f.bladeAngle) * 6, y: Math.sin(f.bladeAngle) * 6 };
  const out = f.step(DT, { wave: S.firstWave, shipPos: on });
  assert.ok(out.hit, "hit reported");
  const ba = f.bladeAnchor();
  assert.ok(Math.abs(out.hit.x - ba.x) < 1e-9 && Math.abs(out.hit.y - ba.y) < 1e-9, "knock source = blade anchor");
  assert.ok(Math.abs(Math.hypot(out.hit.x, out.hit.y) - S.radius) < 1e-9, "anchor sits on the arena rim");
});

test("sweep: no hits during telegraph or fade (seed 7648)", () => {
  const f = new SweepField(new RNG(7648), CONFIG);
  f.forceSweep(0, 1);
  const on = { x: 6, y: 0 }; // directly under the starting blade
  for (let i = 0; i < Math.ceil(S.telegraph / DT); i++) {
    const out = f.step(DT, { wave: S.firstWave, shipPos: on });
    assert.equal(out.hit, null, "telegraph phase never hits");
  }
  // fade: park a fresh field in the fade with the ship in the band
  const f2 = new SweepField(new RNG(7648), CONFIG);
  f2.forceSweep(0, 1);
  f2.phase = "fade";
  f2.timer = 1.0;
  f2.hitDone = false;
  const out2 = f2.step(DT, { wave: S.firstWave, shipPos: on });
  assert.equal(out2.hit, null, "fade phase never hits");
});

test("sweep: bullets are absorbed with no score (seed 7649)", () => {
  const w = parkedWorld(7649, S.firstWave);
  w.sweep.forceSweep(0, 1);
  let i = 0;
  while (w.sweep.phase !== "sweep" && i < 200) { w.step(DT, NEUTRAL); i++; }
  for (let t = 0; t < 30 && !w._shots().some(b => !b.dead); t++) {
    w.step(DT, { thrust: { x: 0, y: 0 }, aimPoint: { x: 1, y: 0 }, firing: true });
  }
  const b = w._shots().find(b => !b.dead);
  assert.ok(b, "a live bullet exists");
  const a = w.sweep.bladeAngle;
  b.pos.x = Math.cos(a) * 4;
  b.pos.y = Math.sin(a) * 4;
  const score0 = w.score;
  w.resolveBulletSweep();
  assert.ok(b.dead && b.absorbed, "bullet absorbed by the blade");
  assert.equal(w.score, score0, "absorption pays no score");
});

test("sweep: rearm band - nothing before 20 s, something by 34.5 s (seed 7650)", () => {
  const f = new SweepField(new RNG(7650), CONFIG);
  const ctx = { wave: S.firstWave, shipPos: { x: 0, y: 0 } };
  f.step(DT, ctx); // first eligible step: arm (1 draw)
  assert.equal(f.armed, true, "armed on the first eligible step");
  let seen = 0;
  const count = (out) => { for (const e of out.events) if (e.type === "sweepTelegraph") seen++; };
  for (let i = 0; i < 39; i++) count(f.step(0.5, ctx)); // up to 19.5 s
  assert.equal(seen, 0, "no telegraph before the 20 s floor");
  for (let i = 0; i < 31; i++) count(f.step(0.5, ctx)); // to 35 s
  assert.ok(seen >= 1, "re-armed within the 34 s ceiling");
});

test("sweep: reset clears everything and re-arms in-band (seed 7651)", () => {
  const f = new SweepField(new RNG(7651), CONFIG);
  f.forceSweep(0.9, -1);
  f.step(DT, { wave: S.firstWave, shipPos: { x: 0, y: 0 } });
  f.sweeps = 7;
  f.reset();
  assert.equal(f.phase, "idle");
  assert.equal(f.sweeps, 0);
  assert.equal(f.hitDone, false);
  assert.equal(f.pending.length, 0);
  assert.equal(f.armed, true, "reset re-arms");
  assert.ok(f.nextIn >= S.intervalMin - 1e-9 && f.nextIn <= S.intervalMax + 1e-9, "re-armed in-band after reset");
});

test("sweep: forceSweep is deterministic and draws no rng (seed 7652)", () => {
  const r1 = new RNG(7652), r2 = new RNG(7652);
  const f1 = new SweepField(r1, CONFIG);
  const f2 = new SweepField(r2, CONFIG);
  const s0 = r1._s;
  f1.forceSweep(1.3, -1);
  f2.forceSweep(1.3, -1);
  assert.equal(r1._s, s0, "forceSweep draws nothing");
  assert.deepEqual(f1.drain(), f2.drain(), "identical telegraph events");
  assert.equal(f1.startAngle, f2.startAngle);
  assert.equal(f1.dir, f2.dir);
});

test("sweep: full world - blade under the ship costs one life, follow-up soaked (seed 7653)", () => {
  const w = parkedWorld(7653, S.firstWave);
  w.livesMgr.count = 3;
  w.ship.invuln = 0;
  const a0 = 0.5;
  w.ship.pos.x = Math.cos(a0) * 6;
  w.ship.pos.y = Math.sin(a0) * 6;
  w.sweep.forceSweep(a0, 1);
  let i = 0;
  while (w.sweep.phase !== "sweep" && i < 140) { w.step(DT, NEUTRAL); i++; }
  w.livesMgr.count = 3; // normalize any unrelated hazard damage from the telegraph drain
  w.ship.invuln = 0;
  const before = w.lives;
  w.step(DT, NEUTRAL);
  const hits = w.drainEvents().filter(e => e.type === "hit");
  assert.equal(w.lives, before - 1, "blade under the ship costs one life");
  assert.ok(hits.some(e => e.data.source === "sweep"), "hit source is 'sweep'");
  // ship now invulnerable (post-hit) AND the sweep instance already hit: follow-up is soaked
  w.step(DT, NEUTRAL);
  assert.equal(w.lives, before - 1, "invulnerability soaks the follow-up");
});

test("sweep: endless-only - campaign world stays NEUTRAL (seed 7654)", () => {
  const w = new World(new RNG(7654));
  w.begin("campaign");
  w.waves.wave = S.firstWave + 2;
  for (let i = 0; i < 20 * 60; i++) w.step(DT, NEUTRAL);
  assert.equal(w.sweep.sweeps, 0, "campaign runs no sweeps");
  assert.equal(w.sweep.phase, "idle");
  assert.equal(w.sweep.armed, false, "never armed in campaign (no rearm draw)");
});
