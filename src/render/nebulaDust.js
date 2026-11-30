// ST-682 (E117, I730): nebula dust layer (render-only) - a slow parallax dust shell
// under the themed dome so the late endless arena has volume, not just tint.
// Two additive THREE.Points layers in ONE group (shared band-1-only visibility):
//   outer: 140 glow sprites on a shell r 45-95 / y -8..20 (I730 layer; count 96 -> 140 at I739)
//   haze:  48 hot embers on an inner shell r 14-40 / y -4..14 (ST-691, I739) - counter-spin,
//          hotter accent-mixed tint (0.75 vs 0.5), 0.7x the group opacity. Draw calls: 2 in
//          band 1 (was 1 at I730 - documented re-pin WITH MEASUREMENT), 0 at rest / MENU / band 0.
// Deterministic placement from seeded RNGs (isolated seeds - the sim stream is untouched);
// zero per-frame alloc. Slow spin + a small fixed camera parallax factor (0.12 unchanged),
// both frozen under reduced motion (motionOff).
// Hidden at rest: setOpacity(o <= 0.001) -> group.visible = false -> 0 draw calls at
// MENU / band 0 / any identity state (the zoneTheme painter drives opacity from the
// painted band state; identity paints opacity 0).
// Tint = mix(painted sky, accent, f) - NO new palette channel (uses the painted state
// the ST-455 zoneTheme painter already computes).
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
  const tex = makeGlowTexture();
  const group = new THREE.Group();
  group.visible = false; // hidden until the painter sets a real opacity
  scene.add(group);
  const layers = []; // { pts, mat, spin, tintMix, opacityScale }
  function addShell(spec, rng, tintMix, opacityScale) {
    const count = Math.max(0, spec.count | 0);
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = rng.range(spec.rMin, spec.rMax);
      const ang = rng.next() * TWO_PI;
      const y = rng.range(spec.yMin, spec.yMax);
      pos[i * 3] = Math.cos(ang) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(ang) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: tex,
      color: 0x000000,
      size: spec.size,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false; // shell always spans the frustum - skip the bounds check
    group.add(pts);
    layers.push({ pts, mat, spin: spec.spin, tintMix, opacityScale });
  }
  addShell(cfg, new RNG(seed), 0.5, 1.0);                    // I730 outer shell (dustSeed 24801 via main.js)
  if (cfg.haze) addShell(cfg.haze, new RNG(seed + 101), 0.75, 0.7); // I739 inner haze (derived deterministic seed)
  function setTintFrom(s) {
    for (const L of layers) L.mat.color.setHex(mixHex(s.sky, s.accent, L.tintMix)); // no new palette channel
  }
  function setOpacity(o) {
    const v = typeof o === 'number' && Number.isFinite(o) ? o : 0;
    group.visible = v > 0.001; // 0 draw calls at rest / MENU / band 0
    for (const L of layers) L.mat.opacity = v * L.opacityScale;
  }
  function update(dt, t, camera, motionOff) {
    if (!group.visible) return; // zero work while hidden
    if (motionOff) return; // reduced motion: frozen spin + parallax (RM-safe, I60 precedent)
    for (const L of layers) L.pts.rotation.y += dt * L.spin; // slow per-layer drift (haze counter-spins)
    group.position.set(camera.position.x * cfg.parallax, 0, camera.position.z * cfg.parallax); // small fixed factor
  }
  function toggleForProbe(visible) { group.visible = !!visible; } // smoke-only draw-call delta probe (renderer.info)
  function hazeToggleForProbe(visible) { // ST-691 (I739): luma-gate probe (haze layer on/off, measurement only)
    const hz = layers.length > 1 ? layers[1] : null;
    if (hz) hz.pts.visible = !!visible;
  }
  function state() {
    const c = (k) => (layers[k] ? layers[k].pts.geometry.attributes.position.count : 0);
    return { visible: group.visible, opacity: layers.length ? layers[0].mat.opacity : 0, count: c(0), hazeCount: c(1) };
  }
  return { setTintFrom, setOpacity, update, state, toggleForProbe, hazeToggleForProbe };
}
