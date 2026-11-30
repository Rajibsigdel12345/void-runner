// ST-677 (E116): the SINGULARITY - boss variant 4, the area controller. DOM-free, three-free.
// A quasi-static collapsed star: a slow 1.0 u/s drift toward a slowly rotating anchor 8 u
// from its spawn point (pinned feel, NOT a chaser). Attack A - HAZARD WELL (signature;
// every 6-8 s, LOCAL PRNG): 1.6 s threat-red telegraph at the lead-aimed target, clamped
// [10, 14] u from the ship and inside the arena (center <= arenaR - wellR - 2) -> 3.0 s
// active field radius 5.5 u, ONE hit per ship entry (mine-like; re-entry re-arms; no DoT,
// no pull). Cap: 2 concurrent active wells (at cap the new telegraph re-rolls, deterministic).
// Attack B - COLLAPSE BOLT (every 3.5 s): 0.6 s aim telegraph (public boltTeleT, Monolith
// red-lean pattern) -> one heavy bolt 8.0 u/s r 0.30 at the lead-aimed ship.
// One-way phase 2 at hpFrac <= 0.5: well interval x0.8, in-flight bolt telegraph x0.8.
// FAIRNESS invariant (pre-registered property test): at telegraph start the ship is never
// inside the well - dist(ship, target) >= wellRadius + shipRadius (6.4): the [10, 14] clamp
// guarantees it inside the arena circle, and the arena clamp (radius 18.5 = 26 - 5.5 - 2)
// keeps the worst case at 25.1 - 18.5 = 6.6 from the rim, 10 * 18.5 / 28.5 = 6.49 from the
// edge of the clamp circle. The 14 u/s ship covers 22.4 u in the 1.6 s telegraph; the worst
// entry->exit transit is 11 u ~ 0.79 s - escape is always possible.
// World owns the well zones (this.wells: {pos, r, teleT, activeT, hitDone}) and the bolt;
// this owns its timers + target selection, emitting { wellTele: {x,y}|null, boltDir: v2|null }.

import { RNG } from './rng.js';
import { v2, v2Len } from './math.js';

/** ST-677: Singularity HP by wave - min(120, 80 + floor(max(0, wave - 25)/5) * 10) -> W25 debut 80.
 * Pure + deterministic (mirrors the boss-cadence HP-curve idiom). */
export function singularityHpForWave(cfg, wave) {
  const s = cfg.singularity;
  return Math.min(s.hpCap, s.hpBase + Math.max(0, Math.floor((wave - s.hpAnchorWave) / s.hpStepWave)) * s.hpStep);
}

export class Singularity {
  constructor(rng, cfg, pos, hp) {
    const s = cfg.singularity;
    this.cfg = cfg;
    this.pos = { x: pos.x, y: pos.y };
    this.hp = this.maxHp = (typeof hp === 'number' && hp > 0) ? hp : singularityHpForWave(cfg, 25);
    this.radius = s.radius;
    this.alive = true;
    this.hitFlash = 0; // ST-385/E51: render juice - 1 on an HP hit, decays in step()
    this.entered = 0; // entrance progress 0..1 (gates wells + bolts, NOT movement)
    this.kind = 'singularity';
    this.score = s.score; // headline kill score (World.bossDeath reads it)
    this.splitCount = s.splitCount;
    this.splitSize = s.splitSize;
    this.rot = 0; // heading (faced at the ship every frame)
    this.phase = 1; // 1 normal | 2 (one-way at hpFrac <= phase2HpFrac)
    this.boltTeleT = -1; // PUBLIC: seconds remaining of the collapse-bolt telegraph, or -1 (renderer reads it)
    this.boltTimer = s.boltEvery;
    // Quasi-static drift: a slowly rotating anchor 8 u from the spawn point. The initial
    // anchor angle points toward the arena center (the well keeps drifting on a lazy loop,
    // never chasing the ship).
    this._t = 0;
    this.spawn = { x: pos.x, y: pos.y };
    this.anchorA0 = Math.atan2(-pos.y, -pos.x); // spawn -> arena center
    // ST-677: LOCAL well PRNG - one frozen draw from the world rng at construction;
    // step() draws ONLY wellRng (never the world rng). Deterministic per (rng, cfg).
    const seed = Math.floor(rng.next() * 0xffffffff) >>> 0;
    this.wellRng = new RNG(seed);
    this.wellTimer = this.wellRng.range(s.wellMin, s.wellMax);
  }

  get hpFrac() { return this.alive ? this.hp / this.maxHp : 0; }

  /** Advance the anchor drift + the well/bolt machine. 4-arg (shipPos, shipVel,
   * wellsAlive). Returns ONE event object: { wellTele: {x,y}|null, boltDir: v2|null }. */
  step(dt, shipPos, shipVel, wellsAlive = 0) {
    const s = this.cfg.singularity;
    const ev = { wellTele: null, boltDir: null };
    this.hitFlash = Math.max(0, this.hitFlash - this.cfg.fx.enemyHitFlash.decay * dt);
    this.entered = Math.min(1, this.entered + dt / s.enterTime);

    // Quasi-static drift toward the rotating anchor (pinned feel; NOT a chaser).
    this._t += dt;
    const a = this.anchorA0 + s.anchorSpin * this._t;
    const ax = this.spawn.x + s.anchorDist * Math.cos(a);
    const ay = this.spawn.y + s.anchorDist * Math.sin(a);
    const dx = ax - this.pos.x, dy = ay - this.pos.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.05) { // stop on arrival (the anchor outruns the drift, so it resumes)
      const st = Math.min(d, s.driftSpeed * dt);
      this.pos.x += (dx / d) * st;
      this.pos.y += (dy / d) * st;
    }
    this._arenaClamp(); // safety (the anchor is 8 u from a valid spawn; the clamp rarely binds)
    this.rot = Math.atan2(shipPos.y - this.pos.y, shipPos.x - this.pos.x);

