# VOID RUNNER — Forward-Flight Redesign & Migration Roadmap

**Document type:** Game design and implementation brief  
**Project:** Void Runner  
**Direction:** Third-person forward-flight arcade space shooter  
**Status:** Proposed design — audit the existing implementation before changing it

---

## 1. Product vision

Transform Void Runner from a circular-arena survival shooter into a third-person, forward-flight arcade space shooter.

The player pilots a combat spacecraft that continuously advances through space while steering freely within a bounded 3D flight volume. The player destroys asteroids and comets, fights hostile spacecraft, collects temporary upgrades, survives increasingly difficult encounters, and confronts major bosses.

The game should feel like an accessible, responsive arcade shooter—not a realistic space-flight simulator.

### Locked design decisions

| Area | Decision |
|---|---|
| Movement | Bounded forward flight |
| Camera | Third-person chase camera |
| Combat | Hybrid: forward-facing weapons, assisted aiming, target lock-on |
| World progression | Procedural forward progression through sectors |
| Encounter structure | Encounter sequences, escalating difficulty, boss milestones |
| Game mode | Single-player arcade survival |
| Replayability | Seeded runs, score chasing, daily challenges |

### Core gameplay loop

1. Automatically advance through space.
2. Steer horizontally and vertically to navigate threats.
3. Destroy asteroids, comets, and hostile spacecraft.
4. Collect power-ups and weapon upgrades.
5. Complete encounters and survive sector transitions.
6. Fight bosses at major progression milestones.
7. Continue into increasingly difficult sectors until destroyed.

---

## 2. Movement — bounded forward flight

### 2.1 Movement model

The ship continuously advances along the world-forward axis. The player controls lateral and vertical positioning within a bounded 3D flight volume.

The player must not be able to reverse the overall direction of travel or fly indefinitely away from the intended route.

| Movement | Behavior |
|---|---|
| Forward | Automatic, continuous progression |
| Backward | No reverse flight; deceleration may be available only as a limited control |
| Left/right | Player-controlled lateral steering |
| Up/down | Player-controlled vertical steering |
| Roll | Ship banks visually in response to steering |
| Boost | Temporary increase in forward speed |
| Boundaries | Soft constraints that prevent leaving the intended flight volume |

Avoid full six-degree-of-freedom flight controls in the initial implementation.

### 2.2 Flight boundaries

The playable region should feel like open space rather than a narrow tunnel or visible arena.

Requirements:

- Allow enough horizontal and vertical movement to dodge large obstacles.
- Prevent the player from escaping encounter spaces.
- Prefer smooth boundary forces over abrupt positional clamping.
- Communicate the available flight space through environmental composition where practical.
- Do not introduce a visible circular arena boundary.

### 2.3 Movement tuning

Expose these values through a centralized configuration:

- Forward speed.
- Lateral and vertical movement speed.
- Steering acceleration and deceleration.
- Steering responsiveness.
- Banking angle and banking response.
- Flight-volume dimensions.
- Boundary force strength.
- Boost duration, cooldown, and speed multiplier.

Use sensible initial defaults, then tune through playtesting. Do not scatter movement constants throughout the codebase.

---

## 3. Camera — third-person chase

The camera follows behind and slightly above the spacecraft.

### Camera requirements

1. Follow the ship using smooth interpolation.
2. Look ahead of the ship so incoming threats are visible.
3. Respond subtly to banking and lateral movement.
4. Keep the ship visible during combat.
5. Avoid excessive camera rotation and unnecessary shake.
6. Avoid clipping through large environmental objects.
7. Keep aiming stable even while the ship and camera are moving.

### Configurable camera parameters

- Follow distance.
- Camera height.
- Look-ahead distance.
- Follow smoothing.
- Banking response.
- Camera shake intensity.
- Field of view.
- Camera collision avoidance.

Do not let camera movement make aiming unpredictable.

### Camera acceptance criteria

- The player can clearly understand the ship's direction.
- Incoming threats are visible early enough to react.
- The ship remains visible during combat and evasive movement.
- Camera movement does not interfere with aiming.
- The camera does not clip through major geometry.

---

## 4. Combat — hybrid targeting

Combat combines forward-facing primary weapons with assisted target acquisition and lock-on secondary weapons.

### 4.1 Primary weapons

Primary weapons are aligned with the ship's forward direction and should be usable without manually selecting a target.

Initial weapon candidates:

