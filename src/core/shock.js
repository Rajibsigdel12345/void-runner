// ST-720 (E125): SHOCK - an expanding-ring DAMAGE hazard (band 3, w42+).
// Pure core: no DOM, no three. The band-3 "The Updraft" second verb: a ring
// anchored inside the arena expands from r0 to r1 over expandDur s, dealing
// ONE ship hit to anything inside the expanding band (|dist - r| <= width/2)
// while it expands, knock FROM the anchor THROUGH the ship. Rocks pass
// through (documented); bullets are consumed silently with no score (wreck
// pattern, see game.js resolveBulletShock).
//
// Lifecycle: idle (24-40 s seeded rearm) -> telegraph (1.5 s ghost ring at
// the anchor, NO collision) -> expand (r0 -> r1 over expandDur; one ship
// hit, knock FROM the anchor) -> fade (0.8 s, NO collision) -> idle +
// rearm.
//
// RNG: the constructor draws NOTHING (lazy arm on the first eligible step,
// storm/gate/sweep pattern), so the World-construction stream stays
// byte-identical to the pre-shock baseline for every unit-test pin. Each
// cycle draws exactly three numbers: anchor angle + anchor radius (spawn)
// and the rearm interval.
import { v2 } from "./math.js";

const FADE = 0.8; // fade phase length (s) - frozen constant, not a config key
const TAU = Math.PI * 2;

export class ShockField {
  constructor(rng, cfg) {
    this.rng = rng;
    this.cfg = cfg;
    this.phase = "idle";      // idle | telegraph | expand | fade
    this.anchor = v2(0, 0);   // ring anchor (game coords, within 10 u of center)
    this.r = 0;               // current ring radius (u)
    this.timer = 0;           // phase countdown (s)
    this.nextIn = 0;          // idle countdown to the next telegraph (s)
    this.armed = false;       // ctor draws nothing; the first eligible step arms
    this.hitDone = false;     // one ship hit per shock instance
    this.pending = [];        // events to drain
    this.shocks = 0;          // number of shocks run
  }

  /** Roll a fresh idle countdown from the seeded interval band (1 draw). */
  rearm() {
    const c = this.cfg.shock;
    this.timer = 0;
    this.nextIn = this.rng.range(c.intervalMin, c.intervalMax);
    this.armed = true;
  }

  reset() {
    this.phase = "idle";
    this.anchor = v2(0, 0);
    this.r = 0;
    this.timer = 0;
    this.hitDone = false;
    this.pending.length = 0;
    this.shocks = 0;
    this.rearm(); // fresh in-band countdown (storm/gate/sweep precedent; the app re-seeds after every reset)
  }

  /** Test hook: force a shock at (ax, ay), skipping scheduling. NO rng
   *  draw: the timing is the frozen telegraph, so the shock is fully
   *  deterministic from the seed. */
  forceShock(ax, ay) {
    const c = this.cfg.shock;
    this.anchor = v2(ax, ay);
    this.r = c.r0;
    this.phase = "telegraph";
    this.timer = c.telegraph;
    this.hitDone = false;
    this.shocks += 1;
    this.pending.push({ type: "shockTelegraph", data: { anchor: { x: ax, y: ay }, in: c.telegraph } });
  }

  eligible(wave) { return wave >= this.cfg.shock.firstWave; }

  drain() { const e = this.pending; this.pending = []; return e; }

  /** Is (x, y) inside the current expanding band? Phase-agnostic
   *  (hit checks + tests). */
  contains(x, y) {
    const c = this.cfg.shock;
    return Math.abs(Math.hypot(x - this.anchor.x, y - this.anchor.y) - this.r) <= c.width / 2;
  }

  /**
   * Advance the shock. Damage hazard only: the ship inside the expanding
   * band is hit at most once per shock instance (hitDone, consumed at
   * report time).
   * @param {number} dt seconds
   * @param {{wave:number, shipPos:{x:number,y:number}}} ctx
   * @returns {{hit:{x:number,y:number}|null, events:Array}}
   */
  step(dt, ctx) {
    const c = this.cfg.shock;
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
        this.phase = "expand";
        this.timer = c.expandDur;
        this.r = c.r0;
        this.hitDone = false;
        this.pending.push({ type: "shockExpand", data: { anchor: { x: this.anchor.x, y: this.anchor.y } } });
      }
    } else if (this.phase === "expand") {
      this.timer -= dt;
      const p = Math.min(1, 1 - this.timer / c.expandDur);
      this.r = c.r0 + (c.r1 - c.r0) * p;
      if (!this.hitDone) {
        const sp = ctx.shipPos;
        if (this.contains(sp.x, sp.y)) {
          this.hitDone = true;
          hit = v2(this.anchor.x, this.anchor.y); // knock comes FROM the anchor THROUGH the ship
        }
      }
      if (this.timer <= 0) {
        this.phase = "fade";
        this.timer = FADE;
        this.pending.push({ type: "shockFade", data: { anchor: { x: this.anchor.x, y: this.anchor.y } } });
      }
    } else if (this.phase === "fade") {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.phase = "idle";
        this.pending.push({ type: "shockEnd", data: { anchor: { x: this.anchor.x, y: this.anchor.y } } });
        this.rearm();
      }
    }
    const events = this.drain();
    return { hit, events };
  }

  /** Run one shock: anchor angle + anchor radius (2 draws; rearm's
   *  interval is the cycle's 3rd). The shock is fully determined by those. */
  spawn() {
    const c = this.cfg.shock;
    const a = this.rng.next() * TAU;
    const rad = this.rng.range(0, 10);
    this.anchor = v2(Math.cos(a) * rad, Math.sin(a) * rad);
    this.r = c.r0;
    this.phase = "telegraph";
    this.timer = c.telegraph;
    this.hitDone = false;
    this.shocks += 1;
    this.pending.push({ type: "shockTelegraph", data: { anchor: { x: this.anchor.x, y: this.anchor.y }, in: c.telegraph } });
  }
}
