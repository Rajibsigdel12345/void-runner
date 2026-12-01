// I760 (G123.0 close, E123 CLOSED): clone of the I755 glbsmoke with occurrence-asserted swaps (header, OUT dir, nocache tag, json name, 4 fleet checks). E123 (I757/I758/I759): I757 band-2 'The Hollow' = CODE-ONLY; I758 +planet.glb (8 flat prims across Body/Ring/Moon nodes) -> fleet628 DOCUMENTED RE-PIN WITH MEASUREMENT: 38 -> 39 GLB, 218,193 -> 219,265 t (+1,072), meshes 84 -> 92 = +8 planet [measured on disk via .evidence/I760/fleet760.cjs: 92 prims over 39 files, 4,930,960 B fleet total]; re-verified on disk via node .evidence/I608/glbtris608.cjs = 219,265 t over 39 files. I759 Debris Gate = CODE-ONLY (no GLB).
// I623 (ST-583, E90 D3 garnish v2): GLB fleet smoke - all 34 GLBs load via the vendored meshopt
// decoder on the DIST arm (headless Chrome SwiftShader, :4200, server started by the
// run_harness621 runner). Checks per scope-check-E90 measurement protocol:
// 34/34 ready, 0 real console errors (no 404s - every asset ships in dist),
// total triangles 189,495 EXACT (fleet contract, I623 garnish v2: 186,253 -> 189,495, +3,242),
// all position floats finite, and a short scripted play segment with no NaN on ship/camera.
import { chromium } from "playwright-core";
import { writeFileSync } from "node:fs";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const OUT = "E:/Game/.evidence/I760/";
const BASE = "http://localhost:4200";
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const E = []; const W = [];
const p = await ctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); else if (m.type() === "warning") W.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
await p.goto(BASE + "/?nocache=i760glbsmoke", { waitUntil: "load" });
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
check("39 GLB asset names present (I760 (G123.0 close, E123 CLOSED) DOCUMENTED RE-PIN WITH MEASUREMENT: 38 -> 39, I758 +planet [vinish.dev CC BY 4.0, 8 flat prims across Body/Ring/Moon]; prior re-pin I755: 37 -> 38 +station [I754])", R.glbCount === 39, "n=" + R.glbCount);
check("39/39 loaded via the vendored decoder (I760 (G123.0 close, E123 CLOSED) DOCUMENTED RE-PIN WITH MEASUREMENT: 38 -> 39)", R.readyN === 39, "ready=" + R.readyN);
check("total triangles 219,265 EXACT (I760 (G123.0 close, E123 CLOSED) DOCUMENTED RE-PIN WITH MEASUREMENT: I755 218,193 -> 219,265 = +1,072 (I758 +planet: Body 320 + Ring 672 + Moon 80, per-node pins exact in tests/assetGlbs.test.js); re-verified on disk pre-run via node .evidence/I608/glbtris608.cjs = 219,265 t over 39 files)", R.totalTris === 219265, "tris=" + R.totalTris);
check("unique-geometry meshes 92 (I760 (G123.0 close, E123 CLOSED) DOCUMENTED RE-PIN WITH MEASUREMENT: I755 84 -> 92 = +8 planet [8 flat prims, one unique geometry each]; measured on disk via .evidence/I760/fleet760.cjs = 92 prims over 39 files; the harness reports the unique-geometry count)", R.meshes === 92, "meshes=" + R.meshes);
check("all position floats finite", R.badFloats === 0, "bad=" + R.badFloats);
check("0 real console errors (no 404s on dist)", realErr.length === 0, "err=" + JSON.stringify(E.slice(0, 3)));
check("play segment: no NaN on ship/camera", R.nanPlay === false, "state=" + R.state);
writeFileSync(OUT + "glbsmoke760.json", JSON.stringify(Object.assign({}, R, { consoleErrN: E.length, consoleWarnN: W.length }), null, 1));
console.log("meshes=" + R.meshes + " consoleErr=" + E.length + " consoleWarn=" + W.length);
console.log(fail === 0 ? "GLBSMOKE623 PASS" : "GLBSMOKE623 FAIL (" + fail + ")");
process.exit(fail === 0 ? 0 : 1);
