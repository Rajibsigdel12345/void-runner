// ST-724 (E128 P2): CHASM - pit-opening DAMAGE hazard w31+: config sanity,
// no-arm below firstWave, phase cycle order, exactly-one-hit + pitRadius
// boundary, open duration, anchor knock, no hit in telegraph/close, bullet
// absorption, rearm band, anchor radius band, reset, forceChasm
// determinism, full-world life cost + knock direction + invuln soak,
// campaign NEUTRAL (seeds 7781+)
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../src/core/game.js";
import { ChasmField } from "../src/core/chasm.js";
import { RNG } from "../src/core/rng.js";
import { CONFIG } from "../src/core/config.js";

const NEUTRAL = { thrust: { x: 0, y: 0 }, aimPoint: null, firing: false };
const DT = 1 / 60;
const S = CONFIG.chasm;

/** World with the wave director parked at the given wave (no new waves start). */
function parkedWorld(seed, wave) {
  const w = new World(new RNG(seed), CONFIG);
  w.begin();
  w.waves.wave = wave;
  w.waves.state = "intermission";
  w.waves.intermission = 1e6;
  w.field.clear();
  return w;
}

test("chasm: config sanity (seed 7781)", () => {
  assert.equal(S.firstWave, 31, "w31 debut (The Hollow pit-opening verb)");
  assert.equal(S.firstWave % CONFIG.boss.everyWave, 1, "non-boss debut (w30 is a boss wave)");
  assert.ok(S.intervalMin > 0 && S.intervalMax > S.intervalMin, "interval band sane");
  assert.equal(S.telegraph, 1.5, "telegraph 1.5 s");
  assert.equal(S.openDur, 5, "open 5 s");
  assert.equal(S.pitRadius, 3.5, "pit radius 3.5 u");
  assert.equal(S.anchorRadius, 20, "anchor band 20 u");
  assert.ok(S.color > 0, "accent color set");
});

test("chasm: ctor + below-gate steps draw NO rng (seed 7782)", () => {
  const rng = new RNG(7782);
  const s0 = rng._s;
  const f = new ChasmField(rng, CONFIG);
  assert.equal(rng._s, s0, "ctor draws nothing");
  for (let i = 0; i < 100 * 60; i++) f.step(DT, { wave: S.firstWave - 1, shipPos: { x: 0, y: 0 } });
  assert.equal(rng._s, s0, "w30 steps stay on the idle no-draw path");
  assert.equal(f.phase, "idle");
  assert.equal(f.chasms, 0);
  assert.equal(f.armed, false, "never armed below firstWave");
});

test("chasm: telegraph -> open -> close -> end order, rearm in-band (seed 7783)", () => {
  const f = new ChasmField(new RNG(7783), CONFIG);
  const ctx = { wave: S.firstWave, shipPos: { x: 100, y: 100 } };
  f.forceChasm(3, -2);
  const seen = [];
  let rearmRoll = null;
  for (let i = 0; i < 12 * 60; i++) {
    const out = f.step(DT, ctx);
    for (const e of out.events) {
      seen.push(e.type);
      if (e.type === "chasmEnd") rearmRoll = f.nextIn;
    }
  }
  assert.deepEqual(seen, ["chasmOpen", "chasmExpand", "chasmClose", "chasmEnd"], "phase order");
  assert.equal(f.phase, "idle");
  assert.ok(rearmRoll !== null, "rearm happened");
  assert.ok(rearmRoll >= S.intervalMin - 1e-9 && rearmRoll <= S.intervalMax + 1e-9, "re-armed in-band");
});

test("chasm: no hits during telegraph or close (seed 7784)", () => {
  const f = new ChasmField(new RNG(7784), CONFIG);
  f.forceChasm(3, -2);
  const sp = { x: 3, y: -2 }; // at the anchor (inside the pit when it opens)
  while (f.phase === "telegraph") {
    const out = f.step(DT, { wave: S.firstWave, shipPos: sp });
    assert.equal(out.hit, null, "telegraph phase never hits");
  }
  assert.equal(f.phase, "open", "telegraph ends into open");
  const f2 = new ChasmField(new RNG(7784), CONFIG);
  f2.forceChasm(3, -2);
  f2.phase = "close";
  f2.timer = 0.8;
  f2.hitDone = false;
  const out2 = f2.step(DT, { wave: S.firstWave, shipPos: sp });
  assert.equal(out2.hit, null, "close phase never hits");
});

