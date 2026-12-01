// I759 (ST-711, E123 P3): DEBRIS GATE headless smoke - dist arm :4209 (?fx=webgl).
// LUMA759 g3 (.evidence/I759/luma_g3.json): NO clean gain in 0.3..2.5 vs the beacon
// (E57 AND-rule: collision iff dluma <= 10 AND dhue <= 40); min-severity gain 0.3 frozen
// (single collision beacon/sky dl 9.84 / dh 6.9 - 0.16 from clean; floor CLEAN dl 30.2;
// 18/18 other fleet targets clean on both backdrops). Documented deviation WITH MEASUREMENT;
// spec color 0x3a3f55 untouched. Store recon: no free CC0 debris-pillar ring asset found
// (itch.io / poly Haven recon documented in the iteration entry) -> procedural fallback.
// Probes:
//   A: MENU -> gate hidden (group.visible false)
//   B: MENU hidden -> forced-visible draw-call delta == 3 (arc [forceSinglePass, 1 call] + 2 brackets; pillars hidden at MENU)
//   C: PLAYING endless wave 1 -> gate idle (w27 not eligible, not armed, 0 gates)
//   D: forceAt(0.9) -> gateTelegraph routed: fx phase telegraph, 26 colliders, gap 0.9
//   E: telegraph -> solid: fx phase solid + pillars InstancedMesh visible + core 26 colliders
//   F: solid-state draw-call delta (group.visible toggle) == 4
//   G: cfg.gate pins (28/25/40/2.0/18/30/14/0.4/1.6/0.95/1/0x3a3f55/0.3)
//   H: campaign neutral: PAUSED -> quit -> begin('campaign') + forceAt -> fx stays hidden
//   I: 0 real console errors / 0 NaN
import { chromium } from "playwright-core";
import { spawn, execSync } from "node:child_process";
import * as http from "node:http";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const PORT = 4209;
const BASE = "http://localhost:" + PORT;
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x ? "  [" + x + "]" : "")); };

