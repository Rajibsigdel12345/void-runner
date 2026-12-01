// ST-727 (E131): DEBRIS TIDE - band-1 "Debris Sea" (w20-27) signature hazard:
// weather with teeth. Every 18-26 s (seeded) a thin translucent telegraph band
// sweeps the floor (1.5 s, no collision), then a LINE of 5 rock_M crosses on
// that axis at 9 u/s from outside the rim (r 30) to outside the other side
// (r 34). Contact = ONE ship hit per surge (hitDone; the touching rock is
// destroyed; game.js gates it behind invulnerability - storm precedent).
// Player bullets shatter the rocks (hp 4, direct hits only - NO
// score/kill/drop/combo/killfeed, wreck/gate/sweep/shock pattern; plasma and
// missile blast passes are excluded by design: _plasmaBlast loops field.rocks
// only, and tide rocks live in this field). Endless-only: campaign + replay
// stay NEUTRAL (the endless gate in game.js).
//
// Lifecycle: idle (18-26 s seeded rearm) -> arm (1.5 s telegraph, no collision)
// -> surge (PURE path: each rock pos = entry_i + dir * speed * age; no per-frame
// integration, no RNG in step) -> idle + rearm.
//
// RNG: the constructor draws NOTHING (lazy arm on the first eligible step -
// storm/gate/sweep/shock/ionBank pattern), so the World-construction stream
// stays byte-identical for every unit-test pin. Each cycle draws exactly
// THREE numbers: axis angle + offset (spawn) and the rearm interval.
import { v2 } from "./math.js";

const ENTRY_R = 30; // the line enters at this radius (outside the 26 rim) - frozen
const EXIT_R = 34;  // the surge ends once the tail rock's travel-axis projection exceeds this - frozen
const TAU = Math.PI * 2;

export class TideField {
  constructor(rng, cfg) {
    this.rng = rng;
    this.cfg = cfg;
    this.phase = "idle";   // idle | arm | surge
    this.timer = 0;        // arm countdown (s)
    this.age = 0;          // surge age (s)
    this.axis = 0;         // travel angle (rad); dir = (cos, sin)
    this.dir = v2(1, 0);
    this.head = v2(0, 0);  // the surge head entry point (on the r 30 circle)
    this.rocks = [];       // surge rocks {i, entry, pos, hp, dead}
    this.hitDone = false;  // one ship hit per surge
    this.armed = false;    // ctor draws nothing; the first eligible step arms
    this.nextIn = 0;       // idle countdown to the next tide (s)
    this.surges = 0;       // number of surges run
    this.pending = [];     // events to drain
  }

  /** Roll a fresh idle countdown from the seeded cooldown band (1 draw). */
  rearm() {
    const c = this.cfg.debrisTide;
    this.nextIn = this.rng.range(c.idleMin, c.idleMax);
    this.armed = true;
  }

  reset() {
    this.phase = "idle";
    this.timer = 0;
    this.age = 0;
    this.axis = 0;
    this.dir = v2(1, 0);
    this.head = v2(0, 0);
    this.rocks.length = 0;
    this.hitDone = false;
    this.surges = 0;
    this.pending.length = 0;
    this.rearm(); // fresh in-band countdown (storm precedent; the app re-seeds after every reset)
  }

  eligible(wave) {
    const c = this.cfg.debrisTide;
    return wave >= c.firstWave && wave <= c.lastWave;
  }

  /** Line geometry shared by spawn/forceTide: travel direction
   *  d = (cos a, sin a); the line passes through C = perp(a) * offset and
   *  meets the r 30 circle at head entry E = C - d * L with
   *  L = sqrt(ENTRY_R^2 - offset^2) (so |E| = ENTRY_R exactly). */
  lineGeometry(angle, offset) {
    const d = v2(Math.cos(angle), Math.sin(angle));
    const c = v2(-d.y * offset, d.x * offset);
    const L = Math.sqrt(ENTRY_R * ENTRY_R - offset * offset);
    return { d, c, L };
  }

  /** Test/smoke hook: force a tide along the line (angle, offset).
   *  NO rng draw: the geometry is fully deterministic. */
  forceTide(angle, offset) {
    const { d, c, L } = this.lineGeometry(angle, offset);
    this._beginArm(angle, offset);
    this.head = v2(c.x - d.x * L, c.y - d.y * L);
    this.nextIn = this.cfg.debrisTide.idleMin; // keep the idle countdown in-band after the forced cycle
  }

