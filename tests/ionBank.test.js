// ST-723 (E127): ION BANK - drifting gas-disc hazard w11+: config sanity,
// 0 ctor draws + no-arm below firstWave, PURE path (no RNG in step), one
// hit per instance + inclusive boundary, hit == bank center (knock AWAY
// from the bank), slow flag while inside, bullet absorption (no score),
// lifecycle event order + exit + rearm band, full-world life cost + knock
// direction + slow seam + invuln soak, reset, forceBank determinism,
// campaign NEUTRAL, exactly 5 draws/cycle, rearm band timing (seeds 7731+)
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../src/core/game.js";
import { IonBankField } from "../src/core/ionBank.js";
import { RNG } from "../src/core/rng.js";
import { CONFIG } from "../src/core/config.js";

const NEUTRAL = { thrust: { x: 0, y: 0 }, aimPoint: null, firing: false };
const DT = 1 / 60;
const S = CONFIG.ionBank;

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

test("ionBank: config sanity (seed 7731)", () => {
  assert.equal(S.firstWave, 11, "w11 debut (band 0, after the w10 boss + waygate)");
  assert.equal(S.firstWave % CONFIG.boss.everyWave, 1, "non-boss debut");
  assert.ok(S.cooldownMin > 0 && S.cooldownMax > S.cooldownMin, "cooldown band sane");
  assert.ok(S.speedMin > 0 && S.speedMax > S.speedMin, "speed band sane");
  assert.ok(S.rMin > 0 && S.rMax > S.rMin, "radius band sane");
  assert.ok(S.offsetMax >= 0, "offset band sane");
  assert.ok(S.slowFactor > 0 && S.slowFactor < 1, "slow factor is a real slow");
  assert.equal(S.color, 0xa98aff, "band-0 violet register");
  assert.ok(S.renderLumaGain > 0, "luma gain positive");
});

test("ionBank: ctor + below-gate steps draw NO rng (seed 7732)", () => {
  const rng = new RNG(7732);
  const s0 = rng._s;
  const f = new IonBankField(rng, CONFIG);
  assert.equal(rng._s, s0, "ctor draws nothing");
  for (let i = 0; i < 100 * 60; i++) f.step(DT, { wave: S.firstWave - 1, shipPos: { x: 0, y: 0 } });
  assert.equal(rng._s, s0, "w10 steps stay on the idle no-draw path");
  assert.equal(f.phase, "idle");
  assert.equal(f.banks, 0);
  assert.equal(f.armed, false, "never armed below firstWave");
});

test("ionBank: PURE path - pos = entry + dir * speed * age, no RNG in step (seed 7733)", () => {
  const rng = new RNG(7733);
  const s0 = rng._s;
  const f = new IonBankField(rng, CONFIG);
  f.forceBank(0.7, 2, 2.2, 7);
  const e0 = f.entry;
  for (let i = 0; i < 40; i++) {
    f.step(DT, { wave: S.firstWave, shipPos: { x: 999, y: 999 } });
    assert.equal(f.pos.x, e0.x + f.dir.x * f.speed * f.age, "pure path x at age " + i);
    assert.equal(f.pos.y, e0.y + f.dir.y * f.speed * f.age, "pure path y at age " + i);
  }
  assert.equal(rng._s, s0, "live pass draws no rng");
  assert.equal(f.phase, "live", "still live after 40 steps");
});

test("ionBank: exactly one hit per bank + inclusive boundary (seed 7734)", () => {
  const f = new IonBankField(new RNG(7734), CONFIG);
  f.forceBank(0, 0, 2, 6); // entry (-30, 0), dir (+1, 0); the ship at the origin is crossed
  let hits = 0;
  for (let i = 0; i < 2000; i++) if (f.step(DT, { wave: S.firstWave, shipPos: { x: 0, y: 0 } }).hit) hits++;
  assert.equal(hits, 1, "exactly one hit over the chord pass");
  const f2 = new IonBankField(new RNG(7734), CONFIG);
  f2.forceBank(0, 0, 2, 6);
  f2.pos.x = 10; f2.pos.y = 0;
  assert.equal(f2.contains(16, 0), true, "dist == r is inside (inclusive)");
  assert.equal(f2.contains(16.01, 0), false, "just outside is safe");
});

