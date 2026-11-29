// ST-665 (E115 P1): BATTER - the artillery kiter (wave 20+; W20 is a boss
// wave so the effective debut is W21). Arena-rim spawn -> fly in to a strafe
// band 17-22 u from the ship (the slot tracks the ship) -> strafe band (hard
// clamped 15-26 u; back off at <= 15 u at 4.0 u/s; re-approach from >= 24 u)
// -> charge every boltEvery 2.8 s (1.1 s telegraph - the barrel IS the
// warning) -> ONE heavy aimed bolt. 8 hits (+450). Contact costs a life.
// Covers: config rungs, juice rungs, the strafe band with a moving ship,
// charge/fire timing, the cap, the maxAge hard cap, world kill, contact,
// wave gates, toast-once, determinism, and early-return-before-rng.
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/core/game.js';
import { RNG } from '../src/core/rng.js';
import { BatterField } from '../src/core/batter.js';
import { CONFIG } from '../src/core/config.js';
import { killPunchEnergy } from '../src/core/killPunch.js';

const DT = 1 / 60;
const EPS = 1e-9;

test('batter: config sanity (gate 20 = boss wave -> effective debut W21, 8 hits, +450)', () => {
  const s = CONFIG.batter;
  assert.equal(s.firstWave, 20, 'gate is wave 20');
  assert.equal(20 % CONFIG.boss.everyWave, 0, 'the gate IS a boss wave (effective debut W21)');
  assert.equal(21 % CONFIG.boss.everyWave, 1, 'wave 21 is not a boss wave');
  assert.equal(s.perWave, 1, 'one batter per wave');
  assert.equal(s.maxConcurrent, 1, 'cap one');
  assert.equal(s.hp, 8, 'eight hits');
  assert.equal(s.radius, 1.3, 'hitbox');
  assert.equal(s.score, 450, 'kill reward 450');
  assert.ok(s.score > CONFIG.warden.score, '450 > 400 (above the warden/flyer/hauler rung)');
  assert.ok(s.score < CONFIG.gunship.score, '450 < 600 (below the gunship rung)');
  assert.equal(s.bandMin, 17, 'strafe band home min');
  assert.equal(s.bandMax, 22, 'strafe band home max');
  assert.ok(s.bandMin >= 15 && s.bandMax <= 26, 'home band inside the hard clamps');
  assert.equal(s.backoffSpeed, 4.0, 'backoff 4.0 u/s (catchable vs the ship)');
  assert.equal(s.reapproachBeyond, 24, 're-approach from 24 u');
  assert.ok(s.chargeTime < s.boltEvery, 'the telegraph is shorter than the cadence');
  assert.ok(s.enterDur > 0 && s.maxAge > 0, 'tunables sane');
  assert.equal(s.palette.telegraph, 0xff3b30, 'the barrel IS the warning (0xff3b30)');
  assert.ok(s.renderLumaGain > 0, 'render gain set');
});

test('batter: juice rungs (shake 0.88, flash 0.4, killPunch 0.3 max, shockwave 3.4)', () => {
  assert.equal(CONFIG.fx.shakeTable.batterDeath, 0.88, 'shake rung 0.88');
  assert.ok(0.85 < CONFIG.fx.shakeTable.batterDeath && CONFIG.fx.shakeTable.batterDeath < 1.0, '0.85 gunship < 0.88 < 1.0 boss');
  assert.equal(CONFIG.fx.flashTable.batterDeath, 0.4, 'flash rung 0.4 (shared warden/gunship/pod/beacon rung)');
  assert.equal(CONFIG.fx.killPunch.batter, 0.3, 'killPunch rung 0.3 (the max)');
  assert.ok(killPunchEnergy('batter', false, CONFIG.fx.killPunch) <= 0.3 + EPS, 'unboosted punch at the cap');
  assert.ok(killPunchEnergy('batter', true, CONFIG.fx.killPunch) <= 0.3 + EPS, 'overdrive cannot exceed the 0.3 cap');
  assert.equal(CONFIG.fx.shockwave.classes.batter, 3.4, 'shockwave class 3.4');
  assert.ok(3.0 < CONFIG.fx.shockwave.classes.batter < 3.6, 'above the pod rung, below the beacon rung');
});