  /** Begin the telegraph phase for a line (axis, offset). */
  _beginArm(angle, offset) {
    const { d } = this.lineGeometry(angle, offset);
    const c = this.cfg.debrisTide;
    this.axis = angle;
    this.dir = d;
    const { c: center, L } = this.lineGeometry(angle, offset);
    this.head = v2(center.x - d.x * L, center.y - d.y * L);
    this.phase = "arm";
    this.timer = c.arm;
    this.hitDone = false;
    this.armed = true;
    this.pending.push({ type: "tideArm", data: { axis: angle, offset, in: c.arm } });
  }

  /** Roll the next tide: axis angle + lateral offset (2 draws). */
  spawn() {
    const c = this.cfg.debrisTide;
    const angle = this.rng.next() * TAU;
    const offset = this.rng.range(-c.offsetMax, c.offsetMax);
    this._beginArm(angle, offset);
  }

  /** Drop the 5-rock line on the axis (0 draws: pure geometry). */
  _beginSurge() {
    const c = this.cfg.debrisTide;
    this.age = 0;
    this.hitDone = false;
    this.rocks.length = 0;
    const entries = [];
    for (let i = 0; i < c.count; i++) {
      const ex = this.head.x - this.dir.x * i * c.gap;
      const ey = this.head.y - this.dir.y * i * c.gap;
      this.rocks.push({ i, entry: v2(ex, ey), pos: v2(ex, ey), hp: c.hp, dead: false });
      entries.push({ x: ex, y: ey });
    }
    this.phase = "surge";
    this.surges += 1;
    this.pending.push({ type: "tideSurge", data: { rocks: entries, dir: { x: this.dir.x, y: this.dir.y }, speed: c.speed, r: c.r } });
  }

  /** Advance the tide. @param {{wave:number, shipPos:{x:number,y:number}, shipR:number}} ctx
   *  @returns {{hit:{x:number,y:number}|null, events:Array}} */
  step(dt, ctx) {
    const c = this.cfg.debrisTide;
    let hit = null;
    // Band exit: a live tide ends immediately once the wave leaves w20-27.
    if (this.phase !== "idle" && !this.eligible(ctx.wave)) {
      this.pending.push({ type: "tideEnd", data: {} });
      this.rocks.length = 0;
      this.phase = "idle";
      this.armed = false;
      const events = this.drain();
      return { hit: null, events };
    }
    if (this.phase === "idle") {
      if (this.eligible(ctx.wave)) {
        if (!this.armed) this.rearm();
        this.nextIn -= dt;
        if (this.nextIn <= 0) this.spawn();
      }
    } else if (this.phase === "arm") {
      this.timer -= dt;
      if (this.timer <= 0) this._beginSurge();
    } else if (this.phase === "surge") {
      this.age += dt;
      const t = c.speed * this.age;
      for (const rk of this.rocks) {
        // PURE path: pos = entry + dir * speed * age (no integration, no RNG)
        rk.pos = v2(rk.entry.x + this.dir.x * t, rk.entry.y + this.dir.y * t);
      }
      if (!this.hitDone) {
        for (const rk of this.rocks) {
          if (rk.dead) continue;
          if (Math.hypot(rk.pos.x - ctx.shipPos.x, rk.pos.y - ctx.shipPos.y) <= c.r + ctx.shipR) {
            this.hitDone = true;
            hit = v2(rk.pos.x, rk.pos.y); // knock THROUGH the rock
            rk.dead = true;
            this.pending.push({ type: "tideRockDead", data: { i: rk.i, pos: { x: rk.pos.x, y: rk.pos.y } } });
            break;
          }
        }
      }
      const tail = this.rocks[this.rocks.length - 1];
      if (tail.pos.x * this.dir.x + tail.pos.y * this.dir.y > EXIT_R) {
        this.pending.push({ type: "tideEnd", data: {} });
        this.rocks.length = 0;
        this.phase = "idle";
        this.rearm();
      }
    }
    const events = this.drain();
    return { hit, events };
  }

  /** A player bullet struck the nearest live surge rock (dist <= r + br).
   *  Mutates hp/dead only and returns the outcome - game.js emits
   *  tideRockDead on destruction (no pending push: events drain in step).
   *  @returns {{i:number, pos:{x:number,y:number}, destroyed:boolean}|null} */
  hitRock(x, y, br, dmg) {
    if (this.phase !== "surge") return null;
    const c = this.cfg.debrisTide;
    let best = null, bestD = Infinity;
    for (const rk of this.rocks) {
      if (rk.dead) continue;
      const d = Math.hypot(rk.pos.x - x, rk.pos.y - y);
      if (d <= c.r + br && d < bestD) { best = rk; bestD = d; }
    }
    if (!best) return null;
    best.hp -= dmg;
    const destroyed = best.hp <= 0;
    if (destroyed) best.dead = true;
    return { i: best.i, pos: { x: best.pos.x, y: best.pos.y }, destroyed };
  }

  drain() { const e = this.pending; this.pending = []; return e; }
}
