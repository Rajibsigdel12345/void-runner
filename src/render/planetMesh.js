// ST-710 (E123, I758): DISTANT PLANET - band-2 "The Hollow" scenery (w28+, endless-only).
// A single GLB (assets/planet.glb, 3 flat VR_Planet_* part nodes at identity part-space:
// Body 320 / Ring 672 / Moon 80 = 1072 t) re-parented into a Group at (radius, y, 0); the
// group spins around its own +Y (very slow, RM-frozen). NO collision, NO hp, NO SFX, NO
// procedural fallback (scenery, not a sim pool): GLB load-fail = nothing drawn. Each part
// gets its own flat material (no COLOR_0 in the GLB) so the cold-slate gas body, the faint
// ring and the moon can each sit in the band-2 cold register. Render-only - zero core sim.
// SOURCE: "Low Poly Ringed Planet" by vinish.dev, CC BY 4.0 (adopted + lightly adapted to the
// 3-part VR_Planet_* contract; I609 EXT_meshopt_compressed). No TSL glow (no glowing element).
import * as THREE from 'three';
import { CONFIG } from '../core/config.js';
import { standardMat } from './fxArm.js';

const PARTS = ['Body', 'Ring', 'Moon'];

export function createPlanetRenderer(scene) {
  const C = CONFIG.planet;
  const gain = C.renderLumaGain;
  const mats = {};
  for (const p of PARTS) {
    const isMoon = p === 'Moon';
    mats[p] = standardMat({
      color: new THREE.Color(C.partColors[p]).multiplyScalar(gain), // I758 rendered-luma gate
      roughness: 0.85, metalness: 0.15, flatShading: true,
      emissive: isMoon ? 0x1a2234 : 0x0c111c, // faint cold moonlight vs near-black body/ring
      emissiveIntensity: isMoon ? 0.4 : 0.22,
    });
  }
  const group = new THREE.Group();
  group.position.set(C.radius, C.y, 0);
  group.visible = false;
  scene.add(group);
  let spinAcc = 0;
  let ready = false;

  /** update(dt, bandActive, motionOff): gate visibility + accumulate the local
   *  +Y spin (RM-safe: frozen under reduced motion). */
  function update(dt, bandActive, motionOff) {
    group.visible = bandActive && ready;
    if (motionOff || !ready) return;
    spinAcc += C.spin * dt;
    group.rotation.y = spinAcc;
  }

  function useGLB(obj) {
    // GLTFLoader turns multi-primitive part nodes into Groups whose child
    // meshes are named "<part>_<i>" (VR_Planet_Body_0..3), so anchor on the part
    // node and reassign every descendant mesh to the part material.
    for (const p of PARTS) {
      const want = 'vr_planet_' + p.toLowerCase();
      for (const c of obj.children) {
        const cn = (c.name || '').toLowerCase();
        if (cn === want || cn.startsWith(want + '_') || cn === p.toLowerCase()) {
          c.traverse((o) => { if (o.isMesh) o.material = mats[p]; });
        }
      }
    }
    group.add(obj);
    ready = true;
  }
  function state() {
    return { visible: group.visible, ready, spin: spinAcc, radius: C.radius, y: C.y, bandFirstWave: C.bandFirstWave, gain, pos: [group.position.x, group.position.y, group.position.z] };
  }

  return { update, useGLB, state, group, mats };
}
