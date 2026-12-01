// ST-030: floating score popups at kill positions. DOM overlay, no assets.
// Pooled divs reprojected each frame so they track the follow-camera.
import * as THREE from 'three';

export function createScorePopups(root, camera) {
  const POOL = 12;
  const DUR = 0.9;
  const RISE = 40; // px of float-up over the lifetime
  const scratch = new THREE.Vector3();
  const els = [];
  const items = [];

  for (let i = 0; i < POOL; i++) {
    const el = document.createElement('div');
    el.style.cssText = [
      'position:fixed', 'z-index:9', 'pointer-events:none', 'user-select:none',
      'font-family:"Segoe UI",system-ui,sans-serif', 'font-weight:800',
      'font-size:calc(15px * var(--vr-fs,1))', 'letter-spacing:1px', 'color:#cfe4ff', // I161: font-scale
      'text-shadow:0 2px 8px rgba(0,0,0,0.9)',
      'transform:translate(-50%,-50%)', 'opacity:0', 'white-space:nowrap',
    ].join(';');
    root.appendChild(el);
    els.push(el);
    items.push({ t: 0, x: 0, y: 0, active: false, big: false, gold: false, od: false, color: null, small: false }); // I799/ST-731: damage-type tells
  }

  // add(x, y, text, {big}): world coords, y is the arena z axis.
  function add(x, y, text, opts) {
    let it = null;
    for (const o of items) if (!o.active) { it = o; break; }
    if (!it) { // pool exhausted: recycle the oldest
      it = items[0];
      for (const o of items) if (o.t > it.t) it = o;
    }
    it.x = x; it.y = y; it.t = 0; it.active = true; it.big = !!(opts && opts.big); it.gold = !!(opts && opts.gold); it.od = !!(opts && opts.od); it.color = (opts && opts.color) || null; it.small = !!(opts && opts.small); // ST-057 + I799/ST-731 (E135 P1): tell color/size
    const el = els[items.indexOf(it)];
    el.textContent = text;
    el.style.fontSize = it.small ? 'calc(12px * var(--vr-fs,1))' : it.big ? 'calc(22px * var(--vr-fs,1))' : 'calc(15px * var(--vr-fs,1))'; // I161: font-scale + I799: small tells
    el.style.color = it.color || (it.gold ? '#ffe27a' : it.od ? '#ff7ae8' : it.big ? '#ffd27a' : '#cfe4ff'); // I799/ST-731: tell color wins
  }

  function clear() {
    for (const it of items) it.active = false;
    for (const el of els) el.style.opacity = '0';
  }

  // sync(dt, motionOff): advance ages and reproject active popups.
  function sync(dt, motionOff) {
    let any = false;
    for (const it of items) { if (it.active) { any = true; break; } }
    if (!any) return;
    camera.updateMatrixWorld();
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    const w = window.innerWidth, h = window.innerHeight;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it.active) continue;
      it.t += dt;
      const el = els[i];
      if (it.t >= DUR) { it.active = false; el.style.opacity = '0'; continue; }
      scratch.set(it.x, 0.5, it.y).project(camera);
      if (scratch.z > 1) { el.style.opacity = '0'; continue; } // behind camera
      const sx = (scratch.x * 0.5 + 0.5) * w;
      const sy = (-scratch.y * 0.5 + 0.5) * h;
      const p = it.t / DUR;
      // ST-088: eased rise (easeOutCubic) + a start "pop" scale + quick fade-in / eased fade-out.
      // Reduced motion: no rise, no scale (both are movement) - the opacity fade still applies.
      const easeOut = 1 - Math.pow(1 - p, 3);
      const rise = motionOff ? 0 : RISE * easeOut;
      const popP = Math.min(1, p / 0.3);
      const scale = motionOff ? 1 : 0.5 + 0.5 * (1 - Math.pow(1 - popP, 3));
      const fade = p < 0.12 ? p / 0.12 : p < 0.55 ? 1 : Math.pow(Math.max(0, (1 - p) / 0.45), 1.4);
      el.style.left = sx.toFixed(1) + 'px';
      el.style.top = (sy - rise).toFixed(1) + 'px';
      el.style.transform = 'translate(-50%,-50%) scale(' + scale.toFixed(3) + ')';
      el.style.opacity = String(fade);
    }
  }

  return { add, clear, sync, els };
}
