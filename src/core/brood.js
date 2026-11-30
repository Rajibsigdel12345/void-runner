// ST-676 (E116 P2): the BROOD CARRIER - boss variant 4, the summoner. DOM-free, three-free.
// A slow orbiting brood sac (0.5 rad/s around the arena center, body faces the ship);
// every ~3.4 s a 5-bolt lead-aimed volley at 7.0 u/s (radius 0.30, even spread +/-0.30 rad,
// PAUSED during the hatch telegraph); every 4.5-6.0 s (LOCAL PRNG) a 0.8 s hatch telegraph
// -> hatches up to 3 minions (drone/drone/stinger) radially outward from the arena center,
// capped at 6 minions alive (partial hatches when some are alive; 6 -> re-roll, no telegraph).
// One-way phase 2 at hpFrac <= 0.5: 6-bolt volleys, hatch timer x0.75. The hatch uses a
// LOCAL PRNG (one frozen draw at construction; step() draws only hatchRng). World owns the
// minions/bolts/score, so this stays unit-testable.

import { RNG } from './rng.js';
import { v2, v2Len } from './math.js';

/** ST-676: Brood Carrier HP by wave - min(110, 75 + floor((wave-20)/5) * 9) -> W20 debut 75.
 * Pure + deterministic (mirrors the boss-cadence HP-curve idiom). */
export function broodHpForWave(cfg, wave) {
  const b = cfg.brood;
  return Math.min(b.hpCap, b.hpBase + Math.max(0, Math.floor((wave - b.hpAnchorWave) / b.hpStepWave)) * b.hpStep);
}

export class Brood {
  constructor(rng, cfg, pos, hp) {
    const b = cfg.brood;
    this.cfg = cfg;
    this.pos = pos;
    this.hp = this.maxHp = (typeof hp === 'number' && hp > 0) ? hp : broodHpForWave(cfg, 20);
    this.radius = b.radius;
    this.alive = true;
    this.hitFlash = 0; // ST-385/E51: render juice - 1 on an HP hit, decays in step()
    this.entered = 0; // entrance progress 0..1 (gates hatches + volleys, NOT movement)
    this.kind = 'brood';
    this.score = b.score; // headline kill score (World.bossDeath reads it)
    this.splitCount = b.splitCount;
    this.splitSize = b.splitSize;
    this.rot = 0; // heading (faced at the ship every frame)
    this.phase = 1; // 1 normal | 2 (one-way at hpFrac <= phase2HpFrac)
    this.hatching = false; // true during the 0.8 s hatch telegraph
    this.hatchTeleT = -1; // PUBLIC: seconds remaining of the hatch telegraph, or -1 (renderer reads it)
    this._hatchCount = 0; // minions committed for the in-flight hatch
    this.orbitAngle = Math.atan2(pos.y, pos.x); // slow orbit around the arena center
    this.orbitRadius = Math.min(v2Len(pos) || 1, cfg.arena.radius - this.radius);
    this.volleyTimer = b.volleyEvery;
    // ST-676: LOCAL hatch PRNG - one frozen draw from the world rng at construction;
    // step() draws ONLY hatchRng (never the world rng). Deterministic per (rng, cfg).
    const seed = Math.floor(rng.next() * 0xffffffff) >>> 0;
    this.hatchRng = new RNG(seed);
    this.hatchTimer = this.hatchRng.range(b.hatchMin, b.hatchMax);
  }

  get hpFrac() { return this.alive ? this.hp / this.maxHp : 0; }

