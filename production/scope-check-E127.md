# Scope check - E127: ATMOSPHERE & OBSTACLES V - ION BANK (G127.0) - FROZEN

User request (content plan Phase 6 + 2026-12-01 session): every endless arena band except band 0 has a signature hazard - band 1 wreck/rift/storm, band 2 gate, band 3 sweep/shock. Band 0 "Nebula Drift" (w10-19) has only the crystal waygate SCENERY (render-only) plus the dust shell. It is also the band where runs actually end (sweep772: median w10, B56 5/30, SPLICER 1/30). Phase 6 gives the Nebula the identity "Dense colored space clouds / Limited visibility or visual interference". Give the band its signature DAMAGE verb: telegraphed, avoidable, sim/render separated, enemy + bullet readability preserved.

Base: I772 CLOSED + pushed (9b82345). dist 7,606,163 B / 247 files. npm test 1,564/1,564. CLOSE FLOOR E126 = 291,437 B. CEILING 8,000,000 B (close target 7,897,600 B).

## Decision (ponytail): ION BANK - a drifting gas disc, procedural render, zero new assets
- The verb: one at a time, an ionized gas bank drifts across the arena on a seeded chord (entry angle, lateral offset <= 3 u, 1.8-2.4 u/s, disc r 6-9 u). While the ship is inside, movement is SLOWED (0.6x, reusing the I715 ship slowFactor/slowUntil seam, refreshed every frame while inside), and the FIRST entry into a given bank costs ONE ship hit (knock AWAY from the bank center - the hit pushes the ship out of the bank and out of the slow zone). The bank is its own telegraph: it enters at r 30, outside the r 26 rim, and takes at least ~2.2 s of visible drift before rim contact. Bullets are ABSORBED silently (wreck/gate/sweep/shock house pattern, no score); rocks and enemies pass through (documented).
- Distinct verb: nothing existing slows or fogs. The bank is a zone you route around - not a strike (storm), a wall (gate), a blade (sweep), a ring (shock), or a force (vortex/rift).
- Render: procedural soft additive disc - canvas radial-gradient sprite (the arenaBands.dust technique), 2 meshes (outer soft + inner core), color 0xa98aff (band-0 violet, distinct from the waygate crystal 0x8a7dff), +2 draw calls only while a bank is live, 0 at rest. renderLumaGain FROZEN WITH MEASUREMENT at ship (E57 rule-1 AND-test vs the 21 fleet targets + band-0 sky/floor backdrop).
- No screen-wide fog: Phase 6 "environment effects do not obscure important combat information" - the bank's own translucent body is the visibility interference.

## Asset-store recon (documented, ponytail asset-store-first)
- Blender MCP asset libraries (polyhaven / sketchfab / polypizza) + generators: ALL OFF in the running addon (get_addon_status at I773 recon).
- Web recon (2026-12-01): free-store nebula / gas-cloud assets are skyboxes / HDRIs / background photospheres (sketchfab), procedural-node Blender scenes (BlendSwap), or textured mesh clouds (CGTrader, OpenGameArt 2K PNGs) - none fits an in-arena translucent additive soft disc in the flat-COLOR_0-bake + I609 meshopt pipeline with a 1-2 draw-call budget.
- Conclusion: procedural (I768 shock / I759 gate documented-fallback precedent). No GLB.

## Scope
1. src/core/ionBank.js - IonBankField, pure core (no DOM, no three):
   - ctor draws NOTHING (lazy arm on the first eligible step - storm/gate/sweep/shock pattern); the World-construction stream stays byte-identical.
   - One bank at a time. Lifecycle: idle (20-34 s seeded rearm) -> live (chord crossing; PURE path pos = entry + dir * speed * (t - t0), NO per-frame integration, NO RNG in step) -> exit (|pos| > 34) -> idle + rearm.
   - Exactly FIVE draws per cycle: entry angle, lateral offset, speed, disc radius, rearm interval.
   - Reports per step: {hit, slow, events} - hit = one ship hit per instance on entry (knock away from the bank center; hitDone consumed at report time, house pattern); slow = true while the ship is inside (the slow-seam refresh flag).
   - eligible(wave): wave >= firstWave. Campaign + replay NEUTRAL (game.js gate, shock pattern).
   - forceBank(angle, offset, speed, radius) test hook (no rng draw).
