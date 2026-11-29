# Scope check + close record - E114 (G2: polish P2, audio + performance/cross-device QA)

## Epic definition (opened I704, FROZEN)
E114 = polish P2, per VOID_RUNNER_POLISH_ROADMAP.md section 7 (Phase 5: audio
and presentation) + section 8 (Phase 6: performance and cross-device QA).
Scope = render/audio layer + settings + verification probes + one
device-checklist doc. Zero core simulation (src/core/storage.js gains two
clamped settings defaults only - no sim), zero balance (10-lever set FROZEN
at E110/I691), zero assets, zero new draw calls, zero new DOM beyond two
range inputs in the existing settings audio card.

Roadmap integration (both documents committed at 953008a; user order:
integrate into further work sessions):
- Polish roadmap: P0 combat feel (E111, CLOSED I696) + P0 difficulty (E112,
  CLOSED I698) + P1 HUD/onboarding (E113, CLOSED I703) done; E114 = P2
  (sections 7-8); E115 after E114 = content milestone 1 (content roadmap
  improvement-void-runner-more-content.md section 13: enemy roster audit ->
  3 new enemy archetypes + 1 new boss + intentional wave compositions)
  [integration order per 953008a: POLISH first, then content roster audit].

## Phases
- I705 / ST-657 (Finding A): separate music / SFX volume controls.
- I706 / ST-658 (Finding B): pause keeps the music bed alive (continuity)
  + game-over silence verification.
- I707 / ST-659 (Finding C): SFX-vs-music masking at peak intensity -
  measure first, fix only if masked (render-only gain nudge).
- I708 / ST-660 (Finding D): first-gameplay-frame verification - the E48
  warm gate (I400/I401) already covers this; measure + document, no new
  warmup stage.
- I709 / ST-661 (Finding E): restart-cycle memory probe (N = 10
  start/restart/game-over cycles; heap + renderer.info.memory trend).
- I710 / ST-662 (Finding F): real-device QA checklist doc (steady-state
  percentiles, resize/orientation, integrated GPU + low-powered mobile -
  user checklist, not headless-runnable; documented honestly).
- I711 / ST-663: G114.0 close (full 6/6 gate kit clone; verify the clone's
  OUTDIR/pre-run marker dir/labels on disk after writing, per the I703
  lesson; PRE-RUN marker re-verify vs the known marker set; dist re-measure
  WITH MEASUREMENT; 7-file bookkeeping; AGENTS dist-chain clause; CLOSE
  FLOOR E114).

## Data (source-verified findings, all disk-confirmed before I704)

### Covered with evidence (roadmap items already satisfied - recorded, no work)
- Section 7 item 1 (distinguishable cues): audio.js CUES table - ~30 cues
  in 3 weight tiers (ST-087), per-cue rate limit (spec.min), plus/minus 3%
  pitch jitter (ST-029, scheduleNote) - fire / hit / destroy / kill /
  powerup / damage / boss events all distinct.
- Section 7 item 3 (repetition fatigue): per-cue rate limit + jitter +
  ambience sidechain duck under every cue (ST-083: duck() audio.js L174,
  called at L329).
- Section 7 item 4 (music progression): generative bed (I169: Am-Fmaj7-
  Cmaj7-G 18 s chord loop + sub drone + noise-air + pentatonic pluck) +
  I170 musicIntensity escalation from wave + boss (change-cached 0.02,
  main.js L1290) + I172 timeWarp slow-mo (main.js L1291).
- Section 8 item 1 infrastructure: the E48 both-settle warm gate (ST-370 /
  ST-371, I400/I401) - warmCompile() = renderer.compile over the whole
  scene including hidden pools + warmRender() = 1x1 RT forced-visible
  pass, gated on assetsSettled + skySettled (4 s skybox-failure fallback);
  the roadmap's "known investigation target" (slow first gameplay frame,
  I399 s3: 71.5 ms transition spike) was addressed there. Finding D
  verifies end-to-end, it does not rebuild.
- Section 8 items 2/4 partial: adaptiveQuality (ST-073, src/core/
  adaptiveQuality.js - rolling-FPS auto FX downgrade) + fpsMeter (?fps) +
  placeApp / I694 visualViewport reconcile (resize/orientation handling).