  /** Advance the slow orbit + the hatch/volley machine. 4-arg (shipPos, shipVel,
   * minionsAlive). Returns ONE event object: { hatch: {x,y,count}|null,
   * volley: dirs[]|null }. */
  step(dt, shipPos, shipVel, minionsAlive = 0) {
    const b = this.cfg.brood;
    const ev = { hatch: null, volley: null };
    this.hitFlash = Math.max(0, this.hitFlash - this.cfg.fx.enemyHitFlash.decay * dt);
    this.entered = Math.min(1, this.entered + dt / b.enterTime);

    // Slow orbit around the arena center (body faces the ship).
    this.orbitAngle += b.orbitSpeed * dt;
    this.pos.x = Math.cos(this.orbitAngle) * this.orbitRadius;
    this.pos.y = Math.sin(this.orbitAngle) * this.orbitRadius;
    this._arenaClamp();
    this.rot = Math.atan2(shipPos.y - this.pos.y, shipPos.x - this.pos.x);

    // Phase 2 (one-way): 6-bolt volleys, faster hatches (timer x0.75 on entry).
    if (this.phase === 1 && this.hpFrac <= b.phase2HpFrac) {
      this.phase = 2;
      this.hatchTimer *= b.hatchPhase2Mult;
    }

    // Hatch machine: the timer ticks always; on expiry with the entrance done, commit
    // a hatch (count decided NOW, deterministic) + telegraph; 0 slots -> re-roll.
    this.hatchTimer -= dt;
    if (this.hatchTimer <= 0 && !this.hatching && this.entered >= 1) {
      const slots = b.minionCap - minionsAlive;
      if (slots <= 0) {
        this.hatchTimer = this.hatchRng.range(b.hatchMin, b.hatchMax);
      } else {
        this._hatchCount = Math.min(3, slots);
        this.hatching = true;
        this.hatchTeleT = b.hatchTelegraph;
      }
    }
    if (this.hatching) {
      this.hatchTeleT -= dt;
      if (this.hatchTeleT <= 0) {
        ev.hatch = { x: this.pos.x, y: this.pos.y, count: this._hatchCount };
        this.hatching = false;
        this.hatchTeleT = -1;
        this.hatchTimer = this.hatchRng.range(b.hatchMin, b.hatchMax);
      }
    }

    // Volley machine: PAUSED during the hatch telegraph (the sac is busy hatching);
    // gated on the entrance.
    if (!this.hatching) {
      this.volleyTimer -= dt;
      if (this.volleyTimer <= 0 && this.entered >= 1) {
        this.volleyTimer += b.volleyEvery;
        ev.volley = this._leadVolley(shipPos, shipVel, b);
      }
    }
    return ev;
  }

  /** One bullet hit (1 damage). Returns true when the hit kills it. ALWAYS targetable
   * (no invuln window - the hatch telegraph is not an invulnerability). */
  hit() {
    if (!this.alive) return false;
    this.hp -= 1;
    this.hitFlash = 1;
    if (this.hp <= 0) { this.hp = 0; this.alive = false; return true; }
    return false;
  }

  /** 5-bolt (6 in phase 2) lead volley: aim at the ship's lead position, even spread
   * over +/- volleySpread rad. Returns unit direction vectors (World fires them). */
  _leadVolley(shipPos, shipVel, b) {
    const dist = Math.hypot(shipPos.x - this.pos.x, shipPos.y - this.pos.y) || 1;
    const vx = shipVel ? shipVel.x : 0, vy = shipVel ? shipVel.y : 0;
    const tx = shipPos.x + vx * (dist / b.volleySpeed);
    const ty = shipPos.y + vy * (dist / b.volleySpeed);
    const la = Math.atan2(ty - this.pos.y, tx - this.pos.x);
    const n = this.phase === 2 ? b.volleyCount + 1 : b.volleyCount;
    const out = [];
    for (let i = 0; i < n; i++) {
      const o = (2 * i - (n - 1)) / (n - 1) * b.volleySpread;
      const a = la + o;
      out.push({ x: Math.cos(a), y: Math.sin(a) });
    }
    return out;
  }

  /** Keep the brood inside the arena rim (the same clamp the Warden uses). */
  _arenaClamp() {
    const R = this.cfg.arena.radius - this.radius;
    const d = v2Len(this.pos) || 1;
    if (d > R) { this.pos.x *= R / d; this.pos.y *= R / d; }
  }
}
