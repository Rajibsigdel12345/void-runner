// ST-728 (E132): GRAVITY WELL FX - telegraph pulses + a white/alpha disk
// tinted by the band-4 crimson-coral luma ladder via the material color.
// No assets: the disk is a generated canvas texture (WHITE/ALPHA-ONLY - no
// colored stops, so the luma ladder tints via material.color). Mirrors the
// core phase machine (telegraph -> active -> fade) but is presentation-only.
import * as THREE from 'three';
import { telPulse, zoneRing } from './fxGrammar.js';

function makeWellTexture() {
  const S = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, S, S);
  const grad = g.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  // E138 P2: inward-spiral arms - the active-phase spin needs a silhouette
  // (white/alpha-only preserved: the luma ladder still tints via material.color)
  g.strokeStyle = 'rgba(255,255,255,0.5)';
  g.lineWidth = 3;
  for (let a = 0; a < 4; a++) {
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const f = i / 40;
      const r = (S / 2) * (0.12 + 0.82 * f);
      const th = a * Math.PI / 2 + f * 2.6;
      const x = S / 2 + Math.cos(th) * r;
      const y = S / 2 + Math.sin(th) * r;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGravWellFx(scene, cfg) {
  const R = cfg.radius;
  const telDur = cfg.telegraph;
  const tex = makeWellTexture();
  const group = new THREE.Group();
  const disk = new THREE.Mesh(
    new THREE.CircleGeometry(1, 48),
    new THREE.MeshBasicMaterial({ map: tex,
      color: new THREE.Color(cfg.color).multiplyScalar(cfg.renderLumaGain),
      transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  disk.rotation.x = -Math.PI / 2;
  disk.scale.setScalar(R);
  disk.position.y = 0.15;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.985, 1, 64),
    new THREE.MeshBasicMaterial({ color: 0xff7a8a, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.scale.setScalar(R);
  ring.position.y = 0.12;
  group.add(disk, ring);
  group.visible = false;
  scene.add(group);

  let phase = 'idle'; // idle | telegraph | active | fade
  let t = 0;

  function place(pos) { group.position.set(pos.x, 0, pos.y); }
  function onTelegraph(pos) { place(pos); phase = 'telegraph'; t = 0; group.visible = true; }
  function onStart(pos) { place(pos); phase = 'active'; t = 0; group.visible = true; }
  function onEnd() { phase = 'fade'; t = 0; }
  function hide() {
    phase = 'idle'; t = 0; group.visible = false;
    disk.material.opacity = 0; ring.material.opacity = 0;
  }
  function update(dt) {
    if (phase === 'idle') return;
    t += dt;
    if (phase === 'telegraph') {
      const u = Math.min(1, t / telDur);
      disk.material.opacity = 0.55 * u;
      const pulse = telPulse(t, telDur); // E138: shared heartbeat + zone-ring form
      const zr = zoneRing(pulse);
      ring.scale.setScalar(R * zr.scale);
      ring.material.opacity = zr.opacity;
    } else if (phase === 'active') {
      disk.material.opacity = 0.55;
      disk.rotation.z -= dt * 0.9; // E138 P2: inward spin (riftFx precedent: rotation.z under rotation.x = -PI/2)
      ring.scale.setScalar(R * (1 + 0.02 * Math.sin(t * 5)));
      ring.material.opacity = 0.55;
    } else if (phase === 'fade') {
      const u = Math.max(0, 1 - t / 0.5);
      disk.material.opacity = 0.55 * u;
      ring.material.opacity = 0.55 * u;
      if (t >= 0.5) { phase = 'idle'; group.visible = false; }
    }
  }
  return { group, disk, ring, onTelegraph, onStart, onEnd, hide, update };
}
