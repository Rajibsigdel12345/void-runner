// ST-667 (E115): PULSE - the disruptor (wave 24+; W24 % boss.everyWave 5 = 4, a
// valid non-boss debut). Drifts in at 1.2 u/s from the ring band and anchors at
// 5 u from the centre. 1.4 s telegraph -> one ring at 10 u/s out to 14 u; a ring
// crossing the ship slows it (accel x0.55 for 1.3 s, NO damage - one ship state).
// Cooldown 4.5 s; at most ONE ring in flight (field-level: a second pulse's
// telegraph HOLDS while any ring expands). 2 hits (+250). Contact costs a life.
// DOM-free, three-free. Determinism: spawn radius + bearing are FROZEN rng draws;
// step() draws no RNG so pinned runs stay bit-identical. The field pushes
// 'telegraph', 'ring', 'slow', 'hit', 'death' (self-expiry only); a bullet kill
// emits nothing from the field - game.js reads q.dead, awards + emits.
import { CONFIG } from './config.js';
import { v2 } from './math.js';

export class PulseField {
  constructor(rng, cfg = CONFIG) {
    this.rng = rng;
    this.cfg = cfg;
    this.pulses = [];
    this.events = []; // { kind: 'telegraph' | 'ring' | 'slow' | 'hit' | 'death', pos, self? }
    this.nextId = 1;
  }

  /** Spawn one pulse at a frozen (radius, bearing). Returns the pulse or null (cap full). */
  spawn() {
    const s = this.cfg.pulse;
    if (this.pulses.length >= s.maxConcurrent) return null;
    const r = s.spawnMin + this.rng.next() * (s.spawnMax - s.spawnMin); // FROZEN draw 1
    const a = this.rng.next() * Math.PI * 2; // FROZEN draw 2
    const pos = v2(Math.cos(a) * r, Math.sin(a) * r);
    this.pulses.push({
      id: this.nextId++,
      pos,
      vel: v2(),
      radius: s.radius,
      state: 'drift',
      t: 0,
      age: 0,
      hp: s.hp,
      hitFlash: 0,
      dead: false,
      ringR: 0,
      ringHit: false,
    });
    return this.pulses[this.pulses.length - 1];
  }

  /** Advance all pulses. dt is game-time (slow-mo scaled); shipPos = { x, y }. No RNG. */
  step(dt, shipPos) {
    const s = this.cfg.pulse;
    for (const b of this.pulses) {
      if (b.dead) continue;
      b.age += dt;
      b.hitFlash = Math.max(0, b.hitFlash - 3 * dt);
      if (b.state === 'drift') {
        const d = Math.hypot(b.pos.x, b.pos.y);
        if (d <= s.anchorR) {
          b.state = 'telegraph'; b.t = 0;
          this.events.push({ kind: 'telegraph', pos: v2(b.pos.x, b.pos.y) });
        } else {
          const inv = 1 / d;
          b.pos = v2(b.pos.x - b.pos.x * inv * s.driftSpeed * dt, b.pos.y - b.pos.y * inv * s.driftSpeed * dt);
        }
      } else if (b.state === 'telegraph') {
        b.t += dt;
        if (b.t >= s.telegraphDur) {
          const anyRing = this.pulses.some(o => !o.dead && o.state === 'ring');
          if (!anyRing) { b.state = 'ring'; b.ringR = 0; b.ringHit = false; this.events.push({ kind: 'ring', pos: v2(b.pos.x, b.pos.y) }); }
          // else HOLDS in telegraph until no ring is in flight
        }
      } else if (b.state === 'ring') {
        const prevR = b.ringR;
        b.ringR += s.ringSpeed * dt;
        const dist = Math.hypot(b.pos.x - shipPos.x, b.pos.y - shipPos.y);
        if (prevR < dist && dist <= b.ringR && !b.ringHit) { b.ringHit = true; this.events.push({ kind: 'slow', pos: v2(b.pos.x, b.pos.y) }); }
        if (b.ringR >= s.ringMax) { b.state = 'idle'; b.t = 0; }
      } else if (b.state === 'idle') {
        b.t += dt;
        if (b.t >= s.cooldown) { b.state = 'telegraph'; b.t = 0; this.events.push({ kind: 'telegraph', pos: v2(b.pos.x, b.pos.y) }); }
      }
      if (!b.dead && b.age >= s.maxAge) { b.dead = true; this.events.push({ kind: 'death', pos: v2(b.pos.x, b.pos.y), self: true }); }
    }
    this.compact();
  }

  hit(id, dmg = 1) { const b = this.pulses.find(x => x.id === id && !x.dead); if (!b) return null; b.hp -= dmg; b.hitFlash = 1; if (b.hp <= 0) { b.dead = true; this.compact(); } else { this.events.push({ kind: 'hit', pos: v2(b.pos.x, b.pos.y) }); } return b; }
  destroy(id) { const b = this.pulses.find(x => x.id === id && !x.dead); if (!b) return null; b.dead = true; this.compact(); return b; }
  drainEvents() { const e = this.events; this.events = []; return e; }
  compact() { let w = 0; for (let i = 0; i < this.pulses.length; i++) { if (!this.pulses[i].dead) this.pulses[w++] = this.pulses[i]; } this.pulses.length = w; }
  get count() { return this.pulses.length; }
  clear() { this.pulses.length = 0; this.events.length = 0; this.nextId = 1; }
}
