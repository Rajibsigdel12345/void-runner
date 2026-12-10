// ST-716 (E124): SWEEP FX - render-only presentation for the core SweepField
// (src/core/sweep.js). No assets: a procedural thin sector (one Mesh = one
// draw call) + a leading-edge bracket tick. COLD register (0x5cffc8 mint) -
// the band-3 "The Updraft" accent. Hidden at rest = +0 draw calls. The sim
// is deterministic; this module only plays the phase the core reports.
//
// World mapping mirrors gateFx: game (x, y) -> world (x, 0, z = y). The
// sector's local alpha maps to world game-angle (aim - alpha) after the
// x-rotation, so aiming the blade at game-angle a = group.rotation.y = -a
// centers the band on [a - bladeHalf, a + bladeHalf] (matches contains()).
import * as THREE from "three";
import { CONFIG } from "../core/config.js";
import { telPulse, bandFlash } from "./fxGrammar.js";

const TAU = Math.PI * 2;
const FADE = 1.0; // mirrors the core fade length (frozen)
const SWEEP_OPACITY = 0.7; // blade glow while sweeping

export function createSweepFx(scene) {
  const C = CONFIG.sweep;
  const R = C.radius;
  const HALF = C.bladeHalf; // sector half-width (rad); full band 2*bladeHalf

  const group = new THREE.Group();
  const bladeGroup = new THREE.Group(); // aims the blade via rotation.y

  // thin sector (a pie slice of width 2*bladeHalf, radius R) - the blade
  const bladeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.color).multiplyScalar(C.renderLumaGain),
    transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
    side: THREE.DoubleSide, forceSinglePass: true }); // I759: additive + DoubleSide double-passes on r187; the flat non-overlapping slice renders identically in one pass
  const blade = new THREE.Mesh(new THREE.CircleGeometry(R, 28, -HALF, 2 * HALF), bladeMat);
  blade.rotation.x = -Math.PI / 2;
  blade.position.y = 0.12;
  blade.frustumCulled = false;
  bladeGroup.add(blade);

  // leading-edge bracket tick (telegraph-only: marks the sweep start + direction)
  const bracketMat = new THREE.MeshBasicMaterial({ color: 0x5cffc8, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false });
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.15, 2.4), bracketMat);
  bracket.frustumCulled = false;
  bracket.position.y = 0.15;

  let phase = "idle"; // idle | telegraph | sweep | fade
  let startA = 0;
  let dir = 1;
  let t = 0;
  let finalBlade = 0; // frozen blade angle during the fade

  function placeBracket(a) {
    bracket.position.set(Math.cos(a) * R, 0.15, Math.sin(a) * R);
    bracket.rotation.y = -a; // local +Z -> tangential
  }

  function aim(a) { bladeGroup.rotation.y = -a; }

  function onTelegraph(startAngle, d) { startA = startAngle; dir = d; t = 0; aim(startAngle);
    placeBracket(startA + dir * HALF); phase = "telegraph"; group.visible = true; }
  function onSweep(startAngle, d) { startA = startAngle; dir = d; t = 0; phase = "sweep"; group.visible = true; }
  function onFade() { phase = "fade"; t = 0; finalBlade = startA + dir * C.arc; aim(finalBlade); }
  function onEnd() { hide(); }
  function hide() {
    phase = "idle"; t = 0; group.visible = false;
    bladeMat.opacity = 0; bracketMat.opacity = 0;
  }

  function update(dt) {
    if (phase === "idle") return;
    t += dt;
    if (phase === "telegraph") {
      aim(startA); // ghost blade at the sweep start
      const u = Math.min(1, t / C.telegraph);
      const pulse = telPulse(t, C.telegraph); // E138: 2.5 -> 2 + band-flash form
      bladeMat.opacity = bandFlash(u, pulse);
      bracketMat.opacity = 0.8;
    } else if (phase === "sweep") {
      const p = Math.min(t, C.arc / C.spinRate); // radians swept so far
      const a = startA + dir * (C.spinRate * p);
      aim(a);
      bladeMat.opacity = SWEEP_OPACITY;
      bracketMat.opacity = 0;
    } else if (phase === "fade") {
      aim(finalBlade);
      const u = Math.max(0, 1 - t / FADE);
      bladeMat.opacity = SWEEP_OPACITY * u;
      bracketMat.opacity = 0;
      if (t >= FADE) hide();
    }
  }

  group.add(bladeGroup, bracket);
  group.visible = false;
  scene.add(group);

  return { group, onTelegraph, onSweep, onFade, onEnd, hide, update,
    state: () => ({ phase, startAngle: startA, dir, visible: group.visible }),
    blade, bladeMat };
}
