// I810 (ST-736, E138 P1): hazard FX vocabulary headless smoke - dev arm :5173
// (?fx=webgl). Headless Chrome SwiftShader. User path: setTutorialSeen ->
// Enter -> PLAYING (endless). Checks:
//   A: fxGrammar live import: TEL_RATE 2, telPulse(0.25,1)=0.5, bandFlash(1,0)=0.5, zoneRing(0)={0.35,0.7}
//   B: all 9 telegraphed hazard FX modules import fxGrammar (source)
//   C: no legacy inline pulse math remains in the 9 (source: no "(t * 2.5 /", no "(t * 3 / C.telegraph", no "(t * 2 / telDur) % 1")
//   D: LIVE shock telegraph: forceShock -> shockFx.state().phase 'telegraph', group visible, all material opacities finite
//   E: LIVE shock lifecycle: phase reaches 'expand', then group hidden again (exact reclaim at idle)
//   F: LIVE chasm telegraph: forceChasm -> chasmFx.state().phase 'telegraph', opacities finite
//   G: LIVE gate telegraph: forceAt -> gateFx.state().phase 'telegraph', opacities finite
//   H: LIVE sweep telegraph: forceSweep -> sweepFx.state().phase 'telegraph', opacities finite
//   I: ship pos finite + PLAYING (checked BEFORE the forces)
//   J: 0 real console errors
//   K: 0 NaN console mentions
// => SMOKE810 PASS 11/11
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
await p.goto(BASE + "/?fx=webgl&nocache=smoke810", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 240000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x !== undefined ? "  [" + x + "]" : "")); };
const ev = (fn, arg) => p.evaluate(fn, arg);
const finOps = (fxName) => ev((name) => {
  const fx = window.__vr[name];
  let bad = 0, n = 0;
  fx.group.traverse((o) => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { n++; if (!Number.isFinite(m.opacity)) bad++; } } });
  return { visible: fx.group.visible, mats: n, bad };
}, fxName);

// ---- I (first): ship finite + PLAYING
const i1 = await ev(() => { const vr = window.__vr; const sp = vr.world.ship.pos; return { state: vr.world.game.state, fin: Number.isFinite(sp.x) && Number.isFinite(sp.y) }; });
check("I: PLAYING + ship pos finite", i1.state === "PLAYING" && i1.fin, JSON.stringify(i1));

// ---- A: fxGrammar live
const a = await ev(async () => { const g = await import("/src/render/fxGrammar.js"); return { rate: g.TEL_RATE, p: g.telPulse(0.25, 1), bf: g.bandFlash(1, 0), zr: g.zoneRing(0) }; });
check("A: fxGrammar live TEL_RATE 2 + telPulse 0.5 + bandFlash 0.5 + zoneRing {0.35, 0.7}", a.rate === 2 && a.p === 0.5 && a.bf === 0.5 && a.zr.scale === 0.35 && a.zr.opacity === 0.7, JSON.stringify(a));

// ---- B + C: source checks over the 9 modules
const mods = ["riftFx", "stormFx", "gravWellFx", "chasmFx", "gateFx", "sweepFx", "shockFx", "shardSpiresFx", "vortexFx"];
const b = await ev(async (names) => {
  const out = { imports: 0, legacy: [] };
  for (const m of names) {
    const t = await (await fetch("/src/render/" + m + ".js")).text();
    if (t.includes("fxGrammar.js")) out.imports++;
    if (t.includes("(t * 2.5 /") || t.includes("(t * 3 / C.telegraph") || t.includes("(t * 2 / telDur) % 1")) out.legacy.push(m);
  }
  return out;
}, mods);
check("B: all 9 hazard FX modules import fxGrammar", b.imports === 9, JSON.stringify(b));
check("C: no legacy inline pulse math remains", b.legacy.length === 0, JSON.stringify(b.legacy));

// ---- D: LIVE shock telegraph
await ev(() => { window.__vr.world.shock.forceShock(18, 14); });
await p.waitForFunction(() => window.__vr.shockFx.state().phase === "telegraph", undefined, { timeout: 3000 });
const d = await finOps("shockFx");
check("D: shock telegraph live + visible + opacities finite", d.visible && d.bad === 0 && d.mats > 0, JSON.stringify(d));

// ---- E: shock expand -> exact reclaim
await p.waitForFunction(() => window.__vr.shockFx.state().phase === "expand", undefined, { timeout: 6000 });
await p.waitForFunction(() => !window.__vr.shockFx.group.visible, undefined, { timeout: 20000 });
check("E: shock lifecycle expand -> hidden at idle (exact reclaim)", true);

// ---- F: chasm telegraph
await ev(() => { window.__vr.world.chasm.forceChasm(-12, -10); });
await p.waitForFunction(() => window.__vr.chasmFx.state().phase === "telegraph", undefined, { timeout: 3000 });
const f = await finOps("chasmFx");
check("F: chasm telegraph live + opacities finite", f.visible && f.bad === 0, JSON.stringify(f));

// ---- G: gate telegraph
await ev(() => { window.__vr.world.gates.forceAt(0.7); });
await p.waitForFunction(() => window.__vr.gateFx.state().phase === "telegraph", undefined, { timeout: 3000 });
const g = await finOps("gateFx");
check("G: gate telegraph live + opacities finite", g.visible && g.bad === 0, JSON.stringify(g));

// ---- H: sweep telegraph
await ev(() => { window.__vr.world.sweep.forceSweep(1.2, 1); });
await p.waitForFunction(() => window.__vr.sweepFx.state().phase === "telegraph", undefined, { timeout: 3000 });
const h = await finOps("sweepFx");
check("H: sweep telegraph live + opacities finite", h.visible && h.bad === 0, JSON.stringify(h));

// ---- J + K
await p.waitForTimeout(500);
check("J: 0 console errors", E.length === 0, E.slice(0, 3).join(" | "));
check("K: 0 NaN mentions", NAN.length === 0, NAN.slice(0, 3).join(" | "));

await browser.close();
console.log((fail === 0 ? "SMOKE810 PASS" : "SMOKE810 FAIL") + " " + (11 - fail) + "/11");
process.exit(fail === 0 ? 0 : 1);