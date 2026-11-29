// ST-665 (E115): BATTER artillery-kiter rendering - a pooled rose (0xe280a8,
// gain per the I713 rendered-luma audit) hull with one long barrel (0x5c3346
// dark-rose body) whose emissive (0xff3b30 telegraph) ramps white-hot over
// the 1.1 s charge - the barrel IS the warning - and flashes white on a hit
// (RM-safe: a ramp, never a strobe). The rig yaws onto the battery's heading
// (it faces the ship it is kiting; game-space heading -> world yaw with
// forward +X, so yaw = -heading). Procedural fallback (hull box + barrel
// cylinder) is baked in the SAME absolute part-space as the GLB (identity
// node transforms; I713 probe WITH MEASUREMENT: hull extents 1.3173 x 0.89 x
// 2.05 centred cy 0.175 / cz 0.025, barrel r 0.1867 x len 1.24 centred cy 0.30
// / cz 0.60). In-code materials kept (I220 / bulwarkMesh precedent); the GLB
// COLOR_0 value bakes multiply through vertexColors.
import * as THREE from 'three';
import { CONFIG } from '../core/config.js';
import { applyEnemyRim } from './enemyRim.js'; // I460/ST-429 A2: shared fresnel silhouette rim
import { standardMat, isWebGPU } from './fxArm.js'; // I497 (ST-463): node material on the webgpu arm
import { applyTSLGlow } from './tslMaterials.js'; // I557 (ST-523): TSL time-pulsed glow (webgpu arm only)

function ensureColor(geo) {
  if (!geo.hasAttribute('color')) {
    const col = new Float32Array(geo.attributes.position.count * 3).fill(1);
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  return geo;
}

function bakeHullGeometry() {
  const geo = new THREE.BoxGeometry(1.3173, 0.89, 2.05); // I713 probe: GLB VR_Batter_Hull extents
  geo.translate(0, 0.175, 0.025); // GLB hull centre
  geo.computeVertexNormals();
  return ensureColor(geo);
}

function bakeBarrelGeometry() {
  const geo = new THREE.CylinderGeometry(0.1867, 0.1867, 1.24, 12); // I713 probe: GLB VR_Batter_Barrel
  geo.rotateX(Math.PI / 2); // the GLB barrel runs along +Z
  geo.translate(0, 0.30, 0.60); // GLB barrel centre
  geo.computeVertexNormals();
  return geo;
}

const TELE = { r: 1.0, g: 0.231, b: 0.188 }; // telegraph 0xff3b30 (raw sRGB as base - the I519 ladder convention)

export function createBatterRenderer(scene) {
  const POOL = CONFIG.batter.maxConcurrent + 2; // cap 1 + 2 spare
  let hullGeo = bakeHullGeometry(); // reassigned by useGLB when the batter GLB resolves
  let barrelGeo = bakeBarrelGeometry();
  const hullColor = new THREE.Color(CONFIG.batter.palette.body.color).multiplyScalar(CONFIG.batter.renderLumaGain); // I713 rendered-luma audit (gain frozen at the I713 ladder audit)
  const hullMat = standardMat({
    color: hullColor, roughness: 0.45, metalness: 0.3, flatShading: true, vertexColors: true,
    emissive: 0x1a0a14, emissiveIntensity: 0.25,
  });
  const barrelMats = [];
  for (let i = 0; i < POOL; i++) {
    barrelMats.push(standardMat({
      color: CONFIG.batter.palette.barrel, roughness: 0.35, metalness: 0.25,
      emissive: new THREE.Color(TELE.r, TELE.g, TELE.b), emissiveIntensity: 0.5,
    }));
  }
  const pool = [];
  for (let i = 0; i < POOL; i++) {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(hullGeo, hullMat);
    const barrel = new THREE.Mesh(barrelGeo, barrelMats[i]);
    g.add(hull); g.add(barrel); // all at the origin (absolute part-space)
    g.visible = false;
    scene.add(g);
    pool.push(g);
  }

  applyEnemyRim(hullMat, 'batter'); // I460/ST-429 A2: hull silhouette rim (per-role color in CONFIG.fx.enemyRim.roles)
  if (isWebGPU()) for (const m of barrelMats) applyTSLGlow(m, { color: new THREE.Color(TELE.r, TELE.g, TELE.b), base: 0.25, amp: 0.35, speed: 2.9, speed2: 6.7 }).setPulse(1); // I557 (ST-523): barrel glow (webgpu arm only)

  /** sync(batterField, t, motionOff): place the pool; yaw = -heading; the
   *  barrel ramps over the charge telegraph and flashes on a hit. */
  function sync(field, t, motionOff) {
    const s = CONFIG.batter;
    let i = 0;
    for (const b of field.batters) {
      if (b.dead || i >= POOL) continue;
      const g = pool[i];
      g.position.set(b.pos.x, 0.5, b.pos.y);
      g.rotation.y = -b.heading;
      const mat = barrelMats[i];
      const k = b.charged ? Math.min(1, 1 - b.fireTimer / s.chargeTime) : 0;
      const hf = b.hitFlash || 0;
      const ramp = Math.max(k, hf * 0.5);
      mat.emissive.setRGB(TELE.r + (1 - TELE.r) * ramp, TELE.g + (1 - TELE.g) * ramp, TELE.b + (1 - TELE.b) * ramp);
      mat.emissiveIntensity = 0.5 + 1.4 * k + hf * 1.4;
      const sc = b.state === 'enter' ? Math.min(1, b.t / s.enterDur) * 0.6 + 0.4 : 1; // enter materialize (RM-safe)
      g.scale.setScalar(sc);
      g.visible = true;
      i++;
    }
    for (; i < POOL; i++) pool[i].visible = false;
  }

  function useGLB(obj) {
    let hull = null, barrel = null;
    obj.traverse((o) => {
      if (!o.isMesh) return;
      const n = o.name || '';
      if (/barrel/i.test(n)) { if (!barrel) barrel = o; }
      else if (/hull/i.test(n)) { if (!hull) hull = o; }
      else if (!hull) hull = o;
    });
    if (hull) { hullGeo = ensureColor(hull.geometry); for (const g of pool) { const m = g.children[0]; if (m) m.geometry = hullGeo; } }
    if (barrel) { barrelGeo = ensureColor(barrel.geometry); for (const g of pool) { const m = g.children[1]; if (m) m.geometry = barrelGeo; } }
  }

  return { sync, pool, useGLB };
}
