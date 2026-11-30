// I753 (ST-705, E122 P1): ENERGY STORM headless smoke - dist arm :4209 (?fx=webgl).
// LUMA753 PASS (.evidence/I753/luma753.cjs -> luma_753.json): cold 0xbfe3ff (luma 221.37 / hue 206.25)
// AND-tested (E57 rule 1: collision iff dluma <= 10 AND dhue <= 40) vs 42 fleet x sky/floor targets
// -> 0 collisions, worst drone/sky dluma 25.75 / dhue 15.75.
// Probes:
//   A: ENDLESS start -> PLAYING + ship frozen + invulnerable (live-loop isolation)
//   B: cfg.storm pin (the 8 frozen tunables, exact)
//   C: fresh World, wave 1: 300 storm steps -> lazy arm (idle / armed false / nextIn 0 / 0 strikes / 0 events)
//   D: forced strikes on the LIVE world (natural w24+ unreachable headless):
//      D1 strike under the ship -> 1 life lost (3->2) + 'hit' source 'storm' + invuln re-armed
//      D2 immediate re-strike -> soaked by invuln (no 2nd life lost)
//      D3 far strike x32 steps -> idle + re-armed in-band (nextIn in [11.9, 20.001]) + no life change
//   E: FX lifecycle via the LIVE loop (no manual steps): E0 hidden at rest; E1 direct spawn ->
//      ring visible (disk/bolt off) + minDist >= 8 + group at (x, 0, y); E2 +1250 ms -> strike (disk+bolt on);
//      E3 +900 ms -> hidden (fade done)
//   F: color pins (ring + disk 0xbfe3ff, bolt 0xdff2ff) in the rendered tree
//   G: ship + storm pos finite, 0 real console errors, 0 NaN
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
await p.goto(BASE + "/?fx=webgl&nocache=smoke753", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
const menu = await p.evaluate(() => {
  const b = [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "ENDLESS");
  return { found: !!b, visible: b ? b.offsetParent !== null : false };
});
check("A: menu shows an ENDLESS button", menu.found && menu.visible, JSON.stringify(menu));
await p.evaluate(() => { [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "ENDLESS").click(); });
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
const a = await p.evaluate(() => {
  const w = window.__vr.world;
  w.ship.vel.x = 0; w.ship.vel.y = 0;
  w.ship.invuln = 999;
  return { state: w.game.state, mode: w.mode, invuln: w.ship.invuln };
});
check("A: PLAYING endless, ship frozen + invulnerable", a.state === "PLAYING" && a.mode === "endless" && a.invuln === 999, JSON.stringify(a));
const b = await p.evaluate(() => {
  const s = window.__vr.world.cfg.storm;
  return JSON.stringify(s) === JSON.stringify({ firstWave: 24, intervalMin: 12, intervalMax: 20, telegraph: 1.3, strikeDur: 0.5, radius: 2.4, minDistFromShip: 8 });
});
check("B: cfg.storm pin (8 frozen tunables, exact)", b === true, JSON.stringify(await p.evaluate(() => window.__vr.world.cfg.storm)));
const c = await p.evaluate(async () => {
  const M = await import("/src/core/game.js");
  const R = await import("/src/core/rng.js");
  const CF = await import("/src/core/config.js");
  const w2 = new M.World(new R.RNG(7), CF.CONFIG);
  let events = 0;
  for (let i = 0; i < 300; i++) {
    const r = w2.storm.step(1 / 60, { wave: 1, shipPos: { x: 0, y: 0 } });
    events += r.events.length;
  }
  return { phase: w2.storm.phase, armed: w2.storm.armed, nextIn: w2.storm.nextIn, strikes: w2.storm.strikes, events };
});
check("C: fresh World w1 x300 steps -> lazy arm (idle / unarmed / nextIn 0 / 0 strikes / 0 events)", c.phase === "idle" && c.armed === false && c.nextIn === 0 && c.strikes === 0 && c.events === 0, JSON.stringify(c));
const d1 = await p.evaluate(() => {
  const w = window.__vr.world;
  w.livesMgr.count = 3;
  w.ship.invuln = 0;
  const sx = w.ship.pos.x, sy = w.ship.pos.y;
  const st0 = w.storm.strikes;
  w.storm.strikeAt(sx, sy);
  w.step(1 / 60, { thrust: { x: 0, y: 0 }, aimPoint: null, firing: false });
  const evs = w.drainEvents();
  const hitEv = evs.find((e) => e.type === "hit");
  return { lives: w.livesMgr.count, strikes: w.storm.strikes - st0, invuln: w.ship.invuln, hitSrc: hitEv ? hitEv.data.source : null };
});
check("D1: strike under ship -> 1 life lost (3->2) + 'hit' source 'storm' + invuln re-armed (1.8 - 1/60)", d1.lives === 2 && d1.strikes === 1 && d1.hitSrc === "storm" && d1.invuln > 1.75 && d1.invuln <= 1.8, JSON.stringify(d1));
const d2 = await p.evaluate(() => {
  const w = window.__vr.world;
  const lives0 = w.livesMgr.count;
  w.storm.strikeAt(w.ship.pos.x, w.ship.pos.y);
  w.step(1 / 60, { thrust: { x: 0, y: 0 }, aimPoint: null, firing: false });
  const evs = w.drainEvents();
  return { lives: w.livesMgr.count, lives0, hitEv: evs.some((e) => e.type === "hit") };
});
check("D2: immediate re-strike soaked by invuln (no 2nd life lost)", d2.lives === d2.lives0 && !d2.hitEv, JSON.stringify(d2));
const d3 = await p.evaluate(() => {
  const w = window.__vr.world;
  const lives0 = w.livesMgr.count;
  w.storm.strikeAt(w.ship.pos.x + 15, w.ship.pos.y);
  for (let i = 0; i < 32; i++) w.step(1 / 60, { thrust: { x: 0, y: 0 }, aimPoint: null, firing: false });
  w.drainEvents();
  return { lives: w.livesMgr.count, lives0, phase: w.storm.phase, nextIn: w.storm.nextIn };
});
check("D3: far strike x32 steps -> idle + re-armed in-band (nextIn in [11.9, 20.001]) + no life change", d3.lives === d3.lives0 && d3.phase === "idle" && d3.nextIn >= 11.9 && d3.nextIn <= 20.001, JSON.stringify(d3));
const e0 = await p.evaluate(() => window.__vr.stormFx.group.visible);
check("E0: stormFx hidden at rest", e0 === false, String(e0));
const e1 = await p.evaluate(() => {
  const w = window.__vr.world;
  w.storm.spawn({ shipPos: { x: w.ship.pos.x, y: w.ship.pos.y } });
  return { x: w.storm.pos.x, y: w.storm.pos.y };
});
await p.waitForTimeout(250);
const e1b = await p.evaluate(({ x, y }) => {
  const f = window.__vr.stormFx;
  const gp = f.group.position;
  return {
    vis: f.group.visible, ring: f.group.children[0].visible, disk: f.group.children[1].visible, bolt: f.group.children[2].visible,
    dist: Math.hypot(x - window.__vr.world.ship.pos.x, y - window.__vr.world.ship.pos.y),
    gx: gp.x, gy: gp.y, gz: gp.z
  };
}, e1);
check("E1: telegraph -> ring visible (disk/bolt off) + minDist >= 8 + group at (x, 0, y)",
  e1b.vis === true && e1b.ring === true && e1b.disk === false && e1b.bolt === false && e1b.dist >= 8 &&
  Math.abs(e1b.gx - e1.x) < 1e-6 && Math.abs(e1b.gy) < 1e-6 && Math.abs(e1b.gz - e1.y) < 1e-6, JSON.stringify(e1b));
await p.waitForTimeout(1250);
const e2 = await p.evaluate(() => {
  const f = window.__vr.stormFx;
  return { vis: f.group.visible, disk: f.group.children[1].visible, bolt: f.group.children[2].visible };
});
check("E2: strike (t ~1.5 s) -> disk + bolt visible", e2.vis === true && e2.disk === true && e2.bolt === true, JSON.stringify(e2));
await p.waitForTimeout(900);
const e3 = await p.evaluate(() => window.__vr.stormFx.group.visible);
check("E3: post-fade (t ~2.4 s) -> hidden again", e3 === false, String(e3));
const f1 = await p.evaluate(() => {
  const ch = window.__vr.stormFx.group.children;
  return { ring: ch[0].material.color.getHexString(), disk: ch[1].material.color.getHexString(), bolt: ch[2].material.color.getHexString() };
});
check("F: color pins (ring + disk 0xbfe3ff, bolt 0xdff2ff)", f1.ring === "bfe3ff" && f1.disk === "bfe3ff" && f1.bolt === "dff2ff", JSON.stringify(f1));
const g1 = await p.evaluate(() => {
  const w = window.__vr.world;
  return { ship: [w.ship.pos.x, w.ship.pos.y], storm: [w.storm.pos.x, w.storm.pos.y] };
});
const gOk = [g1.ship, g1.storm].flat().every((v) => isFinite(v));
check("G: ship + storm pos finite", gOk, JSON.stringify(g1));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("G: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("G: 0 NaN in console", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
console.log(fail === 0 ? "SMOKE753 PASS" : "SMOKE753 FAIL " + fail);
process.exit(fail === 0 ? 0 : 1);
