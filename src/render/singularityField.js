// ST-677 (I725): SINGULARITY hazard-well zones - pooled additive telegraph ring +
// active field disc. world.wells (owned by game.js: {pos, r, teleT, activeT, hitDone})
// drives a fixed pool of wellCap units: unit i maps wells[i]. Hidden at rest (0 draw
// calls; frustumCulled off). Telegraph phase: threat-red ring expands 0 -> wellRadius
// over wellTelegraph (enemyBullet.emissive, Monolith red-lean pattern), opacity ramps
// in, disc hidden. Active phase: indigo disc (CONFIG.singularity.rim) pulses for
// wellActive while the ring holds at full radius. Scene-level placement (shockwave
// pattern) - NEVER in the boss group.
import * as THREE from 'three';

export function createSingularityField(scene, cfg) {
  const s = cfg.singularity;
  const poolSize = Math.max(1, s.wellCap | 0);
  const height = cfg.fx.shockwave ? cfg.fx.shockwave.height : 0.35;
  const teleColor = new THREE.Color(cfg.fx.enemyBullet.emissive); // threat RED
  const fieldColor = new THREE.Color(s.rim);                      // indigo active field

  const ringGeo = new THREE.RingGeometry(0.92, 1.0, 40);
  ringGeo.rotateX(-Math.PI / 2);
  const discGeo = new THREE.CircleGeometry(1.0, 32);
  discGeo.rotateX(-Math.PI / 2);

  const units = [];
  for (let i = 0; i < poolSize; i++) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    const discMat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    const disc = new THREE.Mesh(discGeo, discMat);
    for (const m of [ring, disc]) { m.visible = false; m.frustumCulled = false; scene.add(m); }
    units.push({ ring, ringMat, disc, discMat, zone: null });
  }

  /** Sync the pool against world.wells (scene-level, per frame). */
  function sync(wells, t) {
    for (let i = 0; i < poolSize; i++) {
      const u = units[i];
      const z = wells && i < wells.length ? wells[i] : null;
      if (!z) {
        u.zone = null;
        u.ring.visible = false; u.disc.visible = false;
        u.ringMat.opacity = 0; u.discMat.opacity = 0;
        continue;
      }
      u.zone = z;
      u.ring.position.set(z.pos.x, height, z.pos.y);
      u.disc.position.set(z.pos.x, height, z.pos.y);
      if (z.teleT > 0) {
        // telegraph: threat-red ring expands 0 -> r, opacity ramps in
        const p = 1 - z.teleT / s.wellTelegraph;
        u.ring.visible = true;
        u.ring.scale.setScalar(Math.max(0.001, z.r * p));
        u.ringMat.color.copy(teleColor);
        u.ringMat.opacity = 0.75 * p;
        u.disc.visible = false;
        u.discMat.opacity = 0;
      } else {
        // active: indigo pulsing disc, ring holds at full radius (faint)
        const p = 0.5 + 0.5 * Math.sin((t || 0) * 6);
        u.disc.visible = true;
        u.disc.scale.setScalar(z.r);
        u.discMat.color.copy(fieldColor);
        u.discMat.opacity = 0.30 + 0.15 * p;
        u.ring.visible = true;
        u.ring.scale.setScalar(z.r);
        u.ringMat.color.copy(fieldColor);
        u.ringMat.opacity = 0.45;
      }
    }
  }

  return { sync, units, get live() { return units.reduce((a, u) => a + (u.zone ? 1 : 0), 0); } }; // units exposed for the __vr probe only
}