| Weapon | Role |
|---|---|
| Twin Cannons | Reliable standard damage |
| Spread Cannon | Hits multiple nearby targets |
| Railgun | High-damage precision attack |
| Plasma Launcher | Area damage against clusters |
| Beam Cannon | Sustained damage against large targets |

Implement the basic cannon first. Add additional primary weapons after the combat loop is validated.

### 4.2 Assisted targeting

The targeting system identifies eligible enemies within a configurable forward targeting cone.

Suggested behavior:

1. Detect eligible targets in the acquisition region.
2. Evaluate candidates using distance, threat, forward alignment, obstruction, and current lock state.
3. Display a clear target indicator.
4. Apply limited aim assistance to primary fire.
5. Allow the player to hold a dedicated input to acquire a missile lock.
6. Maintain a lock briefly unless the target becomes invalid or violates acquisition constraints.

Aim assistance must not eliminate the importance of positioning or player skill.

### 4.3 Secondary weapons

Initial secondary weapon:

- **Homing Missiles:** acquire a target, launch, and pursue it.

Future candidates:

- Rocket Barrage.
- EMP Pulse.
- Nova Burst.
- Defensive Drone.

Do not implement all secondary weapons in the first combat milestone.

### 4.4 Suggested desktop controls

| Action | Suggested input |
|---|---|
| Steer | WASD / arrow keys |
| Aim | Mouse |
| Primary fire | Left mouse button |
| Acquire/hold target lock | Right mouse button |
| Secondary weapon | Space |
| Boost | Shift |
| Pause | Escape |

These are proposed bindings and should be checked against the existing input architecture.

The mouse should support aiming assistance without making the chase camera unstable.

### 4.5 Mobile controls

Use:

- Virtual steering area.
- Dedicated primary-fire button.
- Target-lock control.
- Secondary-weapon button.
- Boost button.
- Pause control.

Controls must have suitable touch sizes, configurable placement where practical, and clear visual feedback. Do not simply shrink the desktop HUD for mobile.

---

## 5. World and encounter structure

Replace the circular-arena wave-spawning model with spatial encounter progression.

Use a hybrid structure:

- **Sectors** define larger progression and environmental identity.
- **Encounters** define moment-to-moment gameplay.
- **Waves** may remain as an internal difficulty/scoring concept.
- **Bosses** act as major progression milestones.

### 5.1 Proposed sectors

#### Sector 1 — Outer Asteroid Belt

Introduces basic asteroid destruction, movement, and enemy fighters.

#### Sector 2 — Comet Graveyard

Introduces faster obstacles, dense asteroid formations, and dangerous comet trajectories.

#### Sector 3 — Abandoned Frontier

Uses derelict stations, defensive drones, wreckage, and environmental hazards.

#### Sector 4 — Enemy-Controlled Territory

Introduces coordinated enemy formations, artillery threats, and elite fighters.

#### Sector 5 — Mothership Territory

Features advanced enemy formations and a major boss encounter.

These are proposed themes, not necessarily five separate handcrafted levels. A sector can be assembled from reusable environment segments and encounter definitions.

### 5.2 Encounter templates

| Encounter | Gameplay |
|---|---|
| Asteroid Corridor | Navigate and destroy incoming rocks |
| Comet Storm | Dodge fast-moving environmental threats |
| Fighter Formation | Destroy coordinated enemy groups |
| Ambush | Survive enemies attacking from multiple directions |
| Artillery Assault | Avoid ranged enemy projectiles |
| Debris Passage | Navigate around large wreckage |
| Elite Squadron | Fight tougher enemy combinations |
| Boss Approach | Survive supporting threats before the boss |
| Boss Battle | Defeat a major enemy with multiple phases |

Encounter definitions should be data-driven where practical. Avoid hardcoding every encounter as a unique script.

---

## 6. Enemy and boss redesign

Adapt existing enemy concepts to the forward-flight model rather than discarding them without an audit.

| Existing enemy or object | Proposed forward-flight behavior |
|---|---|
| Mine Drone | Approaches from ahead and pursues |
| Seeker | Intercepts the player's flight path |
| Stinger | Telegraphs and charges across the flight corridor |
| Flyer | Performs strafing attacks |
| Asteroids | Approach along varied trajectories |
| Golden Asteroid | High-value moving target |
| Monolith | Large boss occupying the forward flight space |

### New enemy candidates

Prioritize these only after the existing roster has been adapted and tested:

1. **Interceptor:** fast flanking fighter.
2. **Artillery Drone:** ranged projectile attacker.
3. **Shield Carrier:** protects nearby enemies.
4. **Splitter:** releases smaller hostile units when destroyed.

