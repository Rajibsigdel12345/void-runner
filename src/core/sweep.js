// ST-716 (E124): SWEEP - a rotating "sweep" DAMAGE hazard (band 3, w41+).
// Pure core: no DOM, no three. The band-3 "The Updraft" obstacle: a thin
// blade rotates around the arena center for one half-turn, dealing ONE ship
// hit to anything inside its swept band while it is up. Rocks pass through
// (documented); bullets are consumed silently with no score (wreck pattern,
// see game.js resolveBulletSweep).
//
// Lifecycle: idle (20-34 s seeded rearm) -> telegraph (1.6 s ghost blade,
// NO collision) -> sweep (arc/spinRate s, the blade rotates arc radians at
// spinRate rad/s; one hit if within bladeHalf rad of the blade angle while
// inside the radius, knock FROM the blade anchor) -> fade (1.0 s, NO
// collision) -> idle + rearm.
//
// RNG: the constructor draws NOTHING (lazy arm on the first eligible step,
// storm/gate pattern), so the World-construction stream stays byte-identical
// to the pre-sweep baseline for every unit-test pin. Each cycle draws
// exactly three numbers: startAngle + dir (spawn) and the rearm interval -
// the sweep is centered at the arena center, so nothing else is re-rolled.
import { v2 } from "./math.js";

const FADE = 1.0; // fade phase length (s) - frozen constant, not a config key
const TAU = Math.PI * 2;

/** Signed wrapped angular difference a - b in (-PI, PI]. Pure. */
export function angDiff(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

export class SweepField {
  constructor(rng, cfg) {
    this.rng = rng;
    this.cfg = cfg;
    this.phase = "idle";      // idle | telegraph | sweep | fade
    this.startAngle = 0;      // blade start angle (rad, game convention)
    this.dir = 1;             // +1 / -1 sweep direction
    this.bladeAngle = 0;      // current blade angle (rad)
    this.sweepProgress = 0;   // radians swept since the sweep started
    this.timer = 0;           // phase countdown (s)
    this.nextIn = 0;          // idle countdown to the next telegraph (s)
    this.armed = false;       // ctor draws nothing; the first eligible step arms
    this.hitDone = false;     // one ship hit per sweep instance
    this.pending = [];        // events to drain
    this.sweeps = 0;          // number of sweeps run
  }

  /** Roll a fresh idle countdown from the seeded interval band (1 draw). */
  rearm() {
    const c = this.cfg.sweep;
    this.timer = 0;
    this.nextIn = this.rng.range(c.intervalMin, c.intervalMax);
    this.armed = true;
  }

  reset() {
    this.phase = "idle";
    this.startAngle = 0;
    this.dir = 1;
    this.bladeAngle = 0;
    this.sweepProgress = 0;
    this.timer = 0;
    this.hitDone = false;
    this.pending.length = 0;
    this.sweeps = 0;
    this.rearm(); // fresh in-band countdown (storm/gate precedent; the app re-seeds after every reset)
  }

  /** Test hook: force a sweep at (startAngle, dir), skipping scheduling. NO
   *  rng draw: the timing is the frozen telegraph, so the sweep is fully
   *  deterministic from the seed. */
  forceSweep(startAngle, dir) {
    const c = this.cfg.sweep;
    this.startAngle = startAngle;
    this.dir = dir;
    this.bladeAngle = startAngle;
    this.sweepProgress = 0;
    this.phase = "telegraph";
    this.timer = c.telegraph;
    this.hitDone = false;
    this.sweeps += 1;
    this.pending.push({ type: "sweepTelegraph", data: { startAngle, dir, in: c.telegraph } });
  }

  eligible(wave) { return wave >= this.cfg.sweep.firstWave; }

  drain() { const e = this.pending; this.pending = []; return e; }

  /** The blade's rim point at the current blade angle (the knock source). */
  bladeAnchor() {
    const r = this.cfg.sweep.radius;
    return v2(Math.cos(this.bladeAngle) * r, Math.sin(this.bladeAngle) * r);
  }

  /** Is (x, y) inside the current blade band? Inside the radius AND within
   *  bladeHalf rad of the blade angle. Phase-agnostic (hit checks + tests). */
  contains(x, y) {
    const c = this.cfg.sweep;
    const d = Math.hypot(x, y);
    if (d >= c.radius) return false;
    return Math.abs(angDiff(Math.atan2(y, x), this.bladeAngle)) <= c.bladeHalf;
  }

  /**
   * Advance the sweep. Damage hazard only: the ship inside the blade band is
   * hit at most once per sweep instance (hitDone, consumed at report time).
   * @param {number} dt seconds
   * @param {{wave:number, shipPos:{x:number,y:number}}} ctx
   * @returns {{hit:{x:number,y:number}|null, events:Array}}
   */
  step(dt, ctx) {
    const c = this.cfg.sweep;
    let hit = null;
    if (this.phase === "idle") {
      if (this.eligible(ctx.wave)) {
        if (!this.armed) this.rearm();
        this.nextIn -= dt;
        if (this.nextIn <= 0) this.spawn();
      }
    } else if (this.phase === "telegraph") {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.phase = "sweep";
        this.timer = c.arc / c.spinRate;
        this.sweepProgress = 0;
        this.bladeAngle = this.startAngle;
        this.hitDone = false;
        this.pending.push({ type: "sweepStart", data: { startAngle: this.startAngle, dir: this.dir } });
      }
    } else if (this.phase === "sweep") {
      this.timer -= dt;
      this.sweepProgress += c.spinRate * dt;
      this.bladeAngle = this.startAngle + this.dir * this.sweepProgress;
      if (!this.hitDone) {
        const sp = ctx.shipPos;
        if (this.contains(sp.x, sp.y)) {
          this.hitDone = true;
          hit = this.bladeAnchor(); // knock comes FROM the blade anchor
        }
      }
      if (this.timer <= 0) {
        this.phase = "fade";
        this.timer = FADE;
        this.pending.push({ type: "sweepFade", data: { startAngle: this.startAngle, dir: this.dir } });
      }
    } else if (this.phase === "fade") {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.phase = "idle";
        this.pending.push({ type: "sweepEnd", data: { startAngle: this.startAngle, dir: this.dir } });
        this.rearm();
      }
    }
    const events = this.drain();
    return { hit, events };
  }

  /** Run one sweep: startAngle + dir (2 draws; rearm's interval is the
   *  cycle's 3rd). The sweep is fully determined by those two. */
  spawn() {
    const c = this.cfg.sweep;
    this.startAngle = this.rng.next() * TAU;
    this.dir = this.rng.next() < 0.5 ? -1 : 1;
    this.bladeAngle = this.startAngle;
    this.sweepProgress = 0;
    this.phase = "telegraph";
    this.timer = c.telegraph;
    this.hitDone = false;
    this.sweeps += 1;
    this.pending.push({ type: "sweepTelegraph", data: { startAngle: this.startAngle, dir: this.dir, in: c.telegraph } });
  }
}
