# Scope check - E136: POWER-UP VARIETY II - Nova Burst + Phase Shift (G136.0) - FROZEN

User request (2026-12-02, continued NO-STOPS thread): keep shipping player-facing content epics autonomously; asset-store FIRST (itch.io / Blender MCP asset libraries / slight mods allowed), procedural fallback. The Blender MCP asset libraries were RE-VERIFIED this session via get_addon_status: polyhaven OFF / sketchfab OFF / polypizza OFF, generators (tripo/hunyuan3d/hyper3d/meshy) OFF, worlds/media OFF (addon v2.0, Blender 5.2.3 LTS, up to date). Cannot be toggled from the agent (user must tick them in the Blender add-on panel) -> documented non-deviation (I773/I795/I798/I799 precedent). Both emblems + all VFX are procedural (extruded star + ghost dome + particle ramp + oscillator cues); no GLB needed.

Base: I800 CLOSED + pushed (8e598a0). dist 7,646,180 B / 259 files. npm test 1,675/1,675. CUE_NAMES 36. CEILING 8,000,000 B (close target 7,897,600 B; headroom 251,420 B).

## Recon (deeded pipeline reads; tree unchanged since I800, re-verify each needle at edit time)

- src/core/powerups.js: POWERUP_TYPES frozen 9, TIMED frozen 8 (all but bomb), timeLeft literal in BOTH ctor and clear(). pickType wave-gating: wof(t) = (fw && fw[t]!=null && (wave==null || wave<fw[t])) ? 0 : (ww && ww[t]!=null ? ww[t] : (ws[t]||0)) -> a NEW type with NO weights.weights entry but firstWave/waveWeights entries is bit-identical before its gate (zero weight) and rolls in after. apply(): dur>0 -> timeLeft refresh (+shieldHits=1 only for shield); dur 0 -> pendingInstant one-shot; takeInstant() dispatch.
- src/core/config.js: powerup block - weights {rapid 20, spread 20, shield 15, magnet 15, bomb 10, overdrive 10, slowmo 10} (dropTable.test.js pins key-count 7 + sum 100 - DO NOT TOUCH; extend via firstWave/waveWeights only, both already have the overcharge/drone precedent). types.bomb {dur 0, invuln 1.0} = the instant pattern. fx.palette.pickup = one-line object, 9 hexes -> append nova: 0x7d9dff, phase: 0xd0ffd8. fx.shakeTable / fx.flashTable exist; only pickup-flash precedent is overdrive: 0.15.
- src/core/game.js: takeInstant dispatch (bomb -> bombBlast; add else-if nova -> novaBlast; then emit('instant')). bombBlast() at ~L: per-rock shatter loop (field.shatter -> score w/ gbf/gbMul/golden/shielded -> scoreKeeper.kill -> emit('kill') -> skill.onEvent('kill') -> maybeDrop + emit('powerupDrop')) -> extract shared helper _shatterRockWithScore(r). Enemy bolts live in this.enemyBullets (EnemyBulletField, bullets[{pos,dead}], auto-compact).
- src/core/ship.js: ctor sets invuln=0; get isInvulnerable() { return this.invuln > 0; } -> add this.phase=false + OR-gate (refresh, never stacks); ~15 damage sites read isInvulnerable so phase is free there; damage() is unreachable during phase so no double-invuln bug.
- src/render/powerupMesh.js: TYPES map {color, emissive, make}; LETTERS (used R S H B M O T C D - N and P free); letterTexture(letter, ringHex) badges; pool 4; white COLOR_0 attrs.
- src/render/shipMesh.js: bodyMat/wingMat/cockpitMat; main.js createShipMesh L264 + sync call L1497 -> add setPhase(on, t): transparent + opacity 0.45 + 0.1*sin(6t), +0 programs.
- src/main.js: SFX_CUES literal (powerup/bomb precedent); pickup SFX ternary chain -> extend phase -> 'phaseIn'; nova blast event -> 'novaBurst'. Pickup-sparkle FX branch auto-covers new palette entries.
- src/render/audio.js CUES -> append novaBurst + phaseIn. tests/audio.test.js CUE_NAMES 36 -> 37 (I802) -> 38 (I803); weight-pin length matches CUE_NAMES.
- strings.js hud.pu.* keys en/zh/ja (check strings.test.js key-count pin before adding); hud.js PU_STYLE for the phase chip + drain bar (instant nova needs no chip).

