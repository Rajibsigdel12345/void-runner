﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿// ALL tunables live here (balance table). See design/gdd.md for rationale.
export const CONFIG = {
  // ST-431 (I463, E60 B1): role-named palette - the single role-truth section for
  // every world/UI color (threejs-game-studio material kit: bodyPrimary/hazard/
  // reward/shield/emissiveSignal). VALUES UNCHANGED: the 12 canonical hexes below
  // are the exact values already shipped at each carrier key; nothing reads from
  // this section (zero behavior change, causal-EXACT). Traceability: every other
  // world/UI color maps to one of these roles (or to a per-entity identity hue
  // documented in design/enemy-visual-language.md s3 / campaign themes).
  // C2 value-band audit (design/value-band-audit-E60.md): floor owns the bottom
  // band (sRGB luma ~10-13), actors sit 7:1 above it - the bands below do not
  // need re-spacing.
  palette: {
    bodyPrimary:  0xab9374,  // ship hull (ship.body.color) - mid-band warm sand
    bodyDark:     0x54402e,  // ship wing / shadow tone (ship.wing.color)
    cockpitSignal: 0x59d8ff, // cockpit emissive; L1 bullet family (fx.palette.bulletLevel[0] 0x7fe4ff brightens it)
    hazard:       0xff4a2a,  // threat red: enemy-bullet emissive (enemyBullets), stinger accent - the one danger color
    hazardEmber:  0xff9a3d,  // warm ember telegraph: gunship payload bay, engine mid plume, killRing family (0xffa44a)
    reward:       0xffc300,  // reward gold: rapid pickup (powerup/pickup rapid); spread 0xff9f43 is its ember sibling
    rewardVital:  0x69f0ae,  // magnet (green); bullet L2 0x8affc0 is its bright sibling
    rewardCharge: 0xff4dd8,  // overdrive (magenta); fx.palette.power family
    shield:       0x53d8ff,  // shield pickup + shield FX cyan; graze/drone families
    floorBright:  0x483728,  // arena grid hub (arena.gridBright) - bottom value band
    floorDim:     0x1a130d,  // arena grid rim (arena.gridDim) - bottom value band
    starNear:     0xe8f1ff,  // starfield near shell (starfield.near.color); far shell 0x9db4ff
  },
  paletteMap: { // ST-431 (I463): full traceability (color key -> role family). Data-only,
    // documentation truth (nothing reads this). Per-entity identity hues (fleet
    // bodies, boss rims, campaign themes) are documented at their keys and in
    // design/enemy-visual-language.md s3.
    ship: "bodyPrimary/bodyDark/cockpitSignal",
    arena: "floorBright/floorDim",
    starfield: "starNear",
    enemyBullets: "hazard",
    stinger: "hazard (accent) + identity steel-blue body (I511/ST-477: 0x54688a - moved off the I506 violet x boss collision)",
    gunship: "hazardEmber (bay) + identity slate body (I511/ST-477: 0x334550 - definite hue h202.8 (iter3))",
    fleetBodies: "identity hues (enemy-visual-language.md s3)",
    rock: "hazardEmber desaturated (I257 warm edge 0xd8a878)",
    powerup: "reward/rewardVital/rewardCharge/shield + bomb 0xffa84a = hazardEmber (I464 C1: moved out of the threat-red family)",
    fxParticles: "per-entity families of the 12 roles (see fx.palette comments)",
    enemyRim: "per-role darkened body family, luma <= 29 (E59 A2 frozen)",
    shipHitFlash: "hazard-light (E59 A3 frozen)",
    campaignThemes: "per-stage overrides of floorBright/floorDim/starNear + accent role",
  },
  arena: {
    radius: 26,
    // ST-257 (I269): custom warm floor grid (src/render/arenaFloor.js) replaces
    // the cool PolarGridHelper (ST-248). gridBright = center-hub / brightest
    // line; its luma is the ST-177 FX-off floor bg proxy (tests/paletteHarmony
    // .test.js), so it must stay <= bomb pickup luma (118.8) - 59.
    gridBright: 0x483728, // ST-328 (I359): hub luma 55.7->57.5 (richer hub; < bomb luma 118.8 - 59 = 59.8)
    gridDim: 0x1a130d, // ST-328 (I359): dim edge band luma 25.3->20.1 (stronger bright/dim contrast; < FLOOR 50)
    grid: {
      rings: 5, // was 8
      sectors: 8, // was 12
      divisions: 48, // per-ring segments (was 64)
      spokeSegs: 8, // spoke subdivisions - per-vertex radial falloff
      falloffPow: 1.6, // mix = dim + (bright - dim) * (1 - t)^pow, t = r / radius
      // ST-293 (I315): two-segment radial falloff with a mid-arena REST BAND
      // (restFalloff in src/core/floorGrid.js) replaces the single-exponent
      // falloffPow ramp for the rendered grid - the I315 floor readability
      // audit (floorab_v3) found the old ramp read as a smooth monotone fade
      // with no readable plateau. restT = where the inner segment ends and the
      // rim fade begins; restHold = the plateau level (its ring luma stays
      // under the FLOOR-50 ceiling, so the band reads as floor, not a bright
      // dot); restPowA = hub->rest-band fade shape (small = quick fade then
      // flat); restPowB = rest-band->rim depth cut (larger = steeper).
      // falloffPow is retained for the legacy pure fns (falloff/gridColorAt,
      // still unit-tested); the render (arenaFloor.js) now uses restFalloff.
      restT: 0.5,    // rest band ends at half radius (r = 13) - rim fade beyond
      restHold: 0.76, // plateau level; rings 1-2 luma ~48.5, under FLOOR 50
      restPowA: 0.05, // quick hub->rest-band fade, then a flat readable band
      restPowB: 2.0,  // steeper rim depth cut than the old single (1 - t)^1.6
      // ST-328 (I359): defined center hub + one richer rim ring, data-driven via
      // fullRingLayout (src/core/floorGrid.js). hubRings = fractions of arena.radius
      // (r 2.6 / 4.68) at hubF (full bright anchor); rimRing (r 23.92) at rimF. No
      // in-texture rings (floor_surface.png hub ring stays the only texture-level
      // ring; the separate arenaRing.js neon band 23.3-24.2 is untouched). Values-
      // only re-pin: floorab ring p90 + f50.floor (<= 61), zero sim (p1 EXACT),
      // draw calls / tris unchanged (all rings share one LineSegments; lines add 0 tris).
      hubRings: [0.10, 0.18], // defined center hub (r 2.6 / 4.68)
      hubF: 1.0, // full bright anchor (57.5 luma; main rings stay < FLOOR 50)
      rimRing: 0.92, // r 23.92 - warm edge ring under the arenaRing band (23.3-24.2)
      rimF: 0.55, // moderate warm edge (mix level, raw line luma ~40.8)
    },
    // ST-277 (I294): thin radial floor disc UNDER the grid (src/render/floorDisc.js) -
    // the E25 "arena depth cut" (Dota-2 ladder): a solid warm-neutral base so the v7
    // lower-hemisphere sky stops showing through the grid-only floor. Procedural canvas
    // radial gradient (in-code 0 KB - no asset). Brighter center -> darker rim. All
    // stops warm neutral R>G>B, luma < 50 (floor-ceiling convention, FLOOR-50 family).
    // ST-327 (I358): assets/floor_surface.png (Blender, 8,586 B, 512x512 sRGB bytes,
    // max luma 48.757 < 50) replaces the canvas map at load time via assetLoader key
    // floorSurface (swap in main.js onAsset); these stops stay the fallback if the
    // PNG is missing/corrupt. Asset budget R-E39-3: hard cap 28,672 B (0 KB in-code).
    floorDisc: {
      center: 0x1c1712, // hub base; sRGB luma 23.7
      mid: 0x110e0b,    // mid stop; sRGB luma 14.4
      rim: 0x0b0908,    // edge base; sRGB luma 9.4 - recedes into the boundary ring
      midT: 0.65,       // mid-stop position along the center->rim radius
      y: -0.02,         // just below the grid lines (y=0) - no z-fight
      // I819 (ST-743, improvement-pass V2+V3): identity floor tint - the disc renders
      // floor_surface.png x this multiplier (MeshBasicMaterial color, theme-driven per
      // frame). floor_surface.png is warm brown (mean RGB 20/17/15, R>G>B), so the
      // untinted identity disc (white = no tint) is the "muddy brown smudge" the
      // figure-ground report flags; a cool B>=R multiplier flips the rendered mottling
      // cool so the warm Mk.II ship separates by hue. Dark-but-cool base, not brown.
      tint: 0xa8c4dc, // cool steel-blue identity tint (B/R 1.31 flips the warm PNG cool)
    },
  },

  // I170 (ST-170): procedural-music intensity escalation, driven from world state.
  // x in [0,1] is fed to audio.musicIntensity(x) (opens the drone filter + lifts the
  // bus as tension rises). Tension climbs with the wave via a smooth asymptote
  // scaled to waveCeil (headroom below 1); a live boss lifts it to at least bossFloor.
  music: {
    intensity: {
      waveK: 12,      // exp time-constant in waves (larger = slower build)
      waveCeil: 0.75, // max intensity from wave alone (headroom below 1 for the boss)
      bossFloor: 0.9, // min intensity while a boss is alive (peak-tension moment)
      phase2Lift: 0.1, // ST-241: extra intensity while the boss is enraged (phase 2), capped at 1
      releaseTime: 4 // ST-241: s to decay from the boss peak back to wave tension after death (labeled internal choice: YouTube supplementary check found no release-duration pin - see design/audio-music.md)
    },
    warp: {           // I172 (ST-172): bullet-time (slow-mo) audio
      centsMax: 700,  // max pitch drop in cents at full warp (a tritone; slow-mo 0.4x lands at -420)
      filterKeep: 0.3, // fraction of the intensity-opened filter kept at full warp (darken)
      death: {            // I174 (ST-174): death slow-mo - the bed dilates briefly on a ship hit
        scale: 0.25, // implied enemy scale at the moment of the hit (x = 1 - scale = 0.75 -> -525 cents)
        dur: 0.8    // window (s) over which the dilation glides linearly back to 0
      }
    }
  },

  ship: {
    accel: 26,        // units/s^2
    maxSpeed: 14,     // units/s
    damping: 1.6,     // exponential drag /s
    radius: 0.9,      // collision radius
    aimEase: 9,       // how fast nose eases toward aim (lambda)
    invulnTime: 1.8,  // seconds of invulnerability after a hit (I92: 1.6->1.8, reposition headroom)
    knockback: 7,     // knockback impulse on hit
    lives: 3,
    palette: { // ST-251 (I262): E19 warm-world hero pass; read by src/render/shipMesh.js
      body:    { color: 0xab9374, metalness: 0.15, roughness: 0.4, emissive: 0xffb347, emissiveIntensity: 0.12 },   // I390/ST-354: I388 fallback (a)+(b) after A/B#1 G1 miss (luma 149.9, warm R>B; faint emissive lifts screen p50)
      wing:    { color: 0x54402e, metalness: 0.3, roughness: 0.55 },    // dark umber - the ship shadow tone (luma 67)
      cockpit: { color: 0x0b1830, emissive: 0x59d8ff, emissiveIntensity: 1.4, roughness: 0.2 } // FROZEN identity (pinned in tests/paletteHarmony.test.js)
    },
    flame: { // ST-256 (I268): layered engine flame - math in src/core/flame.js (pure, tested)
      core:  { color: 0xffffff, opacity: 0.95, radius: 0.10, len: 0.70 }, // hot white core (small; blooms = INTENDED engine accent, like the cockpit)
      mid:   { color: 0xff9a3d, opacity: 0.65, radius: 0.28, len: 1.25 }, // warm orange plume (R linear = 0.65 < 0.72 bloom threshold - sub-band)
      glow:  { color: 0xffb347, opacity: 0.40, size: 1.1 },               // soft additive glow sprite at the nozzle root (no geometry)
      flicker: { amp: 0.15, speed: 40, amp2: 0.10, speed2: 77 }          // deterministic two-sine flicker (motion-gated; reduced-motion = steady)
    },
    gun: { z: 1.15, y: 1.23 }   // I626 (ST-586, E91 D2): forward gun TOWER - pedestal from the nose ridge (y ~0.5 at z ~1.1) up to the barrel axis (y 1.23): the eye->barrel line clears the canopy top (1.29 at z 0.69) by 0.06; depression ~15.1 deg puts the aim tick ~485 px of 720; shared by shipMesh.js (mesh) and main.js (aim-tick projection)
  },

  weapon: {
    fireInterval: 1 / 5.5, // seconds between shots
    bulletSpeed: 34,
    bulletLife: 1.1,
    bulletRadius: 0.18,
    maxBullets: 64,
    homing: { turn: 3, range: 8 }, // MAGNET: max steering rad/s, target search radius
    // ST-122: permanent weapon progression by wave - level 1 (base) -> 2 -> 3.
    // Each level: minWave (unlock), count (bullets per trigger), arc (total radians),
    // rateMul (extra fire-rate multiplier stacked on top of the rapid power-up).
    // The spread POWER-UP overrides count/arc for its duration; rateMul always stacks.
    levels: [
      { minWave: 1,  count: 1, arc: 0,     rateMul: 1.0 },  // L1 (base): single shot
      { minWave: 5,  count: 2, arc: 0.16,  rateMul: 1.0 },  // L2: narrow twin
      { minWave: 10, count: 3, arc: 0.34,  rateMul: 1.15 }  // L3: triple + faster
    ]
  },


  // ST-694 (I742, E120 P1): per-run weapon loadout registry. Each entry shallow-overrides CONFIG.weapon (cannon is an empty override = bit-identical base). fireInterval/bulletSpeed/bulletLife/bulletRadius/maxBullets/levels may be overridden per weapon; dmg/pierce are the entry (L1) damage/pierce, overridable per level row (lv.dmg ?? entry.dmg ?? 1).
  weapons: {
    cannon: { kind: 'cannon' }, // default Auto-Cannon = the base CONFIG.weapon (bit-identical)
    rail: {  // Railgun: one slow heavy bolt, pierces through up to pierce+1 targets
      kind: 'rail',
      fireInterval: 0.5,  // ~2.7x slower than the cannon (1/5.5)
      bulletSpeed: 52,   // faster than the cannon's 34 (a bolt, not a shell)
      bulletLife: 1.4,
      bulletRadius: 0.3,
      maxBullets: 16,     // render pool stays 64 (sized from CONFIG.weapon); 16 = rail's own cap
      dmg: 3,             // L1 (entry) damage
      pierce: 1,          // L1 (entry) pierce -> survives 1 extra target (deals pierce+1 hit-events)
      levels: [
        { minWave: 1,  count: 1, arc: 0, rateMul: 1.0 },    // L1: entry dmg 3 / pierce 1
        { minWave: 5,  rateMul: 1.0,  dmg: 4, pierce: 2 },   // L2: harder, pierces 3 total
        { minWave: 10, rateMul: 1.15, dmg: 6, pierce: 2 }    // L3: fastest heavy bolt
      ]
    },
    missile: {  // ST-695 (I743, E120 P2): Homing Missiles - slow seeker bolts, low per-shot dmg, limited magazine
      kind: 'missile',
      fireInterval: 0.45,   // per-volley cooldown (a deliberate tool, not an auto-fire)
      bulletSpeed: 22,      // slower than the cannon's 34 (a missile, not a shell)
      bulletLife: 3.0,      // long enough to converge from anywhere in the arena
      bulletRadius: 0.22,
      maxBullets: 3,        // in-flight magazine cap; render pool stays 64
      dmg: 2,               // low per-shot (weak vs big single-HP; reliable vs evasive)
      blastRadius: 1.6,   // I777/ST-724 (E128 P1): L1 (entry) splash radius - splash dmg on impact, radius damage pass
      homing: { turn: 5, range: 14 }, // dedicated seeker: turns harder + sees farther than MAGNET (3/8)
      levels: [
        { minWave: 1,  count: 1, arc: 0,    rateMul: 1.0,  blastRadius: 1.6 },  // L1: single missile
        { minWave: 5,  count: 2, arc: 0.16, rateMul: 1.0,  blastRadius: 1.8 },  // L2: twin salvo
        { minWave: 10, count: 3, arc: 0.34, rateMul: 1.15,  blastRadius: 2.0 }  // L3: triple (fills the magazine)
      ]
    },
    plasma: {  // ST-696 (I744, E120 P3): Plasma Launcher - slow heavy orb, detonates on impact, radius AoE
      kind: 'plasma',
      fireInterval: 0.85,   // deliberate low cadence: each orb is a decision
      bulletSpeed: 25,      // a lobbed orb, not a shell (1.5 s x 25 u/s = 37.5 u > arena 26 -> edge explode ~ life expiry)
      bulletLife: 1.5,
      bulletRadius: 0.34,
      maxBullets: 4,        // in-flight cap; render pool stays 64
      dmg: 1,               // L1 (entry) blast damage
      blastRadius: 3.0,     // L1 (entry) blast radius (spec band 2.5-3.5)
      levels: [
        { minWave: 1,  count: 1, arc: 0,     rateMul: 1.0,  dmg: 1, blastRadius: 3.0 },  // L1: single orb
        { minWave: 5,  count: 1, arc: 0,     rateMul: 1.1,  dmg: 2, blastRadius: 3.2 },  // L2: hotter blast
        { minWave: 10, count: 2, arc: 0.24,  rateMul: 1.1,  dmg: 2, blastRadius: 3.5 }   // L3: twin lobs
      ],
      burn: {        // I782/ST-725 (E129 P2): plasma BURN - rocks-only DoT on blast survivors (a true plasmaBlast ignites; missileSplash never does)
        dur: 1.2,    // seconds the rock smolders
        dps: 1.5,    // damage/s: 1.5 x 1.2 = 1.8 -> exactly ONE 1-damage tick within dur (lands at t = 1/dps ~ 0.67 s)
        max: 24      // concurrent burn cap (belt pressure)
      }
    }
  },
  asteroid: {
    // size key: L -> M -> S. splits = how many fragments a destroyed rock produces.
    sizes: {
      L: { radius: 2.2, speed: [2.2, 3.6], score: 25,  splits: [2, 3], child: 'M' },
      M: { radius: 1.3, speed: [3.0, 4.6], score: 50,  splits: [2, 3], child: 'S' },
      S: { radius: 0.7, speed: [3.8, 5.8], score: 100, splits: [],     child: null }
    },
    split: {
      spread: 0.9,            // ST-119: split fragment angle = parent heading +/- this (rad)
      genBonus: [0, 0.25, 0.5]  // ST-120: per-generation score bonus (gen0 +0%, gen1 +25%, gen2 +50%; deeper clamps to last)
    },
    spin: [0.4, 1.8],   // rad/s tumble range
    maxConcurrent: 24,
    golden: {           // ST-052: rare glowing rock - faster, worth 5x
      chance: 0.05,     // per rim-spawn roll in eligible waves (splits are never golden)
      speedMult: 1.35,  // extra spawn speed on top of the wave ramp
      scoreMult: 5,     // score multiplier on kill
      minWave: 3        // waves 1-2 stay plain (teach the base loop first)
    },
    shielded: {         // ST-121: shielded rock - absorbs N bullet hits, then shatters (NEVER splits), worth more
      minWave: 4,       // waves 1-3 stay plain (base loop + golden teach first)
      chance: 0.10,     // per rim-spawn roll (takes precedence over golden on the same roll)
      armor: 3,         // bullet hits to exhaust the shield before it shatters
      size: 'M',        // footprint/speed from sizes.M (render adds a shield shell later)
      score: 400        // shatter reward - higher than any single rock; costs armor shots
    },
    rim: {             // I278 (ST-264): rock silhouette rim (I257 warm-edge family), data-driven
      color: 0xd8a878,      // I257 final warm edge (FROZEN accent - the cool rim was the periwinkle root cause)
      strength: 0.12,       // I257 final (FROZEN): 0.5 -> 0.22 -> 0.12 (quantitative screenshot A/B)
      power: 8              // I278 (ST-264): fresnel power (was hardcoded 5.0) - 8 = thinnest edge accent so the
                            // rim hugs the silhouette and the I257 face values (rim-off R79/G55/B37) hold
    }
  },

  wave: {
    base: 4,            // wave n spawns base + growth*n asteroids
    growth: 1,
    maxConcurrentGrowth: 2,
    speedPerWave: 0.06, // speedMult = 1 + n*speedPerWave (capped)
    speedCap: 2.1,      // I39: 1.9 -> 2.1, ramp now runs to wave 18 (balance-notes I39)
    maxConcurrentCap: 24,
    intermission: 2.2,
    stallTime: 45,       // I42: wave advances after 45s without a clear (leftover rocks carry over)
    leftover: { max: 4, stall: 10 }, // I630/I639: leftover grace - killables down to <= max -> the wave advances after stall s (leftovers carry over, same as the stallTime backstop; I639: max 2 -> 4 so 3-4 slow stragglers get the grace instead of the 45 s wall)
    stragglerBeacon: { cap: 6 }, // I639 (ST-598): render gate - amber beacons on the held killables while the hold runs AND the remaining count is <= cap
    clearBonus: { base: 150, perWave: 25, cap: 500 }, // I631: clear reward beat - flat bonus on a true clear (doubled under overdrive via bonus()); stall/grace advances pay nothing
    spawnMinPlayerDist: 8, // I34: rim spawn keeps at least this far from the ship
    breatherOpenFrac: 0.5, // ST-242: a breather wave (right after a boss, ST-092) opens with this fraction of the normal open batch
    breatherMinRocks: 3, // ST-242: floor on a breather open batch
    bossContentFrac: 0.67 // E101 (ST-620): boss-wave (w % boss.everyWave == 0) content taper - post-cap raw x frac, rounded (WaveDirector.contentFor)
  },

  waveEndless: {
    // ST-058: endless difficulty curve from wave `first` onward. There is no
    // final wave - pressure comes from capped content, shrinking intermissions
    // and a rising small-rock share (spawnMix table, ST-131) instead of unbounded totals.
    first: 10,             // the curve engages from wave 10
    contentCap: 36,        // toSpawn cap (base + growth*n would overshoot by wave 32)
    minIntermission: 1.2,  // intermission floor (base 2.2s shrinks toward it)
    intermissionStep: 0.08 // per-wave intermission shrinkage after `first`
    // ST-131: the S ramp (former sBiasStep/sBiasCap) moved into the spawnMix table
  },

  spawnMix: {
    // ST-131: data-driven asteroid spawn size mix (I131 rebalance). The GDD
    // fixes split rules and per-wave content volume but not the L/M/S spawn
    // ratios - this table (with production/balance-notes.md ## I131) carries
    // authority, like powerup.weights (ST-130). Rows are scanned in order;
    // the first row with wave <= toWave wins (toWave -1 = unbounded last row).
    // Shares within a row sum to 1. Waves 1-9 are byte-identical to the
    // pre-I131 logic (same 1-draw width, same 0.3/0.4/0.3 base); only the
    // wave 10+ shape changed: the old 0.02/wave S ramp to a 0.45 cap kept
    // eroding L (50% at w1 -> 24% at w17) while adding little S pressure -
    // playtest data shows S kills are split-supplied (72% of kills vs 49% of
    // spawns at w14) - so the S cap drops to 0.40 and L gets a 0.28-0.30 floor.
    rows: [
      { toWave: 2,  L: 0.50, M: 0.50, S: 0.00 }, // teach: big targets, no S
      { toWave: 9,  L: 0.30, M: 0.40, S: 0.30 }, // base (unchanged pre-I131)
      { toWave: 14, L: 0.28, M: 0.32, S: 0.40 }, // endless ramp band
      { toWave: -1, L: 0.30, M: 0.30, S: 0.40 }  // late: L floor, S cap 0.40
    ],
    lFloor: 0.28 // invariant: no row may drop L below this (see spawnMix test)
  },

  waveMods: {
    // ST-051: per-wave modifiers, chosen deterministically from (world seed, wave
    // number) via a derived RNG - stall-vs-clear timing cannot change the pick.
    first: 3,             // waves 1-2 stay plain (teach the base loop first)
    list: ['fast', 'small', 'inward', 'big'], // ST-228: 4th entry - the (seed, wave) roll re-maps from wave 3 onward (documented, I233)
    fastSpeedMult: 1.4,   // 'fast': extra spawn-speed multiplier on top of the ramp
    smallSBias: 0.5,      // 'small': spawn rolls S with this probability
    inwardAccel: 2.0,     // 'inward': u/s^2 pull of all rocks toward the arena center
    bigLBias: 0.5,        // ST-228: 'big' (HEAVY ROCKS): spawn rolls L with this probability (mirror of smallSBias)
    modBias: {            // ST-304 (I329): director wave-mod weighting - gentle avoids, hard double-weights
      gentle: { avoid: ['fast', 'inward'] },
      hard:   { prefer: ['fast', 'inward'] }
    }
  },

  encounter: {
    // ST-669 (E115) + ST-685 (E118, I733): the encounter layer - intentional
    // wave compositions from wave 10 (= arenaBands.firstWave; endless only,
    // campaign + replay stay NEUTRAL). PURE: encounterForWave(runSeed, wave,
    // cfg) (src/core/encounter.js) uses a LOCAL RNG derived from (runSeed,
    // wave), never the shared run RNG. The FROZEN 6-archetype table lives in
    // encounter.js; mixedWeight keeps the baseline (MIXED) waves in the mix;
    // no same archetype within minGap waves. ST-685: profiles[] are band-
    // weighted weight tables indexed by the arenaBands band the wave is in
    // (band 0 w10-19 / band 1 w20+); the raw MIXED draw is unaffected, and a
    // cfg with no profiles (or a wave below arenaBands.firstWave) falls back
    // to the legacy uniform pick (bit-identical to I717).
    enabled: true,
    firstWave: 10,
    minGap: 2,
    mixedWeight: 0.25,
    profiles: [
      // ST-685 (E118, I733): band-weighted profiles, index = arenaBands band
      // (arenaBand.js: band i covers (bands[i-1].to, bands[i].to]). Raw MIXED
      // stays at mixedWeight; weights apply to the 5 non-MIXED picks only.
      { SWARM: 2, SIEGE: 1, AMBUSH: 3, HUNTER: 3, ELITE: 1 }, // band 0 w10-19 Nebula Drift: fast + multi-directional
      { SWARM: 1, SIEGE: 3, AMBUSH: 1, HUNTER: 1, ELITE: 3 }, // band 1 w20-27 Debris Sea: heavy + targeted
      { SWARM: 2, SIEGE: 2, AMBUSH: 2, HUNTER: 4, ELITE: 2 }, // ST-709 (E123, I757): band 2 w28-39 The Hollow: HUNTER/ELITE-heavy deep run (ST-714: caps at w39)
      { SWARM: 1, SIEGE: 3, AMBUSH: 2, HUNTER: 4, ELITE: 3 }, // ST-714 (E124, I762): band 3 w40+ The Updraft: the deepest run, HUNTER/ELITE heaviest (ST-728: caps at w39->w49)
      { SWARM: 1, SIEGE: 1, AMBUSH: 1, HUNTER: 5, ELITE: 4 }  // ST-728 (E132, I791): band 4 w50+ The Meridian: HUNTER-led (100 seeds w50-59: HUNTER 254 / ELITE 236 WITH MEASUREMENT)
    ]
  },

  boss: {
    // ST-055: the Monolith - a large slow-homing boss that appears on every
    // multiple of everyWave. Takes 1 damage per bullet; periodically bursts a
    // ring of S rocks; on death splits into 4 M rocks and pays a big score.
    everyWave: 5,    // waves 5, 10, 15, ...
    maxHp: 64,      // I325/ST-301: was 40 (R1a: 7.7 s first-boss TTK < 12 s floor; 64 -> 12.7 s mid-skill kiter TTK)
    hpFirstWave: 10, // ST-064: HP scale engages at the endless-curve wave
    hpStep: 12,      // +HP per 5-wave boss beyond the first
    hpCap: 88,       // ceiling (88 <= 2.2x base, keeps the fight beatable)
    radius: 3.4,     // big, slow, imposing
    speed: 1.6,      // slow drift toward the ship (always dodgeable)
    turn: 0.8,       // sluggish heading change rad/s
    ringEvery: 2.5,  // I565/ST-531 (E77 lever): was 2.0 - the wave-5/15 Monolith ring-burst window was the live
    // beatability wall (sweep564r30: H = 0.600 EXACT, MONOLITH-dominant); 20% slower burst cadence
    ringCount: 8,    // S rocks per burst (capped by the field's maxConcurrent)
    splitCount: 4,   // M rocks on death
    fireEvery: 2.6,  // ST-056: seconds between aimed bolts
    enterTime: 0.8,  // I325/ST-301: was 1.2 (R1b: P1 threat vacuum - boss fires from t=0.8 s; ST-135 intro)
    rim: {            // ST-252: silhouette rim (onBeforeCompile, I257 pattern) - the obelisk's edges
                       // separate from the warm E18 world at distance. Hull + crown only; the core
                       // seam carries no rim (its pulsing emissive IS the distance read).
      color: 0x9a5bff,        // Monolith rim - purple identity (B>R>G), harmonizes with body 0x7a4dff
      splicerColor: 0x2dd4bf, // Splicer rim - teal identity (matches the variant body hex)
      hull: 0.45,             // hull edge strength (I267 ST-255: stronger so the hull reads vs the cool sky; still sub-bloom)
      crown: 0.30,            // crown edge strength (I267 ST-255: a touch softer than the hull)
      phase2Lift: 1.6,         // phase-2 enrage: rim brightens with the body (hull 0.45 -> 0.72 max,
                              // still under the bloom band - ST-252 bloom-band audit confirms)
      power: 7                // I278 (ST-264): fresnel power, DATA-DRIVEN (was hardcoded pow 5.0): a thinner,
                              // silhouette-hugging rim instead of the I272 face-flood (grounding: power = the
                              // thickness/softness lever; strengths stay frozen 0.45/0.30)
    },
    phase2: {        // ST-133: enrage state below the HP threshold (one-way)
      hpFrac: 0.5,      // enter phase 2 when HP < 50%
      speedMult: 1.3,    // I325/ST-301: was 1.45 (R1b/R1d: P2 contact pressure down - 1.6 -> 2.08 u/s, still dodgeable)
      turnMult: 1.4,    // turn rate (0.8 -> 1.12 rad/s)
      spin: 1.6,        // tumble rad/s in phase 2 (phase 1 is 0.3)
      ringEveryMult: 0.6 // ring + aimed-bolt cadence multiplier (I565: 2.5 -> 1.5 s)
    },
    burst: {          // ST-134: radial bolt burst - fast, undestroyable (forces dodging)
      every: 4.0,        // seconds between volleys (phase 2: x0.65)
      count: 12,         // bolts per volley, evenly spaced around the circle
      speed: 6.0,        // u/s (slower than the aimed bolt's 9 - reaction time)
      offsetSpin: 0.45,  // rad of circle rotation added per volley (spiral drift)
      everyMult: 0.65    // phase-2 cadence multiplier (4.0 -> 2.6 s)
    },
    score: 1000,     // kill reward (the big one)
    telegraph: {     // ST-290 (I311): attack anticipation - the player reaction read before each boss
                    // volley fires. RENDER-LAYER ONLY (reads the public game-time timers; no
                    // sim/scoring/replay data -> BY LAYER, the demo pin is structurally safe).
                    // Threat red = the enemy-bullet emissive family (0xff4a2a, ST-248): danger
                    // reads at distance with no new palette hue; opacities capped sub-bloom.
      ring:  { window: 0.6, maxRadius: 9.0, opacity: 0.35 },                     // rock ring: expanding warning ring as timer -> 0 (Monolith)
      aimed: { window: 0.5, coreBoost: 0.9, redLean: 0.6 },                     // aimed bolt: sharp core-seam spike + threat-red lean (both variants)
      burst: { window: 0.8, coreBoost: 1.4, ringRadius: 10.0, opacity: 0.22 },  // radial burst: long core pulse + fixed-radius pre-flash (Monolith)
    },
  },
  splicer: {
    // ST-143: boss variant 2 - an alternate pattern to the Monolith. Holds a slow
    // orbit around the arena center and emits a continuous two-arm spiral of
    // undestroyable bolts (a spinning sun the ship weaves through) + an aimed
    // bolt. No rock rings, no radial burst. Spawned in alternation with the Monolith.
    maxHp: 18,         // E108 (ST-641) T1b: 24 -> 18 TTK (wave-10 Splicer wall 6/30 plateau: -25% spiral+aimed exposure on every boss wave; enrage threshold 12 -> 9; cheapness documented in scope-check-E108.md)
    hpFirstWave: 15,   // HP scale engages at this endless-curve wave
    hpStep: 8,         // +HP per boss wave beyond hpFirstWave
    hpCap: 72,         // ceiling (keeps the fight beatable)
    radius: 2.6,       // between the Warden (1.7) and the Monolith (3.4)
    score: 600,        // kill reward (Warden 400, Monolith 1000)
    splitCount: 2,     // M rocks on death
    splitSize: 'M',
    holdRadius: 11,    // orbits the arena center at this radius
    orbitSpeed: 0.5,   // rad/s around the center
    spin: 0.4,         // body tumble rad/s (visual)
    enterTime: 1.2,    // entrance seconds - no bolts until the intro plays
    arms: 2,           // spiral arms (2 = two-arm spiral)
    armSpin: 0.9,       // E107 (ST-638) K1b: 1.2 -> 0.9 rad/s the arm rotates (spiral tightness; wider spiral spacing - the geometry axis after TTK)
    spiralEvery: 0.7,  // I144: seconds between spiral shots (gap 7x0.6 = 4.2u ~ 1.9x the ship's 2.24u effective obstacle - threadable; was 0.26 = 1.82u < obstacle, an unthreadable wall; phase 2: x0.65)
    boltSpeed: 6.0,    // undestroyable bolt u/s (== radial burst speed, dodgeable)
    aimEvery: 2.6,     // seconds between aimed bolts (phase 2: x0.7)
    phase2: {          // enrage below the HP threshold (one-way)
      hpFrac: 0.5,
      orbitSpeedMult: 1.4,
      armSpinMult: 1.5,
      spiralEveryMult: 0.65, // I144: enrage gap 2.73u ~ 1.22x obstacle - tight but fair
      aimEveryMult: 0.7,
      spin: 1.2,
    },
  },
  wraith: {  // ST-668 (E115): WRAITH - boss variant 3, the pursuer (W15 debut; the % 3 rotation).
    // Homes in at 4.2 u/s (turn 2.4 rad/s). Every 2.2 s a 3-bolt lead burst at 10 u/s (r 0.22).
    // Every 3.5-4.5 s: 0.7 s phase-lock telegraph (position FROZEN, fully targetable) -> BLINK
    // 18-24 u at 50-80 deg off the ship vector -> 0.5 s settle (NOT a valid target window).
    // The blink uses a LOCAL PRNG (one frozen draw at construction; step() draws only blinkRng).
    hpBase: 70,
    hpStep: 8,
    hpStepWave: 5,
    hpAnchorWave: 5,
    hpCap: 100,
    radius: 3.0,          // pursuit boss body (Monolith 3.4, Splicer 2.6)
    score: 1100,          // kill reward (Monolith 1000; the heaviest kill in the endless rotation)
    splitCount: 3,        // M rocks on death
    splitSize: 'M',
    enterTime: 1.0,       // entrance seconds - no bursts or blinks until the intro plays (movement gated separately)
    speed: 4.2,           // homing u/s toward the ship
    turnRate: 2.4,        // rad/s heading steer (body faces the ship)
    burstEvery: 2.2,      // seconds between lead bursts
    burstCount: 3,        // bolts per burst (lead aim, spread +/- burstSpread rad)
    burstSpeed: 10.0,     // burst bolt u/s
    burstRadius: 0.22,    // burst bolt radius
    burstSpread: 0.16,    // rad per side of the lead aim
    blinkMin: 3.5,        // min seconds between blink attempts (re-rolled after each settle)
    blinkMax: 4.5,        // max seconds between blink attempts
    telegraphDur: 0.7,    // phase-lock telegraph seconds (position frozen, targetable, lock-on glow)
    blinkMinDist: 18,     // blink displacement min (u)
    blinkMaxDist: 24,     // blink displacement max (u)
    blinkAngleMin: 50,    // deg off the ship vector (converted in wraith.js)
    blinkAngleMax: 80,    // deg off the ship vector (converted in wraith.js)
    minBlinkGap: 3.0,     // seconds that must have passed since the last blink
    settleDur: 0.5,       // post-blink settle seconds (NOT a valid target window)
    minShipDist: 10,      // a post-blink landing must be at least this far from the ship
    body: 0x3a2f4a,       // dark purple-violet hull (pursuer family; rim 0xd84bff FROZEN)
    core: 0xd84bff,       // magenta core (FROZEN)
    rim: 0xd84bff,        // magenta rim (FROZEN)
    renderLumaGain: 2.0,  // I716 FROZEN WITH MEASUREMENT (ladder audit .evidence/I716/luma_g3.json, full 19-target fleet re-measured on the post-I715 tree, SwiftShader): hull 0x3a2f4a rendered sky p50 66.83 / hue 315.6 - E57 rule-1 AND test clean vs all 18 fleet targets (closest luma = monolith boss dluma 6.77 / dhue 53.9 - clean on hue; closest hue = ship dluma 52.91 / dhue 10.9 - clean on luma; gunship dluma 11.38 / dhue 26.4 - clean on luma). Gain ladder (sub-linear, ACES): 1.0->59.13 [gunship dluma 4.19 AND-COLLISION] / 1.5->63.13 [dluma 8.19 AND-COLLISION] / 2.0->66.83 CLEAN - first clean rung frozen
  },
  brood: {  // ST-676 (E116): BROOD CARRIER - boss variant 4, the summoner (W20 debut; the % 5 rotation).
    // A slow orbiting brood sac (0.5 rad/s around the arena center, body faces the ship).
    // Every 3.4 s a 5-bolt lead-aimed volley at 7.0 u/s (r 0.30, even spread +/- 0.30 rad,
    // PAUSED during the hatch telegraph). Every 4.5-6.0 s (LOCAL PRNG) a 0.8 s hatch telegraph
    // -> hatches up to 3 minions (drone/drone/stinger) radially outward from the arena center,
    // capped at 6 minions alive (partial hatches; 6 alive -> re-roll, no telegraph).
    // One-way phase 2 at hpFrac <= 0.5: 6-bolt volleys, hatch timer x0.75 (applied once).
    hpBase: 75,
    hpStep: 9,
    hpStepWave: 5,
    hpAnchorWave: 20,     // I724 LOCKED erratum: W20=75 / W25=84 / W30=93 / W35=102 / W40 -> hpCap 110
    hpCap: 110,
    radius: 3.2,          // summoner boss body (Monolith 3.4, Splicer 2.6, Wraith 3.0)
    score: 1200,          // kill reward (the heaviest kill in the endless rotation)
    splitCount: 2,        // M rocks on death
    splitSize: 'M',
    enterTime: 1.0,       // entrance seconds - no hatches or volleys until the intro plays (the orbit is not gated)
    orbitSpeed: 0.5,      // rad/s orbit around the arena center (the body always faces the ship)
    hatchMin: 4.5,        // min seconds between hatch telegraphs (LOCAL PRNG; re-rolled after each hatch)
    hatchMax: 6.0,        // max seconds between hatch telegraphs
    hatchTelegraph: 0.8,  // hatch telegraph seconds (volleys paused; the sac stays fully targetable)
    hatchPhase2Mult: 0.75,// phase-2 hatch timer multiplier (applied once, on the phase jump)
    phase2HpFrac: 0.5,    // one-way phase 2 (6-bolt volleys, faster hatches)
    minionCap: 6,         // max live hatched drones+stingers (partial hatches below it; re-roll at cap)
    volleyEvery: 3.4,     // seconds between lead volleys (paused during the hatch telegraph)
    volleyCount: 5,       // bolts per volley (+1 in phase 2; even spread over +/- volleySpread rad)
    volleySpeed: 7.0,     // volley bolt u/s
    volleyRadius: 0.30,   // volley bolt radius
    volleySpread: 0.30,   // rad per side of the lead aim
    body: 0x2a5438,       // bio-green hull (summoner family; I724 gate: 0x2f4a3a rejected - renders near-achromatic warm gray vs the sky, luma_g1-g4.json)
    core: 0x59e08d,       // bio-green core
    rim: 0x59e08d,        // bio-green rim
    renderLumaGain: 5.0,  // I724 FROZEN WITH MEASUREMENT (tight-window audit .evidence/I724/luma_brood_g5.json [window = 1.10x hull extent, the honest hull mask], full 19-target fleet re-measured at this gain in luma_g7.json, SwiftShader): body 0x2a5438 rendered sky p50 105.57 / hue 108.9 [corridor 79-117] + floor p50 118.12 / hue 141.4 (bio-green, summoner family; in-game ei 0.18-0.36 else-branch bodyPulse, measured at constructor ei 0.25 mid-range) - E57 rule-1 AND test clean vs all 17 fleet targets (closest luma = flyer dluma 8.73 / dhue 137.4 - clean on hue; phantom dluma 21.36 / dhue 19.0 - clean on luma; splicer dluma 39.46 >= 13). METHOD EXCEPTION (brood-only, documented): the fleet 1.6xRpx window p50 pinned 82.12/24.5 -> 82.34/49.5 gain-INVARIANT across gain 2.0->7.0 (g5-g8) because the mask median sits in the bloom halo + limb - the brood hull (a 3.13u ring) projects to 0.63x its loose bounding-sphere radius [R0 = 2.47u box-diagonal sphere vs hull true extent 1.565u] (diag724f_rad.json: greenFrac 0.835 at radial band 0.3xR0, 0.000 at bands >= 0.7); the [0.7,1.02]xR0 annulus sits OUTSIDE the hull (pure background, gain-invariant 32.27 - the g9 gain-14 sky-annulus 'contradiction' was this, not a material bug). Gain ladder (wide window, rejected on method): 2.0 -> 82.12/24.5 / 3.5 -> 82.12/40.3 / 5.0 -> 82.12/47.7 / 7.0 -> 82.34/49.5
  },
  singularity: {   // ST-677 (E116): the SINGULARITY - boss variant 4, the area controller (W25 debut)
    hpBase: 80,         // debut HP at wave 25 (spec wave-15 print = the I724 erratum)
    hpStep: 10,         // HP added per step
    hpStepWave: 5,      // waves per step (W25=80 / W30=90 / W35=100 / W40=110 / W45->cap 120)
    hpAnchorWave: 25,   // debut wave
    hpCap: 120,         // HP cap
    radius: 3.4,        // hit radius (Monolith class)
    score: 1300,        // headline kill score
    splitCount: 3,      // death: M rocks
    splitSize: 'M',
    enterTime: 1.0,     // entrance seconds (gates wells + bolts, not movement)
    driftSpeed: 1.0,    // u/s quasi-static drift toward the rotating anchor (NOT a chaser)
    anchorDist: 8.0,    // anchor orbit radius from spawn (u)
    anchorSpin: 0.15,   // rad/s anchor rotation
    wellMin: 6.0,       // hazard-well interval min (s, LOCAL PRNG)
    wellMax: 8.0,       // hazard-well interval max (s)
    wellTelegraph: 1.6, // s threat-red telegraph before the field activates
    wellActive: 3.0,    // s active field (ONE hit per ship entry; re-entry re-arms)
    wellRadius: 5.5,    // u active field radius (fairness: >= 10 - 5.5 - 0.9 at telegraph start)
    wellMinDist: 10.0,  // min u from the ship to the well center (lead-aimed, clamped)
    wellMaxDist: 14.0,  // max u from the ship
    wellCap: 2,         // max concurrent active wells (deterministic re-roll at cap)
    wellPhase2Mult: 0.8,// phase 2: well interval x0.8
    wellLead: 1.6,      // s lead aim (target = lead ship position, arena-clamped to <= 18.5 u)
    boltEvery: 3.5,     // collapse-bolt interval (s)
    boltTelegraph: 0.6, // s aim telegraph (public boltTeleT, Monolith red-lean pattern)
    boltTelePhase2Mult: 0.8, // phase 2: in-flight bolt telegraph x0.8
    boltSpeed: 8.0,     // u/s heavy lead-aimed bolt
    boltRadius: 0.30,   // bolt radius
    phase2HpFrac: 0.5,  // one-way phase 2 at hpFrac <= 0.5
    body: 0x1c4a36,     // teal-green obsidian hull (area-controller family; I725 FROZEN WITH MEASUREMENT, see renderLumaGain)
    core: 0xf8f9ff,     // white-hot core
    rim: 0x59d8b0,      // teal accent rim (active well field; NO-OP render - no rim ring mesh in the singularity group, config identity only)
    renderLumaGain: 4.0, // I725 FROZEN WITH MEASUREMENT (tight-window audit .evidence/I725/luma_sing_st4.json, window = 1.10x hull extent [hullExtent 1.565u], honest hull mask areaFrac sky 0.94; small-hull METHOD EXCEPTION, I724 brood precedent: the fleet 1.6xRpx standard window p50 is bloom-halo pinned + gain-invariant [singc1 G3 sky 78.27/274.7, singc6 G2.5 sky 77.77/23.7 - p50 77-78 across gains, hue a lottery], so the tight window is the mask; full 19-target fleet census in luma_singfinal.json standard window, SwiftShader): body 0x1c4a36 rendered sky p50 84.55 / hue 156.0 / p90 100.34 / areaFrac 0.94 + floor p50 94.25 / hue 166.5 / p90 105.87 / areaFrac 0.386 (teal-green, area-controller family; no clip, p90 < 245) - E57 rule-1 AND test ZERO collisions vs all 17 fleet targets (closest dual pair gunship floor dluma 20.30 / dhue 21.1; next splicer sky 18.44/5.5, warden floor 45.08/10.7, boss sky 10.73/105.6; precedent I724 brood froze at closest 8.73/137.4). BODY PALETTE SHIFT, not just a gain: the indigo body 0x232a4a FAILED at every gain [standard-window sky hue pinned 294-299 between boss 261.6 and wraith 293.9, floor hue 235-245 inside the sweeper/boss/wraith floor band 147.6-322.7] because the GLB purple baseColorFactors [hull 0x6b5f88, crown 0x7a6f9c, core 0x8f86b8] + multi-hue COLOR_0 greebles make the rendered hue gain-NONLINEAR (a lottery at low gain); teal-green 0x1c4a36 chosen empirically - rendered hue STABLE across adjacent gains (G3.5 157.4 -> G4 156.0) AND comfortable luma margins at p50 84-94. Gain ladder (tight window, body 0x1c4a36): G2.5 74.23/317.7 lottery / G3 78.66/hue-null achromatic [gunship floor margin 0.82 too thin] / G3.5 81.95/157.4 / G4 84.55/156.0 CHOSEN
  },
  warden: {
    // ST-136: the WARDEN - armored drone mini-boss. Spawns on 5th waves where
    // the Monolith did not spawn (a previous Monolith is still alive): that
    // wave's heavyweight is the drone. Armor absorbs hits before HP loss.
    armor: 6,       // hits absorbed with no HP loss (armor ping FX)
    hp: 12,         // HP after armor (18 total vs the Monolith's 40)
    radius: 1.7,    // smaller than the Monolith (3.4)
    speed: 2.4,     // faster homing than the Monolith (1.6) - still dodgeable
    turn: 1.5,      // heading change rad/s
    spin: 0.9,      // body tumble rad/s
    splitCount: 2,  // S rocks on death
    score: 400,      // kill reward (seeker 200, Monolith 1000)
    renderLumaGain: 3.13, // I596/ST-562 E85 re-tune (G1+C1): v2 bake renders 145.02 pre (rung 119.49); first pin 3.71 rendered 141.81 - armor 0x8fa3c8 base saturates white at gain > 1.78, so the linear rule under-corrects (R-1: saturation + ACES); C1 = round2(3.71 x 119.49/141.81) (WITH MEASUREMENT: luma_i595_pre/post.json; hue 177 teal)
  },
  belt: {
    // ST-138: the ASTEROID BELT - from wave 8, one drifting INDESTRUCTIBLE rock joins
    // per wave start (up to max). Separate persistent layer: exempt from the normal
    // rock cap, never splits, bomb-proof, survives ship contact (costs a life).
    fromWave: 8,       // first wave that adds a belt rock
    max: 5,            // belt rocks on screen at once
    size: 'M',         // rock size spec
    speed: [0.5, 1.1], // slow ambient drift u/s (random heading)
    // ST-681 (I729, E117): late-run deepening - the cap rises with the wave so the
    // late arena keeps more drifting obstacles (the belt layer only; maxConcurrent untouched).
    lateMax: [
      { wave: 20, max: 8 },
      { wave: 30, max: 9 },
    ],
    // ST-681 (I729, E117): once-per-run wreckage cluster at the first wave at or after
    // firstWave - count M rocks on an even ring around a shared-rng-drawn anchor (the
    // anchor radial shortfall reflects past minShipDist of the ship), drifting at
    // driftScale of the base belt speed. 2 anchor draws + 1 vel draw per spawned rock.
    cluster: {
      firstWave: 20,
      count: 3,
      spacing: 4.5,      // ring radius around the cluster anchor (u)
      minShipDist: 10,   // anchor ship-avoid circle (u)
      driftScale: 0.25,  // cluster rocks drift at a quarter of the base belt speed
    },
  },
  daily: {
    // ST-140: the DAILY run - one canonical seeded run per calendar day. The seed is
    // derived from the date so every player on the same day shares an identical run
    // (comparable daily leaderboard). Salt namespaces the scheme (future-proofing).
    salt: 'daily:v2',  // mixed into the FNV-1a hash before seeding the RNG (ST-228/I233: bumped from 'daily' - the 4th modifier re-mapped the wave rolls, so the canonical daily run is re-versioned per the ST-140 namespacing)
  },
  timeattack: {
    // ST-697 (I745): TIME ATTACK - fixed-length endless run. The endless wave director
    // runs the whole duration; at T=0 the run finalizes at the current score ('timeup' event).
    duration: 180,   // seconds (3:00)
  },
  bossrush: {
    // ST-698 (I746): BOSS RUSH - consecutive boss encounters. Collapses the boss cadence to one boss per wave, clamps the inter-boss intermission to a short recovery beat, and (by default) suppresses power-up drops between bosses.
    intermission: 1.0, // s: clamped inter-boss intermission (limited recovery)
    drops: false,      // no power-up drops between bosses
  },
  share: {
    // ST-142: shareable result string magic prefix (namespaces the codec; versioned).
    magic: 'vr1',
  },

  mine: {
    // ST-054: mine drones - slow homing mines that chase the ship. 1 bullet kills
    // one; touching the ship costs a life. Slower than ship.maxSpeed so they can
    // always be dodged.
    firstWave: 5,     // mines start appearing from this wave
    perWave: 1,       // mines added each eligible wave
    maxConcurrent: 10,
    radius: 0.9,      // collision radius (same as the ship)
    speed: 3.2,       // constant u/s (ship maxSpeed is 14 - always outmatched)
    turn: 1.6,        // max heading change rad/s (slow, readable pursuit)
    fireRange: 7.0,   // ST-056: mines only shoot inside this range
    fireEvery: 3.0,   // ST-056: per-mine cadence (seconds) while in range
    score: 150        // kill reward (more than an S - you chased the chaser)
  },

  drone: {
    // ST-117: homing drones - fast seekers that wobble around the line to the ship.
    // 1 bullet kills one; touching the ship costs a life. No bolts (chasers, not
    // shooters). Faster than mines but always slower than ship.maxSpeed (dodgeable).
    firstWave: 8,       // drones start appearing from this wave (after mines at 5)
    perWave: 1,         // drones added each eligible wave
    maxConcurrent: 6,
    palette: { body: { color: 0x637886 } }, // I596/ST-562 E85 re-tune (H1+C1): v2 bake renders 194.63 pre (rung 184.08); first pin 0x69808e rendered 195.63 - additive emissive 0x37d5ff x0.7-1.0 dominates the base share (R-1); C1 per-channel x0.94096 -> 99/120/134 (WITH MEASUREMENT: luma_i595_pre/post.json; hue 189.5 steel-cyan)
    radius: 0.7,        // slightly smaller than a mine
    speed: 4.4,         // u/s - agile seeker, faster than mines (3.2), < ship.maxSpeed (14)
    turn: 3.2,          // max heading change rad/s (tighter pursuit than a mine)
    wobbleAmp: 0.55,    // rad: peak strafe offset around the direct aim line
    wobbleFreq: 2.2,    // rad/s: wobble oscillation rate
    score: 200,         // kill reward (more than a mine - faster and meaner)
    maxAge: 30          // I129: seeker battery - drone self-destructs after this many (game-time) seconds, bounding the accumulation that stacks onto boss waves
  },
  stinger: {
    // ST-229: STINGER charger - telegraphed line-of-sight dash rammer (wave 7+).
    // Cruises in, locks a telegraph (core glows cyan->white), then charges in a
    // straight line at the ship's position at lock time. Six charges, then fizzle.
    firstWave: 7,       // wave 7: one after the W6 breather (boss waves are 5/10)
    perWave: 1,
    maxConcurrent: 2,
    palette: { body: { color: 0x54688a } }, // I511/ST-477: steel-blue class 0x54688a (sRGB luma 102.2, hue 215.8 - spec 4.3 FROZEN class; the I383 violet 0x917fb9 rendered 65.7/280.2, a true E57 rule-1 collision with boss 68.4/259.1; moved to the h 215-230 target band)
    renderLumaGain: 2.2, // I511/ST-477 in-game re-audit: baseline sky p50 51.1 (violet); hex move projects ~40.8 rendered; gain 2.7 lands the ~110 steel-blue rung
    radius: 0.8,
    cruiseSpeed: 1.8,   // u/s (dodgeable: ship maxSpeed 14)
    cruiseTurn: 1.4,    // rad/s (gentle homing while cruising)
    cruiseMin: 1.5,     // s: rng window for the cruise between charges (min)
    cruiseMax: 3.0,     // s (max)
    telegraph: 0.8,     // s: warning before the dash (the glow is FX-tier-independent)
    coreOffset: 2.2,      // I383/E43 G1: core offset along the dart local +X (m). The GLB core (1.28 m long) is modeled origin-centered INSIDE the body (3.68 m) - I382 Node-side GLTFLoader measurement; at 2.2 the core rear sits 0.28 m inside the 1.84 m nose and the tip pokes 1.0 m proud (the white-hot telegraph tip the I282 comment always meant)
    coreChargeScale: 1.9, // I383/E43 G1: core scale at full charge (per-frame scale = 1 + (this-1)*k on the existing telegraph/charge ramp) - render-only, no new mesh/draw call
    coreIdleGlow: 0.09,    // I384/E43 G1: dim idle-core emissive base (k=0) so the UN-BURIED core does NOT pre-charge - I384 sweep: idle core acc90 94.9 sky / 95.2 floor <= body p90+25 (106.9/101.6) with margin; charge end stays 2.9 (coreChargeScale unchanged); render-only, no new draw call
    chargeSpeed: 7.5,   // u/s (ship 14 - dodgeable with an early read)
    chargeDur: 1.4,     // s: charge length (or until the arena rim)
    recover: 1.2,       // s: vulnerable drift after each charge
    maxCharges: 6,      // lifetime dashes, then it fizzles (seeker maxAge precedent)
    rimDist: 15,        // spawn: rim point at least this far from the ship
    score: 250          // kill reward (seeker 200 < stinger 250 < warden 400)
  },
  hunter: {
    // ST-418: HUNTER - rear-approach stalker (wave 6+). Orbits to a rear bearing
    // (behind the nose axis), telegraphs (W-fins deploy + threat-red core ramps
    // 0xff4a2a), then dashes in a straight line from behind. 1 hit to kill (+300).
    // Visuals: design/enemy-visual-language.md s3.1 - rust 0x9c5a46 body /
    // fin-dark 0x4a2a22 / threat-red accent (3 materials, radius 0.8 stinger class).
    firstWave: 6,       // W6: after the base loop (stinger 7, flyer 9; boss waves 5/10)
    perWave: 1,
    maxConcurrent: 2,   // render pool 4 (maxConcurrent + 2, stinger pattern)
    palette: {
      body: { color: 0x9c5a46 },   // rust (sRGB luma ~102; below flyer ~110, ~65deg apart - rule 1)
      fin:  { color: 0x4a2a22 },   // fin undersides (dark)
      accent: 0xff4a2a,            // threat-red telegraph (shared imminent-damage semantics, rule 4)
    },
    renderLumaGain: 7.5, // I451 gain pattern; I511/ST-477 re-ladder: the I509 v2 GLB bake renders p50 69.3 sky (was 118.3 legacy); 3.0 -> 5.1 (x1.703) restores the ~118 rust rung (hue 12.5 unchanged)
    radius: 0.8,        // stinger class
    orbitSpeed: 2.6,    // u/s (quick - a stalker)
    orbitTurn: 1.7,     // rad/s (tight turn - can swing to the rear)
    orbitDurMin: 1.4,   // s: rng window for the orbit before the first telegraph
    orbitDurMax: 2.6,
    orbitR: 7.5,        // u: rear-anchor distance behind the ship along the nose axis
    telegraph: 0.85,    // s: warning before the dash (fin-deploy + red ramp) - reaction floor >= 0.7
    dashSpeed: 9.5,     // u/s (ship maxSpeed 14 - dodgeable with an early read)
    dashDur: 1.0,       // s: dash length (or until the arena rim)
    recover: 1.0,       // s: vulnerable drift after each dash
    maxCharges: 5,      // lifetime dashes, then it fizzles (seeker maxAge precedent)
    rimDist: 14,        // spawn: rim point at least this far from the ship
    score: 300          // kill reward (stinger 250 < hunter 300 < flyer 400)
  },
  gunship: {
    // ST-418: GUNSHIP - slow, high-HP heavy bomber (wave 8+). Enters to a mid-arena
    // hold, then ARMS (payload-bay glow 0xff9a3d ramps) and fires a slow, big aimed
    // bolt. 10 hits; self-destructs after maxAge; death -> chaff popups.
    // Visuals: design/enemy-visual-language.md s3.2 - slate 0x334550 body (I511/ST-477; iter3 hue-nudge from 0x344250; was gunmetal 0x39424e) /
    // nacelle 0x232a33 / payload-bay 0xff9a3d (3 materials, radius 1.6 warden class).
    firstWave: 8,       // W8: after drones/vortex (boss waves 5/10)
    perWave: 1,
    maxConcurrent: 1,   // one at a time - it is large and heavy
    palette: {
      body: { color: 0x334550 },    // slate (I511/ST-477 iter3 hue-nudge: sRGB luma 66.0, hue 202.8, sat 36% (was 0x344250 luma 64.0 hue 210.0 - iter2 rendered hue 222.5 gave gunship x boss dhue 36.6, inside the E57 AND-test band; target rendered hue <= 219) - the I451 gunmetal 0x39424e rendered as an unstable neutral; definite hue per spec 4.2 target)
      nacelle: { color: 0x232a33 }, // engine nacelles (dark)
      bay: 0xff9a3d,                // payload-bay glow (warm orange, rule 4 payload semantics)
    },
    renderLumaGain: 7.2, // I451 gain pattern; I511/ST-477 re-ladder: the I509 v2 GLB bake renders p50 47.6 sky (was 86.6 legacy); 4.1 -> 5.6 (x1.366) lands the ~65 slate rung; gunship x boss borderline settled in the I511 in-game audit WITH MEASUREMENT
    radius: 1.6,        // warden class (strictly below the Monolith 3.4)
    enterSpeed: 3.0,    // u/s (slow - a bomber)
    holdRadiusMin: 0.35,// rng fraction of the arena for the hold point (min)
    holdRadiusMax: 0.65,// (max)
    holdDist: 2.0,      // u: enter hold within this of the hold point
    driftOmega: 0.25,   // rad/s (slow drift)
    driftR: 1.5,        // u: drift radius around the hold point
    hp: 10,             // hits to kill (high-HP heavy)
    fireEvery: 2.6,     // s between shots (slow cadence)
    armDur: 0.9,        // s: arm telegraph before each shot (payload-bay glow ramps)
    boltSpeed: 5.0,     // u/s heavy bolt (slower than the normal 9 - lobbed, dodgeable)
    boltRadius: 0.5,    // heavy bolt radius (bigger than the normal 0.22)
    maxAge: 30,         // s: self-destructs after this even if unhit (seeker maxAge precedent)
    rimDist: 14,        // spawn: hold point at least this far from the ship
    score: 600          // kill reward (= Splicer boss 600; heaviest non-boss, below Monolith 1000)
  },
  sentry: {  // ST-448 (E63): SENTRY - mid-range aimed shooter (wave 11+, never boss waves).
    // Holds a preferred orbit band around the ship, aims a turn-limited barrel,
    // CHARGES (0.8 s telegraph, charge node ramps - the RM-safe cue) and BURSTS 3
    // aimed bolts (middle dead-aimed). 3 hits. The SQUAD slot: deliberate,
    // read-and-dodge - unlike the popcorn WASP or the drifting POD.
    firstWave: 11,      // W11: stage 3 "Core Gate" debut (boss waves 5/10/15 excluded)
    perWave: 2,
    maxConcurrent: 2,   // render pool 4 = cap + 2
    palette: {
      body: { color: 0x8a8f7a },   // warm sage (rendered p50 137 sky / 132 floor at gain 2.0)
      base: { color: 0x3a3f34 },   // dark sage spar
      accent: 0xff9a3d,            // charge-node glow (payload-amber family)
    },
    renderLumaGain: 4.05, // I480 gain pattern; I511/ST-477 re-ladder: the I509 v2 GLB bake renders p50 93.9 sky (was 150.5 legacy - the spec bake-driven -10 assumption overshot, value bands went dark); 2.0 -> 2.98 (x1.491) lands the ~140 olive rung (hue 41 unchanged)
    radius: 1.1,
    hp: 3,
    enterSpeed: 2.6,     // u/s: rim -> hold band
    prefRMin: 9.0,       // preferred orbit band around the ship
    prefRMax: 13.0,
    rangeKeep: 0.5,      // u: band tolerance before re-approach
    strafeOmega: 0.5,    // rad/s: hold strafe
    aimTurn: 2.2,        // rad/s: barrel slew limit
    holdMin: 1.2,        // s: hold duration band (rng)
    holdMax: 2.2,
    fireMin: 3.5,        // s: cooldown between bursts (rng)
    fireMax: 4.5,
    telegraph: 0.8,      // s: charge time (the telegraph floor - F3)
    burstCount: 3,       // bolts per burst
    burstGap: 0.18,      // s between bolts
    boltSpeed: 9.0,      // u/s (= enemyBullets.speed - the normal bolt speed)
    boltSpread: 0.10,    // rad: side-bolt spread (middle bolt dead-aimed)
    rimDist: 15,         // spawn: rim point at least this far from the ship
    score: 350,          // kill reward (300 hunter < 350 < 400 warden)
    maxAge: 30,          // s: self-destruct (seeker maxAge precedent)
  },
  wasp: {  // ST-448 (E63): WASP - popcorn dasher (wave 12+). Spawns as a V-pack of 3 at
    // the rim; each corkscrews at the ship (1.0-1.2 s anticipation - the F2 floor)
    // then DASHES straight at the ship's position as predicted at dash start
    // (15.5 u/s = 1.107x the ship's 14 - under the 1.15x F2 cap; 7.75 u dash <
    // 21 u ship evasion over 1.5 s). One shot (+100). The SWARM slot: pressure.
    firstWave: 12,      // W12: after the SENTRY teach (boss waves excluded)
    perWave: 3,         // a V-pack of 3
    maxConcurrent: 6,   // cap EXCLUDES split-children (render pool 10 = 6 + 4 headroom)
    palette: {
      body: { color: 0xb9c34d },   // chartreuse (rendered p50 176 sky / 171 floor at gain 2.0)
      wing: { color: 0x5a6128 },   // dark olive wing plate
      accent: 0xff4a2a,            // nose glow (threat-red dash cue)
    },
    renderLumaGain: 4.0, // I480 gain pattern; I511/ST-477 re-ladder: the I509 v2 GLB bake renders p50 132.3 sky (was 177.3 legacy); 2.0 -> 2.65 (x1.323) restores the ~175 chartreuse rung (hue 49 unchanged)
    radius: 0.45,
    hp: 1,
    score: 100,
    corkscrewDurMin: 1.0,  // s: anticipation band (F2 floor - never dashes early)
    corkscrewDurMax: 1.2,
    corkscrewSpeed: 5.5,   // u/s: spiral approach
    corkscrewOmega: 6.0,   // rad/s: heading oscillation frequency
    dashSpeed: 15.5,       // u/s: 1.107x ship maxSpeed (14) - under the 1.15x cap, < 16
    dashDur: 0.5,          // s: straight dash length
    packSpread: 0.22,      // rad: V-pack bearing offset per slot
    rimDist: 15,
    maxAge: 30,
  },
  pod: {  // ST-448 (E63): POD - drifting splitter (wave 13+). PROCEDURAL (Vortex
    // precedent - its children ARE the WASP unit). Drifts inward on a closed-form
    // cosine wobble (no ship knowledge, no RNG in step()). 4 hits; a lethal hit
    // splits into 2 WASP corkscrews (game.js drives the split exactly once).
    firstWave: 13,      // W13: debut; W14 is the combine wave (boss waves excluded)
    perWave: 1,
    maxConcurrent: 2,   // render pool 4 = cap + 2
    palette: {
      body: { color: 0x5f8f86 },  // teal-green (rendered p50 127 sky / 122 floor - stable)
      seam: { color: 0x2a4a45 },  // dark seam band (the split line)
      core: 0xff9a3d,             // seam core glow (payload-amber, static)
    },
    renderLumaGain: 2.0,
    radius: 1.2,
    hp: 4,
    score: 300,          // kill reward (250 stinger < 300 = hunter; 300 < 350 sentry)
    driftSpeed: 2.2,     // u/s: inward drift
    driftWobble: 0.4,    // u/s: wobble amplitude (x0.4 under reduced motion)
    seamGlow: 0.55,      // static core glow intensity (<= 1.0 - RM-safe)
    splitCount: 2,       // WASP corkscrews on a lethal hit
    rimDist: 15,
    rmAmpScale: 0.4,     // reduced-motion wobble scale (flyer rmAmpScale precedent)
    maxAge: 30,
  },

  phantom: {  // ST-484 (E69): PHANTOM - flank-ambush cloaker (wave 13+).
    // enter 2.0 s (invisible; I524/ST-490: was 1.2) -> orbit 3.5 / cloak 1.2 / drift 1.0 / strike 2.5
    // (8.2 s cycle, no RNG in step()). Targetable only while opacity > 0.5;
    // contact always applies. 2 hits (+250, stinger rung).
    firstWave: 13,
    perWave: 1,
    maxConcurrent: 2,
    palette: {
      body: { color: 0x40c055 },  // cloaker green (I519 FROZEN WITH MEASUREMENT: p50 98.67 sky / 105.26 floor, hue 127.1/129.2; ladder rung 6 of 12; E57 rule-1 AND test FAIL vs all 9 frozen pairs on both backdrops)
      pod: { color: 0x1d5c3f },   // dark hull pod (I519 FROZEN)
      accent: 0x7dffc8,           // cloak-edge accent (I519 FROZEN)
    },
    renderLumaGain: 2.0,          // I519 FROZEN WITH MEASUREMENT (audit .evidence/I519/luma_i519.json)
    radius: 0.5,
    hp: 2,
    score: 250,          // kill reward (250 = stinger rung; 250 < 300 hunter)
    enterSpeed: 12,      // u/s invisible flank-in
    orbitSpeed: 6.5,     // u/s tangential orbit speed
    orbitR: 15,          // u: flank ring around the ship (I521/ST-487: 11 -> 15; kiter median TTK 1.4s -> 1.4667s, near-inert on harness seeds 62100+i; scan predicted 2.82 in its own context - see spec Appendix A)
    cloakOpacity: 0.12,  // cloak floor (targetable only above targetOpacity)
    targetOpacity: 0.5,  // opacity line above which bullets connect
    boltSpeed: 15,       // u/s: strike bolt (< 16, <= 1.15x ship F2 cap)
    boltSpread: 0.16,    // rad: burst bolt offset per step
    burstCount: 3,
    burstGap: 0.3,       // s between burst bolts
    uncloakDur: 0.5,     // s: strike uncloak ramp
    chargeDur: 0.35,     // s: charge cue before the burst
    enterDur: 2.0,       // s: invisible entry (I524/ST-490 E70: 1.2 -> 2.0, Option B primary; R1 TTK residual WITH measurement)
    orbitDur: 3.5,
    cloakDur: 1.2,
    driftDur: 1.0,
    strikeDur: 2.5,
    rimDist: 15,
    maxAge: 45,
  },
  hauler: {  // ST-484 (E69): HAULER - slow ore truck (spec wave 15+; 15 is a boss
    // wave (boss.everyWave 5) so the standard gate makes the effective debut
    // wave 16 - ST-487 adjudicates). Closed-form plod 3.5 u/s + 1.2 Hz wobble,
    // rim ping-pong, a mine drop every 4.0 s (0.4 s telegraph), never shoots.
    // 12 hits (+400, flyer rung). No RNG in step().
    firstWave: 16,      // I521/ST-487: spec said 15 but 15 is a boss wave (never spawns) - pinned to effective debut 16
    perWave: 1,
    maxConcurrent: 1,
    palette: {
      body: { color: 0x975a2d },  // ore-bronze (I519 FROZEN WITH MEASUREMENT: p50 53.53 sky / 48.97 floor, hue 18.8; ladder rung 2 of 12; MUST dluma > 10 vs hunter 116.11/13.5 passes (62.6 sky); lands below preferred band 95-105 per big/slow = dark)
      sponson: 0x4a2c17,          // dark sponsons (I519 FROZEN)
      hatch: 0xffb45e,            // hatch amber (I519 FROZEN)
    },
    renderLumaGain: 1.6,          // I519 FROZEN WITH MEASUREMENT (audit .evidence/I519/luma_i519.json)
    radius: 1.1,
    hp: 12,
    score: 400,          // kill reward (400 = flyer rung; 400 < 600 splicer)
    speed: 3.5,          // u/s plod
    enterSpeed: 8,       // u/s entry home-in
    enterDur: 2.0,       // s: entry (or earlier on target arrival)
    forwardOffMin: 2,    // u: frozen target ahead of the ship (min)
    forwardOffMax: 5,    // u (max)
    lateralOffMin: 4,    // u: to one side (min)
    lateralOffMax: 8,    // u (max)
    mineEvery: 4.0,      // s: mine drop cadence
    dropTelegraph: 0.4,  // s: telegraph before each drop
    wobbleAmp: 0.5,      // u: plod wobble amplitude
    wobbleFreq: 1.2,     // Hz: plod wobble frequency
    rimDist: 15,
    maxAge: 60,
  },
  bulwark: {  // ST-484 (E69): BULWARK - shield enforcer (wave 17+). Hovers on a
    // 8-10 u ring, yaw 0.5 rad/s; frontal arc (+/-50 deg) negates bullets -
    // 6 negations -> 1.5 s stun; one slow bolt every 6.0 s (0.6 s charge,
    // no dir - game.js re-aims). Stun does not pause the cadence. 18 hits
    // (+500). No RNG in step().
    firstWave: 17,
    perWave: 1,
    maxConcurrent: 1,
    palette: {
      body: { color: 0xaa3c96 },  // shield-magenta (I519 FROZEN WITH MEASUREMENT: p50 25.84 sky / 29.27 floor, hue 330.4/328.0; ladder rung 1 of 12; MUST |dluma| 68.4 > 10 vs flyer 94.22 passes; dhue 71.3 > 40 vs boss; lands below target band 110-125 - all MUST constraints satisfied, no ladder collision)
      spine: 0x4a1a3d,            // dark spine (I519 FROZEN)
      core: 0xff7de8,             // shield-core accent (I519 FROZEN)
    },
    renderLumaGain: 1.4,          // I519 FROZEN WITH MEASUREMENT (audit .evidence/I519/luma_i519.json)
    radius: 1.2,
    hp: 18,
    score: 500,          // kill reward (400 warden < 500 < 600 splicer)
    yawRate: 0.5,        // rad/s: heading slew toward the ship
    shieldArc: 0.8727,   // rad: +/- 50 deg frontal negation arc
    shieldHitsToStun: 6, // negations until the shield overloads
    shieldStunDur: 1.5,  // s
    boltEvery: 6.0,      // s: bolt cadence
    boltTelegraph: 0.6,  // s: charge cue
    boltSpeed: 10,       // u/s slow bolt (< 16)
    enterSpeed: 6,       // u/s entry
    holdRMin: 8,         // u: hover ring (min)
    holdRMax: 10,        // u (max)
    strafeOmega: 0.15,   // rad/s: ring strafe
    enterDur: 1.5,       // s: entry (or earlier at the ring)
    rimDist: 15,
    maxAge: 60,
  },

  sweeper: {  // ST-518 (E75): SWEEPER - arc triangle (wave 18+). Rim-spawned, homes to a
    // 12-u hover ring, then sweeps its 120-degree arc at 0.9 rad/s firing a FAN of
    // 4 bolts every 0.6 s (fanSubArc 0.4, centered on the current facing); 0.7 s
    // reaim between arcs. 3 hits (+225). No RNG in step().
    firstWave: 18,
    perWave: 1,
    maxConcurrent: 2,
    palette: {
      body: { color: 0x434a72 },  // I552 FROZEN WITH MEASUREMENT: rendered mean hue 238.2 (spec 4.1 base 0x2e4a72; tuned R 46 -> 67 across 3 audit passes)  // dark cobalt steel (I552: cobalt-ice, p50 ~82 / hue 240 slot [236.2,243.9])
      greeble: 0x1c2c44,          // darker deck greebles
      arc: 0x8fd0ff,              // ice-cobalt emitter glow (the arc IS the attack read)
    },
    renderLumaGain: 5.5,          // I552 FROZEN WITH MEASUREMENT (audit .evidence/I552/luma_i552p3.json): sky p50 80.59 hue 238.2 (band 82+-8 / [236.2,243.9]); E57 vs boss dluma 12.19 > 10 (dhue 20.9)
    radius: 0.9,
    hp: 3,
    score: 225,          // kill reward (200 drone < 225 < 250 stinger)
    speed: 3.2,          // u/s home-in
    hoverDist: 12,       // u: hover ring around the ship
    arcSpan: 2.094,      // rad: ~120 deg sweep arc
    sweepSpeed: 0.9,     // rad/s facing slew
    cadence: 0.6,        // s: fan cadence
    fanBolts: 4,         // bolts per fan
    fanSubArc: 0.4,      // rad: fan spread
    boltSpeed: 8,        // u/s fan bolts (< 16; <= 1.15x ship 14 = 16.1)
    enterDur: 0.6,       // s: materialize window
    reaimDur: 0.7,       // s: no-fire re-acquire
    rimDist: 15,
    maxAge: 45,
  },
  beacon: {  // ST-518 (E75): BEACON - signal island (wave 19+). Mid-arena spawn
    // 6-10 u from the ship, stationary: enter (1.0 s) -> idle (0.8 s) -> charge
    // (1.5 s brightening telegraph - the lamp IS the warning) -> release (2
    // drones via the drone field; a full drone field drops silently - the
    // beacon never hard-blocks) -> idle; after 3 releases it is spent.
    // 8 hits (+750, new top non-boss rung). No RNG in step().
    firstWave: 19,
    perWave: 1,
    maxConcurrent: 1,
    palette: {
      body: { color: 0x4a4466 },  // I552 FROZEN WITH MEASUREMENT: rendered mean hue 303.6 (spec 4.1 base 0x4a4452; tuned B 82 -> 102)  // dark gunmetal-plum (I552: orchid-violet, p50 ~45 / hue 300 slot [274.3,315.2])
      base: 0x332e3a,             // square pedestal
      lamp: 0xd07aff,             // orchid signal lamp (the only emissive element)
    },
    renderLumaGain: 2.5,          // I552 FROZEN WITH MEASUREMENT (audit .evidence/I552/luma_i552p3.json): sky p50 49.2 hue 303.6 (band 45+-8 / [274.3,315.2]); est 2.5 confirmed unchanged (p50 in-band at pass 1)
    radius: 1.4,
    hp: 8,
    score: 750,          // kill reward (600 gunship < 750 < 1000 monolith - new top non-boss rung)
    speed: 0,            // stationary
    spawnOffMin: 6,      // u: mid-arena spawn offset from the ship (min)
    spawnOffMax: 10,     // u (max)
    idleTime: 0.8,       // s: idle tick
    chargeTime: 1.5,     // s: brightening telegraph
    escortCount: 2,      // drones per release
    releaseCap: 3,       // releases before the beacon is spent
    enterDur: 1.0,       // s: materialize + callout
    maxAge: 40,
  },

  batter: {  // ST-665 (E115 P1): BATTER - artillery kiter (wave 20+; W20 is a boss wave
    // so the effective debut is W21). Arena-rim spawn -> fly in to a strafe band 17-22 u
    // from the ship (the slot tracks the ship): hover (circle at strafeOmega; back off
    // at <= 15 u at backoffSpeed 4.0 u/s - catchable vs the ship's 14 u/s; re-approach
    // from >= 24 u) -> every boltEvery 2.8 s charge (1.1 s telegraph - the barrel IS
    // the warning) -> ONE heavy aimed bolt (7.0 u/s, r 0.45). 8 hits (+450). Contact
    // costs a life. No RNG in step().
    firstWave: 20,
    perWave: 1,
    maxConcurrent: 1,
    palette: {
      body: { color: 0xe280a8 },  // I713 FROZEN WITH MEASUREMENT: rose (artillery family) - the I713 ladder audit fixed the gain below
      barrel: 0x5c3346,           // dark-rose barrel base
      telegraph: 0xff3b30,        // charge glow (the barrel brightens red)
    },
    renderLumaGain: 2.6,          // I713 FROZEN WITH MEASUREMENT (ladder audit .evidence/I713/luma_i713g4.json, sky backdrop, full fleet re-measured on the post-I695 tree): rose 0xe280a8 rendered p50 178.25 / hue 348.8 - clears wasp 163.36 by dluma 14.89 >= 13 (pre-registered margin) and passes the E57 rule-1 AND test vs all 15 fleet targets (worst = wasp dluma 14.89 / dhue 60.1, clean on both axes; next-closest drone dluma 26.29; hue-adjacent sentry/gunship/beacon all dluma >= 121). Gain ladder (sub-linear, ACES): 1.4->150.39 / 1.65->158.59 / 2.2->170.46 / 2.5->176.24 / 2.6->178.25; the low side is hunter-adjacent (at 1.4: dluma 10.17 / dhue 24.1 - one luma step from an AND collision) so the high side (above wasp) is the only rung with the >= 13 margin
    radius: 1.3,
    hp: 8,
    score: 450,          // kill reward (400 warden/flyer/hauler < 450 < 600 gunship)
    bandMin: 17,         // u: strafe band home radius (from the ship)
    bandMax: 22,         // u
    backoffSpeed: 4.0,   // u/s: back off when the ship closes under 15 u (catchable vs 14 u/s)
    reapproachBeyond: 24, // u: re-approach when the ship is beyond this
    enterDur: 1.0,       // s: materialize (render)
    enterSpeed: 6,       // u/s: fly-in speed
    chargeTime: 1.1,     // s: telegraph before each shot
    boltEvery: 2.8,      // s: shot cadence
    boltSpeed: 7.0,      // u/s: heavy bolt
    boltRadius: 0.45,    // u: heavy bolt radius
    strafeOmega: 0.35,   // rad/s: hover circle rate
    yawRate: 0.9,        // rad/s: yaw slew toward the ship
    maxAge: 40,
  },

  aegis: {  // ST-666 (E115): AEGIS - shield escort (wave 22+; W22 % boss.everyWave 5 = 2, valid debut).
    // Guard = nearest living non-boss enemy as ESCORT; none alive -> spawn skipped BEFORE any rng draw.
    // Orbit 2.5-3.5 u at 3.0 u/s. 60-deg negation arc THROUGH the escort (far-side cone); 8 negations
    // -> 1.8 s stun + one slow bolt. Escort dies -> panic flee -> 4 s self-destruct (no damage). 3 hits (+350).
    // No RNG in step().
    firstWave: 22,
    perWave: 1,
    maxConcurrent: 1,
    palette: { body: { color: 0x66a8bc }, dark: 0x2c4a55, shield: 0x8fd8e8, telegraph: 0xff3b30 },
    renderLumaGain: 1.5,          // I714 FROZEN WITH MEASUREMENT (ladder audit .evidence/I714/luma_g1.json, full 17-target fleet re-measured on the post-I713 tree, SwiftShader): ice-cyan 0x66a8bc rendered sky p50 155.64 / hue 186.4 - E57 rule-1 AND test clean vs every fleet target (worst = warden dluma 18.52 / dhue 14.9, clean on both axes, >= 13 pre-registered margin; next-closest drone dluma 39.98 (dhue 4.1) + stinger dluma 35.25 (dhue 35.7); wasp/hunter/batter hue-adjacent >= 90). Single-point freeze: the placeholder rung passes as measured, no extrapolation
    radius: 0.9,
    hp: 3,
    score: 350,          // kill reward (300 < 350 < 400 warden)
    orbitMin: 2.5,       // u: orbit band min (from the escort)
    orbitMax: 3.5,       // u
    orbitSpeed: 3.0,     // u/s: orbit rate
    arcHalf: 0.5236,     // rad: negation arc half-angle (60-deg arc)
    negationsToStun: 8,  // negations before the overload
    stunDur: 1.8,        // s: stun (position frozen)
    stunBoltSpeed: 5.0,  // u/s: the overload bolt
    stunBoltRadius: 0.3, // u
    fleeDur: 4.0,        // s: panic flee before self-destruct
    fleeSpeed: 4.0,      // u/s
    enterDur: 1.0,       // s: materialize (render)
    yawRate: 1.2,        // rad/s: yaw slew toward the escort
    maxAge: 45,
  },

  pulse: {  // ST-667 (E115): PULSE - disruptor (wave 24+; W24 % boss.everyWave 5 = 4, a valid non-boss debut).
    // Drift in at 1.2 u/s -> anchor at 5 u from centre. 1.4 s telegraph -> ring 10 u/s out to 14 u;
    // a ring crossing the ship slows it (accel x0.55 for 1.3 s, NO damage - one ship state).
    // Cooldown 4.5 s, at most ONE ring in flight (field-level: a second pulse telegraph HOLDS
    // while any ring expands). 2 hits (+250). No RNG in step().
    firstWave: 24,
    perWave: 1,
    maxConcurrent: 2,
    palette: { body: { color: 0x99a03c }, dark: 0x3d4020, telegraph: 0xff3b30 },
    renderLumaGain: 1.75,          // I715 FROZEN WITH MEASUREMENT (ladder audit .evidence/I715/luma_g1.json, full 18-target fleet re-measured on the post-I714 tree, SwiftShader): olive 0x99a03c rendered sky p50 151.35 / hue 51.6 - PALETTE GATE passed on the luma axis (p50 151.35 in [150,158]; hue axis 51.6 < 81, not the pass axis) + E57 rule-1 AND test clean vs every fleet target (closest luma = aegis dluma 4.29 / dhue 134.8 - clean on hue; closest hue = wasp dluma 12.01 / dhue 2.7 - clean on luma, 2.01 over the <= 10 threshold; hunter dluma 11.05 / dhue 38.7 - clean on luma; warden dluma 14.16 / dhue 120). Single-point freeze: the placeholder rung passes as measured, no extrapolation (the I712-rejected 0x8a8f3a sat in the sentry AND-collision corner; 0x99a03c confirmed in-game)
    radius: 0.8,
    hp: 2,
    score: 250,
    driftSpeed: 1.2,
    spawnMin: 14,
    spawnMax: 18,
    anchorR: 5,
    telegraphDur: 1.4,
    ringSpeed: 10,
    ringMax: 14,
    cooldown: 4.5,
    slowFactor: 0.55,
    slowDur: 1.3,
    enterDur: 1.0,
    maxAge: 45,
  },
  wreck: {  // ST-689 (E119): WRECK - drifting station wreck (wave 16+; W16 % boss.everyWave 5 = 1,
    // a valid non-boss debut; endless-only - campaign + replay stay NEUTRAL). One at a time:
    // enters at r 27 on a seeded angle, crosses the arena on a chord (perp offset <= 1.2 u)
    // at 2.3-2.7 u/s, spins 0.1-0.3 rad/s, lateral wobble 1.2 u @ 0.35 rad/s (a fixed
    // constant, NOT an rng draw). Pure path pos(t): no per-frame integration, NO RNG in
    // step. Exits when |pos| > 30. Seeded cooldown 18-30 s between wrecks (drawn at spawn
    // only). Bullets are absorbed silently (no SFX / no kill / no score / no killFeed);
    // no hp - the wreck stays live (incl. through boss waves - documented).
    firstWave: 16,
    maxConcurrent: 1,
    palette: { body: { color: 0x8a6a48 }, dark: 0x2a2420, accent: 0xffb457 }, // band-1 "Debris Sea" ember accent; body = dark-iron-ember placeholder (I737 luma gate confirms in-game)
    renderLumaGain: 0.57, // I737 FROZEN WITH MEASUREMENT (luma audit .evidence/I737/luma_g3.json, 19-target fleet re-measured on the I737 tree, SwiftShader): body 0x8a6a48 (dark-iron ember) at gain 0.57 rendered sky p50 43.38 / hue 6.0 + floor p50 42.11 / hue 20.9 - E57 rule-1 AND test CLEAN vs all 18 fleet targets on BOTH axes: closest hue-locked pairs are sky gunship dluma 12.28 / dhue 21.3 (2.28 over the <= 10 threshold; precedent I715 2.01) + sky beacon dluma 11.90 / dhue 35.8 (1.90 over) + floor hauler dluma 12.65 / dhue 4.2 (2.65 over); remaining near-luma pairs are hue-protected (sky bulwark 7.16 / dhue 70.2, floor ship 0.57 / 177.3, floor beacon 2.52 / 90.2, floor bulwark 1.32 / 53.4). Placeholder 1.0 REJECTED WITH MEASUREMENT (sky gunship dluma 0.65 / dhue 26.2 + floor hauler 2.82 / 5.7 - double AND-collision); 0.75 probe rejected (gunship 7.36 / 23.8 + hauler 8.17 / 4.9 still colliding). Dark band consistent with the passed bulwark sky p50 36.22 / beacon 31.48 rungs (band-1 'Debris Sea' dark-iron identity)
    radius: 3.2,
    entryR: 27,
    chordOffset: 1.2,
    speedMin: 2.3,
    speedMax: 2.7,
    spinMin: 0.1,
    spinMax: 0.3,
    wobble: 1.2,
    wobbleFreq: 0.35,
    exitR: 30,
    cooldownMin: 18,
    cooldownMax: 30,
  },

  station: {  // ST-706 (E122, I754): RUINED STATION - drifting/rotating band-1 SCENERY (w20+, endless-only).
    // Pure scenery: render-only, NO collision (the wreck owns the obstacle role), no hp, no SFX,
    // no strings. A single GLB (assets/station.glb) sits just beyond the floor-disc edge (radius
    // 40 > arena.radius 26) in the lower hemisphere, slow-spinning around its own Y; hidden at
    // MENU / PAUSED / campaign / replay and below bandFirstWave via the per-frame gate (main.js).
    // No procedural fallback (scenery, not a sim pool): GLB load-fail = nothing drawn.
    // SOURCE: "Low Poly Space Station" by vinish.dev, CC BY 4.0 -
    //   https://vinish.dev/free-3d-models/low-poly-space (adapted to 6 flat VR_Station_* parts;
    //   I609 EXT_meshopt_compressed). Kenney "Space Station Kit" (CC0) REJECTED WITH
    //   MEASUREMENT (97 modular interior/exterior parts, all colormap-textured, no complete station).
    bandFirstWave: 20,
    radius: 40,
    y: -8.5,
    spin: 0.02,  // RM-frozen slow spin rad/s (reduced-motion static)
    renderLumaGain: 0.85, // I754 FROZEN WITH MEASUREMENT (luma754 audit .evidence/I754/luma_g2.json, 38 fleet targets x sky/floor [19 ships+wreck x2]; composite + ember Window register [sky p50 188.23 hue 32.6 / floor p50 192.02 hue 38.9] E57 rule-1 AND-test 0 collisions at every sweep gain -> 0.85 = highest clean, wreck I737 precedent)
    palette: { body: 0x8a6a48, dark: 0x2a2420, accent: 0xffb457 }, // band-1 "Debris Sea" ember accent
    partColors: {
      Hull: 0x8a6a48,     // rust-iron body
      Panel: 0x6b5138,    // muted iron paneling
      Struct: 0x2a2420,   // dark iron frame
      Port: 0xffb457,     // ember accent (engine port)
      Solar: 0x201a14,    // dark warm (solar wing)
      Window: 0xffb457,   // ember glow (emissive in the renderer)
    },
  },

  planet: {  // ST-710 (E123, I758): DISTANT PLANET - band-2 "The Hollow" SCENERY (w28+, endless-only).
    // Pure scenery: render-only, NO collision, no hp, no SFX, no strings. A single GLB (assets/planet.glb,
    // 3 flat VR_Planet_* parts: Body 320 / Ring 672 / Moon 80 = 1072 t) sits high in the band-2 cold
    // register (radius 120, y 2), very slow-spinning around its own Y; hidden at MENU / PAUSED / campaign
    // / replay and below bandFirstWave via the per-frame gate (main.js). No procedural fallback:
    // GLB load-fail = nothing drawn.
    // SOURCE: "Low Poly Ringed Planet" by vinish.dev, CC BY 4.0 -
    //   https://vinish.dev/free-3d-models/low-poly-space (adapted to 3 flat VR_Planet_* parts;
    //   I609 EXT_meshopt_compressed). vinish.dev "Planets and Moons" pack REJECTED WITH MEASUREMENT
    //   (36,480-148,480 t / 0.8-3.4 MB each, 1024x512 texture-mapped, over caps + off-style).
    bandFirstWave: 28,
    radius: 120,
    y: 2,
    spin: 0.008,  // RM-frozen very slow spin rad/s (reduced-motion static)
    renderLumaGain: 0.6, // I758 FROZEN WITH MEASUREMENT (luma_g3.json: 0.6 = only clean gain of 0.5-0.9; worst approach composite/sky/beacon dluma 10.84 > 10 / dhue 12.3; moon register hue-separated [stinger dh 18.4-18.9 at dluma 80+]; body/ring darkened 0x2c3244/0x3a4052 -> 0x1f2430/0x2a2f3c for E57 beacon/bulwark luma separation; g0.7+ FAIL dluma 8.77-9.84 vs beacon)
    palette: { body: 0x1f2430, dark: 0x141821, accent: 0xcfd8ff }, // band-2 "The Hollow" cold accent
    partColors: {
      Body: 0x1f2430,   // dark cold-slate gas giant (E57: keep dluma > 10 off beacon/bulwark)
      Ring: 0x2a2f3c,   // faint cold ring (E57: keep dluma > 10 off beacon/bulwark)
      Moon: 0x4a5060,   // faint grey moon
    },
  },

  turbine: {  // ST-715 (E124, I763): WIND TURBINE - band-3 "The Updraft" SCENERY (w40+, endless-only).
    // Pure scenery: render-only, NO collision, no hp, no SFX, no strings. A single GLB (assets/turbine.glb,
    // 3 flat VR_Turbine_* parts: Base 526 / Nacelle 90 / Rotor 420 = 1036 t, root scale 0.45 baked in the GLB,
    // Nacelle child at (0,82,0), Rotor grand-child at (0,0,4.4)) sits in the band-3 green register
    // (radius 110, y 8); the group never rotates - only the Rotor child spins around its local Z (RM-frozen);
    // hidden at MENU / PAUSED / campaign / replay and below bandFirstWave via the per-frame gate (main.js).
    // No procedural fallback: GLB load-fail = nothing drawn.
    // SOURCE: "Three Blade Wind Turbine" by vinish.dev, CC BY 4.0 -
    //   https://vinish.dev/free-3d-models/ (solar-and-wind-power pack; adapted to 3 flat VR_Turbine_* parts:
    //   LED_Red prim dropped, textures dropped, meshopt-simplified; I609 EXT_meshopt_compressed).
    bandFirstWave: 40,
    radius: 110,
    y: 8,
    spin: 0.05,  // Rotor local-Z spin rad/s (RM-frozen; reduced-motion static)
    renderLumaGain: 0.6, // FROZEN WITH MEASUREMENT (luma_g2.json, E57 AND-test vs 21 targets x sky: 0.5/0.6 CLEAN; 0.7/0.8 COLLIDE hunter+pulse [dluma<=7.6 dhue<=13]+pulse; 0.9 wasp+pulse; at 0.6 nearest luma = phantom dluma 1.8 dhue 103 -> clean, all 20 others dluma > 6)
    partColors: {
      Base: 0xc8d4cc,    // ST-750 (V7): weathered green-white tower (band-3 "The Updraft" tint, was 0xdfe3e6)
      Nacelle: 0x9aa89e, // ST-750 (V7): weathered grey-green nacelle (was 0xccd1d6)
      Rotor: 0xd0dcd4,   // ST-750 (V7): weathered green-white blades (was 0xe8ecef)
    },
  },

  waygate: {  // ST-719 (E125, I767): CRYSTAL WAYGATE - band-0 "Nebula Drift" SCENERY (w10-19, endless-only).
    // Pure scenery: render-only, NO collision, no hp, no SFX, no strings. A single GLB (assets/waygate.glb,
    // 3 flat VR_Waygate_* parts: Frame 1,344 / Crystal 432 / Beam 160 = 1,936 t, root scale [3,3,3] baked in
    // the GLB: Frame root carries the ring, Crystal + Beam are children) sits in the band-0 violet register
    // (radius 100, y 6); the group never rotates - only the Frame child spins around its local Y (RM-frozen);
    // hidden at MENU / PAUSED / campaign / replay and outside w10-19 via the TWO-sided per-frame gate (main.js).
    // No procedural fallback: GLB load-fail = nothing drawn.
    // SOURCE: "Crystal Waygate" by vinish.dev, CC BY 4.0 -
    //   https://vinish.dev/free-3d-models/ (adapted to 3 flat VR_Waygate_* parts: Glow_Green prim dropped,
    //   textures dropped, Stone + Stone_Dark merged; I609 EXT_meshopt_compressed).
    bandFirstWave: 10,
    bandLastWave: 19,
    radius: 100,
    y: 6,
    spin: 0.03,  // Frame local-Y spin rad/s (RM-frozen; reduced-motion static)
    renderLumaGain: 0.5,  // I767 FROZEN WITH MEASUREMENT (luma_g1.json: sky p50 57.51 / hue 276.6, floor p50 52.08 / hue 267.1; AND-test [dluma<=10 AND dhue<=40] clean vs all 21 fleet targets - 0.6+ collides boss (sky 6.58/15.2) and sweeper (floor 9.44/26.4))
    partColors: {
      Frame: 0x3a3450,    // dark violet-slate stone ring
      Crystal: 0x8a7dff,  // band-0 accent crystal
      Beam: 0xc9c2ff,     // pale lavender beam
    },
  },

  flyer: {
    // ST-232: FLYER - evasive sine-weave crosser (wave 9+). The game one pure
    // lead-shot skill target: it never homes, never fires, never rams - you must
    // read the weave and shoot where it is going. Two hits to kill.
    firstWave: 9,       // W9: after the W8 drone debut (boss waves are 5/10)
    perWave: 1,
    maxConcurrent: 2,   // render pool 4 (maxConcurrent + 2, stinger pattern)
    palette: { body: { color: 0x7d6878 } }, // I282/ST-267: mauve mid (sRGB luma ~110, below the drone band; the magenta dome carries the hue; GLB COLOR_0 bake multiplies on top)
    renderLumaGain: 1.3, // I511/ST-477 in-game re-audit: the I508 v2 GLB bake renders p50 51.3 sky (was 65.8 legacy); x1.852 lands the ~95 magenta rung (+30 per spec 4.2; hue 327 unchanged)
    radius: 0.9,
    cruiseSpeed: 2.5,   // u/s crossing speed (ship 14 - never a threat, a target)
    weaveAmp: 1.2,      // u: perpendicular weave amplitude (the lead to read)
    weavePeriod: 0.9,   // s: weave period (w = 2*pi/period)
    lifetimeMin: 9.0,   // s: rng window for the exit drift (min)
    lifetimeMax: 12.0,  // s (max) - then it drifts out, no score
    hitsToKill: 2,      // high-value target: two hits (dome flashes on the first)
    rimDist: 15,        // spawn: rim point at least this far from the ship (stinger pattern)
    crossLatMax: 0.6,   // rad: max random deviation of the inward heading
    rmAmpScale: 0.4,    // reduced-motion: weave amplitude x0.4 (motion kept - identity)
    score: 400          // kill reward (stinger 250 < flyer 400 = warden 400 rung)
  },
  enemyBullets: {     // ST-056: enemy bolts - separate pool, always slower than the ship
    maxConcurrent: 24,
    radius: 0.22,
    life: 3.0,        // self-destructs after this many seconds
    speed: 9,         // boss bolt u/s (ship maxSpeed is 14 - dodgeable)
    mineSpeed: 8      // mine bolt u/s (a touch softer)
  },

  vortex: {
    // ST-059: gravity vortex - a pulsing pull field that appears mid-arena from
    // wave 8: telegraphs, then bends rocks and ship toward its center for a few
    // seconds. Pressure hazard, not a damage source; always dodgeable.
    firstWave: 8,       // the base loop (mines at 5, boss at 5) is learned first
    intervalMin: 12,    // seconds between vortices (seeded roll, min)
    intervalMax: 20,    // seeded roll, max
    telegraph: 1.0,     // warning phase before the pull engages
    duration: 4.5,      // seconds the pull field stays active
    radius: 11,         // pull radius (the full disk always fits the arena)
    pullRocks: 1.6,     // u/s^2 on rocks inside (no rock damping: bounded by the 4.5s phase)
    pullShip: 2.4,      // u/s^2 on the ship (~9% of ship.accel 26 - always counterable)
    minDistFromShip: 6  // telegraph keeps the disk center at least this far from the ship
  },

  rift: {
    // ST-690: gravitational rift - a repulsion zone from wave 20 (the Debris Sea
    // band): telegraphs (the ring grows + color-shifts), then pushes rocks and
    // ship OUTWARD from its center for a few seconds. The counter-verb to the
    // ST-059 vortex (w8 pull IN). Pressure hazard, not a damage source.
    firstWave: 20,      // the Debris Sea band, above the wreck debut (w16)
    intervalMin: 14,    // seconds between rifts (seeded roll, min)
    intervalMax: 22,    // seeded roll, max
    telegraph: 1.2,     // warning phase (ring grows + color-shifts) before the push engages
    duration: 6.0,      // seconds the push field stays active
    radius: 9,          // push radius (tighter than the vortex 11 - the rift pushes OUT)
    pushRocks: 0.8,     // u/s^2 on rocks inside (no rock damping: bounded by the 6.0s phase)
    pushShip: 3.2,      // u/s^2 on the ship (~12% of ship.accel 26 - always counterable)
    minDistFromShip: 5  // telegraph keeps the disk center at least this far from the ship
  },

  storm: {
    // ST-705: energy storm - a periodic DAMAGE strike from wave 24 (deep void):
    // telegraphs a point on the floor (cold register), then strikes a small disc
    // there - one ship hit if you are under it. The counter-hazard to the ST-059
    // vortex (pull IN) and ST-690 rift (push OUT): a damage source, not a force,
    // always dodgeable (the strike center stays minDistFromShip away when it
    // telegraphs). No rocks are moved.
    firstWave: 24,      // deep-void band; 24 % boss.everyWave(5) = 4 -> non-boss debut
    intervalMin: 12,    // seconds between storms (seeded roll, min)
    intervalMax: 20,    // seeded roll, max
    telegraph: 1.3,     // warning phase (ring grows, cold) before the strike
    strikeDur: 0.5,     // seconds the strike is live (one hit window)
    radius: 2.4,        // strike radius (tight, dodgeable)
    minDistFromShip: 8  // telegraph keeps the strike center at least this far from the ship
  },

  gate: {
    // ST-711 (E123): DEBRIS GATE - the band-2 'The Hollow' static-gap DAMAGE
    // ring (w28+): a debris ring rises at the arena center leaving ONE gap.
    // 2.0 s ghost telegraph (no collision) -> 18-30 s solid (one ship hit per
    // gate instance, knock FROM the hit collider center) -> 1.0 s fade (no
    // collision) -> idle + seeded 25-40 s rearm. 26 deterministic colliders
    // (r 1.6 on the r-14 ring, just-overlapping: 2*1.6*0.95/14 = 0.21714 rad
    // step, n = ceil((2PI-0.8)/0.21714) = 26), gap chord 2*14*sin(0.4) = 11.0 u.
    // Endless-only: campaign + replay stay NEUTRAL. Rocks pass through
    // (documented); bullets are consumed silently (no score, wreck pattern).
    // Render: procedural 8-seg torus-chunk pillars (documented asset-store
    // fallback - no store pillar fit, I759 recon) + ghost arc + gap brackets.
    firstWave: 28,      // The Hollow band; 28 % boss.everyWave(5) = 3 -> non-boss debut
    intervalMin: 25,    // seconds between gates (seeded roll, min)
    intervalMax: 40,    // seeded roll, max
    telegraph: 2.0,     // ghost-arc warning phase (no collision)
    lifetimeMin: 18,    // solid phase, seeded roll (min)
    lifetimeMax: 30,    // solid phase, seeded roll (max)
    ringRadius: 14,     // ring radius (arena center)
    gapHalf: 0.4,       // gap half-angle (rad); full gap arc 0.8 rad, chord 11.0 u
    colliderR: 1.6,     // solid-segment collider radius (u)
    stepFactor: 0.95,   // collider angular step = 2*colliderR*stepFactor/ringRadius (slight overlap)
    maxConcurrent: 1,   // one gate at a time (spec key; the field is a single instance)
    color: 0x3a3f55,    // cold iron register (band-2); rendered-luma gated below
    renderLumaGain: 0.3,  // I759 FROZEN WITH MEASUREMENT (luma_audit759.mjs g3: 12-gain sweep 0.3..2.5 x 19 fleet targets x sky+floor backdrops, SwiftShader, luma_g3.json): NO clean candidate at any gain - the beacon collision is unavoidable under the E57 AND rule (dluma<=10 AND dhue<=40): spec color 0x3a3f55 hue ~229deg sits within 7deg of the beacon hue (dhue 2.2-6.9 across the whole sweep - hue axis frozen by the spec color) and the pillar rendered sky p50 21.64-24.77 is pinned by scene lighting vs beacon sky p50 31.48 across the whole gain range (sky dluma stuck 6.71-9.84, never >10). MIN-SEVERITY pick g0.3: single collision beacon/sky dl 9.84 (0.16 from the 10 clean line) dh 6.9; floor CLEAN (pillar 14.43 vs beacon 44.6, dl 30.2); all 18 other fleet targets clean on both backdrops. Deviation documented WITH MEASUREMENT; spec color 0x3a3f55 untouched
  },
  sweep: {
    // ST-716 (E124): SWEEP - band-3 'The Updraft' rotating blade DAMAGE hazard (w41+).
    // ghost telegraph (no collision) -> the blade sweeps half the arena (arc=PI) at spinRate
    // rad/s (one ship hit if within bladeHalf rad of the blade angle while inside the radius,
    // knock FROM the blade anchor) -> 1.0 s fade (no collision) -> idle + seeded 20-34 s
    // rearm. Endless-only: campaign + replay stay NEUTRAL. Rocks pass through (a hazard, not
    // a rock field); bullets are consumed silently (no score, wreck/gate pattern).
    // Render: procedural thin sector (ONE draw call) - documented asset-store fallback (no store
    // blade fit the angular-sector geometry; I764 recon, I759 gate precedent).
    firstWave: 41,      // The Updraft band; 41 % boss.everyWave(5) = 1 -> non-boss debut
    intervalMin: 20,    // seconds between sweeps (seeded roll, min)
    intervalMax: 34,    // seeded roll, max
    telegraph: 1.6,     // ghost-blade warning phase (no collision)
    spinRate: 1.1,      // rad/s; the blade sweeps arc radians in arc/spinRate s (~2.86 s)
    bladeHalf: 0.5,     // blade band half-width (rad); full band 1.0 rad (~57 deg)
    radius: 14,         // blade reach (arena center; matches the arena ring radius)
    arc: 3.14159,       // radians the blade sweeps per pass (half turn)
    fade: 1.0,          // fade phase length (documented; the core uses a frozen FADE=1.0 const)
    maxConcurrent: 1,   // one sweep at a time (spec key; the field is a single instance)
    color: 0x5cffc8,    // band-3 The Updraft accent (the band's own pre-validated readable accent)
    renderLumaGain: 1.0 // I764 FROZEN WITH MEASUREMENT (SMOKE764 render-luma check, see iteration note)
  },
  shock: {
    // ST-720 (E125): SHOCK - band-3 'The Updraft' expanding-ring DAMAGE hazard (w42+).
    // ghost-ring telegraph at a seeded anchor (no collision) -> the ring expands r0 -> r1
    // over expandDur (~8 u/s); ONE ship hit while |dist(ship, anchor) - r| <= width/2,
    // knock FROM the anchor THROUGH the ship -> 0.8 s fade (no collision) -> idle +
    // seeded 24-40 s rearm. Endless-only: campaign + replay stay NEUTRAL. Rocks pass
    // through (a hazard, not a rock field); bullets are consumed silently (no score,
    // wreck/gate/sweep pattern). Render: procedural vertical ring (ONE mesh) + a ghost
    // anchor marker - documented asset-store fallback (no store VFX fit the anchored
    // expanding-ring geometry; I768 recon, I759/I764 procedural precedent).
    firstWave: 42,      // 42 % boss.everyWave(5) = 2 -> non-boss debut
    intervalMin: 24,    // seconds between shocks (seeded roll, min)
    intervalMax: 40,    // seeded roll, max
    telegraph: 1.5,     // ghost-ring warning phase (no collision)
    r0: 2,              // ring start radius (u)
    r1: 28,             // ring end radius (u; just past the 26 rim)
    expandDur: 3.2,     // seconds to expand r0 -> r1 (~8 u/s)
    width: 1.6,         // hit band width (u); the hit test uses width/2 = 0.8
    color: 0xd8ffe8,    // pale mint register (band-3 family); rendered-luma gated below
    renderLumaGain: 0.6 // I768 FROZEN WITH MEASUREMENT (luma_audit768.mjs g1: 5-gain ladder 0.3/0.45/0.6/0.8/1.0 vs the arena-floor backdrop p50 35.34 - ALL candidates clean [visible + not-blown, 0 clip at every gain]; mid-ladder g0.6 picked for additive-stacking headroom: p50 188.59 / p90 191.23 / maxChan 197 / dlumaVsBg 153.25; I764 waiver: full-fleet AND-test waived, transient hazard + pre-validated band-3 accent family)
  },
  chasm: {
    // ST-724 (E128 P2): CHASM - band-2 'The Hollow' pit-opening DAMAGE hazard (w31+).
    // A seeded anchor within 20 u of center: 1.5 s warning-ring telegraph (no
    // collision) -> the pit opens for 5 s (pit r 3.5; ONE ship hit, knock FROM
    // the anchor THROUGH the ship, 1.8 s invuln via ship.damage) -> 0.8 s close
    // (no collision) -> idle + seeded 18-30 s rearm. Endless-only: campaign +
    // replay stay NEUTRAL. Rocks/enemies pass through (documented); bullets are
    // ABSORBED with no score (wreck/gate/sweep pattern). Render: procedural dark
    // pit disc + glowing ice edge ring (canvas radial gradient, 2 meshes, +0 at
    // rest, +2 while live, band-2 cold ice register 0xcfd8ff family) - documented
    // asset-store fallback (I778 recon: all Blender asset libraries OFF;
    // I759/I764/I768/I773/I774 procedural precedent).
    firstWave: 31,      // The Hollow band; 31 % boss.everyWave(5) = 1 -> non-boss debut (w30 is a boss wave)
    intervalMin: 18,    // seconds between chasms (seeded roll, min)
    intervalMax: 30,    // seeded roll, max
    telegraph: 1.5,     // warning-ring phase (no collision)
    openDur: 5,         // open pit lifetime (s)
    pitRadius: 3.5,     // pit radius (u)
    anchorRadius: 20,   // spawn anchor distance from center (u)
    color: 0xcfd8ff,    // band-2 The Hollow cold ice register (spec pre-validated accent family)
    renderLumaGain: 0.6 // I778 FROZEN WITH MEASUREMENT (luma_audit778.mjs g1: 5-gain ladder 0.3/0.45/0.6/0.8/1.0 on the additive ring vs the arena-floor backdrop p50 37.41 - ALL candidates clean [visible dlumaVsBg 116-180 >= 40 + not-blown p90 154-217 < 245, clipFrac 0 at every gain]; mid-ladder g0.6: p50 193.59 / p90 194.52 / maxChan 211 / dlumaVsBg 156.18 / hue 230.3; I764 waiver: full-fleet AND-test waived, transient additive hazard + pre-validated band-2 cold-ice accent family; pit disc is normal-blend + dark -> zero additive/bloom risk, so the audit isolates the ring)
  },
  ionBank: {
    // ST-723 (E127): ION BANK - band-0 'Nebula Drift' drifting gas-disc hazard (w11+).
    // One at a time, an ionized gas bank drifts across the arena on a seeded chord:
    // entry at r 30 (outside the 26 rim - the bank is its own telegraph, a visible
    // ~1.7-2.2 s approach to rim contact at 1.8-2.4 u/s), disc r 6-9 u, lateral
    // offset <= 3 u. The ship inside is SLOWED (0.6x, the I715 slowFactor/slowUntil
    // seam, refreshed every frame while inside); the FIRST entry into a bank costs
    // ONE ship hit, knock AWAY from the bank center. Endless-only: campaign +
    // replay stay NEUTRAL. Bullets are consumed silently (no score,
    // wreck/gate/sweep/shock pattern); rocks and enemies pass through (documented).
    // Render: procedural soft additive disc (canvas radial gradient, 2 meshes,
    // +2 draw calls while live, 0 at rest) - documented asset-store fallback
    // (no store nebula VFX fit the in-arena additive-disc pipeline; I773 recon).
    firstWave: 11,      // 11 % boss.everyWave(5) = 1 -> non-boss debut (band 0, after the w10 boss + waygate)
    cooldownMin: 20,    // seconds between banks (seeded roll, min)
    cooldownMax: 34,    // seeded roll, max
    speedMin: 1.8,      // chord drift speed (u/s)
    speedMax: 2.4,
    rMin: 6,            // disc radius (u)
    rMax: 9,
    offsetMax: 3,       // max chord lateral offset from center (u, signed)
    slowFactor: 0.6,    // ship accel scale while inside (the I715 seam)
    color: 0xa98aff,    // band-0 violet register, distinct from the waygate crystal 0x8a7dff
    renderLumaGain: 0.6 // I774 FROZEN WITH MEASUREMENT (luma_audit774.mjs g1: 5-gain ladder 0.3/0.45/0.6/0.8/1.0 vs the arena-floor backdrop p50 39.2 - ALL candidates clean [visible + not-blown, 0 clip at every gain]; mid-ladder g0.6 picked for additive-stacking headroom: p50 141.01 / p90 148.94 / maxChan 211 / dlumaVsBg 101.81; I764 waiver: full-fleet AND-test waived, transient additive hazard + band-0 violet accent family)
  },
  debrisTide: {
    // ST-727 (E131): DEBRIS TIDE - band-1 "Debris Sea" (w20-27) signature
    // hazard: weather with teeth. Every 18-26 s (seeded) a thin translucent
    // telegraph band sweeps the floor (1.5 s, no collision), then a LINE of
    // 5 rock_M (gap 3 u, hp 4, r 1.1) crosses on that axis at 9 u/s from
    // outside the rim (r 30) to outside the other side (r 34). Contact = ONE
    // ship hit per surge (invuln-gated; knock THROUGH the rock; rock
    // destroyed). Bullets shatter the rocks (direct hits only; blasts
    // excluded; no score/kill/drop/combo/killfeed). Endless-only: campaign +
    // replay stay NEUTRAL. Render: procedural telegraph band (+1 draw while
    // armed) + 5 rock_M meshes reusing the asteroid geo/material (+5 draws
    // while surging, +0 at rest) - no new GLB, no new SFX.
    firstWave: 20,    // band-1 Debris Sea debut (after the w11 ionBank / w20 batter register settles)
    lastWave: 27,     // band-1 band end (w28+ = band 2 The Hollow)
    idleMin: 18,      // seconds between tides (seeded roll, min)
    idleMax: 26,      // seeded roll, max
    arm: 1.5,         // telegraph duration (s, no collision)
    count: 5,         // rocks per line (frozen)
    gap: 3,           // spacing between rocks (u, frozen)
    speed: 9,         // line crossing speed (u/s, frozen)
    hp: 4,            // rock hit points (bullet dmg 1 -> 4 cannon hits)
    r: 1.1,           // rock collision radius (u; rock_M mesh scaled 1.1/1.3)
    offsetMax: 6,     // max line lateral offset from center (u, signed)
    color: 0xd8a878,  // band-1 Debris Sea warm register
    renderLumaGain: 0.6 // FROZEN WITH MEASUREMENT at I788 (luma_audit788 luma_g1: floor backdrop p50 39.2; @0.6 band dlumaVsBg 71.16 >= 40, p90 121.28 < 245, clipFrac 0, maxChan 155; full ladder 0.3-1.0 clean [42.32..99.29], 0 console errors)
  },
  gravWell: { // ST-728 (E132): GRAVITY WELL - the well tugs (endless-only, band 4 w50+)
    firstWave: 50, intervalMin: 18, intervalMax: 28, telegraph: 1.2, duration: 4.0,
    radius: 12, coreR: 3.0, pullShip: 2.2, anchorMin: 6, anchorMax: 18, minDistFromShip: 10,
    color: 0xff7a8a, renderLumaGain: 0.6 // FROZEN WITH MEASUREMENT at I791 (luma_audit791 luma_g1: Meridian floor backdrop p50 14.22; @0.6 well disk dlumaVsBg 91.56 >= 40, p90 113.42 < 245, clipFrac 0, maxChan 200; full ladder 0.3-1.0 clean [57.52..123.34], 0 console errors)
  },
  spires: { // ST-730 (E134): SHARD SPIRES - the deck rises (endless-only, band 0 w13-19)
    firstWave: 13, lastWave: 19, intervalMin: 14, intervalMax: 22, telegraph: 1.2, duration: 3.5,
    countMin: 3, countMax: 5, spreadR: 2.6, slabR: 0.9, height: 6, anchorMin: 6, anchorMax: 16, minDistFromShip: 8,
    color: 0x2ad4c8, renderLumaGain: 0.6 // FROZEN WITH MEASUREMENT at I796 (luma_audit796 luma_g1: band-0 floor backdrop p50 76.35; @0.6 slab dlumaVsBg 67.65 >= 40, p90 160.11 < 245, clipFrac 0, maxChan 209, hue 176.5; full ladder 0.3->22.93 / 0.45->44.19 / 0.8->89.69 / 1.0->104.53 all clipFrac 0, 0 console errors)
  },
  sky: {
    // ST-726 (E130): SKY EVENTS - ambient sky theatre (endless-only, pure
    // VFX, zero sim / damage / balance). A private seeded sub-RNG (SALT
    // 0x5a5031e0, ctor 0 draws, 4 draws per spawn: type / param1 / param2 /
    // rearm) rolls rare events above the arena: a COMET streaks a high chord
    // (R 40, world-Y 20, a diameter through the center, dur 3.2-4.5 s ->
    // speed 80/dur) or a FLASH blooms low on the horizon (R 36-40, world-Y
    // 6, dur 2.5 s). First event 14-22 s in, rearm 24-44 s. No ship
    // interaction, no bullets, no score, no SFX (CUE_NAMES stays 34);
    // campaign + replay stay NEUTRAL (the endless gate in game.js).
    // Render: Sprite glow head + one open-ended cylinder trail (comet, +2
    // draw calls while live) / one Sprite (flash, +1); +0 at rest.
    firstMin: 14,
    firstMax: 22,
    rearmMin: 24,
    rearmMax: 44,
    cometWeight: 0.5,
    comet: { radius: 40, height: 20, durMin: 3.2, durMax: 4.5, color: 0xcfe4ff },
    flash: { radiusMin: 36, radiusMax: 40, height: 6, dur: 2.5, color: 0xffd9b0 },
    renderLumaGain: 0.6 // I785 FROZEN WITH MEASUREMENT (luma_audit785.mjs 5-gain ladder 0.3/0.45/0.6/0.8/1.0; g0.6: dlumaVsBg 155.6 vs bg p50 7.72, p50 163.32 / p90 195.74 / maxChan 214 / clipFrac 0; all 5 rungs clean [visible + not-blown] - 0.6 kept as the frozen mid-rung; I764 waiver: full-fleet AND-test waived, transient additive sky theatre above the arena)
  },

  combo: {
    window: 4.0,         // seconds to keep a chain alive
    capLow: 15,          // ST-233: W1-2 cap EXACT (onboarding band + demo-pin band; I92: 10->15)
    capHigh: 20,         // ST-233: W3+ mastery band (multiplier reaches 2.9x at cap)
    capHighWave: 3,      // ST-233: first wave that grants capHigh
    step: 0.1,           // multiplier per combo step (1.0x .. 2.4x at capLow / 2.9x at capHigh)
    tierCount: 5        // I111: discrete multiplier tiers for HUD level-up feedback
  },

  nearMiss: {
    // ST-053: graze bonus - a rock skimming past the ship (without a hit) pays a
    // small flat bonus once per approach. It is not a kill: the combo chain
    // is untouched, so weaving rewards score, not the multiplier.
    radius: 2.6,        // graze ring: (center distance - rock radius) below this counts
    points: 15,         // flat bonus per graze
    rearmMult: 1.6,     // rock must exit graze radius x this before it can score again
    spawnImmunity: 0.3  // s after spawn (rim or split) a rock can start a graze approach
  },

  powerup: {
    dropChance: 0.25,   // chance per kill
    dropLife: 20,       // I130: drop lifetime (s) - abandoned drops expire and free the pool (pre-I130: they persisted forever, clogging the pool)
    fadeTime: 2.5,      // I130: visual shrink-out window before expiry (render reads it; no core FX)
    pickupRadius: 1.6,
    maxActiveDrops: 1,
    weights: {          // I130: weighted drop table (replaces the uniform 1/7 roll) - offense common, bomb/overdrive/slowmo rarer
      rapid: 20, spread: 20, shield: 15, magnet: 15, bomb: 10, overdrive: 10, slowmo: 10,
    },
    magnetRadius: 7,
    drift: 1.2,
    magnetAccel: 40,   // I38: pull acceleration (u/s^2) inside the magnet ring
    types: {
      rapid:  { dur: 8, rate: 2 },
      spread: { dur: 8, count: 3, arc: 0.35 },
      shield: { dur: 12 },
      bomb:   { dur: 0, invuln: 1.0 },  // ST-113: brief ship invulnerability on use
      nova: { dur: 0, radius: 6.5, invuln: 0.6 }, // I802/ST-732 (E136 P1): instant radial blast (shatter rocks + clear enemy bolts in radius)
      magnet: { dur: 6 },
      overdrive: { dur: 6, mult: 2 }, // ST-057: 2x score for 6s
      slowmo: { dur: 5, scale: 0.4 }, // ST-115: enemy/bullet time scale while active (ship keeps full speed)
      overcharge: { dur: 8, mult: 2 }, // ST-701 (I749): weapon dmg x2 for 8 s (fireWeapon mult; player shots only)
      drone: { dur: 10, orbitR: 1.6, spin: 1.6, range: 10, interval: 0.5, dmg: 1 }, // ST-702 (I750): orbiting support drone (10 s; fires 1 dmg cannon shots at nearby targets)
      phase: { dur: 5 }, // I803/ST-733 (E136 P2): phase shift - 5 s intangibility (isInvulnerable OR-gate)
      repair: { dur: 0, points: 250 }, // I806/ST-734 (E137 P1): repair - instant heal-or-bonus (one life back if count<max, else flat 250-pt bonus; NOT in TIMED - bomb/nova shape)
      mirror: { dur: 10, bounces: 1 }, // I807/ST-735 (E137 P2): mirror - 10 s timed rim reflection (IN TIMED)
    },
    firstWave: { overcharge: 4, drone: 8, nova: 12, phase: 10, repair: 8, mirror: 15 }, // I802/ST-732: nova gates at w12 (zero-weight pre-gate keeps pre-gate rolls bit-identical)    // ST-701 (I749): wave gate - below it (or no wave arg) the type's weight is 0, so pre-gate tables are bit-identical (I130 zero-weight rule)
    waveWeights: { overcharge: 10, drone: 8, nova: 6, phase: 6, repair: 7, mirror: 6 } // ST-701 (I749): weight active from firstWave[t]; base weights table untouched; I802/ST-732: nova 6
  },

  // ST-073: adaptive quality - a rolling FPS monitor auto-downgrades FX high -> low
   // when the window average stays below thresholdFps for confirmWindows consecutive
   // windows. User FX choice in settings overrides (locks) the automation; the
   // downgrade is console-logged + toasted and is NOT persisted to saved settings.
   adaptive: { windowSec: 2.0, thresholdFps: 45, confirmWindows: 2 },
   fx: {
    shake: 1,                 // master screen-shake scale (0..1)
    shakeDecay: 6,            // shake energy decay (1/s, exponential)
    shakeAmplitude: 0.5,      // max camera jitter (world units) at energy 1
    shakeTable: {            // ST-175: unified screen-shake table (event -> energy 0..1; master/decay/amplitude above scale it)
      hit: 0.5,              // ship hit
      bomb: 1.0,             // bomb blast
      nova: 0.82,            // I802/ST-732: nova blast (under the bomb 1.0)
      mineExplode: 0.4,      // mine detonation
      droneExplode: 0.35,    // seeker drone explosion
      plasmaBlast: 0.3,      // ST-696 (I744): plasma orb detonation (matches waspDeath 0.3, below droneExplode 0.35)
      missileSplash: 0.25, // I777/ST-724 (E128 P1): missile splash (below plasmaBlast 0.3)
      stingerDeath: 0.6,     // ST-229: charger burst (0.5 wardenSpawn < 0.6 < 0.8 wardenDeath)
      flyerDeath: 0.65,     // ST-232: evasive-target kill (0.6 stingerDeath < 0.65 < 0.8 wardenDeath)
      hunterDeath: 0.55,    // ST-418: stalker kill (0.35 drone < 0.55 < 0.6 stinger)
      gunshipDeath: 0.85,   // ST-418: heavy bomber kill (0.8 wardenDeath < 0.85 < 1.0 bossDeath)
      gunshipSpawn: 0.55,   // ST-418: heavy bomber arrival (0.5 wardenSpawn)
      sentryDeath: 0.7,    // ST-448: aimed shooter kill (0.65 flyerDeath < 0.7 < 0.8 wardenDeath)
      waspDeath: 0.3,      // ST-448: dasher kill (below 0.35 droneExplode)
      podDeath: 0.75,      // ST-448: splitter kill (0.7 sentryDeath < 0.75 < 0.8 wardenDeath)
      phantomDeath: 0.35,  // ST-484 (E69): cloaker kill (0.3 waspDeath < 0.35 < 0.4 mineExplode)
      haulerDeath: 0.7,     // ST-484 (E69): truck kill (0.65 flyerDeath < 0.7 < 0.75 podDeath)
      bulwarkDeath: 0.8,    // ST-484 (E69): enforcer kill (0.75 podDeath < 0.8 < 0.85 gunshipDeath)
      sweeperDeath: 0.45,   // ST-518 (E75): arc kill (0.4 mineExplode < 0.45 < 0.55 hunterDeath)
      beaconDeath: 0.9,     // ST-518 (E75): signal kill (0.85 gunshipDeath < 0.9 < 1.0 bossDeath)
      batterDeath: 0.88,    // ST-665 (E115): artillery kill (0.85 gunshipDeath < 0.88 < 0.9 beaconDeath)
      aegisDeath: 0.72,    // ST-666 (E115): escort kill (0.7 bossSpawn < 0.72 < 0.75 podDeath)
      pulseDeath: 0.72,    // ST-667 (E115): disruptor kill (0.7 bossSpawn < 0.72 < 0.75 podDeath)
      bossSpawn: 0.7,        // boss arrival
      bossDeath: 1.0,        // boss death
      wardenSpawn: 0.5,      // mini-boss arrival
      wardenDeath: 0.8       // mini-boss death
    },
    flashTable: {            // ST-179: unified white-flash bump table (event -> bump 0..0.8, added under the shared 0.8 cap)
      hit: 0.5,              // ship hit (reinforced by the ST-176 damage vignette)
      bossDeath: 0.5,        // boss death
      bossSpawn: 0.4,        // boss arrival
      nova: 0.3,             // I802/ST-732: nova blast flash
      wardenDeath: 0.4,      // mini-boss death
      gunshipDeath: 0.4,    // ST-418: heavy bomber death flash (wardenDeath 0.4)
      podDeath: 0.4,       // ST-448: splitter death flash (wardenDeath 0.4; sentry/wasp deaths: none)
      beaconDeath: 0.4,     // ST-518 (E75): signal kill flash (wardenDeath/gunshipDeath/podDeath 0.4 rung)
      batterDeath: 0.4,      // ST-665 (E115): artillery kill flash (0.4 shared rung)
      aegisDeath: 0.4,      // ST-666 (E115): escort kill flash (0.4 shared rung)
      pulseDeath: 0.4,      // ST-667 (E115): disruptor kill flash (0.4 shared rung)
      bomb: 0.35,            // bomb blast
      mineExplode: 0.25,     // mine detonation
      wardenSpawn: 0.25,     // mini-boss arrival
      droneExplode: 0.2,     // seeker drone explosion
      overdrive: 0.15        // overdrive pickup flash
    },
    dangerVignette: {        // ST-176: reduced-motion damage vignette (steady-then-fade, opacity only)
      hold: 0.5,             // seconds held at full severity after a hit
      fade: 0.5              // seconds of linear fade back to 0
    },
    enemyHitFlash: {         // ST-385/E51: white hit-flash on the multi-hit enemies (warden HP hits + boss family)
      decay: 3,              // 1/s: ~0.33 s to full decay (matches the flyer dome flash rate)
      spike: 1.4,            // emissiveIntensity added at k=1 (hull/crown + warden armor; clears the 0.72 bloom threshold)
    },
    weaponFanfare: {         // ST-178: weapon level-up fanfare (tier-colored ring + fountain at the ship)
      flash: 0.2,            // white flash bump (clamped to 0.8)
      punch: 0.45            // camera punch energy (boss death 1.0, bomb 0.8; upgrade is lighter)
    },
    killPunch: {              // ST-221 (I224): class-scaled directed kill punch (T4) - bottom juice rung
      s: 0.08,                // small rock / mine (max displacement 0.16 u at the 2.0 u amplitude)
      m: 0.12,                // medium rock (0.24 u)
      l: 0.18,                // large rock (0.36 u; below the 0.45 weapon fanfare)
      stinger: 0.2,           // ST-229: charger kill (L 0.18 < 0.2 < the 0.35 drone shake rung)
      flyer: 0.25,           // ST-232: evasive-target kill (0.2 stinger < 0.25; overdrive 0.375 -> cap 0.3)
      hunter: 0.22,          // ST-418: stalker kill (0.2 stinger < 0.22 < 0.25 flyer)
      wasp: 0.10,          // ST-448: dasher kill (0.08 s < 0.10 < 0.12 m)
      pod: 0.26,           // ST-448: splitter kill (0.25 flyer < 0.26 < 0.28 sentry)
      sentry: 0.28,        // ST-448: aimed shooter kill (0.25 flyer < 0.28 < 0.3 gunship)
      phantom: 0.11,       // ST-484 (E69): cloaker kill (0.10 wasp < 0.11 < 0.12 m)
      hauler: 0.29,        // ST-484 (E69): truck kill (0.28 sentry < 0.29 < 0.3 gunship)
      bulwark: 0.3,        // ST-484 (E69): enforcer kill (0.29 hauler < 0.3 = the max rung; overdrive -> cap)
      gunship: 0.3,          // ST-418: heavy bomber kill (0.25 flyer < 0.3 = the max rung)
      sweeper: 0.19,        // ST-518 (E75): arc kill (0.18 l < 0.19 < 0.2 stinger)
      beacon: 0.3,          // ST-518 (E75): signal kill (0.3 shared max rung)
      batter: 0.3,           // ST-665 (E115): artillery kill (0.3 shared max rung)
      aegis: 0.22,          // ST-666 (E115): escort kill (0.22 shared rung with hunter)
      pulse: 0.22,          // ST-667 (E115): disruptor kill (0.22 shared rung with hunter)
      overdriveBoost: 0.5,    // combo-heat: x1.5 while overdrive is active
      max: 0.3                // hard cap (L + overdrive 0.27 stays under the fanfare rung)
    },
    shockwave: {            // ST-238 (I245): pooled additive shockwave ring on class-scaled plain kills (Brackeys layering recipe)
      life: 0.42,           // s: ring lifetime - a layer over the particle burst, not a second explosion
      baseOpacity: 0.85,    // starting opacity (fades to 0 over life)
      pool: 8,              // pooled ring meshes (ring-buffer overwrite when busy; no per-kill allocation)
      height: 0.35,         // ring plane above the floor (the particle burst rides at 0.4)
      classes: {            // target ring radius (world units) per kill class - no rung = no ring
        S: 1.6,             // small rock (radius 0.7)
        M: 2.4,             // medium rock (radius 1.3)
        L: 3.4,             // large rock (radius 2.2)
        drone: 1.6,         // seeker (radius 0.7)
        stinger: 2.0,       // charger (radius 0.8)
        warden: 3.0,         // mini-boss (radius 1.7)
        hunter: 2.2,         // ST-418: stalker (radius 0.8)
        wasp: 1.4,           // ST-448: dasher (radius 0.45)
        sentry: 2.8,         // ST-448: aimed shooter (radius 1.1)
        pod: 3.0,            // ST-448: splitter (radius 1.2)
        gunship: 3.6,       // ST-418: heavy bomber (radius 1.6)
        phantom: 1.5,       // ST-484 (E69): cloaker (radius 0.5)
        hauler: 3.2,        // ST-484 (E69): truck (radius 1.1)
        bulwark: 3.4,       // ST-484 (E69): enforcer (radius 1.2)
        sweeper: 2.2,       // ST-518 (E75): arc triangle (radius 0.9)
        beacon: 3.6,        // ST-518 (E75): signal island (radius 1.4)
        batter: 3.4,         // ST-665 (E115): artillery kiter (radius 1.3)
        aegis: 2.4,         // ST-666 (E115): shield escort (radius 0.9)
        pulse: 2.4,          // ST-667 (E115): disruptor (radius 0.8)
      }
    },
    punch: {                  // ST-081: camera punch - brief directed jolt (boss death / bomb)
      decay: 12,              // punch energy decay (1/s, exponential)
      amplitude: 2.0,         // max camera displacement (world units) at energy 1
    },
    hitStop: {                // ST-081: sim-freeze (render loop, motion-gated) in seconds
      bossDeath: 0.09,        // hit-stop when the boss dies
      bomb: 0.07,             // hit-stop on a bomb blast
      bossPhase2: 0.04,       // ST-217: hit-stop on boss enrage (phase 2) entry (30-50 ms research window)
      kill: 0.02,             // ST-742 (I818): hit-stop on a kill - Nijman ~20 ms impact pause (fxCount>0 gate = skipped at FX off)
    },
    fovKick: {                // ST-082: dynamic FOV kick on high-impact events (degrees)
      decay: 5,               // kick decay (1/s, exponential)
      bomb: 6,                // kick on a bomb blast
      bossDeath: 8,           // kick when the boss dies
      max: 12,                // kick clamp
    },
    particleHigh: 48,         // burst size at FX quality High
    particleLow: 16,          // burst size at FX quality Low
    particleOff: 0,           // burst size at FX quality Off (ST-224: zero FX-tier-gated particles)
    muzzle: { count: 4, speed: 4, life: 0.18 },  // I696/ST-651: player muzzle flash (data-driven; mirrors the enemy muzzle counts 4-5; FX-tier gated at dispatch - the player fires 5.5x/s)
    muzzleByKind: {  // I771/ST-722 (E126): per-kind muzzle identity (cannon stays on fx.muzzle above, byte-identical)
      rail:    { count: 3,  speed: 9,   life: 0.12, color: 'railBullet' },        // bright ice-white fast sparks
      missile: { count: 8,  speed: 3,   life: 0.4,  color: 'missileBullet', shape: 'fountain' }, // slow amber fountain puff
      plasma:  { count: 10, speed: 2.5, life: 0.5,  color: 'plasmaBullet', shape: 'ring' }        // slow violet ring
    },
    particleSprite: {         // ST-394 (E53): soft radial sprite for the shared particle pool (was flat square points)
      enable: true,           // false = the legacy flat square point (the I423 ground-truth gap)
      size: 0.4,              // point size (world u, size-attenuated) - DOWN from 0.52 (ST-746 V4: the shared sprite size was the "white blob" - a smaller soft core lets the per-kind muzzle colors [I771] read instead of a saturated white dot)
    },
    engineTrail: {           // I213: engine trail emission (ST-213; core/engineTrail.js)
      rate: 14,               // puffs/s at full thrust
      minThrust: 0.12,        // thrust fraction below which the trail is silent
      dtMax: 0.25,            // dt clamp (tab restore can't burst a giant puff)
      maxPerUpdate: 4,        // hard cap on puffs per frame
      ramp: true,             // ST-291 (I312): age-ramp palette warm core -> cool tail (audit finding: random mix was not a gradient)
      countHigh: 2,           // particles per puff at FX High
      countLow: 1,            // particles per puff at FX Low
      countOff: 0,            // particles per puff at FX Off (ST-224: silent trail)
      speed: 2.2,             // radial spread u/s
      life: 0.38,             // puff life (s) - full-speed trail ~ rate*life long
      offset: 1.15,           // puff distance behind the ship (u)
    },
    afterburner: {           // ST-434 (I466) B4: afterburner ribbon - ring-buffer Points motion trail at sustained
      minThrust: 0.55,        // thrust fraction gate (sustained thrust only)
      rate: 120,              // points/s while active
      ring: 96,               // preallocated slots (live ~ rate*life = 48; zero per-frame allocs)
      life: 0.4,              // per-point fade (s)
      offset: 0.95,           // spawn distance behind the ship center along facing (u)
      size: 0.34,             // point size (world u, size-attenuated)
      drift: 1.6,             // backward drift speed (u/s)
      spread: 0.16,           // lateral jitter radius (u)
      color: 0xffa860,        // warm engine family (fx.palette.engine[0])
      opacity: 0.55,
    },
    dpr: { high: 2, low: 1.5 }, // ST-225: per-tier device-pixel-ratio caps (load-reactive DPR)
    env: { intensity: 0.35, rock: 0.0 }, // I213 (I257 final): envMapIntensity PBR-lite IBL. 0.55 washed rocks periwinkle; final A/B locked rock=0.0 - fully decouples rocks from the blue-violet nebula PMREM (0.18 vs 0 = dRGB <= 1.5, negligible); ship/belt keep 0.35
    bloom: {                  // I35: post-fx, High quality only (GDD: "Low disables bloom")
      strength: 0.6,
      radius: 0.35,
      threshold: 0.72
    },
    cinematic: {              // D2 (ST-524/I558): webgpu-arm-only cinematic post block (E76 scope section 3) - never read
                              //   on the classic arms (fxArm gate; default + ?fx=webgl stay byte-identical). Tier policy
                              //   (setEnabled): High = full chain; Low/Off = bloom 0 (existing), film 0.0 + lensflare 1.0
                              //   (exact-off uniforms), CA + vignette kept (zero-pass math). DOF is camera-driven (cockpit).
      dprCap: 1.25,           //   hard DPR cap on the webgpu arm (boot init + applyDprForTier) - the D2 gate cost knob
      softKnee: 0.25,         //   bloom soft-knee HALF-width: the vendor high-pass becomes smoothstep(0.72-k, 0.72+k, luma)
                              //   (knee centered on the frozen 0.72 threshold; the classic arm keeps the hard 0.72)
      ca: {                   //   display-space radial chromatic aberration (ChromaticAberrationNode)
        strength: 0.0018,     //     UV displacement - subtle (readable fringing at the screen edge, none at center)
        scale: 1.0
      },
      vignette: 0.08,         //   raw-TSL corner vignette (r187 has NO VignetteNode) in display space - modest on purpose:
                              //   the DOM #vignette overlay already darkens the corners (alpha 0.62) in every arm
      film: 0.06,             //   FilmNode grain intensity (display space; mix() => exact identity at 0.0 on the Low tier)
      lensFlare: {            //   screen-space ghost trail off bright regions (the engine glow) - the K1 decision:
        threshold: 0.5,       //     LensflareNode REPLACES GodraysNode (which needs a shadow-casting scene light + scene
        ghostSamples: 4,      //     depth - unusable for the engine glow). threshold 1.0 = exactly off (Low tier)
        ghostSpacing: 0.25,
        ghostAttenuation: 25,
        downSampleRatio: 4    //     (the ghost RT renders at 1/4 res)
      },
      dof: {                  //   cockpit-only DepthOfField (pipeline B; NEVER in the chase/overview graph - the D2 FPS
        focusDistance: 20,    //     gate measures chase and must not pay the 7 DoF sub-passes per frame)
        focalLength: 60,      //     focus 20 u (mid-arena); fully out-of-focus at 20+/-60 u; bokeh size unitless
        bokehScale: 0.8
      }
    },
    palette: {                // ST-086: per-entity particle color palettes (hex, additive-blended)
      rock:     [0xfff0c8, 0xffa44a, 0xd96a2a],  // ST-248: warm ember core -> amber -> deep ember (harmonized to the I257 warm rock)
      golden:   [0xfff0a0, 0xffe070, 0xffc94d],  // ST-249: gold family (ring [0] unchanged; tail 0xfff8dc -> 0xffc94d = the golden rock albedo - the near-white tail sat in the I258 rock-core 0xfff0c8 zone and was the game brightest particle color; pure white stays with the bomb)
      graze:    [0x7fd4ff, 0x9fe0ff, 0x54b4ff],  // cool cyan near-miss
      mine:     [0xff5a3c, 0xff8a5a, 0xffc4a0],  // hot red-orange
      drone:    [0x6fe8ff, 0x9fe8ff, 0x3cc4ff],  // ST-117 cold cyan seeker
      boss:     [0xb18cff, 0x8a5cff, 0xe0ccff],  // purple
      bossKill: [0xfff0b8, 0xfff6e0, 0xd8c8ff],  // bright boss death
      shield:   [0x53d8ff, 0x7fe8ff, 0x33c4ff],  // cyan shield
      hit:      [0xff6b57, 0xff8f7a, 0xffb4a4],  // ship damage
      bomb:     [0xfff3b0, 0xffd27a, 0xffffff],  // bright blast
      nova:     [0x7d9dff, 0x9db4ff, 0xcdd9ff],  // I802/ST-732: nova burst ramp (cool indigo->ice; NO luma-250 white - that stays with the bomb)
      pickup: { rapid: 0xffc300, spread: 0xff9f43, shield: 0x53d8ff, bomb: 0xff5252, magnet: 0x69f0ae, overdrive: 0xff4dd8, slowmo: 0x9fe8ff, overcharge: 0xb06bff, drone: 0xffe08a, nova: 0x7d9dff, phase: 0xd0ffd8, repair: 0xff8fb0, mirror: 0xdfe9ff }, // I802/ST-732: nova sparkle (luma 157.3, hue ~227 deg - >=30 deg from shield cyan / overdrive violet) // ST-177: per-type collect sparkle (matches powerupMesh orb colors); I308/ST-288: rapid synced 0xffe066 -> 0xffc300 to the I288/ST-272 mesh orb (collect-sparkle was flashing the pre-I288 yellow)
      power:    [0xff5ad8, 0xff8ae8, 0xffb6f2],   // magenta overdrive
      bulletLevel: [0x7fe4ff, 0x8affc0, 0xd6f6ff],   // ST-123 weapon L1/L2/L3; ST-248: L1 = cockpit-cyan accent (0x59d8ff family, brighter for the bullet read); I460/ST-429 A1: L3 amber 0xffd27a -> ice-white 0xd6f6ff (hue ~205 deg vs threat red ~9 deg = ~164 deg separation; restores the cool-vs-warm bullet contract at max weapon - E59 research finding)
      railBullet: 0xffffff, // E133 (I793, ST-729): rail bolt head+trail (pure white energy beam; distinct from L1 0x7fe4ff / L2 0x8affc0 / L3 0xd6f6ff / hazard 0xff4a2a - separation table FROZEN WITH MEASUREMENT; was 0xd8f6ff ice-white-blue ST-694)
      missileBullet: 0xffc24a, // ST-695 (I743): missile head+trail (ember amber; distinct from the rail ice 0xd8f6ff and the L1 cyan 0x7fe4ff)
      plasmaBullet: 0x9d7bff, // ST-696 (I744): plasma orb head+trail (violet, B-dominant; distinct from the L1 cyan 0x7fe4ff, the rail ice 0xd8f6ff and the missile amber 0xffc24a)
      bulletLevelOverdrive: [0xd2f5ff, 0xd6ffec, 0xe8fbff], // ST-248: overdrive heat shift (white-hot, hue-preserving per level); I460/ST-429 A1: L3 0xfff1e1 -> 0xe8fbff (B-dominant, brighter than base 0xd6f6ff - ST-248 invariants hold)
      bulletOvercharge: 0xfff2c4, // ST-701 (I749): overcharge hot-bullet tint (default cannon head+trail; rail/missile/plasma keep per-kind colors)
      killRing: 0xffa44a,                    // ST-248: plain-kill shockwave ring (amber; was implicit palette.rock[0])
      engine:   [0xffa860, 0xffd9a0, 0x9fd8ff],  // I213 warm core -> cool tail (matches the flame)
      belt:     [0x9fb4d0, 0x7c93b8, 0xcfe0f5],    // ST-139 cool steel - indestructible belt clink
      stinger:  [0xd8f4ff, 0x9fd4ff, 0xffffff],    // ST-229 hot cyan-white (the telegraph family)
      flyer:    [0xff9de8, 0xffc4f0, 0xff6ad5],    // ST-232 magenta saucer (the evasive-target family)
      hunter:   [0xff7a4d, 0xffb088, 0xffe0c0],    // ST-418 rust-hot (HUNTER kill - threat-red warmed to white)
      gunship:  [0xffa14d, 0xffc98a, 0xfff0d0],    // ST-418 gunmetal-ember (GUNSHIP kill - payload-amber family)
      sentry:   [0xffd9a0, 0xffb060, 0xff9a3d],    // ST-448 warm sage (SENTRY kill - station-ember family)
      wasp:     [0xeaff9a, 0xcfe05a, 0xb9c34d],    // ST-448 chartreuse (WASP kill - swarm family)
      pod:      [0xa0f0e0, 0x6fd0c0, 0x5f8f86],   // ST-448 teal-green (POD kill - splitter family)
      phantom:  [0xc8ffd8, 0x7dffc8, 0x40c055],  // ST-485 (E69): cloaker-green (PHANTOM kill - cloaker family)
      hauler:   [0xffe0b0, 0xffb45e, 0x975a2d],  // ST-485 (E69): ore-bronze (HAULER kill - truck family)
      bulwark:  [0xffd0f8, 0xff7de8, 0xaa3c96],   // ST-485 (E69): shield-magenta (BULWARK kill - enforcer family)
      sweeper:  [0xe8f4ff, 0x8ec8ff, 0x4a7ac8],  // ST-518 (E75): ice-cobalt (SWEEPER kill - arc family)
      beacon:   [0xf0d8ff, 0xc07aff, 0x7a3ca8],   // ST-518 (E75): orchid (BEACON kill - signal family)
      batter:   [0xfff0f6, 0xff9ac0, 0xe280a8],   // ST-665 (E115): rose (artillery family)
      aegis:   [0xf0fbff, 0x9ad8e8, 0x66a8bc],   // ST-666 (E115): ice-cyan (escort family)
      pulse:   [0xf2f5d8, 0xbcc45f, 0x99a03c],   // ST-667 (E115): olive (disruptor family)
      wraith:   [0xf6e8ff, 0xd84bff, 0x8a2fbf],   // ST-668 (E115): magenta (pursuer-boss family)
      brood:   [0xc8ffd8, 0x59e08d, 0x2a5438],   // ST-676 (E116): bio-green (summoner-boss family)
      singularity: [0xd9fff1, 0x59d8b0, 0x1c4a36], // ST-677 (E116): teal-green (area-controller boss family; I725 luma freeze)
    },
    enemyBullet: { base: 0x5a1410, emissive: 0xff4a2a, emissiveIntensity: 1.2 }, // ST-248: hot red-orange threat bolt (data-driven; values unchanged)
    // I460/ST-429 A2: shared fresnel silhouette rim on enemy hulls (the I278
    // fragment-only pattern proven on the I257 rocks + I272 boss; helper in
    // src/render/enemyRim.js). Per-role DARK identity accent: peak rim luma
    // (strength * luma(color)) stays <= 29 - far under the 183.6 bloom band,
    // so the rim reads but never blooms. Static (no per-frame animation) so it
    // is reduced-motion safe by construction.
    enemyRim: {
      power: 5.0, // fresnel falloff exponent (I278 sign-fix convention)
      roles: {
        hunter:  { color: 0x8a3a28, strength: 0.30 }, // dark rust-red (threat family)
        gunship: { color: 0x9a6a2e, strength: 0.26 }, // dark amber (bay family)
        warden:  { color: 0x2e6a66, strength: 0.24 }, // steel-teal (armor family)
        stinger: { color: 0x2e6a7a, strength: 0.24 }, // steel-cyan (lock family)
        drone:   { color: 0x4a6a7a, strength: 0.22 }, // steel-cyan
        flyer:   { color: 0x8a3a6a, strength: 0.24 }, // mauve-magenta (dome family)
        mine:    { color: 0x8a4a3a, strength: 0.24 },  // rust
        sentry:  { color: 0x4a5a3a, strength: 0.24 }, // ST-448: dark sage (peak rim luma 20.2)
        wasp:    { color: 0x6a7a2a, strength: 0.24 }, // ST-448: dark chartreuse (peak rim luma 27.1)
        pod:     { color: 0x2a4a45, strength: 0.26 }, // ST-448: dark teal (peak rim luma 17.4)
        phantom: { color: 0x2a5a35, strength: 0.30 }, // ST-485 (E69): dark cloaker-green (peak rim luma 23.1)
        hauler:  { color: 0x5a3a1a, strength: 0.30 }, // ST-485 (E69): dark ore-bronze (peak rim luma 18.8)
        bulwark: { color: 0x5a2a52, strength: 0.30 },  // ST-485 (E69): dark shield-magenta (peak rim luma 16.5)
        sweeper: { color: 0x4a86c8, strength: 0.22 },  // ST-518 (E75): dark cobalt (peak rim luma 27.7 <= 29)
        beacon:  { color: 0x9a5ac8, strength: 0.22 },   // ST-518 (E75): dark orchid (peak rim luma 24.5 <= 29)
        batter:  { color: 0x7a3a55, strength: 0.22 },   // ST-665 (E115): dark rose (peak rim luma ~16.2 <= 29)
        aegis:  { color: 0x2c4a55, strength: 0.22 },   // ST-666 (E115): dark ice-cyan
        pulse:  { color: 0x3d4020, strength: 0.22 }   // ST-667 (E115): dark olive
      }
    },
    // I460/ST-429 A3: shader-stable ship damage flash - a pre-created unlit
    // additive shell on the ship group (NEVER a per-hit light; no shader
    // recompilation at contact). Opacity-only envelope, <= 120 ms.
    shipHitFlash: { dur: 0.12, opacity: 0.45, color: 0xffe0d0 },
  },

  // I366/ST-334: starfield correlating with the v6 skybox knots (assets/
  // skybox_equirect.jpg): 3-way mix per star (fixed RNG count) - p_knot
  // stars drawn from a Gaussian clump at the dominant knot, p_sec from
  // the secondary, the rest uniform (as before). Total count unchanged;
  // non-knot sky sparser; clump stars also get a bright scale boost.
  // u = equirect width fraction (az = (u-0.5)*360 deg, from +x toward
  // +z); latDeg = sky latitude (compared post-flatten, starfield y*0.7);
  // sizeUDeg/sizeLatDeg = clump sigma in deg (~2x the bake sigma, matching
  // the knot bright/FWHM extent); p = mix weight (sum <= 1). seed drives
  // ONLY the starfield RNG (isolated; sim stream untouched).
  starfield: {
    seed: 1337,                 // I04-era seed; drives only the starfield RNG
    near: { count: 280, rMin: 90, rMax: 130, size: 1.8, color: 0xe8f1ff, opacity: 0.75, parallax: 0.25 }, // ST-741 (I817) V1: size 3.2->1.8 (-44%) / opacity 0.95->0.75 (tame the bokeh)
    far:  { count: 520, rMin: 140, rMax: 230, size: 1.2, color: 0x9db4ff, opacity: 0.55, parallax: 0.6 }, // ST-741 (I817) V1: size 2.2->1.2 (-45%) / opacity 0.7->0.55
    knot: { u: 0.65, latDeg: 4, sizeUDeg: 24, sizeLatDeg: 16, p: 0.25, bright: 1.15 },
    secondary: { u: 0.18, latDeg: 4, sizeUDeg: 10, sizeLatDeg: 7, p: 0.05, bright: 1.12 }, // v6 secondary knot (ST-434 B3 below)
    // ST-434 (I466) B3: 3-layer star pattern (core/glow/flare) - the flare layer for the
    // top ~2% brightest near-shell stars (aScale rank = the knot-clump bright stars).
    // One extra additive Points layer (+1 draw call); uTime freezes under reduced motion
    // (static, no rotation/breathing). Render-only data - zero core. Far-shell flares deferred.
    flare: { frac: 0.02, minCount: 4, sizeMul: 2.4, rotSpeed: 0.5, opacity: 0.5 },
  },

  camera: {                // ST-082: dynamic camera feel (fovBase 60 = pre-ST-082 hardcode)
    fovBase: 60,           // resting vertical FOV (degrees)
    fovSpeed: 4,           // extra FOV at full ship speed (speed-line feel)
    lookAhead: 2.6,        // camera look-ahead along ship facing (world units) at rest; ST-415 (I445) retune 4 -> 2.6 (with the dolly a smaller base keeps the ship closer to screen center; still scales with speed and the dolly factor)
    lookAheadSpeed: 2,     // extra look-ahead at full speed (lean into the motion)
    fovDamp: 8,            // FOV ease rate (1/s)
    // ST-415 (I445): edge-aware dolly (CHASE) - base chase offset, now config (was
    // hardcoded 9 / 13 in main.js). Measured in I444: at arena y=+20 the legacy
    // camera sat at y=33, OUTSIDE the r=26 rim, so the arena behind the ship fell
    // out of frame. The offset + look-ahead now scale by one uniform factor
    // s(t) = 1 + (rimScale-1)*smoothstep((t-startFrac)/(1-startFrac))^pow,
    // t = dist/arenaR, so the ship's screen offset and the camera view angle are
    // invariant wherever the ship moves; s = 1 at center (legacy framing there).
    camHeight: 9,          // base chase height above the arena plane
    camBack: 13,           // base chase dolly-back distance (world +Y of the ship)
    dolly: {
      startFrac: 0.55,     // dolly begins past this dist/arenaR fraction (0..1)
      rimScale: 1.7,       // offset + look-ahead scale at the rim (9 -> 15.3, 13 -> 22.1)
      bossRimScale: 1.2,   // I820/ST-744 (improvement-pass item 7 V5): boss readability - reduce dolly during boss fights so the boss reads bigger on screen; 1.2 vs the normal 1.7 rimScale pulls the camera closer during boss fights (render/feel-only, zero core/RNG/draw-call changes; non-boss frames bit-identical via the swap gate in main.js)
      pow: 2,              // smoothstep shaping exponent (soft ramp into the rim)
      speed: {             // ST-525 (I559): speed dolly (CAM-1 "zoom out on the boost")
        boost: 1.10        // uniform extra scale of height+dolly-back at full speed; ss = 1 at rest (rest pins stay EXACT). Audit-tuned I559: rim dolly dormant on the campaign rail (s = 1.000 across all 5 levels) -> boost dolly is the primary depth lever there
      },
      band: 0.7,           // ST-569 (I604, E87): banded radial dolly (R2, farframe603) - the radial backDir applies only when dist >= band * arenaR; inside the band the legacy world +Z dolly applies -> the I445 invariance stays bit-identical in the inner arena
      azTau: 0.25,         // ST-569 (I604, E87): held radial-azimuth damping time constant (s) for radialDollyDir - caps the per-frame camera swing across arena-center crossings (12 deg/frame at 60 fps from a 180 deg flip; frozen ceiling 30 deg/frame)
      azDeadband: 1e-4     // ST-572 (I606, E87): G2 damped dolly direction - the radial backDir applies only while abs(wrap(held - PI/2)) >= azDeadband; inside the deadband backDir = null = the exact legacy world +Z branch (bit-identical; a converged held always falls back to the legacy view)
    },
    overviewHeight: 56,    // ST-416 (I446): OVERVIEW height above arena center (fixed 3/4 view; whole arena |NDC|<=0.85 @16:9/fov60)
    overviewBack: 20,      // ST-416 (I446): OVERVIEW dolly-back (3/4 angle, not straight down)
    cockpitHeight: 2.20,   // ST-416 (I446); I504 (ST-470); I626 (ST-586, E91 D2); I692 (side patch 4) D2 reframe 1.90 -> 2.20 (the eye sits ON the deck -> the deck is the white blob; 2.20 puts the eye ~0.3 above the deck top and the bow reads as a bottom silhouette; horizon NDC invariant per framing692b.mjs)
    cockpitSetback: 0.35,  // ST-416 (I446); I504 (ST-470); I626 (ST-586, E91 D2); I692 (side patch 4) D2 reframe 0.15 -> 0.35 (the seat pulls back so the gun tower becomes a proper bottom-third view-model: gun NDC -0.24 -> -0.58 per framing692b.mjs)
    cockpitLookFar: 60,    // ST-416 (I446): COCKPIT look-ahead along the heading (horizon)
    cockpitLookSpeed: 40,   // ST-444 (I477): extra COCKPIT look-ahead at full speed (lean into the motion; spdFrac 0 -> exactly cockpitLookFar, bit-identical to the legacy fixed 60)
    cockpitLookDrop: 2.4,   // I550 (ST-516); I692 (side patch 4) D2 reframe 4.0 -> 2.4 - gentler down-pitch so the bow frames the bottom third instead of the frame center (horizon NDC +0.01 INARIANT vs the 1.90/4.0 framing per framing692b.mjs; supersedes the I550 sweep measurement for the re-framed seat)
cockpitFovSpeed: 9,    // ST-416 (I446): extra COCKPIT FOV at full speed (motion-gated seat kick)
  // ST-219: state-tied camera feel (I221) - subtle, motion-gated, view stays dodge-readable
  aimLeadFrac: 0.03,     // camera lead toward the aim point (2-5% of the ship->aim offset)
  aimLeadCap: 1.2,       // max lead offset (world units) - keeps the view dodge-readable
  bossZoomFov: 2.5,      // extra vertical FOV (degrees) near a live boss - a few degrees out
  bossZoomRange: 14,     // boss distance window (world units) where the zoom-out applies
  bossZoomDamp: 3,       // zoom ease rate (1/s) - eased in and out
  menuOrbitRate: 0.06,   // slow MENU orbit drift (rad/s, ~105 s per revolution; motion-gated)
  // ST-261 (I274): MENU hero framing (G4) - closer, lower hero orbit + ship hero pose + gentle engine
  // idle. Drift/rock/flicker are motion-gated; reduced motion gets a static pose + a steady flame.
  // Camera transform + existing meshes only (the idle flame lights 3 already-allocated flame meshes).
  menuHero: {
    radius: 2.8,        // MENU orbit radius (was 13, then 4.8) - ST-280 I298 re-tune: closer hero (sweep S5 winner)
    height: 0.5,        // MENU camera height (was 9, then 2.3, 1.4) - ST-329 I360: near-level view (aim +horizon) lifts the orange nebula band (e +1.5..+10.5 deg) into the y 180-240 strip behind the title/ship; old -25.8 deg aim left the frame top at +4.2 deg (band mostly out of frame)
    lookY: 0.28,        // MENU look-target Y (was 0, then 0.5, 0.05) - ST-329 I360: aims ~4.5 deg below camera level (view center -4.5 deg) so the band fills the upper third while the ship stays ~56 px above center (clears the y 415 DOM panel line)
    yaw: -1.0,           // ship facing (rad, render-only) - nose left-forward 3/4, engine stream reads right
    pitch: -0.10,       // ship pitch (rad) - slight nose-up
    bank: -0.18,        // ship bank (rad) - hero tilt
    rockAmp: 0.05,      // idle bank-rock amplitude (rad); 0 under reduced motion
    rockRate: 0.6,      // idle bank-rock rate (rad/s)
    flameIdle: 0.34,    // gentle engine-idle thrust fraction (steady under reduced motion)
    flameFlicker: 0.22, // idle flicker depth (fraction of flameIdle); 0 under reduced motion
    flameRate: 4.6      // idle flicker rate (rad/s)
  }
  },
  render: {                 // ST-236 (I243): renderer color/tone pipeline (applied at boot by the render layer; pre-pass three defaults)
    tone: {
      mapping: 'acesFilmic', // tone mapping operator by name: 'none' (pre-I243 baseline) | 'acesFilmic' (filmic rolloff - shapes sky/rocks/emissives together; the I230 warm-cast note is the acceptance hook)
      exposure: 1.15         // toneMappingExposure - compensates the ACES midtone dip against the tuned NoToneMapping baseline
    },
    grade: {                // ST-308 (I334): L3 level curve / grade (High-tier composer only; applied POST ACES tone-map in display-referred linear space - the RUN.game 7-layer L3 gap found in ST-306)
      contrast: 1.0,        //   contrast stretch pivoted at 0.5 (1.0 = off). Kept off: on this dark scene it crushes the mid-luma hull (I334 sweep B/C p50 -> 0)
      lift: 0.0,            //   black/white-point offset in display-referred space (0 = off)
      gamma: 1.18           //   mid-lift (1.0 = off). 1.18 = I334 sweep sweet spot: contrast 60.98 -> 68.7, crushed blacks 69.6% -> 9.3%, 0 blown highlights; 1.0 is bit-identical to the vendor OutputPass
    }
  },
  storage: {
    bestKey: 'voidrunner.best',
    settingsKey: 'voidrunner.settings',
    highScoresKey: 'voidrunner.scores',  // I66: top-5 table
    highScoresMax: 5,
    replaysKey: 'voidrunner.replays',  // ST-190: saved replays (newest-first, capped)
    replaysMax: 2  // ST-190: keep the two most recent replays
  },
  replay: {  // ST-190: replay viewer (quantized RLE tape + built-in demo pilot)
    quant: 1000,        // 1/quant world-unit resolution for the tape (I191: 1/1000 is the empirically faithful resolution - recorded-run replays stay outcome-identical; the decoder caps q at 4..1000)
    maxSteps: 72000,    // cap replay length in substeps (2 h at 60 Hz)
    maxTapeBytes: 700000, // hard cap on the RLE tape size (truncation trigger)
    demoLen: 2220,      // substeps for the built-in DEMO PILOT (37 s; pilot dies at step 2169 -> GAME_OVER, small tail)
    demoSeed: 1909      // fixed seed for the deterministic demo pilot
  },
skill: {            // ST-303 (E33): skill-model telemetry (pure core, E33 adaptive-director arc)
    tau: 6,           // momentum decay time constant (s): M *= exp(-dt/tau) per sample()
    mMax: 3,          // momentum clamp +-mMax -> P in [0,1]; worst single-event swing 0.8/3*0.5 = 0.1333 < 0.25 band (R2d by construction)
    wKill: 0.35,       // + momentum per kill (before combo scaling)
    wKillCombo: 0.05, // + momentum per combo point (min(combo, comboCap))
    comboCap: 10,     // combo points at which the kill bonus is maxed
    wGraze: 0.15,     // + momentum per nearmiss (graze)
    wHit: 0.75,        // - momentum per hit taken
    wDeathExtra: 0.3, // extra - momentum when the hit is lethal (data.lives === 0)
    wShot: 0.004,     // - momentum per shot fired (accuracy rewarded implicitly)
    sigma: 6,         // threat-load distance scale (u): L_raw = SUM w/(1+(gap/sigma)^2)
    weights: {        // ST-304 (I329): threat weights for the director's load sampling (I328 matrix)
      rock: 1, drone: 1.2, stinger: 1.5, flyer: 1.5, boss: 2
    }
  },
  director: {          // ST-304 (I329, E33): adaptive director - bounded monotone envelope (see src/core/director.js)
    enabled: true,     // master switch; false -> every wave is NEUTRAL (bit-identical to pre-I329)
    firstWave: 3,      // waves 1-2 stay fixed (teach the base loop + the demo pin)
    pressureMin: 0.1,  // low end of the pressure band (t = 0 -> gentle multipliers)
    pressureMax: 0.9,  // high end (t = 1 -> hard multipliers)
    pressureStart: 0.3,// starting pressure (a touch above the low end)
    pressureStep: 0.15,// max |dp| per decide -> recovery after a lull takes >= 1 wave
    lullWindow: 20,    // s: EMA time-constant for the windowed load (I328: windowed, NOT run-mean)
    lullLHigh: 0.55,   // sustained windowed load >= this triggers a lull (no hit needed)
    lullPStruggle: 0.4,// P <= this -> struggling (target the min)
    lullPHard: 0.65,   // P >= this -> skilled (target the max)
    density: { min: 0.65, max: 1.2 }, // spawn-density multiplier by pressure (t=0 -> min, t=1 -> max)
    bullet:  { min: 0.85, max: 1.15 },// enemy-bullet speed multiplier by pressure
    drop:    { min: 0.9, max: 2.0 },  // pickup-drop multiplier (INVERSE: skilled -> fewer drops)
    lullDensity: 0.6,  // lull wave density (dips below the min band)
    lullBullet: 0.9,   // lull wave bullet speed (below the min band)
    lullDrop: 2.0,     // lull wave drop rate (lifts above the max band)
    logCap: 256        // per-decision log ring-buffer cap (debug/telemetry only)
  },
  // ST-381 (E50): transient 3D debris shatter on death (render-only, motion-gated,
  // additive juice - src/render/debrisField.js). One SHARED shard set (assets/
  // debris_chunk.glb + debris_sliver.glb, luma-neutral COLOR_0) tinted per class
  // with the existing burst palette color CONFIG.fx.palette[class][1] - no new hues.
  // Scripted motion (no physics engine): impulse +/- speedJitter (y x yBias =
  // outward spray), exponential damping, random-axis tumble, pop 0.4 -> 1.0,
  // fade = scale -> 0 over the final fadeFrac + tint dim to tintDim. 0 live at
  // rest -> meshes visible=false -> +0 steady-state draw calls (playframe pins).
  debris: {
    pool: 24,          // shared live-shard cap (boss 14 + warden 10 = 24 worst case)
    height: 0.35,      // spawn plane offset above the arena (the particle burst rides 0.4)
    damping: 0.90,     // velocity retention per 1/60 s (exponential in dt)
    spinMin: 2,        // tumble rad/s (random axis per shard)
    spinMax: 8,
    yBias: 0.5,        // impulse y-scale (shards spray outward, not straight up)
    speedJitter: 0.25, // +/-25% per-shard speed
    popTime: 0.15,     // s: pop-in 0.4 -> 1.0 (easeOut)
    fadeFrac: 0.4,     // final 40% of life: scale -> 0
    tintDim: 0.15,     // tint dim factor at end of life (full-life linear)
    lowTierScale: 0.5, // FX Low: ceil(count * lowTierScale) shards (FX Off: 0 - fxCount gate)
    perEvent: {        // class -> {count, speed, life, scaleMin, scaleMax} (per-class tint = palette[class][1])
      rockS: { count: 4, speed: 5, life: 0.45, scaleMin: 0.35, scaleMax: 0.60 },
      rockM: { count: 5, speed: 6, life: 0.50, scaleMin: 0.50, scaleMax: 0.80 },
      rockL: { count: 6, speed: 6, life: 0.55, scaleMin: 0.70, scaleMax: 1.10 },
      golden: { count: 6, speed: 5, life: 0.45, scaleMin: 0.35, scaleMax: 0.60 }, // rockS +2
      drone: { count: 5, speed: 6.5, life: 0.45, scaleMin: 0.40, scaleMax: 0.70 },
      mine: { count: 5, speed: 7, life: 0.50, scaleMin: 0.40, scaleMax: 0.65 },
      stinger: { count: 6, speed: 8, life: 0.55, scaleMin: 0.45, scaleMax: 0.75 },
      flyer: { count: 6, speed: 8.5, life: 0.60, scaleMin: 0.45, scaleMax: 0.75 },
      hunter: { count: 7, speed: 8, life: 0.55, scaleMin: 0.40, scaleMax: 0.80 },  // ST-418: rust-hot shatter
      gunship: { count: 12, speed: 9, life: 0.75, scaleMin: 0.70, scaleMax: 1.30 }, // ST-418: gunmetal chaff (heavier)
      sentry: { count: 8, speed: 9, life: 0.6, scaleMin: 0.5, scaleMax: 0.9 }, // ST-448: sage shrapnel
      wasp: { count: 5, speed: 7, life: 0.4, scaleMin: 0.3, scaleMax: 0.55 }, // ST-448: swarm chaff (light)
      pod: { count: 10, speed: 8, life: 0.7, scaleMin: 0.5, scaleMax: 1.0 }, // ST-448: teal fragments
      warden: { count: 10, speed: 9, life: 0.70, scaleMin: 0.80, scaleMax: 1.20 },
      phantom: { count: 5, speed: 7, life: 0.45, scaleMin: 0.35, scaleMax: 0.65 },  // ST-485 (E69): cloaker shards (light)
      hauler: { count: 10, speed: 8, life: 0.70, scaleMin: 0.50, scaleMax: 1.00 },  // ST-485 (E69): truck fragments (heavy)
      bulwark: { count: 12, speed: 9, life: 0.75, scaleMin: 0.60, scaleMax: 1.20 },  // ST-485 (E69): enforcer chaff (heaviest)
      sweeper: { count: 7, speed: 9, life: 0.55, scaleMin: 0.45, scaleMax: 0.85 },   // ST-518 (E75): arc chaff (wide + flat)
      beacon:  { count: 12, speed: 8, life: 0.75, scaleMin: 0.55, scaleMax: 1.10 },  // ST-518 (E75): island debris (heavy square)
      batter: { count: 11, speed: 9, life: 0.72, scaleMin: 0.55, scaleMax: 1.15 },  // ST-665 (E115): artillery fragments
      aegis: { count: 9, speed: 8, life: 0.65, scaleMin: 0.50, scaleMax: 1.00 },  // ST-666 (E115): escort fragments
      pulse: { count: 7, speed: 7, life: 0.60, scaleMin: 0.45, scaleMax: 0.95 },  // ST-667 (E115): disruptor fragments
      boss: { count: 14, speed: 10, life: 0.80, scaleMin: 1.20, scaleMax: 1.80 }
    }
  },
  stages: {
    // ST-419 (E57): linear campaign - 3 stages x 5 waves over the EXISTING deterministic
    // timeline waves 1..15 (stageForWave = floor((w-1)/5)+1). ENDLESS is default + structurally
    // untouched (stage system runs only when mode === 'campaign'). Stage-end boss: w5 Monolith,
    // w10 Splicer, w15 Monolith Prime. Stage 1 theme = identity default (null = no visual change).
    stages: [
      { name: 'Outer Drift',  waves: [1, 5],   boss: 'monolith',       theme: null },
      { name: 'Debris Field', waves: [6, 10],  boss: 'splicer',        theme: { sky: 0x04101a, stars: 0x9fd8ff, floor: 0x0a2530, grid: 0x123c4a, accent: 0x2dd4bf } }, // cool teal (ST-420 finalizes hexes)
      { name: 'Core Gate',    waves: [11, 15], boss: 'monolith-prime', theme: { sky: 0x0f0705, stars: 0xffd0a0, floor: 0x2a1408, grid: 0x4a2a12, accent: 0xffc94d } }  // warm ember (ST-420 finalizes hexes)
    ],
    monolithPrime: { // stage-3 final boss = re-tuned Monolith (kind STAYS 'monolith'; prime=true tag for render ST-420)
      name: 'Monolith Prime', hp: 88, phase2: 0.6, burstEvery: 3.2, splitCount: 5, rim: 0xffc94d
    }
  },
  levels: {
    // ST-453 (E64): campaign forward-cruise speed (u/s) - drives level distance (endless never uses it).
    // Zone + hazard data below is read by the level machine in game.js (campaign only).
    cruiseSpeed: 3.5,
    // ST-452 (I485, E64): linear campaign level data - 3 levels x 4 zones. Pure
    // DATA + pure model (src/core/level.js): nothing in the simulation reads this
    // in ST-452 (model only -> causal + playframe stay EXACT); ST-453 wires the
    // level driver. `length` = forward arc distance along the flight path (arena
    // units, same space as arena.radius 26; ship maxSpeed 14 u/s -> a 100-u zone
    // is ~7 s at full thrust, ~15-30 s with dodging). `checkpointAt` = fraction
    // within [0,1] where the zone checkpoint sits (0 = zone start; Ikaruga F6:
    // death continues from the last checkpoint, never wipe-to-menu).
    // enemyMix vocabulary (E63 roster): drone/mine/stinger/flyer/hunter/gunship/
    // sentry/wasp/pod/phantom/hauler/bulwark + rock. optionalTargets vocabulary: rock variants
    // (golden, shielded) + powerups (rapid, spread, shield, magnet, overdrive,
    // slowmo) + bonus enemies (pod). `name` = en source of truth; display
    // strings in strings.js ('level.name.l<n>' / 'level.zone.l<n>z<m>', all 3
    // locales) - pinned equal by tests/level.test.js.
    levels: [
      { name: 'Outer Drift', boss: 'monolith', zones: [ // level theme: learn to fly forward (F6)
        { name: 'Drift Approach',  length: 80,  paletteId: 'drift-1',  hazardProfile: 'calm',     enemyMix: ['drone', 'rock'],            optionalTargets: ['golden'],                checkpointAt: 0 },
        { name: 'Wreck Alley',     length: 90,  paletteId: 'drift-2',  hazardProfile: 'moderate', enemyMix: ['drone', 'stinger', 'mine'],  optionalTargets: ['shielded', 'pod'],      checkpointAt: 0 },
        { name: 'Tug Lane',        length: 100, paletteId: 'drift-3',  hazardProfile: 'moderate', enemyMix: ['stinger', 'flyer', 'mine'],  optionalTargets: ['golden', 'pod'],        checkpointAt: 0 },
        { name: 'Gate Threshold',  length: 60,  paletteId: 'drift-4',  hazardProfile: 'dense',    enemyMix: ['hunter', 'stinger', 'mine'], optionalTargets: ['rapid'],                 checkpointAt: 0 }
      ] },
      { name: 'Debris Field', boss: 'splicer', zones: [ // level theme: weave + timing through density (F4/F6)
        { name: 'Shard Gate',          length: 90,  paletteId: 'debris-1', hazardProfile: 'moderate', enemyMix: ['drone', 'mine', 'stinger'], optionalTargets: ['golden'],           checkpointAt: 0 },
        { name: 'Tumble Run',          length: 100, paletteId: 'debris-2', hazardProfile: 'dense',    enemyMix: ['mine', 'stinger', 'flyer'],  optionalTargets: ['shielded'],         checkpointAt: 0 },
        { name: 'Sentry Corridor',     length: 110, paletteId: 'debris-3', hazardProfile: 'dense',    enemyMix: ['sentry', 'mine', 'drone'],   optionalTargets: ['pod'],              checkpointAt: 0 },
        { name: 'Splicer Antechamber', length: 70,  paletteId: 'debris-4', hazardProfile: 'gauntlet', enemyMix: ['sentry', 'hunter', 'wasp'],  optionalTargets: ['rapid', 'pod'],      checkpointAt: 0 }
      ] },
      { name: 'Core Gate', boss: 'monolith-prime', zones: [ // level theme: recap + escalation (Ikaruga F6 final stage)
        { name: 'Ember Run',         length: 90,  paletteId: 'ember-1', hazardProfile: 'moderate', enemyMix: ['stinger', 'mine', 'drone'], optionalTargets: ['golden'],            checkpointAt: 0 },
        { name: 'Wasp Swarm',        length: 110, paletteId: 'ember-2', hazardProfile: 'dense',    enemyMix: ['wasp', 'pod', 'stinger'],    optionalTargets: ['pod'],              checkpointAt: 0 },
        { name: 'Squad Lock',        length: 120, paletteId: 'ember-3', hazardProfile: 'gauntlet', enemyMix: ['sentry', 'gunship', 'mine'],  optionalTargets: ['shielded', 'pod'],   checkpointAt: 0 },
        { name: 'Prime Threshold',   length: 80,  paletteId: 'ember-4', hazardProfile: 'gauntlet', enemyMix: ['gunship', 'sentry', 'wasp'], optionalTargets: ['rapid', 'shielded'], checkpointAt: 0 }
      ] },
      { name: 'Necro Reef', boss: 'abyssal', zones: [ // ST-486 (E69): the E69 trio - teach-isolate-combine into the final abyssal boss
        { name: 'Reef Approach',   length: 100, paletteId: 'reef-1', hazardProfile: 'calm',     enemyMix: ['phantom', 'rock'],                  optionalTargets: ['golden'],            checkpointAt: 0 },
        { name: 'Minefield Drift', length: 110, paletteId: 'reef-2', hazardProfile: 'moderate', enemyMix: ['hauler', 'mine', 'drone'],           optionalTargets: ['shielded'],          checkpointAt: 0 },
        { name: 'Bulwark Wall',    length: 120, paletteId: 'reef-3', hazardProfile: 'dense',    enemyMix: ['bulwark', 'stinger', 'wasp'],     optionalTargets: ['pod'],               checkpointAt: 0 },
        { name: 'Necro Gauntlet',  length: 90,  paletteId: 'reef-4', hazardProfile: 'gauntlet', enemyMix: ['phantom', 'hauler', 'bulwark', 'mine'], optionalTargets: ['rapid', 'shielded'], checkpointAt: 0 }
      ] },
      { name: 'Zenith Spire', boss: 'archon', zones: [ // ST-517 (E75): final level; 'archon' kind landed D4/ST-519 (I553: tint routed in game.js + archon GLB remesh in bossMesh.js)
        { name: 'Spire Approach',   length: 100, paletteId: 'zenith-1', hazardProfile: 'moderate', enemyMix: ['phantom', 'drone', 'mine'],            optionalTargets: ['golden'],   checkpointAt: 0 },
        { name: 'Halo Circuit',     length: 120, paletteId: 'zenith-2', hazardProfile: 'dense',    enemyMix: ['hunter', 'stinger', 'sweeper', 'mine'],           optionalTargets: ['shielded'], checkpointAt: 0 },
        { name: 'Crown Ascent',     length: 130, paletteId: 'zenith-3', hazardProfile: 'gauntlet', enemyMix: ['gunship', 'sentry', 'wasp', 'sweeper'],           optionalTargets: ['pod'],      checkpointAt: 0 },
        { name: 'Archon Threshold', length: 90,  paletteId: 'zenith-4', hazardProfile: 'gauntlet', enemyMix: ['phantom', 'bulwark', 'hunter', 'mine', 'beacon'], optionalTargets: ['rapid', 'shielded'], checkpointAt: 0 }
      ] },    ],
    palettes: { // zone identity palettes, E57 stage-theme shape {sky, stars, floor, grid, accent}.
      // MODEL ONLY in ST-452 (data): ST-455 consumes these + runs a rendered-luma
      // audit (I480 pattern) before finalizing hexes. null = arena identity (no
      // visual change; E57 stage-1 precedent). drift zones ride the identity
      // floor (0x483728/0x1a130d) + near stars 0xe8f1ff; debris/ember bases =
      // the E57 stage-2/3 themes (continuity).
      'drift-1': null,
      'drift-2': { sky: 0x05080f, stars: 0xdce8ff, floor: 0x483728, grid: 0x1a130d, accent: 0x59d8ff },
      'drift-3': { sky: 0x08070d, stars: 0xe8f1ff, floor: 0x4f3a26, grid: 0x1c140c, accent: 0xff9a3d },
      'drift-4': { sky: 0x0d0605, stars: 0xffd8b0, floor: 0x54351f, grid: 0x1e130a, accent: 0xff4a2a },
      'debris-1': { sky: 0x04101a, stars: 0x9fd8ff, floor: 0x0a2530, grid: 0x123c4a, accent: 0x2dd4bf },
      'debris-2': { sky: 0x03141f, stars: 0xb8e8ff, floor: 0x0c2a36, grid: 0x14424f, accent: 0x53d8ff },
      'debris-3': { sky: 0x051218, stars: 0xa8d8f0, floor: 0x0e2330, grid: 0x163a45, accent: 0x69f0ae },
      'debris-4': { sky: 0x02131a, stars: 0x8fd0ff, floor: 0x082028, grid: 0x0e3440, accent: 0x2dd4bf },
      'ember-1': { sky: 0x0f0705, stars: 0xffd0a0, floor: 0x2a1408, grid: 0x4a2a12, accent: 0xffc94d },
      'ember-2': { sky: 0x120705, stars: 0xffc890, floor: 0x301808, grid: 0x523014, accent: 0xff9a3d },
      'ember-3': { sky: 0x140804, stars: 0xffb880, floor: 0x361a0a, grid: 0x5a3416, accent: 0xff4a2a },
      'ember-4': { sky: 0x170a04, stars: 0xffa870, floor: 0x3c1d0c, grid: 0x623a18, accent: 0xffc94d },
      // ST-486 (E69): level 4 "Necro Reef" - the (b) magenta/violet necro-reef identity. The (a)
      // deep-teal candidate was REJECTED with measurement (see .evidence/I520): its accent would land
      // dhue <= 12 from debris-1..4 (already the teal 0x2dd4bf family) - the R4 flagged collision.
      'reef-1': { sky: 0x08040f, stars: 0xd8c8ff, floor: 0x1a1030, grid: 0x2a1a44, accent: 0x8a5cff },
      'reef-2': { sky: 0x090412, stars: 0xe0c8ff, floor: 0x201238, grid: 0x301e4e, accent: 0xa04dff },
      'reef-3': { sky: 0x0a0414, stars: 0xf0c4ff, floor: 0x261440, grid: 0x362058, accent: 0xc840e8 },
      'reef-4': { sky: 0x0c0418, stars: 0xffc0f0, floor: 0x2c1648, grid: 0x3c2260, accent: 0xff3dd6 },
      'zenith-1': { sky: 0x03060f, stars: 0xbcd8ff, floor: 0x0d1830, grid: 0x14243c, accent: 0x2a5cff },
      'zenith-2': { sky: 0x040814, stars: 0xc8e0ff, floor: 0x101c36, grid: 0x182a42, accent: 0x2a7aff },
      'zenith-3': { sky: 0x050a18, stars: 0xd4e8ff, floor: 0x13203c, grid: 0x1c304a, accent: 0x3d95ff },
      'zenith-4': { sky: 0x070c1e, stars: 0xe0f0ff, floor: 0x172444, grid: 0x203654, accent: 0x4da8ff }
    },
    hazardProfiles: { // hazard-density vocabulary (F3/F4: tighten <-> release arc).
      // MODEL ONLY in ST-452: ST-453/ST-455 finalize the multipliers in the
      // balance pass. rockRate/mineRate/enemyRate scale the zone spawn rates.
      calm: { rockRate: 0.5, mineRate: 0.0, enemyRate: 0.8 },
      moderate: { rockRate: 1.0, mineRate: 1.0, enemyRate: 1.0 },
      dense: { rockRate: 1.5, mineRate: 1.5, enemyRate: 1.25 },
      gauntlet: { rockRate: 2.0, mineRate: 2.0, enemyRate: 1.5 }
    }
  },
  flightPath: {
    // ST-454 (E64, I487): the race line - a smooth bounded 3D path (curves + bank + elevation).
    // Pure trochoid (sinusoids) -> C-infinity continuous; render lifts the cam rig by elev
    // (E62-preserving) + frames the path ahead + rolls into the turn. Endless never reads it.
    a1: 10.0, f1: 0.050, p1: 0.0,          // primary trochoid lobe: radius + spatial freq + phase
    a2: 2.5,  f2: 0.130, p2: 1.7,          // secondary lobe (adds S-curves + a bounded inner loop)
    elevBase: 3.0, elevAmp: 2.4, elevFreq: 0.070, elevPhase: 0.0, // vertical ride (world +Y)
    tangentFloor: 0.15,                    // keep |tangent| bounded away from 0 -> no NaN normalize
    turnScale: 14.0,                       // curvature -> bankRaw gain (clamped to [-1,1])
    frameFrac: 0.0,                        // ST-525 D3 (I559): look stays collinear with the rail (0 = ship + lookAhead along the tangent, no path-ahead pull). 0.45 broke D3 constant framing on curves (SMOKE559: ndcY spread 0.185, yaw 6.99deg at curv 0.39) - 0 pins the ship to one NDC point wherever the ship is on the rail
    frameDist: 11.0,                       // metres along the path that 'ahead' is (framing lead)
    shipBank: 0.55,                        // ship roll (rad) at bankRaw = +/-1
    camRoll: 0.22,                         // camera roll (rad) at bankRaw = +/-1 (subtle, chase only)
    ribbon: { behind: 6, ahead: 34, width: 0.7, segments: 64, lift: 0.6, color: 0x7fd8ff, opacity: 0.5 }
  },
  zoneTheme: { blendDur: 2.5 }, // ST-455 (E64, I488): zone palette crossfade seconds (RM snaps)

  arenaBands: {
    // ST-680 (E117, I728): endless arena wave-band palettes - re-targets the zone-theme
    // crossfade (ST-455) at each band edge so the late run visibly shifts register
    // (endless-only via the main.js wave hook; waves below firstWave stay identity).
    // Zone-theme shape, 5 channels - no 6th channel added to zonePalette.js. Accents
    // deliberately distinct from the campaign drift-2/3/4 accents; the band-2 name is
    // deliberately distinct from the campaign 'Debris Field' (teal) zone.
    firstWave: 10,
    dustSeed: 24801,       // ST-682 (E117, I730): isolated RNG seed for the nebula dust shell (sim stream untouched)
    dust: {                // ST-682 (E117, I730): nebula dust shell (render-only; hidden at band 0 / MENU / rest)
      count: 140,          // sprite count (I739: 96 -> 140, band-1 volume)
      rMin: 45, rMax: 95,  // shell radial band (inside the 320 u theme dome)
      yMin: -8, yMax: 20,  // vertical band (skims the floor, rises past the arena plane)
      spin: 0.02,          // slow shell rotation rad/s (frozen under reduced motion)
      parallax: 0.12,      // fixed camera-follow factor (small - reads as distant dust)
      size: 2.2,           // world-unit sprite size (sizeAttenuation)
      haze: {              // ST-691 (E119, I739): inner ember haze shell (second additive Points layer, same group)
        count: 48,          // sprite count (+1 draw call in band 1 only; luma-gated I739)
        rMin: 14, rMax: 40, // inner radial band (near the play space - reads as drifting embers)
        yMin: -4, yMax: 14, // tighter vertical band than the outer shell
        spin: -0.03,        // counter-spin rad/s (layered drift; frozen under reduced motion)
        size: 1.6,          // smaller hot embers
      },
    },
    bands: [
      { to: 19, name: 'Nebula Drift', palette: { sky: 0x070a14, stars: 0xcfe0ff, floor: 0x2a2438, grid: 0x1a1830, accent: 0x8a7dff } }, // violet
      { to: 27, name: 'Debris Sea', palette: { sky: 0x0a0705, stars: 0xffd8b0, floor: 0x33241a, grid: 0x241812, accent: 0xffb457 } }, // ember (ST-709: w20-27)
      // ST-709 (E123, I757): band 2 'The Hollow' w28-39 - the deep run gets its own identity:
      // cold near-black sky / pure-white stars / pale cold white-blue accent (high luma -> trivially
      // clears the E57 rule-1 AND-test; name distinct from the campaign 'Debris Field' teal zone).
      // ST-714 (E124, I762): band 2 now caps at w39.
      { to: 39, name: 'The Hollow', palette: { sky: 0x0a0a0e, stars: 0xffffff, floor: 0x1e1e26, grid: 0x14141a, accent: 0xcfd8ff } }, // cold
      // ST-714 (E124, I762): band 3 'The Updraft' w40+ - the deepest run's own weather:
      // near-black green-cast sky / pale green-white stars / bright green-cyan accent
      // (~165 deg hue, high luma -> clears the E57 rule-1 AND-test trivially).
      { to: 49, name: 'The Updraft', palette: { sky: 0x060a0a, stars: 0xd0ffe0, floor: 0x141e1c, grid: 0x0e1614, accent: 0x5cffc8 } }, // green (ST-728: band 3 caps at w49)
      { to: Infinity, name: 'The Meridian', palette: { sky: 0x0a0608, stars: 0xffd8dc, floor: 0x2a181c, grid: 0x1c1014, accent: 0xff7a8a } } // crimson-coral (ST-728: w50+)
    ]
  },
  vista: { seed: 48801, rMin: 85, rMax: 150, yMin: -12, yMax: 28, count: 12, minScale: 6, maxScale: 34, tintMix: 0.35 }, // ST-455 (E64, I488): background vista ring (deterministic; 1 draw call; campaign only)
  campaignBoss: {
    // ST-456 (E64, I489): the campaign end-of-level boss (one per level). Derives from
    // boss.glb (per-level retint + posture scale = 0 new tris, no new asset). Weak
    // point + 3-phase posture (L1) / single-phase (L2-3); move sets reuse the aimed
    // bolt + rock ring (distinct per phase). Pure core (src/core/campaignBoss.js).
    radius: 3.4,        // the Monolith obelisk footprint (same space as boss.radius)
    enterTime: 1.4,     // longer entrance - the fight is a set piece (endless 0.8)
    speed: 1.4,         // slow homing (always dodgeable)
    turn: 0.7,          // sluggish heading change rad/s
    hp: { 1: 96, 2: 110, 3: 130, 4: 150, 5: 175 }, // per-level HP (climbing; the weak point gates TTK) ST-486 (E69): +L4, ST-517 (E75): +L5
    phases: { 1: 3, 2: 1, 3: 1, 4: 1, 5: 3 }, // C3: L1 full 3-phase; L2-4 single-phase (ST-486: L4 abyssal; ST-517: L5 archon 3-phase)
    phaseAt: [1.0, 0.66, 0.33],       // L1 phase hpFrac thresholds (phase i while f in [at[i+1], at[i]))
    posture: [1.0, 1.14, 1.28],       // posture/scale per phaseIndex (the growth read on a phase change)
    weak: { r: 1.4, orbitR: 4.0, armTime: 2.4, teleTime: 0.8, openTime: 2.2 }, // closed -> tele -> open cycle
    moves: { aimEvery: [2.4, 1.8, 1.3], ringEvery: [99, 3.5, 2.2] }, // per-tier cadence (99 = no ring in phase 0)
    singlePhaseMoveTier: 1,           // L2/L3 (1 phase) run the tier-1 move set (aimed + ring)
    score: { 1: 1000, 2: 1400, 3: 2000, 4: 2600, 5: 3400 },
    splitCount: 4,        // M rocks on death
    splitSize: 'M',
    abyssal: {  // ST-486 (E69): L4 "Necro Reef" final boss (kind stays 'monolith'; retint/posture Option A, 0 new tris).
      // body/core/rim = the necro-reef magenta identity (distinct from monolith purple / splicer teal / prime gold).
      // Spawn move set: summon reinforcements at the rim (phantom/bulwark alternating); field maxConcurrent self-caps (phantom 2 / bulwark 1).
      spawnEvery: 6.0, spawnFirst: 5.0, body: 0xd12b7a, core: 0xff4d9e, rim: 0x7a1048
    },
    archon: {  // ST-519 (E75): L5 "Zenith Spire" final boss (kind stays 'monolith'; archon GLB remesh in bossMesh.js).
      // body/core/rim = the zenith violet-indigo identity (distinct from monolith purple 259.1 / abyssal magenta / prime gold / splicer teal).
      // P0 "CROWN" aimed-only (ringEvery 99); summons begin at the P1 "HALO" transition (deterministic, no RNG draw).
      moves: { aimEvery: [3.0, 2.2, 1.5], ringEvery: [99, 4.0, 2.8] },
      spawnEvery: 7.0, spawnFirst: 4.0, body: 0x723f8c, core: 0xa78bfa, rim: 0x2a2150, renderLumaGain: 2.6 // I553 FROZEN WITH MEASUREMENT (audit .evidence/I553/luma_i553p4.json; 4 tuning passes): body base 0x483f7a tuned R 72 -> 114 (0x723f8c) to land hue; gain 5.5 -> 2.6 to land p50. sky p50 88.75 hue 280.9 (band [80,96] / [274,286]); min dhue 21.80 vs boss 259.1 (>= 15.23); E57 clear
    }
  },
  campaign: { warpDuration: 1.6 } // deterministic frozen-sim warp timer (no RNG draws)
};

