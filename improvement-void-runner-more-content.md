# Void Runner — Arcade Content Improvement Roadmap

**Product direction:** Arcade survival shooter  
**Primary priority:** Content  
**Document purpose:** Establish an ordered content-development plan for expanding enemy and encounter variety while preserving Void Runner's arcade identity and existing technical architecture.

---

## 1. Product direction

Void Runner should remain a focused, replayable arcade survival shooter. Content expansion should create new combat decisions and memorable encounters, not simply increase enemy counts, health values, or visual complexity.

The content strategy has five goals:

1. **Variety:** Different enemy combinations require different responses.
2. **Escalation:** Later waves introduce increasingly demanding encounters.
3. **Discovery:** Players encounter new threats, behaviors, and combinations as they progress.
4. **Replayability:** Seeded encounter variation makes successive runs less predictable.
5. **Mastery:** Experienced players can improve through skill, positioning, aiming, and decision-making.

### Core design principle

**Expand the encounter ecosystem before expanding the game's systems.**

Prioritize enemies, wave composition, and bosses before adding more weapons, environments, or game modes.

---

## 2. Scope and priorities

| Priority | Phase | Main objective |
|---|---|---|
| P0 | Enemy roster expansion | Add distinct combat roles |
| P0 | Wave composition and encounter design | Make waves feel intentionally different |
| P0 | Boss variety | Create memorable milestone encounters |
| P1 | Weapons and combat variety | Add distinct tactical choices |
| P1 | Power-ups and temporary abilities | Add short-term run variation |
| P2 | Arena and environmental variety | Give later runs and stages distinct identities |
| P2 | Arcade modes and replayability | Extend the game's replay options |

Complete and validate each phase before moving to the next. Do not implement every proposal automatically; use the design criteria in this document to select additions that solve an actual content gap.

---

## 3. Phase 1 — Enemy roster expansion (P0)

### Objective

Audit the existing enemy roster and add enemies only where they introduce a genuinely different combat role.

The current design already includes asteroids, Mine Drones, Seekers, Stingers, Flyers, and the Monolith boss. Inspect the current source and game design document first; confirm which archetypes are implemented and how they behave before planning additions.

### Candidate enemy concepts

These are proposals, not a requirement to implement all six.

| Enemy concept | Combat role | Intended player response |
|---|---|---|
| Interceptor | Fast flanker | Reposition and track a moving threat |
| Artillery Drone | Ranged pressure | Close distance, dodge aimed shots, or prioritize it |
| Shield Carrier | Defensive support | Break the formation or eliminate the carrier first |
| Splitter | On-death threat multiplication | Manage the fragments created on destruction |
| Disruptor | Temporary combat interference | Prioritize or evade it before its effect becomes costly |
| Armored Brute | Slow, durable pressure | Commit sustained fire or exploit positioning |

### Design requirements

Every new enemy must have:

- A distinct gameplay role, not merely different health or speed.
- A recognizable silhouette and readable movement pattern.
- An understandable attack or threat telegraph.
- A clear counterplay opportunity.
- A meaningful interaction with at least some existing enemies.
- A defined spawn range, behavior parameters, scoring value, and balancing constraints.
- Deterministic behavior compatible with seeded runs and replay systems.

### Acceptance criteria

- Each enemy is recognizable during normal gameplay.
- Each enemy creates a distinct combat decision.
- Its attacks can be understood and reasonably avoided.
- New enemies create interesting combinations with existing enemies.
- No new enemy makes an existing archetype redundant.
- The additional entities do not cause unacceptable performance regressions.

---

## 4. Phase 2 — Wave composition and encounter design (P0)

### Objective

Make waves feel intentionally designed rather than like random increases in object count.

New enemies should be introduced through controlled compositions that teach their behavior before appearing in more demanding combinations.

### Proposed progression bands

These are initial design targets. Reconcile them with the existing wave progression, boss schedule, and difficulty model before implementation.

| Wave range | Encounter direction |
|---|---|
| 1–3 | Basic asteroid survival and introductory threats |
| 4–6 | First enemy combinations and established boss encounter |
| 7–10 | Faster threats, charging enemies, and ranged pressure |
| 11–15 | Multiple enemy roles working together |
| 16–20 | Elite encounters and advanced combinations |
| 21+ | Escalating combinations, modifiers, and sustained pressure |

