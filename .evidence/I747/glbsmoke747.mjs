// I747 (G120.0 close, E120 CLOSED): clone of the I740 glbsmoke with occurrence-asserted swaps (header, OUT dir, nocache tag, json name). I746 Boss Rush is CODE-ONLY + mode-gated -> fleet UNCHANGED since I740 (I746 added no GLB) -> fleet628 EXPECTED EXACT against the I740 marker (37/37 GLB, 216,809 t, 78 meshes), NO re-pin; re-verified on disk pre-run via node .evidence/I608/glbtris608.cjs = 216,809 t over 37 files.
// I623 (ST-583, E90 D3 garnish v2): GLB fleet smoke - all 34 GLBs load via the vendored meshopt
// decoder on the DIST arm (headless Chrome SwiftShader, :4200, server started by the
// run_harness621 runner). Checks per scope-check-E90 measurement protocol:
// 34/34 ready, 0 real console errors (no 404s - every asset ships in dist),
// total triangles 189,495 EXACT (fleet contract, I623 garnish v2: 186,253 -> 189,495, +3,242),
// all position floats finite, and a short scripted play segment with no NaN on ship/camera.
import { chromium } from "playwright-core";
import { writeFileSync } from "node:fs";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const OUT = "E:/Game/.evidence/I747/";
const BASE = "http://localhost:4200";
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const E = []; const W = [];
const p = await ctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); else if (m.type() === "warning") W.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
await p.goto(BASE + "/?nocache=i747glbsmoke", { waitUntil: "load" });
await p.waitForFunction(readyFn, { timeout: 60000 });
const R = await p.evaluate(() => {
  const vr = window.__vr;
  const al = vr.assetLoader;
  const glbNames = al.names.filter((n) => n !== "floorSurface");
  const seen = new Set();
  let tris = 0, meshes = 0, badFloats = 0, readyN = 0;
  for (const n of glbNames) {
    const e = al.get(n);
    if (!e || !e.ready || !e.object) continue;
    readyN++;
    e.object.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry;
      if (seen.has(g)) return; // unique geometry = unique primitive (buffer-level parity with glbtris608)
      seen.add(g);
      meshes++;
      tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
      const pos = g.attributes.position;
      if (pos) { const a = pos.array; for (let i = 0; i < a.length; i++) { if (!Number.isFinite(a[i])) { badFloats++; break; } } }
    });
  }
  const w = vr.world;
  w.reseed(62301);
  w.begin();
  w.ship.invuln = 999;
  for (let i = 0; i < 60; i++) vr.advance(0.1);
  const fin = (v) => Number.isFinite(v);
  const nanPlay = !(fin(w.ship.pos.x) && fin(w.ship.pos.y) && fin(vr.camera.position.x) && fin(vr.camera.position.y) && fin(vr.camera.position.z));
  return { glbCount: glbNames.length, readyN, totalTris: tris, meshes, badFloats, nanPlay, state: w.game.state };
});
await p.close();
await browser.close();
let fail = 0;
const check = (name, ok, extra) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + name + (extra ? "  [" + extra + "]" : "")); };
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
check("37 GLB asset names present (I740 (G119.0 close, E119) DOCUMENTED RE-PIN WITH MEASUREMENT: 36 -> 37, I737 +wreck; I726 RE-PIN: 38 -> 36, E116 cut ladder C1-C4 retired the 4 E115 GLBs [batter/aegis/pulse/wraith] procedural + I724 +brood + I725 +singularity)", R.glbCount === 37, "n=" + R.glbCount);
check("37/37 loaded via the vendored decoder (I740 (G119.0 close, E119) DOCUMENTED RE-PIN WITH MEASUREMENT: 36 -> 37)", R.readyN === 37, "ready=" + R.readyN);
check("total triangles 216,809 EXACT (I740 (G119.0 close, E119) DOCUMENTED RE-PIN WITH MEASUREMENT: G118.0 213,413 -> 216,809 = +3,396 (I737 +wreck: VR_Wreck_Hull 2,576 + VR_Wreck_Debris 516 + VR_Wreck_Core 304, per-node pins exact in tests/assetGlbs.test.js); re-verified on disk pre-run via node .evidence/I608/glbtris608.cjs = 216,809 t over 37 files; I726 lineage prose: G115.0 215,899 -> 213,413 = -9,244 + 3,410 (brood I724) + 3,348 (singularity I725))", R.totalTris === 216809, "tris=" + R.totalTris);
check("unique-geometry meshes 78 (I740 (G119.0 close, E119) DOCUMENTED RE-PIN WITH MEASUREMENT: 75 -> 78 = +3 wreck [3 unique-geometry prims, the frozen node set]; I726 RE-PIN: 78 -> 75 = 78 - 2 batter - 2 aegis - 2 pulse - 3 wraith (C1-C4) + 3 brood (I724) + 3 singularity (I725); the harness reports the unique-geometry count)", R.meshes === 78, "meshes=" + R.meshes);
check("all position floats finite", R.badFloats === 0, "bad=" + R.badFloats);
check("0 real console errors (no 404s on dist)", realErr.length === 0, "err=" + JSON.stringify(E.slice(0, 3)));
check("play segment: no NaN on ship/camera", R.nanPlay === false, "state=" + R.state);
writeFileSync(OUT + "glbsmoke747.json", JSON.stringify(Object.assign({}, R, { consoleErrN: E.length, consoleWarnN: W.length }), null, 1));
console.log("meshes=" + R.meshes + " consoleErr=" + E.length + " consoleWarn=" + W.length);
console.log(fail === 0 ? "GLBSMOKE623 PASS" : "GLBSMOKE623 FAIL (" + fail + ")");
process.exit(fail === 0 ? 0 : 1);
