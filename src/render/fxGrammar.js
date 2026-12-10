// E138 P1 (ST-736): HAZARD FX VOCABULARY - the shared telegraph grammar.
// ONE heartbeat for every hazard telegraph (pulse rate 2 = two warning pulses
// across the telegraph window), plus the two canonical ramp forms the hazard
// modules already used - named here so the language is one definition, not
// eight copies. PURE math: no THREE, no DOM, unit-testable.
// Per-module opacity flavors that differ (rift/storm/chasm/spires) stay local
// on purpose - the vocabulary unifies the HEARTBEAT, not every curve.
// ponytail: rate + 2 forms only; a third ramp form earns its place when a
// new hazard needs one (then add it here, not inline).

export const TEL_RATE = 2; // one heartbeat for danger (E138; was 2 / 2.5 / 3 per module)

// warning pulse phase in [0, 1): `rate` pulses across the telegraph window.
export function telPulse(t, telDur, rate = TEL_RATE) {
  return (t * rate / telDur) % 1;
}

// band-flash form (gate/sweep/shock): ramps in with u, dips 50% each pulse.
export function bandFlash(u, pulse) {
  return (0.15 + 0.35 * u) * (1 - 0.5 * pulse);
}

// zone-ring form (gravWell): ring grows 0.35 -> 1.0 as the pulse advances,
// opacity fades 0.7 -> 0 with it.
export function zoneRing(pulse) {
  return { scale: 0.35 + 0.65 * pulse, opacity: 0.7 * (1 - pulse) };
}