Finding A - no separate music / SFX volume controls (section 7 item 5,
confirmed): settingsPanel.js audio card (L57-80 zone) = ONE master volume
range (storage volume: 0.7 -> audio.setVolume -> applyGain) + two
checkboxes (sfx: true / music: true, boolean only). No per-bus gain
exists: SFX cue panner connects straight to master (audio.js L304),
ambBus -> master (L141), musicBus -> lowpass -> master (L210-211 zone).
storage.js has no musicVol/sfxVol keys (defaults L20-28 zone; merge
clamps L144-152 / L165-173).
Fix (FROZEN): audio.js gains two series gains - sfxBus (cue panners +
ambBus -> sfxBus -> master) and musicGain between musicBus and the lowpass
(musicBus -> musicGain -> musicFilter); setSfxVol(v) / setMusicVol(v)
(0..1, defaults 1.0 = current loudness EXACT). settingsPanel.js gains two
range inputs (step 0.05) in the audio card; main.js applySettings
L528-529 zone wires them (ctx-guarded like the existing setVolume/setSfx
calls); storage.js gains defaults + clamps; strings NEW
settings.music_vol + settings.sfx_vol + 2 aria in en/zh/ja;
strings.test.js GAINS value pins; __vr probes. Routing decision (FROZEN):
musicVol = the generative music bed ONLY; sfxVol = SFX cues + ambience
drone (the ambience is a gameplay-sound layer - it is sidechained under
cues, so it belongs to the sound layer).

Finding B - state-transition gaps (section 7 items 6-7, confirmed):
(a) main.js L1289 drives audio.music(st === PLAYING || st === REPLAY &&
liveSettings.music !== false) per frame -> on pause (P / two-finger /
tab-hide via the I189 visibilityAction) the whole bed is torn down
(stopMusic: 1.3 s fade + node stops); on resume startMusic() resets
musicChordIdx = 0 (audio.js L208 zone) -> the chord loop restarts from Am
on EVERY pause/resume - no continuity.
(b) main.js L1290-1291 reset _musicIntensity / _timeWarp to 0 when not
PLAYING/REPLAY -> the escalation re-ramps from calm after every pause.
(c) chordTick lacks the ctx.state === 'running' guard that playPluck has
(audio.js L236-241 zone) - asymmetric hardening.
(d) game over: music + ambience stop correctly (the idempotent per-frame
drive); the 1.3 s teardown tail is an acceptable fade - VERIFIED, not
fixed.
Fix (FROZEN): pause keeps the bed alive ducked instead of tearing it
down - audio.js gains a pauseGain in series (musicBus -> pauseGain ->
musicFilter) with pauseMusic(on) = setTargetAtTime(0.0001 or 1.0,
tau 0.25); main.js L1289 becomes inRun = (PLAYING || REPLAY || PAUSED),
audio.music(inRun && liveSettings.music !== false) +
audio.pauseMusic(st === PAUSED); L1290/L1291 conditions widen to the same
inRun so intensity/warp stay frozen across a pause (world state is frozen
while PAUSED - no sim step); chordTick gains the ctx.state guard
(1 line). chordTick keeps running while ducked, so chord position is
continuous. PROBE: headless - start a run, wait for the bed, record
chordIdx via a __vr probe, pause (P), wait 20 s (crosses the 18 s chord
period), assert: bus alive + pauseGain ducked < 0.01 + chordIdx NOT reset
(== before, or before+1 mod 4 = the timer kept running rather than
restarting); resume, assert pauseGain > 0.5. Game-over silence: after
death, meter() peak < 0.005 at 1.6 s (no stuck bed/cue).

Finding C - SFX masking at peak intensity (section 7 item 2): at
musicIntensity 1 the bed filter opens 1200 -> 2600 Hz (audio.js L268) and
the bus lifts MUSIC_BASE 0.13 -> 0.18 (L269, +38%). Whether impact-tier
cues stay above it is UNMEASURED. Fix (FROZEN): measure first - headless
probe fires an isolated impact-tier cue (the bomb-tier cue, ST-087)
against the max-intensity bed and records the post-limiter meter peak for
cue vs bed-alone; if the cue peak is not > 2x the bed-alone peak, apply a
render-only nudge (MUSIC_BASE or the cue gain, per the measurement),
re-measure, document; otherwise record "no change - measured not masked".

Finding D - first gameplay frame (section 8 item 1): the E48 warm gate
(I400/I401) already moves first-use compiles + buffer uploads to boot
(both-settle; 4 s skybox fallback; non-fatal). Verification (FROZEN):
headless probe - record renderer.info.programs.length before
menu -> PLAYING, assert the delta across the first 5 combat frames is 0
(or document the measured residual delta + which material); record the
first-frame time under SwiftShader as a LOWER BOUND only (not
representative of real GPUs; documented as such). No new warmup stage
unless the measurement shows a residual.