test("chasm: exactly one hit per chasm + pitRadius boundary (seed 7785)", () => {
  const f = new ChasmField(new RNG(7785), CONFIG);
  f.forceChasm(0, 0); // anchor at the center
  const ctx = { wave: S.firstWave, shipPos: { x: S.pitRadius / 2, y: 0 } }; // inside the pit
  let hitSeen = 0;
  for (let i = 0; i < 200; i++) if (f.step(DT, ctx).hit) hitSeen++;
  assert.equal(hitSeen, 1, "exactly one hit over the whole open");
  const f2 = new ChasmField(new RNG(7785), CONFIG);
  f2.forceChasm(0, 0);
  f2.phase = "open";
  assert.ok(f2.contains(S.pitRadius - 0.01, 0), "inside the pit hits");
  assert.equal(f2.contains(S.pitRadius + 0.01, 0), false, "outside the pit is safe");
});

test("chasm: open phase lasts openDur (seed 7786)", () => {
  const f = new ChasmField(new RNG(7786), CONFIG);
  f.forceChasm(1, 1);
  const ctx = { wave: S.firstWave, shipPos: { x: 100, y: 100 } }; // far away: no hit
  while (f.phase === "telegraph") f.step(DT, ctx);
  let openSteps = 0;
  while (f.phase === "open") { f.step(DT, ctx); openSteps++; }
  const expected = S.openDur / DT;
  assert.ok(Math.abs(openSteps - expected) <= 2, "open lasted openDur +- 2 frames");
});

test("chasm: the hit value is the anchor (knock source) (seed 7787)", () => {
  const f = new ChasmField(new RNG(7787), CONFIG);
  f.forceChasm(6, 3);
  const sp = { x: 6 + 1.5, y: 3 }; // 1.5 u from the anchor, inside the pit
  let out = null;
  for (let i = 0; i < 300; i++) {
    out = f.step(DT, { wave: S.firstWave, shipPos: sp });
    if (out.hit) break;
  }
  assert.ok(out.hit, "hit reported");
  assert.equal(out.hit.x, 6, "knock x == anchor x");
  assert.equal(out.hit.y, 3, "knock y == anchor y");
});

test("chasm: bullets are absorbed with no score (seed 7788)", () => {
  const w = parkedWorld(7788, S.firstWave);
  w.chasm.forceChasm(0, 0);
  let i = 0;
  while (w.chasm.phase !== "open" && i < 200) { w.step(DT, NEUTRAL); i++; }
  assert.equal(w.chasm.phase, "open", "pit is open");
  const b = { id: 7788, kind: "cannon", dead: false, pos: { x: S.pitRadius / 2, y: 0 }, vel: { x: 0, y: 0 }, radius: 0.22 };
  w.weapons.bullets.push(b);
  const score0 = w.score;
  w.resolveBulletChasm();
  assert.ok(b.dead && b.absorbed, "bullet absorbed by the pit");
  assert.equal(w.score, score0, "absorption pays no score");
});

test("chasm: rearm band - nothing before 18 s, something by 30 s (seed 7789)", () => {
  const f = new ChasmField(new RNG(7789), CONFIG);
  const ctx = { wave: S.firstWave, shipPos: { x: 100, y: 100 } };
  f.step(DT, ctx); // first eligible step: arm (1 draw)
  assert.equal(f.armed, true, "armed on the first eligible step");
  let seen = 0;
  const count = (out) => { for (const e of out.events) if (e.type === "chasmOpen") seen++; };
  for (let i = 0; i < 35; i++) count(f.step(0.5, ctx)); // up to 17.5 s
  assert.equal(seen, 0, "no chasm before the 18 s floor");
  for (let i = 0; i < 26; i++) count(f.step(0.5, ctx)); // to 30 s
  assert.ok(seen >= 1, "chasm within the 30 s ceiling");
});

