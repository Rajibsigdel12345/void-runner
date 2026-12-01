// ST-723 (E127): ION BANK - drifting gas-disc hazard (band 0 'Nebula Drift', w11+).
// Pure core: no DOM, no three. One at a time, an ionized gas bank drifts across
// the arena on a seeded chord: entry at r 30 (outside the r 26 rim - the bank is
// its own telegraph), disc r 6-9 u, 1.8-2.4 u/s, lateral offset <= 3 u. While
// the ship is inside, movement is slowed (0.6x - the I715 ship slowFactor/
// slowUntil seam, refreshed every frame while inside) and the FIRST entry into
// a given bank costs ONE ship hit (knock AWAY from the bank center). Bullets are
// absorbed silently (no score - wreck/gate/sweep/shock pattern); rocks and
// enemies pass through (documented).
//
// Lifecycle: idle (20-34 s seeded rearm) -> live (PURE path
// pos = entry + dir * speed * age; no per-frame integration, no RNG in step)
// -> exit (|pos| > 34) -> idle + rearm.
//
// RNG: the constructor draws NOTHING (lazy arm on the first eligible step -
// storm/gate/sweep/shock pattern), so the World-construction stream stays
// byte-identical for every unit-test pin. Each cycle draws exactly FIVE
// numbers: entry angle, lateral offset, speed, disc radius (spawn) and the
// rearm interval.
import { v2 } from "./math.js";

const ENTRY_R = 30; // bank enters at this radius (outside the 26 rim) - frozen
const EXIT_R = 34;  // the bank ends once |pos| exceeds this - frozen
const TAU = Math.PI * 2;

export class IonBankField {
  constructor(rng, cfg) {
    this.rng = rng;
    this.cfg = cfg;
    this.phase = "idle";     // idle | live
    this.entry = v2(0, 0);   // chord entry point (game coords, at r 30)
    this.pos = v2(0, 0);     // current disc center
    this.dir = v2(0, 0);     // unit travel direction
    this.speed = 0;          // u/s along the chord
    this.r = 0;              // disc radius (u)
    this.age = 0;            // seconds since entry
    this.crossAge = 0;       // age at which the center passes closest approach
    this.hitDone = false;    // one ship hit per bank instance
    this.crossed = false;    // ionBankCross fires once per bank
    this.armed = false;      // ctor draws nothing; the first eligible step arms
    this.nextIn = 0;         // idle countdown to the next bank (s)
    this.pending = [];       // events to drain
    this.banks = 0;          // number of banks run
  }

  /** Roll a fresh idle countdown from the seeded cooldown band (1 draw). */
  rearm() {
    const c = this.cfg.ionBank;
    this.age = 0;
    this.nextIn = this.rng.range(c.cooldownMin, c.cooldownMax);
    this.armed = true;
  }

  reset() {
    this.phase = "idle";
    this.entry = v2(0, 0);
    this.pos = v2(0, 0);
    this.dir = v2(0, 0);
    this.speed = 0;
    this.r = 0;
    this.age = 0;
    this.crossAge = 0;
    this.hitDone = false;
    this.crossed = false;
    this.pending.length = 0;
    this.banks = 0;
    this.rearm(); // fresh in-band countdown (storm/gate/sweep/shock precedent; the app re-seeds after every reset)
  }

  /** Chord geometry shared by spawn/forceBank: travel direction
   *  d = (cos a, sin a); the chord line passes through
   *  C = perp(a) * offset and meets the r 30 circle at entry E = C - d * L
   *  with L = sqrt(ENTRY_R^2 - offset^2) (so |E| = ENTRY_R exactly). */
  chordEntry(angle, offset) {
    const d = v2(Math.cos(angle), Math.sin(angle));
    const c = v2(-d.y * offset, d.x * offset);
    const L = Math.sqrt(ENTRY_R * ENTRY_R - offset * offset);
    return { d, c, L };
  }

  /** Test hook: force a bank along the chord (angle, offset) at (speed,
   *  radius). NO rng draw: the geometry is fully deterministic. */
  forceBank(angle, offset, speed, radius) {
    const { d, c, L } = this.chordEntry(angle, offset);
    this.dir = d;
    this.speed = speed;
    this.r = radius;
    this.age = 0;
    this.crossAge = L / speed; // center passes C (closest approach) here
    this.entry = v2(c.x - d.x * L, c.y - d.y * L);
    this.pos = v2(this.entry.x, this.entry.y);
    this.phase = "live";
    this.hitDone = false;
    this.crossed = false;
    this.armed = true;
    this.banks += 1;
    this.pending.push({ type: "ionBankSpawn", data: { pos: { x: this.entry.x, y: this.entry.y }, r: radius, dir: { x: d.x, y: d.y }, speed } });
  }

  eligible(wave) { return wave >= this.cfg.ionBank.firstWave; }

  drain() { const e = this.pending; this.pending = []; return e; }

  /** Is (x, y) inside the current disc? (dist <= r, inclusive) */
  contains(x, y) {
    return Math.hypot(x - this.pos.x, y - this.pos.y) <= this.r;
  }

  /**
   * Advance the ion bank. Zone hazard: the ship inside the disc is slowed
   * (slow flag reported; the app refreshes the slow seam) and hit at most
   * once per bank instance (hitDone, consumed at report time).
   * @param {number} dt seconds
   * @param {{wave:number, shipPos:{x:number,y:number}}} ctx
   * @returns {{hit:{x:number,y:number}|null, slow:boolean, events:Array}}
   */
  step(dt, ctx) {
    const c = this.cfg.ionBank;
    let hit = null;
    let slow = false;
    if (this.phase === "idle") {
      if (this.eligible(ctx.wave)) {
        if (!this.armed) this.rearm();
        this.nextIn -= dt;
        if (this.nextIn <= 0) this.spawn();
      }
    } else if (this.phase === "live") {
      this.age += dt;
      // PURE path: pos = entry + dir * speed * age (no integration, no RNG)
      this.pos = v2(this.entry.x + this.dir.x * this.speed * this.age,
                    this.entry.y + this.dir.y * this.speed * this.age);
      const sp = ctx.shipPos;
      if (this.contains(sp.x, sp.y)) {
        slow = true;
        if (!this.hitDone) {
          this.hitDone = true;
          hit = v2(this.pos.x, this.pos.y); // knock from the bank center THROUGH the ship
        }
      }
      if (!this.crossed && this.age >= this.crossAge) {
        this.crossed = true;
        this.pending.push({ type: "ionBankCross", data: { pos: { x: this.pos.x, y: this.pos.y } } });
      }
      if (Math.hypot(this.pos.x, this.pos.y) > EXIT_R) {
        this.pending.push({ type: "ionBankEnd", data: { pos: { x: this.pos.x, y: this.pos.y } } });
        this.phase = "idle";
        this.rearm();
      }
    }
    const events = this.drain();
    return { hit, slow, events };
  }

  /** Run one bank: entry angle + lateral offset + speed + disc radius
   *  (4 draws; rearm's interval is the cycle's 5th). */
  spawn() {
    const c = this.cfg.ionBank;
    const angle = this.rng.next() * TAU;
    const offset = this.rng.range(-c.offsetMax, c.offsetMax);
    const speed = this.rng.range(c.speedMin, c.speedMax);
    const r = this.rng.range(c.rMin, c.rMax);
    this.forceBank(angle, offset, speed, r);
  }
}
