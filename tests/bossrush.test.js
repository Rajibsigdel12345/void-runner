// ST-698 (I746): BOSS RUSH mode - bossrush run mode (boss every wave, short intermission, no drops)
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/core/game.js';
import { RNG } from '../src/core/rng.js';
import { CONFIG } from '../src/core/config.js';
import { v2 } from '../src/core/math.js';

const NOINTENT = { thrust: v2(0, 0), aimPoint: null, firing: false };
const DT = 1 / 60;

test('bossrush: config shape (intermission 1.0, drops off)', () => {
  assert.deepEqual(CONFIG.bossrush, { intermission: 1.0, drops: false });
});

test('bossrush: setMode is 4-way (campaign/timeattack/bossrush/endless)', () => {
  const w = new World(new RNG(1));
  w.setMode('bossrush'); assert.equal(w.mode, 'bossrush');
  w.setMode('campaign'); assert.equal(w.mode, 'campaign');
  w.setMode('timeattack'); assert.equal(w.mode, 'timeattack');
  w.setMode('nope'); assert.equal(w.mode, 'endless');
});

test('bossrush: a boss spawns on a non-cadence wave', () => {
  const w = new World(new RNG(3));
  w.begin();
  w.setMode('bossrush');
  w.spawnBossForWave(1); // wave 1 is not a multiple of boss.everyWave
  assert.ok(w.boss, 'boss spawned off cadence in bossrush');
  assert.equal(w.boss.kind, 'monolith'); // first variant
});

test('bossrush: default endless stays bit-identical (no boss off cadence)', () => {
  const w = new World(new RNG(3));
  w.begin();
  w.spawnBossForWave(1);
  assert.equal(w.boss, null, 'no boss off cadence in endless');
});

test('bossrush: no stacked bosses while one is alive', () => {
  const w = new World(new RNG(9));
  w.begin();
  w.setMode('bossrush');
  w.spawnBossForWave(1);
  const first = w.boss;
  w.spawnBossForWave(2);
  assert.equal(w.boss, first, 'second spawn is a no-stack no-op');
});

test('bossrush: rotation cycles Monolith -> Splicer -> Wraith -> Brood', () => {
  const w = new World(new RNG(4));
  w.begin();
  w.setMode('bossrush');
  const kinds = [];
  for (let i = 0; i < 4; i++) {
    w.spawnBossForWave(1 + i);
    kinds.push(w.boss.kind);
    w.boss = null; // clear so the next spawn passes the no-stack guard
  }
  assert.deepEqual(kinds, ['monolith', 'splicer', 'wraith', 'brood']);
});

test('bossrush: bossKills increments on bossDeath', () => {
  const w = new World(new RNG(5));
  w.begin();
  w.setMode('bossrush');
  assert.equal(w.bossKills, 0);
  w.spawnBossForWave(1);
  w.bossDeath();
  assert.equal(w.bossKills, 1, 'boss defeat counted');
  assert.equal(w.boss, null);
  w.spawnBossForWave(2);
  w.bossDeath();
  assert.equal(w.bossKills, 2);
});

test('bossrush: intermission is clamped to the cfg beat', () => {
  const w = new World(new RNG(6));
  w.begin();
  w.setMode('bossrush');
  w.waves.state = 'intermission';
  w.waves.intermission = 5;
  w.step(DT, NOINTENT);
  assert.equal(w.waves.intermission, CONFIG.bossrush.intermission);
});

test('bossrush: endless intermission is NOT clamped', () => {
  const w = new World(new RNG(6));
  w.begin();
  w.waves.state = 'intermission';
  w.waves.intermission = 5;
  w.step(DT, NOINTENT);
  assert.notEqual(w.waves.intermission, CONFIG.bossrush.intermission);
  assert.ok(w.waves.intermission > 4.9, 'plain countdown only');
});

test('bossrush: rock kill suppresses power-up drops', () => {
  const w = new World(new RNG(7));
  w.begin();
  w.setMode('bossrush');
  let calls = 0;
  w.powerups.maybeDrop = () => { calls++; return null; };
  const rock = w.field.spawn('M', 1, { x: 3, y: 0 });
  rock.vel = v2(0, 0);
  w.weapons._spawn({ x: rock.pos.x, y: rock.pos.y }, 0);
  w.step(DT, NOINTENT);
  assert.equal(calls, 0, 'maybeDrop never called in bossrush');
});

test('endless: rock kill still rolls power-up drops', () => {
  const w = new World(new RNG(7));
  w.begin();
  let calls = 0;
  w.powerups.maybeDrop = () => { calls++; return null; };
  const rock = w.field.spawn('M', 1, { x: 3, y: 0 });
  rock.vel = v2(0, 0);
  w.weapons._spawn({ x: rock.pos.x, y: rock.pos.y }, 0);
  w.step(DT, NOINTENT);
  assert.equal(calls, 1, 'maybeDrop called once on rock kill in endless');
});

test('bossrush: replayBegin(mode) restores cadence; default stays endless', () => {
  const w = new World(new RNG(8)); // MENU -> REPLAY (replayBegin needs the menu state)
  assert.ok(w.replayBegin('bossrush'));
  assert.equal(w.mode, 'bossrush');
  const w2 = new World(new RNG(8));
  assert.ok(w2.replayBegin());
  assert.equal(w2.mode, 'endless');
});