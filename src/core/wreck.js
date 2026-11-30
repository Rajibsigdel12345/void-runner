// ST-689 (E119): WRECK - the drifting station wreck (wave 16+; W16 % boss.everyWave
// 5 = 1, a valid non-boss debut; endless-only - campaign + replay stay NEUTRAL).
// One at a time. Enters at r 27 on a seeded angle and crosses the arena on a chord
// (perpendicular offset <= 1.2 u from the centre) at 2.3-2.7 u/s, spinning at
// 0.1-0.3 rad/s, with a lateral wobble (1.2 u @ 0.35 rad/s - a fixed constant, NOT
// an rng draw). Pure path: pos = wreckPosOf(w) - no per-frame integration, NO RNG
// in step. Exits when |pos| > 30 (drifted out). Seeded cooldown 18-30 s between
// wrecks (drawn at spawn only, owned by game.js). Bullets are ABSORBED silently
// (no SFX, no kill emit, no score, no killFeed, no onPlayerBulletHit); the wreck
// has no hp and stays live (incl. through boss waves - documented). Rocks and
// enemies pass through (documented). DOM-free, three-free.
import { CONFIG } from './config.js';
import { v2 } from './math.js';

/** ST-689 (E119): the frozen path P(t) of one wreck. The straight line through
 *  E = entryR * r_hat at perpendicular distance |off| from the centre, heading
 *  inward, plus a lateral wobble n_hat * wobbleA * sin(freq * t) (wobble = 0 at
 *  t = 0, so the entry is EXACTLY at r = entryR). Deterministic in (w, t). */
export function wreckPosOf(w, s) {
  const ca = Math.cos(w.angle), sa = Math.sin(w.angle);
  const tx = -sa, ty = ca; // tangent at the entry point
  const k = w.off / Math.sqrt(s.entryR * s.entryR - w.off * w.off);
  const inv = 1 / Math.sqrt(1 + k * k);
  const dx = (k * tx - ca) * inv, dy = (k * ty - sa) * inv; // inward chord direction
  const dist = w.speed * w.t;
  const wob = w.wobbleA * Math.sin(s.wobbleFreq * w.t);
  return v2(
    s.entryR * ca + dx * dist + dy * wob, // n_hat = (d.y, -d.x)
    s.entryR * sa + dy * dist - dx * wob,
  );
}

export class WreckField {
  constructor(rng, cfg = CONFIG) {
    this.rng = rng;
    this.cfg = cfg;
    this.wrecks = [];
    this.events = []; // always empty (the wreck emits no events - no SFX by contract)
    this.nextId = 1;
  }

  /** Spawn one wreck on a frozen (angle, chord offset, speed, spin, wobble).
   *  Returns the wreck, or null when the cap is full (NO rng draw on cap full). */
  spawn() {
    const s = this.cfg.wreck;
    if (this.wrecks.length >= s.maxConcurrent) return null;
    const angle = this.rng.next() * Math.PI * 2; // FROZEN draw 1: entry angle
    const off = (this.rng.next() * 2 - 1) * s.chordOffset; // FROZEN draw 2: signed chord offset
    const speed = s.speedMin + this.rng.next() * (s.speedMax - s.speedMin); // FROZEN draw 3
    const spin = s.spinMin + this.rng.next() * (s.spinMax - s.spinMin); // FROZEN draw 4
    const wobbleA = s.wobble * this.rng.next(); // FROZEN draw 5
    const w = {
      id: this.nextId++,
      angle, off, speed, spin, wobbleA,
      t: 0,
      age: 0,
      radius: s.radius,
      pos: v2(),
      dead: false,
    };
    w.pos = wreckPosOf(w, s); // the entry point (r = entryR exactly; wobble = 0 at t = 0)
    this.wrecks.push(w);
    return w;
  }

  /** Advance all wrecks: t only (pure path - no per-frame integration, no RNG). */
  step(dt) {
    const s = this.cfg.wreck;
    for (const w of this.wrecks) {
      if (w.dead) continue;
      w.t += dt;
      w.age += dt;
      w.pos = wreckPosOf(w, s);
      if (Math.hypot(w.pos.x, w.pos.y) > s.exitR) w.dead = true; // drifted out
    }
    this.compact();
  }

  drainEvents() { const e = this.events; this.events = []; return e; }
  compact() { let w2 = 0; for (let i = 0; i < this.wrecks.length; i++) { if (!this.wrecks[i].dead) this.wrecks[w2++] = this.wrecks[i]; } this.wrecks.length = w2; }
  get count() { return this.wrecks.length; }
  clear() { this.wrecks.length = 0; this.events.length = 0; this.nextId = 1; }
}