    // Phase 2 (one-way): faster well interval, in-flight bolt telegraph x0.8.
    if (this.phase === 1 && this.hpFrac <= s.phase2HpFrac) {
      this.phase = 2;
      this.wellTimer *= s.wellPhase2Mult;
      if (this.boltTeleT >= 0) this.boltTeleT *= s.boltTelePhase2Mult;
    }

    // Well machine: the timer ticks always; on expiry with the entrance done, target a new
    // hazard well (deterministic clamp) + emit the telegraph ONCE; at cap (2 active) the
    // new range re-rolls deterministically - no telegraph while the field is full.
    this.wellTimer -= dt;
    if (this.wellTimer <= 0 && this.entered >= 1) {
      if (wellsAlive >= s.wellCap) {
        this.wellTimer = this.wellRng.range(s.wellMin, s.wellMax);
      } else {
        const t = this._pickWellTarget(shipPos, shipVel, s);
        ev.wellTele = { x: t.x, y: t.y };
        this.wellTimer = this.wellRng.range(s.wellMin, s.wellMax);
      }
    }

    // Bolt machine: the timer ticks always; on expiry (entrance done, no telegraph in
    // flight) start the 0.6 s aim telegraph; on telegraph end fire the heavy bolt at the
    // lead-aimed ship (aimed NOW, at fire time).
    this.boltTimer -= dt;
    if (this.boltTeleT >= 0) {
      this.boltTeleT -= dt;
      if (this.boltTeleT <= 0) {
        ev.boltDir = this._leadDir(shipPos, shipVel, s.boltSpeed);
        this.boltTeleT = -1;
        this.boltTimer = s.boltEvery;
      }
    } else if (this.boltTimer <= 0 && this.entered >= 1) {
      this.boltTeleT = s.boltTelegraph;
    }
    return ev;
  }

  /** One bullet hit (1 damage). Returns true when the hit kills it. ALWAYS targetable
   * (no invuln window - neither telegraph is an invulnerability). */
  hit() {
    if (!this.alive) return false;
    this.hp -= 1;
    this.hitFlash = 1;
    if (this.hp <= 0) { this.hp = 0; this.alive = false; return true; }
    return false;
  }

  /** HAZARD WELL target selection (fairness clamps, order matters):
   * (1) lead = ship + vel * wellLead (1.6 s of ship velocity);
   * (2) clamp the distance from the ship to [wellMinDist, wellMaxDist] (10..14) - a
   *     zero lead (stationary ship) aims along the boss -> ship direction at the min
   *     distance (the ship-at-center unit case: exactly 10 u);
   * (3) arena clamp: the center must stay within arenaRadius - wellRadius - 2 = 18.5 u.
   *     ARENA TAKES PRECEDENCE where both conflict (a rim ship can end up with the well
   *     closer than 10 u - the 6.6 / 6.49 invariant below still holds, so the ship is
   *     never inside at telegraph start). */
  _pickWellTarget(shipPos, shipVel, s) {
    const vx = shipVel ? shipVel.x : 0, vy = shipVel ? shipVel.y : 0;
    let dx = vx * s.wellLead, dy = vy * s.wellLead;
    let d = Math.hypot(dx, dy);
    if (d < 1e-6) { // stationary ship: aim along the boss -> ship direction
      dx = shipPos.x - this.pos.x;
      dy = shipPos.y - this.pos.y;
      d = Math.hypot(dx, dy) || 1;
    }
    const cl = d < s.wellMinDist ? s.wellMinDist : (d > s.wellMaxDist ? s.wellMaxDist : d);
    let tx = shipPos.x + (dx / d) * cl;
    let ty = shipPos.y + (dy / d) * cl;
    const maxR = this.cfg.arena.radius - s.wellRadius - 2.0; // 26 - 5.5 - 2 = 18.5
    const tr = Math.hypot(tx, ty);
    if (tr > maxR) { tx *= maxR / tr; ty *= maxR / tr; } // arena takes precedence
    return { x: tx, y: ty };
  }

  /** One collapse bolt: unit direction at the lead-aimed ship (lead = dist / boltSpeed). */
  _leadDir(shipPos, shipVel, speed) {
    const dist = Math.hypot(shipPos.x - this.pos.x, shipPos.y - this.pos.y) || 1;
    const vx = shipVel ? shipVel.x : 0, vy = shipVel ? shipVel.y : 0;
    const tx = shipPos.x + vx * (dist / speed);
    const ty = shipPos.y + vy * (dist / speed);
    const a = Math.atan2(ty - this.pos.y, tx - this.pos.x);
    return { x: Math.cos(a), y: Math.sin(a) };
  }

  /** Keep the singularity inside the arena rim (the same clamp the Brood uses). */
  _arenaClamp() {
    const R = this.cfg.arena.radius - this.radius;
    const d = v2Len(this.pos) || 1;
    if (d > R) { this.pos.x *= R / d; this.pos.y *= R / d; }
  }
}