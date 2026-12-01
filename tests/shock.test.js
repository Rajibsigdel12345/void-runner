// ST-720 (E125): SHOCK - expanding-ring DAMAGE hazard w42+: config sanity,
// no-arm below firstWave, phase cycle order, exactly-one-hit + width/2
// boundary, expand rate, anchor knock, no hit in telegraph/fade, bullet
// absorption, rearm band, anchor radius band, reset, forceShock
// determinism, full-world life cost + knock direction + invuln soak,
// campaign NEUTRAL (seeds 7681+)
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../src/core/game.js";
import { ShockField } from "../src/core/shock.js";
import { RNG } from "../src/core/rng.js";
import { CONFIG } from "../src/core/config.js";

const NEUTRAL = { thrust: { x: 0, y: 0 }, aimPoint: null, firing: false };
const DT = 1 / 60;
const S = CONFIG.shock;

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

test("shock: config sanity (seed 7681)", () => {
  assert.equal(S.firstWave, 42, "w42 debut (The Updraft second verb)");
  assert.equal(S.firstWave % CONFIG.boss.everyWave, 2, "non-boss debut");
  assert.ok(S.intervalMin > 0 && S.intervalMax > S.intervalMin, "interval band sane");
  assert.ok(S.telegraph > 0, "telegraph positive");
  assert.ok(S.r0 > 0 && S.r1 > S.r0, "radii sane");
  assert.ok(S.r1 > 26, "ring end just past the 26 rim");
  assert.ok(S.expandDur > 0, "expand duration positive");
  assert.ok(S.width > 0, "hit band width positive");
});

test("shock: ctor + below-gate steps draw NO rng (seed 7682)", () => {
  const rng = new RNG(7682);
  const s0 = rng._s;
  const f = new ShockField(rng, CONFIG);
  assert.equal(rng._s, s0, "ctor draws nothing");
  for (let i = 0; i < 100 * 60; i++) f.step(DT, { wave: S.firstWave - 1, shipPos: { x: 0, y: 0 } });
  assert.equal(rng._s, s0, "w41 steps stay on the idle no-draw path");
  assert.equal(f.phase, "idle");
  assert.equal(f.shocks, 0);
  assert.equal(f.armed, false, "never armed below firstWave");
});

test("shock: telegraph -> expand -> fade -> end order, rearm in-band (seed 7683)", () => {
  const f = new ShockField(new RNG(7683), CONFIG);
  const ctx = { wave: S.firstWave, shipPos: { x: 0, y: 0 } };
  f.forceShock(3, -2);
  const seen = [];
  let rearmRoll = null;
  for (let i = 0; i < 12 * 60; i++) {
    const out = f.step(DT, ctx);
    for (const e of out.events) {
      seen.push(e.type);
      if (e.type === "shockEnd") rearmRoll = f.nextIn;
    }
  }
  assert.deepEqual(seen, ["shockTelegraph", "shockExpand", "shockFade", "shockEnd"], "phase order");
  assert.equal(f.phase, "idle");
  assert.ok(rearmRoll !== null, "rearm happened");
  assert.ok(rearmRoll >= S.intervalMin - 1e-9 && rearmRoll <= S.intervalMax + 1e-9, "re-armed in-band");
});

test("shock: no hits during telegraph or fade (seed 7684)", () => {
  const f = new ShockField(new RNG(7684), CONFIG);
  f.forceShock(3, -2);
  const sp = { x: 3 + (S.r0 + 1), y: -2 }; // a radius the ring will cross
  for (let i = 0; i < Math.ceil(S.telegraph / DT); i++) {
    const out = f.step(DT, { wave: S.firstWave, shipPos: sp });
    assert.equal(out.hit, null, "telegraph phase never hits");
  }
  const f2 = new ShockField(new RNG(7684), CONFIG);
  f2.forceShock(3, -2);
  f2.phase = "fade";
  f2.timer = 0.8;
  f2.r = S.r0 + 1;
  f2.hitDone = false;
  const out2 = f2.step(DT, { wave: S.firstWave, shipPos: sp });
  assert.equal(out2.hit, null, "fade phase never hits");
});

