// Void Runner - explicit on-screen FIRE button (side patch 2026-11-29, mobile control redesign;
// I693 side patch 5: hold-to-fire + RELATIVE DRAG ON THE BUTTON = aim).
// Coarse-pointer only (zero DOM on mouse/keyboard): the right-zone finger slides the camera/nozzle
// aim (PUBG-style) and does NOT fire; firing is this dedicated button. Drives input.setTouchFire,
// whose release keeps the FIRE_TAIL tap guarantee (>=1 bullet per tap). stopPropagation keeps the
// button's pointer events from reaching the window zone logic (no pause gesture, no aim point).
// I693: while the fire finger is down, setPointerCapture lets the button track the finger even as
// it slides off the button; accumulated px deltas feed resolveAimPoint through the SAME touchAimStep
// pipeline as the right-zone drag (shared seed/deadzone/clamp/lock). A .vr-fire-drag style state
// (border + scale, inline toggles - no extra DOM) signals the aiming finger.
import { createDragDelta } from '../core/fireAim.js';

const IDLE_BORDER = 'rgba(255,122,80,0.55)';
const DRAG_BORDER = 'rgba(255,170,120,0.95)';
const IDLE_SCALE = 'scale(1)';
const DRAG_SCALE = 'scale(0.94)';

export function createFireButton(onFireDown, onFireUp) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'vr-fire-btn';
  btn.setAttribute('aria-label', 'Fire');
  btn.textContent = 'FIRE';
  btn.style.cssText = 'position:fixed;bottom:calc(16px + env(safe-area-inset-bottom,0px));right:calc(80px + env(safe-area-inset-right,0px));z-index:30;display:none;align-items:center;justify-content:center;width:calc(76px * var(--vr-fs,1));height:calc(76px * var(--vr-fs,1));border-radius:50%;border:2px solid ' + IDLE_BORDER + ';background:rgba(64,16,10,0.66);color:#ffd9c4;font-family:"Segoe UI",system-ui,sans-serif;font-size:calc(13px * var(--vr-fs,1));font-weight:800;letter-spacing:2px;padding:0;touch-action:none;user-select:none;-webkit-user-select:none;pointer-events:auto;cursor:pointer;';
  let down = false;
  let dragId = null;
  let lx = 0;
  let ly = 0;
  const drag = createDragDelta(); // I693 (side patch 5): relative-drag px accumulator (pure core, unit-tested)
  const setDragLook = (on) => { btn.style.borderColor = on ? DRAG_BORDER : IDLE_BORDER; btn.style.transform = on ? DRAG_SCALE : IDLE_SCALE; };
  const stop = (e) => e.stopPropagation();
  const onDown = (e) => {
    stop(e); e.preventDefault();
    down = true; dragId = e.pointerId; lx = e.clientX; ly = e.clientY; drag.clear();
    try { btn.setPointerCapture(e.pointerId); } catch (_) { /* older engines: drag still works while over the button */ }
    setDragLook(true); onFireDown(); btn.blur();
  };
  const onMove = (e) => { // I693 (side patch 5): relative-drag aim - accumulate px deltas (PUBG-style)
    if (!down || e.pointerId !== dragId) return;
    const dx = e.clientX - lx; const dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
    drag.add(dx, dy);
  };
  const release = () => {
    if (!down) return;
    down = false; dragId = null; drag.clear(); setDragLook(false); onFireUp();
  };
  const onUp = (e) => { if (e.pointerType === 'touch') stop(e); if (down && (e.pointerId === dragId || dragId === null)) release(); };
  const onWinUp = () => { release(); }; // finger slid off / lost mid-hold (pointer capture usually prevents this)
  const onBlur = () => { release(); };
  btn.addEventListener('pointerdown', onDown);
  btn.addEventListener('pointermove', onMove);
  btn.addEventListener('pointerup', onUp);
  btn.addEventListener('pointercancel', onUp);
  window.addEventListener('pointerup', onWinUp);
  window.addEventListener('pointercancel', onWinUp);
  window.addEventListener('blur', onBlur);
  return {
    el: btn,
    get dragDown() { return down; }, // I693 (side patch 5): the fire finger is down (resolveAimPoint aim source)
    takeDragDelta() { return drag.take(); }, // I693 (side patch 5): consume + zero the accumulated px delta
    show(v) { if (btn.style.display !== (v ? 'flex' : 'none')) btn.style.display = v ? 'flex' : 'none'; },
    dispose() {
      btn.removeEventListener('pointerdown', onDown);
      btn.removeEventListener('pointermove', onMove);
      btn.removeEventListener('pointerup', onUp);
      btn.removeEventListener('pointercancel', onUp);
      window.removeEventListener('pointerup', onWinUp);
      window.removeEventListener('pointercancel', onWinUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}