// serve dist/ on :4209 (scripts/serve.mjs [port] [root]); poll until it answers
const srv = spawn(process.execPath, ["scripts/serve.mjs", String(PORT), "dist"], { cwd: "E:/Game", stdio: "ignore", detached: true });
const pid = srv.pid; srv.unref();
await new Promise((res) => {
  const t0 = Date.now();
  const iv = setInterval(() => {
    const req = http.get(BASE + "/", (r) => { r.resume(); r.on("end", () => { clearInterval(iv); res(); }); });
    req.on("error", () => { if (Date.now() - t0 > 8000) { clearInterval(iv); res(); } });
  }, 150);
});
await new Promise((r) => setTimeout(r, 300));

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const E = [];
const p = await cctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader || !vr.gateFx) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
try {
await p.goto(BASE + "/?fx=webgl&nocache=smoke759", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());

const aMenu = await p.evaluate(() => {
  const g = window.__vr.gateFx;
  return { groupVis: g.group.visible, stVis: g.state().visible, stPhase: g.state().phase, st: window.__vr.world.game.state };
});
check("A: MENU -> gate hidden (group.visible false, phase idle)", aMenu.st === "MENU" && aMenu.groupVis === false && aMenu.stVis === false && aMenu.stPhase === "idle", JSON.stringify(aMenu));

const bDraw = await p.evaluate(() => {
  const vr = window.__vr; const G = vr.gateFx.group;
  const origRAF = window.requestAnimationFrame;
  window.requestAnimationFrame = () => 0;
  const r = vr.renderer;
  G.visible = false; r.info.reset(); r.render(vr.scene, vr.camera); const off = r.info.render.calls;
  G.visible = true;  r.info.reset(); r.render(vr.scene, vr.camera); const on = r.info.render.calls;
  G.visible = false;
  window.requestAnimationFrame = origRAF;
  return { off, on, delta: on - off };
});
check("B: MENU hidden -> forced visible draw delta == 3 (arc [forceSinglePass] + 2 brackets; pillars hidden at MENU)", bDraw.delta === 3, JSON.stringify(bDraw));

await p.evaluate(() => { [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "ENDLESS").click(); });
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
await p.evaluate(() => { const w = window.__vr.world; w.ship.vel.x = 0; w.ship.vel.y = 0; w.ship.invuln = 999; });
await p.waitForTimeout(400);

const cGate = await p.evaluate(() => {
  const g = window.__vr.world.gates;
  return { phase: g.phase, armed: g.armed, gates: g.gates, eligible27: g.eligible(27), eligible28: g.eligible(28) };
});
check("C: endless wave 1 -> gate idle (w27 not eligible, w28 is; not armed)", cGate.phase === "idle" && cGate.armed === false && cGate.gates === 0 && cGate.eligible27 === false && cGate.eligible28 === true, JSON.stringify(cGate));

await p.evaluate(() => { window.__vr.world.gates.forceAt(0.9); });
await p.waitForFunction(() => window.__vr.gateFx.state().phase === "telegraph", undefined, { timeout: 6000 });
const dGate = await p.evaluate(() => {
  const w = window.__vr.world, f = window.__vr.gateFx.state();
  return { corePhase: w.gates.phase, fxPhase: f.phase, colliders: w.gates.colliders.length, raised: w.gates.gates, gap: w.gates.gapAngle, fxN: f.n, vis: f.visible };
});
check("D: forceAt(0.9) -> telegraph routed (fx phase, 26 colliders, gap 0.9, 1 gate)", dGate.corePhase === "telegraph" && dGate.fxPhase === "telegraph" && dGate.colliders === 26 && dGate.raised === 1 && Math.abs(dGate.gap - 0.9) < 1e-9 && dGate.fxN === 26 && dGate.vis === true, JSON.stringify(dGate));

await p.waitForFunction(() => window.__vr.gateFx.state().phase === "solid", undefined, { timeout: 9000 });
const eGate = await p.evaluate(() => {
  const w = window.__vr.world, f = window.__vr.gateFx.state();
  return { corePhase: w.gates.phase, fxPhase: f.phase, pillarsVis: window.__vr.gateFx.pillars.visible, colliders: w.gates.colliders.length };
});
check("E: telegraph -> solid (fx phase solid, pillars InstancedMesh visible, 26 colliders)", eGate.corePhase === "solid" && eGate.fxPhase === "solid" && eGate.pillarsVis === true && eGate.colliders === 26, JSON.stringify(eGate));

const fDraw = await p.evaluate(() => {
  const vr = window.__vr; const G = vr.gateFx.group;
  const origRAF = window.requestAnimationFrame;
  window.requestAnimationFrame = () => 0;
  const r = vr.renderer;
  G.visible = false; r.info.reset(); r.render(vr.scene, vr.camera); const off = r.info.render.calls;
  G.visible = true;  r.info.reset(); r.render(vr.scene, vr.camera); const on = r.info.render.calls;
  G.visible = true;
  window.requestAnimationFrame = origRAF;
  return { off, on, delta: on - off };
});
check("F: solid-state draw delta == 4 (frame budget = gate's own 4 calls only)", fDraw.delta === 4, JSON.stringify(fDraw));

const gCfg = await p.evaluate(() => { const s = window.__vr.world.cfg.gate; return { firstWave: s.firstWave, iMin: s.intervalMin, iMax: s.intervalMax, tele: s.telegraph, lMin: s.lifetimeMin, lMax: s.lifetimeMax, R: s.ringRadius, gap: s.gapHalf, cr: s.colliderR, sf: s.stepFactor, mcc: s.maxConcurrent, color: s.color, gain: s.renderLumaGain }; });
check("G: cfg.gate pins (28/25/40/2.0/18/30/14/0.4/1.6/0.95/1/0x3a3f55/0.3)", gCfg.firstWave === 28 && gCfg.iMin === 25 && gCfg.iMax === 40 && gCfg.tele === 2.0 && gCfg.lMin === 18 && gCfg.lMax === 30 && gCfg.R === 14 && gCfg.gap === 0.4 && gCfg.cr === 1.6 && gCfg.sf === 0.95 && gCfg.mcc === 1 && gCfg.color === 0x3a3f55 && gCfg.gain === 0.3, JSON.stringify(gCfg));

const hCamp = await p.evaluate(async () => {
  const vr = window.__vr, w = vr.world;
  w.game.to("PAUSED");
  vr.gateFx.hide(); // mirror the production quit path (main.js quit wrapper hides the gate before quitToMenu)
  const quit = w.quitToMenu();
  w.begin("campaign");
  w.gates.forceAt(1.3);
  await new Promise((r) => setTimeout(r, 800));
  return { quit, st: w.game.state, mode: w.mode, corePhase: w.gates.phase, fxPhase: vr.gateFx.state().phase, fxVis: vr.gateFx.group.visible };
});
check("H: campaign neutral (core holds pending telegraph, fx never driven)", hCamp.quit === true && hCamp.st === "PLAYING" && hCamp.mode === "campaign" && hCamp.corePhase === "telegraph" && hCamp.fxPhase === "idle" && hCamp.fxVis === false, JSON.stringify(hCamp));
} finally {
  await p.close().catch(() => {});
  await browser.close().catch(() => {});
  try { execSync("taskkill /PID " + pid + " /T /F", { stdio: "ignore" }); } catch (e) {}
}
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("I: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("I: 0 NaN in console", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
const n = 10; const passed = n - fail;
console.log(fail === 0 ? "SMOKE759 PASS " + passed + "/" + n : "SMOKE759 FAIL " + fail);
process.exit(fail === 0 ? 0 : 1);
