// ST-689 (E119): WRECK - the drifting station wreck (wave 16+; W16 % boss everyWave
// 5 = 1, a valid non-boss debut; endless-only - campaign + replay stay NEUTRAL).
// One at a time: entry r 27 seeded angle, chord across the arena (perp offset
// <= 1.2 u) at 2.3-2.7 u/s, spin 0.1-0.3 rad/s, lateral wobble; pure path
// pos(t) - no per-frame integration, NO RNG in step; exits when |pos| > 30.
// Seeded cooldown 18-30 s (drawn at spawn only). Bullets are absorbed
// silently (no SFX / kill / score / killFeed); the wreck has no hp and stays
// live. Covers: config sanity, cap 1 + cap-full null + zero-rng-on-cap-full,
// spawn draws in band + entry EXACTLY at r 27, path determinism, NO RNG in
// step, exit, collision math, world spawn, wave gates, endless-only,
// toast-once, bullet absorb, ship hit (wreck stays live).
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/core/game.js';
import { RNG } from '../src/core/rng.js';
import { WreckField } from '../src/core/wreck.js';
import { CONFIG } from '../src/core/config.js';

const DT = 1 / 60;
const EPS = 1e-9;

test('wreck: config sanity (gate 16, non-boss debut, one at a time, band-1 ember)', () => {
  const s = CONFIG.wreck;
  assert.equal(s.firstWave, 16, 'gate is wave 16');
  assert.equal(16 % CONFIG.boss.everyWave, 1, 'wave 16 is a valid non-boss wave');
  assert.equal(15 % CONFIG.boss.everyWave, 0, 'wave 15 IS a boss wave (for contrast)');
  assert.equal(s.maxConcurrent, 1, 'one wreck at a time');
  assert.equal(s.radius, 3.2, 'wreck radius 3.2');
  assert.equal(s.entryR, 27, 'entry r 27');
  assert.equal(s.exitR, 30, 'exit r 30');
  assert.equal(s.chordOffset, 1.2, 'chord offset <= 1.2 u');
  assert.equal(s.speedMin, 2.3, 'speed min 2.3 u/s');
  assert.equal(s.speedMax, 2.7, 'speed max 2.7 u/s');
  assert.equal(s.spinMin, 0.1, 'spin min 0.1 rad/s');
  assert.equal(s.spinMax, 0.3, 'spin max 0.3 rad/s');
  assert.equal(s.wobble, 1.2, 'wobble amplitude 1.2 u');
  assert.equal(s.wobbleFreq, 0.35, 'wobble frequency 0.35 rad/s');
  assert.equal(s.cooldownMin, 18, 'cooldown min 18 s');
  assert.equal(s.cooldownMax, 30, 'cooldown max 30 s');
  assert.equal(s.palette.accent, 0xffb457, 'band-1 Debris Sea ember accent');
  assert.ok(s.renderLumaGain > 0, 'renderLumaGain positive');
});

test('wreck: cap 1 - second spawn null, zero rng on cap full (seed 7371)', () => {
  const rng = new RNG(7371);
  const f = new WreckField(rng);
  const w1 = f.spawn();
  assert.ok(w1, 'first spawn succeeds');
  assert.equal(f.count, 1, 'one at a time');
  const s0 = rng._s;
  const w2 = f.spawn();
  assert.equal(w2, null, 'cap full -> null');
  assert.equal(rng._s, s0, 'NO rng draw when the cap is full');
});

test('wreck: spawn draws in band, entry EXACTLY at r 27 (seed 7372)', () => {
  const f = new WreckField(new RNG(7372));
  const w = f.spawn();
  const s = CONFIG.wreck;
  assert.ok(w.angle >= 0 && w.angle < Math.PI * 2, 'angle in [0, 2pi)');
  assert.ok(w.off >= -s.chordOffset && w.off <= s.chordOffset, 'chord offset in band');
  assert.ok(w.speed >= s.speedMin && w.speed <= s.speedMax, 'speed in band');
  assert.ok(w.spin >= s.spinMin && w.spin <= s.spinMax, 'spin in band');
  assert.ok(w.wobbleA >= 0 && w.wobbleA <= s.wobble, 'wobble amplitude in band');
  assert.equal(w.t, 0, 'starts at t 0');
  const r = Math.hypot(w.pos.x, w.pos.y);
  assert.ok(Math.abs(r - s.entryR) < EPS, 'entry EXACTLY at r 27 (wobble sin(0) = 0): ' + r);
});

test('wreck: path is deterministic (same seed -> identical 1200-step stream, seed 7373)', () => {
  const run = (seed) => {
    const f = new WreckField(new RNG(seed));
    f.spawn();
    const out = [];
    for (let i = 0; i < 1200; i++) {
      f.step(DT);
      const w = f.wrecks[0];
      out.push(w ? { x: w.pos.x, y: w.pos.y } : { x: 0, y: 0 });
    }
    return out;
  };
  assert.deepEqual(run(7373), run(7373), 'identical pos stream');
});