### Encounter archetypes

- **Swarm:** Many smaller threats that pressure target selection and movement.
- **Ambush:** Threats enter from different directions and test awareness.
- **Hunter:** Pursuing enemies force continuous repositioning.
- **Siege:** Ranged enemies pressure the player from a distance.
- **Survival:** Dense asteroid fields emphasize navigation and target prioritization.
- **Elite:** A smaller number of dangerous enemies require focused responses.
- **Mixed:** Multiple enemy roles complement one another and create layered decisions.

### Encounter-system requirements

- Prefer data-driven encounter definitions over hardcoded wave logic.
- Define eligible enemy types, spawn budgets, timing, density limits, and modifier constraints.
- Preserve seeded reproducibility.
- Support controlled randomness within authored difficulty and composition limits.
- Prevent combinations that create routinely unavoidable damage.
- Provide a way to test an encounter independently of a full run.
- Keep encounter difficulty separate from purely visual presentation.

### Acceptance criteria

- Waves have recognizable identities.
- Different compositions create different tactical situations.
- Spawn composition is controlled rather than purely random.
- Difficulty remains progressive and fair.
- Encounter types can be tested independently.
- Replaying the same seed reproduces the same relevant encounter decisions.

---

## 5. Phase 3 — Boss variety (P0)

### Objective

Make boss encounters feel like distinct arcade milestones rather than ordinary waves with larger health pools.

Preserve the Monolith's existing identity and mechanics unless the audit identifies a specific problem. New bosses should test different skills.

### Proposed boss archetypes

#### 1. The Monolith — Heavy Assault

Retain the existing boss as the heavy assault archetype.

Potential development areas:
- More legible attack patterns.
- Distinct damage or armor phases.
- Better attack telegraphs.
- More meaningful phase transitions.
- Escalation through attack combinations rather than unlimited health inflation.

#### 2. The Brood Carrier — Summoner

A boss that deploys smaller enemies.

Gameplay purpose:
- Forces a choice between damaging the boss and controlling its supporting enemies.
- Creates changing threat density during the encounter.
- Tests target prioritization.

#### 3. The Wraith — Pursuer

A fast boss that repositions and pressures the player.

Gameplay purpose:
- Tests movement, tracking, and aiming.
- Uses targeted attacks and clear repositioning tells.
- Avoids unavoidable contact damage or instant attacks.

#### 4. The Singularity — Area Control

A boss that creates dangerous zones, energy fields, or projectile patterns that restrict movement.

Gameplay purpose:
- Tests arena awareness and route planning.
- Changes safe movement space temporarily.
- Gives the player visible warnings and reasonable escape opportunities.

### Boss design requirements

Every boss must have:

- A distinct combat identity.
- Readable attack telegraphs.
- A defined set of attack patterns and transitions.
- Clear vulnerability and damage feedback.
- A fair counterplay strategy.
- A performance budget for projectiles, effects, and spawned entities.
- Deterministic behavior where required by the replay system.

### Acceptance criteria

- Each boss requires a different strategy.
- Boss attacks are telegraphed and avoidable.
- Phase transitions are understandable.
- Bosses feel like milestones rather than ordinary enemies with more health.
- Difficulty scaling does not rely solely on multiplying health.
- Boss encounters remain performant and reproducible.

---

## 6. Phase 4 — Weapons and combat variety (P1)

### Objective

Add a small number of weapons with distinct tactical purposes. Avoid adding many weapons before the existing weapon progression and balance are understood.

### Candidate weapons

| Weapon | Combat identity | Potential trade-off |
|---|---|---|
| Spread Cannon | Covers a wide firing angle | Lower damage per projectile |
| Railgun | High-damage precision shots | Slower firing or limited penetration |
| Plasma Launcher | Explosive area damage | Slow projectile or firing cadence |
| Homing Missiles | Tracks selected targets | Limited ammunition or cooldown |
| Chain Lightning | Jumps between nearby enemies | Reduced effectiveness against isolated targets |
| Beam Weapon | Sustained damage along a line | Requires tracking and exposure |

Initially select only two or three candidates that fill gaps in the existing weapon system.

### Design requirements

- Each weapon must create a distinct tactical choice.
- Weapon behavior must be readable in crowded encounters.
- Upgrades should produce meaningful, understandable changes.
- No weapon should dominate every encounter.
- Weapon performance must be evaluated against different enemy roles.
- Weapon selection and progression must fit the existing arcade loop.

