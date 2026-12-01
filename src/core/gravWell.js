// ST-728 (E132): GRAVITY WELL - band-4 "The Meridian" (w50+) signature
// hazard: "the well tugs". Every 18-28 s (seeded) a telegraphed off-center
// well (anchor d 6-18 from origin, >= 10 from the ship) telegraphs 1.2 s
// (no pull), then TUGS the ship at a constant 2.2 u/s for 4.0 s while it is
// within radius 12 (toward the anchor; the well is a force, not a wall).
// ONE hit per well: crossing the core (r 3.0) costs a life (invuln-gated in
// game.js; knock FROM the well). Bullets pass through (no collision with
// projectiles). Endless-only: campaign + replay stay NEUTRAL (the endless
// gate in game.js).
//
// Lifecycle: idle (18-28 s seeded rearm) -> telegraph (1.2 s, no pull) ->
// active (4.0 s pull) -> idle + rearm.
//
// RNG: the constructor draws NOTHING (lazy arm on the first eligible step -
// tide/storm/gate pattern), so the World-construction stream stays
// byte-identical for every unit-test pin. Each cycle draws exactly THREE
// numbers: the rearm interval and the spawn anchor (angle + distance); the
// minDistFromShip re-roll is the vortex precedent and consumes extra draws
// only when triggered.
import { v2 } from "./math.js";

const TAU = Math.PI * 2;

export class GravWellField {
  constructor(rng, cfg) {
    this.rng = rng;
    this.cfg = cfg;
    this.phase = "idle";    // idle | telegraph | active
    this.pos = v2(0, 0);    // the anchor (pull target)
    this.timer = 0;         // phase countdown (s)
    this.nextIn = 0;        // idle countdown to the next well (s)
    this.hitDone = false;   // one core hit per well
    this.armed = false;     // ctor draws nothing; the first eligible step arms
    this.wells = 0;         // number of wells run
    this.pending = [];      // events to drain
  }

  /** Roll a fresh idle countdown from the seeded interval band (1 draw). */
  rearm() {
    const c = this.cfg.gravWell;
    this.nextIn = this.rng.range(c.intervalMin, c.intervalMax);
    this.armed = true;
  }

  reset() {
    this.phase = "idle";
    this.pos = v2(0, 0);
    this.timer = 0;
    this.nextIn = 0;
    this.hitDone = false;
    this.wells = 0;
    this.pending.length = 0;
    this.rearm(); // fresh in-band countdown (tide precedent; the app re-seeds after every reset)
  }

  eligible(wave) {
    const c = this.cfg.gravWell;
    return wave >= c.firstWave; // band 4 is open-ended (no lastWave)
  }

  /** Test/smoke hook: force an ACTIVE well at (x, y). NO rng draw. */
  forceWell(x, y) {
    this.pos = v2(x, y);
    this.phase = "active";
    this.timer = this.cfg.gravWell.duration;
    this.hitDone = false;
  }

  drain() { const e = this.pending; this.pending = []; return e; }

  /** Advance the well. @param {{wave:number, shipPos:{x:number,y:number}}} ctx
   *  @returns {{pull:{x:number,y:number}|null, hit:{x:number,y:number}|null, events:Array}} */
  step(dt, ctx) {
    const c = this.cfg.gravWell;
    let pull = null;
    let hit = null;
    // Band entry/exit: a live well ends immediately once the wave leaves the
    // w50+ band (open-ended, so this only matters for w<50 exits).
    if (this.phase !== "idle" && !this.eligible(ctx.wave)) {
      this.pending.push({ type: "gravWellEnd", data: { pos: { x: this.pos.x, y: this.pos.y } } });
      this.phase = "idle";
      this.armed = false;
      const events = this.drain();
      return { pull: null, hit: null, events };
    }
    if (this.phase === "idle") {
      if (this.eligible(ctx.wave)) {
        if (!this.armed) this.rearm();
        this.nextIn -= dt;
        if (this.nextIn <= 0) this.spawn(ctx);
      }
    } else if (this.phase === "telegraph") {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.phase = "active";
        this.timer = c.duration;
        this.hitDone = false;
        this.pending.push({ type: "gravWellStart", data: { pos: { x: this.pos.x, y: this.pos.y } } });
      }
    } else if (this.phase === "active") {
      this.timer -= dt;
      const sx = this.pos.x - ctx.shipPos.x, sy = this.pos.y - ctx.shipPos.y;
      const sd = Math.hypot(sx, sy);
      if (sd < c.radius && sd > 0) {
        const s = c.pullShip / sd;
        pull = { x: sx * s, y: sy * s };
      }
      if (!this.hitDone && sd < c.coreR) {
        this.hitDone = true;
        hit = v2(this.pos.x, this.pos.y); // knock FROM the well
      }
      if (this.timer <= 0) {
        this.phase = "idle";
        this.pending.push({ type: "gravWellEnd", data: { pos: { x: this.pos.x, y: this.pos.y } } });
        this.rearm();
      }
    }
    const events = this.drain();
    return { pull, hit, events };
  }

  /** Roll the next well: anchor angle + distance from origin (2 draws).
   *  The minDistFromShip re-roll is the vortex precedent (bounded tries). */
  spawn(ctx) {
    const c = this.cfg.gravWell;
    let px = 0, py = 0, tries = 0;
    do {
      const a = this.rng.next() * TAU;
      const d = this.rng.range(c.anchorMin, c.anchorMax);
      px = Math.cos(a) * d;
      py = Math.sin(a) * d;
      tries++;
    } while (Math.hypot(px - ctx.shipPos.x, py - ctx.shipPos.y) < c.minDistFromShip && tries < 10);
    this.pos = v2(px, py);
    this.phase = "telegraph";
    this.timer = c.telegraph;
    this.wells += 1;
    this.pending.push({ type: "gravWellTelegraph", data: { pos: { x: px, y: py }, in: c.telegraph } });
  }
}
