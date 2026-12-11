# RESEARCH814 — Gameplay + Visual Improvement Pass

Date: 2026-12-11 · Method: full-game screenshot tour (48 captures, `.evidence/RESEARCH814/tour/`, playwright headless on `dist` :4173, pilot-bot fast-forward + force-hooks covering every mode/boss/hazard/locale/touch layout) + deep-research workflow (cited external sources, merged in §3 when it lands).

Scope of the tour: menu → settings → endless waves 1→21 → all 11 hazards → 6 boss variants → 12 power-ups → 4 weapons → pause → game over → campaign level 1 (zones + boss) → boss rush → time attack → replays → zh locale → mobile portrait/landscape.

Every item below was observed in a capture or read in code; none is speculative. Tagged **[S]** small / **[M]** medium / **[L]** large effort, and **[HI]** / **[MED]** / **[LO]** player-visible impact.

---

## 1. Visual pass (what the game looks like)

### V1. Starfield reads as lens dust / snow — **[S] [HI]**
The bokeh star sprites are huge, soft, and bright everywhere (worst in `18-bossrush-w1`, `20-timeattack-hud`, `27-mobile-play-landscape`). In empty sky they read as dirty-lens artifacts, and white bullet sparks/impact flashes become indistinguishable from them — two of the most important gameplay signals share a visual channel with background noise.
Fix direction: shrink star size ~40-50%, drop opacity, tighten size variance; keep a few bright "anchor" stars. One config/param change in `starfield.js`.

### V2. Arena floor is muddy brown-black with big soft blobs — **[M] [HI]**
In `03-wave1`, `20-timeattack-hud`, `27-mobile`: the floor texture reads as murky brown smudge on near-black, with faint giant soft-edged blotches (the "giant bright spiral decal" in band-0). It gives the camera nothing to read distance/motion against, and it fights the brown ship for the same hue (see V3).
Fix direction: per-band floor palette already exists via `arenaBands` — raise floor luminance separation (dark-but-cool base, not brown), reduce blob contrast, let the ring/grid spokes carry spatial read.

### V3. Ship figure-ground is weak — **[M] [HI]**
The brown Mk.II ship sits on a brown floor and reads as a small silhouette (`17c`, `27`). The bright nose-light helps, but the hull itself has no rim/edge separation.
Fix direction: cheap wins first — slightly cooler/darker floor under V2, or a subtle rim-light/edge tint on the ship material. Do NOT touch the GLB (1.6 MB asset, contract-pinned).

### V4. Muzzle flash is a single big white blob — **[S] [MED]**
`14-weapon-*` shots: the flash overwhelms the weapon-identity work from E126 (per-kind muzzle colors were just shipped in I771 but read as "white blob" at this brightness/scale).
Fix direction: lower flash scale/intensity, let per-kind colors show; keep cannon path unchanged.

### V5. Bosses are small and unthreatening on screen — **[M] [HI]**
`18-bossrush-w1` (Monolith spawns as a distant smear), `06-boss-splicer-w10`: camera dolly keeps the boss tiny; the teal splicer column reads as scenery. Boss fights are the peak moments of the game and they are the least readable.
Fix direction: camera dolly-out is a feel decision — reduce dolly during boss waves, and/or scale boss telegraph FX (rings, columns) up with boss radius. No geometry change needed.

### V6. Storm strike column reads as a tan diagonal band — **[S] [MED]**
`1x-hazard-storm`: the E138 strike column is faint and warm-hued against the warm sky; it does not read "danger now". The rest of the hazard vocabulary (E138) is stronger.
Fix direction: cooler/brighter strike color or an additive edge flash at impact; 2-line change in `stormFx.js`.

### V7. Scenery props read as raw untextured primitives — **[S] [MED]**
Pink box / wood-colored structures at screen edges (`08-wave20`, `17c`): store-sourced GLBs (station/turbine/waygate/planet) land next to the heavily-remastered fleet and look like placeholder colors.
Fix direction: don't re-sculpt; unify with a per-prop tint toward the band palette (station already has ember windows; extend the same treatment) or reduce their saturation.

