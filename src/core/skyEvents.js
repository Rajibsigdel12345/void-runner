// ST-726 (E130): SKY EVENTS - ambient sky theatre (endless-only, pure VFX,
// zero sim / damage / balance). A PRIVATE seeded sub-RNG rolls rare events
// ABOVE the arena: a COMET streaks a high chord (R 40, world-Y 20, a diameter
// through the center, dur 3.2-4.5 s -> speed 80/dur) or a FLASH blooms low on
// the horizon (R 36-40, world-Y 6, dur 2.5 s). The core only decides WHEN and
// WHAT; the render layer draws. No ship interaction, no bullets, no score, no
// SFX: the sky is scenery.
//
// Lifecycle: idle (14-22 s first, 24-44 s rearm) -> live (age += dt only,
// pure) -> end (emit skyEventEnd; the rearm interval was pre-drawn at spawn).
// Exactly 4 sub-RNG draws per spawn: type, param1, param2, rearm interval.
// The World's own rng stream is NEVER touched (causal-safe even mid-run; the
// app re-seeds after every reset - ionBank precedent).
import { RNG } from "./rng.js";

const SALT = 0x5a5031e0; // sub-stream salt (private stream, ionBank-style lazy arm)
const TAU = Math.PI * 2;

export class SkyEventsField {
  constructor(rng, cfg) {
    this.rng = rng;
    this.cfg = cfg;
    this.subRng = null;  // lazy: created on the first step (0 ctor draws)
    this.phase = "idle"; // idle | live
    this.type = null;    // "comet" | "flash"
    this.angle = 0;      // param1: sky-plane angle (rad)
    this.p2 = 0;         // param2: comet duration (s) | flash radius (u)
    this.age = 0;        // seconds since event start
    this.dur = 0;        // event duration (s)
    this._next = 0;      // idle countdown (s); 0 = not yet armed
    this._armed = false; // first step arms from the first-idle band
    this.events = [];
  }

  reset() {
    this.subRng = null;
    this.phase = "idle";
    this.type = null;
    this.angle = 0;
    this.p2 = 0;
    this.age = 0;
    this.dur = 0;
    this._next = 0;
    this._armed = false;
    this.events.length = 0;
    // no draws: the app re-seeds after every reset (ionBank precedent)
  }

  drain() { const e = this.events; this.events = []; return e; }

  _arm() {
    if (!this.subRng) this.subRng = new RNG((this.rng.seed ^ SALT) >>> 0);
    if (!this._armed) {
      this._armed = true;
      const c = this.cfg.sky;
      this._next = this.subRng.range(c.firstMin, c.firstMax);
    }
  }

  _begin(type, angle, p2) {
    const c = this.cfg.sky;
    this.type = type; this.angle = angle; this.p2 = p2;
    this.age = 0;
    this.dur = type === "comet" ? p2 : c.flash.dur;
    this.phase = "live";
    this.events.push({ type: "skyEvent",
      data: { type, angle, dur: this.dur, ...(type === "flash" ? { radius: p2 } : {}) } });
  }

  /** Test/smoke hook: force a comet (angle rad, dur s). NO rng draw. */
  forceComet(angle, dur) {
    this._begin("comet", angle, dur);
    this._armed = true; // the forced _next IS the rearm: skip the first-idle band
    this._next = this.cfg.sky.rearmMin; // deterministic in-band rearm, 0 draws
  }
  /** Test/smoke hook: force a horizon flash (angle rad, radius u). NO rng draw. */
  forceFlash(angle, radius) {
    this._begin("flash", angle, radius);
    this._armed = true; // the forced _next IS the rearm: skip the first-idle band
    this._next = this.cfg.sky.rearmMin; // deterministic in-band rearm, 0 draws
  }

  /** 4 sub-RNG draws: type (1), angle (2), param2 (3), rearm interval (4). */
  spawn() {
    const c = this.cfg.sky;
    const isComet = this.subRng.next() < c.cometWeight;
    const angle = this.subRng.next() * TAU;
    const p2 = isComet ? this.subRng.range(c.comet.durMin, c.comet.durMax)
                       : this.subRng.range(c.flash.radiusMin, c.flash.radiusMax);
    this._next = this.subRng.range(c.rearmMin, c.rearmMax);
    this._begin(isComet ? "comet" : "flash", angle, p2);
  }

  /** Advance. PURE timing - no hit, no slow, no interaction.
   * @returns {{events:Array}} only. */
  step(dt, ctx) {
    if (this.phase === "idle") {
      this._arm();
      this._next -= dt;
      if (this._next <= 0) this.spawn();
    } else if (this.phase === "live") {
      this.age += dt;
      if (this.age >= this.dur) {
        this.events.push({ type: "skyEventEnd", data: { type: this.type } });
        this.phase = "idle";
        this.type = null;
        this.age = 0;
        this.dur = 0;
        // _next already holds the rearm interval (pre-drawn at spawn)
      }
    }
    return { events: this.drain() };
  }
}