## P1 (I802): ST-732 NOVA BURST - instant radial blast

config: types.nova = { dur: 0, radius: 6.5, invuln: 0.6 }; firstWave.nova = 12; waveWeights.nova = 6.
game.js novaBlast(): ship.invuln = 0.6; rocks within 6.5 u via extracted _shatterRockWithScore(r); enemyBullets within 6.5 u -> dead=true (field-clear, NO score); emit('nova', {pos, rocks, bolts}).
FX (main.js, model on the 'bomb' branch): shake nova 0.82, flash nova 0.3, radial particle burst (new palette ramp, NO luma-250 white).
Audio: novaBurst {sine, f0 180, f1 55, dur 0.35, gain 0.40, min 0.10, noise 0.35} (under bomb 0.55).
Color 0x7d9dff (luma 157.3 >= pickup floor 110, margin 47; hue ~227deg, >=30deg from shield cyan / overdrive violet). Emblem: procedural 8-point star (THREE.Shape 16 alt outer/inner verts, ExtrudeGeometry ~0.12 deep, outer 0.5 / inner 0.22), letter N.
~8 seeded tests: pre-gate (w1-11) roll bit-identical + post-gate roll present; nova radius in/out; bolt clear gives no score; one-shot instant (no second blast); config dur/radius/invuln pins.

## P2 (I803): ST-733 PHASE SHIFT - timed intangibility

config: types.phase = { dur: 5 }; firstWave.phase = 10; waveWeights.phase = 6.
powerups.js: POWERUP_TYPES += phase, TIMED += phase, timeLeft.phase in BOTH ctor + clear().
ship.js: this.phase=false ctor; isInvulnerable -> invuln>0 || phase. game.js step(): this.ship.phase = this.powerups.active('phase') near powerups.step (refresh, never stacks; shield never fires during phase).
shipMesh.setPhase(on, t): body/wing/cockpit transparent, opacity 0.45 + 0.1*sin(6t) shimmer; +0 programs; main.js wires the call in the ship sync.
Audio: phaseIn {sine, f0 360, f1 960, dur 0.32, gain 0.16, min 0.10}. main.js pickup SFX chain: phase -> 'phaseIn'.
HUD: PU_STYLE.phase chip 'P' + drain bar (hud.js).
Color 0xd0ffd8 (luma 242.2 < 250; distinct from magnet 0x69f0ae). Emblem: ghost dome (SphereGeometry thetaLength ~0.55pi, XZ orientation checked), letter P.
~6+ seeded tests: pre-gate (w1-9) bit-identical + post-gate roll; intangibility on (damage() no-op + no shield consume) / off (expiry restores); refresh does not stack (timeLeft refresh, no duration addition beyond refresh semantics); config dur pin.

## NOT doing (ponytail):

No new GLB, no texture, no post-FX pass, no new draw calls beyond the two pooled pickup emblems, no ship material program change (+0 programs: same material objects, transparent flag toggled), no config.weights change, no endless/campaign split (both get both), no i18n beyond the 2 hud.pu keys x3 locales, no menu/setting changes, no E137 content.

## Pin / gate expectations (WITH MEASUREMENT at close)

Nova/phase are wave-gated (w12/w10) via the zero-weight pre-gate mechanism: causal483/495 pilots die w2, playframe windows frozen w1, pwa491 menu-only, fleet628 has no new GLB (41/41 GLB / 222,237 t / 98 meshes verbatim) -> EXPECT 6/6 EXACT, ZERO re-pins at G136.0. If any marker moves, C1-restore before proceeding (the E95-E105 lesson: measurement before ship, revert with measurement).
sweep804 band 80500 (30 fresh seeds) = MEASUREMENT ONLY (tuning program ended E110).
dist projection: code-only ~5-8 KB per ship iter; CEILING 8,000,000 / close target 7,897,600 HOLD; CLOSE FLOOR E136 = 7,897,600 - final dist, expected >= ~240,000 B >> 102,400 B floor (cut ladder not invoked).

## Iter layout

I801 OPEN (docs-only) -> I802 P1 SHIP Nova Burst -> I803 P2 SHIP Phase Shift -> I804 G136.0 CLOSE.
