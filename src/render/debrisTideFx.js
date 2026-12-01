// ST-727 (E131): DEBRIS TIDE FX - render-only presentation for the core
// TideField (src/core/debrisTide.js). Two pieces, both procedural:
//  - TELEGRAPH: one thin additive band lying on the floor along the surge
//    axis, at its lateral offset: +1 draw call while armed, faded out when
//    the line drops.
//  - ROCKS: 5 rock_M meshes (the asteroid renderer's own geo/material -
//    re-resolved on every surge so a late GLB load is picked up, +0
//    programs) marching on the core's PURE path (entry + dir * speed * age,
//    render-only math, zero per-frame allocs). +5 draw calls while surging.
// Hidden at rest = +0 draw calls (exact reclaim).
//
// World mapping mirrors the other fx: game (x, y) -> world (x, 0, z = y);
// the rocks ride at world-Y 0.4 (the arena-rock height), the telegraph band
// just below them at 0.15.
import * as THREE from "three";
import { CONFIG } from "../core/config.js";

const ARM_FADE_IN = 0.3;   // s to full telegraph opacity (frozen)
const ARM_FADE_OUT = 0.25; // s to clear the band once the line drops (frozen)
const ARM_OPACITY = 0.3;   // frozen (ionBank band precedent)
const BAND_LEN = 68;       // band length along the axis (u, frozen)
const BAND_W = 2.4;        // band width (u, frozen)
const ROCK_Y = 0.4;        // same height as the arena rocks (frozen)

export function createDebrisTideFx(scene, rockRenders) {
  const C = CONFIG.debrisTide;
  const group = new THREE.Group();
  scene.add(group);
  group.visible = false; // hidden at rest until the first arm (SMOKE788 check A)

  // --- telegraph band: one plane laid flat on the XZ plane inside a group
  // --- rotated so the band's long axis matches the surge direction d.
  const bandGroup = new THREE.Group();
  const bandMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(C.color).multiplyScalar(C.renderLumaGain),
    transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide });
  const band = new THREE.Mesh(new THREE.PlaneGeometry(BAND_LEN, BAND_W), bandMat);
  band.rotation.x = -Math.PI / 2; // plane -> floor plane, long axis = local +X
  band.frustumCulled = false;
  bandGroup.add(band);
  bandGroup.visible = false;
  group.add(bandGroup);

  // --- 5 rock meshes, scaled so their collision radius reads as C.r (1.1)
  // --- against the rock_M base radius (1.3).
  const ROCK_SCALE = C.r / 1.3;
  const rocks = [];
  for (let i = 0; i < C.count; i++) {
    const m = new THREE.Mesh(rockRenders.getRockGeo("M"), rockRenders.getRockMat());
    m.scale.setScalar(ROCK_SCALE);
    m.visible = false;
    m.frustumCulled = false;
    group.add(m);
    rocks.push(m);
  }

  let bandState = null; // "in" | "out" | null
  let bandFade = 0;
  let entries = null;   // surge entries [{x,y}...]
  let dx = 1, dy = 0;
  let speed = 0;
  let age = 0;
  let surging = false;

  function onArm(data) {
    // Line center C = perp(axis) * offset (same formula as the core).
    const a = data.axis, off = data.offset;
    bandGroup.position.set(-Math.sin(a) * off, 0.15, Math.cos(a) * off);
    bandGroup.rotation.y = -a; // local +X -> world (cos a, 0, sin a) = d
    bandState = "in";
    bandFade = 0;
    bandGroup.visible = true; // +1 draw
    group.visible = true;
  }

  function onSurge(data) {
    bandState = "out"; // clear the band as the line drops
    entries = data.rocks;
    dx = data.dir.x; dy = data.dir.y;
    speed = data.speed;
    age = 0;
    surging = true;
    // Re-resolve geo/material (the GLB may have loaded after first use).
    for (let i = 0; i < C.count; i++) {
      const m = rocks[i];
      m.geometry = rockRenders.getRockGeo("M");
      m.material = rockRenders.getRockMat();
      m.scale.setScalar(ROCK_SCALE);
      m.position.set(entries[i].x, ROCK_Y, entries[i].y);
      m.visible = true; // +5 draws
    }
  }

  function onRockDead(data) {
    const m = rocks[data.i];
    if (m) m.visible = false;
  }

  function onEnd() {
    surging = false; entries = null;
    for (const m of rocks) m.visible = false;
    group.visible = false; // exact reclaim: +0 at rest after the surge
  }

  function hide() {
    bandState = null; bandFade = 0;
    bandGroup.visible = false;
    surging = false; entries = null;
    for (const m of rocks) m.visible = false;
    group.visible = false; // +0 at rest, exact reclaim
  }

  function update(dt) {
    if (!group.visible) return;
    if (bandState) {
      if (bandState === "in") bandFade = Math.min(1, bandFade + dt / ARM_FADE_IN);
      else {
        bandFade = Math.max(0, bandFade - dt / ARM_FADE_OUT);
        if (bandFade <= 0) { bandState = null; bandGroup.visible = false; }
      }
      bandMat.opacity = ARM_OPACITY * bandFade;
    }
    if (surging && entries) {
      age += dt;
      const s = speed * age;
      for (let i = 0; i < C.count; i++) {
        const m = rocks[i];
        if (!m.visible) continue;
        m.position.set(entries[i].x + dx * s, ROCK_Y, entries[i].y + dy * s);
      }
    }
  }

  return { group, onArm, onSurge, onRockDead, onEnd, hide, update, bandGroup, rocks,
    state: () => ({ surging, band: bandGroup.visible }) };
}
