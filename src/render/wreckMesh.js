// ST-689 (E119): WRECK - the drifting station wreck rendering (band-1 "Debris
// Sea" ember-tinted dark iron). Three GLB nodes (hull / debris / core) grouped
// at identity part-space; the group spins around +Y (glTF +Y = scene Y, so the
// wreck's horizontal ring stays horizontal). No per-instance material state
// (pure drift: no telegraph, no hit flash - bullets are absorbed and the ship
// hit runs the ship's own invuln flash), so ONE shared material serves the whole
// pool (in-code materials kept - I220 / bulwarkMesh precedent; the GLB COLOR_0
// value bakes multiply through vertexColors). Procedural fallback (slab + plate
// + core column) baked at the GLB extents (I737 probe WITH MEASUREMENT: hull
// 6.70 x 1.93 x 6.70 / debris 10.37 x 1.65 x 10.15 / core 1.39 x 0.79 x 1.31,
// all centred on the X origin).
import * as THREE from 'three';
import { CONFIG } from '../core/config.js';
import { standardMat, isWebGPU } from './fxArm.js';
import { applyTSLGlow } from './tslMaterials.js';

const ENTER = 1.0; // s: enter materialize (RM-safe ramp, render-side constant)
const Y = 0.4; // scene-Y hover (the wreck drifts just above the floor plane)

function ensureColor(geo) {
  if (!geo.hasAttribute('color')) {
    const col = new Float32Array(geo.attributes.position.count * 3).fill(1);
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  return geo;
}

function bakeHullGeometry() {
  const geo = new THREE.BoxGeometry(6.70, 1.93, 6.70); // I737 probe: GLB VR_Wreck_Hull extents (centred)
  geo.computeVertexNormals();
  return ensureColor(geo);
}

function bakeDebrisGeometry() {
  const geo = new THREE.BoxGeometry(10.37, 1.65, 10.15); // I737 probe: GLB VR_Wreck_Debris extents (centred)
  geo.computeVertexNormals();
  return geo;
}

function bakeCoreGeometry() {
  const geo = new THREE.BoxGeometry(1.39, 0.79, 1.31); // I737 probe: GLB VR_Wreck_Core extents (centred)
  geo.computeVertexNormals();
  return geo;
}

export function createWreckRenderer(scene) {
  const POOL = CONFIG.wreck.maxConcurrent + 1; // cap 1 + 1 spare
  let hullGeo = bakeHullGeometry(); // reassigned by useGLB when the wreck GLB resolves
  let debrisGeo = bakeDebrisGeometry();
  let coreGeo = bakeCoreGeometry();
  const mat = standardMat({
    color: new THREE.Color(CONFIG.wreck.palette.body.color).multiplyScalar(CONFIG.wreck.renderLumaGain), // I737 rendered-luma gate
    roughness: 0.7, metalness: 0.5, flatShading: true, vertexColors: true,
    emissive: 0x241205, emissiveIntensity: 0.3, // faint ember (RM-safe static)
  });
  const pool = [];
  for (let i = 0; i < POOL; i++) {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(hullGeo, mat);
    const debris = new THREE.Mesh(debrisGeo, mat);
    const core = new THREE.Mesh(coreGeo, mat);
    g.add(hull); g.add(debris); g.add(core); // all at the origin (identity part-space)
    g.visible = false;
    scene.add(g);
    pool.push(g);
  }

  if (isWebGPU()) applyTSLGlow(mat, { color: new THREE.Color(CONFIG.wreck.palette.accent), base: 0.12, amp: 0.18, speed: 1.1, speed2: 2.9 }).setPulse(1); // I557 pattern: faint ember core glow (webgpu arm only)

  /** sync(wreckField, t, motionOff): place + spin the pool. The spin is
   *  w.spin * w.age around +Y (RM-safe: a slow steady rotation, no flashes). */
  function sync(field, t, motionOff) {
    let i = 0;
    for (const w of field.wrecks) {
      if (w.dead || i >= POOL) continue;
      const g = pool[i];
      g.position.set(w.pos.x, Y, w.pos.y);
      g.rotation.y = w.spin * w.age;
      const sc = Math.min(1, w.age / ENTER) * 0.6 + 0.4; // enter materialize (RM-safe)
      g.scale.setScalar(sc);
      g.visible = true;
      i++;
    }
    for (; i < POOL; i++) pool[i].visible = false;
  }

  function useGLB(obj) {
    let hull = null, debris = null, core = null;
    obj.traverse((o) => {
      if (!o.isMesh) return;
      const n = o.name || '';
      if (/hull/i.test(n)) { if (!hull) hull = o; }
      else if (/debris/i.test(n)) { if (!debris) debris = o; }
      else if (/core/i.test(n)) { if (!core) core = o; }
    });
    if (hull) { hullGeo = ensureColor(hull.geometry); for (const g of pool) { const m = g.children[0]; if (m) m.geometry = hullGeo; } }
    if (debris) { debrisGeo = ensureColor(debris.geometry); for (const g of pool) { const m = g.children[1]; if (m) m.geometry = debrisGeo; } }
    if (core) { coreGeo = ensureColor(core.geometry); for (const g of pool) { const m = g.children[2]; if (m) m.geometry = coreGeo; } }
  }

  return { sync, pool, useGLB };
}
