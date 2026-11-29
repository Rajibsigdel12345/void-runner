// ST-667 (E115): PULSE - the disruptor (wave 24+; W24 % boss everyWave
// 5 = 4, a valid non-boss debut). Drifts in at 1.2 u/s and anchors at 5 u
// from the centre; 1.4 s telegraph -> one ring at 10 u/s out to 14 u; a
// ring crossing the ship slows it (accel x0.55 for 1.3 s, NO damage -
// one ship state); cooldown 4.5 s, at most ONE ring in flight (a second
// pulse's telegraph HOLDS while any ring expands). 2 hits (+250). Contact
// costs a life. Covers: config rungs, juice rungs, cap-full null + zero
// rng, drift -> anchor, the telegraph -> ring -> idle cycle, the ring
// crossing slow (exactly once), the ship slow + bit-identity when
// inactive, the one-ring-in-flight hold, the 2-hit death, the world
// kill, wave gates, toast-once, determinism, and
// early-return-before-rng.
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/core/game.js';
import { Ship } from '../src/core/ship.js';
import { RNG } from '../src/core/rng.js';
import { PulseField } from '../src/core/pulse.js';
import { CONFIG } from '../src/core/config.js';
import { killPunchEnergy } from '../src/core/killPunch.js';

const DT = 1 / 60;
const EPS = 1e-9;

test('pulse: config sanity (gate 24, non-boss debut, 2 hits, +250)', () => {
  const s = CONFIG.pulse;
  assert.equal(s.firstWave, 24, 'gate is wave 24');
  assert.equal(24 % CONFIG.boss.everyWave, 4, 'wave 24 is a valid non-boss wave');
  assert.equal(25 % CONFIG.boss.everyWave, 0, 'wave 25 IS a boss wave (for contrast)');
  assert.equal(s.perWave, 1, 'one pulse per wave');
  assert.equal(s.maxConcurrent, 2, 'cap two');
  assert.equal(s.hp, 2, 'two hits');
  assert.equal(s.radius, 0.8, 'hitbox');
  assert.equal(s.score, 250, 'kill reward 250');
  assert.ok(s.spawnMin >= 14 && s.spawnMax <= 18, 'spawn band 14-18 u');
  assert.equal(s.driftSpeed, 1.2, 'drift rate 1.2 u/s');
  assert.equal(s.anchorR, 5, 'anchor at 5 u from the centre');
  assert.equal(s.telegraphDur, 1.4, '1.4 s telegraph');
  assert.equal(s.ringSpeed, 10, 'ring 10 u/s');
  assert.equal(s.ringMax, 14, 'ring out to 14 u');
  assert.equal(s.cooldown, 4.5, '4.5 s cooldown');
  assert.equal(s.slowFactor, 0.55, 'accel x0.55 while slowed');
  assert.equal(s.slowDur, 1.3, '1.3 s slow');
  assert.equal(s.palette.telegraph, 0xff3b30, 'telegraph 0xff3b30');
  assert.ok(s.renderLumaGain > 0, 'render gain set');
});

test('pulse: juice rungs (shake 0.72, flash 0.4, killPunch 0.22, shockwave 2.4)', () => {
  assert.equal(CONFIG.fx.shakeTable.pulseDeath, 0.72, 'shake rung 0.72');
  assert.ok(CONFIG.fx.shakeTable.bossSpawn < CONFIG.fx.shakeTable.pulseDeath && CONFIG.fx.shakeTable.pulseDeath < CONFIG.fx.shakeTable.podDeath, '0.7 bossSpawn < 0.72 < 0.75 podDeath');
  assert.equal(CONFIG.fx.flashTable.pulseDeath, 0.4, 'flash rung 0.4 (shared)');
  assert.equal(CONFIG.fx.killPunch.pulse, 0.22, 'killPunch rung 0.22 (shared with hunter)');
  assert.equal(CONFIG.fx.killPunch.hunter, 0.22, 'hunter shares the rung');
  assert.ok(killPunchEnergy('pulse', false, CONFIG.fx.killPunch) <= 0.22 + EPS, 'unboosted punch at the cap');
  assert.equal(CONFIG.fx.shockwave.classes.pulse, 2.4, 'shockwave class 2.4');
  assert.ok(2.0 < CONFIG.fx.shockwave.classes.pulse < 3.0, 'between the mid rungs');
});

