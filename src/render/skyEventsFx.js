// ST-726 (E130): SKY EVENTS FX - render-only presentation for the core
// SkyEventsField (src/core/skyEvents.js). No assets: the starfield glow canvas
// radial gradient (Sprites + one open-ended cylinder, additive, depthWrite off).
// COMET: a pale head Sprite (0xcfe4ff x gain) at world-Y 20 + ONE world-oriented
// open-ended cylinder trail (Y-axis aligned to the travel direction in the XZ
// plane) = +2 draw calls while live. FLASH: one warm Sprite (0xffd9b0 x gain)
// low on the horizon at world-Y 6 = +1. Hidden at rest = +0 draw calls (group
// visible false, exact reclaim). The core reports WHEN/WHAT; this module mirrors
// the pure chord path (entry + dir * speed * age) - render-only math, zero
// per-frame allocs.
//
// World mapping mirrors the other fx: game (x, y) -> world (x, 0, z = y); the
// sky lives ABOVE the arena at world-Y 6..20.
import * as THREE from "three";
import { CONFIG } from "../core/config.js";
import { makeGlowTexture } from "./starfield.js";

const FADE_IN = 0.4;      // frozen (ionBank precedent)
const FADE_OUT = 0.5;     // frozen
const HEAD_SCALE = 3.0;   // comet head sprite scale (frozen)
const TRAIL_LEN = 14;     // trail cylinder length (u, frozen)
const TRAIL_R = 0.9;      // trail radius (u, frozen)
const TRAIL_OPACITY = 0.25; // frozen
const HEAD_OPACITY = 0.9;   // frozen
const FLASH_SX = 10;      // frozen
const FLASH_SY = 8;       // frozen
const FLASH_OPACITY = 0.5; // frozen
const UP = new THREE.Vector3(0, 1, 0);

export function createSkyEventsFx(scene) {
  const C = CONFIG.sky;
  const group = new THREE.Group();
  const tex = makeGlowTexture();

  const headMat = new THREE.SpriteMaterial({ map: tex,
    color: new THREE.Color(C.comet.color).multiplyScalar(C.renderLumaGain),
    transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const head = new THREE.Sprite(headMat);
  head.scale.set(HEAD_SCALE, HEAD_SCALE, 1);
  head.frustumCulled = false;

  const trailMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(C.comet.color).multiplyScalar(C.renderLumaGain),
    map: tex,
    transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const trail = new THREE.Mesh(new THREE.CylinderGeometry(TRAIL_R, TRAIL_R, TRAIL_LEN, 8, 1, true), trailMat);
  trail.frustumCulled = false;

  const flashMat = new THREE.SpriteMaterial({ map: tex,
    color: new THREE.Color(C.flash.color).multiplyScalar(C.renderLumaGain),
    transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const flash = new THREE.Sprite(flashMat);
  flash.scale.set(FLASH_SX, FLASH_SY, 1);
  flash.frustumCulled = false;

  let mode = null;  // "comet" | "flash"
  let ex = 0, ez = 0;  // comet entry (game coords, on the R-40 circle)
  let dx = 1, dy = 0;  // unit travel direction
  let spd = 0;
  let age = 0;
  let fade = 0;
  let fading = false;

  function onEvent(data) {
    if (data.type === "comet") {
      mode = "comet";
      const R = C.comet.radius;
      ex = -R * Math.cos(data.angle); ez = -R * Math.sin(data.angle);
      dx = Math.cos(data.angle); dy = Math.sin(data.angle);
      spd = (2 * R) / data.dur; // exactly one diameter
      head.position.set(ex, C.comet.height, ez);
      trail.position.set(ex, C.comet.height, ez);
      trail.quaternion.setFromUnitVectors(UP, new THREE.Vector3(dx, 0, dy));
      head.visible = true; trail.visible = true; flash.visible = false; // +2 draws, not +3
      headMat.opacity = 0; trailMat.opacity = 0;
    } else {
      mode = "flash";
      flash.position.set(data.radius * Math.cos(data.angle), C.flash.height, data.radius * Math.sin(data.angle));
      head.visible = false; trail.visible = false; flash.visible = true; // +1 draw, not +3
      flashMat.opacity = 0;
    }
    age = 0; fade = 0; fading = false;
    group.visible = true;
  }
  function onEnd() { fading = true; }
  function hide() {
    mode = null; fade = 0; fading = false; group.visible = false;
    head.visible = trail.visible = flash.visible = true; // restore for the next event
    headMat.opacity = 0; trailMat.opacity = 0; flashMat.opacity = 0;
  }
  function update(dt) {
    if (!group.visible) return;
    age += dt;
    let f;
    if (fading) { f = Math.max(0, fade - dt / FADE_OUT); if (f <= 0) { hide(); return; } }
    else f = Math.min(1, fade + dt / FADE_IN);
    fade = f;
    if (mode === "comet") {
      const t = spd * age;
      const hx = ex + dx * t, hz = ez + dy * t;
      head.position.set(hx, C.comet.height, hz);
      trail.position.set(hx - dx * (TRAIL_LEN / 2), C.comet.height, hz - dy * (TRAIL_LEN / 2));
      headMat.opacity = HEAD_OPACITY * fade;
      trailMat.opacity = TRAIL_OPACITY * fade;
    } else {
      const u = Math.min(1, age / C.flash.dur);
      flashMat.opacity = FLASH_OPACITY * Math.sin(u * Math.PI) * fade;
    }
  }

  group.add(head, trail, flash);
  group.visible = false;
  scene.add(group);

  return { group, onEvent, onEnd, hide, update, head, trail, flash,
    headMat, trailMat, flashMat,
    state: () => ({ live: group.visible, mode }) };
}