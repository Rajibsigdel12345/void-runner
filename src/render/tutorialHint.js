// ST-032: tutorial hints (first wave only). Controls line fades after ~6s.
export function createTutorialHint(root, opts = {}) {
  const touch = opts.touch === true; // I71: touch-aware control hint
  const DUR = 6; // total visible lifetime (s)
  const FADE = 2; // fade-out at the end
  const el = document.createElement('div');
  el.id = 'tutorial-hint';
  el.style.cssText = [
    'position:fixed', 'left:0', 'right:0', touch ? 'bottom:max(9%,100px)' : 'bottom:9%', 'z-index:9', // ST-740 (I816) G3: on touch, lift above the corner-button band - the ~95-char hint spans full width at bottom:9% (35px at 390h landscape), landing inside the FIRE/PAUSE band (16-92px from bottom); 100px clears the 92px button top in both orientations; desktop unchanged
    'pointer-events:none', 'text-align:center', 'user-select:none',
    'font-family:"Segoe UI",system-ui,sans-serif', 'font-weight:600',
    'font-size:calc(15px * var(--vr-fs,1))', 'letter-spacing:3px', 'color:#9fd0ff',
    'text-shadow:0 2px 10px rgba(0,0,0,0.9)', 'opacity:0',
  ].join(';');
  el.textContent = touch
    ? 'LEFT DRAG: THRUST   \u00b7   RIGHT DRAG: AIM   \u00b7   FIRE: HOLD (DRAG TO AIM)   \u00b7   2-FINGER: PAUSE' // ST-653: real touch model
    : 'WASD / ARROWS MOVE   \u00b7   MOUSE AIM   \u00b7   HOLD LMB FIRE   \u00b7   P PAUSE';
  root.appendChild(el);

  let t = 0;
  let on = false;

  function show() { t = 0; on = true; }
  function hide() { on = false; t = 0; el.style.opacity = '0'; }

  function sync(dt, motionOff) {
    if (!on) return;
    t += dt;
    if (t >= DUR) { on = false; el.style.opacity = '0'; return; }
    let a = 1;
    const remain = DUR - t;
    if (remain < FADE) a = motionOff ? (remain > 0 ? 1 : 0) : remain / FADE;
    el.style.opacity = String(a);
  }

  return { el, show, hide, sync, get active() { return on; } }; // ST-655 (I702): expose visibility for the short-viewport combo-mute gate
}