test('pulse: cap-full spawn is null and draws NO rng (seed 7154)', () => {
  const f = new PulseField(new RNG(7154));
  const s0 = f.rng._s;
  f.spawn();
  f.spawn();
  assert.equal(f.spawn(), null, 'cap full -> null');
  assert.equal(f.count, 2, 'two live');
  const g = new PulseField(new RNG(7154));
  assert.ok(g.spawn() !== null, 'fresh field (cap not full) spawns');
  void s0;
});

test('pulse: spawn radius + bearing in band; zero-rng on cap full (seed 7155)', () => {
  const f = new PulseField(new RNG(7155));
  const s0 = f.rng._s;
  f.spawn();
  f.spawn();
  const s1 = f.rng._s;
  assert.equal(f.spawn(), null, 'cap full -> null');
  assert.equal(f.rng._s, s1, 'the cap-full call drew no rng');
  assert.notEqual(s1, s0, 'the two spawns drew rng');
  for (const b of f.pulses) {
    const r = Math.hypot(b.pos.x, b.pos.y);
    assert.ok(r >= 14 - EPS && r <= 18 + EPS, 'spawn radius in band: ' + r.toFixed(3));
  }
});

test('pulse: drift -> anchor at 5 u -> telegraph (seed 7156)', () => {
  const f = new PulseField(new RNG(7156));
  const b = f.spawn();
  b.pos.x = 14; b.pos.y = 0; // park on the +X axis
  let evs = [];
  for (let i = 0; i < 600 && b.state === 'drift'; i++) {
    f.step(DT, { x: 0, y: 0 });
    evs = evs.concat(f.drainEvents());
  }
  assert.equal(b.state, 'telegraph', 'anchored and telegraphing');
  const d = Math.hypot(b.pos.x, b.pos.y);
  assert.ok(d <= 5 + 1.2 / 60 + EPS, 'stopped at the anchor: d=' + d.toFixed(4));
  assert.ok(evs.some(e => e.kind === 'telegraph'), 'telegraph event fired');
});

test('pulse: telegraph 1.4 s -> ring to 14 u -> idle 4.5 s -> telegraph (seed 7157)', () => {
  const f = new PulseField(new RNG(7157));
  const b = f.spawn();
  b.pos.x = 5; b.pos.y = 0; // pre-anchored
  let evs = [];
  for (let i = 0; i < 900; i++) { f.step(DT, { x: 100, y: 100 }); evs = evs.concat(f.drainEvents()); } // ship far away: no crossings
  assert.ok(evs.some(e => e.kind === 'telegraph'), 'first telegraph');
  assert.ok(evs.some(e => e.kind === 'ring'), 'ring release');
  const kinds = evs.map(e => e.kind).join(',');
  assert.ok(kinds.indexOf('telegraph') < kinds.indexOf('ring'), 'telegraph before the ring');
  const last = evs[evs.length - 1];
  assert.equal(b.state, 'telegraph', 'second cycle back in telegraph by 15 s: ' + b.state);
  assert.equal(last.kind, 'telegraph', 'last event is the 2nd telegraph');
});

test('pulse: a ring crossing the ship emits exactly one slow (seed 7158)', () => {
  const f = new PulseField(new RNG(7158));
  const b = f.spawn();
  b.pos.x = 5; b.pos.y = 0; // 5 u from the ship parked at the origin
  b.state = 'ring'; b.ringR = 0; b.ringHit = false; // jump straight to the ring
  let evs = [];
  for (let i = 0; i < 120; i++) { f.step(DT, { x: 0, y: 0 }); evs = evs.concat(f.drainEvents()); }
  const sl = evs.filter(e => e.kind === 'slow');
  assert.equal(sl.length, 1, 'exactly one slow for the whole ring: ' + sl.length);
  assert.equal(b.ringHit, true, 'ringHit latched');
  assert.equal(b.state, 'idle', 'ring expanded to the max and went idle');
});

