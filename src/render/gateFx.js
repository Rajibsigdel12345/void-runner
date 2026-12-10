// ST-711 (E123): DEBRIS GATE FX - render-only presentation for the core
// GateField (src/core/gate.js). No assets: procedural ghost arc + gap
// brackets + 8-seg torus-chunk pillars (one InstancedMesh = one draw call).
// COLD register (0x3a3f55 iron, 0x8f9dcf/0xcfd8ff ghosts) - the band-2
// "The Hollow" accent. Hidden at rest = +0 draw calls. The sim is
// deterministic; this module only plays the phase the core reports.
import * as THREE from "three";
import { CONFIG } from "../core/config.js";
import { standardMat } from "./fxArm.js";
import { telPulse, bandFlash } from "./fxGrammar.js";

const TAU = Math.PI * 2;
const FADE = 1.0; // mirrors the core fade length (frozen)

export function createGateFx(scene) {
  const C = CONFIG.gate;
  const R = C.ringRadius;
  const COV = TAU - 2 * C.gapHalf; // covered arc (rad)
  const N = 26; // collider count (deterministic; mirrors gateColliders)

  const group = new THREE.Group();

  // ghost arc (rebuilt once per layout at telegraph)
  const arcMat = new THREE.MeshBasicMaterial({ color: 0x8f9dcf, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }); // I759: r187 double-passes transparent+DoubleSide (back then front = 2 draw calls); the ghost arc is a flat non-self-overlapping additive ring (depthWrite false) -> single pass renders identically, saves 1 call
  const arc = new THREE.Mesh(makeArc(0), arcMat);
  arc.rotation.x = -Math.PI / 2;
  arc.position.y = 0.1;
  arc.frustumCulled = false;

  // gap brackets at the two gap edges (long axis tangential)
  const bracketMat = new THREE.MeshBasicMaterial({ color: 0xcfd8ff, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false });
  const bracketGeo = new THREE.BoxGeometry(0.25, 0.15, 2.4);
  const bracketL = new THREE.Mesh(bracketGeo, bracketMat);
  const bracketR = new THREE.Mesh(bracketGeo, bracketMat);
  bracketL.frustumCulled = bracketR.frustumCulled = false;
  bracketL.position.y = bracketR.position.y = 0.15;

  // solid pillars: 8-seg torus-chunk (96 t) x 26 in ONE InstancedMesh
  const pillarMat = standardMat({
    color: new THREE.Color(C.color).multiplyScalar(C.renderLumaGain), // I759 rendered-luma gate
    roughness: 0.7, metalness: 0.5, flatShading: true, transparent: true, opacity: 1
  });
  const pillars = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.9, 0.5, 6, 8, 1.9), pillarMat, N);
  pillars.frustumCulled = false;
  pillars.visible = false;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);

  function makeArc(thetaStart) {
    return new THREE.RingGeometry(R - 1.1, R + 1.1, 96, 1, thetaStart, COV);
  }

  /** World mapping: game (x, y) -> world (x, 0, z = y). RingGeometry local
   *  alpha maps to world game-angle -alpha after the x-rotation, so the
   *  covered world arc [th0, th1] uses thetaStart = -th1 (mod TAU). */
  function layout(ga) {
    gapA = ga;
    const th0 = ga + C.gapHalf;          // first collider edge
    const th1 = ga + TAU - C.gapHalf;    // last collider edge (wrapped)
    arc.geometry.dispose();
    arc.geometry = makeArc( mod(-th1) );
    placeBracket(bracketL, ga - C.gapHalf);
    placeBracket(bracketR, ga + C.gapHalf);
    for (let i = 0; i < N; i++) {
      const a = ga + C.gapHalf + i * ((2 * C.colliderR * C.stepFactor) / R);
      P.set(Math.cos(a) * R, 0.9, Math.sin(a) * R);
      Q.setFromEuler(new THREE.Euler(0, -a, 0));
      M4.compose(P, Q, S);
      pillars.setMatrixAt(i, M4);
    }
    pillars.instanceMatrix.needsUpdate = true;
  }

  function placeBracket(m, a) {
    m.position.set(Math.cos(a) * R, 0.15, Math.sin(a) * R);
    m.rotation.y = -a; // local +Z -> tangential
  }

  function mod(x) { const v = x % TAU; return v < 0 ? v + TAU : v; }

  let phase = "idle"; // idle | telegraph | solid | fade
  let gapA = 0;
  let t = 0;

  function onTelegraph(ga) { layout(ga); phase = "telegraph"; t = 0; group.visible = true; pillars.visible = false; }
  function onSolid(ga) { phase = "solid"; t = 0; group.visible = true; pillars.visible = true; }
  function onFade() { phase = "fade"; t = 0; }
  function onEnd() { hide(); }
  function hide() {
    phase = "idle"; t = 0; group.visible = false; pillars.visible = false;
    arcMat.opacity = 0; bracketMat.opacity = 0; pillarMat.opacity = 1;
  }

  function update(dt) {
    if (phase === "idle") return;
    t += dt;
    if (phase === "telegraph") {
      const u = Math.min(1, t / C.telegraph);
      const pulse = telPulse(t, C.telegraph); // E138: 2.5 -> 2 + band-flash form
      arcMat.opacity = bandFlash(u, pulse);
      bracketMat.opacity = 0.8;
    } else if (phase === "solid") {
      arcMat.opacity = 0.15;
      bracketMat.opacity = 0.5;
    } else if (phase === "fade") {
      const u = Math.max(0, 1 - t / FADE);
      arcMat.opacity = 0.15 * u;
      bracketMat.opacity = 0.5 * u;
      pillarMat.opacity = u;
      if (t >= FADE) hide();
    }
  }

  group.add(arc, bracketL, bracketR, pillars);
  group.visible = false;
  scene.add(group);

  return { group, onTelegraph, onSolid, onFade, onEnd, hide, update,
    state: () => ({ phase, gapAngle: gapA, n: N, visible: group.visible }),
    pillars, pillarMat, layout };
}
