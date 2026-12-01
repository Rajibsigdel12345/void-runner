# Scope check - E126: WEAPON IDENTITY (G126.0) - FROZEN

User request (2026-12-01): the armory's four weapons (cannon, rail, missile, plasma) all look the same in flight and on fire - the player cannot tell them apart by eye, by ear, or by muzzle. Give each weapon an identity: its own muzzle, its own projectile look, its own cue.

Base: I769 CLOSED + pushed (daf068b). dist 7,604,768 B / 247 files. npm test 1,553/1,553. CLOSE FLOOR E125 = 292,832 B. CEILING 8,000,000 B (close target 7,897,600 B).

## Decision (ponytail): procedural wiring, zero new assets
- Asset-store-first recon attempted and documented: Blender MCP libraries (polyhaven / sketchfab / polypizza) ALL OFF in this environment; web recon found no VFX pack that fits a three.js pooled-particle architecture (the game has no GLB-animation VFX pipeline, a strict draw-call budget, and a dist ceiling).
- Everything the chapter needs already ships: the 512-slot pooled particle system (radial / ring / fountain, per-particle brightness jitter, FX-tier gated), the WebAudio cue table, the per-kind bullet pool (per-kind head materials + trail tints from CONFIG.fx.palette), and the per-kind palette entries (railBullet 0xd8f6ff / missileBullet 0xffc24a / plasmaBullet 0x9d7bff). The fix is wiring plus two small synthesized cues - not new assets, not new files beyond one test.
- No GLB, no new texture, no new DOM node, no new 3D draw calls.

## Scope
1. Per-kind muzzle VFX - main.js 'fire' particle branch (L1288):
   - cannon: UNCHANGED, byte-identical path (CONFIG.fx.muzzle).
   - rail: few bright ice-white fast sparks (palette railBullet, small count, high speed).
   - missile: larger slower amber fountain puff (palette missileBullet, shape fountain).
   - plasma: slow violet ring (palette plasmaBullet, shape ring, low speed, longer life).
   - all tunables in CONFIG.fx.muzzleByKind (cannon stays on the existing fx.muzzle).
2. Per-kind SFX - audio.js CUES:
   - new 'railShot': high descending zap (sawtooth 2200 -> 600, ~0.09 s, low gain, background tier).
   - new 'plasmaShot': low sine wobble (220 -> 90, ~0.25 s, low gain, background tier).
   - missile: reuses existing 'swish'. cannon: 'shoot' unchanged.
   - dispatch: main.js SFX dispatch extends the 'fire' event with a kind-based override (e.data.kind); SFX_CUES gains the two new entries.
3. Projectile identity - bulletPool.js:
   - rail head stretched along velocity (reuse the existing _basis quaternion + non-uniform scale; the per-kind scale is set EVERY frame, identity for other kinds, so pooled meshes never leak a stretch).
   - plasma head slow wobble (performance.now() scale oscillation).
   - missile: small amber exhaust puffs at live missile positions from the frame tick, shared ~0.05 s throttled cadence, fxCount-gated, pooled particles (0 new draw calls).
   - optional small per-kind trail nudges.
4. Rail pierce feedback - game.js:
   - 'fire' emit carries kind (game.js L662, shots already carry .kind from _spawn).
   - NEW 'railPierce' event when a rail bullet SURVIVES markHit (pierce budget spent, bullet continues) - emitted in onPlayerBulletHit (L145) via the find-survived pattern; main.js adds a railPierce branch: small ice spark burst + small tick cue (shieldHit reuse).
   - cannon pierce 0 -> never fires; missile/plasma have no pierce -> never fire; ally path untouched.

## Explicit non-scope
- No damage / balance changes: per-weapon dmg / pierce / blastRadius / homing stay exactly as shipped (config weapons registry untouched). The mechanical differences the player felt were missing are already real (rail pierces, missile homes, plasma blasts) - this chapter makes them visible and audible.
- No new weapons, pickups, UI, strings (no localization), or changes to enemy weapons.
- No sim-state change: fire/railPierce events are render + audio signals only; causal / playframe / pwa pins expected EXACT, re-pin WITH MEASUREMENT only if a shipped draw count or sim value actually moves.
- Campaign / replay inherit the shared pools automatically; no separate campaign path.

## Gates
- I770 (docs-only): this file + 7-doc bookkeeping; dist byte-identical 7,604,768 B / 247.
- I771 (ship): code + new node:test (fire emit carries kind for all 4 kinds; railPierce fires on rail pierce-through, NOT on rail kill, NEVER for cannon/missile/plasma; ally path unaffected) -> npm test green -> npm run build -> SMOKE771 (per-kind muzzle / pool / SFX wiring, 0 console errors, 0 NaN) -> dist B0 -> B1 WITH MEASUREMENT, must stay under close target 7,897,600 B.
- I772 (G126.0 close): kit .evidence/I772/ cloned from .evidence/I769/, 6-harness re-run (expect 6/6 EXACT, zero re-pins - sim untouched, draw-call count unchanged); CLOSE FLOOR E126 = 7,897,600 - dist; CEILING 8,000,000 B HOLDS (code-only, no GLB).

## POST-CLOSE (I772, 2026-12-01)
- G126.0 CLOSED: CLOSEGATE772 6/6 EXACT zero re-pins (kit .evidence/I772/ cloned from I769; fleet628 annotations spliced to marker-verbatim for byte-exactness, values unchanged 41 GLB / 222,237 t / 98 primitives).
- sweep772 band 77200 MEASUREMENT ONLY: 30/30 died / median w10 / B56 5/30 / SPLICER 1/30 / reach13 8/30 / H 8/30 (0.267) / deepest 77228 w14 238,710 pts / 676 kills [phantom]; E126 weapon identity render-only = no in-band trigger by design; lineage sweep760 -> sweep769 -> sweep772 stable.
- dist byte-identical 7,606,163 B / 247 [+1,395 B code-only at I771]; CLOSE FLOOR E126 = 7,897,600 - 7,606,163 = 291,437 B >= 102,400 B, cut ladder NOT invoked; CEILING 8,000,000 HOLDS; npm test 1,564/1,564.
- E126 CLOSED. NEXT I773/ST-723 = E127 ATMOSPHERE & OBSTACLES V (scope-check first, FROZEN).
