// ST-666 (E115 P2): AEGIS - the shield escort (wave 22+; W22 % boss
// everyWave 5 = 2, a valid non-boss debut). Guard = the nearest living
// non-boss enemy; none alive -> spawn skipped BEFORE any rng draw. Orbit
// 2.5-3.5 u at 3.0 u/s; the 60-deg negation arc points THROUGH the
// escort (far-side bullets erased, no combo credit); 8 negations ->
// 1.8 s stun + one slow bolt; escort dies -> panic flee -> 4 s
// self-destruct (visual only). 3 hits (+350). Contact costs a life.
// Covers: config rungs, juice rungs, no-escort null + zero rng, escort
// orbit, the negation geometry, the stun cycle, the flee self-destruct,
// the 3-hit death, world kill, wave gates, toast-once, determinism, and
// early-return-before-rng.
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/core/game.js';
import { RNG } from '../src/core/rng.js';
import { AegisField } from '../src/core/aegis.js';
import { CONFIG } from '../src/core/config.js';
import { killPunchEnergy } from '../src/core/killPunch.js';

const DT = 1 / 60;
const EPS = 1e-9;

test('aegis: config sanity (gate 22, non-boss debut, 3 hits, +350)', () => {
  const s = CONFIG.aegis;
  assert.equal(s.firstWave, 22, 'gate is wave 22');
  assert.equal(22 % CONFIG.boss.everyWave, 2, 'wave 22 is a valid non-boss wave');
  assert.equal(20 % CONFIG.boss.everyWave, 0, 'wave 20 IS a boss wave (for contrast)');
  assert.equal(s.perWave, 1, 'one aegis per wave');
  assert.equal(s.maxConcurrent, 1, 'cap one');
  assert.equal(s.hp, 3, 'three hits');
  assert.equal(s.radius, 0.9, 'hitbox');
  assert.equal(s.score, 350, 'kill reward 350');
  assert.ok(s.score < CONFIG.warden.score, '350 < 400 (below the warden rung)');
  assert.ok(s.orbitMin >= 2.5 && s.orbitMax <= 3.5, 'orbit band 2.5-3.5 u');
  assert.equal(s.orbitSpeed, 3.0, 'orbit rate 3.0 u/s');
  assert.ok(Math.abs(s.arcHalf - 0.5236) < 1e-4, '60-deg negation arc (arcHalf ~0.5236 rad)');
  assert.equal(s.negationsToStun, 8, 'eight negations to the overload');
  assert.equal(s.stunDur, 1.8, '1.8 s stun');
  assert.equal(s.fleeDur, 4.0, '4 s panic flee');
  assert.equal(s.palette.telegraph, 0xff3b30, 'stun telegraph 0xff3b30');
  assert.ok(s.renderLumaGain > 0, 'render gain set');
});

test('aegis: juice rungs (shake 0.72, flash 0.4, killPunch 0.22, shockwave 2.4)', () => {
  assert.equal(CONFIG.fx.shakeTable.aegisDeath, 0.72, 'shake rung 0.72');
  assert.ok(CONFIG.fx.shakeTable.bossSpawn < CONFIG.fx.shakeTable.aegisDeath && CONFIG.fx.shakeTable.aegisDeath < CONFIG.fx.shakeTable.podDeath, '0.7 bossSpawn < 0.72 < 0.75 podDeath');
  assert.equal(CONFIG.fx.flashTable.aegisDeath, 0.4, 'flash rung 0.4 (shared)');
  assert.equal(CONFIG.fx.killPunch.aegis, 0.22, 'killPunch rung 0.22 (shared with hunter)');
  assert.equal(CONFIG.fx.killPunch.hunter, 0.22, 'hunter shares the rung');
  assert.ok(killPunchEnergy('aegis', false, CONFIG.fx.killPunch) <= 0.22 + EPS, 'unboosted punch at the cap');
  assert.equal(CONFIG.fx.shockwave.classes.aegis, 2.4, 'shockwave class 2.4');
  assert.ok(2.0 < CONFIG.fx.shockwave.classes.aegis < 3.0, 'between the mid rungs');
});

