# Scope check - E129: WEAPON DIFFERENTIATION (G129.0) - FROZEN

User request (2026-12-01 session, stated 3x + asset-store directive): "you added the feature like plasma gun and other ammo type but they all look the same and does not do extra damage type nor vfx or anything". E126 gave the four weapons distinct VOICES and muzzle identity; E128 gave the missile its splash and the rail its pierce-through; but in flight all four projectiles still render as the same sphere, every impact is the same generic spark, and the plasma's blast is a one-shot with no lingering damage. Deliver: (a) each weapon its own projectile SHAPE, (b) a per-weapon impact VFX, (c) one remaining TRUE damage type - the plasma BURN.

Asset policy (user directive: Blender MCP asset library + free stores FIRST, slight mods allowed): Blender MCP asset libs all OFF (documented non-deviation since I773); itch.io/Kenney recon DONE (Blaster Kit v2.1 inspected at E:\_assets\bk3\ outside the repo) - REJECTED: no laser/rail/plasma/missile silhouettes, PBR material clashes with the flat-color arena. FINAL: 4 procedural primitive shapes in the render pool (matches the pooled-primitive architecture; avoids the I609 encode + per-asset pins + fleet628 re-pin chain).

Base: I779 CLOSED + pushed (e0c467c). dist 7,617,612 B / 251 files. npm test 1,600/1,600. CLOSE FLOOR E128 = 279,988 B. CEILING 8,000,000 B (close target 7,897,600 B).

## P1 (I781): FOUR DISTINCT PROJECTILE SHAPES + PER-WEAPON IMPACT

1. bulletPool.js - 4 shared per-kind geometries created once at pool init, all baking their long axis to LOCAL X so the existing velocity-basis quaternion orients them to flight:
   - cannon: CylinderGeometry(rb, rb, 2.2*rb, 8) rotated Z 90 deg - a short shell (rb = weapon.bulletRadius 0.18)
   - rail: BoxGeometry(4.5*rb, 0.5*rb, 0.5*rb) - a long thin slab
   - missile: ConeGeometry(0.55*rb, 2.6*rb, 8) rotated Z -90 deg - apex toward +X (flight direction)
   - plasma: IcosahedronGeometry(rb*1.1, 0) - a faceted gem, rotation-invariant
   sync(): material + geometry swap per kind; orientation rule: plasma = identity quaternion + existing wobble; CANNON/RAIL/MISSILE all take the _basis velocity quaternion + scale 1 (cannon refinement: it is no longer a sphere, so identity would point the shell at world-X regardless of fire direction). Mesh count unchanged = +0 draw calls; per-slot geometry swap only. The L30 sphere stays as the construction placeholder (harmless, re-pointed before first show).
2. game.js onPlayerBulletHit (L149): the connected shot now emits bulletImpact { pos, kind } for every player-pool hit - found WITHOUT the !dead filter so the kill-shot emits too. railPierce (I771) emitted unchanged alongside; ally pool untouched (no bulletImpact).
3. main.js: new bulletImpact branch - per-kind impact spark via the existing pooled particles.burst (FX-tier gated, fxCount>0): rail 6 sparks ice 0xd8f6ff speed 7 life 0.12 / missile 5 amber 0xffc24a speed 3 life 0.3 / plasma 6 violet 0x9d7bff speed 2.5 life 0.4 / cannon 4 cyan 0x7fe4ff (bulletLevel[0]) speed 4 life 0.15. NO new SFX (unmapped event types are silent; SFX_CUES untouched, CUE_NAMES stays 34).

## P2 (I782): PLASMA BURN (the remaining TRUE damage type - rocks-only DoT)