### Acceptance criteria

- Weapons have distinct tactical purposes.
- No weapon is the obvious best choice in every situation.
- Weapon effects remain readable.
- Upgrades feel meaningful.
- Balance is evaluated across early, middle, and late waves.

---

## 7. Phase 5 — Power-ups and temporary abilities (P1)

### Objective

Add short-term run variation without requiring permanent progression systems.

### Candidate power-ups

| Power-up | Effect |
|---|---|
| Overdrive | Temporarily increases movement speed |
| Overcharge | Temporarily increases weapon damage |
| Nova Burst | Releases a radial energy blast |
| Phase Shift | Briefly allows the player to pass through hazards |
| Drone Companion | Provides temporary supporting fire |
| Magnet Field | Attracts nearby pickups |
| Emergency Shield | Absorbs a limited amount of damage |

### Design requirements

- Each power-up must be understandable immediately.
- Effects need distinct visual and audio identities.
- Duration, charges, and cooldowns must be communicated clearly.
- Power-up interactions must be predictable.
- Drop rates must not determine whether a run is survivable.
- Avoid stacking rules that create unintended invulnerability or excessive damage.

### Acceptance criteria

- Power-ups create interesting short-term decisions.
- Their effects and remaining durations are clear.
- Multiple effects interact predictably.
- Drop frequency does not make survival depend on luck.
- Power-ups do not overwhelm the HUD or combat visuals.

---

## 8. Phase 6 — Arena and environmental variety (P2)

### Objective

Give stages or runs distinct visual identities, introducing environmental mechanics only when they create useful gameplay decisions.

### Candidate environments

| Environment | Visual identity | Possible gameplay mechanic |
|---|---|---|
| Deep Void | Open asteroid field | Baseline combat |
| Nebula | Dense colored space clouds | Limited visibility or visual interference |
| Debris Field | Wreckage and fragments | Additional navigation obstacles |
| Gravitational Rift | Distorted space | Localized movement forces |
| Energy Storm | Electrical phenomena | Periodic, telegraphed hazards |
| Ruined Station | Large structures and debris | Obstacles integrated into the arena |

### Design requirements

- Preserve the readability of enemies and projectiles.
- Introduce environmental mechanics gradually.
- Make hazards visible before they become dangerous.
- Ensure environmental effects do not obscure important combat information.
- Keep simulation and rendering responsibilities separated.
- Profile any additional geometry, particles, and post-processing.

### Acceptance criteria

- Environments have recognizable visual identities.
- Gameplay differences are meaningful but not overwhelming.
- Hazards are telegraphed and avoidable.
- Performance remains stable.
- Environment changes do not make the core controls harder to understand.

---

## 9. Phase 7 — Arcade modes and replayability (P2)

### Objective

Extend replayability after the core encounter ecosystem is established.

The existing design already includes daily seeded runs and shareable results. Audit and strengthen those features before creating overlapping systems.

### Recommended modes

- **Classic Survival:** The primary arcade survival experience.
- **Time Attack:** Score as much as possible within a fixed time.
- **Boss Rush:** Consecutive boss encounters with limited recovery.
- **Daily Challenge:** A shared seeded run with a fixed set of modifiers.
- **Endless Challenge:** Long-term survival with escalating difficulty and leaderboard scoring.

### Design requirements

- Each mode needs a distinct objective and scoring rules.
- Modes should reuse existing systems where possible.
- Daily challenges must be reproducible.
- Score submission and sharing must preserve the project's integrity rules.
- New modes must not fragment development effort before the primary mode is strong.

### Acceptance criteria

- Modes have clearly different objectives.
- Scoring rules are understandable.
- Daily challenges are reproducible.
- Existing replay and score-sharing functionality remains reliable.
- The primary survival mode remains the central experience.

---

## 10. Content quality checklist

Before implementing any proposed addition, answer these questions:

| Question | Required answer |
|---|---|
| Does it introduce a new gameplay decision? | Yes |
| Is its behavior distinguishable from existing content? | Yes |
| Does it fit the arcade gameplay loop? | Yes |
| Can the player understand it quickly? | Yes |
| Does it interact meaningfully with existing content? | Yes |
| Can it be balanced and tested independently? | Yes |
| Does it preserve deterministic behavior where required? | Yes |
| Does it fit performance and readability budgets? | Yes |