test('aegis: no-escort spawn is null and draws NO rng (seed 7142)', () => {
  const f1 = new AegisField(new RNG(7142));
  const f2 = new AegisField(new RNG(7142));
  assert.equal(f1.spawn(null, null), null, 'missing escort -> null');
  assert.equal(f1.rng._s, f2.rng._s, 'zero rng draws');
  assert.equal(f1.spawn({ fk: 'drones', id: 1 }, null), null, 'missing ep -> null');
  assert.equal(f1.count, 0, 'nothing spawned');
});

test('aegis: spawn orbits the escort at the frozen radius (seed 7143)', () => {
  const f = new AegisField(new RNG(7143));
  const esc = { x: 0, y: 0, vx: 0, vy: 0 };
  const a = f.spawn({ fk: 'drones', id: 1 }, esc);
  assert.ok(a !== null, 'spawned');
  assert.ok(a.orbitR >= 2.5 - EPS && a.orbitR <= 3.5 + EPS, 'orbitR in band: ' + a.orbitR.toFixed(3));
  f.step(DT, () => esc);
  const r = Math.hypot(a.pos.x, a.pos.y);
  assert.ok(Math.abs(r - a.orbitR) < 1e-6, 'on the orbit ring after 1 step: r=' + r.toFixed(4) + ' R=' + a.orbitR.toFixed(4));
});

test('aegis: orbit rate is orbitSpeed/orbitR and the heading slews onto the escort (seed 7144)', () => {
  const f = new AegisField(new RNG(7144));
  const a = f.spawn({ fk: 'drones', id: 1 }, { x: 0, y: 0, vx: 0, vy: 0 });
  const a0 = a.orbitA;
  const N = 120;
  for (let i = 0; i < N; i++) f.step(DT, () => ({ x: 0, y: 0, vx: 0, vy: 0 }));
  const dA = a.orbitA - a0;
  const want = a.orbitDir * (CONFIG.aegis.orbitSpeed / a.orbitR) * (N * DT);
  assert.ok(Math.abs(Math.abs(dA) - Math.abs(want)) < 1e-9, 'orbit rate exact: dA=' + dA.toFixed(6) + ' want=' + want.toFixed(6));
  for (let i = 0; i < 900; i++) f.step(DT, () => ({ x: 0, y: 0, vx: 0, vy: 0 }));
  const wantH = Math.atan2(-a.pos.y, -a.pos.x); // escort at origin
  let diff = Math.abs(a.heading - wantH) % (Math.PI * 2);
  if (diff > Math.PI) diff = Math.PI * 2 - diff;
  assert.ok(diff < 0.15, 'heading slewed onto the escort: diff=' + diff.toFixed(4));
});

test('aegis: negation geometry - far-side-in-cone only (seed 7145)', () => {
  const f = new AegisField(new RNG(7145));
  const esc = { x: 10, y: 0 };
  const a = f.spawn({ fk: 'drones', id: 1 }, { x: 0, y: 0, vx: 0, vy: 0 });
  a.pos.x = 0; a.pos.y = 0; // park the aegis at the origin
  a.state = 'orbit'; a.stunT = 0;
  const far = f.tryNegate(12, 0, esc); // behind the escort, on-axis
  assert.ok(far !== null, 'far-side on-axis bullet is negated');
  assert.equal(far, a, 'the aegis did it');
  const near = f.tryNegate(5, 0, esc); // between aegis and escort
  assert.equal(near, null, 'near-side bullet is NOT negated');
  const off = f.tryNegate(12, 12, esc); // far but out of the 60-deg arc
  assert.equal(off, null, 'out-of-cone bullet is NOT negated');
});

