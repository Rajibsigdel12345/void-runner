# Scope check - E135: GUNS FELT - the damage types get a face (G135.0) - FROZEN

User request (2026-12-02 session, the user's own weapon ask, verbatim): "you added the feature like plasma gun and other ammo type but they all look the same and does not do extra damage type nor vfx or anything... please improve them... you can use the asset library if you need vfxs or blender asset of something." Autonomous NO-STOPS thread (user: "you donot have to stop... you can go on").

Base: I797 CLOSED + pushed (28312fb). dist 7,645,209 B / 259 files. npm test 1,675/1,675. CEILING 8,000,000 B (close target 7,897,600 B; headroom 252,391 B).

## Recon (measured this session - CORRECTS the stale prior checkpoint)

The prior checkpoint assumed plasmaBlast/missileSplash detonation VFX+SFX were unwired. They are NOT: the weapon thread already shipped a LOT across E128 (I777) / E129 (I781/782) / E133 (I793), all CLOSED:
- Distinct silhouettes (cylinder shot / 7.0 rb white beam / cone / wobble icosahedron gem) - E129/I781, src/render/bulletPool.js.
- Distinct colors: cannon tier-cyan (0x7fe4ff/0x8affc0/0xd6f6ff), rail 0xffffff (E133), missile amber 0xffc24a, plasma violet 0x9d7bff.
- Distinct trails (rail x3.4, missile y1.5, plasma x1.4/y1.8, cannon bit-identical), per-kind impact sparks, burn coat (0x7a5a4a + 0xb06bff hum) + embers.
- Detonation VFX already wired in src/main.js: plasmaBlast -> radial burst + shockwave ring + shake; missileSplash -> radial burst + ring + shake. SFX: plasmaBlast -> plasmaDetonate, missileSplash -> missileBoom (both exist in audio.js).
- Sim damage IS real (config.weapons): rail dmg 3/4/6 pierce 1/2/3; missile homing + blast 1.6/1.8/2.0; plasma blast 3.0/3.2/3.5 + burn (1.2 s / 1.5 dps / max 24, rocks-only). game.js applies them.
- HUD weapon chip + menu picker tag lines (E133) show name+tag per weapon.

So the "look the same / no extra damage" complaint is largely fixed. The REAL remaining gaps (what E135 closes):
1. Missile FIRE reuses the generic 'swish' cue (main.js L1204: e.data.kind === 'missile' ? 'swish' : ...). Cannon/rail/plasma fire are all distinct; only missile is generic.
2. railPierce reuses 'shieldHit' (SFX_CUES.railPierce: 'shieldHit'). The pierce-through has no distinct "tink."
3. No legible "damage-type tell" at the moment special damage lands - the sparks/rings are fast + subtle; a player cannot read "that's a splash / a boom / a pierce" from the visual alone.

Asset policy (user directive, stated repeatedly: online stores FIRST, slight mods allowed, procedural fallback): the Blender MCP asset libraries were re-checked this session - all three STILL OFF (polyhaven/sketchfab/polypizza; generators off; addon v2.0, Blender 5.2.3 LTS; cannot be toggled from the agent, the user must tick them in the Blender N-panel) -> documented non-deviation (I773 + I795 + E133 precedent). No new GLB, no texture, no VFX asset needed: the "tell" is a floating HUD text popup (a DOM node already in the pool) and the two cues are oscillator/noise envelopes (the audio.js idiom). Proceeding procedural per the user's own fallback rule.

## P1 (I799): ST-731 GUNS FELT (render-only: 2 SFX cues + 3 damage-type tells)

Render-only, code-only, ~1 KB. Zero core-sim change, zero World-RNG change, zero new GLB, zero config.js change. All edits are render-layer consumers (main.js event handlers + audio.js + scorePopups.js + strings.js + 1 test). No emitted event.data changes -> causal/playframe pins byte-identical.

1. src/render/audio.js - add 2 cues to CUES (background/event tiers, gains pinned):
   - missileLaunch: { type:'sawtooth', f0:180, f1:520, dur:0.14, gain:0.10, min:0.10, noise:0.18 } (rising launch whoosh; distinct from the descending swish 300->100).
   - railPierce: { type:'triangle', f0:1800, f1:900, dur:0.08, gain:0.14, min:0.05 } (bright metallic "tink"; distinct from shieldHit square 880->220+noise).
   CUE_NAMES 34 -> 36.
2. src/main.js:
   - fire-kind branch L1204: ... e.data.kind === 'missile' ? 'swish' : 'shoot' -> ... e.data.kind === 'missile' ? 'missileLaunch' : 'shoot'.
   - SFX_CUES.railPierce: 'shieldHit' -> 'railPierce'.
   - 3 floating damage-type tells reusing popups.add, in the existing handlers (NOT fxCount-gated, unlike the kill popup - a tell is always legible):
     - plasmaBlast (L1292) -> popups.add(pos.x, pos.y, tr('hud.tell.splash'), { color: hex2css(plasmaBullet), small: true }).
     - missileSplash (L1293) -> tr('hud.tell.boom'), hex2css(missileBullet).
     - railPierce (L1305) -> tr('hud.tell.thru'), hex2css(railBullet).
   hex2css helper: '#' + (0x0|h).toString(16).padStart(6,'0'); palette from CONFIG.fx.palette.{plasmaBullet,missileBullet,railBullet} (0x9d7bff / 0xffc24a / 0xffffff).
3. src/render/scorePopups.js - extend add(x,y,text,opts): add color (highest-priority override) + small (12 px vs default 15 px); add color:null + small:false to the item struct + pool init.
4. src/core/strings.js - 3 keys x3 locales (near the hud.wpnTag block): en THRU / SPLASH / BOOM; zh 贯穿 / 溅射 / 爆破; ja 貫通 / 範囲 / 爆発.
5. tests/audio.test.js - add 'missileLaunch','railPierce' to CUE_NAMES (line 59 asserts Object.keys(w).length === CUE_NAMES.length); pin w.missileLaunch === 0.10 + w.railPierce === 0.14 for drift.

NOT doing (ponytail): no new GLB / texture / VFX asset (libs OFF - procedural HUD tell + 2 oscillator cues); no core-sim / damage change (the sim is already differentiated - this is the PROOF layer, not the damage); no new draw calls (the tells are DOM popups, zero 3D draws); no config.js change; no campaign/replay impact (render consumers only).

## P2 (I800): G135.0 CLOSE

Kit cloned from .evidence/I797/ -> .evidence/I800/ (count-asserted reps only: runner header, OUTDIR/PFDIR, harness path, CLOSEGATE label, sweep band 80000 [fresh], tag sweep800, outputs sweep800.json / results800.txt, CLOSE-E135 report line, weapon-tells appended to the sweep tree list x2). 6 markers VERBATIM: causal483 368 B / causal495 2,673 B uv=3 / playframe483 6,523 B / playframe491 6,442 B / pwa491 919 B / fleet628 1,234 B (41/41 GLB / 222,237 t / 98 meshes - NO new GLB, NO fleet re-pin). Sweep band 80000 (30 seeds) MEASUREMENT ONLY (the tuning program ended at E110). CLOSE FLOOR E135 = 7,897,600 - dist (must be >= 102,400 B, else the cut ladder: C1 tells off - NOT expected to be needed). Push at close.

## Pin / gate expectations (WITH MEASUREMENT at each ship)

- causal483/495 EXACT: both pins die at wave 2 (score 13350) - E135 is render-only (SFX cue names + DOM popups), no core sim, no World RNG, no config change -> the pinned sim stream is bit-identical. Verify, do not assume.
- playframe483/491 EXACT, zero re-pins: the A window is MENU (no World); the B window is wave 1 (reseed 71200/71201) - the new cues/tells fire only on fire/detonation events which the frozen frames do not reach; no new 3D draw calls. Verify, do not assume.
- pwa491 11/11 EXACT (static manifest). fleet628 41/41 GLB / 222,237 t / 98 meshes EXACT (NO new GLB). CUE_NAMES 34 -> 36 (2 new cues - the audio.test.js CUE_NAMES array updated in lockstep).
- dist WITH MEASUREMENT at each ship; CEILING 8,000,000 HOLDS (headroom 252,391 B; +~1 KB, no re-pin expected).

## SHIPPED (I799, P1)

- P1 SHIPPED: WEAPON DAMAGE-TYPE TELLS - 2 new audio cues [missileLaunch sawtooth 180->520 Hz 0.14 s g 0.10; railPierce triangle 1800->900 Hz 0.08 s g 0.14 metallic tick] + 2 SFX_CUES rewires [missile fire was 'swish', railPierce was 'shieldHit'] + 3 damage-type tells floating at the event position in the weapon's own palette color [SPLASH violet 0x9d7bff on plasmaBlast / BOOM amber 0xffc24a on missileSplash / THRU white 0xffffff on railPierce] via the scorePopups {color, small} extension + 3 hud.tell strings x3 locales; CUE_NAMES 34 -> 36 + 2 weight pins; zero core-sim change, 0 new draw calls, 0 new GLB [Blender MCP asset libraries re-checked ALL OFF at I798, documented non-deviation, procedural per the stores-first-then-procedural fallback rule]; SMOKE799 PASS 10/10; npm test 1,675/1,675; dist 7,645,209 -> 7,646,180 B / 259 (+971 B).

## CLOSED (I800, G135.0)

- P2 (I800) G135.0 CLOSE: CLOSEGATE800 6/6 EXACT zero re-pins (kit cloned from the I797 close kit, 6 markers verbatim, all .out MD5-identical - I799's cues fire only on fire/detonation events and the tells are DOM-only popups, so no pinned path moves); sweep800 band 80000 MEASUREMENT ONLY: 30/30 died, median wave 10, wave 5-6 band 2 of 30 (below the E110 accepted floor 8/30), SPLICER 9 of 30 (lineage: sweep651/659 7/30; sweep797 6/30), reach13 3 of 30, deepest 80025 wave 14 231,397 pts 648 kills (80009 w13 221,630 615 / 80010 w12 197,498 564 / 80005 w13 167,697 490); kill mix SPLICER 9 / rock_S 6 / rock_M 4 / gunship 2 / sentry 2 / ionBank 2 / bullet_unknown 2 / wasp 2 / MONOLITH 1; w10cleared 8/30; w6 clear median 10.305 s; dist byte-identical 7,646,180 B / 259; CLOSE FLOOR E135 = 7,897,600 - 7,646,180 = 251,420 B >= 102,400 B floor, cut ladder NOT invoked; CEILING 8,000,000 HOLDS; npm test 1,675/1,675; E135 CLOSED.
