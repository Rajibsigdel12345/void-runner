// ST-724 (E128 P2): CHASM FX - render-only presentation for the core
// ChasmField (src/core/chasm.js). No assets: a procedural dark pit disc +
// a glowing edge ring (2 meshes, +0 draw calls at rest, +2 while live).
// PALE ICE register (0xcfd8ff x gain) - the band-2 "The Hollow" cold
// accent family (spec pre-validated). Hidden at rest = +0 draw calls. The
// sim is deterministic; this module only plays the phase the core reports.
//
// Asset-store fallback: documented - no store asset fit the pit-opening
// geometry (I778 recon: all Blender asset libraries OFF; I759/I764/I768/
// I773/I774 procedural precedent).
//
// World mapping mirrors shockFx: game (x, y) -> world (x, 0, z = y).
import * as THREE from "three";
import { telPulse } from "./fxGrammar.js";
import { CONFIG } from "../core/config.js";

const CLOSE = 0.8; // mirrors the core close length (frozen)

function makePitTexture() {
  const size = 128;
  const cv = document.createElement("canvas");
  cv.width = size; cv.height = size;
  const ctx = cv.getContext("2d");
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "#010204");
  g.addColorStop(0.72, "#04070e");
  g.addColorStop(1, "#101b2e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(cv);
}

export function createChasmFx(scene) {
  const C = CONFIG.chasm;

  const group = new THREE.Group();

  // the pit disc: a dark hole in the floor (normal blend, radial gradient)
  const pitMat = new THREE.MeshBasicMaterial({ map: makePitTexture(), transparent: true, opacity: 0, depthWrite: false });
  const pit = new THREE.Mesh(new THREE.CircleGeometry(C.pitRadius, 48), pitMat);
  pit.rotation.x = -Math.PI / 2;
  pit.frustumCulled = false;

  // the edge ring: glowing ice rim; doubles as the telegraph warning
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.color).multiplyScalar(C.renderLumaGain),
    transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
    side: THREE.DoubleSide, forceSinglePass: true }); // additive + DoubleSide double-passes on r187; the flat ring renders identically in one pass
  const ring = new THREE.Mesh(new THREE.RingGeometry(C.pitRadius * 0.82, C.pitRadius, 48), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.frustumCulled = false;

  let phase = "idle"; // idle | telegraph | open | close
  let ax = 0, ay = 0;
  let t = 0;

  function placeAnchor() {
    pit.position.set(ax, 0.03, ay);
    ring.position.set(ax, 0.08, ay);
  }

  function onOpen(data) { // core chasmOpen: the telegraph (warning ring, pit still dark)
    ax = data.anchor.x; ay = data.anchor.y;
    t = 0; placeAnchor();
    phase = "telegraph"; group.visible = true;
  }
  function onExpand(data) { // core chasmExpand: the pit opens
    ax = data.anchor.x; ay = data.anchor.y;
    t = 0; placeAnchor();
    phase = "open"; group.visible = true;
  }
  function onClose() { phase = "close"; t = 0; }
  function onEnd() { hide(); }
  function hide() {
    phase = "idle"; t = 0; group.visible = false;
    pitMat.opacity = 0; ringMat.opacity = 0;
  }

  function update(dt) {
    if (phase === "idle") return;
    t += dt;
    if (phase === "telegraph") {
      const u = Math.min(1, t / C.telegraph);
      const pulse = telPulse(t, C.telegraph); // E138: 3 -> 2, one heartbeat for danger
      ringMat.opacity = (0.25 + 0.45 * u) * (1 - 0.5 * pulse);
      pitMat.opacity = 0;
    } else if (phase === "open") {
      const ramp = Math.min(1, t / 0.25);
      pitMat.opacity = ramp;
      ringMat.opacity = ramp * (0.8 + 0.2 * Math.sin(t * 4));
    } else if (phase === "close") {
      const u = Math.max(0, 1 - t / CLOSE);
      pitMat.opacity = u;
      ringMat.opacity = 0.8 * u;
      if (t >= CLOSE) hide();
    }
  }

  group.add(pit, ring);
  group.visible = false;
  scene.add(group);

  return { group, onOpen, onExpand, onClose, onEnd, hide, update,
    state: () => ({ phase, anchor: { x: ax, y: ay }, visible: group.visible }),
    pit, pitMat, ring, ringMat };
}
