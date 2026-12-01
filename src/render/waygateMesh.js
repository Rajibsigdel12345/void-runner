// ST-719 (E125, I767): CRYSTAL WAYGATE - band-0 "Nebula Drift" scenery (w10-19, endless-only).
// A single GLB (assets/waygate.glb, 3 flat VR_Waygate_* parts: Frame 1,344 / Crystal 432 /
// Beam 160 = 1,936 t, root scale [3,3,3] baked in the GLB: Frame root at (0, 0.00858, 0)
// carries the ring, Crystal + Beam children at local origin) re-parented into a Group at
// (radius, y, 0). The group NEVER rotates - only the Frame child spins around its local Y
// (the ring's axis is local Y; crystal + beam sit static inside the turning ring). NO
// collision, NO hp, NO SFX, NO procedural fallback (scenery, not a sim pool): GLB
// load-fail = nothing drawn. Each part gets its own flat material so the stone ring,
// crystal cluster and beam can each sit in the band-0 violet register. Render-only -
// zero core sim.
// SOURCE: "Crystal Waygate" by vinish.dev, CC BY 4.0 (adapted to the 3-part
// VR_Waygate_* contract: Glow_Green prim dropped, textures dropped, Stone + Stone_Dark
// merged into the Frame; I609 EXT_meshopt_compressed).
import * as THREE from 'three';
import { CONFIG } from '../core/config.js';
import { standardMat } from './fxArm.js';

const PARTS = ['Frame', 'Crystal', 'Beam'];

export function createWaygateRenderer(scene) {
  const C = CONFIG.waygate;
  const gain = C.renderLumaGain;
  const mats = {};
  for (const p of PARTS) {
    mats[p] = standardMat({
      color: new THREE.Color(C.partColors[p]).multiplyScalar(gain), // I767 rendered-luma gate
      roughness: 0.85, metalness: 0.1, flatShading: true,
      emissive: 0x0a0f14,
      emissiveIntensity: 0.22,
    });
  }
  const group = new THREE.Group();
  group.position.set(C.radius, C.y, 0);
  group.visible = false;
  scene.add(group);
  let frame = null;
  let spinAcc = 0;
  let ready = false;

  /** update(dt, bandActive, motionOff): gate visibility + accumulate the Frame local-Y
   *  spin (RM-safe: frozen under reduced motion; the group itself never rotates). */
  function update(dt, bandActive, motionOff) {
    group.visible = bandActive && ready;
    if (motionOff || !ready || !frame) return;
    spinAcc += C.spin * dt;
    frame.rotation.y = spinAcc;
  }

  function useGLB(obj) {
    // GLTFLoader keeps the GLB node hierarchy: Frame (root, carries the [3,3,3] scale)
    // -> Crystal + Beam children, each a single-primitive mesh, so a full traverse
    // anchors on the part names.
    obj.traverse((o) => {
      if (!o.isMesh) return;
      const n = (o.name || '').toLowerCase();
      for (const p of PARTS) {
        if (n === 'vr_waygate_' + p.toLowerCase()) {
          o.material = mats[p];
          if (p === 'Frame') frame = o;
        }
      }
    });
    group.add(obj);
    ready = true;
  }
  function state() {
    return { visible: group.visible, ready, frame: !!frame, spin: spinAcc, radius: C.radius, y: C.y, bandFirstWave: C.bandFirstWave, bandLastWave: C.bandLastWave, gain, pos: [group.position.x, group.position.y, group.position.z] };
  }

  return { update, useGLB, state, group, mats };
}
