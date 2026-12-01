// ST-724 (E128 P2): CHASM - a pit-opening DAMAGE hazard (band 2, w31+).
// Pure core: no DOM, no three. The band-2 "The Hollow" second verb: the pit
// opens under where you stand. A seeded anchor within 20 u of center ->
// 1.5 s warning telegraph (NO collision) -> open 5 s (pit r 3.5, ONE ship
// hit, knock FROM the anchor THROUGH the ship) -> 0.8 s close (NO
// collision) -> idle + 18-30 s seeded rearm.
//
// Bullets are ABSORBED with no score (wreck/gate/sweep pattern, see
// game.js resolveBulletChasm); rocks and enemies pass through
// (documented). Endless-only: campaign + replay stay NEUTRAL.
//
// RNG: the constructor draws NOTHING (lazy arm on the first eligible step,
// shock/gate/sweep pattern), so the World-construction stream stays
// byte-identical to the pre-chasm baseline for every unit-test pin. Each
// cycle draws exactly three numbers: anchor angle + anchor radius (spawn)
// and the rearm interval.
import { v2 } from "./math.js";

const CLOSE = 0.8; // close phase length (s) - frozen constant, not a config key
const TAU = Math.PI * 2;

export class ChasmField {
  constructor(rng, cfg) {
    this.rng = rng;
    this.cfg = cfg;
    this.phase = "idle";      // idle | telegraph | open | close
    this.anchor = v2(0, 0);   // pit anchor (game coords, within 20 u of center)
    this.timer = 0;           // phase countdown (s)
    this.nextIn = 0;          // idle countdown to the next telegraph (s)
    this.armed = false;       // ctor draws nothing; the first eligible step arms
    this.hitDone = false;     // one ship hit per chasm instance
    this.pending = [];        // events to drain
    this.chasms = 0;          // number of chasms run
  }

  /** Roll a fresh idle countdown from the seeded interval band (1 draw). */
  rearm() {
    const c = this.cfg.chasm;
    this.timer = 0;
    this.nextIn = this.rng.range(c.intervalMin, c.intervalMax);
    this.armed = true;
  }

  reset() {
    this.phase = "idle";
    this.anchor = v2(0, 0);
    this.timer = 0;
    this.hitDone = false;
    this.pending.length = 0;
    this.chasms = 0;
    this.rearm(); // fresh in-band countdown (storm/gate/sweep precedent; the app re-seeds after every reset)
  }

  /** Test hook: force a chasm at (ax, ay), skipping scheduling. NO rng
   *  draw: the timing is the frozen telegraph, so the chasm is fully
   *  deterministic from the seed. */
  forceChasm(ax, ay) {
    const c = this.cfg.chasm;
    this.anchor = v2(ax, ay);
    this.phase = "telegraph";
    this.timer = c.telegraph;
    this.hitDone = false;
    this.chasms += 1;
    this.pending.push({ type: "chasmOpen", data: { anchor: { x: ax, y: ay }, in: c.telegraph } });
  }

  eligible(wave) { return wave >= this.cfg.chasm.firstWave; }

  drain() { const e = this.pending; this.pending = []; return e; }

  /** Is (x, y) inside the pit? Phase-agnostic (hit checks + tests). */
  contains(x, y) {
    const c = this.cfg.chasm;
    return Math.hypot(x - this.anchor.x, y - this.anchor.y) <= c.pitRadius;
  }

  /**
   * Advance the chasm. Damage hazard only: the ship inside the open pit is
   * hit at most once per chasm instance (hitDone, consumed at report time).
   * @param {number} dt seconds
   * @param {{wave:number, shipPos:{x:number,y:number}}} ctx
   * @returns {{hit:{x:number,y:number}|null, events:Array}}
   */
  step(dt, ctx) {
    const c = this.cfg.chasm;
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
        this.phase = "open";
        this.timer = c.openDur;
        this.hitDone = false;
        this.pending.push({ type: "chasmExpand", data: { anchor: { x: this.anchor.x, y: this.anchor.y } } });
      }
    } else if (this.phase === "open") {
      this.timer -= dt;
      if (!this.hitDone) {
        const sp = ctx.shipPos;
        if (this.contains(sp.x, sp.y)) {
          this.hitDone = true;
          hit = v2(this.anchor.x, this.anchor.y); // knock comes FROM the anchor THROUGH the ship
        }
      }
      if (this.timer <= 0) {
        this.phase = "close";
        this.timer = CLOSE;
        this.pending.push({ type: "chasmClose", data: { anchor: { x: this.anchor.x, y: this.anchor.y } } });
      }
    } else if (this.phase === "close") {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.phase = "idle";
        this.pending.push({ type: "chasmEnd", data: { anchor: { x: this.anchor.x, y: this.anchor.y } } });
        this.rearm();
      }
    }
    const events = this.drain();
    return { hit, events };
  }

  /** Run one chasm: anchor angle + anchor radius (2 draws; rearm's
   *  interval is the cycle's 3rd). The chasm is fully determined by those. */
  spawn() {
    const c = this.cfg.chasm;
    const a = this.rng.next() * TAU;
    const rad = this.rng.range(0, c.anchorRadius);
    this.anchor = v2(Math.cos(a) * rad, Math.sin(a) * rad);
    this.phase = "telegraph";
    this.timer = c.telegraph;
    this.hitDone = false;
    this.chasms += 1;
    this.pending.push({ type: "chasmOpen", data: { anchor: { x: this.anchor.x, y: this.anchor.y }, in: c.telegraph } });
  }
}
