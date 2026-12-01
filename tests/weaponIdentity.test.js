// ST-722 (I771, E126): weapon identity - fire emit carries kind; railPierce on rail pierce-through only
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/core/game.js';
import { RNG } from '../src/core/rng.js';
import { CONFIG } from '../src/core/config.js';
import { v2 } from '../src/core/math.js';

const DT = 1 / 60;

function worldWithWeapon(key, seed = 10) {
  const w = new World(new RNG(seed));
  w.begin();
  w.setWeapon(key);
  return w;
}

for (const key of ['cannon', 'rail', 'missile', 'plasma']) {
  test('weaponIdentity: fire emit carries kind=' + key, () => {
    const w = worldWithWeapon(key);
    w.fireWeapon();
    const fires = w.drainEvents().filter(e => e.type === 'fire');
    assert.ok(fires.length >= 1, 'fire event emitted for ' + key);
    for (const f of fires) assert.equal(f.data.kind, key, 'fire event kind matches weapon');
  });
}

test('weaponIdentity: rail pierce-through emits railPierce', () => {
  const w = worldWithWeapon('rail');
  const b = w.weapons._spawn(v2(60, 0), 0, { pierce: 1 }); // survives one hit
  w.onPlayerBulletHit(b.id);
  const evs = w.drainEvents();
  const p = evs.find(e => e.type === 'railPierce');
  assert.ok(p, 'railPierce emitted on pierce-through');
  assert.equal(p.data.pos.x, b.pos.x, 'carries bullet pos');
  assert.ok(w.weapons.bullets.some(x => x.id === b.id && !x.dead), 'bullet survived');
});

test('weaponIdentity: rail kill (pierce spent) does NOT emit railPierce', () => {
  const w = worldWithWeapon('rail');
  const b = w.weapons._spawn(v2(60, 0), 0); // pierce 0 -> dies on hit
  w.onPlayerBulletHit(b.id);
  const evs = w.drainEvents();
  assert.equal(evs.find(e => e.type === 'railPierce'), undefined, 'no railPierce on kill');
  assert.ok(!w.weapons.bullets.some(x => x.id === b.id && !x.dead), 'bullet died');
});

for (const key of ['cannon', 'missile', 'plasma']) {
  test('weaponIdentity: ' + key + ' pierce-survive NEVER emits railPierce', () => {
    const w = worldWithWeapon(key);
    const b = w.weapons._spawn(v2(60, 0), 0, { pierce: 2 }); // survives even with budget
    w.onPlayerBulletHit(b.id);
    const evs = w.drainEvents();
    assert.equal(evs.find(e => e.type === 'railPierce'), undefined, key + ' never emits railPierce');
  });
}

test('weaponIdentity: ally hit path unaffected (no railPierce, no throw)', () => {
  const w = worldWithWeapon('rail');
  const a = w.allyWeapons._spawn(v2(60, 0), 0);
  w.onPlayerBulletHit(a.id); // not in player pool -> ally pool
  const evs = w.drainEvents();
  assert.equal(evs.find(e => e.type === 'railPierce'), undefined, 'ally path emits nothing');
  w.step(DT, { thrust: v2(0, 0), aimPoint: null, firing: false });
});

test('weaponIdentity: muzzleByKind config covers rail/missile/plasma only (cannon untouched)', () => {
  const m = CONFIG.fx.muzzleByKind;
  assert.equal(m.cannon, undefined, 'cannon stays on fx.muzzle');
  for (const k of ['rail', 'missile', 'plasma']) {
    const e = m[k];
    assert.ok(e && e.count > 0 && e.speed > 0 && e.life > 0, k + ' entry sane');
    assert.ok(CONFIG.fx.palette[e.color] !== undefined, k + ' palette color exists');
  }
});
