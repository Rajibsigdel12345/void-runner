# Void Runner --- Arcade Polish Improvement Roadmap

**Product direction:** Arcade survival shooter\
**Primary priority:** Polish\
**Document purpose:** Give implementation agents and contributors a
clear, ordered direction for improving the existing game without
expanding its feature scope.

------------------------------------------------------------------------

## 1. Product direction

Void Runner should be developed as a focused, replayable arcade survival
shooter.

The immediate objective is not to add more systems, enemies, weapons, or
progression. It is to make the existing game feel:

-   **Immediately engaging:** Players understand the objective and can
    start playing quickly.
-   **Responsive:** Movement, aiming, firing, and dodging feel precise.
-   **Satisfying:** Hits, kills, asteroid splits, explosions, and
    pickups have clear feedback.
-   **Readable:** Players can distinguish threats and important
    information during intense encounters.
-   **Fair:** Difficulty rises progressively, and deaths feel
    understandable rather than unavoidable.
-   **Replayable:** Players are motivated to try again and improve their
    score.

### Core design principle

**Polish the existing gameplay loop before expanding it.**

Treat new gameplay features as out of scope unless they are necessary to
fix a demonstrated problem in the current experience.

------------------------------------------------------------------------

## 2. Scope and priorities

Work in the following order. Complete and validate each phase before
moving to the next.

  -----------------------------------------------------------------------
  Priority                Phase                   Main objective
  ----------------------- ----------------------- -----------------------
  P0                      Combat feel and         Make moment-to-moment
                          responsiveness          gameplay satisfying

  P0                      Difficulty and arcade   Remove abrupt or unfair
                          balance                 difficulty spikes

  P1                      Visual clarity and HUD  Improve threat
                                                  recognition and
                                                  information hierarchy

  P1                      Onboarding and          Make controls and
                          first-run experience    objectives easy to
                                                  understand

  P2                      Audio and presentation  Improve feedback,
                                                  atmosphere, and sound
                                                  hierarchy

  P2                      Performance and         Ensure reliable
                          cross-device QA         performance and
                                                  controls
  -----------------------------------------------------------------------

Do not implement all phases in one large change. Use small, reviewable
commits and test each phase independently.

------------------------------------------------------------------------

## 3. Phase 1 --- Combat feel and responsiveness (P0)

### Objective

Improve the tactile and visual response of the existing combat mechanics
without changing their underlying balance unnecessarily.

### Areas to inspect and improve

1.  **Weapon firing**
    -   Ensure firing input responds immediately.
    -   Improve muzzle flash, projectile trails, and firing feedback
        where appropriate.
    -   Synchronize firing effects and audio with actual shots.
    -   Avoid effects that obscure aiming or incoming threats.
2.  **Hit feedback**
    -   Make hits on asteroids and enemies visually distinguishable.
    -   Ensure damage feedback is readable at normal gameplay speed.
    -   Avoid excessive flashing or effects that make the screen
        difficult to parse.
3.  **Destruction and fragmentation**
    -   Make asteroid destruction and splitting feel impactful.
    -   Use appropriately scaled debris and particle effects.
    -   Ensure effects communicate object destruction without hiding
        newly spawned fragments.
4.  **Player damage**
    -   Make player damage immediately recognizable.
    -   Review damage flash, invulnerability feedback, and any hit
        animation.
    -   Preserve visibility of nearby threats during the damage
        response.
    -   Verify that repeated hits during invulnerability behave
        consistently.
5.  **Power-up collection**
    -   Give collection a distinct visual and audio response.
    -   Make the acquired effect and remaining duration easy to
        identify.
    -   Avoid excessive screen effects when multiple pickups occur close
        together.
6.  **Screen shake and impact**
    -   Use restrained screen shake for major events such as player
        damage, large asteroid destruction, and boss impacts.
    -   Scale intensity by event importance.
    -   Avoid continuous or disorienting camera movement.
    -   Respect reduced-motion or accessibility settings if the project
        supports them.

### Acceptance criteria

-   Ordinary kills provide clear feedback without excessive effects.
-   Large asteroid destruction feels more substantial than a small
    asteroid kill.
-   Boss damage is distinguishable from ordinary enemy hits.
-   Player damage is immediately recognizable.
-   Effects remain readable during high-density encounters.
-   Input responsiveness is not degraded by visual or audio effects.

### Implementation constraint

Do not change weapon damage, fire rate, enemy health, or other balance
values merely to make combat feel more satisfying. Keep presentation
changes separate from mechanical tuning.

