// Void Runner - bullet render pool (ST-008; I61: additive streak trail).
// Shared geo/material, zero per-frame allocs.
import * as THREE from 'three';
import { CONFIG } from '../core/config.js';

const TAIL_LEN = 1.15; // I61: streak length (units) behind the bullet head
const TAIL_TH = 0.16;  // I61: streak thickness
const _qx = new THREE.Vector3();
const _qy = new THREE.Vector3();
const _qz = new THREE.Vector3();
const _basis = new THREE.Matrix4();

// I61: head(bright) -> tail(transparent) gradient along the ribbon length (U).
function makeTrailTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 8;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 64, 0);
  g.addColorStop(0.0, 'rgba(150,230,255,0)');
  g.addColorStop(0.7, 'rgba(190,240,255,0.55)');
  g.addColorStop(1.0, 'rgba(230,252,255,0.95)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 8);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBulletPool(scene, max = CONFIG.weapon.maxBullets) { // ST-702 (I750): optional pool size (the drone ally pool is small)
  const geo = new THREE.SphereGeometry(CONFIG.weapon.bulletRadius, 8, 8);
  const rb = CONFIG.weapon.bulletRadius; // I781/ST-725 (E129): per-kind silhouettes, long axis baked to LOCAL X
  const cannonGeo = new THREE.CylinderGeometry(rb, rb, 2.2 * rb, 8).rotateZ(Math.PI / 2); // shot, axis -> X
  const railGeo = new THREE.BoxGeometry(7.0 * rb, 0.5 * rb, 0.5 * rb); // E133 (I793, ST-729): a beam (was 4.5)
  const missileGeo = new THREE.ConeGeometry(0.55 * rb, 2.6 * rb, 8).rotateZ(-Math.PI / 2); // apex -> +X
  const plasmaGeo = new THREE.IcosahedronGeometry(rb * 1.1, 0); // faceted gem (rotation-invariant)
  const mat = new THREE.MeshBasicMaterial({ color: CONFIG.fx.palette.bulletLevel[0] }); // ST-248: cockpit-cyan accent (config)
  const railMat = new THREE.MeshBasicMaterial({ color: CONFIG.fx.palette.railBullet }); // ST-694: railgun head
  const missileMat = new THREE.MeshBasicMaterial({ color: CONFIG.fx.palette.missileBullet }); // ST-695: missile head
  const plasmaMat = new THREE.MeshBasicMaterial({ color: CONFIG.fx.palette.plasmaBullet }); // ST-696: plasma head
  const pool = [];
  for (let i = 0; i < max; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.visible = false;
    scene.add(m);
    pool.push(m);
  }

  // I61: additive streak trail - one flat gradient ribbon per bullet slot.
  const trailTex = makeTrailTexture();
  const trailGeo = new THREE.PlaneGeometry(TAIL_LEN, TAIL_TH);
  const trailMat = new THREE.MeshBasicMaterial({
    map: trailTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const railTrailMat = new THREE.MeshBasicMaterial({
    map: trailTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    color: CONFIG.fx.palette.railBullet // ST-694: railgun trail tint
  });
  const missileTrailMat = new THREE.MeshBasicMaterial({
    map: trailTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    color: CONFIG.fx.palette.missileBullet // ST-695: missile trail tint
  });
  const plasmaTrailMat = new THREE.MeshBasicMaterial({
    map: trailTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    color: CONFIG.fx.palette.plasmaBullet // ST-696: plasma trail tint
  });
  const trails = [];
  for (let i = 0; i < max; i++) {
    const m = new THREE.Mesh(trailGeo, trailMat);
    m.visible = false;
    m.renderOrder = 2;
    scene.add(m);
    trails.push(m);
  }

  let curLevel = 0;

  // ST-123: recolor the shared bullet head + trail tint by weapon level (no-op on repeat).
  // ST-248: overdrive heat shift - white-hot variants while overdrive is active (config data-driven).
  function setLevel(level, overdrive, overcharge) {
    const key = (Math.max(0, level) & 3) * 4 + (overdrive ? 2 : 0) + (overcharge ? 1 : 0); // ST-701 (I749): 3-bit key
    if (curLevel === key) return;
    curLevel = key;
    let c;
    if (overcharge) {
      c = CONFIG.fx.palette.bulletOvercharge; // ST-701 (I749): overcharge hot-bullet tint
    } else {
      const arr = overdrive ? CONFIG.fx.palette.bulletLevelOverdrive : CONFIG.fx.palette.bulletLevel;
      c = arr[Math.max(0, Math.min(2, level - 1))] || CONFIG.fx.palette.bulletLevel[0];
    }
    mat.color.setHex(c);
    trailMat.color.setHex(c);
  }

  function sync(weapons) {
    let idx = 0;
    const list = (weapons && weapons.bullets) || []; // ST-702 (I750): null-safe (hides the pool when called with null)
    for (const b of list) {
      if (b.dead) continue;
      const m = pool[idx];
      const kind = b.kind;
      // I771/ST-722 (E126): velocity basis computed first so the head can share it (rail stretch)
      const sp = Math.hypot(b.vel.x, b.vel.y) || 1;
      const dx = b.vel.x / sp;
      const dz = b.vel.y / sp; // three space: world y -> three z
      _qx.set(dx, 0, dz);   // long axis -> velocity
      _qz.set(0, 1, 0);     // normal -> up (lies flat in the arena)
      _qy.set(dz, 0, -dx);  // _qz x _qx (orthonormal)
      _basis.set(
        _qx.x, _qx.y, _qx.z, 0,
        _qy.x, _qy.y, _qy.z, 0,
        _qz.x, _qz.y, _qz.z, 0,
        0, 0, 0, 1
      );
      m.material = kind === 'rail' ? railMat : kind === 'missile' ? missileMat : kind === 'plasma' ? plasmaMat : mat; // ST-694/ST-695/ST-696: per-kind head
      m.geometry = kind === 'rail' ? railGeo : kind === 'missile' ? missileGeo : kind === 'plasma' ? plasmaGeo : cannonGeo; // I781/ST-725 (E129): per-kind silhouette (0 new draw calls - pooled meshes)
      if (kind === 'plasma') { m.quaternion.identity(); m.scale.setScalar(1.9 * (1 + 0.12 * Math.sin(performance.now() * 0.008 + idx))); } // I781/ST-725: slow wobble (render-only)
      else { m.quaternion.setFromRotationMatrix(_basis); m.scale.setScalar(1); } // I781/ST-725 (E129): long axis -> velocity (cannon/rail/missile); pooled meshes never leak
      m.position.set(b.pos.x, 0.4, b.pos.y);
      m.visible = true;

      // I61: orient a flat ribbon along the bullet velocity, front end at the head.
      const t = trails[idx];
      t.material = kind === 'rail' ? railTrailMat : kind === 'missile' ? missileTrailMat : kind === 'plasma' ? plasmaTrailMat : trailMat; // ST-694/ST-695/ST-696: per-kind trail
      t.scale.set(kind === 'rail' ? 3.4 : kind === 'missile' ? 1.8 : kind === 'plasma' ? 1.4 : 1, kind === 'missile' ? 1.5 : kind === 'plasma' ? 1.8 : 1, 1); // E133 (I793, ST-729): rail beam trail x2.4->3.4; missile fat smoke y1->1.5; plasma short fat plume x1.5->1.4 y1->1.8; CANNON BIT-IDENTICAL
      // (velocity basis above; I771/ST-722)
      t.quaternion.setFromRotationMatrix(_basis);
      t.position.set(b.pos.x - dx * (TAIL_LEN / 2), 0.4, b.pos.y - dz * (TAIL_LEN / 2));
      t.visible = true;
      idx++;
    }
    for (let i = idx; i < max; i++) { pool[i].visible = false; trails[i].visible = false; }
  }

  return { sync, setLevel, pool, trails };
}