Reject additions that only add visual complexity or increase numerical difficulty.

---

## 11. Explicitly out of scope

Do not prioritize these systems during the arcade content expansion:

- Large skill trees.
- Permanent stat progression.
- Complex inventory management.
- Equipment rarity systems.
- Crafting.
- Long narrative campaigns.
- Complicated character classes.
- Multiplayer before the single-player arcade experience is established.

These systems would shift the game's identity and substantially increase implementation and balancing costs.

---

## 12. Engineering workflow for implementation agents

Every content addition should follow this process.

### Step 1 — Audit before designing

- Inspect existing enemy, weapon, wave, boss, and power-up architecture.
- Read the current game design document and relevant implementation.
- Confirm which proposed concepts already exist in some form.
- Identify the actual content gap.
- Reuse existing systems where appropriate.

### Step 2 — Write a compact design specification

For each addition, document:

- Gameplay role and intended player response.
- Movement and attack behavior.
- Telegraphs and counterplay.
- Health, damage, speed, timing, and spawn constraints.
- Scoring and reward behavior.
- Visual and audio requirements.
- Interactions with existing content.
- Performance considerations.
- Test scenarios and acceptance criteria.

### Step 3 — Implement narrowly

- Implement one archetype or coherent encounter change at a time.
- Avoid unrelated refactors.
- Prefer data-driven configuration for enemy and encounter parameters.
- Preserve separation between simulation and rendering.
- Preserve deterministic simulation and seeded replay behavior.
- Use object pooling where appropriate.

### Step 4 — Validate in isolation and in context

- Add automated tests for behavior and deterministic simulation.
- Test the content in isolation.
- Test it in representative wave compositions.
- Test interactions with existing enemies, weapons, and power-ups.
- Measure performance and gameplay impact.
- Run human playtests for perceived fairness and fun.

### Step 5 — Update project documentation

- Update the game design document.
- Update enemy, boss, weapon, and encounter documentation.
- Update control or tutorial documentation only when behavior changes.
- Record balance changes and test results.

### Guardrails

- Do not claim content is complete without validation.
- Do not weaken tests merely to make a change pass.
- Do not introduce random balance changes without repeatable evidence.
- Do not break deterministic replay behavior unintentionally.
- Do not hardcode wave compositions throughout unrelated gameplay code.
- Do not add enemies with indistinguishable gameplay roles.
- Do not combine multiple major content phases into one large implementation task.

---

## 13. Recommended first milestone — Expand the encounter ecosystem

**Milestone priority:** P0

Focus exclusively on the enemy and encounter foundation.

### Tasks

1. Audit the existing enemy roster and confirm implemented behaviors.
2. Identify missing combat roles.
3. Select three new enemy archetypes based on those gaps.
4. Write concise specifications for the selected enemies.
5. Implement the three archetypes individually.
6. Create several intentional wave compositions using existing and new enemies.
7. Introduce one additional boss archetype.
8. Validate the new encounters for variety, fairness, performance, and determinism.

### Explicitly excluded from this milestone

- New weapons.
- New environments.
- New arcade modes.
- Permanent progression systems.
- Large-scale refactoring unrelated to encounter support.

### Milestone exit criteria

The milestone is complete when:

- The new enemies have distinct roles and counterplay.
- Wave compositions create meaningfully different situations.
- The new boss introduces a distinct encounter.
- Repeated seeded tests reproduce the expected encounter behavior.
- New content does not create unacceptable performance regressions.
- Human playtests indicate that the encounters are understandable and fair.

---

## 14. Definition of success

The content expansion is successful when:

- Players encounter a meaningful variety of enemy behaviors.
- Waves have distinct identities rather than feeling like increasingly crowded versions of earlier waves.
- Bosses provide memorable combat encounters.
- Weapons create different tactical opportunities.
- Power-ups introduce interesting short-term decisions.
- Runs remain unpredictable but fair.
- Existing arcade controls and the core survival loop remain easy to understand.
- New content increases replay value without creating unnecessary system complexity.

**Final direction:** Make enemy and encounter variety the first major content investment. A strong arcade shooter becomes replayable when players face different combat situations and must adapt—not simply when the game contains more assets.