------------------------------------------------------------------------

## 4. Phase 2 --- Difficulty and arcade balance (P0)

### Objective

Make difficulty escalation challenging, understandable, and fair across
a complete run.

### Known investigation target

Earlier automated playtesting identified the transition from wave 5 to
wave 6 as a potential difficulty cliff. Reproduce and investigate this
transition before changing values.

The earlier report described a fast modifier after the wave-5 boss, high
object density, and clustered hits as contributing factors. Treat these
as hypotheses to validate against the current implementation, not as
proven root causes.

### Areas to inspect and improve

1.  **Boss-to-wave transition**
    -   Review the time between boss defeat and the next wave's
        pressure.
    -   Consider a short recovery window if the player is immediately
        overwhelmed.
    -   Ensure the transition communicates clearly that the next wave
        has begun.
2.  **Spawn density**
    -   Inspect maximum simultaneous rocks and enemies.
    -   Review how large asteroids split and how fragments affect object
        density.
    -   Ensure spawn limits account for the actual threat level, not
        just object count.
3.  **Modifier combinations**
    -   Review combinations such as fast movement, smaller objects,
        inward spawns, and larger enemies.
    -   Avoid combinations that create unavoidable situations.
    -   Make active modifiers visible and understandable.
4.  **Spawn fairness**
    -   Check whether threats can appear too close to the player.
    -   Check whether the player has a reasonable escape path after a
        spawn.
    -   Avoid spawn patterns that trap the player against arena
        boundaries.
5.  **Damage and recovery**
    -   Review player invulnerability duration and feedback.
    -   Check whether multiple collisions can cause confusing or
        effectively simultaneous damage.
    -   Ensure recovery opportunities exist after particularly demanding
        encounters.
6.  **Power-up economy**
    -   Review drop frequency and distribution.
    -   Determine whether drops arrive when they can meaningfully help.
    -   Avoid relying on random drops to make an otherwise unfair
        encounter survivable.
7.  **Late-wave scaling**
    -   Prefer meaningful combinations of enemy behaviors over simply
        increasing the number of objects.
    -   Check whether difficulty continues to rise at a manageable rate.

### Acceptance criteria

-   No unexplained difficulty cliff immediately after a boss.
-   Players have a reasonable opportunity to recover after demanding
    encounters.
-   Difficulty rises progressively.
-   Spawn patterns leave reasonable opportunities to react and evade.
-   Deaths can be explained by identifiable gameplay situations.
-   Modifier combinations create variety without routinely creating
    unavoidable damage.

### Testing requirement

Run repeatable tests across multiple seeds and player profiles. Do not
balance the game against a single successful or failed run.

Include at least: - A casual profile that aims and fires simply, with
limited evasion. - A skilled profile that aims deliberately and actively
evades. - Human playtests, because automated agents cannot reliably
judge perceived fairness or fun.

Record wave reached, survival time, score, deaths, boss completion time,
modifier sequence, and relevant spawn density.

------------------------------------------------------------------------

## 5. Phase 3 --- Visual clarity and HUD polish (P1)

### Objective

Preserve the existing visual identity while improving readability and
visual hierarchy.

### Areas to inspect and improve

1.  **Threat recognition**
    -   Ensure enemies and hazards have distinct silhouettes and
        movement patterns.
    -   Make dangerous attacks recognizable before they connect.
    -   Ensure projectiles are distinguishable from background effects.
2.  **Visual hierarchy**
    -   Keep score, lives, wave, combo, and active power-ups readable.
    -   Give the most time-sensitive information appropriate prominence.
    -   Avoid competing animations in multiple HUD areas at once.
3.  **Combo feedback**
    -   Make combo progression rewarding but restrained.
    -   Ensure combo changes do not obscure combat.
    -   Make combo expiration understandable.
4.  **Boss presentation**
    -   Make boss health and damage state easy to understand.
    -   Communicate phase changes and major attacks clearly.
    -   Distinguish boss events from ordinary wave events.
5.  **Modifiers and notifications**
    -   Make active modifiers visible during play.
    -   Announce important changes without blocking the play area.
    -   Ensure notifications disappear or settle into a persistent
        indicator appropriately.
6.  **Small-screen readability**
    -   Check HUD spacing, scaling, and safe areas on mobile.
    -   Ensure touch controls do not cover critical gameplay
        information.

### Acceptance criteria