test('batter: the strafe band holds [15, 26] u around a MOVING ship (seed 7131)', () => {
  const f = new BatterField(new RNG(7131));
  const shipAt = (t) => ({ x: 3 * Math.cos(0.5 * t), y: 3 * Math.sin(0.5 * t) });
  const p = f.spawn(shipAt(0));
  let t = 0, hovering = false;
  for (let i = 0; i < 1800 && !p.dead; i++) {
    t += DT;
    f.step(DT, shipAt(t));
    f.drainEvents();
    if (p.state === 'hover') {
      hovering = true;
      const r = Math.hypot(p.pos.x - shipAt(t).x, p.pos.y - shipAt(t).y);
      assert.ok(r >= 15 - 1e-6 && r <= 26 + 1e-6, 'in band: r=' + r.toFixed(3) + ' at t=' + t.toFixed(2));
    }
  }
  assert.ok(hovering, 'reached the hover state');
});

test('batter: charge -> fire gap is exactly chargeTime (seed 7132)', () => {
  const f = new BatterField(new RNG(7132));
  const ship = { x: 0, y: 0 };
  f.spawn(ship);
  let chargeT = -1, fireT = -1;
  for (let i = 0; i < 900; i++) {
    f.step(DT, ship);
    const t = (i + 1) * DT;
    for (const e of f.drainEvents()) {
      if (e.kind === 'charge' && chargeT < 0) chargeT = t;
      if (e.kind === 'fire' && fireT < 0) fireT = t;
    }
    if (fireT >= 0) break;
  }
  assert.ok(chargeT >= 0 && fireT >= 0, 'both cues fired');
  assert.ok(Math.abs((fireT - chargeT) - CONFIG.batter.chargeTime) <= DT, 'gap = chargeTime (+/- 1 frame): ' + (fireT - chargeT));
});

test('batter: fire -> fire gap is exactly boltEvery (seed 7133)', () => {
  const f = new BatterField(new RNG(7133));
  const ship = { x: 0, y: 0 };
  f.spawn(ship);
  const fires = [];
  for (let i = 0; i < 1200 && fires.length < 2; i++) {
    f.step(DT, ship);
    const t = (i + 1) * DT;
    for (const e of f.drainEvents()) if (e.kind === 'fire') fires.push(t);
  }
  assert.equal(fires.length, 2, 'two shots observed');
  assert.ok(Math.abs((fires[1] - fires[0]) - CONFIG.batter.boltEvery) <= DT, 'gap = boltEvery (+/- 1 frame): ' + (fires[1] - fires[0]));
});

test('batter: the cap defers a second battery (seed 7134)', () => {
  const f = new BatterField(new RNG(7134));
  assert.ok(f.spawn(null) !== null, 'first');
  assert.equal(f.spawn(null), null, 'second deferred at the cap of 1');
  assert.equal(f.count, 1, 'nothing extra spawned');
});

test('batter: the maxAge hard cap self-expires (seed 7135)', () => {
  const cfg = { arena: CONFIG.arena, batter: Object.assign({}, CONFIG.batter, { maxAge: 2 }) };
  const f = new BatterField(new RNG(7135), cfg);
  const p = f.spawn(null);
  for (let i = 0; i < Math.ceil(cfg.batter.maxAge / DT) + 60; i++) f.step(DT, { x: 0, y: 0 });
  assert.ok(p.dead, 'hard cap expired');
  assert.equal(f.count, 0, 'field empty');
  const evs = f.drainEvents();
  assert.ok(evs.some(e => e.kind === 'death' && e.self === true), 'self death event');
});

