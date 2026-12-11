// Void Runner - HUD (ST-016; I44 UI/UX pass). DOM overlay; text updates only on
// change; drain bars quantized (chips 1/20, combo 1/40) so style writes stop
// once the displayed value is unchanged.
import { CONFIG } from '../core/config.js';
import { t as tr, onLocale } from '../core/strings.js'; // I404: ST-374 + I405: ST-375 locale
import { zoneNameKey } from '../core/level.js'; // ST-457 (E64): campaign zone name

// I44: power-up indicator chips (GDD: top-right "active power-up timers").
// Accessibility (GDD): shape + color + label - never color alone. Palette
// matches the GDD power-up colors.
const PU_STYLE = {
  rapid:  { letter: 'R', color: '#ffe08a' },
  spread: { letter: 'S', color: '#ffa657' },
  shield: { letter: 'H', color: '#53d8ff' },
  magnet: { letter: 'M', color: '#7dff9e' },
  overdrive: { letter: 'O', color: '#ff6ae2' },
  slowmo: { letter: 'T', color: '#9fe8ff' }, // ST-116
  overcharge: { letter: 'C', color: '#b06bff' }, // ST-701 (I749)
  drone: { letter: 'D', color: '#ffe08a' }, // ST-702 (I750)
  phase: { letter: 'P', color: '#d0ffd8' }, // I803/ST-733 (E136 P2)
  mirror: { letter: 'K', color: '#dfe9ff' }, // I807/ST-735 (E137 P2): timed rim reflection (chip + drain bar via the chip builder)
};

const MOD_TAG = { fast: '#ff9a6b', small: '#6fe3ff', inward: '#8bff9e', big: '#c99eff' }; // I93: persistent active-modifier tag (labels -> strings.js I404); ST-228: big

// I112: combo text brightens as the chain climbs multiplier tiers (index = tier, 0..tierCount).
const TIER_COLOR = ['#ffe08a', '#ffe08a', '#fff0b0', '#fff6cf', '#fffdf2', '#ffffff'];

// I123: hex number -> css color (weapon-level pips read CONFIG.fx.palette.bulletLevel).
function hexColor(h) { return '#' + (h >>> 0).toString(16).padStart(6, '0'); }

