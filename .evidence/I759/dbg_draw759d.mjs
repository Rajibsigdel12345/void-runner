import { chromium } from "playwright-core";
import { spawn, execSync } from "node:child_process";
import * as http from "node:http";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const PORT = 4213;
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
await p.goto(BASE + "/?fx=webgl&nocache=dbgf4", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
await p.evaluate(() => { [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "ENDLESS").click(); });
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
await p.evaluate(() => { const w = window.__vr.world; w.ship.vel.x = 0; w.ship.vel.y = 0; w.ship.invuln = 999; w.gates.forceAt(0.9); });
await p.waitForFunction(() => window.__vr.gateFx.state().phase === "solid", undefined, { timeout: 9000 });
const res = await p.evaluate(() => {
  const vr = window.__vr; const G = vr.gateFx.group; const r = vr.renderer;
  const origRAF = window.requestAnimationFrame; window.requestAnimationFrame = () => 0;
  // hook EVERY object that has onBeforeRender (Mesh/Points/Line/Sprite)
  const tag = (o) => (o.name && o.name !== "" ? o.name : (o.type + (o.isInstancedMesh ? ":inst" : "")));
  vr.scene.traverse((o) => { if (o.onBeforeRender !== undefined) { o._dbgN = tag(o); const orig = o.onBeforeRender; o.onBeforeRender = function(...a) { this._dbgC = (this._dbgC || 0) + 1; if (orig) orig.apply(this, a); }; } });
  const snap = () => { const m = {}; vr.scene.traverse((o) => { if (o._dbgC) m[o._dbgN + "#" + o.uuid.slice(0, 4)] = o._dbgC; o._dbgC = 0; }); r.info.reset(); r.render(vr.scene, vr.camera); const total = r.info.render.calls; // re-read counts
    const m2 = {}; vr.scene.traverse((o) => { if (o._dbgC) m2[o._dbgN + "#" + o.uuid.slice(0, 4)] = o._dbgC; o._dbgC = 0; }); return { total, per: m2 }; };
  G.visible = false; const off = snap();
  G.visible = true; const on = snap();
  const diff = {};
  for (const k of new Set([...Object.keys(off.per), ...Object.keys(on.per)])) {
    const a = off.per[k] || 0, b = on.per[k] || 0;
    if (a !== b) diff[k] = [a, b];
  }
  window.requestAnimationFrame = origRAF;
  return { offTotal: off.total, onTotal: on.total, diff };
});
console.log(JSON.stringify(res, null, 1));
} finally {
  await p.close().catch(() => {}); await browser.close().catch(() => {});
  try { execSync("taskkill /PID " + pid + " /T /F", { stdio: "ignore" }); } catch (e) {}
}
