// ST-715 (E124, I763): WIND TURBINE - band-3 "The Updraft" scenery (w40+, endless-only).
// A single GLB (assets/turbine.glb, 3 flat VR_Turbine_* parts: Base 526 / Nacelle 90 /
// Rotor 420 = 1036 t, root scale 0.45, Nacelle child at (0,82,0), Rotor grand-child at
// (0,0,4.4)) re-parented into a Group at (radius, y, 0). The group NEVER rotates - only
// the Rotor child spins around its local Z (the 26 hub verts sit at the Rotor node's
// local origin, so local-Z rotation sweeps the blades around the hub). NO collision,
// NO hp, NO SFX, NO procedural fallback (scenery, not a sim pool): GLB load-fail =
// nothing drawn. Each part gets its own flat material so the weathered white tower,
// nacelle and blades can each sit in the band-3 green register. Render-only - zero core sim.
// SOURCE: "Three Blade Wind Turbine" by vinish.dev, CC BY 4.0 (adopted from the
// solar-and-wind-power pack; adapted to the 3-part VR_Turbine_* contract: LED_Red prim
// dropped, textures dropped, meshopt-simplified; I609 EXT_meshopt_compressed).
import * as THREE from 'three';
import { CONFIG } from '../core/config.js';
import { standardMat } from './fxArm.js';

const PARTS = ['Base', 'Nacelle', 'Rotor'];

export function createTurbineRenderer(scene) {
  const C = CONFIG.turbine;
  const gain = C.renderLumaGain;
  const mats = {};
  for (const p of PARTS) {
    mats[p] = standardMat({
      color: new THREE.Color(C.partColors[p]).multiplyScalar(gain), // I763 rendered-luma gate
      roughness: 0.85, metalness: 0.1, flatShading: true,
      emissive: 0x0a0f0e,
      emissiveIntensity: 0.22,
    });
  }
  const group = new THREE.Group();
  group.position.set(C.radius, C.y, 0);
  group.visible = false;
  scene.add(group);
  let rotor = null;
  let spinAcc = 0;
  let ready = false;

  /** update(dt, bandActive, motionOff): gate visibility + accumulate the Rotor local-Z
   *  spin (RM-safe: frozen under reduced motion; the group itself never rotates). */
  function update(dt, bandActive, motionOff) {
    group.visible = bandActive && ready;
    if (motionOff || !ready || !rotor) return;
    spinAcc += C.spin * dt;
    rotor.rotation.z = spinAcc;
  }

  function useGLB(obj) {
    // GLTFLoader keeps the GLB node hierarchy: Base (root, carries the 0.45 scale)
    // -> Nacelle child -> Rotor grand-child, each a single-primitive mesh, so a full
    // traverse anchors on the part names (the planetMesh obj.children loop would miss
    // the grand-child Rotor).
    obj.traverse((o) => {
      if (!o.isMesh) return;
      const n = (o.name || '').toLowerCase();
      for (const p of PARTS) {
        if (n === 'vr_turbine_' + p.toLowerCase()) {
          o.material = mats[p];
          if (p === 'Rotor') rotor = o;
        }
      }
    });
    group.add(obj);
    ready = true;
  }
  function state() {
    return { visible: group.visible, ready, rotor: !!rotor, spin: spinAcc, radius: C.radius, y: C.y, bandFirstWave: C.bandFirstWave, gain, pos: [group.position.x, group.position.y, group.position.z] };
  }

  return { update, useGLB, state, group, mats };
}