export function createHUD(root) {
  const el = document.createElement('div');
  el.id = 'hud';
  el.style.cssText = [
    'position:fixed', 'inset:0', 'pointer-events:none', 'z-index:10',
    'font-family:"Segoe UI",system-ui,sans-serif', 'color:#cfe4ff',
    'text-shadow:0 1px 3px rgba(0,0,0,0.8)', 'user-select:none',
  ].join(';');

  function box(pos, css = '') {
    const d = document.createElement('div');
    d.style.cssText = `position:absolute;${pos};${css}`;
    el.appendChild(d);
    return d;
  }

  const scoreBox = box('top:14px;left:18px');
  // I160: compact score row - the combo multiplier rides inline next to the
  // score (hidden while there is no chain), so the bottom-center block shrinks
  // to a heat bar.
  const scoreRow = document.createElement('div');
  scoreRow.style.cssText = 'display:flex;align-items:baseline;gap:8px;';
  const score = document.createElement('div');
  score.id = 'hud-score';
  score.style.cssText = 'font-size:calc(24px * var(--vr-fs,1));font-weight:700;letter-spacing:1px;';
  const mult = document.createElement('span');
  mult.id = 'hud-mult';
  mult.style.cssText = 'font-size:calc(15px * var(--vr-fs,1));font-weight:800;letter-spacing:1px;display:none;transform-origin:left center;';
  scoreRow.append(score, mult);
  const best = document.createElement('div');
  best.style.cssText = 'font-size:calc(13px * var(--vr-fs,1));opacity:0.9;margin-top:2px;'; // I44: 0.75 -> 0.9 contrast
  scoreBox.append(scoreRow, best);

  // I123: weapon-level indicator (WPN label + 3 pips) under the score, top-left.
  const wpnBox = box('top:88px;left:18px'); // ST-318 (I347): E31 minor (b) - clears the BEST x WPN 280 px^2 cross (I319); >=20px gap bar
  const wpnLabel = document.createElement('div');
  wpnLabel.style.cssText = 'font-size:calc(11px * var(--vr-fs,1));font-weight:800;letter-spacing:2px;opacity:0.85;margin-bottom:3px;';
  wpnLabel.textContent = tr('hud.wpn');
  wpnBox.appendChild(wpnLabel);
  const pipRow = document.createElement('div');
  pipRow.style.cssText = 'display:flex;gap:5px;';
  const pips = [];
  for (let pi = 0; pi < 3; pi++) {
    const p = document.createElement('span');
    p.style.cssText = 'display:inline-block;width:10px;height:10px;border-radius:50%;background:rgba(255,255,255,0.16);';
    pipRow.appendChild(p);
    pips.push(p);
  }
  wpnBox.appendChild(pipRow);  const wpnTag = document.createElement('div'); // E133 (I793, ST-729): weapon flavor tag under the pips
  wpnTag.style.cssText = 'font-size:calc(11px * var(--vr-fs,1));opacity:0.8;margin-top:3px';
  wpnBox.appendChild(wpnTag);

  const waveBox = box('top:16px;left:50%;transform:translateX(-50%);text-align:center');
  const wave = document.createElement('div');
  wave.style.cssText = 'font-size:calc(18px * var(--vr-fs,1));font-weight:600;letter-spacing:4px;'; // I44: full opacity
  waveBox.appendChild(wave);
  const waveMod = document.createElement('div'); // I93: active modifier shown for the whole wave (not just the start banner)
  waveMod.style.cssText = 'font-size:calc(12px * var(--vr-fs,1));font-weight:700;letter-spacing:2px;margin-top:3px;text-shadow:0 1px 3px rgba(0,0,0,0.8);display:none;';
  waveBox.appendChild(waveMod);
  const timer = document.createElement('div'); // ST-697 (I745): TIME ATTACK countdown
  timer.id = 'hud-timer';
  timer.style.cssText = 'font-size:calc(16px * var(--vr-fs,1));font-weight:800;letter-spacing:2px;margin-top:4px;color:#ffd27a;text-shadow:0 1px 3px rgba(0,0,0,0.8);display:none;';
  waveBox.appendChild(timer);
  const bossBox = document.createElement('div'); // ST-698 (I746): BOSS RUSH - bosses defeated counter
  bossBox.id = 'hud-bosses';
  bossBox.style.cssText = 'font-size:calc(16px * var(--vr-fs,1));font-weight:800;letter-spacing:2px;margin-top:4px;color:#b18cff;text-shadow:0 1px 3px rgba(0,0,0,0.8);display:none;';
  waveBox.appendChild(bossBox);
  // ST-457 (E64): campaign level/zone + checkpoint indicator (top-center under the wave box; hidden in endless).
  const campBox = box('top:64px;left:50%;transform:translateX(-50%);text-align:center;display:none;');
  const campLevel = document.createElement('div');
  campLevel.id = 'hud-camp-level';
  campLevel.style.cssText = 'font-size:calc(11px * var(--vr-fs,1));font-weight:800;letter-spacing:3px;opacity:0.85;';
  const campZone = document.createElement('div');
  campZone.id = 'hud-camp-zone';
  campZone.style.cssText = 'font-size:calc(14px * var(--vr-fs,1));font-weight:600;letter-spacing:2px;margin-top:1px;';
  const campCp = document.createElement('div');
  campCp.id = 'hud-camp-cp';
  campCp.style.cssText = 'font-size:calc(10px * var(--vr-fs,1));font-weight:800;letter-spacing:2px;margin-top:3px;color:#7dff9e;';
  campBox.append(campLevel, campZone, campCp);

  const livesBox = box('top:14px;right:18px;text-align:right');
  const lives = document.createElement('div');
  lives.id = 'hud-lives'; // ST-269 (I284): probeable (score already has hud-score)
  lives.style.cssText = 'font-size:calc(22px * var(--vr-fs,1));letter-spacing:3px;color:#ff6d8a;';
  livesBox.appendChild(lives);

  // I44: power-up chips below lives; chip appears while timer > 0.
  const chipCol = box('top:46px;right:18px;text-align:right');
  const chips = {};
  for (const t of Object.keys(PU_STYLE)) {
    const s = PU_STYLE[t];
    const chip = document.createElement('div');
    chip.style.cssText = 'display:none;width:calc(96px * var(--vr-fs,1));margin-top:6px;';
    const top = document.createElement('div');
    top.style.cssText = `font-size:calc(13px * var(--vr-fs,1));font-weight:700;letter-spacing:1px;color:${s.color};white-space:nowrap;`;
    const letter = document.createElement('span'); // I70: letter badge (R/S/H/B/M/O)
    letter.style.cssText = `display:inline-flex;align-items:center;justify-content:center;width:1em;height:1em;margin-right:7px;font-size:calc(13px * var(--vr-fs,1));font-weight:800;line-height:1;color:#08101f;background:${s.color};border-radius:0.18em;`;
    letter.textContent = s.letter;
    const puLabel = document.createTextNode(tr('hud.pu.' + t)); // ST-375: captured for locale re-emit
    top.append(letter, puLabel);
    const track = document.createElement('div');
    track.style.cssText = 'height:3px;margin-top:2px;background:rgba(255,255,255,0.15);';
    const fill = document.createElement('div');
    fill.style.cssText = `height:100%;width:100%;background:${s.color};transform-origin:left center;transform:scaleX(1);`;
    track.appendChild(fill);
    chip.append(top, track);
    chipCol.appendChild(chip);
    chips[t] = { chip, fill, lastBar: -1, label: puLabel }; // ST-375: + label text node
  }

  // I160: bottom-center is a compact combo heat bar (small label + 4s drain);
  // the chain/multiplier text now rides the score line (top-left).
  const heatWrap = box('bottom:26px;left:50%;transform:translateX(-50%);text-align:center;transition:opacity 0.15s linear');
  const comboLabel = document.createElement('div');
  comboLabel.id = 'hud-combo-label';
  comboLabel.textContent = tr('hud.combo');
  comboLabel.style.cssText = 'font-size:calc(10px * var(--vr-fs,1));font-weight:800;letter-spacing:3px;margin-bottom:4px;color:#ffe08a;opacity:0.9;';
  const comboTrack = document.createElement('div');
  comboTrack.id = 'hud-combo-track';
  comboTrack.style.cssText = 'width:calc(150px * var(--vr-fs,1));height:3px;margin:0 auto;background:rgba(255,255,255,0.15);';
  const comboFill = document.createElement('div');
  comboFill.style.cssText = 'height:100%;width:100%;background:#ffe08a;transform-origin:left center;transform:scaleX(1);';
  comboTrack.appendChild(comboFill);
  heatWrap.append(comboLabel, comboTrack);
  heatWrap.style.opacity = '0';

  const cache = {};
  function set(part, node, text) {
    if (cache[part] === text) return;
    cache[part] = text;
    node.textContent = text;
  }

  let lastComboBar = -1;
  const reduceMotion = (typeof window !== 'undefined' && window.matchMedia) ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false; // I112 a11y: skip scale pop
  let prevKills = 0;    // I112: kill-feedback pop trigger (kills counter)
  let prevTier = 0;     // I112: tier-up moment -> bigger pop
  let popScale = 1;     // I112: combo text scale, 1 = settled
  let prevTime = null;  // I112: sim dt source for pop decay
  let lastModTag = ''; // I93: cache for the persistent modifier tag
  function render(world, opts = {}) {
    set('score', score, String(world.score));
    set('best', best, opts.best > 0 ? tr('hud.best',{best:opts.best}) : '');
    set('wave', wave, world.wave > 0 ? tr('hud.wave',{wave:world.wave}) : '');
    const modTag = (world.waves && world.waves.activeMod && MOD_TAG[world.waves.activeMod]) ? world.waves.activeMod : 'none'; // I93
    if (modTag !== lastModTag) {
      lastModTag = modTag;
      if (modTag !== 'none') { waveMod.textContent = tr('hud.mod.' + modTag); waveMod.style.color = MOD_TAG[modTag]; waveMod.style.display = 'block'; }
      else { waveMod.textContent = ''; waveMod.style.display = 'none'; }
    }
    // ST-697 (I745): TIME ATTACK countdown (change-driven; hidden in every other mode).
    const taOn = world.mode === 'timeattack';
    if (taOn !== this._taOn) {
      this._taOn = taOn;
      timer.style.display = taOn ? 'block' : 'none';
      cache['taSec'] = null; cache['taCol'] = null;
    }
    if (taOn) {
      const s = Math.ceil(Math.max(0, world.taRemaining || 0));
      if (cache['taSec'] !== s) {
        cache['taSec'] = s;
        timer.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      }
      const tcol = s <= 30 ? '#ff6d8a' : '#ffd27a';
      if (cache['taCol'] !== tcol) { cache['taCol'] = tcol; timer.style.color = tcol; }
    }
    // ST-698 (I746): BOSS RUSH - bosses defeated counter (change-driven; hidden in every other mode).
    const brOn = world.mode === 'bossrush';
    if (brOn !== this._brOn) {
      this._brOn = brOn;
      wave.style.display = brOn ? 'none' : ''; // ST-740 (I816) G2: suppress the WAVE label in boss rush - the 2nd waveBox line (#hud-bosses ~42-61px) collided with the bossHealth nameplate pinned top:54px center (bossHealth.js L6); hidden, the chip is the 1st line (20-39px), clearing the nameplate by 15px; wave number still announced by the wave banner
      bossBox.style.display = brOn ? 'block' : 'none';
      cache['brN'] = null;
    }
    if (brOn) {
      const bn = world.bossKills || 0;
      if (cache['brN'] !== bn) { cache['brN'] = bn; bossBox.textContent = tr('hud.bosses', { n: bn }); }
    }
    // I123: weapon-level pips - fill by level, recolor by level; write only on change.
    const wl = (typeof world.weaponLevel === 'function') ? world.weaponLevel() : 1;
    if (cache['wpn'] !== wl) {
      cache['wpn'] = wl;
      const wcol = hexColor(CONFIG.fx.palette.bulletLevel[Math.min(2, wl - 1)]);
      for (let i = 0; i < 3; i++) pips[i].style.background = i < wl ? wcol : 'rgba(255,255,255,0.16)';
    }
    // E133 (I793, ST-729): weapon identity chip - name + flavor tag, change-driven on the loadout kind
    // (read-only world read; works in all modes incl. replay where the world carries the saved loadout).
    const wk = (world.weapons && world.weapons.spec && world.weapons.spec.kind) || 'cannon';
    if (cache['wpnK'] !== wk) {
      cache['wpnK'] = wk;
      wpnLabel.textContent = tr('menu.weapon.' + wk);
      wpnLabel.style.color = hexColor(wk === 'cannon' ? CONFIG.fx.palette.bulletLevel[0] : CONFIG.fx.palette[wk + 'Bullet']);
      wpnTag.textContent = tr('hud.wpnTag.' + wk);
    }
    const n = world.lives;
    set('lives', lives, '♥'.repeat(n) + '♡'.repeat(Math.max(0, world.livesMgr.max - n)));

    // ST-457 (E64): campaign level/zone + checkpoint indicator (change-driven; hidden in endless).
    const campOn = world.mode === 'campaign';
    if (campOn !== this._campOn) { this._campOn = campOn; campBox.style.display = campOn ? '' : 'none'; }
    if (campOn) {
      const ls = world.levelState;
      set('campLevel', campLevel, tr('hud.camp.level', { level: ls.level }));
      set('campZone', campZone, tr(zoneNameKey(ls.level, ls.zone)));
      set('campCp', campCp, '\u25c6 ' + tr('hud.camp.cp', { zone: ls.zone }));
    }
    for (const t of Object.keys(chips)) {
      const c = chips[t];
      const left = world.powerups.timeLeft[t];
      if (left <= 0) {
        if (c.chip.style.display !== 'none') c.chip.style.display = 'none';
        c.lastBar = -1;
        continue;
      }
      if (c.chip.style.display === 'none') c.chip.style.display = 'block';
      const dur = CONFIG.powerup.types[t].dur; // > 0 for all timed types (see tests)
      const q = Math.floor(Math.min(1, Math.max(0, left / dur)) * 20) / 20;
      if (q !== c.lastBar) { c.lastBar = q; c.fill.style.transform = `scaleX(${q})`; }
    }

    const c = world.scoreKeeper.combo;
    if (c > 1) {
      heatWrap.style.opacity = (opts.comboMuted === true) ? '0' : '1'; // ST-655 (I702): short-viewport gate - the heat bar hides while the tutorial hint occupies the same bottom band
      // I160: multiplier rides the score line (top-left); big bottom text removed.
      if (mult.style.display === 'none') mult.style.display = 'inline-block';
      set('mult', mult, '\u00d7' + world.scoreKeeper.multiplier.toFixed(1));
      // I112 (I160): kill feedback pop + tier color. Kill = kills counter up; a tier-up pops bigger.
      const tierNow = world.scoreKeeper.tier;
      if (world.scoreKeeper.kills > prevKills) popScale = tierNow > prevTier ? 1.35 : 1.15;
      prevKills = world.scoreKeeper.kills;
      prevTier = tierNow;
      const tcol = TIER_COLOR[tierNow] || TIER_COLOR[0];
      if (cache['comboColor'] !== tcol) { cache['comboColor'] = tcol; mult.style.color = tcol; comboLabel.style.color = tcol; }
      const effPop = reduceMotion ? 1 : popScale;
      mult.style.transform = Math.abs(effPop - 1) > 0.001 ? 'scale(' + effPop.toFixed(3) + ')' : 'scale(1)';
      // I112: combo window bar driven by ScoreKeeper.heatAt() (I111) - single source for the drain.
      const q = Math.floor(world.scoreKeeper.heatAt(world.time) * 40) / 40;
      if (q !== lastComboBar) { lastComboBar = q; comboFill.style.transform = `scaleX(${q})`; }
    } else {
      heatWrap.style.opacity = '0';
      if (mult.style.display !== 'none') mult.style.display = 'none';
      mult.style.transform = 'scale(1)';
      lastComboBar = -1;
    }
    // I112: pop decay + sim-time tracking run every frame (even while the combo is hidden).
    const dtPop = prevTime === null ? 0 : Math.max(0, world.time - prevTime);
    popScale += (1 - popScale) * Math.min(1, dtPop * 12);
    prevTime = world.time;
  }

  let visible = true;
  function setVisible(v) { if (visible === v) return; visible = v; el.style.display = v ? '' : 'none'; }

  // ST-375: live locale switch - persistent labels only (score/wave/best/modTag re-derive every frame in render()).
  onLocale(() => {
    wpnLabel.textContent = tr('hud.wpn');
    cache['wpnK'] = null; // E133 (I793, ST-729): weapon chip re-derives on the next render frame
    comboLabel.textContent = tr('hud.combo');
    for (const k of Object.keys(chips)) chips[k].label.data = tr('hud.pu.' + k);
  }); // ST-375

  root.appendChild(el);
  return { el, render, setVisible };
}