2. config.js - ionBank block: firstWave 11 (11 % boss.everyWave(5) = 1, non-boss debut, band-0 after the w10 boss + waygate), cooldownMin 20, cooldownMax 34, speedMin 1.8, speedMax 2.4, rMin 6, rMax 9, offsetMax 3, slowFactor 0.6, color 0xa98aff, renderLumaGain (FROZEN at ship).
3. src/render/ionBankFx.js - 2-mesh soft additive disc (canvas radial gradient), onSpawn/onEnd/update(dt), hidden at rest / MENU / PAUSED / campaign / replay / outside w10-19 (two-sided gate, waygate pattern).
4. game.js - import + ctor (L91 area); endless-only step + event drain + hit handling (source 'ionBank') next to the shock block (L338); slow report applied to the ship slowFactor/slowUntil seam every step; resolveBulletIonBank (silent absorb) next to resolveBulletShock (L2387); reset() rearm (L2654 area).
5. main.js - import + createIonBankFx (L458 area); SFX_CUES + ionBankSpawn (vortexTelegraph) + ionBankCross (vortexStart) - no new SFX; .hide() in the five hide-lists; event dispatch (ionBankSpawn / ionBankCross / ionBankEnd); fx.update(dt) in the frame tick (L1574 area); __vr probe.
6. tests/ionBank.test.js - ~14 tests, seeds 7731-7744: eligible gate; campaign/replay NEUTRAL; pure path (pos = f(t), no step RNG, byte-identical ctor stream); one-hit-per-instance rule + boundary (dist <= r inclusive); knock direction AWAY from bank center; slow flag set while inside / clear after exit; bullet absorb (world level); exit + rearm lifecycle; full-world life cost; reset rearms in-band; forceBank determinism.

## Explicit non-scope
- No balance change to existing content: weapons, enemies, pacing levers, wave tables untouched. The bank is additive band-0 content.
- No new SFX, no strings/localization, no GLB, no texture files, no DOM nodes, no UI.
- No visibility post-processing (no fog pass): the bank's translucent body IS the interference; enemy + bullet readability preserved by design (Phase 6).
- No rock/enemy interaction (pass-through, documented).
- Pinned harnesses expected EXACT (causal483/495, playframe483/491, pwa491): ctor draws nothing; in-band draws happen only in endless runs at w11+; fleet628 unchanged (no GLB).

## Gates
- I773 (docs-only): this file + 7-doc bookkeeping; dist byte-identical 7,606,163 B / 247.
- I774 (ship): code + node:test -> npm test green -> npm run build -> SMOKE774 (bank lifecycle + hit/slow + absorb, 0 console errors, 0 NaN; luma audit WITH MEASUREMENT to freeze renderLumaGain) -> dist B0 -> B1 WITH MEASUREMENT (expect ~+6-9 KB / +2 files, under close target 7,897,600 B).
- I775 (G127.0 close): kit .evidence/I775/ cloned from .evidence/I772/, 6-harness re-run (expect 6/6 EXACT, zero re-pins); CLOSE FLOOR E127 = 7,897,600 - dist; CEILING 8,000,000 B HOLDS (code-only, no GLB).
- I775 (POST-CLOSE, measured): G127.0 close - CLOSEGATE775 6/6 EXACT, zero re-pins [kit cloned from I772; fleet628 41 GLB / 222,237 t / 98 prims EXACT]. sweep775 band 77500 MEASUREMENT ONLY: 30/30 died / median w10 / B56 6/30 / SPLICER 3/30 / reach13 5/30 / H 7/30 (0.233) / deepest 77507 w15 273,120 pts / 769 kills [bullet_unknown] / ionBank 1/30 [seed 77501 w13 tick 15323 188,301 pts / 531 kills - first ion bank kill in lineage]. dist byte-identical 7,611,258 B / 249. CLOSE FLOOR E127 = 7,897,600 - 7,611,258 = 286,342 B >= 102,400 B, cut ladder NOT invoked; CEILING 8,000,000 HOLDS. E127 CLOSED; NEXT = E128 open (atmosphere & obstacles VI), scope-check first.
