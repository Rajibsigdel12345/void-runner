// ST-682 (E117, I730): nebula dust layer (render-only) - a slow parallax dust shell
// under the themed dome so the late endless arena has volume, not just tint.
// ONE additive THREE.Points layer: ~96 glow sprites on a shell r 45-95 / y -8..20
// (inside the 320 u theme dome). Deterministic placement from a seeded RNG (isolated
// seed - the sim stream is untouched); zero per-frame alloc. Slow spin + a small fixed
// camera parallax factor, both frozen under reduced motion (motionOff).
// Hidden at rest: setOpacity(o <= 0.001) -> group.visible = false -> 0 draw calls at
// MENU / band 0 / any identity state (the zoneTheme painter drives opacity from the
// painted band state; identity paints opacity 0).
// Tint = mix(painted sky, accent, 0.5) - NO new palette channel (uses the painted
// state the ST-455 zoneTheme painter already computes).
import * as THREE from 'three';
import { RNG } from '../core/rng.js';
import { CONFIG } from '../core/config.js';
import { makeGlowTexture } from './starfield.js';

const TWO_PI = Math.PI * 2;

// Mix two 0xRRGGBB ints (f in [0,1]) - the same lerp the zoneTheme painter blends
// with, kept local so this module stays independent of zonePalette.js.
function mixHex(a, b, f) {
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * f);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * f);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * f);
  return (r << 16) | (g << 8) | bl;
}

export function createNebulaDust(scene, seed) {
  const cfg = (CONFIG.arenaBands && CONFIG.arenaBands.dust) || { count: 96, rMin: 45, rMax: 95, yMin: -8, yMax: 20, spin: 0.02, parallax: 0.12, size: 2.2 };
  const rng = new RNG(seed);
  const count = Math.max(0, cfg.count | 0);
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = rng.range(cfg.rMin, cfg.rMax);
    const ang = rng.next() * TWO_PI;
    const y = rng.range(cfg.yMin, cfg.yMax);
    pos[i * 3] = Math.cos(ang) * r;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = Math.sin(ang) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    map: makeGlowTexture(),
    color: 0x000000,
    size: cfg.size,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false; // shell always spans the frustum - skip the bounds check
  const group = new THREE.Group();
  group.add(pts);
  group.visible = false; // hidden until the painter sets a real opacity
  scene.add(group);
  function setTintFrom(s) {
    mat.color.setHex(mixHex(s.sky, s.accent, 0.5)); // no new palette channel
  }
  function setOpacity(o) {
    const v = typeof o === 'number' && Number.isFinite(o) ? o : 0;
    mat.opacity = v;
    group.visible = v > 0.001; // 0 draw calls at rest / MENU / band 0
  }
  function update(dt, t, camera, motionOff) {
    if (!group.visible) return; // zero work while hidden
    if (motionOff) return; // reduced motion: frozen spin + parallax (RM-safe, I60 precedent)
    group.rotation.y += dt * cfg.spin; // slow shell drift
    group.position.set(camera.position.x * cfg.parallax, 0, camera.position.z * cfg.parallax); // small fixed factor
  }
  function toggleForProbe(visible) { group.visible = !!visible; } // smoke-only draw-call delta probe (renderer.info)
  function state() { return { visible: group.visible, opacity: mat.opacity, count }; }
  return { setTintFrom, setOpacity, update, state, toggleForProbe };
}
