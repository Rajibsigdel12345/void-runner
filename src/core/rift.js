// ST-690: gravitational rift - a periodic REPULSION field. Pure core: no DOM, no three.
// The counter-verb to the ST-059 vortex (w8 pull IN, cold register): the rift
// (w20, push OUT, ember register) pushes the ship and rocks AWAY from its center
// for a few seconds. Pressure hazard, not a damage source; always dodgeable.
// Lifecycle: idle (scheduling) -> telegraph (ring grows + color-shifts) -> active
// (push) -> idle. The rift mutates rock velocities in place and reports a ship
// push vector; World applies the ship push and drains the emitted events.
import { v2 } from "./math.js";

export class RiftField {
  constructor(rng, cfg) {
    this.rng = rng;
    this.cfg = cfg;
    this.phase = "idle";
    this.pos = v2(0, 0);
    this.timer = 0;      // phase countdown (telegraph / active)
    this.nextIn = 0;     // idle countdown to the next telegraph
    this.pending = [];   // events to drain
    this.rolls = 0;      // number of times a rift has engaged
    this.rearm();
  }

  /** Roll a fresh idle countdown from the seeded interval band. */
  rearm() {
    const c = this.cfg.rift;
    this.timer = 0;
    this.nextIn = this.rng.range(c.intervalMin, c.intervalMax);
  }

  reset() {
    this.phase = "idle";
    this.pos = v2(0, 0);
    this.pending.length = 0;
    this.rolls = 0;
    this.rearm();
  }

  /** Test/future hook: force an active rift at (x, y), skipping scheduling. */
  activateAt(x, y) {
    this.phase = "active";
    this.pos = v2(x, y);
    this.timer = this.cfg.rift.duration;
  }

  eligible(wave) { return wave >= this.cfg.rift.firstWave; }

  drain() { const e = this.pending; this.pending = []; return e; }

  /**
   * Advance the rift. Mutates rock velocities in place (rocks inside the
   * radius are accelerated AWAY from the center).
   * @param {number} dt seconds
   * @param {{wave:number, shipPos:{x:number,y:number}, rocks:Array}} ctx
   * @returns {{push:{x:number,y:number}|null, events:Array}} push is the
   *   acceleration World should add to the ship this step (null when the ship
   *   is outside the radius or the rift is not active).
   */
  step(dt, ctx) {
    const c = this.cfg.rift;
    let push = null;
    if (this.phase === "idle") {
      if (this.eligible(ctx.wave)) {
        this.nextIn -= dt;
        if (this.nextIn <= 0) this.spawn(ctx);
      }
    } else if (this.phase === "telegraph") {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.phase = "active";
        this.timer = c.duration;
        this.pending.push({ type: "riftStart", data: { pos: { x: this.pos.x, y: this.pos.y } } });
      }
    } else if (this.phase === "active") {
      this.timer -= dt;
      const R = c.radius;
      for (const r of ctx.rocks) {
        if (r.dead) continue;
        const dx = r.pos.x - this.pos.x, dy = r.pos.y - this.pos.y; // OUTWARD (the vortex flips this)
        const d = Math.hypot(dx, dy);
        if (d >= R || d === 0) continue;
        const s = (c.pushRocks / d) * dt;
        r.vel.x += dx * s;
        r.vel.y += dy * s;
      }
      const sx = ctx.shipPos.x - this.pos.x, sy = ctx.shipPos.y - this.pos.y; // OUTWARD
      const sd = Math.hypot(sx, sy);
      if (sd < R && sd > 0) {
        const s = c.pushShip / sd;
        push = { x: sx * s, y: sy * s };
      }
      if (this.timer <= 0) {
        this.phase = "idle";
        this.pending.push({ type: "riftEnd", data: { pos: { x: this.pos.x, y: this.pos.y } } });
        this.rearm();
      }
    }
    const events = this.drain();
    return { push, events };
  }

  /** Pick a deterministic, fair spawn: disk fully inside the arena, center at
   * least minDistFromShip from the ship (re-rolled, bounded tries). */
  spawn(ctx) {
    const c = this.cfg.rift;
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
    this.rolls += 1;
    this.pending.push({ type: "riftTelegraph", data: { pos: { x: px, y: py }, in: c.telegraph } });
  }
}