test("ionBank: the hit value is the bank center at hit time, knock AWAY from the bank (seed 7735)", () => {
  const f = new IonBankField(new RNG(7735), CONFIG);
  f.forceBank(0, 0, 2, 6);
  let out = null;
  for (let i = 0; i < 1200 && !out; i++) {
    const o = f.step(DT, { wave: S.firstWave, shipPos: { x: 0, y: 0 } });
    if (o.hit) out = o;
  }
  assert.ok(out, "a hit fired");
  assert.equal(out.hit.x, f.entry.x + f.dir.x * f.speed * f.age, "hit x == bank center x at hit time");
  assert.equal(out.hit.y, f.entry.y + f.dir.y * f.speed * f.age, "hit y == bank center y at hit time");
  const nx = 0 - out.hit.x, ny = 0 - out.hit.y;
  const n = Math.hypot(nx, ny) || 1;
  assert.ok(nx / n > 0.99 && Math.abs(ny / n) < 0.01, "knock = ship - hit = AWAY from the bank (+x)");
});

test("ionBank: slow flag true while inside, one contiguous run, false after exit (seed 7736)", () => {
  const f = new IonBankField(new RNG(7736), CONFIG);
  f.forceBank(0, 0, 2, 6);
  const flags = [];
  for (let i = 0; i < 2000; i++) flags.push(f.step(DT, { wave: S.firstWave, shipPos: { x: 0, y: 0 } }).slow);
  const count = flags.filter(Boolean).length;
  assert.ok(count > 0, "slow was true while the ship was inside");
  let contiguous = 0;
  for (let i = 1; i < flags.length; i++) if (flags[i - 1] && flags[i]) contiguous++;
  assert.equal(contiguous, count - 1, "the slow flags form ONE contiguous run");
  assert.equal(flags[flags.length - 1], false, "slow is false after the bank exits");
});

test("ionBank: bullets are absorbed with no score (seed 7737)", () => {
  const w = parkedWorld(7737, S.firstWave);
  w.ionBank.forceBank(0, 0, 2, 6);
  for (let t = 0; t < 30 && !w._shots().some((b) => !b.dead); t++) {
    w.step(DT, { thrust: { x: 0, y: 0 }, aimPoint: { x: -1, y: 0 }, firing: true });
  }
  const b = w._shots().find((b) => !b.dead);
  assert.ok(b, "a live bullet exists");
  b.pos.x = w.ionBank.pos.x; b.pos.y = w.ionBank.pos.y; // onto the current disc center
  const score0 = w.score;
  w.resolveBulletIonBank();
  assert.ok(b.dead && b.absorbed, "bullet absorbed by the bank");
  assert.equal(w.score, score0, "absorption pays no score");
});

test("ionBank: lifecycle ionBankSpawn -> ionBankCross -> ionBankEnd, exit > 34, rearm in-band (seed 7738)", () => {
  const f = new IonBankField(new RNG(7738), CONFIG);
  f.forceBank(0, 0, 2, 6);
  const seen = [];
  let endSeen = false, rearmRoll = null;
  for (let i = 0; i < 2000 && !endSeen; i++) {
    const out = f.step(DT, { wave: S.firstWave, shipPos: { x: 999, y: 999 } });
    for (const e of out.events) {
      seen.push(e.type);
      if (e.type === "ionBankEnd") { endSeen = true; rearmRoll = f.nextIn; }
    }
  }
  assert.deepEqual(seen, ["ionBankSpawn", "ionBankCross", "ionBankEnd"], "lifecycle order");
  assert.ok(endSeen, "the bank ended");
  assert.ok(Math.hypot(f.pos.x, f.pos.y) > 34, "exit at |pos| > 34");
  assert.equal(f.phase, "idle");
  assert.ok(rearmRoll !== null && rearmRoll >= S.cooldownMin - 1e-9 && rearmRoll <= S.cooldownMax + 1e-9, "re-armed in-band");
});

test("ionBank: full world - bank over the ship costs one life, knock away, slow seam, invuln soak (seed 7739)", () => {
  const w = parkedWorld(7739, S.firstWave);
  w.livesMgr.count = 3;
  w.ship.invuln = 0;
  w.ship.pos.x = -25; w.ship.pos.y = 0; // inside the disc from the first step (bank enters at (-30, 0))
  w.ionBank.forceBank(0, 0, 2, 6);
  const before = w.lives;
  let hit = null;
  for (let k = 0; k < 90 && !hit; k++) {
    w.step(DT, NEUTRAL);
    for (const e of w.drainEvents()) if (e.type === "hit" && e.data.source === "ionBank") hit = e;
  }
  assert.ok(hit, "an ionBank hit event fired");
  assert.equal(w.lives, before - 1, "one life lost");
  assert.ok(Math.abs(hit.data.knock.x - 1) < 0.05 && Math.abs(hit.data.knock.y) < 0.05, "knock = AWAY from the bank (+x)");
  assert.equal(w.ship.slowFactor, S.slowFactor, "the I715 slow seam was applied while inside");
  w.step(DT, NEUTRAL);
  assert.equal(w.lives, before - 1, "invulnerability soaks the follow-up");
});

