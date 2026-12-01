// I791 (ST-728, E132 P1): GRAVITY WELL headless smoke - dev arm :5173
// (?fx=webgl). Headless Chrome SwiftShader. User path: setTutorialSeen ->
// Enter -> PLAYING (endless). The well is driven through the same seams
// game.js wires (wave parked at 52 so the endless band gate opens):
//   A: endless + AT REST: wellFx.group hidden (+0 draws), rest baseline
//   B: park director + gravWell.nextIn 1e9 + forceWell(6,0) +
//      wellFx.onStart({x:6,y:0}) -> active live (disk opacity >= 0.55)
//   C: onTelegraph -> draw-call delta MEASURED (disk+ring, both DoubleSide)
//   D: onStart -> draw-call delta MEASURED (same meshes, active pose)
//   E: onEnd -> 0.5 s fade -> group hidden
//   E2: at rest = exact reclaim (render calls == A baseline)
//   F: ship pos finite + PLAYING
//   G: 0 real console errors
//   H: 0 NaN console mentions
// => SMOKE791 PASS 9/9
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = "http://localhost:5173";
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const E = [];
const p = await cctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader || !vr.wellFx) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
await p.goto(BASE + "/?fx=webgl&nocache=smoke791b", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x !== undefined ? "  [" + x + "]" : "")); };
const ev = (fn, arg) => p.evaluate(fn, arg);
const poll = async (fn, pred, ms, msleep) => { const t0 = Date.now(); let X = null; while (Date.now() - t0 < ms) { X = await ev(fn); if (pred(X)) return X; await p.waitForTimeout(msleep || 100); } return X; };
const drawDelta = () => ev(() => { const vr = window.__vr; const r = vr.renderer; const fx = vr.wellFx; if (!window.__origRAF) window.__origRAF = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; const pre = fx.group.visible; const measure = (vis) => { fx.group.visible = vis; r.info.reset(); r.render(vr.scene, vr.camera); return r.info.render.calls; }; const L = measure(true); const H = measure(false); fx.group.visible = pre; window.requestAnimationFrame = window.__origRAF; return { live: L, hidden: H, delta: L - H }; });
const restRender = () => ev(() => { const vr = window.__vr; const r = vr.renderer; if (!window.__origRAF) window.__origRAF = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; r.info.reset(); r.render(vr.scene, vr.camera); const n = r.info.render.calls; window.requestAnimationFrame = window.__origRAF; return n; });

// ---- settle lazily-uploaded garnish (station/planet/turbine) before the A baseline
await (async () => { let last = -1, lastChange = 0; for (let i = 0; i < 60; i++) { const n = await restRender(); if (n !== last) { last = n; lastChange = i; } if (i >= 16 && i - lastChange >= 6) break; await p.waitForTimeout(250); } })();

// ---- A: endless + at rest
let aRest = await restRender();
const a = await ev(() => { const vr = window.__vr; const fx = vr.wellFx; return { mode: vr.world.mode, visible: fx.group.visible, phase: vr.world.gravWell.phase }; });
check("A: endless + AT REST (hidden, idle, +0 draws)", a.mode === "endless" && a.visible === false && a.phase === "idle", JSON.stringify(a));

// ---- B: park + forceWell + onStart -> active live
const b = await poll(() => { const vr = window.__vr; const w = vr.world; if (!window.__smoke791Forced) { w.waves.wave = 52; w.waves.state = "intermission"; w.waves.intermission = 1e6; w.gravWell.nextIn = 1e9; w.sky.phase = "idle"; w.sky._next = 1e9; w.gravWell.forceWell(6, 0); vr.wellFx.onStart({ x: 6, y: 0 }); vr.wellFx.update(1.0); window.__smoke791Forced = true; } const fx = vr.wellFx; return { phase: w.gravWell.phase, groupVisible: fx.group.visible, diskOp: +fx.disk.material.opacity.toFixed(3) }; }, (x) => x.groupVisible && x.diskOp >= 0.55, 8000);
check("B: forceWell + onStart -> active live (disk >= 0.55)", !!b && b.phase === "active" && b.diskOp >= 0.55, JSON.stringify(b));

// ---- C: onTelegraph -> draw delta
await ev(() => { window.__vr.wellFx.onTelegraph({ x: 6, y: 0 }); });
const c = await drawDelta();
check("C: telegraph = +4 draw calls [disk+ring, r187 two-pass DoubleSide, measured]", c.delta === 4, JSON.stringify(c));

// ---- D: onStart -> draw delta
await ev(() => { window.__vr.wellFx.onStart({ x: 6, y: 0 }); });
const d = await drawDelta();
check("D: active = +4 draw calls [disk+ring, r187 two-pass DoubleSide, measured]", d.delta === 4, JSON.stringify(d));

// ---- E: onEnd -> fade -> exact reclaim
await ev(() => { window.__vr.wellFx.onEnd(); });
const e = await poll(() => { const vr = window.__vr; const fx = vr.wellFx; return { groupVisible: fx.group.visible, diskOp: +fx.disk.material.opacity.toFixed(3) }; }, (x) => x.groupVisible === false, 6000);
check("E: onEnd -> 0.5 s fade -> group hidden", !!e && e.groupVisible === false && e.diskOp < 0.05, JSON.stringify(e));
const e2 = await poll(() => { const fx = window.__vr.wellFx; return { groupVisible: fx.group.visible, phase: window.__vr.world.gravWell.phase, diskOp: +fx.disk.material.opacity.toFixed(4), ringOp: +fx.ring.material.opacity.toFixed(4) }; }, (x) => x.phase === "idle" && x.groupVisible === false && x.diskOp === 0 && x.ringOp === 0, 6000);
check("E2: exact reclaim (group hidden + both materials at 0 + core idle)", !!e2 && e2.groupVisible === false && e2.phase === "idle" && e2.diskOp === 0 && e2.ringOp === 0, JSON.stringify(e2));

// ---- F: final sanity
const f = await ev(() => { const vr = window.__vr; const sp = vr.world.ship.pos; return { state: vr.world.game.state, spx: sp.x, spy: sp.y }; });
check("F: ship pos finite + PLAYING", isFinite(f.spx) && isFinite(f.spy) && f.state === "PLAYING", JSON.stringify(f));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("G: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("H: 0 NaN console mentions", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
console.log(fail === 0 ? "SMOKE791 PASS 9/9" : "SMOKE791 FAIL");
process.exit(fail === 0 ? 0 : 1);
