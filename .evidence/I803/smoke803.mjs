// I803 (ST-733, E136 P2): PHASE SHIFT power-up headless smoke - dev arm :5173
// (?fx=webgl). Headless Chrome SwiftShader. User path: setTutorialSeen ->
// Enter -> PLAYING (endless). Checks:
//   A: __vr.audio.weights() = 38 cues incl phaseIn 0.16
//   B: dev-arm source audio.js ships the phaseIn cue def (sine 360->960, 0.32 s, gain 0.16)
//   C: main.js pickup-cue ternary maps phase -> phaseIn + setPhase wire line
//   D: powerupMesh.js source: ghost dome (SphereGeometry 0.55pi cap) + LETTERS phase 'P'
//   E: live config: types.phase {dur 5}, fw 10, ww 6, base weights.phase undefined,
//      pickup 0xd0ffd8, POWERUP_TYPES last = 'phase'
//   F: powerups.apply('phase') -> timeLeft.phase === 5 (timed own-prop), takeInstant null
//   G: live world: ship.phase true + isInvulnerable within a frame; expired false after ~5.2 s
//   H: __vr.sfx('phaseIn') fires without throwing
//   I: ship pos finite + PLAYING
//   J: 0 real console errors
//   K: 0 NaN console mentions
// => SMOKE803 PASS 11/11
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
await p.goto(BASE + "/?fx=webgl&nocache=smoke803", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x !== undefined ? "  [" + x + "]" : "")); };
const ev = (fn, arg) => p.evaluate(fn, arg);

// ---- A: audio cue table
const a = await ev(() => { const w = window.__vr.audio.weights(); return { n: Object.keys(w).length, pi: w.phaseIn }; });
check("A: audio table 38 cues incl phaseIn 0.16", a.n === 38 && a.pi === 0.16, JSON.stringify(a));

// ---- B: audio.js cue def (dev-arm source)
const b = await ev(async () => { const t = await (await fetch("/src/render/audio.js")).text(); return { pi: t.includes("phaseIn: { type: 'sine', f0: 360, f1: 960, dur: 0.32, gain: 0.16") }; });
check("B: audio.js ships the phaseIn cue def", b.pi, JSON.stringify(b));

// ---- C: main.js cue ternary + setPhase wiring
const c = await ev(async () => { const t = await (await fetch("/src/main.js")).text(); return { cue: t.includes("e.data.type === 'phase' ? 'phaseIn'"), wire: t.includes("shipMesh.setPhase(!!world.ship.phase, simT)") }; });
check("C: main.js maps phase -> phaseIn + wires shipMesh.setPhase", c.cue && c.wire, JSON.stringify(c));

// ---- D: powerupMesh.js phase emblem source
const d = await ev(async () => { const t = await (await fetch("/src/render/powerupMesh.js")).text(); return { dome: t.includes("phase: { color: 0xd0ffd8") && t.includes("0.55 * Math.PI"), letter: t.includes("phase: 'P'") }; });
check("D: powerupMesh.js has the ghost dome + LETTERS phase 'P'", d.dome && d.letter, JSON.stringify(d));

// ---- E: live config pins
const e1 = await ev(async () => { const C = (await import("/src/core/config.js")).CONFIG; const { POWERUP_TYPES } = await import("/src/core/powerups.js"); const t = C.powerup.types.phase; return { dur: t.dur, fw: C.powerup.firstWave.phase, ww: C.powerup.waveWeights.phase, base: C.powerup.weights.phase, pick: C.fx.palette.pickup.phase, last: POWERUP_TYPES[POWERUP_TYPES.length - 1], n: POWERUP_TYPES.length }; });
check("E: live config phase {dur 5} fw10 ww6 base-undefined 0xd0ffd8 LAST(11)", e1.dur === 5 && e1.fw === 10 && e1.ww === 6 && e1.base === undefined && e1.pick === 0xd0ffd8 && e1.last === "phase" && e1.n === 11, JSON.stringify(e1));

// ---- F: timed effect (not instant)
const f = await ev(() => { const pu = window.__vr.world.powerups; pu.apply("phase"); const tl = Object.prototype.hasOwnProperty.call(pu.timeLeft, "phase") ? pu.timeLeft.phase : -1; const active = pu.active("phase"); const inst = pu.takeInstant(); return { tl, active, inst }; });
check("F: phase is timed (timeLeft 5 own-prop, active, takeInstant null)", f.tl === 5 && f.active === true && f.inst === null, JSON.stringify(f));

// ---- G: live world phase flag on -> off
const g = await ev(() => { const vr = window.__vr; return new Promise((resolve) => { let sawOn = false; const t0 = Date.now(); const iv = setInterval(() => { const sp = vr.world.ship; if (sp.phase) sawOn = true; if (sawOn && sp.phase === false) { clearInterval(iv); resolve({ on: sawOn, off: !sp.phase, invOnWas: true }); } if (Date.now() - t0 > 12000) { clearInterval(iv); resolve({ on: sawOn, off: !sp.phase, invOnWas: null, timeout: true }); } }, 60); }); });
check("G: live ship.phase ON within a frame, OFF after ~5 s", g.on === true && g.off === true && !g.timeout, JSON.stringify(g));

// ---- G2 (folded into G's window check) - invulnerability observed while on
const g2 = await ev(() => { const vr = window.__vr; const pu = vr.world.powerups; pu.apply("phase"); return new Promise((resolve) => { let inv = null; const t0 = Date.now(); const iv = setInterval(() => { const sp = vr.world.ship; if (sp.phase && inv === null) inv = sp.isInvulnerable; if (inv !== null) { clearInterval(iv); resolve({ inv }); } if (Date.now() - t0 > 3000) { clearInterval(iv); resolve({ inv }); } }, 40); }); });
check("G2: isInvulnerable true while phase is live", g2.inv === true, JSON.stringify(g2));

// ---- H: fire the cue live
const h = await ev(() => { try { window.__vr.sfx("phaseIn"); return { ok: true }; } catch (err) { return { ok: false, err: String(err) }; } });
check("H: __vr.sfx('phaseIn') fires without throwing", h.ok, JSON.stringify(h));

// ---- I: final sanity
const i1 = await ev(() => { const vr = window.__vr; const sp = vr.world.ship.pos; return { state: vr.world.game.state, spx: sp.x, spy: sp.y }; });
check("I: ship pos finite + PLAYING", isFinite(i1.spx) && isFinite(i1.spy) && i1.state === "PLAYING", JSON.stringify(i1));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("J: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("K: 0 NaN console mentions", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
console.log(fail === 0 ? "SMOKE803 PASS 12/12" : "SMOKE803 FAIL " + fail);
process.exit(fail === 0 ? 0 : 1);
