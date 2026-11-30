// ST-706 (E122, I754): RUINED STATION - band-1 scenery (w20+, endless-only).
// A single GLB (assets/station.glb, 6 flat VR_Station_* part nodes at identity
// part-space) re-parented into a Group at (radius, y, 0); the group spins around
// its own +Y (slow, RM-frozen). NO collision, NO hp, NO SFX, NO procedural
// fallback (scenery, not a sim pool): GLB load-fail = nothing drawn. Each part
// gets its own material (no COLOR_0 in the GLB) so the ember Window can carry
// its own emissive while the iron hull stays dark. Render-only - zero core sim.
import * as THREE from 'three';
import { CONFIG } from '../core/config.js';
import { standardMat, isWebGPU } from './fxArm.js';
import { applyTSLGlow } from './tslMaterials.js';

const PARTS = ['Hull', 'Panel', 'Struct', 'Port', 'Solar', 'Window'];

export function createStationRenderer(scene) {
  const C = CONFIG.station;
  const gain = C.renderLumaGain;
  const mats = {};
  for (const p of PARTS) {
    const isWin = p === 'Window';
    mats[p] = standardMat({
      color: new THREE.Color(C.partColors[p]).multiplyScalar(gain), // I754 rendered-luma gate
      roughness: 0.7, metalness: 0.5, flatShading: true,
      emissive: isWin ? 0xffb457 : 0x241205, // ember window glow vs faint-iron body
      emissiveIntensity: isWin ? 0.6 : 0.3,
    });
  }
  const group = new THREE.Group();
  group.position.set(C.radius, C.y, 0);
  group.visible = false;
  scene.add(group);
  let spinAcc = 0;
  let ready = false;

  if (isWebGPU()) applyTSLGlow(mats.Window, { color: new THREE.Color(C.palette.accent), base: 0.12, amp: 0.18, speed: 1.1, speed2: 2.9 }).setPulse(1); // I557 pattern: ember window glow (webgpu arm only)

  /** update(dt, bandActive, motionOff): gate visibility + accumulate the local
   *  +Y spin (RM-safe: frozen under reduced motion). */
  function update(dt, bandActive, motionOff) {
    group.visible = bandActive && ready;
    if (motionOff || !ready) return;
    spinAcc += C.spin * dt;
    group.rotation.y = spinAcc;
  }

  function useGLB(obj) {
    obj.traverse((o) => {
      if (!o.isMesh) return;
      const n = o.name || '';
      for (const p of PARTS) {
        if (n === 'VR_Station_' + p || n === p || new RegExp('\\b' + p + '\\b', 'i').test(n)) { o.material = mats[p]; break; }
      }
    });
    group.add(obj);
    ready = true;
  }

  function state() {
    return { visible: group.visible, ready, spin: spinAcc, radius: C.radius, y: C.y, bandFirstWave: C.bandFirstWave, gain, pos: [group.position.x, group.position.y, group.position.z] };
  }

  return { update, useGLB, state, group, mats };
}