-   Players can identify the most dangerous nearby threat quickly.
-   Important HUD information remains readable during intense
    encounters.
-   Visual effects do not hide hazards or projectiles.
-   Boss state and active modifiers are understandable without
    consulting external documentation.
-   The interface works at common desktop and mobile aspect ratios.

------------------------------------------------------------------------

## 6. Phase 4 --- Onboarding and first-run experience (P1)

### Objective

Let a new player understand the objective and basic controls without
reading the repository README.

### Areas to inspect and improve

1.  **First-run tutorial**
    -   Keep the tutorial short and focused on essential actions.
    -   Teach movement, aiming, firing, and relevant survival mechanics.
    -   Prefer showing controls in context rather than presenting a long
        instruction screen.
    -   Allow experienced players to skip or dismiss the tutorial.
2.  **Desktop controls**
    -   Ensure displayed instructions match actual keyboard and mouse
        behavior.
    -   Check that pause, restart, and other important actions are
        discoverable.
3.  **Mobile controls**
    -   Update tutorial instructions to match the current
        implementation.
    -   The documented control model previously differed from the
        implementation: the implementation used left-side drag for
        thrust, right-side drag for aiming, and a dedicated fire button,
        with fire-button dragging also adjusting aim.
    -   Verify the current source before changing documentation or
        tutorial text.
    -   Test on real touch devices, not only synthetic touch emulation.
4.  **Game flow**
    -   Make start, pause, resume, game over, and restart states clear.
    -   Make restarting a run quick and reliable.
    -   Ensure tutorial and pause overlays do not leave gameplay input
        stuck.
5.  **Documentation consistency**
    -   Keep README, in-game tutorial, and control documentation
        synchronized.
    -   Treat the actual input implementation as the source of truth.

### Acceptance criteria

-   A new player can begin playing without reading external
    documentation.
-   Desktop and mobile instructions match actual controls.
-   Tutorial overlays do not interfere with gameplay input.
-   Pause and restart behavior is clear and reliable.

------------------------------------------------------------------------

## 7. Phase 5 --- Audio and presentation (P2)

### Objective

Use audio to reinforce gameplay events, communicate danger, and create
an arcade rhythm.

### Areas to inspect and improve

-   Distinguish weapon firing, asteroid hits, destruction, enemy kills,
    power-ups, player damage, and boss events.
-   Ensure important gameplay events are audible above ambient music.
-   Avoid irritating repetition during sustained firing or dense combat.
-   Add or refine music progression as waves intensify, if appropriate
    to the existing audio design.
-   Provide separate music and sound-effect volume controls.
-   Verify audio behavior after pause, restart, game over, and
    browser-tab switching.
-   Prevent sounds from continuing after their associated gameplay state
    has ended.

### Acceptance criteria

-   Important gameplay events can be recognized through sound.
-   Repeated effects do not become fatiguing.
-   Volume controls work consistently.
-   No stuck or unintended audio remains after state transitions.

------------------------------------------------------------------------

## 8. Phase 6 --- Performance and cross-device QA (P2)

### Objective

Make performance consistent during startup, ordinary gameplay, and
high-density encounters.

### Known investigation target

An earlier performance profile reported reasonable steady-state frame
times but a much slower first gameplay frame. Investigate resource
initialization and first-use GPU work before changing rendering
architecture.

### Areas to inspect and improve

1.  **Startup and first frame**
    -   Profile the first gameplay frame.
    -   Identify expensive shader compilation, texture upload, model
        loading, and GPU resource creation.
    -   Consider a loading or warmup stage where appropriate.
    -   Do not hide long loading times behind an unresponsive screen.
2.  **Steady-state performance**
    -   Profile ordinary and high-density waves.
    -   Check frame-time percentiles, not only average FPS.
    -   Verify that particle effects and object counts remain within
        practical budgets.
3.  **Memory and cleanup**
    -   Check object pooling and disposal.
    -   Verify that destroyed entities release associated resources
        correctly.
    -   Run repeated start/restart/game-over cycles and monitor memory
        growth.
4.  **Input and viewport**
    -   Test resizing, orientation changes, and common aspect ratios.
    -   Check touch input on real devices.
    -   Verify browser focus and tab visibility behavior.
5.  **Hardware coverage**
    -   Test a representative integrated GPU.
    -   Test at least one lower-powered mobile device if mobile support
        is a release target.
    -   Record device, browser, resolution, and performance
        observations.

### Acceptance criteria

