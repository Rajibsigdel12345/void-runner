// ST-705: energy storm - a periodic DAMAGE strike. Pure core: no DOM, no three.
// The band-2 "deep void" hazard (w24): it telegraphs a point on the floor
// (cold register), then strikes a small disc there - one ship hit if you are
// under it. The counter-hazard to the ST-059 vortex (pull IN) and ST-690 rift
// (push OUT): the storm is a damage source, not a force, and it always leaves
// room to dodge (the strike center stays minDistFromShip away when it
// telegraphs). No rocks are passed in (ctx) - the storm does not move rocks.
// Lifecycle: idle (scheduling) -> telegraph (ring grows, cold) -> strike
// (bolt + flash, one hit) -> idle. The field consumes at report time; the
// ship's ~2s post-hit invulnerability is much longer than a 0.5s strike, so a
// strike can land at most once.
//
// RNG: the constructor draws NOTHING from the shared run rng (lazy arm on the
// first eligible step). This keeps the World-construction stream byte-identical
// to the pre-storm baseline for every unit-test pin; the storm's own draws only
// happen at w24+ step time, far past the causal/playframe pin windows.
import { v2 } from "./math.js";

export class StormField {
  constructor(rng, cfg) {
    this.rng = rng;
    this.cfg = cfg;
    this.phase = "idle";
    this.pos = v2(0, 0);
    this.timer = 0;      // phase countdown (telegraph / strike)
    this.nextIn = 0;     // idle countdown to the next telegraph
    this.armed = false;  // ctor draws nothing; the first eligible step arms
    this.hitDone = false; // one ship hit per strike (consumed at report)
    this.pending = [];   // events to drain
    this.strikes = 0;    // number of strikes landed
  }

  /** Roll a fresh idle countdown from the seeded interval band. */
  rearm() {
    const c = this.cfg.storm;
    this.timer = 0;
    this.nextIn = this.rng.range(c.intervalMin, c.intervalMax);
    this.armed = true;
  }

  reset() {
    this.phase = "idle";
    this.pos = v2(0, 0);
    this.hitDone = false;
    this.pending.length = 0;
    this.strikes = 0;
    this.rearm(); // fresh in-band countdown (rift precedent; the app re-seeds after every reset)
  }

  /** Test hook: force a strike at (x, y), skipping scheduling. */
  strikeAt(x, y) {
    this.phase = "strike";
    this.pos = v2(x, y);
    this.timer = this.cfg.storm.strikeDur;
    this.hitDone = false;
  }

  eligible(wave) { return wave >= this.cfg.storm.firstWave; }

  drain() { const e = this.pending; this.pending = []; return e; }

  /**
   * Advance the storm. Damage hazard only: one ship hit when the ship is under
   * an active strike and has not already been hit by this strike.
   * @param {number} dt seconds
   * @param {{wave:number, shipPos:{x:number,y:number}}} ctx
   * @returns {{hit:{x:number,y:number}|null, events:Array}}
   */
  step(dt, ctx) {
    const c = this.cfg.storm;
    let hit = null;
    if (this.phase === "idle") {
      if (this.eligible(ctx.wave)) {
        if (!this.armed) this.rearm();
        this.nextIn -= dt;
        if (this.nextIn <= 0) this.spawn(ctx);
      }
    } else if (this.phase === "telegraph") {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.phase = "strike";
        this.timer = c.strikeDur;
        this.hitDone = false;
        this.pending.push({ type: "stormStart", data: { pos: { x: this.pos.x, y: this.pos.y } } });
      }
    } else if (this.phase === "strike") {
      this.timer -= dt;
      if (!this.hitDone) {
        const sx = ctx.shipPos.x - this.pos.x, sy = ctx.shipPos.y - this.pos.y;
        const sd = Math.hypot(sx, sy);
        if (sd < c.radius) {
          this.hitDone = true;
          this.strikes += 1;
          hit = { x: this.pos.x, y: this.pos.y };
        }
      }
      if (this.timer <= 0) {
        this.phase = "idle";
        this.pending.push({ type: "stormEnd", data: { pos: { x: this.pos.x, y: this.pos.y } } });
        this.rearm();
      }
    }
    const events = this.drain();
    return { hit, events };
  }

  /** Pick a deterministic, fair strike: disc fully inside the arena, center at
   * least minDistFromShip from the ship (re-rolled, bounded tries). */
  spawn(ctx) {
    const c = this.cfg.storm;
    const R = this.cfg.arena.radius - c.radius - 4;
    let px = 0, py = 0, tries = 0;
    do {
      const a = this.rng.next() * Math.PI * 2;
      const d = this.rng.next() * Math.max(0, R);
      px = Math.cos(a) * d;
      py = Math.sin(a) * d;
      tries++;
    } while (Math.hypot(px - ctx.shipPos.x, py - ctx.shipPos.y) < c.minDistFromShip && tries < 10);
    this.pos = v2(px, py);
    this.phase = "telegraph";
    this.timer = c.telegraph;
    this.hitDone = false;
    this.pending.push({ type: "stormTelegraph", data: { pos: { x: px, y: py }, in: c.telegraph } });
  }
}
