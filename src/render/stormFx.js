// ST-705: energy storm FX - a cold telegraph ring that grows, then a jagged
// bolt + impact flash on strike. No assets: all geometry is procedural.
// COLD register (0xbfe3ff) - the band-2 "deep void" accent, deliberately
// distinct from the rift's ember and the vortex's purple. The bolt re-jitters
// on every strike via a render-local LCG (presentation only; the sim stays
// deterministic). Hidden at rest = +0 draw calls.
import * as THREE from "three";
import { telPulse } from "./fxGrammar.js";

const SEG = 6;

export function createStormFx(scene, cfg) {
  const R = cfg.radius;
  const telDur = cfg.telegraph;
  const COLD = new THREE.Color(0xbfe3ff);
  const group = new THREE.Group();

  // telegraph ring (cold, grows + pulses)
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.985, 1, 64),
    new THREE.MeshBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.scale.setScalar(R);
  ring.position.y = 0.12;

  // impact flash disk
  const disk = new THREE.Mesh(
    new THREE.CircleGeometry(1, 40),
    new THREE.MeshBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  disk.rotation.x = -Math.PI / 2;
  disk.scale.setScalar(R);
  disk.position.y = 0.15;

  // jagged bolt from the sky (y~14) down to the ground point
  const boltPts = new Float32Array((SEG + 1) * 3);
  const boltGeo = new THREE.BufferGeometry();
  boltGeo.setAttribute("position", new THREE.BufferAttribute(boltPts, 3));
  const bolt = new THREE.Line(
    boltGeo,
    new THREE.LineBasicMaterial({ color: 0xdff2ff, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending })
  );
  bolt.frustumCulled = false;

  // E138 P2: strike column - the bolt widened into a shaft (wider at the top,
  // matching the bolt jitter profile). +1 draw call DURING strike/fade only.
  const column = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.35, 14, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      forceSinglePass: true })
  );
  column.position.y = 7;
  column.visible = false;

  group.add(ring, disk, bolt, column);
  group.visible = false;
  scene.add(group);

  let phase = "idle"; // idle | telegraph | strike | fade
  let t = 0;
  let reduced = false;
  let lcgS = 1234567; // render-local LCG seed (presentation only)

  function rnd() { lcgS = (lcgS * 48271) % 2147483647; return lcgS / 2147483647; }

  function place(pos) { group.position.set(pos.x, 0, pos.y); }

  function rebuildBolt() {
    // re-jitter the bolt on every strike; jitter vanishes at the ground (f=1)
    for (let i = 0; i <= SEG; i++) {
      const f = i / SEG; // 0 at the top (sky), 1 at the ground
      const y = 14 * (1 - f);
      const j = reduced ? 0 : (1 - f) * 0.6; // wider jitter up high, none at the ground
      boltPts[i * 3 + 0] = (rnd() - 0.5) * 2 * j;
      boltPts[i * 3 + 1] = y;
      boltPts[i * 3 + 2] = (rnd() - 0.5) * 2 * j;
    }
    boltGeo.attributes.position.needsUpdate = true;
  }

  function onTelegraph(pos, red) { place(pos); reduced = red; phase = "telegraph"; t = 0; group.visible = true; ring.visible = true; disk.visible = false; bolt.visible = false; column.visible = false; }
  function onStart(pos, red) { place(pos); reduced = red; phase = "strike"; t = 0; group.visible = true; rebuildBolt(); ring.visible = true; disk.visible = true; bolt.visible = true; column.visible = true; ring.scale.setScalar(R); }
  function onEnd() { phase = "fade"; t = 0; }
  function hide() {
    phase = "idle"; t = 0; group.visible = false;
    ring.visible = disk.visible = bolt.visible = column.visible = false;
    ring.material.opacity = 0; disk.material.opacity = 0; bolt.material.opacity = 0; column.material.opacity = 0;
  }
  function update(dt) {
    if (phase === "idle") return;
    t += dt;
    if (phase === "telegraph") {
      const u = Math.min(1, t / telDur);
      ring.visible = true; disk.visible = false; bolt.visible = false;
      if (reduced) {
        ring.scale.setScalar(R);
        ring.material.opacity = 0.55;
      } else {
        ring.scale.setScalar(R * (0.35 + 0.65 * u));
        const pulse = telPulse(t, telDur); // E138: shared heartbeat
        ring.material.opacity = 0.4 + 0.3 * (1 - pulse);
      }
      ring.material.color.copy(COLD);
    } else if (phase === "strike") {
      const u = Math.min(1, t / cfg.strikeDur);
      ring.visible = true; disk.visible = true; bolt.visible = true; column.visible = true;
      bolt.material.opacity = (reduced ? 0.5 : 0.85) * (1 - u);
      // ST-746 (V6): strike column brighter (0.28 -> 0.5) + a white-hot core
      // flash at impact so the column reads "danger now" vs the warm sky, not a faint band
      column.material.opacity = (reduced ? 0.15 : 0.5) * (1 - u);
      disk.material.opacity = (0.5 + 0.4 * (1 - u)) * (1 - u * 0.6);
      disk.scale.setScalar(R * (0.6 + 0.5 * u));
      ring.material.opacity = 0.35 * (1 - u);
      ring.material.color.copy(COLD);
    } else if (phase === "fade") {
      const u = Math.max(0, 1 - t / 0.35);
      const on = u > 0.001;
      ring.visible = on; disk.visible = on; bolt.visible = on; column.visible = on;
      bolt.material.opacity = 0.4 * u;
      column.material.opacity = 0.14 * u;
      disk.material.opacity = 0.2 * u;
      ring.material.opacity = 0.2 * u;
      if (t >= 0.35) { phase = "idle"; group.visible = false; ring.visible = disk.visible = bolt.visible = column.visible = false; }
    }
  }
  return { group, onTelegraph, onStart, onEnd, hide, update };
}
