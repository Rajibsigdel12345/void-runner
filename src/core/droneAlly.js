// Void Runner - drone companion ally core (ST-702/I750). DOM-free, three-free.
// A small support drone orbits the player ship while the 'drone' power-up is
// active. No RNG in step(): the orbit is a deterministic angle advance, the
// target is the nearest live rock (else nearest live ship), and firing is
// range-gated on a fixed interval. The returned shot descriptor is fired
// through World.allyWeapons (a dedicated Weapons instance) so the player's
// bullet pool and RNG stream stay untouched; the drone itself draws nothing.

import { CONFIG } from './config.js';

/** Pure targeting: nearest live rock within `range` of `pos`; if none, the
 *  nearest live ship entry. Entries need { dead, pos:{x,y} }. First-seen
 *  strict-< on distance-squared (same tie-break as _nearestLivingEnemy).
 *  Returns { x, y, kind: 'rock'|'ship' } or null. No rng. */
export function pickTarget(pos, rocks, ships, range) {
  const r2 = range * range;
  let best = null, bd = r2;
  for (const r of rocks) {
    if (!r || r.dead) continue;
    const dx = r.pos.x - pos.x, dy = r.pos.y - pos.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bd) { bd = d2; best = { x: r.pos.x, y: r.pos.y, kind: 'rock' }; }
  }
  if (best) return best;
  bd = r2;
  for (const s of ships) {
    if (!s || s.dead) continue;
    const dx = s.pos.x - pos.x, dy = s.pos.y - pos.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bd) { bd = d2; best = { x: s.pos.x, y: s.pos.y, kind: 'ship' }; }
  }
  return best;
}

/** Orbiting ally. `cfg` reads powerup.types.drone {dur, orbitR, spin, range,
 *  interval, dmg}. step() is pure (no rng): it returns a shot descriptor
 *  { x, y, angle, dmg } at most once per interval, or null. */
export class DroneAlly {
  constructor(cfg = CONFIG) {
    this.cfg = cfg.powerup.types.drone;
    this.angle = 0;          // orbit phase (rad) around the ship
    this.pos = { x: 0, y: 0 }; // world position this frame (render reads it)
    this.cooldown = 0;
    this.lastShot = null;    // shot descriptor this frame (null = no fire)
  }

  /** @returns {{x:number,y:number,angle:number,dmg:number}|null} shot to fire, or null. */
  step(dt, shipPos, rocks, ships, alive) {
    const s = this.cfg;
    this.lastShot = null;
    if (!alive) { this.cooldown = 0; return null; }
    this.angle += s.spin * dt;
    this.pos.x = shipPos.x + Math.cos(this.angle) * s.orbitR;
    this.pos.y = shipPos.y + Math.sin(this.angle) * s.orbitR;
    this.cooldown -= dt;
    const t = pickTarget(this.pos, rocks, ships, s.range);
    if (t && this.cooldown <= 0) {
      this.cooldown = s.interval;
      this.lastShot = { x: this.pos.x, y: this.pos.y, angle: Math.atan2(t.y - this.pos.y, t.x - this.pos.x), dmg: s.dmg };
    }
    return this.lastShot;
  }

  clear() { this.angle = 0; this.pos = { x: 0, y: 0 }; this.cooldown = 0; this.lastShot = null; }
}
