// ST-680 (E117, I728): endless arena wave-band palettes (pure core - no three, no DOM).
// The late endless funnel (w10+) is visually flat - identity starfield, floor, grid all
// the way through. arenaBands re-targets the EXISTING zone-theme crossfade driver
// (ST-455, idle in endless) per wave band, so the arena visibly shifts register as the
// run deepens. Band i covers (bands[i-1].to, bands[i].to]; a wave beyond the last to
// takes the last band. Below firstWave (or with no arenaBands) the result is null =
// identity no-op, so waves 1-9 stay bit-identical (run start is already at identity
// via the applyTheme cancel).
//
// Palettes are sanitized through zoneThemeFor (reused, NOT re-implemented): every
// channel becomes a 0..0xffffff int, so a bad config row can never produce a NaN tint.

import { zoneThemeFor } from "./zonePalette.js";

export function bandThemeForWave(wave, cfg) {
  const ab = cfg && cfg.arenaBands;
  const bands = ab && ab.bands;
  if (!bands || !bands.length) return null;
  if (!(typeof wave === "number" && Number.isFinite(wave))) return null; // NaN/Infinity/other wave shapes = no-op
  const first = ab.firstWave;
  if (typeof first === "number" && wave < first) return null;
  let i = 0;
  while (i < bands.length) {
    const to = bands[i] && bands[i].to;
    if (!(typeof to === "number" && Number.isFinite(to)) || wave <= to) break;
    i++;
  }
  if (i >= bands.length) i = bands.length - 1;
  const id = "band" + (i + 1);
  return zoneThemeFor(id, { [id]: bands[i].palette });
}
