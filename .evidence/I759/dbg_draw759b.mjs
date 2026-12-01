import { chromium } from "playwright-core";
import { spawn, execSync } from "node:child_process";
import * as http from "node:http";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const PORT = 4211;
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
await p.goto(BASE + "/?fx=webgl&nocache=dbgf2", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
await p.evaluate(() => { [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "ENDLESS").click(); });
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
await p.evaluate(() => { const w = window.__vr.world; w.ship.vel.x = 0; w.ship.vel.y = 0; w.ship.invuln = 999; w.gates.forceAt(0.9); });
await p.waitForFunction(() => window.__vr.gateFx.state().phase === "solid", undefined, { timeout: 9000 });
const res = await p.evaluate(() => {
  const vr = window.__vr; const G = vr.gateFx.group; const r = vr.renderer;
  const origRAF = window.requestAnimationFrame; window.requestAnimationFrame = () => 0;
  const kids = G.children.slice();
  const out = { names: kids.map((k) => (k.isInstancedMesh ? "pillars" : (k.geometry.type || k.type))) };
  G.visible = true;
  const combos = [
    ["none", []], ["arc", [0]], ["bracketL", [1]], ["bracketR", [2]], ["pillars", [3]],
    ["arc+bracketL", [0, 1]], ["arc+pillars", [0, 3]], ["all3flat", [0, 1, 2]], ["all4", [0, 1, 2, 3]]
  ];
  for (const [name, idxs] of combos) {
    kids.forEach((k, i) => { k.visible = idxs.includes(i); });
    r.info.reset(); r.render(vr.scene, vr.camera); out[name] = r.info.render.calls;
  }
  // who else is visible in the scene? full inventory
  const inv = [];
  vr.scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine) && o.visible && G !== o && !G.children.includes(o)) { let vis = true; let a = o; while (a) { if (!a.visible) { vis = false; break; } a = a.parent; } if (vis) inv.push(o.isInstancedMesh ? (o.name || "inst") + ":inst" : (o.name || o.type)); } });
  out.inventory = inv;
  window.requestAnimationFrame = origRAF;
  return out;
});
console.log(JSON.stringify(res, null, 1));
} finally {
  await p.close().catch(() => {}); await browser.close().catch(() => {});
  try { execSync("taskkill /PID " + pid + " /T /F", { stdio: "ignore" }); } catch (e) {}
}
