// I788 (ST-727, E131 P1): DEBRIS TIDE headless smoke - dev arm :5173
// (?fx=webgl). Headless Chrome SwiftShader. User path: setTutorialSeen ->
// Enter -> PLAYING (endless). The tide is driven through the same seams
// game.js wires (wave parked at 22 so the endless band gate opens):
//   A: endless + AT REST: tideFx.group hidden (+0 draws)
//   B: park director + tide.nextIn 1e9 + forceTide(0.3, 1.0) -> telegraph
//      live (bandGroup visible, band opacity >= 0.3 after the 0.3 s fade-in)
//   C: draw-call delta +2 while armed (direct r.render(scene,camera);
//      the additive DoubleSide band draws once per side under r187's two-pass
//      transparent-DoubleSide rule = +2 measured; each rock = 1 draw)
//   D: arm expiry (1.5 s) -> surge: 5 rock meshes visible; +5 draw calls
//      (band already reclaimed after its 0.25 s fade-out)
//   E: surge end (~8.4 s) -> tideEnd -> onEnd: group hidden, all rocks
//      hidden, exact reclaim (+0 at rest)
//   F: ship pos finite + PLAYING
//   G: 0 real console errors
//   H: 0 NaN console mentions
// => SMOKE788 PASS 8/8
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = "http://localhost:5173";
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const E = [];
const p = await cctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader || !vr.tideFx) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
await p.goto(BASE + "/?fx=webgl&nocache=smoke788", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x !== undefined ? "  [" + x + "]" : "")); };
const ev = (fn, arg) => p.evaluate(fn, arg);
const poll = async (fn, pred, ms, msleep) => { const t0 = Date.now(); let X = null; while (Date.now() - t0 < ms) { X = await ev(fn); if (pred(X)) return X; await p.waitForTimeout(msleep || 100); } return X; };
const drawDelta = () => ev(() => { const vr = window.__vr; const r = vr.renderer; const fx = vr.tideFx; if (!window.__origRAF) window.__origRAF = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; const measure = (vis) => { fx.group.visible = vis; r.info.reset(); r.render(vr.scene, vr.camera); return r.info.render.calls; }; const L = measure(true); const H = measure(false); window.requestAnimationFrame = window.__origRAF; fx.group.visible = true; return { live: L, hidden: H, delta: L - H }; });

// ---- A: endless + at rest
const a = await ev(() => { const vr = window.__vr; const fx = vr.tideFx; return { mode: vr.world.mode, visible: fx.group.visible, state: fx.state() }; });
check("A: endless + AT REST (hidden, +0 draws)", a.mode === "endless" && a.visible === false, JSON.stringify(a));

// ---- B: park + forceTide -> telegraph live
const b = await poll(() => { const vr = window.__vr; const w = vr.world; if (!window.__smoke788Forced) { w.waves.wave = 22; w.waves.state = "intermission"; w.waves.intermission = 1e6; w.tide.nextIn = 1e9; w.tide.forceTide(0.3, 1.0); window.__smoke788Forced = true; } const fx = vr.tideFx; const bandMat = fx.bandGroup.children[0].material; return { phase: w.tide.phase, bandVisible: fx.bandGroup.visible, bandOp: +bandMat.opacity.toFixed(3), state: fx.state() }; }, (x) => x.bandVisible && x.bandOp >= 0.3, 8000);
check("B: forceTide -> telegraph live (band >= 0.3 after fade-in)", b && b.bandVisible === true && b.bandOp >= 0.3 && b.phase === "arm", JSON.stringify(b));

// ---- C: +1 draw call while armed
const c = await drawDelta();
check("C: armed = +2 draw calls [r187 two-pass DoubleSide band, measured]", c.delta === 2, JSON.stringify(c));

// ---- D: arm expiry -> surge: 5 rocks visible, +5 draws (band reclaimed)
const d = await poll(() => { const vr = window.__vr; const fx = vr.tideFx; const vis = fx.rocks.filter((m) => m.visible).length; return { phase: vr.world.tide.phase, surging: fx.state().surging, rocksVisible: vis, bandVisible: fx.bandGroup.visible }; }, (x) => x.phase === "surge" && x.rocksVisible === 5, 8000);
check("D: surge live - 5 rocks visible", !!d && d.surging === true && d.rocksVisible === 5, JSON.stringify(d));
await p.waitForTimeout(400); // band fade-out (0.25 s) completes
const d2 = await drawDelta();
check("D2: surging = +5 draw calls (band reclaimed)", d2.delta === 5, JSON.stringify(d2));

// ---- E: surge end -> exact reclaim
const e = await poll(() => { const vr = window.__vr; const fx = vr.tideFx; const vis = fx.rocks.filter((m) => m.visible).length; return { phase: vr.world.tide.phase, groupVisible: fx.group.visible, rocksVisible: vis, state: fx.state() }; }, (x) => x.groupVisible === false && x.rocksVisible === 0 && x.phase === "idle", 20000);
check("E: surge end -> group hidden, +0 at rest", !!e && e.groupVisible === false && e.rocksVisible === 0 && e.phase === "idle", JSON.stringify(e));

// ---- F: final sanity
const f = await ev(() => { const vr = window.__vr; const sp = vr.world.ship.pos; return { state: vr.world.game.state, spx: sp.x, spy: sp.y }; });
check("F: ship pos finite + PLAYING", isFinite(f.spx) && isFinite(f.spy) && f.state === "PLAYING", JSON.stringify(f));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("G: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("H: 0 NaN console mentions", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
console.log(fail === 0 ? "SMOKE788 PASS 9/9" : "SMOKE788 FAIL");
process.exit(fail === 0 ? 0 : 1);
