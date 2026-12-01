import { chromium } from "playwright-core";
import { spawn, execSync } from "node:child_process";
import * as http from "node:http";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const PORT = 4212;
const BASE = "http://localhost:" + PORT;
const srv = spawn(process.execPath, ["scripts/serve.mjs", String(PORT), "dist"], { cwd: "E:/Game", stdio: "ignore", detached: true });
const pid = srv.pid; srv.unref();
await new Promise((res) => { const t0 = Date.now(); const iv = setInterval(() => { const req = http.get(BASE + "/", (r) => { r.resume(); r.on("end", () => { clearInterval(iv); res(); }); }); req.on("error", () => { if (Date.now() - t0 > 8000) { clearInterval(iv); res(); } }); }, 150); });
await new Promise((r) => setTimeout(r, 300));
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const p = await cctx.newPage();
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader || !vr.gateFx) return false; return vr.assetLoader.names.filter((n) => n !== "floorSurface").every((n) => { const e = vr.assetLoader.get(n); return e && e.ready; }); };
try {
await p.goto(BASE + "/?fx=webgl&nocache=dbgf3", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
await p.evaluate(() => { [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "ENDLESS").click(); });
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
await p.evaluate(() => { const w = window.__vr.world; w.ship.vel.x = 0; w.ship.vel.y = 0; w.ship.invuln = 999; w.gates.forceAt(0.9); });
await p.waitForFunction(() => window.__vr.gateFx.state().phase === "solid", undefined, { timeout: 9000 });
const res = await p.evaluate(() => {
  const vr = window.__vr; const G = vr.gateFx.group; const r = vr.renderer;
  const origRAF = window.requestAnimationFrame; window.requestAnimationFrame = () => 0;
  const counts = {};
  const seen = [];
  vr.scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine) { o._dbgN = (o.name || o.type + (o.isInstancedMesh ? ":inst" : "")); o.onBeforeRender = () => { counts[o._dbgN] = (counts[o._dbgN] || 0) + 1; seen.push(o._dbgN); }; } });
  r.info.reset(); r.render(vr.scene, vr.camera);
  const info = { total: r.info.render.calls, per: counts };
  // arc geometry facts
  const arc = G.children[0];
  info.arcGroups = arc.geometry.groups.length;
  info.arcTheta = [arc.geometry.parameters.thetaStart, arc.geometry.parameters.thetaLength];
  info.arcParentChain = []; let a = arc; while (a) { info.arcParentChain.push(a.name || a.type); a = a.parent; }
  // is the same mesh referenced by two parents? count scene occurrences
  let sceneArcCount = 0; vr.scene.traverse((o) => { if (o === arc) sceneArcCount++; });
  info.sceneArcOccurrences = sceneArcCount;
  window.requestAnimationFrame = origRAF;
  return info;
});
console.log(JSON.stringify(res, null, 1));
} finally {
  await p.close().catch(() => {}); await browser.close().catch(() => {});
  try { execSync("taskkill /PID " + pid + " /T /F", { stdio: "ignore" }); } catch (e) {}
}