### V8. Score popups stack and collide; toast slot collisions — **[S] [MED]**
`17c`: kill-feed popups fine, but floating `+870`-style popups overlap each other and the SLOWMO + WEAPON LEVEL toasts share one screen slot and collide (`09/14-*`).
Fix direction: popup spawn jitter already exists? — verify; add a simple vertical stagger for simultaneous popups, and give toasts their own row or queue.

### V9. Pause screen doesn't dim HUD banners/toasts — **[S] [HI]**
`15-pause`: "CLEARING FIELD" banner and weapon toast bleed through the pause panel — the pause reads as broken rather than modal.
Fix direction: hide or dim the banner/toast layer while `STATE.PAUSED`. One gate in `hud.js`/`screens.js`.

### V10. BUG813 verified fixed — [done]
Ring ticks now pale blue-gray (`27-mobile`, `18`): no white glowing squares anywhere in the 48 shots. The c7bcd94 fix holds across all modes and both mobile orientations.

---

## 2. Gameplay / UX pass

### G1. GAME OVER has no way back to MENU on desktop — **[S] [HI]**
The state machine allows `GAME_OVER -> MENU` (state.js) but the desktop UI offers only RESTART (Enter) and COPY RESULT. A desktop player who doesn't want another run is stuck on Enter-or-close-tab. (The tour needed a synthetic Enter→P→Q nav to escape.)
Fix direction: add a "MENU" button (or the already-bound-but-inert Q key on desktop game-over) to the game-over panel. One button + one key-binding line.

### G2. Boss-rush HUD text collision "WAVE 1 / BOSS 1/5" — **[S] [HI]**
`18-bossrush-w1`: the two labels overlap into an illegible stack at 1280×800. Same class as the I702 short-viewport collision fix, different slot.
Fix direction: move the BOSS n/m chip below the wave title (or suppress "WAVE n" in boss rush). CSS/DOM one-liner.

### G3. Mobile landscape: tutorial hint overflows under the FIRE/PAUSE buttons — **[S] [HI]**
`27-mobile-play-landscape` (844×390): the control-hint line runs off both edges and under the buttons.
Fix direction: shorter hint text on narrow landscape, or hide the hint after first successful input (it's teaching content; once played, it's noise).

### G4. Shield dome reads as a faint thin ellipse — **[S] [MED]**
`09-pu-shield`: the shield state — one of the most important survivability signals — is nearly invisible from the chase camera.
Fix direction: raise dome opacity/rim brightness while the shield is up; keep the FX-tier gating.

### G5. Weapon teach-toast is once-per-session forever — **[S] [LO]** (by design, note only)
The stale "RAILGUN" toast on later weapon switches (`14-weapon-*`) is the I742 once-per-session flag, not a bug. Optional: re-show on first switch to each new weapon (per-weapon flag) if players report confusion.

### G6. Time attack shows "NEXT WAVE IN" banner — **[S] [LO]**
`20-timeattack-hud`: TA still runs waves (intended) but the wave-countdown banner competes with the mode's own identity (the timer). Consider muting the wave banner in TA, or keep as-is — cheap either way.

### G7. Hazard density past w20 is invisible to most players — **[LO] [MED]** (measurement note, not a complaint)
Sweep lineage: median death wave 10; hazards debut w11-w50. The E123-E138 hazard work (gate/sweep/shock/chasm/gravWell/storm/tide/spires) is real content that most runs never see. Not a bug — the tuning program deliberately ended at E110 with the funnel accepted. If hazard visibility matters, the lever is earlier firstWave or a "hazard rush" mode variant, not rebalancing.

---

## 3. Deep-research synthesis (verified workflow, 103 agents, 3-vote adversarial verification)

All 10 findings verified against primary sources (most 3-0; one 2-1). Sources: Steve Swink "Game Feel: The Secret Ingredient" (Gamasutra, via Wayback) · Jan Willem Nijman "The Art of Screenshake" talk (Vlambeer/Nuclear Throne) · Shmups Wiki "Boghog's bullet hell shmup 101" · Vampire Survivors difficulty-pacing analysis (teemo.dev) + data-mined wave tables (vmultiverse) · Boss Fight Atlas telegraph mechanics · official three.js r187 docs (transparency, Material.forceSinglePass, color management, UnrealBloomPass, InstancedMesh) · pmndrs/postprocessing README.

