// I750 (ST-702, E121 P2): DRONE COMPANION headless smoke - dist arm :4209 (?fx=webgl).
// User path: menu -> ENDLESS -> PLAYING -> wave-gate table + pickup effect + orbiting ally fires + rock kill + decay + palette pins.
// Probes:
//   A: ENDLESS start -> PLAYING, mode endless
//   B: base powerup weights table = exactly 7 keys summing 100 (bit-identity vs I130; drone gate w8, weight 8)
//   C: below gate (wave 1): 300 pickType draws -> never drone (and never overcharge)
//   D: above gate (wave 8): 600 draws -> drone share within [0.03, 0.12] (expect 8/108 ~0.074)
//   E: apply(drone) -> active + timeLeft ~10 + __vr.allyBullets exists + __vr.allyDrone() === world.ally
//   F: ally fire - F1 deterministic manual DroneAlly.step (lastShot dmg 1, angle toward the rock);
//      F2 integration: spawned rock dies via the live loop and score increments
//   G: timeLeft decays with world step
//   H: palette pin (pickup 0xffe08a) + HUD chip 'D'/'DRONE' visible while active + ally orbit pos finite
//      + ship finite + 0 real console errors + 0 NaN
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = "http://localhost:4209";
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x ? "  [" + x + "]" : "")); };
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const E = [];
const p = await cctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
await p.goto(BASE + "/?fx=webgl&nocache=smoke750", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
const a = await p.evaluate(() => {
  const b = [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "ENDLESS");
  return { found: !!b, visible: b ? b.offsetParent !== null : false };
});
check("A: menu shows an ENDLESS button", a.found && a.visible, JSON.stringify(a));
await p.evaluate(() => { [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "ENDLESS").click(); });
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
const mode = await p.evaluate(() => { window.__vr.world.ship.isInvulnerable = true; return window.__vr.world.mode; });
check("A: mode endless after start", mode === "endless", JSON.stringify(mode));
const b = await p.evaluate(() => {
  const w = window.__vr.world;
  const ws = w.cfg.powerup.weights;
  const keys = Object.keys(ws);
  const sum = keys.reduce((s, k) => s + ws[k], 0);
  return {
    keys: keys.length, sum, hasDrone: "drone" in ws, hasOvercharge: "overcharge" in ws,
    firstWave: w.cfg.powerup.firstWave, waveWeights: w.cfg.powerup.waveWeights
  };
});
check("B: base weights = 7 keys summing 100, drone+overcharge wave-gated (w8/w4)", b.keys === 7 && b.sum === 100 && !b.hasDrone && !b.hasOvercharge && b.firstWave.drone === 8 && b.waveWeights.drone === 8 && b.firstWave.overcharge === 4 && b.waveWeights.overcharge === 10, JSON.stringify(b));
const c = await p.evaluate(() => {
  const w = window.__vr.world; let nDrone = 0, nOc = 0;
  for (let i = 0; i < 300; i++) { const t = w.powerups.pickType(1); if (t === "drone") nDrone++; if (t === "overcharge") nOc++; }
  return { nDrone, nOc };
});
check("C: 300 draws below gate (w1) -> 0 drone + 0 overcharge", c.nDrone === 0 && c.nOc === 0, JSON.stringify(c));
const d = await p.evaluate(() => {
  const w = window.__vr.world; let n = 0;
  for (let i = 0; i < 600; i++) if (w.powerups.pickType(8) === "drone") n++;
  return { n, share: n / 600 };
});
check("D: 600 draws at w8 -> drone share in [0.03, 0.12]", d.n > 0 && d.share >= 0.03 && d.share <= 0.12, JSON.stringify(d));
const e = await p.evaluate(() => {
  const w = window.__vr.world;
  w.powerups.apply("drone");
  const tl = w.powerups.timeLeft.drone;
  const active = w.powerups.active("drone");
  return { tl, active, pool: !!window.__vr.allyBullets, same: window.__vr.allyDrone() === w.ally };
});
check("E: apply -> active + timeLeft ~10 + allyBullets pool + allyDrone() === world.ally", e.active === true && e.tl > 9.9 && e.tl <= 10.001 && e.pool && e.same, JSON.stringify(e));
const f1 = await p.evaluate(() => {
  const w = window.__vr.world;
  const rock = w.field.spawn("S", 0, { x: 4, y: 0 }, null, false, null, 0, false);
  if (!rock) return { err: "spawn null (maxConcurrent?)" };
  const shot = w.ally.step(1 / 60, w.ship.pos, w.field.rocks, w._allyTargets(), true);
  if (!shot) return { err: "no shot", rocks: w.field.rocks.length };
  const want = Math.atan2(rock.pos.y - w.ally.pos.y, rock.pos.x - w.ally.pos.x);
  let dA = Math.abs(shot.angle - want); dA = Math.min(dA, Math.PI * 2 - dA);
  return { ok: true, dmg: shot.dmg, dAngle: dA, rockId: rock.id, scoreBefore: w.score };
});
check("F1: deterministic ally.step fires at the rock (dmg 1, angle ~toward rock)", f1.ok === true && f1.dmg === 1 && f1.dAngle < 0.05, JSON.stringify(f1));
await p.waitForTimeout(2500);
const f2 = await p.evaluate(({ rockId, scoreBefore }) => {
  const w = window.__vr.world;
  const rock = w.field.rocks.find((r) => r.id === rockId);
  return { rockGone: !rock || rock.dead, score: w.score, scoreBefore };
}, { rockId: f1.rockId, scoreBefore: f1.scoreBefore });
check("F2: integration - spawned rock dies + score increments (live loop)", f2.rockGone && f2.score > f2.scoreBefore, JSON.stringify(f2));
const t0 = await p.evaluate(() => window.__vr.world.powerups.timeLeft.drone);
await p.waitForTimeout(400);
const t1 = await p.evaluate(() => window.__vr.world.powerups.timeLeft.drone);
check("G: timeLeft decays with world step", t1 < t0, t0.toFixed(3) + " -> " + t1.toFixed(3));
const h1 = await p.evaluate(() => {
  const w = window.__vr.world;
  const px = w.cfg.fx.palette.pickup;
  return { drone: px.drone, overcharge: px.overcharge };
});
check("H: palette pin (pickup.drone 0xffe08a, overcharge 0xb06bff untouched)", h1.drone === 0xffe08a && h1.overcharge === 0xb06bff, JSON.stringify(h1));
const h2 = await p.evaluate(() => {
  const w = window.__vr.world;
  const ally = window.__vr.allyDrone();
  const finite = [ally.pos.x, ally.pos.y].every((v) => isFinite(v));
  const letters = [...document.querySelectorAll("span")].filter((s) => s.textContent === "D");
  let chip = null;
  for (const s of letters) { const top = s.parentElement; if (top && top.textContent.includes("DRONE")) { chip = s.closest("div[style*='96px']") || top.parentElement; break; } }
  return {
    finite,
    chipVisible: !!(chip && chip.offsetParent !== null),
    chipText: chip ? chip.textContent.slice(0, 24) : null,
    active: w.powerups.active("drone")
  };
});
check("H: HUD chip 'D'/'DRONE' visible while active + orbit pos finite", h2.finite && h2.active && h2.chipVisible && h2.chipText && h2.chipText.includes("DRONE"), JSON.stringify(h2));
const sp = await p.evaluate(() => { const sp = window.__vr.world.ship.pos; return { x: sp.x, y: sp.y }; });
check("H: ship finite", isFinite(sp.x) && isFinite(sp.y), JSON.stringify(sp));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("H: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("H: 0 NaN in console", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
console.log(fail === 0 ? "SMOKE750 PASS" : "SMOKE750 FAIL " + fail);
process.exit(fail === 0 ? 0 : 1);
