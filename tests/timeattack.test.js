import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/core/config.js';
import { RNG } from '../src/core/rng.js';
import { World } from '../src/core/game.js';
import { STATE } from '../src/core/state.js';

const DT = 1 / 60;
const NEUTRAL = { thrust: { x: 0, y: 0 }, aimPoint: null, firing: false };

test('timeattack: config block shape (frozen 3:00)', () => {
  assert.equal(typeof CONFIG.timeattack.duration, 'number');
  assert.ok(CONFIG.timeattack.duration > 0, 'duration is positive');
  assert.equal(CONFIG.timeattack.duration, 180, 'frozen at 180 s');
});

test('timeattack: setMode 3-way clamp', () => {
  const w = new World(new RNG(1), CONFIG);
  w.setMode('timeattack');
  assert.equal(w.mode, 'timeattack');
  w.setMode('campaign');
  assert.equal(w.mode, 'campaign');
  w.setMode('bogus');
  assert.equal(w.mode, 'endless');
  w.setMode('endless');
  assert.equal(w.mode, 'endless');
});

test('timeattack: countdown arms at begin and ticks down while the endless director runs', () => {
  const w = new World(new RNG(7), CONFIG);
  assert.ok(w.begin('timeattack'));
  assert.ok(w.game.in(STATE.PLAYING));
  assert.equal(w.taRemaining, CONFIG.timeattack.duration, 'armed to full duration');
  for (let i = 0; i < 600; i++) w.step(DT, NEUTRAL);
  assert.ok(Math.abs(w.taRemaining - (CONFIG.timeattack.duration - 10)) < 1e-6, '600 steps = 10 s off the clock');
  assert.ok(w.wave > 0, 'the endless wave director is running');
});

test('timeattack: T=0 finalizes the run with a timeup event at the current score', () => {
  const w = new World(new RNG(8), CONFIG);
  w.begin('timeattack');
  w.taRemaining = DT;
  w.step(DT, NEUTRAL);
  assert.ok(w.game.in(STATE.GAME_OVER), 'run ends in GAME_OVER');
  assert.equal(w.taRemaining, 0, 'clamped at zero');
  const tu = w.drainEvents().find((e) => e.type === 'timeup');
  assert.ok(tu, 'timeup event emitted');
  assert.equal(typeof tu.data.score, 'number');
  assert.equal(tu.data.duration, CONFIG.timeattack.duration);
});

test('timeattack: lives still apply (death beats the clock, emits gameover not timeup)', () => {
  const w = new World(new RNG(9), CONFIG);
  w.begin('timeattack');
  for (;;) {
    const left = w.shipDamage();
    if (left <= 0) break;
  }
  w._onLivesZero();
  assert.ok(w.game.in(STATE.GAME_OVER));
  const evs = w.drainEvents();
  assert.ok(evs.some((e) => e.type === 'gameover'), 'gameover emitted');
  assert.ok(!evs.some((e) => e.type === 'timeup'), 'no timeup on death');
  assert.ok(w.taRemaining > 0, 'the clock was still running');
});

test('endless (default): no countdown, no timeup', () => {
  const w = new World(new RNG(10), CONFIG);
  w.begin();
  for (let i = 0; i < 300; i++) w.step(DT, NEUTRAL);
  assert.equal(w.taRemaining, 0, 'never armed');
  assert.ok(!w.drainEvents().some((e) => e.type === 'timeup'), 'no timeup in endless');
  assert.ok(w.game.in(STATE.PLAYING), 'still playing after 5 s');
});

test('timeattack: restart keeps the mode and re-arms the clock', () => {
  const w = new World(new RNG(11), CONFIG);
  w.begin('timeattack');
  w.taRemaining = DT;
  w.step(DT, NEUTRAL);
  assert.ok(w.game.in(STATE.GAME_OVER));
  w.drainEvents();
  assert.ok(w.restart());
  assert.equal(w.mode, 'timeattack', 'mode persists through restart');
  assert.equal(w.taRemaining, CONFIG.timeattack.duration, 're-armed');
  assert.ok(w.game.in(STATE.PLAYING));
});