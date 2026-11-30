// ST-666 (E115 P2): AEGIS - the shield escort (wave 22+; W22 % boss
// everyWave 5 = 2, a valid non-boss debut). Guard = the nearest living
// non-boss enemy at spawn time (game.js _nearestLivingEnemy); if none is
// alive the spawn is skipped BEFORE any rng draw. The aegis orbits its
// escort at 2.5-3.5 u, 3.0 u/s, and its 60-degree negation arc points
// THROUGH the escort: bullets arriving from the far side inside the arc
// are erased (no combo credit). 8 negations -> 1.8 s stun (position
// frozen) + one slow aimed bolt. If the escort dies it panics: flees for
// 4 s then self-destructs (visual only, no damage). 3 hits (+350).
// Contact costs a life. DOM-free, three-free. Determinism: orbit radius,
// initial bearing and orbit direction are FROZEN rng draws at spawn;
// step() draws no RNG so pinned runs stay bit-identical. The field
// pushes 'negate', 'stun', 'fire' (the stun bolt - game.js aims it at
// the ship), 'hit' (non-lethal), 'selfdestruct' (flee end) and 'death'
// (self-expiry only); a bullet kill emits nothing from the field -
// game.js reads q.dead, awards + emits.
import { CONFIG } from './config.js';
import { v2, angDiff } from './math.js';

export class AegisField {
  constructor(rng, cfg = CONFIG) {
    this.rng = rng;
    this.cfg = cfg;
    this.aegises = [];
    this.events = []; // { kind: 'negate' | 'stun' | 'fire' | 'hit' | 'selfdestruct' | 'death', pos, self? }
    this.nextId = 1;
  }

  /** Spawn one aegis orbiting the escort given by (escortKey, ep).
   * escortKey = { fk, id } into the world enemy arrays; ep = { x, y, vx, vy }
   * is the escort's live position/velocity. Both required (a missing
   * escort means the spawn is skipped BEFORE any rng draw). Returns the
   * aegis or null (live cap full). */
  spawn(escortKey = null, ep = null) {
    const s = this.cfg.aegis;
    if (!escortKey || !ep) return null;
    if (this.aegises.length >= s.maxConcurrent) return null;
    const orbitR = s.orbitMin + this.rng.next() * (s.orbitMax - s.orbitMin); // FROZEN draw 1: orbit radius
    const bearing = this.rng.next() * Math.PI * 2; // FROZEN draw 2: initial bearing about the escort
    const orbitDir = this.rng.next() < 0.5 ? -1 : 1; // FROZEN draw 3: orbit direction
    // Place the aegis BEHIND the escort's travel (fallback: the bearing) so
    // the negation arc faces the approach side.
    const sp = Math.hypot(ep.vx, ep.vy);
    const sx = sp > 0.15 ? -ep.vx / sp : Math.cos(bearing);
    const sy = sp > 0.15 ? -ep.vy / sp : Math.sin(bearing);
    const pos = v2(ep.x + sx * orbitR, ep.y + sy * orbitR);
    this.aegises.push({
      id: this.nextId++,
      pos: pos,
      vel: v2(),
      radius: s.radius,
      heading: Math.atan2(ep.y - pos.y, ep.x - pos.x), // face the escort
      state: 'orbit',
      t: 0,
      age: 0,
      hp: s.hp,
      hitFlash: 0,
      negFlash: 0,
      dead: false,
      orbitA: Math.atan2(pos.y - ep.y, pos.x - ep.x),
      orbitR: orbitR,
      orbitDir: orbitDir,
      negations: 0,
      stunT: 0,
      lastEscortPos: v2(ep.x, ep.y),
      fleeDir: null,
      fleeT: 0,
      escortKey: escortKey,
    });
    return this.aegises[this.aegises.length - 1];
  }

