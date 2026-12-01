import { chromium } from "playwright-core";
import { spawn, execSync } from "node:child_process";
import * as http from "node:http";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const PORT = 4217; const BASE = "http://localhost:" + PORT;
const srv = spawn(process.execPath, ["scripts/serve.mjs", String(PORT), "dist"], { cwd: "E:/Game", stdio: "ignore", detached: true });
const pid = srv.pid; srv.unref();
await new Promise((res) => { const t0 = Date.now(); const iv = setInterval(() => { const req = http.get(BASE + "/", (r) => { r.resume(); r.on("end", () => { clearInterval(iv); res(); }); }); req.on("error", () => { if (Date.now() - t0 > 8000) { clearInterval(iv); res(); } }); }, 150); });
await new Promise((r) => setTimeout(r, 300));
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader"] });
const p = await (await browser.newContext()).newPage();
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader || !vr.gateFx) return false; return vr.assetLoader.names.filter((n) => n !== "floorSurface").every((n) => { const e = vr.assetLoader.get(n); return e && e.ready; }); };
try {
  await p.goto(BASE + "/?fx=webgl&nocache=dbg759h", { waitUntil: "load" });
  await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
  const out = await p.evaluate(() => {
    const vr = window.__vr; const G = vr.gateFx.group; const r = vr.renderer;
    const origRAF = window.requestAnimationFrame; window.requestAnimationFrame = () => 0;
    const kids = G.children.slice();
    const geo = kids.map((k) => ({
      ctor: k.constructor.name, name: k.name,
      isInstanced: k.isInstancedMesh === true,
      groups: k.geometry ? k.geometry.groups.length : -1,
      hasIndex: k.geometry ? k.geometry.index !== null : null,
      matArray: Array.isArray(k.material),
      matVisible: k.material ? k.material.visible : null,
      childVis: k.visible
    }));
    const render = () => { r.info.reset(); r.render(vr.scene, vr.camera); return r.info.render.calls; };
    G.visible = false; const base = render();
    G.visible = true; const allKids = render();
    // hide each child one at a time
    const perKid = [];
    for (let i = 0; i < kids.length; i++) { kids[i].visible = false; perKid.push(render()); kids[i].visible = true; }
    // hide ALL children, group still visible
    for (const k of kids) k.visible = false;
    const noKids = render();
    for (const k of kids) k.visible = true;
    // control: a fresh empty Group toggled
    const dummy = new vr.THREE.Group(); vr.scene.add(dummy);
    dummy.visible = true; const withDummy = render();
    dummy.visible = false; const noDummy = render();
    vr.scene.remove(dummy);
    // material.visible test on each child
    const perMat = [];
    for (let i = 0; i < kids.length; i++) { kids[i].material.visible = false; perMat.push(render()); kids[i].material.visible = true; }
    window.requestAnimationFrame = origRAF;
    return { geo, base, allKids, perKid, noKids, withDummy, noDummy, perMat };
  });
  console.log(JSON.stringify(out, null, 1));
} finally {
  await browser.close().catch(() => {});
  try { execSync("taskkill /PID " + pid + " /T /F", { stdio: "ignore" }); } catch (e) {}
}
