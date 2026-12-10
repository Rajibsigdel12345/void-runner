// ST-730 (E134): SHARD SPIRES FX - a telegraphed floor ring, then 3-5 hex
// shard slabs rise around the anchor for the active window. No assets:
// ONE shared hex-prism geometry + ONE shared standard material (0x2ad4c8
// crystal tinted by renderLumaGain, emissive half-gain tip glow); pooled
// slab meshes; the ring is a FIXED-color gain-invariant rim (gravWellFx
// precedent). group.visible=false at rest -> +0 draw calls at rest;
// exact reclaim on end (the gravWellFx pattern).
import * as THREE from 'three';
import { telPulse } from './fxGrammar.js';

export function createSpiresFx(scene, cfg) {
  const H = cfg.height;
  const telDur = cfg.telegraph;
  const MAX = cfg.countMax;
  const RISE = 0.55, SINK = 0.4;
  const base = new THREE.Color(cfg.color);
  const geo = new THREE.CylinderGeometry(0.25, 0.9, H, 6); // hex prism: narrow tip, wide base
  const mat = new THREE.MeshStandardMaterial({
    color: base.clone().multiplyScalar(cfg.renderLumaGain),
    emissive: base.clone().multiplyScalar(cfg.renderLumaGain * 0.5),
    roughness: 0.35, metalness: 0.1, flatShading: true });
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(cfg.spreadR + 0.2, cfg.spreadR + 0.35, 48),
    new THREE.MeshBasicMaterial({ color: cfg.color, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.14;
  const group = new THREE.Group();
  group.add(ring);
  const slabs = [];
  for (let i = 0; i < MAX; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.visible = false;
    m.position.y = -H - 2; // sunk below the deck
    group.add(m);
    slabs.push(m);
  }
  group.visible = false;
  scene.add(group);

  let phase = 'idle'; // idle | telegraph | rise | active | fade
  let t = 0;

  function place(anchor) { group.position.set(anchor.x, 0, anchor.y); }
  function onTelegraph(data) {
    place(data.anchor);
    for (const m of slabs) { m.visible = false; m.position.y = -H - 2; }
    phase = 'telegraph'; t = 0; group.visible = true;
  }
  function onStart(data) {
    place(data.anchor);
    phase = 'rise'; t = 0;
    const n = Math.min(data.slabs.length, MAX);
    for (let i = 0; i < MAX; i++) {
      const m = slabs[i];
      if (i < n) {
        const s = data.slabs[i];
        m.position.set(s.x - data.anchor.x, -H - 2, s.y - data.anchor.y);
        m.visible = true;
      } else m.visible = false;
    }
    group.visible = true;
  }
  function onEnd() { if (phase !== 'idle') { phase = 'fade'; t = 0; } }
  function reclaim() {
    phase = 'idle'; t = 0;
    for (const m of slabs) { m.visible = false; m.position.y = -H - 2; }
    ring.material.opacity = 0; ring.scale.setScalar(1);
    group.visible = false;
  }
  function hide() { reclaim(); }
  function update(dt) {
    if (phase === 'idle') return;
    t += dt;
    if (phase === 'telegraph') {
      ring.material.opacity = 0.7 * Math.min(1, t / telDur);
      const pulse = telPulse(t, telDur); // E138: shared heartbeat (own scale form stays local)
      ring.scale.setScalar(0.55 + 0.45 * pulse);
    } else if (phase === 'rise' || phase === 'active') {
      ring.material.opacity = 0.25;
      ring.scale.setScalar(1);
      for (const m of slabs) {
        if (!m.visible) continue;
        if (phase === 'rise') {
          const u = Math.min(1, t / RISE);
          m.position.y = (-H - 2) + (H / 2 + H + 2) * u;
        } else m.position.y = H / 2;
      }
      if (phase === 'rise' && t >= RISE) phase = 'active';
    } else if (phase === 'fade') {
      const u = Math.max(0, 1 - t / SINK);
      ring.material.opacity = 0.25 * u;
      for (const m of slabs) if (m.visible) m.position.y = (H / 2) * u - (1 - u) * (H + 2);
      if (t >= SINK) reclaim();
    }
  }
  return { group, ring, slabs, mat, geo, onTelegraph, onStart, onEnd, hide, update };
}