  /** Advance all aegises. dt is game-time (slow-mo scaled); escortFn(key)
   * resolves the live escort { x, y, vx, vy } or null (escort gone).
   * No RNG here. */
  step(dt, escortFn) {
    const s = this.cfg.aegis;
    for (const b of this.aegises) {
      if (b.dead) continue;
      b.age += dt;
      b.hitFlash = Math.max(0, b.hitFlash - 3 * dt);
      b.negFlash = Math.max(0, b.negFlash - 3 * dt);
      if (b.stunT > 0) { // frozen in place (the overload)
        b.stunT -= dt;
        continue;
      }
      if (b.state === 'orbit') {
        const esc = escortFn ? escortFn(b.escortKey) : null;
        if (!esc) { // escort gone: panic flee
          b.state = 'flee';
          const fx = b.pos.x - b.lastEscortPos.x, fy = b.pos.y - b.lastEscortPos.y;
          const fl = Math.hypot(fx, fy) || 1;
          b.fleeDir = v2(fx / fl, fy / fl);
          b.fleeT = 0;
          continue;
        }
        b.orbitA += b.orbitDir * (s.orbitSpeed / b.orbitR) * dt;
        b.pos = v2(esc.x + Math.cos(b.orbitA) * b.orbitR, esc.y + Math.sin(b.orbitA) * b.orbitR);
        b.lastEscortPos = v2(esc.x, esc.y);
        b.vel = v2(-Math.sin(b.orbitA) * b.orbitDir * s.orbitSpeed, Math.cos(b.orbitA) * b.orbitDir * s.orbitSpeed); // renderer aid
        const want = Math.atan2(esc.y - b.pos.y, esc.x - b.pos.x); // face the escort
        b.heading += Math.max(-s.yawRate * dt, Math.min(s.yawRate * dt, angDiff(b.heading, want)));
      } else { // flee: panic run, then self-destruct (visual only, no damage)
        b.pos = v2(b.pos.x + b.fleeDir.x * s.fleeSpeed * dt, b.pos.y + b.fleeDir.y * s.fleeSpeed * dt);
        b.vel = v2(b.fleeDir.x * s.fleeSpeed, b.fleeDir.y * s.fleeSpeed);
        b.fleeT += dt;
        if (b.fleeT >= s.fleeDur) {
          b.dead = true;
          this.events.push({ kind: 'selfdestruct', pos: v2(b.pos.x, b.pos.y) });
        }
      }
      if (!b.dead && b.age >= s.maxAge) { // hard-cap self-expiry
        b.dead = true;
        this.events.push({ kind: 'death', pos: v2(b.pos.x, b.pos.y), self: true });
      }
    }
    this.compact();
  }

  /** Try to negate a player bullet at (bx, by) with one live orbiting
   * aegis: the bullet must arrive from the FAR side (past the escort,
   * dd >= 0.95 cd) inside the arcHalf cone pointing THROUGH the escort.
   * No RNG. Returns the negating aegis or null. On success: 'negate';
   * on the negationsToStun-th: 'stun' + 'fire' (game.js aims the bolt). */
  tryNegate(bx, by, esc) {
    const s = this.cfg.aegis;
    for (const b of this.aegises) {
      if (b.dead || b.stunT > 0 || b.state !== 'orbit') continue;
      const cx = esc.x - b.pos.x, cy = esc.y - b.pos.y;
      const cd = Math.hypot(cx, cy) || 1;
      const dx = bx - b.pos.x, dy = by - b.pos.y;
      const dd = Math.hypot(dx, dy) || 1;
      const farSide = dd >= 0.95 * cd;
      const inCone = (cx * dx + cy * dy) / (cd * dd) >= Math.cos(s.arcHalf); // ST-666 fix: full 2-D dot (missing + cy * dy made the arc x-axis-dependent)
      if (!farSide || !inCone) continue;
      b.negations += 1;
      b.negFlash = 1;
      this.events.push({ kind: 'negate', pos: v2(b.pos.x, b.pos.y) });
      if (b.negations >= s.negationsToStun) {
        b.negations = 0;
        b.stunT = s.stunDur;
        this.events.push({ kind: 'stun', pos: v2(b.pos.x, b.pos.y) });
        this.events.push({ kind: 'fire', pos: v2(b.pos.x, b.pos.y) });
      }
      return b;
    }
    return null;
  }

  /** Damage an aegis by id. Non-lethal pushes 'hit'; LETHAL marks dead only
   * - game.js reads q.dead to award + emit. */
  hit(id, dmg = 1) {
    const b = this.aegises.find(x => x.id === id && !x.dead);
    if (!b) return null;
    b.hp -= dmg;
    b.hitFlash = 1;
    if (b.hp <= 0) {
      b.dead = true;
      this.compact();
    } else {
      this.events.push({ kind: 'hit', pos: v2(b.pos.x, b.pos.y) });
    }
    return b;
  }

  /** Force-remove an aegis by id (ship contact). */
  destroy(id) {
    const b = this.aegises.find(x => x.id === id && !x.dead);
    if (!b) return null;
    b.dead = true;
    this.compact();
    return b;
  }

  drainEvents() { const e = this.events; this.events = []; return e; }

  compact() {
    let w = 0;
    for (let i = 0; i < this.aegises.length; i++) {
      if (!this.aegises[i].dead) this.aegises[w++] = this.aegises[i];
    }
    this.aegises.length = w;
  }

  get count() { return this.aegises.length; }
  clear() { this.aegises.length = 0; this.events.length = 0; this.nextId = 1; } // I190: fresh ID space per run
}