**Confirmed by research → new items this pass adds:**

- **R1. Hit-stop on impact — [S] [HI].** Nijman: pause the game ~20 ms at impact moments — the brain registers the event without noticing the pause (verified, medium confidence: practitioner testimony, duration set by playtest not citation). The game currently has shake + particles + SFX but zero freeze-frame. One shared hook on kill + boss-hit events, config-gated, skipped at FX-low.
- **R2. Screenshake disable/intensity option — [S] [HI].** Nuclear Throne shipped a shake-disable option because players got nauseous; Nijman's rule: never add effects that hurt people physically, and designers habituate to their own shake (verified high 3-0). The game has a settings card system to hang it on. Accessibility basic + directly citable.
- **R3. Telegraph-fairness audit — [M] [MED].** Two verified rules: a telegraph must convey WHEN/WHERE/DIRECTION/WHAT-space on ≥2 independent channels, and the attack must resolve in exactly the promised shape followed by a clear cooldown — a broken promise blocks rule-learning. E138's fxGrammar unified heartbeat already implements half of this; the audit is the checklist pass over the remaining hazard modules (do all 10+ hazards and 5 bosses satisfy the two rules?).

**Research confirms existing direction — no new work, recorded for the record:**

- Bullet readability (oversized fast bullets, one-frame muzzle flash, bright-core/dark-border over low-contrast backgrounds, trails on erratic trajectories — verified medium 3-0) independently converges with tour finding **V1**: the star bokeh is noise in the exact channel bullets need. Taming stars is the cheapest application of this rule.
- Wave pacing as scheduled, learnable events (Vampire Survivors phased bands + scripted spikes, 2-1) — the E95-E110 funnel work already built this shape (banded spawns, telegraphed boss waves, leftover-grace/hold beats). Measurement-only per the frozen tuning program; no lever changes.
- three.js discipline findings (verified high 3-0 ×3): forceSinglePass for flat additive DoubleSide FX (the frozen r187 +1-draw erratum is exactly this mechanism, already applied where it matters), OutputPass/color-management chain (gradePass.js already extends OutputPass), luminance-threshold bloom gate (the frozen luma-gain pipeline IS the selection gate), InstancedMesh as the pooling vehicle (bullets/particles already pooled; no action). pmndrs/postprocessing EffectPass merge — only relevant if the hand-rolled chain ever moves; not now.

**Evidence-base caveat (from the workflow itself):** gameplay-side sources are practitioner talks and secondary design references (one 2-1 split vote), and no playtest or latency measurement exists for this specific game — R1's 20 ms is a starting point to tune by feel, not a spec.

---

## 4. Suggested ordering (research-ranked)

1. **G1** menu-return button [S] — players get stuck; state machine already allows it.
2. **R2** screenshake option [S] — accessibility basic, directly citable precedent.
3. **G2 + G3 + V9** HUD collision trio [S×3] — one small polish iteration, all DOM/CSS.
4. **V1** starfield taming [S] — research-backed readability rule + biggest visual-noise win; also de-confuses bullet sparks.
5. **R1** hit-stop on kill/boss-hit [S] — one shared hook, config-gated, playtest the duration.
6. **V2+V3** floor/ship figure-ground [M] — one palette pass, biggest "looks finished" jump.
7. **V5** boss readability [M] — camera/telegraph tuning on the game's peak moments.
8. **R3** telegraph-fairness audit [M] — checklist pass over hazards/bosses; fxGrammar groundwork landed.
9. **V4, V6, V8, G4** [S] — flash/strike/popup/shield tell polish.
10. **V7, G6, G7** [S/M/LO] — opportunistic.

No new epic without user sign-off; every item above fits the existing side-patch/iteration pattern (code-only, dist-neutral or small).