// I811 (ST-737, E138 P2): zone silhouettes headless smoke - dev arm :5173 (?fx=webgl)
// User path: setTutorialSeen -> Enter -> PLAYING (endless). Checks:
//   I: ship pos finite + PLAYING (checked BEFORE the forces)
//   A: gravWell inward-spin LIVE: wellFx.onStart -> disk.rotation.z drifts negative, opacities finite
//   B: gravWell exact reclaim: onEnd -> group hidden at idle after fade
//   C: storm column at rest: group hidden, cylinder child invisible + opacity 0 (source pins: CylinderGeometry + forceSinglePass)
//   D: storm column LIVE strike: stormFx.onStart -> cylinder visible + opacity finite, group visible
//   E: storm column exact reclaim: onEnd -> group hidden at idle (strike + fade complete)
//   F: ship-hit tell (source): one shared 'hit' shake/flash rung in main.js + hazard source tags in game.js (>= 6)
//   J: 0 real console errors
//   K: 0 NaN console mentions
// => SMOKE811 PASS 10/10
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = "http://localhost:5173";
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const E = [];
const NAN = [];
const p = await cctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); if (/NaN/.test(m.text())) NAN.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
await p.goto(BASE + "/?fx=webgl&nocache=smoke811", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 240000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x !== undefined ? "  [" + x + "]" : "")); };
const ev = (fn, arg) => p.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const finOps = (fxName) => ev((name) => {
  const fx = window.__vr[name];
  let bad = 0, n = 0;
  fx.group.traverse((o) => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { n++; if (!Number.isFinite(m.opacity)) bad++; } } });
  return { visible: fx.group.visible, mats: n, bad };
}, fxName);

// ---- I (first): ship finite + PLAYING
const i1 = await ev(() => { const vr = window.__vr; const sp = vr.world.ship.pos; return { state: vr.world.game.state, fin: Number.isFinite(sp.x) && Number.isFinite(sp.y) }; });
check("I: PLAYING + ship pos finite", i1.state === "PLAYING" && i1.fin, JSON.stringify(i1));

// ---- A: gravWell inward-spin live (fx-driven: forceWell is band-gated out at w1, the fx methods ARE the interface)
const a0 = await ev(() => { window.__vr.wellFx.onStart({ x: 5, y: 5 }); return window.__vr.wellFx.disk.rotation.z; });
await sleep(500);
const a1 = await ev(() => { const f = window.__vr.wellFx; let bad = 0; f.group.traverse((o) => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) if (!Number.isFinite(m.opacity)) bad++; } }); return { rot: f.disk.rotation.z, visible: f.group.visible, bad }; });
check("A: gravWell inward-spin live (rotation.z drifts, opacities finite, visible)", a0 === 0 && a1.rot < -0.2 && a1.visible && a1.bad === 0, JSON.stringify({ a0, a1 }));

// ---- B: gravWell exact reclaim
await ev(() => { window.__vr.wellFx.onEnd(); });
await sleep(800);
const b1 = await ev(() => window.__vr.wellFx.group.visible);
check("B: gravWell onEnd -> hidden at idle (exact reclaim)", b1 === false, String(b1));

// ---- C: storm column at rest (source pins + rest state)
const c1 = await ev(async () => {
  const src = await (await fetch("/src/render/stormFx.js")).text();
  const g = window.__vr.stormFx.group;
  let cyl = null;
  g.traverse((o) => { if (o.geometry && o.geometry.type === "CylinderGeometry") cyl = o; });
  return { pinGeo: src.includes("CylinderGeometry(0.9, 0.35, 14, 12, 1, true)"), pinPass: src.includes("forceSinglePass: true"), groupVis: g.visible, cylFound: !!cyl, cylVis: cyl ? cyl.visible : null, cylOp: cyl ? cyl.material.opacity : null };
});
check("C: storm column at rest (pins + invisible + opacity 0)", c1.pinGeo && c1.pinPass && !c1.groupVis && c1.cylFound && !c1.cylVis && c1.cylOp === 0, JSON.stringify(c1));

// ---- D: storm column live strike
const d1 = await ev(() => {
  window.__vr.stormFx.onStart({ x: -6, y: -6 }, false);
  const g = window.__vr.stormFx.group;
  let cyl = null; g.traverse((o) => { if (o.geometry && o.geometry.type === "CylinderGeometry") cyl = o; });
  return { groupVis: g.visible, cylVis: cyl.visible, cylOp: cyl.material.opacity };
});
await sleep(200);
const d2 = await ev(() => {
  const g = window.__vr.stormFx.group;
  let cyl = null, bad = 0;
  g.traverse((o) => { if (o.geometry && o.geometry.type === "CylinderGeometry") cyl = o; if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) if (!Number.isFinite(m.opacity)) bad++; } });
  return { cylVis: cyl.visible, cylOp: cyl.material.opacity, bad };
});
// d1 opacity reads 0 by construction (same tick as onStart, before the first update); d2 samples after 200 ms
check("D: storm column live strike (visible + finite opacity <= 0.28)", d1.groupVis && d1.cylVis && d2.cylVis && d2.cylOp <= 0.28 && d2.cylOp > 0 && d2.bad === 0, JSON.stringify({ d1, d2 }));

// ---- E: storm column exact reclaim (strikeDur + 0.35 fade)
await ev(() => { window.__vr.stormFx.onEnd(); });
await sleep(1600);
const e1 = await ev(() => {
  const g = window.__vr.stormFx.group;
  let cyl = null; g.traverse((o) => { if (o.geometry && o.geometry.type === "CylinderGeometry") cyl = o; });
  return { groupVis: g.visible, cylVis: cyl.visible, cylOp: cyl.material.opacity };
});
check("E: storm column onEnd -> hidden at idle (exact reclaim)", !e1.groupVis && !e1.cylVis && e1.cylOp === 0, JSON.stringify(e1));

// ---- F: ship-hit tell (source): one shared 'hit' rung carries every ship hit; hazard identity rides the telegraph grammar + source knock
const f1 = await ev(async () => {
  const mj = await (await fetch("/src/main.js")).text();
  const gj = await (await fetch("/src/core/game.js")).text();
  const sharedRung = mj.includes("shakeEnergy('hit', CONFIG.fx.shakeTable)") && mj.includes("flashEnergy('hit', CONFIG.fx.flashTable)");
  const sources = (gj.match(/source: '(storm|gate|sweep|shock|chasm|tide|spires|ionBank|rift|well)'/g) || []).length;
  return { sharedRung, sources };
});
check("F: ship-hit tell = shared rung + hazard source tags (>= 6)", f1.sharedRung && f1.sources >= 6, JSON.stringify(f1));

// ---- J + K
await sleep(500);
check("J: 0 console errors", E.length === 0, JSON.stringify(E.slice(0, 3)));
check("K: 0 NaN mentions", NAN.length === 0, JSON.stringify(NAN.slice(0, 3)));

await browser.close();
console.log((fail === 0 ? "SMOKE811 PASS 10/10" : "SMOKE811 FAIL " + fail + "/10"));
process.exit(fail === 0 ? 0 : 1);