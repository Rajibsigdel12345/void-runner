// I799 (ST-731, E135 P1): weapon damage-type tells headless smoke - dev arm :5173
// (?fx=webgl). Headless Chrome SwiftShader. User path: setTutorialSeen ->
// Enter -> PLAYING (endless). Checks:
//   A: __vr.audio.weights() = 36 cues incl missileLaunch 0.10 + railPierce 0.14
//   B: dev-arm source audio.js ships both new cue defs (sawtooth whine / triangle tick)
//   C: main.js wires the missileLaunch fire cue + the railPierce -> railPierce SFX_CUES map
//   D: main.js has all 3 damage-type tell branches (plasmaBlast/missileSplash/railPierce)
//   E: emit plasmaBlast -> SPLASH tell popup, violet rgb(157,123,255), 12px small
//   F: emit missileSplash -> BOOM tell popup, amber rgb(255,194,74), 12px small
//   G: emit railPierce -> THRU tell popup, white rgb(255,255,255), 12px small
//   H: ship pos finite + PLAYING
//   I: 0 real console errors
//   J: 0 NaN console mentions
// => SMOKE799 PASS 10/10
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = "http://localhost:5173";
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const E = [];
const p = await cctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
await p.goto(BASE + "/?fx=webgl&nocache=smoke799", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x !== undefined ? "  [" + x + "]" : "")); };
const ev = (fn, arg) => p.evaluate(fn, arg);
const poll = async (fn, pred, ms, arg) => { const t0 = Date.now(); let X = null; while (Date.now() - t0 < ms) { X = await ev(fn, arg); if (pred(X)) return X; await p.waitForTimeout(100); } return X; };

// ---- A: audio cue table
const a = await ev(() => { const w = window.__vr.audio.weights(); return { n: Object.keys(w).length, ml: w.missileLaunch, rp: w.railPierce }; });
check("A: audio table 36 cues incl missileLaunch 0.10 + railPierce 0.14", a.n === 36 && a.ml === 0.10 && a.rp === 0.14, JSON.stringify(a));

// ---- B: audio.js cue defs (dev-arm source)
const b = await ev(async () => { const t = await (await fetch("/src/render/audio.js")).text(); return { ml: t.includes("missileLaunch: { type: 'sawtooth', f0: 180, f1: 520"), rp: t.includes("railPierce: { type: 'triangle', f0: 1800, f1: 900") }; });
check("B: audio.js ships both new cue defs", b.ml && b.rp, JSON.stringify(b));

// ---- C: main.js fire-line + cue map wiring
const c = await ev(async () => { const t = await (await fetch("/src/main.js")).text(); return { fire: t.includes("e.data.kind === 'missile' ? 'missileLaunch' : 'shoot'"), cues: t.includes("railPierce: 'railPierce'") }; });
check("C: main.js wires missileLaunch fire cue + railPierce cue map", c.fire && c.cues, JSON.stringify(c));

// ---- D: main.js 3 tell branches
const d = await ev(async () => { const t = await (await fetch("/src/main.js")).text(); return { splash: t.includes("e.type === 'plasmaBlast') popups.add(e.data.pos.x, e.data.pos.y, tr('hud.tell.splash')"), boom: t.includes("e.type === 'missileSplash') popups.add(e.data.pos.x, e.data.pos.y, tr('hud.tell.boom')"), thru: t.includes("e.type === 'railPierce') popups.add(e.data.pos.x, e.data.pos.y, tr('hud.tell.thru')") }; });
check("D: main.js has all 3 damage-type tell branches", d.splash && d.boom && d.thru, JSON.stringify(d));

// ---- E/F/G: synthetic events -> tell popups (color + 12px small)
const tell = async (kind, text) => {
  await ev((K) => { window.__vr.world.emit(K, { pos: { x: 2, y: 0 }, radius: 3, dmg: 1 }); }, kind);
  return poll((T) => { const els = window.__vr.popups.els; for (let i = 0; i < els.length; i++) { const el = els[i]; if (el.textContent === T.text) return { color: getComputedStyle(el).color, fs: getComputedStyle(el).fontSize, op: parseFloat(el.style.opacity) }; } return null; }, (x) => x !== null && x.op > 0, 6000, { text });
};
const e1 = await tell("plasmaBlast", "SPLASH");
check("E: plasmaBlast -> SPLASH tell, violet #9d7bff, 12px small", !!e1 && e1.color === "rgb(157, 123, 255)" && e1.fs === "12px", JSON.stringify(e1));
const e2 = await tell("missileSplash", "BOOM");
check("F: missileSplash -> BOOM tell, amber #ffc24a, 12px small", !!e2 && e2.color === "rgb(255, 194, 74)" && e2.fs === "12px", JSON.stringify(e2));
const e3 = await tell("railPierce", "THRU");
check("G: railPierce -> THRU tell, white #ffffff, 12px small", !!e3 && e3.color === "rgb(255, 255, 255)" && e3.fs === "12px", JSON.stringify(e3));

// ---- H: final sanity
const h = await ev(() => { const vr = window.__vr; const sp = vr.world.ship.pos; return { state: vr.world.game.state, spx: sp.x, spy: sp.y }; });
check("H: ship pos finite + PLAYING", isFinite(h.spx) && isFinite(h.spy) && h.state === "PLAYING", JSON.stringify(h));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("I: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("J: 0 NaN console mentions", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
console.log(fail === 0 ? "SMOKE799 PASS 10/10" : "SMOKE799 FAIL");
process.exit(fail === 0 ? 0 : 1);
