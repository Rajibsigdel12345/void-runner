// Void Runner - explicit on-screen FIRE button (side patch 2026-11-29, mobile control redesign).
// Coarse-pointer only (zero DOM on mouse/keyboard): the right-zone finger slides the camera/nozzle
// aim (PUBG-style) and does NOT fire; firing is this dedicated button. Drives input.setTouchFire,
// whose release keeps the FIRE_TAIL tap guarantee (>=1 bullet per tap). stopPropagation keeps the
// button's pointer events from reaching the window zone logic (no pause gesture, no aim point).
export function createFireButton(onFireDown, onFireUp) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'vr-fire-btn';
  btn.setAttribute('aria-label', 'Fire');
  btn.textContent = 'FIRE';
  btn.style.cssText = 'position:fixed;bottom:calc(16px + env(safe-area-inset-bottom,0px));right:calc(80px + env(safe-area-inset-right,0px));z-index:30;display:none;align-items:center;justify-content:center;width:calc(76px * var(--vr-fs,1));height:calc(76px * var(--vr-fs,1));border-radius:50%;border:2px solid rgba(255,122,80,0.55);background:rgba(64,16,10,0.66);color:#ffd9c4;font-family:"Segoe UI",system-ui,sans-serif;font-size:calc(13px * var(--vr-fs,1));font-weight:800;letter-spacing:2px;padding:0;touch-action:none;user-select:none;-webkit-user-select:none;pointer-events:auto;cursor:pointer;';
  let down = false;
  const stop = (e) => e.stopPropagation();
  const onDown = (e) => { stop(e); e.preventDefault(); down = true; onFireDown(); btn.blur(); };
  const onUp = (e) => { if (e.pointerType === 'touch') stop(e); if (down) { down = false; onFireUp(); } };
  const onWinUp = () => { if (down) { down = false; onFireUp(); } }; // finger slid off the button mid-hold
  btn.addEventListener('pointerdown', onDown);
  btn.addEventListener('pointerup', onUp);
  btn.addEventListener('pointercancel', onUp);
  window.addEventListener('pointerup', onWinUp);
  window.addEventListener('pointercancel', onWinUp);
  window.addEventListener('blur', onWinUp);
  return {
    el: btn,
    show(v) { if (btn.style.display !== (v ? 'flex' : 'none')) btn.style.display = v ? 'flex' : 'none'; },
    dispose() {
      btn.removeEventListener('pointerdown', onDown);
      btn.removeEventListener('pointerup', onUp);
      btn.removeEventListener('pointercancel', onUp);
      window.removeEventListener('pointerup', onWinUp);
      window.removeEventListener('pointercancel', onWinUp);
      window.removeEventListener('blur', onWinUp);
    },
  };
}