test("shock: exactly one hit per shock + width/2 boundary (seed 7685)", () => {
  const f = new ShockField(new RNG(7685), CONFIG);
  f.forceShock(0, 0); // anchor at the center; the ring passes through x = 4
  const ctx = { wave: S.firstWave, shipPos: { x: 4, y: 0 } };
  let hitSeen = 0;
  for (let i = 0; i < 200; i++) if (f.step(DT, ctx).hit) hitSeen++;
  assert.equal(hitSeen, 1, "exactly one hit over the ring pass");
  const f2 = new ShockField(new RNG(7685), CONFIG);
  f2.forceShock(0, 0);
  f2.phase = "expand";
  f2.r = 5;
  assert.ok(f2.contains(5.79, 0), "0.79 inside the half-width hits");
  assert.equal(f2.contains(5.81, 0), false, "0.81 outside the half-width is safe");
});

test("shock: r reaches r1 at the end of the expand (~8 u/s) (seed 7686)", () => {
  const f = new ShockField(new RNG(7686), CONFIG);
  f.forceShock(1, 1);
  const ctx = { wave: S.firstWave, shipPos: { x: 0, y: 0 } };
  while (f.phase === "telegraph") f.step(DT, ctx);
  const rate = (S.r1 - S.r0) / S.expandDur;
  assert.ok(rate > 7 && rate < 9, "expand rate ~8 u/s");
  while (f.phase === "expand") {
    f.step(DT, ctx);
    assert.ok(f.r <= S.r1 + 1e-9, "radius never overshoots r1");
  }
  assert.ok(Math.abs(f.r - S.r1) < 1e-6, "r == r1 when the expand ends");
});

test("shock: the hit value is the anchor (knock source) (seed 7687)", () => {
  const f = new ShockField(new RNG(7687), CONFIG);
  f.forceShock(6, 3);
  const sp = { x: 6 + S.r0 + 1, y: 3 }; // the ring passes through the ship
  let out = null;
  for (let i = 0; i < 300; i++) {
    out = f.step(DT, { wave: S.firstWave, shipPos: sp });
    if (out.hit) break;
  }
  assert.ok(out.hit, "hit reported");
  assert.equal(out.hit.x, 6, "knock x == anchor x");
  assert.equal(out.hit.y, 3, "knock y == anchor y");
});

test("shock: bullets are absorbed with no score (seed 7688)", () => {
  const w = parkedWorld(7688, S.firstWave);
  w.shock.forceShock(0, 0);
  let i = 0;
  while (w.shock.phase !== "expand" && i < 200) { w.step(DT, NEUTRAL); i++; }
  for (let t = 0; t < 30 && !w._shots().some(b => !b.dead); t++) {
    w.step(DT, { thrust: { x: 0, y: 0 }, aimPoint: { x: 1, y: 0 }, firing: true });
  }
  const b = w._shots().find(b => !b.dead);
  assert.ok(b, "a live bullet exists");
  const d = Math.hypot(b.pos.x, b.pos.y) || 1;
  const k = w.shock.r / d;
  b.pos.x *= k; b.pos.y *= k; // onto the current ring radius
  const score0 = w.score;
  w.resolveBulletShock();
  assert.ok(b.dead && b.absorbed, "bullet absorbed by the ring");
  assert.equal(w.score, score0, "absorption pays no score");
});

test("shock: rearm band - nothing before 24 s, something by 40 s (seed 7689)", () => {
  const f = new ShockField(new RNG(7689), CONFIG);
  const ctx = { wave: S.firstWave, shipPos: { x: 0, y: 0 } };
  f.step(DT, ctx); // first eligible step: arm (1 draw)
  assert.equal(f.armed, true, "armed on the first eligible step");
  let seen = 0;
  const count = (out) => { for (const e of out.events) if (e.type === "shockTelegraph") seen++; };
  for (let i = 0; i < 47; i++) count(f.step(0.5, ctx)); // up to 23.5 s
  assert.equal(seen, 0, "no telegraph before the 24 s floor");
  for (let i = 0; i < 33; i++) count(f.step(0.5, ctx)); // to 40 s
  assert.ok(seen >= 1, "re-armed within the 40 s ceiling");
});

