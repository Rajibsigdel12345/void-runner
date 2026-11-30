// I749 (ST-701, E121 P1): OVERCHARGE headless smoke - dist arm :4209 (?fx=webgl).
// User path: menu -> ENDLESS -> PLAYING -> wave-gate table + pickup effect + dmg x2 + decay + palette pins.
// Probes:
//   A: ENDLESS start -> PLAYING, mode endless
//   B: base powerup weights table = exactly 7 keys summing 100 (bit-identity vs I130)
//   C: below gate (wave 1): 300 pickType draws -> never overcharge
//   D: above gate (wave 4): 600 draws -> overcharge share within [0.045, 0.14] (expect 10/110 ~0.0909)
//   E: apply(overcharge) -> active + timeLeft ~8
//   F: fireWeapon bullet dmg x2 while active (player shots only)
//   G: timeLeft decays with world step
//   H: palette pins (pickup 0xb06bff / bulletOvercharge 0xfff2c4) + 0 real console errors + 0 NaN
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
await p.goto(BASE + "/?fx=webgl&nocache=smoke749", { waitUntil: "load" });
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
  return { keys: keys.length, sum, hasOvercharge: "overcharge" in ws, firstWave: w.cfg.powerup.firstWave, waveWeights: w.cfg.powerup.waveWeights };
});
check("B: base weights = 7 keys summing 100, no overcharge", b.keys === 7 && b.sum === 100 && !b.hasOvercharge && b.firstWave.overcharge === 4 && b.waveWeights.overcharge === 10, JSON.stringify(b));
const c = await p.evaluate(() => {
  const w = window.__vr.world; let n = 0;
  for (let i = 0; i < 300; i++) if (w.powerups.pickType(1) === "overcharge") n++;
  return n;
});
check("C: 300 draws below gate (w1) -> 0 overcharge", c === 0, "n=" + c);
const d = await p.evaluate(() => {
  const w = window.__vr.world; let n = 0;
  for (let i = 0; i < 600; i++) if (w.powerups.pickType(4) === "overcharge") n++;
  return { n, share: n / 600 };
});
check("D: 600 draws at w4 -> overcharge share in [0.045, 0.14]", d.n > 0 && d.share >= 0.045 && d.share <= 0.14, JSON.stringify(d));
const r1 = await p.evaluate(() => {
  const w = window.__vr.world;
  w.powerups.timeLeft.rapid = 0; w.powerups.timeLeft.spread = 0; w.powerups.timeLeft.overcharge = 0;
  w.fireWeapon();
  const bs = w.weapons.bullets;
  return bs.length ? bs[bs.length - 1].dmg : null;
});
await p.waitForTimeout(600);
const e = await p.evaluate(() => {
  const w = window.__vr.world;
  w.powerups.apply("overcharge");
  const tl = w.powerups.timeLeft.overcharge;
  const active = w.powerups.active("overcharge");
  w.fireWeapon();
  const bs = w.weapons.bullets;
  return { tl, active, dmg: bs.length ? bs[bs.length - 1].dmg : null };
});
check("E: apply -> active + timeLeft ~8", e.active === true && e.tl > 7.9 && e.tl <= 8.001, JSON.stringify(e));
check("F: overcharge bullet dmg x2 (base r1)", typeof r1 === "number" && e.dmg === r1 * 2, "base=" + r1 + " oc=" + e.dmg);
const t0 = await p.evaluate(() => window.__vr.world.powerups.timeLeft.overcharge);
await p.waitForTimeout(400);
const t1 = await p.evaluate(() => window.__vr.world.powerups.timeLeft.overcharge);
check("G: timeLeft decays with world step", t1 < t0, t0.toFixed(3) + " -> " + t1.toFixed(3));
const h = await p.evaluate(() => {
  const fx = window.__vr.world.cfg.fx;
  return { pickup: fx.palette.pickup.overcharge, bullet: fx.palette.bulletOvercharge, mesh: true };
});
check("H: palette pins (pickup 0xb06bff / bullet 0xfff2c4)", h.pickup === 0xb06bff && h.bullet === 0xfff2c4, JSON.stringify(h));
const sp = await p.evaluate(() => { const sp = window.__vr.world.ship.pos; return { x: sp.x, y: sp.y }; });
check("H: ship finite", isFinite(sp.x) && isFinite(sp.y), JSON.stringify(sp));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("H: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("H: 0 NaN in console", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
console.log(fail === 0 ? "SMOKE749 PASS" : "SMOKE749 FAIL " + fail);
process.exit(fail === 0 ? 0 : 1);