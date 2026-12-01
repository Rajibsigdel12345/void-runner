// I785 (ST-726, E130 P1): SKY EVENTS headless smoke - dev arm :5173 (?fx=webgl).
// Headless Chrome SwiftShader. User path: setTutorialSeen -> Enter -> PLAYING
// (endless). The sky field is driven through the same seams game.js wires:
//   A: endless mode + AT REST: skyFx.group hidden, all opacities 0 (+0 draws)
//   B: park naturals (_next 1e9) + forceComet(0.8, 3.6) -> fx live
//      (headMat.opacity >= 0.85 after the 0.4 s fade-in)
//   C: draw-call delta +2 while the comet is live (I768 methodology)
//   D: comet end (age -> dur) -> skyEventEnd -> fade-out -> group hidden,
//      exact reclaim (all opacities 0); naturals re-parked
//   E: forceFlash(2.1, 38) -> fade-in (flashMat.opacity >= 0.4)
//   F: draw-call delta +1 while the flash is live
//   G: flash end -> group hidden, exact reclaim
//   H: ship pos finite + PLAYING
//   I: 0 real console errors
//   J: 0 NaN console mentions
// => SMOKE785 PASS 10/10
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = "http://localhost:5173";
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const E = [];
const p = await cctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader || !vr.skyFx) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
await p.goto(BASE + "/?fx=webgl&nocache=smoke785", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x !== undefined ? "  [" + x + "]" : "")); };
const ev = (fn, arg) => p.evaluate(fn, arg);
const poll = async (fn, pred, ms, msleep) => { const t0 = Date.now(); let X = null; while (Date.now() - t0 < ms) { X = await ev(fn); if (pred(X)) return X; await p.waitForTimeout(msleep || 100); } return X; };

// ---- A: endless + at rest
const a = await ev(() => { const vr = window.__vr; const fx = vr.skyFx; return { mode: vr.world.mode, visible: fx.group.visible, hOp: fx.headMat.opacity, tOp: fx.trailMat.opacity, fOp: fx.flashMat.opacity }; });
check("A: endless + AT REST (hidden, opacities 0)", a.mode === "endless" && a.visible === false && a.hOp === 0 && a.tOp === 0 && a.fOp === 0, JSON.stringify(a));

// ---- B: park naturals + forceComet -> fx live
const b = await poll(() => { const vr = window.__vr; const w = vr.world; if (!window.__smoke785CometForced) { w.sky.phase = "idle"; w.sky._next = 1e9; w.sky.forceComet(0.8, 3.6); window.__smoke785CometForced = true; } const fx = vr.skyFx; return { phase: w.sky.phase, visible: fx.group.visible, hOp: +fx.headMat.opacity.toFixed(3), tOp: +fx.trailMat.opacity.toFixed(3) }; }, (x) => x.visible && x.hOp >= 0.85, 6000);
check("B: forceComet -> fx live (headMat >= 0.85 after fade-in)", b && b.phase === "live" && b.hOp >= 0.85, JSON.stringify(b));

// ---- C: +2 draw calls while the comet is live (I768 methodology)
const c = await ev(() => { const vr = window.__vr; const r = vr.renderer; const fx = vr.skyFx; if (!window.__origRAF) window.__origRAF = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; const measure = (vis) => { fx.group.visible = vis; r.info.reset(); vr.bloom.render(); return r.info.render.calls; }; const L = measure(true); const H = measure(false); window.requestAnimationFrame = window.__origRAF; fx.group.visible = true; return { live: L, hidden: H, delta: L - H }; });
check("C: comet live = +2 draw calls", c.delta === 2, JSON.stringify(c));

// ---- D: comet end -> fade-out -> hidden, exact reclaim; re-park naturals
await ev(() => { const w = window.__vr.world; w.sky.age = w.sky.dur; w.sky._next = 1e9; }); // end next core step; no natural rearm
const d = await poll(() => { const fx = window.__vr.skyFx; return { visible: fx.group.visible, hOp: fx.headMat.opacity, tOp: fx.trailMat.opacity, phase: window.__vr.world.sky.phase }; }, (x) => x.visible === false && x.hOp === 0 && x.tOp === 0 && x.phase === "idle", 6000);
check("D: comet end -> fade-out -> hidden, exact reclaim, phase idle", !!d && d.visible === false && d.hOp === 0 && d.tOp === 0 && d.phase === "idle", JSON.stringify(d));

// ---- E: forceFlash -> fade-in (flashMat >= 0.4)
await ev(() => { const w = window.__vr.world; w.sky.forceFlash(2.1, 38); w.sky._next = 1e9; });
const e = await poll(() => { const fx = window.__vr.skyFx; return { phase: window.__vr.world.sky.phase, visible: fx.group.visible, fOp: +fx.flashMat.opacity.toFixed(3) }; }, (x) => x.visible && x.fOp >= 0.4, 6000);
check("E: forceFlash -> fade-in (flashMat >= 0.4)", !!e && e.fOp >= 0.4, JSON.stringify(e));

// ---- F: +1 draw call while the flash is live
const f = await ev(() => { const vr = window.__vr; const r = vr.renderer; const fx = vr.skyFx; if (!window.__origRAF) window.__origRAF = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; const measure = (vis) => { fx.group.visible = vis; r.info.reset(); vr.bloom.render(); return r.info.render.calls; }; const L = measure(true); const H = measure(false); window.requestAnimationFrame = window.__origRAF; fx.group.visible = true; return { live: L, hidden: H, delta: L - H }; });
check("F: flash live = +1 draw call", f.delta === 1, JSON.stringify(f));

// ---- G: flash end -> hidden, exact reclaim
await ev(() => { const w = window.__vr.world; w.sky.age = w.sky.dur; w.sky._next = 1e9; });
const g = await poll(() => { const fx = window.__vr.skyFx; return { visible: fx.group.visible, fOp: fx.flashMat.opacity, hOp: fx.headMat.opacity, phase: window.__vr.world.sky.phase }; }, (x) => x.visible === false && x.fOp === 0 && x.phase === "idle", 6000);
check("G: flash end -> hidden, exact reclaim, phase idle", !!g && g.visible === false && g.fOp === 0 && g.phase === "idle", JSON.stringify(g));

// ---- H: final sanity
const h = await ev(() => { const vr = window.__vr; const sp = vr.world.ship.pos; return { state: vr.world.game.state, spx: sp.x, spy: sp.y }; });
check("H: ship pos finite + PLAYING", isFinite(h.spx) && isFinite(h.spy) && h.state === "PLAYING", JSON.stringify(h));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("I: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("J: 0 NaN console mentions", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
console.log(fail === 0 ? "SMOKE785 PASS 10/10" : "SMOKE785 FAIL");
process.exit(fail === 0 ? 0 : 1);