### Boss direction

Redesign the Monolith as a major threat occupying the space ahead of the player.

Future boss candidates:

- **Brood Carrier:** launches smaller enemies.
- **Wraith:** rapidly repositions and pursues the player.
- **Singularity:** controls available movement space through environmental hazards.

Bosses should have readable attack sequences, distinct phases, and vulnerability windows or weak points where appropriate. Avoid bosses that simply sit in front of the player with a large health bar.

---

## 7. Progression, score, and rewards

Preserve the arcade scoring identity.

### Score sources

- Asteroid destruction.
- Enemy destruction.
- Precision kills.
- Multi-kills.
- Boss damage and defeat.
- Comet destruction.
- Combo chains.
- Encounter completion bonuses.

### Additional scoring opportunities

- Near-miss bonuses for narrowly avoiding large obstacles.
- Formation destruction bonuses.
- Consecutive target-lock kills.
- Sector completion rewards.
- Risk-based bonus objectives.

Prevent score farming. Reward skilled play and successful encounters rather than repeatedly destroying easily generated targets.

### Run progression

Preserve or adapt:

- Three starting lives, subject to balance testing.
- Temporary power-ups.
- Weapon upgrades.
- Score multipliers.
- Boss milestones.
- Endless survival after the final authored sector.

The game should remain easy to restart and replay.

---

## 8. Technical architecture

The architecture below describes logical responsibilities. It is not a requirement to create every module immediately. First map the existing codebase onto these responsibilities and reuse working systems.

```text
Game
│
├── Core
│   ├── GameState
│   ├── Simulation
│   ├── SeededRandom
│   ├── ScoreSystem
│   ├── ComboSystem
│   └── EventSystem
│
├── Flight
│   ├── ForwardProgression
│   ├── FlightController
│   ├── FlightBounds
│   ├── ShipPhysics
│   └── CameraController
│
├── Combat
│   ├── PrimaryWeapons
│   ├── TargetingSystem
│   ├── LockOnSystem
│   ├── SecondaryWeapons
│   ├── ProjectileSystem
│   └── DamageSystem
│
├── Entities
│   ├── Asteroids
│   ├── Comets
│   ├── Enemies
│   ├── Bosses
│   └── Pickups
│
├── Encounters
│   ├── SectorManager
│   ├── EncounterDirector
│   ├── SpawnManager
│   ├── WaveComposition
│   └── DifficultyDirector
│
├── World
│   ├── EnvironmentManager
│   ├── SegmentGenerator
│   ├── ObstaclePlacement
│   └── EnvironmentEffects
│
└── Rendering
    ├── ShipRenderer
    ├── EntityRenderer
    ├── EffectsRenderer
    ├── HUD
    └── Audio
```

### 8.1 Coordinate system

Choose and document one consistent world-space convention.

Suggested axes:

- X: horizontal flight movement.
- Y: vertical flight movement.
- Z: forward flight progression.

Choose either increasing or decreasing Z as forward and use it consistently throughout movement, spawning, collision, camera, and cleanup logic.

The flight system owns forward progression. Player input controls lateral and vertical positioning.

### 8.2 World streaming

Do not generate the entire world in memory.

Use rolling spatial segments:

1. Generate segments ahead of the player.
2. Populate them with encounter objects.
3. Keep relevant entities active in simulation.
4. Remove or pool entities once they are safely behind the player.
5. Generate subsequent segments using the run seed.

Prevent unbounded entity growth during long sessions.

### 8.3 Determinism and replay

The seeded random system should control:

- Sector composition.
- Segment selection.
- Encounter selection.
- Enemy formations.
- Asteroid and comet trajectories.
- Pickup placement.
- Modifier selection.

Avoid uncontrolled randomness in simulation code. Cosmetic rendering effects may use separate randomness only when they cannot affect gameplay outcomes.

Existing replays may not remain compatible after the simulation changes. Preserve the replay format where practical, but introduce a simulation-version identifier. Never claim that old replays are compatible unless they are verified.

### 8.4 Performance

- Reuse existing object pooling where appropriate.
- Avoid allocating and destroying large numbers of entities every frame.
- Bound the number of active entities and projectiles.
- Use efficient collision broad-phase checks.
- Stream environment segments.
- Profile on target desktop and mobile hardware.
- Keep rendering effects separate from authoritative simulation.

---

## 9. Migration roadmap