test('aegis: the 8th negation overloads - stun + fire + frozen position (seed 7146)', () => {
  const f = new AegisField(new RNG(7146));
  const esc = { x: 10, y: 0 };
  const a = f.spawn({ fk: 'drones', id: 1 }, { x: 0, y: 0, vx: 0, vy: 0 });
  a.pos.x = 0; a.pos.y = 0;
  a.state = 'orbit'; a.stunT = 0;
  for (let k = 0; k < 7; k++) {
    assert.ok(f.tryNegate(12, 0, esc) !== null, 'negation ' + (k + 1));
    f.drainEvents();
    assert.equal(a.stunT, 0, 'not stunned before the 8th');
  }
  assert.ok(f.tryNegate(12, 0, esc) !== null, 'negation 8');
  const evs = f.drainEvents();
  assert.ok(evs.some(e => e.kind === 'stun'), 'stun event');
  assert.ok(evs.some(e => e.kind === 'fire'), 'fire event (the slow bolt)');
  assert.equal(a.negations, 0, 'counter reset');
  assert.ok(a.stunT > 0, 'stunned: ' + a.stunT.toFixed(2));
  const px = a.pos.x, py = a.pos.y;
  for (let i = 0; i < 100; i++) f.step(DT, () => esc); // 100/60 = 1.667 s < stunDur 1.8 (120 s overshoots the stun and the aegis resumes its orbit)
  assert.equal(a.pos.x, px, 'position frozen while stunned (x)');
  assert.equal(a.pos.y, py, 'position frozen while stunned (y)');
  assert.ok(a.stunT < 1.8, 'stun is decaying');
});

test('aegis: escort gone -> flee -> self-destruct at ~fleeDur (seed 7147)', () => {
  const f = new AegisField(new RNG(7147));
  const a = f.spawn({ fk: 'drones', id: 1 }, { x: 4, y: 0, vx: 0, vy: 0 });
  for (let i = 0; i < 60; i++) f.step(DT, () => ({ x: 4, y: 0, vx: 0, vy: 0 }));
  assert.equal(a.state, 'orbit', 'orbiting while the escort lives');
  for (let i = 0; i < 30 && a.state === 'orbit'; i++) f.step(DT, () => null); // escort dies
  assert.equal(a.state, 'flee', 'panic flee on the missing escort');
  const d0 = Math.hypot(a.pos.x - 4, a.pos.y - 0);
  let evs = [];
  for (let i = 0; i < 360 && !a.dead; i++) { f.step(DT, () => null); evs = evs.concat(f.drainEvents()); }
  assert.ok(a.dead, 'self-destructed');
  assert.ok(evs.some(e => e.kind === 'selfdestruct'), 'selfdestruct event');
  const d1 = Math.hypot(a.pos.x - 4, a.pos.y - 0);
  assert.ok(d1 > d0, 'actually fled away');
  assert.equal(f.count, 0, 'field empty');
});

test('aegis: 3 hits kill - 2 non-lethal then lethal (seed 7148)', () => {
  const f = new AegisField(new RNG(7148));
  const a = f.spawn({ fk: 'drones', id: 1 }, { x: 0, y: 0, vx: 0, vy: 0 });
  const q1 = f.hit(a.id);
  assert.equal(q1.hp, 2, 'hp 2 after one');
  const q2 = f.hit(a.id);
  assert.equal(q2.hp, 1, 'hp 1 after two');
  let evs = f.drainEvents();
  assert.equal(evs.filter(e => e.kind === 'hit').length, 2, 'two non-lethal hit events');
  const q3 = f.hit(a.id);
  assert.ok(q3.dead, 'lethal on the 3rd');
  assert.equal(f.count, 0, 'gone');
});

test('aegis: world kill pays +350, feeds the combo, emits aegisDeath (seed 7149)', () => {
  const w = new World(new RNG(7149));
  w.begin();
  w.drones.drones.push({ id: 1, dead: false, pos: { x: 3, y: 0 }, vel: { x: 0, y: 0 } }); // the escort
  w.spawnAegisForWave(22);
  assert.equal(w.aegises.count, 1, 'one aegis at wave 22');
  const target = w.aegises.aegises[0];
  target.pos.x = 5; target.pos.y = 0; // park it (onto the bullets, NOT the far side)
  for (let k = 0; k < 3; k++) w.weapons.bullets.push({ id: 9900 + k, pos: { x: 5, y: 0 }, radius: 2, dead: false }); // hp 3
  w.resolveBulletAegis();
  const ev = w.drainEvents();
  const kills = ev.filter(e => e.type === 'kill');
  assert.equal(kills.length, 1, 'one kill');
  assert.equal(kills[0].data.size, 'aegis', 'kill class aegis');
  assert.equal(kills[0].data.points, 350, '+350');
  assert.equal(kills[0].data.combo, 1, 'combo feeds to 1');
  assert.ok(ev.some(e => e.type === 'aegisHit'), 'non-lethal aegisHit fired');
  assert.ok(ev.some(e => e.type === 'aegisDeath' && e.data.self === false), 'aegisDeath (bullet kill)');
  assert.equal(w.aegises.count, 0, 'aegis gone');
});

