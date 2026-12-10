// ST-720 (E125): SHOCK FX - render-only presentation for the core ShockField
// (src/core/shock.js). No assets: a procedural vertical ring (one open-ended
// cylinder scaled x/z to r(t) = one draw call) + a ghost anchor marker for
// the telegraph. PALE MINT register (0xd8ffe8 x gain) - the band-3 "The
// Updraft" accent family. Hidden at rest = +0 draw calls. The sim is
// deterministic; this module only plays the phase the core reports.
//
// World mapping mirrors gateFx/sweepFx: game (x, y) -> world (x, 0, z = y).
import * as THREE from "three";
import { CONFIG } from "../core/config.js";
import { telPulse, bandFlash } from "./fxGrammar.js";

const FADE = 0.8; // mirrors the core fade length (frozen)
const RING_OPACITY = 0.55; // wall glow while expanding

export function createShockFx(scene) {
  const C = CONFIG.shock;

  const group = new THREE.Group();

  // the expanding wall: a unit open-ended cylinder scaled x/z to r(t)
  const wallMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.color).multiplyScalar(C.renderLumaGain),
    transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
    side: THREE.DoubleSide, forceSinglePass: true }); // additive + DoubleSide double-passes on r187; the flat wall renders identically in one pass
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.9, 48, 1, true), wallMat);
  wall.position.y = 0.45;
  wall.frustumCulled = false;

  // the ghost anchor marker (telegraph-only: marks where the ring will spawn)
  const ghostMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.color).multiplyScalar(C.renderLumaGain),
    transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
    side: THREE.DoubleSide, forceSinglePass: true });
  const ghost = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.0, 24), ghostMat);
  ghost.rotation.x = -Math.PI / 2;
  ghost.frustumCulled = false;

  let phase = "idle"; // idle | telegraph | expand | fade
  let ax = 0, ay = 0;
  let t = 0;

  function placeAnchor() { ghost.position.set(ax, 0.12, ay); }

  function onTelegraph(data) {
    ax = data.anchor.x; ay = data.anchor.y;
    t = 0; placeAnchor();
    wall.position.set(ax, 0.45, ay);
    wall.scale.set(C.r0, 1, C.r0);
    phase = "telegraph"; group.visible = true;
  }
  function onExpand(data) {
    ax = data.anchor.x; ay = data.anchor.y;
    t = 0; placeAnchor();
    wall.position.set(ax, 0.45, ay);
    phase = "expand"; group.visible = true;
  }
  function onFade() { phase = "fade"; t = 0; ghostMat.opacity = 0; }
  function onEnd() { hide(); }
  function hide() {
    phase = "idle"; t = 0; group.visible = false;
    wallMat.opacity = 0; ghostMat.opacity = 0;
  }

  function update(dt) {
    if (phase === "idle") return;
    t += dt;
    if (phase === "telegraph") {
      const u = Math.min(1, t / C.telegraph);
      const pulse = telPulse(t, C.telegraph); // E138: 2.5 -> 2 + band-flash form
      ghostMat.opacity = bandFlash(u, pulse);
      wallMat.opacity = 0;
    } else if (phase === "expand") {
      const p = Math.min(1, t / C.expandDur);
      const r = C.r0 + (C.r1 - C.r0) * p;
      wall.scale.set(r, 1, r);
      wallMat.opacity = RING_OPACITY * (1 - 0.25 * p); // thins slightly as it spreads
      ghostMat.opacity = 0;
    } else if (phase === "fade") {
      const u = Math.max(0, 1 - t / FADE);
      wallMat.opacity = RING_OPACITY * u;
      if (t >= FADE) hide();
    }
  }

  group.add(wall, ghost);
  group.visible = false;
  scene.add(group);

  return { group, onTelegraph, onExpand, onFade, onEnd, hide, update,
    state: () => ({ phase, anchor: { x: ax, y: ay }, visible: group.visible }),
    wall, wallMat };
}