Do not ask an autonomous coding agent to rewrite the entire game in one operation. Implement and validate each phase before proceeding.

### Phase 0 — Existing project audit

**Priority: Critical**

Inspect the current implementation and identify what can be reused.

Tasks:

- Map simulation and rendering responsibilities.
- Identify every ring-arena assumption.
- Audit collision and spawning logic.
- Audit deterministic replay.
- Audit player movement and camera behavior.
- Identify tests that depend on arena geometry.
- Identify reusable enemy, weapon, score, combo, power-up, and audio systems.
- Record technical risks and migration dependencies.

**Deliverable:** Migration architecture and dependency map.

**Exit criteria:** A documented decision for every major existing system: preserve, adapt, replace, or remove.

### Phase 1 — Forward-flight prototype

**Priority: Critical**

Implement only the new movement model.

Tasks:

- Continuous forward movement.
- Bounded lateral and vertical steering.
- Third-person chase camera.
- Smooth ship banking.
- Flight-volume boundaries.
- Basic collision with test obstacles.

**Deliverable:** A playable ship flying through an empty 3D environment.

Do not add enemies, progression, sectors, or new weapons yet.

**Exit criteria:**

- Forward movement is continuous and stable.
- Steering is responsive in both axes.
- Flight boundaries work without abrupt snapping.
- Camera follows smoothly and preserves visibility.
- Restart resets the flight state correctly.
- Performance is stable.

### Phase 2 — World and obstacle system

**Priority: Critical**

Tasks:

- Rolling world segments.
- Asteroid spawning and movement.
- Comet trajectories.
- Asteroid fragmentation in forward flight.
- Collision and object cleanup.
- Deterministic segment generation.
- Object pooling and active-entity limits.

**Deliverable:** A playable asteroid and comet navigation experience.

**Exit criteria:** Obstacles spawn predictably, collisions are fair, fragments behave correctly, and the world streams without unbounded growth.

### Phase 3 — Hybrid combat system

**Priority: Critical**

Tasks:

- Forward primary weapons.
- Mouse aiming and limited aim assistance.
- Target acquisition and lock-on.
- Homing missiles.
- Enemy projectiles.
- Damage, destruction, and combat feedback.

**Deliverable:** A complete basic combat loop against asteroids and test enemies.

**Exit criteria:** Firing feels responsive, target selection is understandable, lock-on is reliable, and combat remains readable while steering.

### Phase 4 — Encounter director

**Priority: High**

Tasks:

- Data-driven encounter definitions.
- Enemy formations.
- Spawn budgets.
- Sector progression.
- Difficulty scaling.
- Encounter transitions.
- Safe spawn and telegraph rules.

**Deliverable:** Several playable encounter types.

**Exit criteria:** Encounters are varied, readable, deterministic for a given seed, and fair at the intended difficulty.

### Phase 5 — Enemies and bosses

**Priority: High**

Tasks:

- Adapt existing enemies.
- Implement selected new enemy archetypes.
- Create boss attack patterns.
- Introduce boss phases.
- Test enemy combinations.
- Validate attack telegraphs and off-screen entry behavior.

**Deliverable:** A meaningful enemy ecosystem and at least one complete boss encounter.

**Exit criteria:** Enemy roles are distinct, attacks are readable, and difficulty scales without unavoidable damage spikes.

### Phase 6 — Progression and replayability

**Priority: Medium**

Tasks:

- Sector themes.
- Power-ups.
- Weapon upgrades.
- Score and combo adaptation.
- Daily seeded runs.
- Game-over and restart flow.
- Run summaries and shareable results, if retained from the existing design.

**Deliverable:** A complete replayable arcade run.

**Exit criteria:** A run has a clear beginning, escalating middle, meaningful boss milestones, and a satisfying ending or endless continuation.

### Phase 7 — Polish and release validation

**Priority: Medium**

Tasks:

- Camera and movement refinement.
- Combat feedback.
- Environment polish.
- Audio.
- HUD and onboarding.
- Mobile controls.
- Performance optimization.
- Desktop and mobile testing.
- Regression and deterministic replay testing.

**Deliverable:** Release candidate for the new gameplay direction.

---

## 10. Existing feature migration decisions