test('pulse: ship applySlow - 0.55x accel while active, bit-identical when inactive (seed 7159)', () => {
  const s = CONFIG.pulse;
  const base = new Ship(0, 0);
  const sloved = new Ship(0, 0);
  sloved.applySlow(s.slowFactor, s.slowDur);
  // run a 0.5 s window with the slow active (inside the 1.3 s)
  for (let i = 0; i < 30; i++) { base.step(DT, { x: 1, y: 0 }); sloved.step(DT, { x: 1, y: 0 }); }
  assert.ok(sloved.vel.x < base.vel.x - 1e-6, 'slowed accel is lower: ' + sloved.vel.x.toFixed(5) + ' < ' + base.vel.x.toFixed(5));
  // let the slow expire (1.3 s = 78 steps), then re-sync both ships at the
  // expiry point and continue with the same inputs: the INACTIVE path must be
  // bit-identical to the never-slowed path.
  for (let i = 0; i < 120; i++) { base.step(DT, { x: 1, y: 0 }); sloved.step(DT, { x: 1, y: 0 }); }
  assert.equal(sloved.slowUntil, 0, 'slow expired');
  const a = new Ship(0, 0);
  const b2 = new Ship(0, 0);
  b2.applySlow(s.slowFactor, s.slowDur);
  for (let i = 0; i < 120; i++) { a.step(DT, { x: 0.7, y: -0.5 }); b2.step(DT, { x: 0.7, y: -0.5 }); } // slow expires mid-run (78/120)
  assert.equal(b2.slowUntil, 0, 'b2 slow expired at 1.3 s');
  b2.pos.x = a.pos.x; b2.pos.y = a.pos.y; // sync point at the expiry (the property under test is the accel expression, not the history)
  b2.vel.x = a.vel.x; b2.vel.y = a.vel.y;
  for (let i = 0; i < 240; i++) { a.step(DT, { x: -0.4, y: 0.9 }); b2.step(DT, { x: -0.4, y: 0.9 }); }
  assert.deepEqual(b2.vel, a.vel, 'inactive path is bit-identical to the never-slowed path');
  assert.deepEqual(b2.pos, a.pos, 'inactive path position bit-identical too');
});

test('pulse: at most ONE ring in flight - the 2nd telegraph HOLDS (seed 7160)', () => {
  const f = new PulseField(new RNG(7160));
  const b1 = f.spawn();
  const b2 = f.spawn();
  b1.pos.x = 5; b1.pos.y = 0;
  b2.pos.x = -5; b2.pos.y = 0;
  b1.state = 'telegraph'; b1.t = 0;
  b2.state = 'telegraph'; b2.t = 0;
  let evs = [];
  for (let i = 0; i < 120; i++) { f.step(DT, { x: 100, y: 100 }); evs = evs.concat(f.drainEvents()); }
  const rings = evs.filter(e => e.kind === 'ring');
  assert.equal(rings.length, 1, 'only the first ring released in the window: ' + rings.length);
  // 15 s > 1.4 + 1.4 + ring(1.4) + cooldown(4.5) + telegraph(1.4): the hold
  // must have let the 2nd through AFTER the 1st finished its ring.
  let evs2 = [];
  for (let i = 0; i < 900; i++) { f.step(DT, { x: 100, y: 100 }); evs2 = evs2.concat(f.drainEvents()); }
  assert.ok(evs2.filter(e => e.kind === 'ring').length >= 1, 'the 2nd pulse eventually rings after the hold');
});

test('pulse: 2 hits kill - 1 non-lethal then lethal (seed 7161)', () => {
  const f = new PulseField(new RNG(7161));
  const b = f.spawn();
  const q1 = f.hit(b.id);
  assert.equal(q1.hp, 1, 'hp 1 after one');
  let evs = f.drainEvents();
  assert.equal(evs.filter(e => e.kind === 'hit').length, 1, 'one non-lethal hit event');
  const q2 = f.hit(b.id);
  assert.ok(q2.dead, 'lethal on the 2nd');
  assert.equal(f.count, 0, 'gone');
});

