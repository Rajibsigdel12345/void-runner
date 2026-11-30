// ST-665 (E115 P1): BATTER - the artillery kiter (wave 20+; W20 is a boss
// wave so the effective debut is W21). Spawns at the arena rim, flies in to
// a strafe band 17-22 u from the ship (the slot tracks the ship), and holds
// distance: it circles the player at strafeOmega, backs off at <= 15 u
// (backoffSpeed 4.0 u/s - catchable against the ship's 14 u/s) and
// re-approaches from >= 24 u. Every boltEvery 2.8 s it charges (1.1 s
// brightening telegraph - the barrel IS the warning) and fires ONE heavy
// aimed bolt (7.0 u/s, r 0.45) via game.js fireAimedBolt. 8 hits (+450).
// Contact costs a life. DOM-free, three-free. Determinism: the spawn
// bearing, the orbit radius and the strafe direction are FROZEN rng draws
// at spawn; step() draws no RNG so pinned runs stay bit-identical. The
// field pushes 'charge', 'fire' (no dir - game.js re-aims at the ship),
// 'hit' (non-lethal) and 'death' (self-expiry only - a bullet kill emits
// nothing from the field; game.js reads q.dead, awards + emits).
import { CONFIG } from './config.js';
import { v2, v2Len, angDiff } from './math.js';

export class BatterField {
  constructor(rng, cfg = CONFIG) {
    this.rng = rng;
    this.cfg = cfg;
    this.batters = [];
    this.events = []; // { kind: 'charge' | 'fire' | 'hit' | 'death', pos, self? }
    this.nextId = 1;
  }

  /** Spawn one batter at the arena rim. 'shipPos' is accepted for field
   * call parity with the other spawners but intentionally UNUSED: the rim
   * slot is defined in arena space, not ship space. Returns the batter, or
   * null to defer (the live cap is full). */
  spawn(shipPos = null) {
    const s = this.cfg.batter;
    if (this.batters.length >= s.maxConcurrent) return null;
    const a = this.rng.next() * Math.PI * 2; // FROZEN draw 1: spawn bearing (arena space)
    const orbitR = s.bandMin + this.rng.next() * (s.bandMax - s.bandMin); // FROZEN draw 2: orbit radius
    const strafeDir = this.rng.next() < 0.5 ? -1 : 1; // FROZEN draw 3: strafe direction
    const rim = this.cfg.arena.radius - s.radius;
    this.batters.push({
      id: this.nextId++,
      pos: v2(Math.cos(a) * rim, Math.sin(a) * rim),
      vel: v2(),
      radius: s.radius,
      heading: a + Math.PI, // face the arena centre (the ship side)
      state: 'enter',
      t: 0,
      age: 0,
      hp: s.hp,
      charged: false,
      hitFlash: 0,
      dead: false,
      orbitA: a,
      orbitR: orbitR,
      strafeDir: strafeDir,
      fireTimer: s.boltEvery,
    });
    return this.batters[this.batters.length - 1];
  }

  /** Advance all batters. dt is game-time (slow-mo scaled); shipPos is the
   * orbit centre (the slot tracks the ship). No RNG here. */
  step(dt, shipPos) {
    const s = this.cfg.batter;
    for (const b of this.batters) {
      if (b.dead) continue;
      b.age += dt;
      b.hitFlash = Math.max(0, b.hitFlash - 3 * dt);
      if (b.state === 'enter') {
        // Fly in from the rim to the strafe slot (the slot tracks the ship).
        const tx = shipPos.x + Math.cos(b.orbitA) * b.orbitR;
        const ty = shipPos.y + Math.sin(b.orbitA) * b.orbitR;
        const dx = tx - b.pos.x, dy = ty - b.pos.y;
        const d = Math.hypot(dx, dy) || 1;
        b.t += dt;
        if (d > 0.05) {
          const st = Math.min(d, s.enterSpeed * dt);
          b.pos = v2(b.pos.x + (dx / d) * st, b.pos.y + (dy / d) * st);
          b.heading = Math.atan2(dy, dx); // face the travel
        }
        if (b.t >= 6.0 || Math.abs(d - b.orbitR) < 1.2) {
          b.state = 'hover';
          b.t = 0;
          b.orbitA = Math.atan2(b.pos.y - shipPos.y, b.pos.x - shipPos.x); // re-derive the slot bearing (deterministic; covers the ship-flees edge)
        }
      } else { // hover: strafe band around the ship (15-26 u enforced)
        b.orbitA += b.strafeDir * s.strafeOmega * dt;
        let r = v2Len(v2(b.pos.x - shipPos.x, b.pos.y - shipPos.y));
        if (r < 15) r += s.backoffSpeed * dt;
        else if (r > s.reapproachBeyond) r -= s.enterSpeed * dt;
        else {
          const pull = b.orbitR - r;
          const maxStep = (Math.abs(pull) > 4 ? s.enterSpeed : 0.5) * dt;
          r += Math.max(-maxStep, Math.min(maxStep, pull));
        }
        r = Math.min(26, Math.max(15, r));
        b.pos = v2(shipPos.x + Math.cos(b.orbitA) * r, shipPos.y + Math.sin(b.orbitA) * r);
        b.vel = v2((b.pos.x - shipPos.x) * s.strafeOmega, (b.pos.y - shipPos.y) * s.strafeOmega); // renderer aid
        const want = Math.atan2(shipPos.y - b.pos.y, shipPos.x - b.pos.x); // face the ship
        b.heading += Math.max(-s.yawRate * dt, Math.min(s.yawRate * dt, angDiff(b.heading, want)));
        // Cadence: the charge cue fires once per shot, chargeTime before it.
        b.fireTimer -= dt;
        if (!b.charged && b.fireTimer <= s.chargeTime) {
          b.charged = true;
          this.events.push({ kind: 'charge', pos: v2(b.pos.x, b.pos.y) });
        }
        if (b.fireTimer <= 0) {
          b.charged = false;
          b.fireTimer += s.boltEvery;
          this.events.push({ kind: 'fire', pos: v2(b.pos.x, b.pos.y) });
        }
      }
      if (!b.dead && b.age >= s.maxAge) { // hard-cap self-expiry
        b.dead = true;
        this.events.push({ kind: 'death', pos: v2(b.pos.x, b.pos.y), self: true });
      }
    }
    this.compact();
  }

  /** Damage a batter by id. Non-lethal pushes 'hit'; LETHAL marks dead only
   * - game.js reads q.dead to award + emit. */
  hit(id, dmg = 1) {
    const b = this.batters.find(x => x.id === id && !x.dead);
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

  /** Force-remove a batter by id (ship contact). */
  destroy(id) {
    const b = this.batters.find(x => x.id === id && !x.dead);
    if (!b) return null;
    b.dead = true;
    this.compact();
    return b;
  }

  drainEvents() { const e = this.events; this.events = []; return e; }

  compact() {
    let w = 0;
    for (let i = 0; i < this.batters.length; i++) {
      if (!this.batters[i].dead) this.batters[w++] = this.batters[i];
    }
    this.batters.length = w;
  }

  get count() { return this.batters.length; }
  clear() { this.batters.length = 0; this.events.length = 0; this.nextId = 1; } // I190: fresh ID space per run
}
