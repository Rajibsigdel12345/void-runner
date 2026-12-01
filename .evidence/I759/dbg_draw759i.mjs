import { chromium } from "playwright-core";
import { spawn, execSync } from "node:child_process";
import * as http from "node:http";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const PORT = 4218; const BASE = "http://localhost:" + PORT;
const srv = spawn(process.execPath, ["scripts/serve.mjs", String(PORT), "dist"], { cwd: "E:/Game", stdio: "ignore", detached: true });
const pid = srv.pid; srv.unref();
await new Promise((res) => { const t0 = Date.now(); const iv = setInterval(() => { const req = http.get(BASE + "/", (r) => { r.resume(); r.on("end", () => { clearInterval(iv); res(); }); }); req.on("error", () => { if (Date.now() - t0 > 8000) { clearInterval(iv); res(); } }); }, 150); });
await new Promise((r) => setTimeout(r, 300));
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader"] });
const p = await (await browser.newContext()).newPage();
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader || !vr.gateFx) return false; return vr.assetLoader.names.filter((n) => n !== "floorSurface").every((n) => { const e = vr.assetLoader.get(n); return e && e.ready; }); };
try {
  await p.goto(BASE + "/?fx=webgl&nocache=dbg759i", { waitUntil: "load" });
  await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
  const out = await p.evaluate(() => {
    const vr = window.__vr; const G = vr.gateFx.group; const r = vr.renderer;
    const origRAF = window.requestAnimationFrame; window.requestAnimationFrame = () => 0;
    const kids = G.children.slice();
    const tag = {}; kids.forEach((k, i) => { tag[k.uuid] = "kid" + i; });
    const draws = [];
    r.onBeforeRender = (ren, sc, cam, geo, mat, grp) => {
      draws.push({
        who: tag[geo && geo.userData && ""] || (grp ? "?" : "?"),
        geoUuid: geo ? geo.uuid : null,
        groups: geo ? geo.groups.length : -1,
        geoCtor: geo ? geo.type : "",
        matCtor: mat ? mat.type : "",
        matIsArc: mat ? mat.uuid === vr.gateFx && 0 : null
      });
    };
    // simpler: tag by geometry uuid
    const kidsGeo = {}; kids.forEach((k, i) => { kidsGeo[k.geometry.uuid] = "kid" + i + (k.isInstancedMesh ? "(inst)" : ""); });
    r.onBeforeRender = (ren, sc, cam, geo, mat) => {
      draws.push({ geo: geo ? kidsGeo[geo.uuid] || geo.type : "null", mat: mat ? mat.type : "null", matColor: mat && mat.color ? "#" + mat.color.getHexString() : null });
    };
    const render = () => { draws.length = 0; r.info.reset(); r.render(vr.scene, vr.camera); return r.info.render.calls; };
    G.visible = false; const off = render();
    G.visible = true; const onA = render();
    const deltaDraws = draws.slice();
    // arc-only
    kids[1].visible = false; kids[2].visible = false;
    const arcOnly = render();
    const arcDraws = draws.slice();
    kids[1].visible = true; kids[2].visible = true;
    // arc material off
    kids[0].material.visible = false;
    const arcMatOff = render();
    const arcMatOffDraws = draws.slice();
    kids[0].material.visible = true;
    // fresh RingGeometry standalone
    const fresh = new vr.THREE.Mesh(new vr.THREE.RingGeometry(12.9, 15.1, 96, 1, 0, 5.483), kids[0].material);
    vr.scene.add(fresh);
    const freshDraws = render();
    vr.scene.remove(fresh);
    // arc geometry stats
    const ag = kids[0].geometry;
    const arcGeo = { type: ag.type, groups: ag.groups.length, indexCount: ag.index ? ag.index.count : null, posCount: ag.attributes.position.count, drawRange: [ag.drawRange.start, ag.drawRange.count] };
    // the arc material
    const am = kids[0].material;
    const arcMat = { type: am.type, color: "#" + am.color.getHexString(), side: am.side, transparent: am.transparent, blending: am.blending, visible: am.visible };
    r.onBeforeRender = null;
    window.requestAnimationFrame = origRAF;
    return { off, onA, onCount: deltaDraws.length, onDelta: deltaDraws, arcOnly, arcDraws: arcDraws.slice(), arcMatOff, arcMatOffDraws: arcMatOffDraws.slice(), freshDraws, arcGeo, arcMat };
  });
  console.log(JSON.stringify(out, null, 1));
} finally {
  await browser.close().catch(() => {});
  try { execSync("taskkill /PID " + pid + " /T /F", { stdio: "ignore" }); } catch (e) {}
}
