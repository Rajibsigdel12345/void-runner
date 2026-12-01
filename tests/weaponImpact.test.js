// ST-725 (I781, E129 P1): weapon impact - every connected player shot emits a bulletImpact carrying its kind
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/core/game.js';
import { RNG } from '../src/core/rng.js';
import { v2 } from '../src/core/math.js';

function worldWithWeapon(key, seed) {
  const w = new World(new RNG(seed));
  w.begin();
  w.setWeapon(key);
  return w;
}

const KINDS = ['cannon', 'rail', 'missile', 'plasma'];

for (let i = 0; i < 4; i++) {
  const key = KINDS[i];
  test('weaponImpact: ' + key + ' kill-shot emits exactly one bulletImpact kind=' + key, () => {
    const w = worldWithWeapon(key, 7801 + i);
    const b = w.weapons._spawn(v2(60, 0), 0); // pierce 0 -> dies on hit
    w.onPlayerBulletHit(b.id);
    const evs = w.drainEvents();
    const imp = evs.filter(e => e.type === 'bulletImpact');
    assert.equal(imp.length, 1, 'exactly one bulletImpact');
    assert.equal(imp[0].data.kind, key, 'kind matches weapon');
    assert.equal(imp[0].data.pos.x, b.pos.x, 'carries bullet pos x');
    assert.equal(imp[0].data.pos.y, b.pos.y, 'carries bullet pos y');
    assert.ok(!w.weapons.bullets.some(x => x.id === b.id && !x.dead), 'bullet died');
  });
}

for (let i = 0; i < 4; i++) {
  const key = KINDS[i];
  test('weaponImpact: ' + key + ' pierce-survive STILL emits bulletImpact', () => {
    const w = worldWithWeapon(key, 7805 + i);
    const b = w.weapons._spawn(v2(60, 0), 0, { pierce: 2 }); // survives the hit
    w.onPlayerBulletHit(b.id);
    const evs = w.drainEvents();
    const imp = evs.filter(e => e.type === 'bulletImpact');
    assert.equal(imp.length, 1, 'exactly one bulletImpact');
    assert.equal(imp[0].data.kind, key, 'kind matches weapon');
    assert.ok(w.weapons.bullets.some(x => x.id === b.id && !x.dead), 'bullet survived');
  });
}

test('weaponImpact: rail pierce-through emits railPierce AND bulletImpact (additive)', () => {
  const w = worldWithWeapon('rail', 7810);
  const b = w.weapons._spawn(v2(60, 0), 0, { pierce: 1 });
  w.onPlayerBulletHit(b.id);
  const evs = w.drainEvents();
  assert.ok(evs.find(e => e.type === 'railPierce'), 'railPierce semantics unchanged');
  const imp = evs.filter(e => e.type === 'bulletImpact');
  assert.equal(imp.length, 1, 'bulletImpact is additive');
  assert.equal(imp[0].data.kind, 'rail');
});

test('weaponImpact: ally hit emits NO bulletImpact (player pool only)', () => {
  const w = worldWithWeapon('cannon', 7811);
  const a = w.allyWeapons._spawn(v2(60, 0), 0);
  w.onPlayerBulletHit(a.id);
  const evs = w.drainEvents();
  assert.equal(evs.find(e => e.type === 'bulletImpact'), undefined, 'no bulletImpact for ally shots');
});

test('weaponImpact: two connected shots -> one impact each with correct kinds', () => {
  const w = worldWithWeapon('missile', 7812);
  const b1 = w.weapons._spawn(v2(50, 0), 0);
  const b2 = w.weapons._spawn(v2(70, 0), 0);
  w.onPlayerBulletHit(b1.id);
  w.onPlayerBulletHit(b2.id);
  const evs = w.drainEvents();
  const imp = evs.filter(e => e.type === 'bulletImpact');
  assert.equal(imp.length, 2, 'two impacts for two shots');
  assert.deepEqual(imp.map(i => i.data.kind).sort(), ['missile', 'missile']);
});
