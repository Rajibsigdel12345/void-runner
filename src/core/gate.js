// ST-711 (E123): DEBRIS GATE - a periodic DAMAGE ring with a static gap.
// Pure core: no DOM, no three. The band-2 "The Hollow" obstacle (w28+): a
// debris ring rises at the arena center leaving ONE gap; crossing a solid
// segment costs one ship hit (at most once per gate instance). Rocks pass
// through (documented); bullets are consumed silently with no score
// (wreck pattern, see game.js resolveBulletGates).
//
// Lifecycle: idle (25-40 s seeded rearm) -> telegraph (2.0 s ghost arc,
// NO collision) -> solid (18-30 s, 26 deterministic colliders r 1.6 on the
// r-14 ring, one hit) -> fade (1.0 s, NO collision) -> idle + rearm.
//
// RNG: the constructor draws NOTHING (lazy arm on the first eligible step,
// storm pattern), so the World-construction stream stays byte-identical to
// the pre-gate baseline for every unit-test pin. Each cycle draws exactly
// three numbers: rearm interval + gapAngle + lifetime - no spawn-position
// re-roll, so the ring always sits at the arena center and the layout is
// fully determined by the gap angle (gateColliders is pure).
import { v2 } from "./math.js";

const FADE = 1.0; // fade phase length (s) - frozen constant, not a config key

/** Pure deterministic collider layout: n circles of radius cfg.gate.colliderR
 *  on the cfg.gate.ringRadius ring, angular step 2*colliderR*stepFactor /
 *  ringRadius (just-overlapping coverage), skipping the gap arc centered on
 *  gapAngle. No RNG. */
export function gateColliders(gapAngle, cfg) {
  const c = cfg.gate;
  const step = (2 * c.colliderR * c.stepFactor) / c.ringRadius;
  const n = Math.ceil((Math.PI * 2 - 2 * c.gapHalf) / step);
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = gapAngle + c.gapHalf + i * step;
    out.push(v2(Math.cos(a) * c.ringRadius, Math.sin(a) * c.ringRadius));
  }
  return out;
}

export class GateField {
  constructor(rng, cfg) {
    this.rng = rng;
    this.cfg = cfg;
    this.phase = "idle";      // idle | telegraph | solid | fade
    this.gapAngle = 0;
    this.colliders = [];      // v2 collider centers (empty unless solid-ish)
    this.lifetime = 0;        // solid-phase duration (s)
    this.timer = 0;           // phase countdown
    this.nextIn = 0;          // idle countdown to the next telegraph
    this.armed = false;       // ctor draws nothing; the first eligible step arms
    this.hitDone = false;     // one ship hit per gate instance
    this.pending = [];        // events to drain
    this.gates = 0;           // number of gates raised
  }

  /** Roll a fresh idle countdown from the seeded interval band (1 draw). */
  rearm() {
    const c = this.cfg.gate;
    this.timer = 0;
    this.nextIn = this.rng.range(c.intervalMin, c.intervalMax);
    this.armed = true;
  }

  reset() {
    this.phase = "idle";
    this.gapAngle = 0;
    this.colliders = [];
    this.lifetime = 0;
    this.timer = 0;
    this.hitDone = false;
    this.pending.length = 0;
    this.gates = 0;
    this.rearm(); // fresh in-band countdown (storm precedent; the app re-seeds after every reset)
  }

  /** Test hook: force a gate at gapAngle, skipping scheduling. NO rng draw:
   *  the lifetime is the frozen lower bound, so the layout + timing are fully
   *  deterministic from the seed. */
  forceAt(gapAngle) {
    const c = this.cfg.gate;
    this.gapAngle = gapAngle;
    this.lifetime = c.lifetimeMin;
    this.colliders = gateColliders(gapAngle, this.cfg);
    this.phase = "telegraph";
    this.timer = c.telegraph;
    this.hitDone = false;
    this.gates += 1;
    this.pending.push({ type: "gateTelegraph", data: { gapAngle, in: c.telegraph } });
  }

  eligible(wave) { return wave >= this.cfg.gate.firstWave; }

  drain() { const e = this.pending; this.pending = []; return e; }

  /** Collider center under (x, y), or null. Phase-agnostic (hit checks + tests). */
  colliderAt(x, y) {
    const r = this.cfg.gate.colliderR;
    for (const c of this.colliders) {
      const dx = x - c.x, dy = y - c.y;
      if (dx * dx + dy * dy < r * r) return c;
    }
    return null;
  }

  /**
   * Advance the gate. Damage hazard only: the ship inside a solid segment is
   * hit at most once per gate instance (hitDone, consumed at report time).
   * @param {number} dt seconds
   * @param {{wave:number, shipPos:{x:number,y:number}}} ctx
   * @returns {{hit:{x:number,y:number}|null, events:Array}}
   */
  step(dt, ctx) {
    const c = this.cfg.gate;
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
        this.phase = "solid";
        this.timer = this.lifetime;
        this.hitDone = false;
        this.pending.push({ type: "gateSolid", data: { gapAngle: this.gapAngle } });
      }
    } else if (this.phase === "solid") {
      this.timer -= dt;
      if (!this.hitDone) {
        const col = this.colliderAt(ctx.shipPos.x, ctx.shipPos.y);
        if (col) {
          this.hitDone = true;
          hit = { x: col.x, y: col.y }; // knock comes FROM the collider center
        }
      }
      if (this.timer <= 0) {
        this.phase = "fade";
        this.timer = FADE;
        this.pending.push({ type: "gateFade", data: { gapAngle: this.gapAngle } });
      }
    } else if (this.phase === "fade") {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.phase = "idle";
        this.colliders = [];
        this.pending.push({ type: "gateEnd", data: { gapAngle: this.gapAngle } });
        this.rearm();
      }
    }
    const events = this.drain();
    return { hit, events };
  }

  /** Raise one gate: gapAngle + lifetime (2 draws; rearm's interval is the
   *  cycle's 3rd). The layout is deterministic from gapAngle. */
  spawn() {
    const c = this.cfg.gate;
    this.gapAngle = this.rng.next() * Math.PI * 2;
    this.lifetime = this.rng.range(c.lifetimeMin, c.lifetimeMax);
    this.colliders = gateColliders(this.gapAngle, this.cfg);
    this.phase = "telegraph";
    this.timer = c.telegraph;
    this.hitDone = false;
    this.gates += 1;
    this.pending.push({ type: "gateTelegraph", data: { gapAngle: this.gapAngle, in: c.telegraph } });
  }
}