test('batter: world kill pays +450, feeds the combo, emits batterDeath (seed 7136)', () => {
  const w = new World(new RNG(7136));
  w.begin();
  w.spawnBatterForWave(21);
  assert.equal(w.batters.count, 1, 'one batter at wave 21');
  const target = w.batters.batters[0];
  target.pos.x = 5; target.pos.y = 0;
  for (let k = 0; k < 8; k++) w.weapons.bullets.push({ id: 9900 + k, pos: { x: 5, y: 0 }, radius: 2, dead: false }); // hp 8
  w.resolveBulletBatters();
  const ev = w.drainEvents();
  const kills = ev.filter(e => e.type === 'kill');
  assert.equal(kills.length, 1, 'one kill');
  assert.equal(kills[0].data.size, 'batter', 'kill class batter');
  assert.equal(kills[0].data.points, 450, '+450');
  assert.equal(kills[0].data.combo, 1, 'combo feeds to 1');
  assert.ok(ev.some(e => e.type === 'batterHit'), 'non-lethal batterHit fired');
  assert.ok(ev.some(e => e.type === 'batterDeath' && e.data.self === false), 'batterDeath (bullet kill)');
  assert.equal(w.batters.count, 0, 'battery gone');
});

test('batter: contact costs a life (no score, seed 7137)', () => {
  const w = new World(new RNG(7137));
  w.begin();
  const b = w.batters.spawn(w.ship.pos);
  assert.ok(b !== null, 'spawned');
  b.pos.x = 0; b.pos.y = 0; // onto the ship
  const scoreBefore = w.score;
  const livesBefore = w.lives;
  w.resolveShipBatters();
  const ev = w.drainEvents();
  assert.ok(ev.some(e => e.type === 'batterDeath' && e.data.self === false), 'batterDeath on contact');
  assert.ok(ev.some(e => e.type === 'hit' && e.data.source === 'batter'), 'hit (life lost) event');
  assert.equal(w.lives, livesBefore - 1, 'one life lost');
  assert.equal(w.score, scoreBefore, 'no score for a contact kill');
  assert.equal(w.batters.count, 0, 'battery destroyed');
});

test('batter: wave gates (none W19, none on boss W20, one W21, seed 7138)', () => {
  const w = new World(new RNG(7138));
  w.begin();
  w.spawnBatterForWave(19);
  assert.equal(w.batters.count, 0, 'no batters at wave 19');
  w.spawnBatterForWave(20);
  assert.equal(w.batters.count, 0, 'boss wave 20 excluded');
  w.spawnBatterForWave(21);
  assert.equal(w.batters.count, 1, 'one at wave 21 (effective debut)');
});

test('batter: first spawn toasts once, later waves stay quiet (seed 7139)', () => {
  const w = new World(new RNG(7139));
  w.begin();
  w.spawnBatterForWave(21);
  let ev = w.drainEvents();
  assert.ok(ev.some(e => e.type === 'batterSpawn'), 'first batter toasts');
  w.batters.clear(); // make room so the next wave is not just a silent deferral
  w.spawnBatterForWave(22);
  ev = w.drainEvents();
  assert.ok(!ev.some(e => e.type === 'batterSpawn'), 'later batter is quiet');
});

test('batter: field is deterministic (same seed + inputs -> identical event stream, seed 7140)', () => {
  const shipAt = (t) => ({ x: 3 * Math.cos(0.4 * t), y: 3 * Math.sin(0.7 * t) });
  const run = (seed) => {
    const f = new BatterField(new RNG(seed));
    let t = 0;
    f.spawn(shipAt(0));
    const out = [];
    for (let i = 0; i < 900; i++) {
      t += DT;
      f.step(DT, shipAt(t));
      for (const e of f.drainEvents()) out.push([e.kind, e.pos.x.toFixed(4), e.pos.y.toFixed(4), String(f.count)]);
    }
    return out;
  };
  const a = run(7140);
  const b = run(7140);
  assert.ok(a.length > 0, 'events actually occur in the window');
  assert.deepEqual(a, b, 'bit-identical event stream');
});

test('batter: an ineligible wave-start call draws NO rng (seed 7141)', () => {
  const w1 = new World(new RNG(7141)); w1.begin();
  const w2 = new World(new RNG(7141)); w2.begin();
  w1.spawnBatterForWave(10); // ineligible (wave < 20)
  assert.equal(w1.rng._s, w2.rng._s, 'no rng draw on the ineligible path');
  w1.spawnBatterForWave(21);
  w2.spawnBatterForWave(21);
  assert.deepEqual(w1.batters.batters.map(b => b.pos), w2.batters.batters.map(b => b.pos), 'the eligible spawn is unaffected by the earlier no-op call');
});
