// I753 (ST-705, E122 P2): 0xbfe3ff (storm cold register) luma AND-test vs the rendered
// fleet ground truth (E57 rule-1: collision iff dluma <= 10 AND dhue <= 40).
// Target set = union of the latest per-ship rendered audits (latest wins):
//   .evidence/I715/luma_g1.json (18 ships, incl. batter/aegis/pulse)
//   .evidence/I716/luma_g3.json (adds wraith)
//   .evidence/I724/luma_g8.json (adds splicer/brood)
// Luma formula = the audit's (0.2126 R + 0.7152 G + 0.0722 B, 0-255). Hue = HSV.
// The union (21 ships x sky/floor = 42 targets) is a strict superset of the 37-target set.
const fs = require("fs");
const path = require("path");
const AUDITS = [
  ["I715", path.join(".evidence", "I715", "luma_g1.json")],
  ["I716", path.join(".evidence", "I716", "luma_g3.json")],
  ["I724", path.join(".evidence", "I724", "luma_g8.json")],
];
function lumaOf(hex) {
  const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function hueOf(hex) {
  const r = ((hex >> 16) & 255) / 255, g = ((hex >> 8) & 255) / 255, b = (hex & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (d < 1e-9) return 0;
  let h;
  if (mx === r) h = ((g - b) / d) % 6;
  else if (mx === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return h;
}
// latest-wins union by ship name
const ships = new Map();
for (const [tag, fp] of AUDITS) {
  const j = JSON.parse(fs.readFileSync(fp, "utf8"));
  for (const [ship, d] of Object.entries(j.fleet)) ships.set(ship, { tag, sky: d.sky, floor: d.floor });
}
const COLD = 0xbfe3ff;
const cL = lumaOf(COLD), cH = hueOf(COLD);
const rows = [];
let nCollision = 0, worst = null;
for (const [ship, d] of ships) {
  for (const region of ["sky", "floor"]) {
    const t = d[region];
    const dl = Math.abs(cL - t.p50);
    let dh = Math.abs(cH - t.hue);
    if (dh > 180) dh = 360 - dh;
    const collision = dl <= 10 && dh <= 40;
    if (collision) nCollision++;
    const row = { ship, region, tag: d.tag, p50: t.p50, hue: t.hue, dl: +dl.toFixed(2), dh: +dh.toFixed(2), collision };
    rows.push(row);
    if (!worst || (dl < worst.dl && dh < worst.dh) || (dl <= worst.dl && dh < worst.dh) || (dl < worst.dl && dh <= worst.dh)) {
      if (!worst || dl < worst.dl || (dl === worst.dl && dh < worst.dh)) worst = row;
    }
  }
}
const out = {
  cold: { hex: "0xbfe3ff", luma: +cL.toFixed(2), hue: +cH.toFixed(2) },
  rule: "collision iff dluma <= 10 AND dhue <= 40 (E57 rule-1)",
  nShips: ships.size, nTargets: rows.length, nCollision,
  worst: worst,
  rows: rows,
};
fs.writeFileSync(path.join(".evidence", "I753", "luma_753.json"), JSON.stringify(out, null, " "));
console.log("cold 0xbfe3ff luma=" + out.cold.luma + " hue=" + out.cold.hue);
console.log("targets: " + rows.length + " (" + ships.size + " ships x sky/floor)");
console.log("worst pair: " + worst.ship + "/" + worst.region + " dl=" + worst.dl + " dh=" + worst.dh);
console.log("collisions: " + nCollision);
console.log(nCollision === 0 ? "LUMA753 PASS" : "LUMA753 FAIL");
process.exit(nCollision === 0 ? 0 : 1);
