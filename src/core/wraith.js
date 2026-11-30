// ST-668 (E115 P4): the WRAITH - boss variant 3, the pursuer. DOM-free, three-free.
// Fast homing 4.2 u/s (turn 2.4 rad/s) toward the ship; every 2.2 s a 3-bolt lead
// burst at 10 u/s (boltRadius 0.22); every 3.5-4.5 s a 0.7 s phase-lock telegraph
// (position FROZEN, fully targetable, lock-on glow) -> BLINK 18-24 u at 50-80 deg
// off the ship vector -> 0.5 s settle (NOT a valid target window). The blink uses a
// LOCAL PRNG (one frozen draw at construction; step() draws only blinkRng). World
// owns the fired bolts/score, so this stays unit-testable.

import { RNG } from './rng.js';
import { v2, v2Len } from './math.js';

/** ST-668: Wraith HP by wave - min(100, 70 + floor((wave-5)/5) * 8) -> W15 debut 86.
 * Pure + deterministic (mirrors the boss-cadence HP-curve idiom). */
export function wraithHpForWave(cfg, wave) {
  const w = cfg.wraith;
  return Math.min(w.hpCap, w.hpBase + Math.max(0, Math.floor((wave - w.hpAnchorWave) / w.hpStepWave)) * w.hpStep);
}

export class Wraith {
  constructor(rng, cfg, pos, hp) {
    const w = cfg.wraith;
    this.cfg = cfg;
    this.pos = pos;
    this.hp = this.maxHp = (typeof hp === 'number' && hp > 0) ? hp : wraithHpForWave(cfg, 15);
    this.radius = w.radius;
    this.alive = true;
    this.hitFlash = 0; // ST-385/E51: render juice - 1 on an HP hit, decays in step()
    this.entered = 0; // entrance progress 0..1 (gates bursts + blinks, NOT movement)
    this.kind = 'wraith';
    this.score = w.score; // headline kill score (World.bossDeath reads it)
    this.splitCount = w.splitCount;
    this.splitSize = w.splitSize;
    this.rot = 0; // heading (steered toward the ship in every state; body faces the ship)
    this.state = 'idle'; // 'idle' | 'telegraph' | 'settle'
    this.blinkTeleT = -1; // PUBLIC: seconds remaining of the 0.7 s telegraph, or -1 (renderer reads it)
    this.burstTimer = w.burstEvery;
    this.sinceBlink = 10; // large so the first blink is not gap-blocked (no prior blink)
    this.settleT = 0;
    this._vel = v2(0, 0);
    // ST-668: LOCAL blink PRNG - one frozen draw from the world rng at construction;
    // step() draws ONLY blinkRng (never the world rng). Deterministic per (rng, cfg).
    const seed = Math.floor(rng.next() * 0xffffffff) >>> 0;
    this.blinkRng = new RNG(seed);
    this.blinkTimer = this.blinkRng.range(w.blinkMin, w.blinkMax);
  }

  get hpFrac() { return this.alive ? this.hp / this.maxHp : 0; }