1. config.weapons.plasma: new burn: { dur: 1.2, dps: 1.5, max: 24 } - ignites a blast-surviving rock, chips armor over dur, capped concurrent burns.
2. game.js: this.plasmaBurns = [] in the ctor; _plasmaBlast rock loop: after a surviving hit, IF eventName === 'plasmaBlast' (NOT missileSplash) and the rock is alive + non-belt, _ignitePlasmaBurn(rock) (refresh-or-new; one plasmaBurn event per ignition; cap spec.max). _tickPlasmaBurns(edt) called from step right after field.step (enemy time, slow-mo scaled; NO RNG in the tick). Deterministic math: 1.5 dps over 1.2 s = exactly ONE 1-dmg armor tick (the 2nd would land at 1.333 s > dur; leftover accumulator lost on expiry). L1 plasma (dmg 1, blast 3.0): a primary shielded rock takes 2 (direct + own blast), a non-primary in-radius takes 1, so an armor-1 survivor dies to the single burn tick; armor >= 3 primaries survive the burn alone.
3. main.js: new plasmaBurn branch - 3 violet embers (existing palette, pooled burst, FX-tier gated). NO new SFX.
4. Negated/absorbed plasma orbs still never detonate (I777 gate: !b.negated && !b.absorbed) - so a negated orb never ignites a burn (free guard, asserted in tests).

NOT doing (ponytail): enemy burn [per-enemy state across ~15 fields, E128 precedent] + knockback [field steering overwrites vel].

## P3 (I783): G129.0 CLOSE

Kit cloned from .evidence/I779/ -> .evidence/I783/; sweep band 78300 MEASUREMENT ONLY (30 seeds); CLOSE FLOOR E129 = 7,897,600 - dist (must be >= 102,400 B else the cut ladder); push at close only.

## Pin / gate expectations (WITH MEASUREMENT at each ship)

- causal483/495 EXACT (the demo pilot is cannon; new events do not touch the pilot sim - verify, do not assume).
- playframe483/491 (483: MENU 22 draws / PLAYING 52 draws / 69,272 t; 491: 52 draws / 200,808 t): the geometry swap changes TRIANGLES only if a bullet is in flight at a pinned frame; draw-call count is UNCHANGED. Re-pin contingency WITH MEASUREMENT handled at I783 close.
- renderLumaGain FROZEN WITH MEASUREMENT at I781 and I782 (5-gain ladder 0.3/0.45/0.6/0.8/1.0, p90 < 245, clipFrac 0; impact sparks + burn embers are small bursts at EXISTING palette colors -> gain expected unchanged, but measured; I764 transient-FX waiver precedent).
- pwa491 11/11 EXACT. fleet628 41 GLB / 222,237 t / 98 prims EXACT (NO new GLB - procedural only).
- SMOKE781 / SMOKE782 headless SwiftShader ?fx=webgl: draw-call budget + exact reclaim, console 0-0, no NaN.
- dist WITH MEASUREMENT at each ship; CEILING 8,000,000 HOLDS, re-pin higher only if running dist > close target 7,897,600 B.

## Phases + budget

I780 OPEN (docs-only, this iteration) / I781 P1 SHIP / I782 P2 SHIP / I783 P3 CLOSE. Zero new assets, zero new SFX, zero new draw calls at rest; code + tests only.


## CLOSED (I783, G129.0)

Closed with CLOSEGATE783 6/6 EXACT zero re-pins (kit .evidence/I783/ cloned from I779, 6 markers verbatim; the playframe re-pin contingency was not needed). sweep783 band 78300 MEASUREMENT ONLY: 30/30 died / median w10 / B56 7/30 / SPLICER 1/30 / reach13 3/30 / deepest w14 (no cap survivors) / chasm 0/30 [no run reached w31 - frozen prediction met] / killing-blow mix bullet 18 / rock_S 3 / ionBank 4 / wasp 2 / warden 2 / boss_splicer 1. dist byte-identical 7,619,355 B / 251; CLOSE FLOOR E129 = 7,897,600 - 7,619,355 = 278,245 B >= 102,400 B floor, cut ladder NOT invoked; CEILING 8,000,000 HOLDS; npm test 1,622/1,622. E129 CLOSED; NEXT = E130 open [user's call; atmosphere & obstacles line continues or weapon/atmosphere polish; asset library + free stores FIRST per user directive, slight mods allowed].