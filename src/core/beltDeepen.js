// ST-681 (I729, E117): belt deepening - the late-run cap table + the once-per-run
// wreckage cluster. Pure core: no DOM, no three, no RNG inside (the caller passes
// the shared-rng draws for the cluster anchor, so the wave-start RNG stream stays
// deterministic and testable).

/** Belt-layer cap at a wave: the base cfg.belt.max, replaced by the LAST lateMax rung
 *  whose wave is at or below the given wave (belt.lateMax absent = flat base max). */
export function beltCapFor(wave, belt) {
  let cap = belt.max;
  if (belt.lateMax) for (const t of belt.lateMax) if (wave >= t.wave) cap = t.max;
  return cap;
}

/** Highest belt cap across the whole table - the render pool must cover it, not just
 *  the early-game base max. */
export function beltPoolCap(belt) {
  let cap = belt.max;
  if (belt.lateMax) for (const t of belt.lateMax) cap = Math.max(cap, t.max);
  return cap;
}

/** Wreckage-cluster slot positions (ST-681/I729). Anchor = a polar offset from the
 *  ship built from the two shared-rng draws (u, v in [0,1)): angle u*2PI, radius
 *  8 + v*14 (8..22). If the anchor lands inside cl.minShipDist of the ship, its radial
 *  shortfall is reflected across that circle (rad = 2*minShipDist - rad) - the
 *  deterministic ship-avoid flip (no draws). The ring is even: count slots at
 *  spacing from the anchor. Every slot is radially clamped inside the arena. */
export function beltClusterSlots(ship, cl, u, v, arenaRadius) {
  const ang = u * Math.PI * 2;
  let rad = 8 + v * 14;
  if (rad < cl.minShipDist) rad = 2 * cl.minShipDist - rad;
  const ax = ship.x + Math.cos(ang) * rad;
  const ay = ship.y + Math.sin(ang) * rad;
  const n = cl.count;
  const lim = arenaRadius - 1.5; // M rock radius 1.3 + rim margin
  const slots = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    let x = ax + Math.cos(a) * cl.spacing;
    let y = ay + Math.sin(a) * cl.spacing;
    const d = Math.sqrt(x * x + y * y);
    if (d > lim) { const s = lim / d; x *= s; y *= s; }
    slots.push({ x, y });
  }
  return slots;
}
