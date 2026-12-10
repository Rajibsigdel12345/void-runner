// ST-690: gravitational rift FX - a telegraph ring that grows and color-shifts
// into ember, then a flaring anti-spiral disk while the push is active. No
// assets: the flare is a generated canvas texture. Mirrors the core phase
// machine (telegraph -> active -> fade) but is presentation-only. Hot/ember
// register (the band-1 "Debris Sea" accent 0xffb457) against the vortex's cold
// purple - shape distinct: flaring OUTWARD spokes vs the vortex's inward spiral.
import * as THREE from "three";
import { telPulse } from "./fxGrammar.js";

function makeFlareTexture() {
  const S = 256;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  g.clearRect(0, 0, S, S);
  g.translate(S / 2, S / 2);
  // ring-shaped flare: dim core (the push erupts from the center, it does not
  // collect into it like the vortex), peak at mid/outer radius, fade at the rim
  const grad = g.createRadialGradient(0, 0, 4, 0, 0, S / 2);
  grad.addColorStop(0, "rgba(120,50,16,0)");
  grad.addColorStop(0.45, "rgba(230,120,50,0.35)");
  grad.addColorStop(0.8, "rgba(255,180,87,0.7)");
  grad.addColorStop(1, "rgba(255,220,160,0)");
  g.strokeStyle = grad;
  g.lineCap = "round";
  g.lineWidth = 8;
  for (let arm = 0; arm < 4; arm++) {
    g.beginPath();
    for (let i = 0; i <= 64; i++) {
      const t = i / 64;
      // anti-spiral: a low wind (1.35 rad over the full reach) so the spokes
      // read as flaring OUTWARD rather than the vortex's 2.6 rad inward wind
      const a = t * Math.PI * 1.35 + (arm * Math.PI * 2) / 4;
      const r = 4 + t * (S / 2 - 8);
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRiftFx(scene, cfg) {
  const R = cfg.radius;
  const telDur = cfg.telegraph;
  const tex = makeFlareTexture();
  const group = new THREE.Group();
  const disk = new THREE.Mesh(
    new THREE.CircleGeometry(1, 48),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  disk.rotation.x = -Math.PI / 2;
  disk.scale.setScalar(R);
  disk.position.y = 0.15;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.985, 1, 64),
    new THREE.MeshBasicMaterial({ color: 0xcc5a20, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.scale.setScalar(R);
  ring.position.y = 0.12;
  group.add(disk, ring);
  group.visible = false;
  scene.add(group);

  const teleCol = new THREE.Color(0xcc5a20);   // deep ember (telegraph start)
  const liveCol = new THREE.Color(0xffb457);   // the Debris Sea accent (engaged)
  let phase = "idle"; // idle | telegraph | active | fade
  let t = 0;

  function place(pos) { group.position.set(pos.x, 0, pos.y); }
  function onTelegraph(pos) { place(pos); phase = "telegraph"; t = 0; group.visible = true; }
  function onStart(pos) { place(pos); phase = "active"; t = 0; group.visible = true; }
  function onEnd() { phase = "fade"; t = 0; }
  function hide() {
    phase = "idle"; t = 0; group.visible = false;
    disk.material.opacity = 0; ring.material.opacity = 0;
  }
  function update(dt) {
    if (phase === "idle") return;
    t += dt;
    if (phase === "telegraph") {
      const u = Math.min(1, t / telDur);
      // the ring GROWS toward full radius and COLOR-SHIFTS from deep ember to
      // the live accent while the disk fades in quietly underneath
      disk.material.opacity = 0.2 * u;
      ring.scale.setScalar(R * (0.35 + 0.65 * u));
      ring.material.color.copy(teleCol).lerp(liveCol, u);
      const pulse = telPulse(t, telDur); // E138: shared heartbeat on top of the growth
      ring.material.opacity = 0.45 + 0.35 * (1 - pulse);
    } else if (phase === "active") {
      disk.material.opacity = 0.5;
      disk.rotation.z -= dt * 0.5; // slow counter-spin (the vortex swirls faster, in)
      ring.scale.setScalar(R * (1 + 0.015 * Math.sin(t * 3))); // breathing
      ring.material.color.copy(liveCol);
      ring.material.opacity = 0.5;
    } else if (phase === "fade") {
      const u = Math.max(0, 1 - t / 0.5);
      disk.material.opacity = 0.5 * u;
      ring.material.opacity = 0.5 * u;
      if (t >= 0.5) { phase = "idle"; group.visible = false; }
    }
  }
  return { group, onTelegraph, onStart, onEnd, hide, update };
}