test("chasm: anchor stays within 20 of center (seed 7790)", () => {
  const f = new ChasmField(new RNG(7790), CONFIG);
  const ctx = { wave: S.firstWave, shipPos: { x: 100, y: 100 } };
  let anchors = 0;
  for (let i = 0; i < 12 * 60 * 60 && anchors < 5; i++) {
    const out = f.step(DT, ctx);
    for (const e of out.events) if (e.type === "chasmOpen") {
      const a = e.data.anchor;
      assert.ok(Math.hypot(a.x, a.y) <= S.anchorRadius + 1e-9, "anchor within 20 u of center");
      anchors++;
    }
  }
  assert.ok(anchors >= 5, "at least five spawn cycles measured");
});

test("chasm: reset clears everything and re-arms in-band (seed 7791)", () => {
  const f = new ChasmField(new RNG(7791), CONFIG);
  f.forceChasm(2, 2);
  f.step(DT, { wave: S.firstWave, shipPos: { x: 0, y: 0 } });
  f.chasms = 7;
  f.reset();
  assert.equal(f.phase, "idle");
  assert.equal(f.chasms, 0);
  assert.equal(f.hitDone, false);
  assert.equal(f.pending.length, 0);
  assert.equal(f.armed, true, "reset re-arms");
  assert.ok(f.nextIn >= S.intervalMin - 1e-9 && f.nextIn <= S.intervalMax + 1e-9, "re-armed in-band after reset");
});

test("chasm: forceChasm is deterministic and draws no rng (seed 7792)", () => {
  const r1 = new RNG(7792), r2 = new RNG(7792);
  const f1 = new ChasmField(r1, CONFIG);
  const f2 = new ChasmField(r2, CONFIG);
  const s0 = r1._s;
  f1.forceChasm(4, -3);
  f2.forceChasm(4, -3);
  assert.equal(r1._s, s0, "forceChasm draws nothing");
  assert.deepEqual(f1.drain(), f2.drain(), "identical open events");
  assert.equal(f1.anchor.x, f2.anchor.x);
  assert.equal(f1.anchor.y, f2.anchor.y);
});

test("chasm: full world - pit under the ship costs one life, knock FROM anchor, follow-up soaked (seed 7793)", () => {
  const w = parkedWorld(7793, S.firstWave);
  w.ionBank.armed = true; w.ionBank.nextIn = 1e9; // deterministic: no ion bank in the window
  w.livesMgr.count = 3;
  w.ship.invuln = 0;
  const ax = 5, ay = 4; // anchor
  const dir = { x: 0.6, y: -0.8 }; // normalized
  const d0 = 2.0; // inside the pit (pitRadius 3.5)
  w.ship.pos.x = ax + dir.x * d0;
  w.ship.pos.y = ay + dir.y * d0;
  w.chasm.forceChasm(ax, ay);
  let i = 0;
  while (w.chasm.phase !== "open" && i < 200) { w.step(DT, NEUTRAL); w.drainEvents(); i++; }
  w.livesMgr.count = 3; // normalize any unrelated hazard damage from the telegraph drain
  w.ship.invuln = 0;
  const before = w.lives;
  let hit = null;
  for (let k = 0; k < 90 && !hit; k++) {
    w.step(DT, NEUTRAL);
    for (const e of w.drainEvents()) if (e.type === "hit" && e.data.source === "chasm") hit = e;
  }
  assert.ok(hit, "a chasm hit event fired");
  assert.equal(w.lives, before - 1, "pit under the ship costs one life");
  assert.ok(Math.abs(hit.data.knock.x - dir.x) < 0.05 && Math.abs(hit.data.knock.y - dir.y) < 0.05, "knock direction = anchor through ship");
  w.step(DT, NEUTRAL);
  assert.equal(w.lives, before - 1, "invulnerability soaks the follow-up");
});

test("chasm: endless-only - campaign world stays NEUTRAL (seed 7794)", () => {
  const w = new World(new RNG(7794));
  w.begin("campaign");
  w.waves.wave = S.firstWave + 2;
  for (let i = 0; i < 20 * 60; i++) w.step(DT, NEUTRAL);
  assert.equal(w.chasm.chasms, 0, "campaign runs no chasms");
  assert.equal(w.chasm.phase, "idle");
  assert.equal(w.chasm.armed, false, "never armed in campaign (no rearm draw)");
});
