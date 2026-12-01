// I755 (G122.0 close, E122 CLOSED): clone of the I751 glbsmoke with occurrence-asserted swaps (header, OUT dir, nocache tag, json name, 4 fleet checks). E122 (I753/I754): I753 Energy Storm = CODE-ONLY (no GLB); I754 +station.glb (6 flat VR_Station_* prims) -> fleet628 DOCUMENTED RE-PIN WITH MEASUREMENT: 37 -> 38 GLB, 216,809 -> 218,193 t (+1,384), meshes 78 -> MEASURED [pre-registered 79 assumed a single-prim GLB; station has 6 prims -> expected 84; the +5 delta vs the pre-registered 79 is documented in the I755 close entry]; re-verified on disk via node .evidence/I608/glbtris608.cjs = 218,193 t over 38 files.
// I623 (ST-583, E90 D3 garnish v2): GLB fleet smoke - all 34 GLBs load via the vendored meshopt
// decoder on the DIST arm (headless Chrome SwiftShader, :4200, server started by the
// run_harness621 runner). Checks per scope-check-E90 measurement protocol:
// 34/34 ready, 0 real console errors (no 404s - every asset ships in dist),
// total triangles 189,495 EXACT (fleet contract, I623 garnish v2: 186,253 -> 189,495, +3,242),
// all position floats finite, and a short scripted play segment with no NaN on ship/camera.
import { chromium } from "playwright-core";
import { writeFileSync } from "node:fs";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const OUT = "E:/Game/.evidence/I755/";
const BASE = "http://localhost:4200";
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const E = []; const W = [];
const p = await ctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); else if (m.type() === "warning") W.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
await p.goto(BASE + "/?nocache=i755glbsmoke", { waitUntil: "load" });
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
check("38 GLB asset names present (I755 (G122.0 close, E122 CLOSED) DOCUMENTED RE-PIN WITH MEASUREMENT: 37 -> 38, I754 +station [vinish.dev CC BY 4.0, 6 flat VR_Station_* prims]; prior re-pin I740: 36 -> 37 +wreck [I737])", R.glbCount === 38, "n=" + R.glbCount);
check("38/38 loaded via the vendored decoder (I755 (G122.0 close, E122 CLOSED) DOCUMENTED RE-PIN WITH MEASUREMENT: 37 -> 38)", R.readyN === 38, "ready=" + R.readyN);
check("total triangles 218,193 EXACT (I755 (G122.0 close, E122 CLOSED) DOCUMENTED RE-PIN WITH MEASUREMENT: I740 216,809 -> 218,193 = +1,384 (I754 +station: Hull 32 + Panel 560 + Struct 344 + Port 64 + Solar 96 + Window 288, per-node pins exact in tests/assetGlbs.test.js); re-verified on disk pre-run via node .evidence/I608/glbtris608.cjs = 218,193 t over 38 files)", R.totalTris === 218193, "tris=" + R.totalTris);
check("unique-geometry meshes 84 (I755 (G122.0 close, E122 CLOSED) DOCUMENTED RE-PIN WITH MEASUREMENT: I740 78 -> 84 = +6 station [6 flat VR_Station_* prims, one unique geometry each]; pre-registered 79 assumed a single-prim GLB - the +5 delta documented in the I755 close entry; the harness reports the unique-geometry count)", R.meshes === 84, "meshes=" + R.meshes);
check("all position floats finite", R.badFloats === 0, "bad=" + R.badFloats);
check("0 real console errors (no 404s on dist)", realErr.length === 0, "err=" + JSON.stringify(E.slice(0, 3)));
check("play segment: no NaN on ship/camera", R.nanPlay === false, "state=" + R.state);
writeFileSync(OUT + "glbsmoke755.json", JSON.stringify(Object.assign({}, R, { consoleErrN: E.length, consoleWarnN: W.length }), null, 1));
console.log("meshes=" + R.meshes + " consoleErr=" + E.length + " consoleWarn=" + W.length);
console.log(fail === 0 ? "GLBSMOKE623 PASS" : "GLBSMOKE623 FAIL (" + fail + ")");
process.exit(fail === 0 ? 0 : 1);