Finding E - memory across restart cycles (section 8 item 3): pools exist
(bullets / particles / enemies) but no measurement of repeated cycles.
Probe (FROZEN): headless, N = 10 start/restart/game-over cycles; per cycle
record performance.memory.usedJSHeapSize (where available) +
renderer.info.memory {geometries, textures}; acceptance: final sample <=
1.25x initial (after 2 forced-frame GC nudges) + no monotonic per-cycle
growth on the renderer side; document the numbers. A measured leak = a
fix story (disposal at quitToMenu/restart).

Finding F - real-device matrix (section 8 items 2/4/5): steady-state
frame percentiles on real GPUs, resize/orientation on real devices,
integrated-GPU + low-powered-mobile coverage - NOT headless-runnable.
Deliverable (FROZEN): production/device-qa-checklist.md (new tracked
doc) with the test matrix (device / browser / resolution / orientation;
record p50/p95 frame time, thermals, input) + a note of what the
headless/CI probes already cover, so the user run is minimal. Docs-only.

## Frozen constraints honored
- 10-lever set FROZEN (E110/I691): no balance lever touched; audio polish
  != balance (polish roadmap section 3 implementation constraint).
- Zero core sim: causal483 score 13,350 and all 6 close-gate markers
  expected EXACT at G114.0, zero re-pins.
- No test weakening: strings.test.js GAINS value pins only.
- Default-loudness invariant: musicVol/sfxVol default 1.0 -> the changed
  audio graph is gain-identical at defaults (no audible change for
  existing players; a meter probe verifies).
- No dead time - the user anti-pattern: verification stories measure,
  they never add waits; the device checklist is a doc, not a gate on the
  close (the headless-runnable parts ARE the close gate evidence).

## Per-finding acceptance + test pins
- A (I705): 2 range inputs in the audio card (0..1 step 0.05) bound to
  musicVol/sfxVol; setMusicVol(0) silences ONLY the bed (cues still
  audible via meter comparison), setSfxVol(0) silences ONLY cues +
  ambience (bed still audible); defaults restore exact loudness (meter
  comparison vs the pre-change baseline); strings x3 + aria x2 + value
  pins; probe __vr.setMusicVol/__vr.setSfxVol.
- B (I706): the 20 s pause-continuity probe above + the game-over
  silence probe; pause gain duck/un-duck asserted numerically; no new
  DOM, no new 3D, zero core sim.
- C (I707): the masking measurement lands as a record (cue peak vs bed
  peak, both post-limiter); a fix, if any, is render-only and
  re-measured; no balance lever touched.
- D (I708): program-count delta recorded + first-frame time recorded
  (SwiftShader lower bound, labeled); NO new warmup stage unless a
  residual is measured.
- E (I709): N = 10 cycle table recorded; acceptance final <= 1.25x
  initial + no monotonic renderer-side growth.
- F (I710): production/device-qa-checklist.md committed (test matrix +
  what CI/headless already covers + honest "user must do this" section).

## Gate impact (expected at G114.0, PRE-RUN re-verified)
All 6 close-gate markers EXACT, zero re-pins: causal495 2,673 B /
causal483 368 B (score 13,350) / playframe483 A 22-92,435 + P 11-2,076 /
playframe491 6,442 B / pwa491 919 B (11/11) / fleet628 716 B (34/34 GLB,
206,655 t, console 0-0). Vendor shas + decoder untouched. Kit clone per
the I703 lesson: AFTER writing the clone, verify OUTDIR / pre-run marker
dir / success labels on disk before the run (the I703 anomaly).

## Byte budget
Est. +3-8 KB code-only (audio.js ~1.5 KB, settingsPanel ~1 KB, main.js
~0.5 KB, storage ~0.3 KB, strings x3 ~0.6 KB, tests ~1-2 KB, checklist
doc ~2 KB). Headroom 330,138 B vs the 7,400,000 B ceiling. NO ceiling
change. CLOSE FLOOR E114 = 7,400,000 - fresh dist at I711 (WITH
MEASUREMENT).

## C1 revert plan
Each phase is ONE atomic commit; C1 = git restore of the touched files of
the phase (byte-identical, house pattern).