-   No major visible stutter when gameplay begins.
-   No significant gameplay stutter during normal or high-density combat
    on target hardware.
-   No progressive memory or performance degradation across repeated
    runs.
-   Controls and HUD work at supported desktop and mobile resolutions.
-   Pause, resume, and tab switching do not break rendering or input.

------------------------------------------------------------------------

## 9. Release-quality gates

Use these gates to decide whether the polish pass is complete.

  -----------------------------------------------------------------------
  Area                                Release gate
  ----------------------------------- -----------------------------------
  Startup                             No major visible stutter when
                                      gameplay begins

  Controls                            No missed or delayed input under
                                      normal conditions

  Combat feedback                     Important hits, kills, damage, and
                                      pickups have clear feedback

  Difficulty                          No unexplained difficulty cliffs

  Spawn fairness                      No routinely unavoidable spawn
                                      situations

  HUD                                 Score, lives, wave, combo, and
                                      power-ups remain readable

  Onboarding                          New players can understand the
                                      objective and basic controls

  Mobile                              Real-device touch controls pass
                                      testing if mobile is supported

  Stability                           No crashes or progressive
                                      degradation during repeated runs

  Audio                               No stuck, missing, or excessively
                                      repeated critical sounds

  Replay                              Restarting a run is quick and
                                      reliable
  -----------------------------------------------------------------------

These are proposed gates. Measure the current build before marking any
item as passed or failed.

------------------------------------------------------------------------

## 10. Explicitly out of scope during the polish pass

Unless a demonstrated defect requires a change, do not spend this phase
implementing:

-   New enemy types.
-   New bosses.
-   Additional weapons.
-   New progression systems.
-   Multiplayer.
-   Large-scale campaign mechanics.
-   More complicated meta-progression.
-   Cosmetic unlock systems.

Revisit these ideas after the core arcade experience passes the quality
gates.

------------------------------------------------------------------------

## 11. Engineering workflow for implementation agents

Every improvement should follow this workflow:

1.  **Inspect before changing**
    -   Read the relevant source files and existing tests.
    -   Trace the behavior from input or game event through simulation
        and rendering.
    -   Identify the actual cause of the issue.
    -   Do not assume older documentation still describes the current
        implementation.
2.  **Establish a baseline**
    -   Record current behavior and relevant metrics.
    -   Reproduce the issue when possible.
    -   Add a focused test or reproducible test scenario.
3.  **Make a narrow change**
    -   Avoid unrelated refactors.
    -   Keep presentation changes separate from balance changes.
    -   Preserve deterministic simulation and replay behavior where
        applicable.
    -   Preserve existing architecture unless there is a demonstrated
        reason to change it.
4.  **Validate**
    -   Run relevant automated tests.
    -   Run the full test suite when practical.
    -   Test representative gameplay scenarios.
    -   Check desktop and mobile behavior where affected.
    -   Compare performance against the baseline.
5.  **Report**
    -   State the files changed.
    -   Explain the root cause and the change.
    -   List tests executed and their results.
    -   Record before/after measurements where applicable.
    -   Disclose anything not tested, especially real-device behavior.

### Guardrails

-   Do not claim a feature or bug is fixed without validation.
-   Do not weaken tests merely to make a change pass.
-   Do not introduce random balance changes without a reproducible
    reason.
-   Do not add visual effects that reduce threat readability or cause
    performance regressions.
-   Do not change deterministic gameplay behavior unintentionally.
-   Do not combine multiple phases into one large implementation task.

------------------------------------------------------------------------

## 12. Recommended first implementation sequence

Start with these tasks:

1.  Audit combat feedback across firing, hits, destruction, player
    damage, and pickups.
2.  Implement the highest-value combat feedback improvements in a
    focused change.
3.  Reproduce and investigate the wave 5-to-6 difficulty transition.
4.  Tune the transition and validate across multiple seeds and player
    profiles.
5.  Review HUD and threat readability during high-density encounters.
6.  Correct tutorial and documentation inconsistencies, especially
    mobile controls.
7.  Complete audio and performance QA.

**Do not begin by adding content.** First make the existing game feel
polished and dependable.

------------------------------------------------------------------------

## 13. Definition of success

The polish pass is successful when a new player can start quickly,
understand what is happening, control the ship reliably, recognize
threats, receive satisfying feedback from combat, and feel that each
death was fair enough to justify another run.

The target is not simply a game with more effects or more content. The
target is a tighter, clearer, more responsive arcade experience built on
the mechanics Void Runner already has.
