# Device QA checklist - Void Runner

**Purpose (I710 / ST-662, E114 Finding F).** Some QA cannot be run in a
headless CI probe: real-GPU frame percentiles, real touch input, real
orientation changes, thermals under load, and audio on real hardware.
This doc makes the human run *minimal and mechanical*: it states exactly
which devices/URLs to open, what to record, and what number is good -
so a pass takes about 15 minutes per device, not an afternoon.

This is a **checklist, not a close gate**. The headless-runnable parts
of E114 are the close-gate evidence (see below); this doc does not block
releases.

## What headless/CI already covers (you do NOT need to re-verify)

- `npm test` (1,298 tests): core-sim determinism, causal pins
  (causal483 score 13,350 / causal495 3-arm), playframe pins, storage,
  strings, asset contracts (34 GLB / fleet tri pins), PWA manifest.
- Close-gate kit (6/6 markers, run at every epic close G###.0): causal +
  playframe + PWA + fleet re-measured WITH MEASUREMENT on a fresh dist.
- Build determinism: `npm run build` byte budget + vendor sha256-16 pins
  (4/4) + meshopt decoder D428E73A000057C6 EXACT.
- Headless smoke probes (SwiftShader, dist arm): console clean + no NaN
  across boot, menu, combat, pause, game over, restart (SMOKE/MASK/
  FRAME/MEM709-style runs), plus the I709 10-cycle restart memory
  measurement (no unbounded leak).

What headless **cannot** do: real GPU frame timing (SwiftShader numbers
are software-raster lower bounds, not representative), real touch
input, real orientation/resize on a physical device, thermals, real
audio output, and real PWA install/offline behavior. **That is the
whole point of this checklist.**

## The 5-minute smoke (every device)

1. Open the game (served dist) in the device's default browser.
2. Load the menu, start a run, let it play 30 s of combat, pause,
   resume, die (or quit to menu).
3. Pass = no crash, no stretched/black-barred canvas, no frozen frame,
   sound plays, controls respond. Fail = record the symptom and stop.

## The 15-minute check (per device in the matrix)

URL: append `?fps=2` to the address. The meter in the bottom-left shows
average FPS + frame time + GPU draw calls + triangles (0.5 s window).

Scenario script (one continuous session):
1. **Menu (1 min):** note the idle FPS.
2. **Wave 1-3 (2 min):** note FPS at ~1 min.
3. **Wave 5-10 combat (5 min):** this is the load case. Read the meter
   every 30 s and write down each value (10 samples).
4. **Long soak (5 min):** keep playing. Note whether FPS is drifting
   down versus the wave-5-10 samples, and how warm the device feels.
5. **Resize / orientation (1 min):** rotate the device (or resize the
   window). The canvas must re-fit with no black-bar drift, no
   stretched HUD, and controls must stay aligned (touch: the D-pad and
   aim zones must track the new viewport).
6. **Restart (1 min):** die once, restart from game over, quit to menu.

### Numbers to record

| Field | Value |
|---|---|
| Device / OS / browser (+version) | |
| GPU (integrated/discrete) | |
| Resolution + orientation | |
| p50 frame time (your 10 samples, wave 5-10) | |
| p95 frame time (your 10 samples, wave 5-10) | |
| FPS at soak end vs soak start | |
| Thermals (lukewarm / warm / hot) | |
| Resize/orientation pass-fail + symptom | |
| Touch pass-fail (D-pad, aim drag, FIRE) | |
| Audio pass-fail (music + SFX, pause duck) | |
| Console errors (DevTools / long-press > inspect) | |

### What is good

- **p95 frame time < 16.7 ms** = 60 fps-class; **< 33 ms** = 30 fps-class
  (acceptable floor for a desktop/integrated GPU; mobile target is the
  30 fps-class band).
- **No soak drift:** FPS at soak end within ~30 % of the wave-5-10
  average. A steady decline is a leak/thermal problem - record the
  slope.
- **Adaptive quality (ST-073):** on weak GPUs the FX tier auto-downgrades
  high -> low once the 1 s average stays under 45 fps for 2 windows;
  after that the frame time should recover. If it does NOT recover,
  record the before/after meter lines.
- **Resize/orientation:** no persistent black bars, no misaligned touch
  zones, no stretched canvas after one re-fit.
- **Touch:** D-pad steers, right-zone drag aims (the ship turns toward
  the drag direction on lift), FIRE button + hold-drags-aim work, aim
  sensitivity slider (0.05..0.5) is reachable in settings.

## The matrix (minimum viable set)

| # | Device class | Browser | Resolution | Orientation | Why |
|---|---|---|---|---|---|
| 1 | Desktop, discrete GPU | Chrome (latest) | 1920x1080 | landscape | reference 60 fps-class |
| 2 | Laptop, integrated GPU (Intel UHD / Apple M-series) | Chrome (latest) | 1366x768 | landscape | worst common desktop tier |
| 3 | Mid-range Android (2022+) | Chrome | 1080x2400 | portrait + landscape | touch + orientation case |
| 4 | iPhone (last 2-3 gens) | Safari | device default | landscape | iOS Safari + touch case |
| 5 (optional) | Old/low-end device | any | lowest practical | landscape | adaptive-quality trigger check |

When to run: **once per content drop** (new enemies/bosses add draw
calls and tris - e.g. E115), after any renderer change (the `?fx=` arm
switches), and after any PWA change. Otherwise: spot-check scenario
row 1+3 on the next touch of the game.

## Renderer arms

- default URL = the shipping WebGL arm (classic WebGLRenderer).
- `?fx=webgl` = the frozen classic reference (A/B + rollback).
- `?fx=webgpu` = experimental WebGPU/TSL opt-in - include it in the
  matrix only on a discrete-GPU desktop; record pass/fail + the first
  error if it fails.

## Reporting

One line per device is enough: `#2 iGPU laptop 1366x768: p95 21 ms,
soak flat, orient PASS, touch n/a, audio PASS, console clean`. A FAIL
gets the symptom + a screenshot/video + the URL parameters used, filed
as a Jira/issue with the device row number.