test('aegis: wave gates - none W21 (with an escort alive), one W22 (seed 7150)', () => {
  const w = new World(new RNG(7150));
  w.begin();
  w.drones.drones.push({ id: 1, dead: false, pos: { x: 3, y: 0 }, vel: { x: 0, y: 0 } });
  w.spawnAegisForWave(21);
  assert.equal(w.aegises.count, 0, 'no aegis at wave 21 (below the gate)');
  w.spawnAegisForWave(22);
  assert.equal(w.aegises.count, 1, 'one at wave 22 (debut)');
});

test('aegis: first spawn toasts once, later waves stay quiet (seed 7151)', () => {
  const w = new World(new RNG(7151));
  w.begin();
  w.drones.drones.push({ id: 1, dead: false, pos: { x: 3, y: 0 }, vel: { x: 0, y: 0 } });
  w.spawnAegisForWave(22);
  let ev = w.drainEvents();
  assert.ok(ev.some(e => e.type === 'aegisSpawn'), 'first aegis toasts');
  w.aegises.clear(); // make room so the next wave is not just a silent deferral
  w.spawnAegisForWave(23);
  ev = w.drainEvents();
  assert.ok(!ev.some(e => e.type === 'aegisSpawn'), 'later aegis is quiet');
});

test('aegis: field is deterministic (same seed + inputs -> identical stream, seed 7152)', () => {
  const run = (seed) => {
    const f = new AegisField(new RNG(seed));
    const a = f.spawn({ fk: 'drones', id: 1 }, { x: 2, y: 0, vx: 0, vy: 0 });
    const out = [];
    for (let i = 0; i < 900; i++) {
      const t = (i + 1) * DT;
      const esc = { x: 2 * Math.cos(0.3 * t), y: 2 * Math.sin(0.3 * t), vx: 0, vy: 0 };
      f.step(DT, () => esc);
      if (i % 45 === 44) { // a far-side probe bullet every ~0.75 s
        const dx = esc.x - a.pos.x, dy = esc.y - a.pos.y;
        const d = Math.hypot(dx, dy) || 1;
        f.tryNegate(esc.x + (dx / d) * 6, esc.y + (dy / d) * 6, esc);
      }
      for (const e of f.drainEvents()) out.push(e.kind);
      out.push(a.pos.x.toFixed(4) + ',' + a.pos.y.toFixed(4) + ',' + a.state + ',' + a.stunT.toFixed(4));
    }
    return out;
  };
  const a = run(7152);
  const b = run(7152);
  assert.ok(a.some((x, i) => x !== (b[i] ?? '') || a.includes('stun')), 'events actually occur in the window');
  assert.deepEqual(a, b, 'bit-identical stream');
});

test('aegis: an ineligible wave-start call draws NO rng (seed 7153)', () => {
  const w1 = new World(new RNG(7153)); w1.begin();
  const w2 = new World(new RNG(7153)); w2.begin();
  w1.drones.drones.push({ id: 1, dead: false, pos: { x: 3, y: 0 }, vel: { x: 0, y: 0 } });
  w2.drones.drones.push({ id: 1, dead: false, pos: { x: 3, y: 0 }, vel: { x: 0, y: 0 } });
  w1.spawnAegisForWave(10); // ineligible (wave < 22)
  assert.equal(w1.rng._s, w2.rng._s, 'no rng draw on the ineligible path');
  w1.spawnAegisForWave(22);
  w2.spawnAegisForWave(22);
  assert.deepEqual(w1.aegises.aegises.map(x => x.pos), w2.aegises.aegises.map(x => x.pos), 'the eligible spawn is unaffected by the earlier no-op call');
});