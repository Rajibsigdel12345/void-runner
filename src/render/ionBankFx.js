// ST-723 (E127): ION BANK FX - render-only presentation for the core
// IonBankField (src/core/ionBank.js). No assets: a procedural soft additive
// gas disc (two horizontal PlaneGeometry meshes sharing the starfield glow
// canvas radial gradient, AdditiveBlending, depthWrite off). BAND-0 VIOLET
// register (0xa98aff x gain) - the "Nebula Drift" identity, distinct from the
// waygate crystal 0x8a7dff. Hidden at rest = +0 draw calls; +2 while a bank is
// live. The sim is deterministic; this module only mirrors the PURE path the
// core reports (the bank MOVES across the arena, unlike the anchored shock
// ring) - render-only math, zero allocations per frame.
//
// World mapping mirrors gateFx/sweepFx/shockFx: game (x, y) -> world (x, 0, z = y).
import * as THREE from "three";
import { CONFIG } from "../core/config.js";
import { makeGlowTexture } from "./starfield.js";

const FADE_IN = 0.4;   // seconds to fade the disc in on spawn (frozen)
const FADE_OUT = 0.5;  // seconds to fade out after the bank exits (frozen)
const CORE_SCALE = 0.55; // inner core plane scale vs the outer disc (frozen)
const OUTER_OPACITY = 0.34; // soft halo while live (frozen)
const CORE_OPACITY = 0.5;   // brighter center while live (frozen)
const Y_OUTER = 0.15;   // outer halo height above the floor (frozen)
const Y_CORE = 0.35;    // inner core height (frozen)

export function createIonBankFx(scene) {
  const C = CONFIG.ionBank;
  const group = new THREE.Group();
  const tex = makeGlowTexture();

  const mk = (y) => {
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(C.color).multiplyScalar(C.renderLumaGain),
      transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
      side: THREE.DoubleSide, forceSinglePass: true }); // additive + DoubleSide double-passes on r187; the flat disc renders identically in one pass
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); // half-extent 1 -> scale (r, r, 1) = disc radius r
    m.rotation.x = -Math.PI / 2; // horizontal (lies on the arena plane)
    m.position.y = y;
    m.frustumCulled = false;
    return { m, mat };
  };
  const outer = mk(Y_OUTER);
  const core = mk(Y_CORE);

  let fade = 0;        // 0..1 fade envelope (fade-in while live, fade-out after onEnd)
  let fading = false;  // true once onEnd has been called (fade out, then hide)
  let gx = 0, gy = 0;  // current disc center (game coords)
  let r = 0;           // disc radius (u)
  let ex = 0, ey = 0;  // chord entry
  let dx = 1, dy = 0;  // unit travel direction
  let spd = 0;         // u/s along the chord
  let age = 0;         // seconds since entry (render-only mirror of the core path)

  function onSpawn(data) {
    ex = data.pos.x; ey = data.pos.y;
    dx = data.dir.x; dy = data.dir.y;
    spd = data.speed; r = data.r;
    age = 0; fade = 0; fading = false;
    group.visible = true;
  }
  function onEnd() { fading = true; }
  function hide() {
    fade = 0; fading = false; group.visible = false;
    outer.mat.opacity = 0; core.mat.opacity = 0;
  }
  function update(dt) {
    if (!group.visible) return;
    age += dt;
    gx = ex + dx * spd * age; // PURE path mirror (no allocation)
    gy = ey + dy * spd * age;
    outer.m.position.set(gx, Y_OUTER, gy);
    outer.m.scale.set(r, r, 1);
    core.m.position.set(gx, Y_CORE, gy);
    core.m.scale.set(r * CORE_SCALE, r * CORE_SCALE, 1);
    if (fading) {
      fade = Math.max(0, fade - dt / FADE_OUT);
      if (fade <= 0) { hide(); return; }
    } else {
      fade = Math.min(1, fade + dt / FADE_IN);
    }
    outer.mat.opacity = OUTER_OPACITY * fade;
    core.mat.opacity = CORE_OPACITY * fade;
  }

  group.add(outer.m, core.m);
  group.visible = false;
  scene.add(group);

  return { group, onSpawn, onEnd, hide, update,
    state: () => ({ live: group.visible, pos: { x: gx, y: gy }, r }),
    outer, core };
}