test('wreck: NO RNG in step (1800 steps leave the rng state untouched, seed 7374)', () => {
  const rng = new RNG(7374);
  const f = new WreckField(rng);
  f.spawn();
  const s0 = rng._s;
  for (let i = 0; i < 1800; i++) f.step(DT); // full life: in -> across -> out
  assert.equal(rng._s, s0, 'step is a pure path - no rng draw');
});

test('wreck: exits when |pos| > 30, finite time < 35 s (seed 7375)', () => {
  const f = new WreckField(new RNG(7375));
  f.spawn();
  let steps = 0;
  for (let i = 0; i < 35 * 60; i++) {
    f.step(DT);
    steps = i + 1;
    if (f.count === 0) break;
  }
  assert.equal(f.count, 0, 'wreck drifted out before 35 s (took ' + (steps * DT).toFixed(2) + ' s)');
});

test('wreck: collision math - wreck r + ship r = 4.1', () => {
  const d = CONFIG.wreck.radius + CONFIG.ship.radius;
  assert.ok(Math.abs(d - 4.1) < EPS, 'wreck 3.2 + ship 0.9 = 4.1 (measured ' + d + ')');
});

test('wreck: world spawn at wave 16 (seed 7376)', () => {
  const w = new World(new RNG(7376));
  w.begin();
  w.spawnWreckForWave(16);
  assert.equal(w.wrecks.count, 1, 'one wreck at wave 16 (debut)');
});

test('wreck: wave gates - none W15 (boss), one W16, none W20 (boss) (seed 7377)', () => {
  const w = new World(new RNG(7377));
  w.begin();
  w.spawnWreckForWave(15);
  assert.equal(w.wrecks.count, 0, 'no wreck at wave 15 (a boss wave)');
  w.spawnWreckForWave(16);
  assert.equal(w.wrecks.count, 1, 'one at wave 16 (debut)');
  w.wrecks.clear();
  w.spawnWreckForWave(20);
  assert.equal(w.wrecks.count, 0, 'no wreck at wave 20 (a boss wave)');
});

test('wreck: endless-only - campaign world never spawns, no rng draw (seed 7378)', () => {
  const w = new World(new RNG(7378));
  w.begin('campaign');
  const s0 = w.rng._s;
  w.spawnWreckForWave(16);
  assert.equal(w.wrecks.count, 0, 'campaign stays NEUTRAL');
  assert.equal(w.rng._s, s0, 'early return BEFORE any rng draw');
});

test('wreck: first spawn toasts once, later waves stay quiet (seed 7379)', () => {
  const w = new World(new RNG(7379));
  w.begin();
  w.spawnWreckForWave(16);
  let ev = w.drainEvents();
  assert.ok(ev.some(e => e.type === 'wreckSpawn'), 'first wreck toasts');
  w.wrecks.clear();
  w._wreckCd = 0;
  w.spawnWreckForWave(17);
  ev = w.drainEvents();
  assert.equal(w.wrecks.count, 1, 'second wreck spawned (room made)');
  assert.ok(!ev.some(e => e.type === 'wreckSpawn'), 'later wreck is quiet');
});

test('wreck: bullets are absorbed silently - no events, no score, wreck stays (seed 7380)', () => {
  const w = new World(new RNG(7380));
  w.begin();
  w.spawnWreckForWave(16);
  w.drainEvents(); // clear the wreckSpawn toast
  const before = w.score;
  w.wrecks.wrecks[0].pos = { x: 5, y: 0 }; // park it (onto the bullet)
  w.weapons.bullets.push({ id: 9900, pos: { x: 5, y: 0 }, radius: 2, dead: false });
  w.resolveBulletWrecks();
  assert.equal(w.drainEvents().length, 0, 'no SFX / kill / any event (absorbed silently)');
  assert.equal(w.score, before, 'no score');
  assert.equal(w.wrecks.count, 1, 'the wreck stays live (no hp)');
  assert.equal(w.weapons.bullets.length, 0, 'the bullet is consumed');
});

test('wreck: ship hit costs a life, the wreck STAYS live, second hit no-ops (invuln) (seed 7381)', () => {
  const w = new World(new RNG(7381));
  w.begin();
  w.spawnWreckForWave(16);
  w.drainEvents(); // clear the wreckSpawn toast
  assert.equal(w.lives, 3, 'starts at 3 lives');
  w.wrecks.wrecks[0].pos = { x: 3, y: 0 }; // 3 < 4.1 (wreck r + ship r)
  w.resolveShipWrecks();
  const ev = w.drainEvents();
  const hits = ev.filter(e => e.type === 'hit');
  assert.equal(w.lives, 2, 'one life lost');
  assert.equal(hits.length, 1, 'one hit event');
  assert.equal(hits[0].data.source, 'wreck', 'hit source wreck');
  assert.equal(hits[0].data.lives, 2, 'hit carries lives left');
  assert.equal(w.wrecks.count, 1, 'the wreck STAYS live (no death emit)');
  w.resolveShipWrecks();
  assert.equal(w.lives, 2, 'second immediate hit no-ops (invuln window)');
  assert.equal(w.wrecks.count, 1, 'still one wreck');
});