test("shock: anchor radius stays within 10 of center (seed 7690)", () => {
  const f = new ShockField(new RNG(7690), CONFIG);
  const ctx = { wave: S.firstWave, shipPos: { x: 0, y: 0 } };
  let anchors = 0;
  for (let i = 0; i < 10 * 60 * 60 && anchors < 5; i++) {
    const out = f.step(DT, ctx);
    for (const e of out.events) if (e.type === "shockTelegraph") {
      const a = e.data.anchor;
      assert.ok(Math.hypot(a.x, a.y) <= 10 + 1e-9, "anchor within 10 u of center");
      anchors++;
    }
  }
  assert.ok(anchors >= 5, "at least five spawn cycles measured");
});

test("shock: reset clears everything and re-arms in-band (seed 7691)", () => {
  const f = new ShockField(new RNG(7691), CONFIG);
  f.forceShock(2, 2);
  f.step(DT, { wave: S.firstWave, shipPos: { x: 0, y: 0 } });
  f.shocks = 7;
  f.reset();
  assert.equal(f.phase, "idle");
  assert.equal(f.shocks, 0);
  assert.equal(f.hitDone, false);
  assert.equal(f.pending.length, 0);
  assert.equal(f.armed, true, "reset re-arms");
  assert.ok(f.nextIn >= S.intervalMin - 1e-9 && f.nextIn <= S.intervalMax + 1e-9, "re-armed in-band after reset");
});

test("shock: forceShock is deterministic and draws no rng (seed 7692)", () => {
  const r1 = new RNG(7692), r2 = new RNG(7692);
  const f1 = new ShockField(r1, CONFIG);
  const f2 = new ShockField(r2, CONFIG);
  const s0 = r1._s;
  f1.forceShock(4, -3);
  f2.forceShock(4, -3);
  assert.equal(r1._s, s0, "forceShock draws nothing");
  assert.deepEqual(f1.drain(), f2.drain(), "identical telegraph events");
  assert.equal(f1.anchor.x, f2.anchor.x);
  assert.equal(f1.anchor.y, f2.anchor.y);
});

test("shock: full world - ring under the ship costs one life, knock FROM anchor, follow-up soaked (seed 7693)", () => {
  const w = parkedWorld(7693, S.firstWave);
  w.livesMgr.count = 3;
  w.ship.invuln = 0;
  const ax = 5, ay = 4; // anchor
  const dir = { x: 0.6, y: -0.8 }; // normalized
  const d0 = S.r0 + 1; // a radius the ring will pass
  w.ship.pos.x = ax + dir.x * d0;
  w.ship.pos.y = ay + dir.y * d0;
  w.shock.forceShock(ax, ay);
  let i = 0;
  while (w.shock.phase !== "expand" && i < 200) { w.step(DT, NEUTRAL); w.drainEvents(); i++; }
  w.livesMgr.count = 3; // normalize any unrelated hazard damage from the telegraph drain
  w.ship.invuln = 0;
  const before = w.lives;
  let hit = null;
  for (let k = 0; k < 90 && !hit; k++) {
    w.step(DT, NEUTRAL);
    for (const e of w.drainEvents()) if (e.type === "hit" && e.data.source === "shock") hit = e;
  }
  assert.ok(hit, "a shock hit event fired");
  assert.equal(w.lives, before - 1, "ring under the ship costs one life");
  assert.ok(Math.abs(hit.data.knock.x - dir.x) < 0.05 && Math.abs(hit.data.knock.y - dir.y) < 0.05, "knock direction = anchor through ship");
  w.step(DT, NEUTRAL);
  assert.equal(w.lives, before - 1, "invulnerability soaks the follow-up");
});

test("shock: endless-only - campaign world stays NEUTRAL (seed 7694)", () => {
  const w = new World(new RNG(7694));
  w.begin("campaign");
  w.waves.wave = S.firstWave + 2;
  for (let i = 0; i < 20 * 60; i++) w.step(DT, NEUTRAL);
  assert.equal(w.shock.shocks, 0, "campaign runs no shocks");
  assert.equal(w.shock.phase, "idle");
  assert.equal(w.shock.armed, false, "never armed in campaign (no rearm draw)");
});