  /** Advance the pursuit + the 3-state blink machine. 3-arg (shipPos + shipVel).
   * Returns ONE event object: { burst: dirs[]|null, blinkStart: {x,y}|null,
   * blink: {from,to}|null, settleEnd: {x,y}|null }. */
  step(dt, shipPos, shipVel) {
    const w = this.cfg.wraith;
    const ev = { burst: null, blinkStart: null, blink: null, settleEnd: null };
    this.hitFlash = Math.max(0, this.hitFlash - this.cfg.fx.enemyHitFlash.decay * dt);
    this.entered = Math.min(1, this.entered + dt / w.enterTime);
    this.sinceBlink += dt;

    // Heading: steer toward the ship at turnRate in every state (body faces the target).
    const tgt = Math.atan2(shipPos.y - this.pos.y, shipPos.x - this.pos.x);
    let diff = tgt - this.rot;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    const maxTurn = w.turnRate * dt;
    this.rot += (diff > maxTurn ? maxTurn : diff < -maxTurn ? -maxTurn : diff);

    // Burst timer ticks in idle + telegraph (NOT settle); the burst is gated on entered.
    if (this.state !== 'settle') {
      this.burstTimer -= dt;
      if (this.burstTimer <= 0 && this.entered >= 1) {
        this.burstTimer += w.burstEvery;
        ev.burst = this._leadBurst(shipPos, shipVel, w);
      }
    }

    if (this.state === 'idle') {
      // Homing move (idle only - telegraph freezes position, settle holds it).
      this._vel = v2(Math.cos(this.rot) * w.speed, Math.sin(this.rot) * w.speed);
      this.pos.x += this._vel.x * dt;
      this.pos.y += this._vel.y * dt;
      this._arenaClamp(w);
      // Blink timer ticks in idle only; needs the entrance done + the min-gap satisfied.
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0 && this.entered >= 1 && this.sinceBlink >= w.minBlinkGap) {
        this.state = 'telegraph';
        this.blinkTeleT = w.telegraphDur;
        ev.blinkStart = { x: this.pos.x, y: this.pos.y };
      }
    } else if (this.state === 'telegraph') {
      // Position frozen (fully targetable); count down the telegraph then teleport.
      this.blinkTeleT -= dt;
      if (this.blinkTeleT <= 0) {
        const from = { x: this.pos.x, y: this.pos.y };
        const to = this._blinkTarget(shipPos, w);
        this.pos.x = to.x; this.pos.y = to.y;
        this._arenaClamp(w);
        ev.blink = { from, to: { x: this.pos.x, y: this.pos.y } };
        this.state = 'settle';
        this.settleT = w.settleDur;
        this.blinkTeleT = -1;
        this.sinceBlink = 0;
      }
    } else if (this.state === 'settle') {
      // 0.5 s settle - NOT a valid target window; then back to idle + re-roll the blink.
      this.settleT -= dt;
      if (this.settleT <= 0) {
        this.state = 'idle';
        this.blinkTimer = this.blinkRng.range(w.blinkMin, w.blinkMax);
        ev.settleEnd = { x: this.pos.x, y: this.pos.y };
      }
    }
    return ev;
  }

  /** One bullet hit (1 damage). Returns true when the hit kills it. The settle window
   * is NOT a valid target (no hp loss, no flash). */
  hit() {
    if (!this.alive) return false;
    if (this.state === 'settle') return false;
    this.hp -= 1;
    this.hitFlash = 1;
    if (this.hp <= 0) { this.hp = 0; this.alive = false; return true; }
    return false;
  }

  /** 3-bolt lead burst: aim at the ship's lead position, spread +/- burstSpread rad.
   * Returns three unit direction vectors (World fires them from the boss pos). */
  _leadBurst(shipPos, shipVel, w) {
    const dist = Math.hypot(shipPos.x - this.pos.x, shipPos.y - this.pos.y) || 1;
    const vx = shipVel ? shipVel.x : 0, vy = shipVel ? shipVel.y : 0;
    const tx = shipPos.x + vx * (dist / w.burstSpeed);
    const ty = shipPos.y + vy * (dist / w.burstSpeed);
    const la = Math.atan2(ty - this.pos.y, tx - this.pos.x);
    const out = [];
    for (const o of [-w.burstSpread, 0, w.burstSpread]) {
      const a = la + o;
      out.push({ x: Math.cos(a), y: Math.sin(a) });
    }
    return out;
  }

  /** Blink destination: up to 8 re-rolls (dist 18-24, side +/-, 50-80 deg off the ship
   * vector) until the landing is >= minShipDist from the ship; then arena-clamp, then a
   * post-clamp repair push if the clamp pulled it back too close. 3 blinkRng draws per
   * attempt (range + chance + range). */
  _blinkTarget(shipPos, w) {
    const baseAng = Math.atan2(shipPos.y - this.pos.y, shipPos.x - this.pos.x);
    let nx = this.pos.x, ny = this.pos.y;
    for (let i = 0; i < 8; i++) {
      const dist = this.blinkRng.range(w.blinkMinDist, w.blinkMaxDist);
      const side = this.blinkRng.chance(0.5) ? 1 : -1;
      const off = (this.blinkRng.range(w.blinkAngleMin, w.blinkAngleMax) * Math.PI / 180) * side;
      const a = baseAng + off;
      nx = this.pos.x + Math.cos(a) * dist;
      ny = this.pos.y + Math.sin(a) * dist;
      if (Math.hypot(nx - shipPos.x, ny - shipPos.y) >= w.minShipDist) break;
    }
    const R = this.cfg.arena.radius - w.radius;
    const d = v2Len({ x: nx, y: ny }) || 1;
    if (d > R) { nx *= R / d; ny *= R / d; }
    let sdx = nx - shipPos.x, sdy = ny - shipPos.y;
    let sdist = Math.hypot(sdx, sdy);
    if (sdist < w.minShipDist) { // post-clamp repair: push out along ship->wraith to exactly minShipDist
      if (sdist < 1e-6) { sdx = 1; sdy = 0; sdist = 1; }
      else { sdx /= sdist; sdy /= sdist; }
      nx = shipPos.x + sdx * w.minShipDist;
      ny = shipPos.y + sdy * w.minShipDist;
      const d2 = v2Len({ x: nx, y: ny }) || 1;
      if (d2 > R) { nx *= R / d2; ny *= R / d2; }
    }
    return { x: nx, y: ny };
  }

  /** Keep the wraith inside the arena rim (the same clamp the Warden uses). */
  _arenaClamp(w) {
    const R = this.cfg.arena.radius - w.radius;
    const d = v2Len(this.pos) || 1;
    if (d > R) { this.pos.x *= R / d; this.pos.y *= R / d; }
  }
}
