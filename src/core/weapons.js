// Void Runner - weapons core (ST-007). DOM-free, three-free.
// ST-694 (I742): weapon loadout foundation. A weapon "spec" is the base CONFIG.weapon
// shallow-merged with the per-weapon override from CONFIG.weapons[key] (kind, and any
// of fireInterval/bulletSpeed/bulletLife/bulletRadius/maxBullets/homing/levels plus
// rail-only dmg/pierce). The default cannon is an empty override -> bit-identical values.
// Each bullet carries dmg (default 1) + pierce (default 0) + kind. markHit consumes one
// pierce per hit-event (survives) until the budget is spent, then dies.
import { CONFIG } from './config.js';
import { v2 } from './math.js';

/** Pure: resolve a weapon key to its full spec (base weapon + registry override). */
export function weaponSpecFor(cfg, key) {
  const reg = (cfg.weapons && cfg.weapons[key]) || { kind: 'cannon' };
  return { ...cfg.weapon, ...reg };
}

export class Weapons {
  constructor(cfg = CONFIG, spec = null) {
    this.cfg = cfg;
    this.spec = spec || weaponSpecFor(cfg, 'cannon');
    this.bullets = []; // { id, pos, vel, life, radius, dmg, pierce, kind, dead }
    this.cooldown = 0;
    this.nextId = 1;
  }

  /** Single shot in a direction (rad). Returns bullet or null (on cooldown / at cap). */
  fire(pos, angle, rateMul = 1, extra = null) {
    const w = this.spec;
    if (this.cooldown > 0 || this.bullets.length >= w.maxBullets) return null;
    this.cooldown = w.fireInterval / Math.max(0.0001, rateMul);
    return this._spawn(pos, angle, extra);
  }

  /**
   * Multi-shot (spread power-up). `count` bullets across `arc` total radians.
   * Consumes one cooldown cycle for the whole burst.
   */
  fireSpread(pos, angle, count = 1, arc = 0, rateMul = 1, extra = null) {
    const w = this.spec;
    if (this.cooldown > 0) return [];
    const fired = [];
    const room = w.maxBullets - this.bullets.length;
    const n = Math.min(count, room);
    if (n <= 0) return fired;
    this.cooldown = w.fireInterval / Math.max(0.0001, rateMul);
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1; // -1..1 across the arc
      const b = this._spawn(pos, angle + t * arc, extra);
      if (b) fired.push(b);
    }
    return fired;
  }

  _spawn(pos, angle, extra = null) {
    const w = this.spec;
    const b = {
      id: this.nextId++,
      pos: v2(pos.x, pos.y),
      vel: v2(Math.cos(angle) * w.bulletSpeed, Math.sin(angle) * w.bulletSpeed),
      life: w.bulletLife,
      radius: w.bulletRadius,
      dmg: extra && typeof extra.dmg === 'number' ? extra.dmg : 1,
      pierce: extra && typeof extra.pierce === 'number' ? extra.pierce : 0,
      bounces: 0, // I807/ST-735 (E137 P2): mirror rim-reflection budget (0 when mirror off)
      kind: w.kind,
      blastRadius: extra && typeof extra.blastRadius === 'number' ? extra.blastRadius : (w.blastRadius || 0), // ST-696 (I744): plasma AoE (0 = no blast; cannon/rail/missile bit-identical)
      dead: false,
    };
    this.bullets.push(b);
    return b;
  }

  /** Step bullets; while `homing` (MAGNET) is on, each bullet gently steers toward the
   * nearest rock within homing.range (max turn homing.turn rad/s, speed preserved). */
  step(dt, homing = false, rocks = null, mirror = null) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    const hasRocks = !!(rocks && rocks.length);
    const hw = hasRocks ? this.spec.homing : null;
    const rangeSq = hw ? hw.range * hw.range : 0;
    for (const b of this.bullets) {
      if (b.dead) continue;
      // ST-695 (I743): missiles always seek the nearest rock; MAGNET makes every bullet seek.
      const h = hasRocks && (homing || b.kind === 'missile');
      if (h) {
        let bx = 0, by = 0, best = null, bestD2 = rangeSq;
        for (const r of rocks) {
          if (r.dead) continue;
          const dx = r.pos.x - b.pos.x, dy = r.pos.y - b.pos.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < bestD2) { bestD2 = d2; best = r; bx = r.pos.x; by = r.pos.y; }
        }
        if (best) {
          const sp = Math.hypot(b.vel.x, b.vel.y) || 1;
          let cur = Math.atan2(b.vel.y, b.vel.x);
          const tgt = Math.atan2(by - b.pos.y, bx - b.pos.x);
          let diff = tgt - cur;
          while (diff > Math.PI) diff -= 2 * Math.PI;
          while (diff < -Math.PI) diff += 2 * Math.PI;
          const maxTurn = hw.turn * dt;
          cur += diff > maxTurn ? maxTurn : diff < -maxTurn ? -maxTurn : diff;
          b.vel.x = Math.cos(cur) * sp;
          b.vel.y = Math.sin(cur) * sp;
        }
      }
      b.pos.x += b.vel.x * dt;
      b.pos.y += b.vel.y * dt;
      // I807/ST-735 (E137 P2): MIRROR rim reflection - a bullet leaving the arena rim
      // (dot > 0 radial out) reflects once per bullet; the dot > 0 guard spares inward-moving
      // bullets (e.g. homing missiles outside the rim turning back in). Deterministic, no RNG.
      if (mirror && b.bounces < mirror.bounces) {
        const d = Math.hypot(b.pos.x, b.pos.y);
        if (d > mirror.radius) {
          const inv = 1 / (d || 1);
          const nx = b.pos.x * inv, ny = b.pos.y * inv;
          const dot = b.vel.x * nx + b.vel.y * ny;
          if (dot > 0) {
            b.vel.x -= 2 * dot * nx;
            b.vel.y -= 2 * dot * ny;
            b.pos.x = nx * mirror.radius;
            b.pos.y = ny * mirror.radius;
            b.bounces++;
          }
        }
      }
      b.life -= dt;
      if (b.life <= 0) b.dead = true;
    }
    if (this.bullets.some(b => b.dead)) this.compact();
  }

  compact() {
    let w = 0;
    for (let i = 0; i < this.bullets.length; i++) {
      const b = this.bullets[i];
      // ST-696 (I744): a dead plasma orb persists ONE tick so the end-of-tick blast
      // pass (game.js resolveBulletRocks) can detonate it at its death point; the
      // pass marks blastDone, so the next compact removes it. Non-plasma unchanged.
      // I777/ST-724 (E128 P1): dead missiles get the same one-tick linger for the
      // splash pass (life-expiry otherwise compacted them before resolveBulletRocks).
      if (!b.dead || ((b.kind === 'plasma' || b.kind === 'missile') && !b.blastDone)) this.bullets[w++] = b;
    }
    this.bullets.length = w;
  }

  /** One hit-event on bullet `id`. ST-694: a pierce>0 bullet spends one pierce (survives);
   * otherwise it dies. A bolt therefore deals exactly pierce+1 hit-events in total. */
  markHit(id) {
    const b = this.bullets.find(x => x.id === id && !x.dead);
    if (!b) return false; // ST-702 (I750): caller can tell which pool the hit landed in
    if (b.pierce > 0) b.pierce--;
    else b.dead = true;
    return true;
  }

  clear() { this.bullets.length = 0; this.cooldown = 0; this.nextId = 1; } // I190: fresh ID space per run
  get count() { return this.bullets.length; }
}