test("ionBank: reset clears everything and re-arms in-band (seed 7740)", () => {
  const f = new IonBankField(new RNG(7740), CONFIG);
  f.forceBank(1, -2);
  f.step(DT, { wave: S.firstWave, shipPos: { x: 0, y: 0 } });
  f.banks = 7;
  f.hitDone = true;
  f.reset();
  assert.equal(f.phase, "idle");
  assert.equal(f.banks, 0);
  assert.equal(f.hitDone, false);
  assert.equal(f.pending.length, 0);
  assert.equal(f.armed, true, "reset re-arms");
  assert.ok(f.nextIn >= S.cooldownMin - 1e-9 && f.nextIn <= S.cooldownMax + 1e-9, "re-armed in-band after reset");
});

test("ionBank: forceBank is deterministic and draws no rng (seed 7741)", () => {
  const r1 = new RNG(7741), r2 = new RNG(7741);
  const f1 = new IonBankField(r1, CONFIG);
  const f2 = new IonBankField(r2, CONFIG);
  const s0 = r1._s;
  f1.forceBank(4, -3);
  f2.forceBank(4, -3);
  assert.equal(r1._s, s0, "forceBank draws nothing");
  assert.deepEqual(f1.drain(), f2.drain(), "identical spawn events");
  assert.equal(f1.entry.x, f2.entry.x);
  assert.equal(f1.entry.y, f2.entry.y);
  assert.equal(f1.speed, f2.speed);
  assert.equal(f1.r, f2.r);
  assert.equal(f1.crossAge, f2.crossAge);
});

test("ionBank: endless-only - campaign world stays NEUTRAL (seed 7742)", () => {
  const w = new World(new RNG(7742));
  w.begin("campaign");
  w.waves.wave = S.firstWave + 2;
  for (let i = 0; i < 20 * 60; i++) w.step(DT, NEUTRAL);
  assert.equal(w.ionBank.banks, 0, "campaign runs no banks");
  assert.equal(w.ionBank.phase, "idle");
  assert.equal(w.ionBank.armed, false, "never armed in campaign (no rearm draw)");
});

test("ionBank: exactly five draws per cycle (seed 7743)", () => {
  const rng = new RNG(7743);
  let draws = 0;
  const onNext = rng.next.bind(rng);
  // count ONLY the underlying next(): range() funnels through this.next(), so wrapping both would double-count
  rng.next = () => { draws++; return onNext(); };
  const f = new IonBankField(rng, CONFIG);
  const ctx = { wave: S.firstWave, shipPos: { x: 999, y: 999 } };
  let spawns = 0, at1 = -1, at2 = -1;
  for (let i = 0; i < 120 * 60 && at2 < 0; i++) {
    const out = f.step(DT, ctx);
    for (const e of out.events) if (e.type === "ionBankSpawn") {
      spawns++;
      if (spawns === 1) at1 = draws;
      if (spawns === 2) at2 = draws;
    }
  }
  assert.equal(at1, 5, "lazy arm (1) + spawn (4) = 5 draws to the first bank");
  assert.ok(at2 > 0, "a second bank spawned within the window");
  assert.equal(at2 - at1, 5, "rearm at exit (1) + spawn (4) = 5 draws per cycle");
});

test("ionBank: rearm band - nothing before 20 s, something by 34 s (seed 7744)", () => {
  const f = new IonBankField(new RNG(7744), CONFIG);
  const ctx = { wave: S.firstWave, shipPos: { x: 0, y: 0 } };
  f.step(DT, ctx); // first eligible step: arm (1 draw)
  assert.equal(f.armed, true, "armed on the first eligible step");
  let seen = 0;
  const count = (out) => { for (const e of out.events) if (e.type === "ionBankSpawn") seen++; };
  for (let i = 0; i < 39; i++) count(f.step(0.5, ctx)); // up to 19.5 s
  assert.equal(seen, 0, "no spawn before the 20 s floor");
  for (let i = 0; i < 33; i++) count(f.step(0.5, ctx)); // to 36 s
  assert.ok(seen >= 1, "spawned by the 34 s ceiling");
});