| Existing feature | Decision |
|---|---|
| Score system | Preserve and adapt |
| Combo multiplier | Preserve |
| Seeded randomness | Preserve |
| Replay functionality | Preserve, update simulation compatibility |
| Asteroid fragmentation | Preserve and adapt trajectories |
| Golden asteroids | Preserve |
| Existing enemy identities | Preserve where mechanics fit |
| Monolith boss | Redesign spatial behavior |
| Power-ups | Preserve and adapt |
| Weapon progression | Preserve where applicable |
| Ring arena | Remove |
| Circular boundary logic | Replace |
| Old spawn positioning | Replace |
| Old camera assumptions | Replace |

Do not remove a working system merely because it was built for the old arena. Audit its dependencies and retain independent functionality.

---

## 11. Explicitly out of scope for the initial migration

Do not implement these before the forward-flight prototype and basic combat loop are validated:

- Full free-flight simulation.
- Six-degree-of-freedom rotational controls.
- Large open-world space exploration.
- Complex ship customization.
- Multiplayer.
- Elaborate campaign systems.
- Large numbers of new weapons and enemies.
- Permanent skill trees or progression systems unrelated to the arcade run.

The objective is a polished arcade flight experience, not a space simulator.

---

## 12. First vertical slice

Build one complete, small gameplay sequence before migrating all existing content.

1. The player starts in open space.
2. The ship automatically moves forward.
3. The player steers around incoming asteroids.
4. The player shoots asteroids with primary cannons.
5. An enemy fighter formation approaches.
6. The player locks on and destroys enemies with missiles.
7. A comet storm creates a navigation challenge.
8. A mini-boss appears.
9. The player defeats it and receives a score summary.

If this sequence is not satisfying, do not expand the content roster. Fix movement, camera, aiming, collision, and encounter readability first.

### Vertical-slice acceptance criteria

- Movement feels responsive and predictable.
- The chase camera communicates speed and direction.
- Incoming obstacles are visible with enough reaction time.
- Primary fire is responsive.
- Aim assistance is useful but not overpowering.
- Lock-on behavior is clear and reliable.
- Enemy attacks have readable telegraphs.
- Collisions feel fair.
- The encounter has a clear start and end.
- The run can restart cleanly.
- Simulation outcomes are reproducible from the same seed.

---

## 13. Instructions for the coding agent

Use the following execution rules when implementing this redesign:

1. **Audit before editing.** Read the repository, identify the actual architecture, and produce a dependency map before changing code.
2. **Do not assume the design document describes the current code.** Verify all existing systems and behaviors.
3. **Do not rewrite everything.** Preserve working systems and change only what the new flight model requires.
4. **Work phase by phase.** Do not begin a later phase until the current phase meets its exit criteria.
5. **Keep changes small and reviewable.** Avoid unrelated refactoring.
6. **Maintain deterministic simulation.** Use the seeded random system for gameplay-affecting randomness.
7. **Keep simulation authoritative.** Visual effects and camera behavior must not determine gameplay outcomes.
8. **Use configuration for tuning.** Avoid scattering gameplay constants throughout the code.
9. **Test every migration step.** Update tests that encode old arena assumptions and add tests for new flight behavior.
10. **Protect performance.** Use pooling, bounded active entities, and world streaming.
11. **Document decisions.** Record changed architecture, controls, configuration, and known limitations.
12. **Do not add content to hide weak fundamentals.** Validate movement, camera, aiming, collision, and encounter pacing first.

At the end of each phase, report:

- What changed.
- Which existing systems were reused.
- Which systems were replaced.
- Files added, modified, or removed.
- Tests run and their results.
- Performance observations.
- Known bugs and risks.
- Whether the phase's exit criteria are met.
- The next phase's dependencies.

Do not claim a phase is complete merely because the code compiles or tests pass. The gameplay acceptance criteria must also be evaluated.

---

## 14. Final design summary

| Area | Final direction |
|---|---|
| Movement | Bounded forward flight |
| Camera | Third-person chase |
| Combat | Forward weapons + assisted targeting + lock-on |
| World | Procedural forward progression |
| Environments | Themed sectors assembled from reusable segments |
| Encounters | Data-driven spatial encounter sequences |
| Enemies | Adapt existing roster, then expand selectively |
| Bosses | Multi-phase threats ahead of the player |
| Progression | Sectors, encounters, power-ups, score, combos |
| Replayability | Seeded runs and daily challenges |
| First milestone | Forward-flight vertical slice |

## Recommended immediate action

Start with **Phase 0 — Existing project audit**, followed by **Phase 1 — Forward-flight prototype**.

Do not migrate every enemy, boss, weapon, or sector before the new movement and camera feel right. The vertical slice is the validation gate for the entire redesign.