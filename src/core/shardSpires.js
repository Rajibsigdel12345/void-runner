// ST-730 (E134): SHARD SPIRES - band-0 "Nebula Drift" (w13-19) signature
// hazard: "the deck rises". Every 14-22 s (seeded) a telegraphed anchor
// (d 6-16 from origin, >= 8 from the ship at telegraph) telegraphs 1.2 s
// (NO damage), then 3-5 hex shard slabs (base r 0.9, height 6) rise at
// r 2.6 around the anchor for 3.5 s. ONE hit per event: touching a slab
// costs a life (invuln-gated in game.js; knock AWAY from the nearest
// slab, source 'spires'). No pull, no movement, no bullet interaction -
// the slabs are a wall to route around: distinct from well=pull /
// tide=surge / chasm=swallow (documented decision, scope-check-E134.md).
// Endless-only: campaign + replay stay NEUTRAL (the endless gate in
// game.js).
//
// Lifecycle: idle (14-22 s seeded rearm) -> telegraph (1.2 s, no damage)
// -> active (3.5 s slabs up) -> retract -> idle + rearm.
//
// RNG: the constructor draws NOTHING (lazy arm on the first eligible step
// - tide/storm/gate/gravWell pattern), so the World-construction stream
// stays byte-identical for every unit-test pin. Each cycle draws
// rearm(1) + anchor(2: angle+dist, the minDistFromShip re-roll is the
// vortex precedent and consumes extra draws only when triggered) +
// count(1) + 2 per slab (angle+dist) = 10-14 draws.
import { v2 } from "./math.js";

const TAU = Math.PI * 2;

export class SpiresField {
  constructor(rng, cfg) {
    this.rng = rng;
    this.cfg = cfg;
    this.phase = "idle";     // idle | telegraph | active
    this.anchor = v2(0, 0);  // the seeded anchor (slabs spread around it)
    this.slabs = [];         // active slab positions (v2, world)
    this.timer = 0;          // phase countdown (s)
    this.nextIn = 0;         // idle countdown to the next event (s)
    this.hitDone = false;    // one hit per event
    this.armed = false;      // ctor draws nothing; the first eligible step arms
    this.eventsRun = 0;      // number of events run
    this.pending = [];       // events to drain
  }

  /** Roll a fresh idle countdown from the seeded interval band (1 draw). */
  rearm() {
    const c = this.cfg.spires;
    this.nextIn = this.rng.range(c.intervalMin, c.intervalMax);
    this.armed = true;
  }

  reset() {
    this.phase = "idle";
    this.anchor = v2(0, 0);
    this.slabs.length = 0;
    this.timer = 0;
    this.nextIn = 0;
    this.hitDone = false;
    this.eventsRun = 0;
    this.pending.length = 0;
    this.rearm(); // fresh in-band countdown (tide precedent; the app re-seeds after every reset)
  }

  eligible(wave) {
    const c = this.cfg.spires;
    return wave >= c.firstWave && wave <= c.lastWave; // band 0 is a closed band
  }

  /** Test/smoke hook: force an ACTIVE event at (x, y) with count slabs
   *  on an even ring at spreadR. NO rng draw. */
  forceActive(x, y, count) {
    const c = this.cfg.spires;
    this.anchor = v2(x, y);
    this.slabs.length = 0;
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (i / count) * TAU;
      this.slabs.push(v2(x + Math.cos(a) * c.spreadR, y + Math.sin(a) * c.spreadR));
    }
    this.phase = "active";
    this.timer = c.duration;
    this.hitDone = false;
  }

  drain() { const e = this.pending; this.pending = []; return e; }

  /** Advance the spires. @param {{wave:number, shipPos:{x:number,y:number}, shipR:number}} ctx
   *  @returns {{hit:{x:number,y:number}|null, events:Array}} */
  step(dt, ctx) {
    const c = this.cfg.spires;
    let hit = null;
    // Band entry/exit: a live event ends immediately once the wave leaves
    // the w13-19 band (gate/chasm precedent).
    if (this.phase !== "idle" && !this.eligible(ctx.wave)) {
      this.pending.push({ type: "spiresEnd", data: { anchor: { x: this.anchor.x, y: this.anchor.y } } });
      this.phase = "idle";
      this.slabs.length = 0;
      this.timer = 0;
      this.armed = false;
      const events = this.drain();
      return { hit: null, events };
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
        this.pending.push({ type: "spiresStart", data: { anchor: { x: this.anchor.x, y: this.anchor.y }, slabs: this.slabs.map((s) => ({ x: s.x, y: s.y })) } });
      }
    } else if (this.phase === "active") {
      this.timer -= dt;
      if (!this.hitDone) {
        for (const s of this.slabs) {
          if (Math.hypot(s.x - ctx.shipPos.x, s.y - ctx.shipPos.y) < c.slabR + ctx.shipR) {
            this.hitDone = true;
            hit = v2(s.x, s.y); // knock AWAY from the nearest slab
            break;
          }
        }
      }
      if (this.timer <= 0) {
        this.phase = "idle";
        this.slabs.length = 0;
        this.pending.push({ type: "spiresEnd", data: { anchor: { x: this.anchor.x, y: this.anchor.y } } });
        this.rearm();
      }
    }
    const events = this.drain();
    return { hit, events };
  }

  /** Roll the next event: anchor angle + distance from origin (2 draws,
   *  re-rolled while < minDistFromShip from the ship, bounded tries),
   *  slab count (1 draw), then 2 draws per slab (angle + distance within
   *  spreadR). */
  spawn(ctx) {
    const c = this.cfg.spires;
    let ax = 0, ay = 0, tries = 0;
    do {
      const a = this.rng.next() * TAU;
      const d = this.rng.range(c.anchorMin, c.anchorMax);
      ax = Math.cos(a) * d;
      ay = Math.sin(a) * d;
      tries++;
    } while (Math.hypot(ax - ctx.shipPos.x, ay - ctx.shipPos.y) < c.minDistFromShip && tries < 10);
    this.anchor = v2(ax, ay);
    const count = Math.round(this.rng.range(c.countMin, c.countMax));
    this.slabs.length = 0;
    for (let i = 0; i < count; i++) {
      const a = this.rng.next() * TAU;
      const d = this.rng.range(0, c.spreadR);
      this.slabs.push(v2(ax + Math.cos(a) * d, ay + Math.sin(a) * d));
    }
    this.phase = "telegraph";
    this.timer = c.telegraph;
    this.hitDone = false;
    this.eventsRun += 1;
    this.pending.push({ type: "spiresTelegraph", data: { anchor: { x: ax, y: ay }, count, in: c.telegraph } });
  }
}
