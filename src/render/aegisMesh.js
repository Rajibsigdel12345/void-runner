// ST-666 (E115): AEGIS shield-escort rendering - a pooled ice-cyan
// (0x66a8bc, gain per the I714 rendered-luma audit) body with one shield
// plate (0x8fd8e8 emissive) that flashes white on a negation and ramps
// toward the 0xff3b30 telegraph over the 1.8 s stun (RM-safe: a ramp,
// never a strobe). The rig yaws onto the aegis's heading (it faces the
// escort; game-space heading -> world yaw with forward +X, so yaw =
// -heading). Procedural fallback (body box + shield plate) is baked in
// the SAME absolute part-space as the GLB (identity node transforms;
// I714 probe WITH MEASUREMENT: body extents 1.64 x 0.70 x 1.02 centred
// cx -0.02 / cy 0.13 / cz 0.00, shield 0.4445 x 0.5782 x 1.0780 centred
// cx 0.6967 / cy 0.2891 / cz 0.00). In-code materials kept (I220 /
// bulwarkMesh precedent); the GLB COLOR_0 value bakes multiply through
// vertexColors.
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

function bakeBodyGeometry() {
  const geo = new THREE.BoxGeometry(1.64, 0.70, 1.02); // I714 probe: GLB VR_Aegis_Body extents
  geo.translate(-0.02, 0.13, 0); // GLB body centre
  geo.computeVertexNormals();
  return ensureColor(geo);
}

function bakeShieldGeometry() {
  const geo = new THREE.BoxGeometry(0.4445, 0.5782, 1.078); // I714 probe: GLB VR_Aegis_Shield extents
  geo.translate(0.6967, 0.2891, 0); // GLB shield centre (the +X nose)
  geo.computeVertexNormals();
  return geo;
}

const TELE = { r: 1.0, g: 0.231, b: 0.188 }; // telegraph 0xff3b30 (raw sRGB as base - the I519 ladder convention)
const SHIELD_E = { r: 0.55, g: 0.84, b: 0.91 }; // 0x8fd8e8-ish emissive base (linear, <= 1.0)

export function createAegisRenderer(scene) {
  const POOL = CONFIG.aegis.maxConcurrent + 2; // cap 1 + 2 spare
  let bodyGeo = bakeBodyGeometry(); // reassigned by useGLB when the aegis GLB resolves
  let shieldGeo = bakeShieldGeometry();
  const bodyColor = new THREE.Color(CONFIG.aegis.palette.body.color).multiplyScalar(CONFIG.aegis.renderLumaGain); // I714 rendered-luma audit (gain frozen at the I714 ladder audit)
  const bodyMat = standardMat({
    color: bodyColor, roughness: 0.45, metalness: 0.3, flatShading: true, vertexColors: true,
    emissive: 0x14222a, emissiveIntensity: 0.25,
  });
  const shieldMats = [];
  for (let i = 0; i < POOL; i++) {
    shieldMats.push(standardMat({
      color: CONFIG.aegis.palette.shield, roughness: 0.3, metalness: 0.2,
      emissive: new THREE.Color(SHIELD_E.r, SHIELD_E.g, SHIELD_E.b), emissiveIntensity: 0.4,
    }));
  }
  const pool = [];
  for (let i = 0; i < POOL; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    const shield = new THREE.Mesh(shieldGeo, shieldMats[i]);
    g.add(body); g.add(shield); // all at the origin (absolute part-space)
    g.visible = false;
    scene.add(g);
    pool.push(g);
  }

  applyEnemyRim(bodyMat, 'aegis'); // I460/ST-429 A2: body silhouette rim (per-role color in CONFIG.fx.enemyRim.roles)
  if (isWebGPU()) for (const m of shieldMats) applyTSLGlow(m, { color: new THREE.Color(SHIELD_E.r, SHIELD_E.g, SHIELD_E.b), base: 0.25, amp: 0.35, speed: 2.9, speed2: 6.7 }).setPulse(1); // I557 (ST-523): shield glow (webgpu arm only)

  /** sync(aegisField, t, motionOff): place the pool; yaw = -heading; the
   *  shield flashes on a negation and ramps toward the telegraph over
   *  the stun. */
  function sync(field, t, motionOff) {
    const s = CONFIG.aegis;
    let i = 0;
    for (const b of field.aegises) {
      if (b.dead || i >= POOL) continue;
      const g = pool[i];
      g.position.set(b.pos.x, 0.5, b.pos.y);
      g.rotation.y = -b.heading;
      const mat = shieldMats[i];
      const hf = b.negFlash || 0;
      const ramp = b.stunT > 0 ? Math.min(1, 1 - b.stunT / s.stunDur) : 0; // overload ramp (RM-safe, never a strobe)
      mat.emissive.setRGB(
        SHIELD_E.r + (TELE.r - SHIELD_E.r) * ramp + hf * 0.5,
        SHIELD_E.g + (TELE.g - SHIELD_E.g) * ramp + hf * 0.5,
        SHIELD_E.b + (TELE.b - SHIELD_E.b) * ramp + hf * 0.5);
      mat.emissiveIntensity = 0.4 + 1.0 * ramp + hf * 1.4;
      const sc = Math.min(1, b.age / s.enterDur) * 0.6 + 0.4; // enter materialize (RM-safe)
      g.scale.setScalar(sc);
      g.visible = true;
      i++;
    }
    for (; i < POOL; i++) pool[i].visible = false;
  }

  function useGLB(obj) {
    let body = null, shield = null;
    obj.traverse((o) => {
      if (!o.isMesh) return;
      const n = o.name || '';
      if (/shield/i.test(n)) { if (!shield) shield = o; }
      else if (/body/i.test(n)) { if (!body) body = o; }
      else if (!body) body = o;
    });
    if (body) { bodyGeo = ensureColor(body.geometry); for (const g of pool) { const m = g.children[0]; if (m) m.geometry = bodyGeo; } }
    if (shield) { shieldGeo = ensureColor(shield.geometry); for (const g of pool) { const m = g.children[1]; if (m) m.geometry = shieldGeo; } }
  }

  return { sync, pool, useGLB };
}