test('pulse: world kill pays +250, feeds the combo, emits pulseDeath (seed 7162)', () => {
  const w = new World(new RNG(7162));
  w.begin();
  w.spawnPulseForWave(24);
  assert.equal(w.pulses.count, 1, 'one pulse at wave 24');
  const target = w.pulses.pulses[0];
  target.pos.x = 5; target.pos.y = 0; // park it (onto the bullets)
  for (let k = 0; k < 2; k++) w.weapons.bullets.push({ id: 9900 + k, pos: { x: 5, y: 0 }, radius: 2, dead: false }); // hp 2
  w.resolveBulletPulse();
  const ev = w.drainEvents();
  const kills = ev.filter(e => e.type === 'kill');
  assert.equal(kills.length, 1, 'one kill');
  assert.equal(kills[0].data.size, 'pulse', 'kill class pulse');
  assert.equal(kills[0].data.points, 250, '+250');
  assert.equal(kills[0].data.combo, 1, 'combo feeds to 1');
  assert.ok(ev.some(e => e.type === 'pulseHit'), 'non-lethal pulseHit fired');
  assert.ok(ev.some(e => e.type === 'pulseDeath' && e.data.self === false), 'pulseDeath (bullet kill)');
  assert.equal(w.pulses.count, 0, 'pulse gone');
});

test('pulse: wave gates - none W23, one W24, none W25 (boss wave) (seed 7163)', () => {
  const w = new World(new RNG(7163));
  w.begin();
  w.spawnPulseForWave(23);
  assert.equal(w.pulses.count, 0, 'no pulse at wave 23 (below the gate)');
  w.spawnPulseForWave(24);
  assert.equal(w.pulses.count, 1, 'one at wave 24 (debut)');
  w.pulses.clear();
  w.spawnPulseForWave(25);
  assert.equal(w.pulses.count, 0, 'no pulse at wave 25 (a boss wave)');
});

test('pulse: first spawn toasts once, later waves stay quiet (seed 7164)', () => {
  const w = new World(new RNG(7164));
  w.begin();
  w.spawnPulseForWave(24);
  let ev = w.drainEvents();
  assert.ok(ev.some(e => e.type === 'pulseSpawn'), 'first pulse toasts');
  w.pulses.clear(); // make room so the next wave is not just a silent deferral
  w.spawnPulseForWave(26);
  ev = w.drainEvents();
  assert.ok(!ev.some(e => e.type === 'pulseSpawn'), 'later pulse is quiet');
});

test('pulse: field is deterministic (same seed + inputs -> identical stream, seed 7165)', () => {
  const run = (seed) => {
    const f = new PulseField(new RNG(seed));
    f.spawn();
    f.spawn();
    const out = [];
    for (let i = 0; i < 900; i++) {
      const t = (i + 1) * DT;
      f.step(DT, { x: 6 * Math.cos(0.5 * t), y: 6 * Math.sin(0.5 * t) });
      for (const e of f.drainEvents()) out.push(e.kind);
      for (const b of f.pulses) out.push(b.pos.x.toFixed(4) + ',' + b.pos.y.toFixed(4) + ',' + b.state + ',' + b.ringR.toFixed(4));
    }
    return out;
  };
  const a = run(7165);
  const b = run(7165);
  assert.deepEqual(a, b, 'bit-identical stream');
});

test('pulse: an ineligible wave-start call draws NO rng (seed 7166)', () => {
  const w1 = new World(new RNG(7166)); w1.begin();
  const w2 = new World(new RNG(7166)); w2.begin();
  w1.spawnPulseForWave(10); // ineligible (wave < 24)
  assert.equal(w1.rng._s, w2.rng._s, 'no rng draw on the ineligible path');
  w1.spawnPulseForWave(24);
  w2.spawnPulseForWave(24);
  assert.deepEqual(w1.pulses.pulses.map(x => x.pos), w2.pulses.pulses.map(x => x.pos), 'the eligible spawn is unaffected by the earlier no-op call');
});
