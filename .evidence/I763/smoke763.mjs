// I763 (ST-715, E124 P2): WIND TURBINE headless smoke - dist arm :4209 (?fx=webgl).
// LUMA763 PASS (.evidence/I763/luma_g2.json): band-3 green register E57 AND-test (collision iff
// dluma <= 10 AND dhue <= 40) vs 21 fleet targets x sky -> 0 collisions at gain 0.6 (0.5/0.6 CLEAN;
// 0.7/0.8 COLLIDE hunter+pulse; 0.9 wasp+pulse; nearest luma at 0.6 = phantom dluma 1.8 dhue 103);
// frozen renderLumaGain 0.6 (planet I758 0.6 / station I754 0.85 precedent).
// Probes:
//   A: MENU -> turbine hidden (not PLAYING); menu shows an ENDLESS button
//   B: ENDLESS start -> PLAYING, wave 1 -> turbine hidden (live gate wave < bandFirstWave 40)
//   C: cfg.turbine pin (bandFirstWave 40 / radius 110 / y 8 / spin 0.05 / renderLumaGain 0.6)
//   D: gate truth-table via update(): bandActive false -> hidden; true -> visible;
//      spin advances with motionOff=false, frozen with motionOff=true
//   E: group.position = (radius, y, 0) = (110, 8, 0)
//   F: per-part material color == partColors[p] * renderLumaGain (all 3 parts, r/g/b within 0.01)
//   G: hidden = +0 draw calls (forced visible vs hidden, frustum-culling disabled on the 3 meshes)
//   H: 0 real console errors / 0 NaN
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = "http://localhost:4209";
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x ? "  [" + x + "]" : "")); };
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const E = [];
const p = await cctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }) && vr.turbineRenders && vr.turbineRenders.state().ready; };
await p.goto(BASE + "/?fx=webgl&nocache=smoke763", { waitUntil: "load" });
// Two-stage gate (matches the proven-working I758-style assetLoader wait, then a turbine
await p.waitForFunction(() => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; try { return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); } catch (e) { return false; } }, undefined, { timeout: 90000 });
// state gate with a try/catch to absorb headless-SwiftShader first-poll transients):
await p.waitForFunction(() => { try { return !!(window.__vr && window.__vr.turbineRenders && window.__vr.turbineRenders.state().ready); } catch (e) { return false; } }, undefined, { timeout: 30000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
const aMenu = await p.evaluate(() => {
  const b = [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "ENDLESS");
  return { found: !!b, visible: b ? b.offsetParent !== null : false, stVis: window.__vr.turbineRenders.state().visible, stState: window.__vr.world.game.state };
});
check("A: MENU -> turbine hidden + ENDLESS button shown", aMenu.found && aMenu.visible && aMenu.stVis === false && aMenu.stState === "MENU", JSON.stringify(aMenu));
await p.evaluate(() => { [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "ENDLESS").click(); });
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
await p.evaluate(() => { const w = window.__vr.world; w.ship.vel.x = 0; w.ship.vel.y = 0; w.ship.invuln = 999; });
await p.waitForTimeout(250);
const bPlay = await p.evaluate(() => { const w = window.__vr.world; return { state: w.game.state, mode: w.mode, wave: w.wave, stVis: w.game.state === "PLAYING" && window.__vr.turbineRenders.state().visible }; });
check("B: PLAYING endless wave<40 -> turbine hidden (live wave gate)", bPlay.state === "PLAYING" && bPlay.mode === "endless" && bPlay.wave < 40 && bPlay.stVis === false, JSON.stringify(bPlay));
const cCfg = await p.evaluate(() => { const s = window.__vr.world.cfg.turbine; return { bandFirstWave: s.bandFirstWave, radius: s.radius, y: s.y, spin: s.spin, renderLumaGain: s.renderLumaGain }; });
check("C: cfg.turbine pin (40 / 110 / 8 / 0.05 / 0.6)", cCfg.bandFirstWave === 40 && cCfg.radius === 110 && cCfg.y === 8 && cCfg.spin === 0.05 && cCfg.renderLumaGain === 0.6, JSON.stringify(cCfg));
const dGate = await p.evaluate(() => {
  const SR = window.__vr.turbineRenders;
  SR.update(0, false, false); const vFalse = SR.state().visible;
  SR.update(0, true, false);  const vTrue = SR.state().visible;
  const s0 = SR.state().spin; SR.update(0.016, true, false); const s1 = SR.state().spin;
  SR.update(0.016, true, true);  const s2 = SR.state().spin;
  SR.update(0, false, false);
  return { vFalse, vTrue, advanced: s1 > s0, frozenUnderMotionOff: s2 === s1, s0, s1, s2 };
});
check("D: gate truth-table (bandActive drives visible) + spin advances unless motionOff",
  dGate.vFalse === false && dGate.vTrue === true && dGate.advanced === true && dGate.frozenUnderMotionOff === true, JSON.stringify(dGate));
const ePos = await p.evaluate(() => { const g = window.__vr.turbineRenders.group.position; return { x: g.x, y: g.y, z: g.z }; });
check("E: group at (radius, y, 0) = (110, 8, 0)", ePos.x >= 109 && ePos.x <= 111 && Math.abs(ePos.y - 8) < 0.1 && Math.abs(ePos.z) < 1e-9, JSON.stringify(ePos));
const fCols = await p.evaluate(() => {
  const T = window.__vr.THREE; const C = window.__vr.world.cfg.turbine;
  const SR = window.__vr.turbineRenders;
  const P = ["Base", "Nacelle", "Rotor"];
  const out = {};
  for (const part of P) {
    const exp = new T.Color(C.partColors[part]).multiplyScalar(C.renderLumaGain);
    const act = SR.mats[part].color;
    out[part] = { ok: Math.abs(exp.r - act.r) < 0.01 && Math.abs(exp.g - act.g) < 0.01 && Math.abs(exp.b - act.b) < 0.01, dR: +(exp.r - act.r).toFixed(4), dG: +(exp.g - act.g).toFixed(4), dB: +(exp.b - act.b).toFixed(4) };
  }
  return out;
});
const fOk = Object.entries(fCols).every(([k, v]) => v.ok);
check("F: per-part material color == partColors * gain (3 parts)", fOk, JSON.stringify(fCols));
const gDraw = await p.evaluate(() => {
  const vr = window.__vr; const SR = vr.turbineRenders; const G = SR.group;
  const origRAF = window.requestAnimationFrame;
  window.requestAnimationFrame = () => 0;
  const meshes = []; G.traverse((o) => { if (o.isMesh) { meshes.push(o); o.frustumCulled = false; } });
  const r = vr.renderer;
  SR.update(0, true, false);  r.info.reset(); r.render(vr.scene, vr.camera); const callsOn = r.info.render.calls;
  SR.update(0, false, false); r.info.reset(); r.render(vr.scene, vr.camera); const callsOff = r.info.render.calls;
  SR.update(0, false, false);
  meshes.forEach((o) => { o.frustumCulled = true; });
  window.requestAnimationFrame = origRAF;
  return { nMeshes: meshes.length, callsOn, callsOff, delta: callsOn - callsOff };
});
check("G: hidden = +0 draw calls (delta == 3 turbine meshes, off-state contributes 0)", gDraw.delta === gDraw.nMeshes && gDraw.nMeshes === 3, JSON.stringify(gDraw));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("H: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("H: 0 NaN in console", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
const n = 10; const passed = n - fail;
console.log(fail === 0 ? "SMOKE763 PASS " + passed + "/" + n : "SMOKE763 FAIL " + fail);
process.exit(fail === 0 ? 0 : 1);
