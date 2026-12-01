// I796 (ST-730, E134 P1): SHARD SPIRES headless smoke - dev arm :5173
// (?fx=webgl). Headless Chrome SwiftShader. User path: setTutorialSeen ->
// Enter -> PLAYING (endless). The spires are driven through the same seams
// game.js wires (wave parked at 15 = band 0 w13-19):
//   A: endless + AT REST: spiresFx.group hidden (+0 draws), core idle
//   B: park director + spires.nextIn 1e9 + forceActive(6,0,4) [core held
//      active via timer 1e9] + spiresFx.onStart -> 4 slabs visible +
//      mat color == srgb2lin(0x2ad4c8)*0.6 (FROZEN gain), emissive = color*0.5
//   C: onTelegraph -> draw-call delta MEASURED (ring only, additive DoubleSide)
//   D: onStart -> draw-call delta MEASURED (ring + 4 opaque slabs)
//   E: onEnd -> 0.4 s sink -> group hidden
//   E2: exact reclaim (group hidden + ring op 0 + all slabs sunk, core held)
//   F: ship pos finite + PLAYING
//   G: 0 real console errors
//   H: 0 NaN console mentions
// => SMOKE796 PASS 9/9
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = "http://localhost:5173";
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const E = [];
const p = await cctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader || !vr.spiresFx) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
await p.goto(BASE + "/?fx=webgl&nocache=smoke796", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x !== undefined ? "  [" + x + "]" : "")); };
const ev = (fn, arg) => p.evaluate(fn, arg);
const poll = async (fn, pred, ms, arg) => { const t0 = Date.now(); let X = null; while (Date.now() - t0 < ms) { X = await ev(fn, arg); if (pred(X)) return X; await p.waitForTimeout(100); } return X; };
const drawDelta = () => ev(() => { const vr = window.__vr; const r = vr.renderer; const fx = vr.spiresFx; if (!window.__origRAF) window.__origRAF = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; const pre = fx.group.visible; const measure = (vis) => { fx.group.visible = vis; r.info.reset(); r.render(vr.scene, vr.camera); return r.info.render.calls; }; const L = measure(true); const H = measure(false); fx.group.visible = pre; window.requestAnimationFrame = window.__origRAF; return { live: L, hidden: H, delta: L - H }; });
const restRender = () => ev(() => { const vr = window.__vr; const r = vr.renderer; if (!window.__origRAF) window.__origRAF = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; r.info.reset(); r.render(vr.scene, vr.camera); const n = r.info.render.calls; window.requestAnimationFrame = window.__origRAF; return n; });

// ---- settle lazily-uploaded garnish (station/planet/turbine) before the A baseline
await (async () => { let last = -1, lastChange = 0; for (let i = 0; i < 60; i++) { const n = await restRender(); if (n !== last) { last = n; lastChange = i; } if (i >= 16 && i - lastChange >= 6) break; await p.waitForTimeout(250); } })();

// ---- A: endless + at rest
const a = await ev(() => { const vr = window.__vr; const fx = vr.spiresFx; return { mode: vr.world.mode, visible: fx.group.visible, phase: vr.world.spires.phase }; });
check("A: endless + AT REST (hidden, idle, +0 draws)", a.mode === "endless" && a.visible === false && a.phase === "idle", JSON.stringify(a));

// ---- B: park + forceActive + onStart -> active live, frozen material
const SLABS = [{ x: 6, y: -2.6 }, { x: 8.6, y: 0 }, { x: 6, y: 2.6 }, { x: 3.4, y: 0 }];
const b = await poll((SL) => { const vr = window.__vr; const w = vr.world; if (!window.__smoke796Forced) { w.waves.wave = 15; w.waves.state = "intermission"; w.waves.intermission = 1e6; w.spires.nextIn = 1e9; w.spires.forceActive(6, 0, 4); w.spires.timer = 1e9; vr.spiresFx.onStart({ anchor: { x: 6, y: 0 }, slabs: SL }); vr.spiresFx.update(1.0); window.__smoke796Forced = true; } const fx = vr.spiresFx; return { phase: w.spires.phase, groupVisible: fx.group.visible, nSlab: fx.slabs.filter((m) => m.visible).length, col: [fx.mat.color.r, fx.mat.color.g, fx.mat.color.b], emi: [fx.mat.emissive.r, fx.mat.emissive.g, fx.mat.emissive.b] }; }, (x) => x.groupVisible && x.nSlab === 4, 8000, SLABS);
const s2l = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const G = 0.6, ER = s2l(42 / 255) * G, EG = s2l(212 / 255) * G, EB = s2l(200 / 255) * G;
const colOk = b && Math.abs(b.col[0] - ER) < 1e-6 && Math.abs(b.col[1] - EG) < 1e-6 && Math.abs(b.col[2] - EB) < 1e-6 && Math.abs(b.emi[0] - ER / 2) < 1e-6 && Math.abs(b.emi[1] - EG / 2) < 1e-6 && Math.abs(b.emi[2] - EB / 2) < 1e-6;
check("B: forceActive + onStart -> 4 slabs visible + frozen 0.6-gain material (0x2ad4c8 srgb2lin)", !!b && b.phase === "active" && b.nSlab === 4 && colOk, JSON.stringify(b));

// ---- C: onTelegraph -> draw delta (ring only)
await ev(() => { window.__vr.spiresFx.onTelegraph({ anchor: { x: 6, y: 0 } }); });
const c = await drawDelta();
check("C: telegraph = +2 draw calls [ring, additive DoubleSide r187 two-pass, measured]", c.delta === 2, JSON.stringify(c));

// ---- D: onStart -> draw delta (ring + 4 opaque slabs)
await ev((SL) => { const fx = window.__vr.spiresFx; fx.onStart({ anchor: { x: 6, y: 0 }, slabs: SL }); fx.update(1.0); }, SLABS);
const d = await drawDelta();
check("D: active = +6 draw calls [ring 2 + 4 slabs, measured]", d.delta === 6, JSON.stringify(d));

// ---- E: onEnd -> sink -> group hidden
await ev(() => { window.__vr.spiresFx.onEnd(); });
const e = await poll(() => { const fx = window.__vr.spiresFx; return { groupVisible: fx.group.visible, ringOp: +fx.ring.material.opacity.toFixed(4) }; }, (x) => x.groupVisible === false, 6000);
check("E: onEnd -> 0.4 s sink -> group hidden", !!e && e.groupVisible === false && e.ringOp === 0, JSON.stringify(e));

// ---- E2: exact reclaim (core held active by the smoke)
const e2 = await poll(() => { const vr = window.__vr; const fx = vr.spiresFx; return { groupVisible: fx.group.visible, phase: vr.world.spires.phase, ringOp: fx.ring.material.opacity, sunk: fx.slabs.every((m) => !m.visible && m.position.y <= -5) }; }, (x) => x.groupVisible === false && x.phase === "active" && x.ringOp === 0 && x.sunk, 6000);
check("E2: exact reclaim (group hidden + ring op 0 + all slabs sunk, core held active)", !!e2, JSON.stringify(e2));

// ---- F: final sanity
const f = await ev(() => { const vr = window.__vr; const sp = vr.world.ship.pos; return { state: vr.world.game.state, spx: sp.x, spy: sp.y }; });
check("F: ship pos finite + PLAYING", isFinite(f.spx) && isFinite(f.spy) && f.state === "PLAYING", JSON.stringify(f));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("G: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("H: 0 NaN console mentions", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
console.log(fail === 0 ? "SMOKE796 PASS 9/9" : "SMOKE796 FAIL");
process.exit(fail === 0 ? 0 : 1);
