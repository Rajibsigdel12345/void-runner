// ST-667 (E115): PULSE disruptor rendering - a pooled olive (0x99a03c, gain
// per the I715 rendered-luma ladder audit) core with one expanding ring
// (identity hue; red telegraph ramp in the final 0.4 s of the 1.4 s
// telegraph, fading opacity as it reaches 14 u; RM-safe: ramps, never a
// strobe). The core emissive ramps during the telegraph and flashes on a
// hit (aegis negFlash pattern). No yaw (the disruptor is radial). Procedural
// fallback (core box + ring plate) is baked in the SAME absolute part-space
// as the GLB (identity node transforms; I715 probe WITH MEASUREMENT: core
// extents 1.72 x 1.0824 x 1.72 centred, ring 1.52 x 0.12 x 1.52 centred,
// ring base XZ radius 0.76). In-code materials kept (I220 / bulwarkMesh
// precedent); the GLB COLOR_0 value bakes multiply through vertexColors.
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

function bakeCoreGeometry() {
  const geo = new THREE.BoxGeometry(1.72, 1.0824, 1.72); // I715 probe: GLB VR_Pulse_Core extents (centred)
  geo.computeVertexNormals();
  return ensureColor(geo);
}

function bakeRingGeometry() {
  const geo = new THREE.BoxGeometry(1.52, 0.12, 1.52); // I715 probe: GLB VR_Pulse_Ring extents (centred)
  geo.computeVertexNormals();
  return geo;
}

const TELE = { r: 1.0, g: 0.231, b: 0.188 }; // telegraph 0xff3b30 (raw sRGB as base - the I519 ladder convention)
const RING_BASE_R = 0.76; // GLB ring XZ radius (1.52 / 2)

export function createPulseRenderer(scene) {
  const POOL = CONFIG.pulse.maxConcurrent + 2; // cap 2 + 2 spare
  let coreGeo = bakeCoreGeometry(); // reassigned by useGLB when the pulse GLB resolves
  let ringGeo = bakeRingGeometry();
  const coreColor = new THREE.Color(CONFIG.pulse.palette.body.color).multiplyScalar(CONFIG.pulse.renderLumaGain); // I715 rendered-luma ladder audit
  const coreMats = []; // per-pool (the telegraph emissive ramp is per-instance)
  const ringMats = [];
  const ringBaseColor = new THREE.Color(CONFIG.pulse.palette.body.color); // identity-hue ring body
  const pool = [];
  for (let i = 0; i < POOL; i++) {
    coreMats.push(standardMat({
      color: coreColor, roughness: 0.45, metalness: 0.3, flatShading: true, vertexColors: true,
      emissive: 0x1a1c0e, emissiveIntensity: 0.25,
    }));
    ringMats.push(standardMat({
      color: ringBaseColor, roughness: 0.4, metalness: 0.2,
      emissive: 0x2a2c14, emissiveIntensity: 0.35,
      transparent: true, opacity: 0.85,
    }));
    const g = new THREE.Group();
    const core = new THREE.Mesh(coreGeo, coreMats[i]);
    const ring = new THREE.Mesh(ringGeo, ringMats[i]);
    ring.visible = false; // drift + idle: hidden; telegraph final 0.4 s + ring: shown
    g.add(core); g.add(ring); // all at the origin (absolute part-space)
    g.visible = false;
    scene.add(g);
    pool.push(g);
  }

  for (const m of coreMats) applyEnemyRim(m, 'pulse'); // I460/ST-429 A2: core silhouette rim (per-role color in CONFIG.fx.enemyRim.roles)
  if (isWebGPU()) for (const m of coreMats) applyTSLGlow(m, { color: new THREE.Color(CONFIG.pulse.palette.body.color), base: 0.2, amp: 0.3, speed: 2.3, speed2: 5.9 }).setPulse(1); // I557 (ST-523): core glow (webgpu arm only)

  /** sync(pulseField, t, motionOff): place the pool; the core ramps its
   *  emissive through the telegraph (RM-safe, never a strobe) and the ring
   *  is hidden until the final 0.4 s of the telegraph, then expands at
   *  ringR / 0.76 with a fading opacity. */
  function sync(field, t, motionOff) {
    const s = CONFIG.pulse;
    const teleWin = Math.min(0.4, s.telegraphDur);
    let i = 0;
    for (const b of field.pulses) {
      if (b.dead || i >= POOL) continue;
      const g = pool[i];
      g.position.set(b.pos.x, 0.5, b.pos.y);
      const cm = coreMats[i];
      const tele = (b.state === 'telegraph') ? Math.min(1, b.t / s.telegraphDur) : (b.state === 'ring' ? 0 : 0);
      const hf = b.hitFlash || 0;
      cm.emissiveIntensity = 0.25 + 1.1 * tele + hf * 1.4; // telegraph ramp + hit bump (aegis negFlash pattern)
      const rm = ringMats[i];
      const ring = g.children[1];
      if (b.state === 'telegraph') { // visible only in the final 0.4 s, ramping body -> 0xff3b30
        const teleRamp = Math.max(0, (b.t - (s.telegraphDur - teleWin)) / teleWin);
        ring.visible = teleRamp > 0;
        ring.scale.set(1, 1, 1);
        rm.color.setRGB(
          ringBaseColor.r + (TELE.r - ringBaseColor.r) * teleRamp,
          ringBaseColor.g + (TELE.g - ringBaseColor.g) * teleRamp,
          ringBaseColor.b + (TELE.b - ringBaseColor.b) * teleRamp);
        rm.opacity = 0.55 + 0.3 * teleRamp;
      } else if (b.state === 'ring') { // identity hue, expanding, fading out
        ring.visible = true;
        ring.scale.set(b.ringR / RING_BASE_R, 1, b.ringR / RING_BASE_R);
        rm.color.copy(ringBaseColor);
        rm.opacity = Math.max(0, 0.85 * (1 - b.ringR / s.ringMax));
      } else { // drift + idle: hidden
        ring.visible = false;
      }
      const sc = Math.min(1, b.age / s.enterDur) * 0.6 + 0.4; // enter materialize (RM-safe)
      g.scale.setScalar(sc);
      g.visible = true;
      i++;
    }
    for (; i < POOL; i++) pool[i].visible = false;
  }

  function useGLB(obj) {
    let core = null, ring = null;
    obj.traverse((o) => {
      if (!o.isMesh) return;
      const n = o.name || '';
      if (/ring/i.test(n)) { if (!ring) ring = o; }
      else if (/core/i.test(n)) { if (!core) core = o; }
      else if (!core) core = o;
    });
    if (core) { coreGeo = ensureColor(core.geometry); for (const g of pool) { const m = g.children[0]; if (m) m.geometry = coreGeo; } }
    if (ring) { ringGeo = ensureColor(ring.geometry); for (const g of pool) { const m = g.children[1]; if (m) m.geometry = ringGeo; } }
  }

  return { sync, pool, useGLB };
}
