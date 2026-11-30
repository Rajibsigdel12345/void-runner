// I754 (ST-706, E122 P3): RUINED STATION headless smoke - dist arm :4209 (?fx=webgl).
// LUMA754 PASS (.evidence/I754/luma_g2.json -> luma_754.json): composite + ember Window register
// (sky p50 188.23 hue 32.6 / floor p50 192.02 hue 38.9) AND-tested (E57 rule-1: collision iff
// dluma <= 10 AND dhue <= 40) vs 38 fleet x sky/floor targets -> 0 collisions at every sweep gain,
// frozen renderLumaGain 0.85 (highest clean, wreck I737 precedent).
// Probes:
//   A: MENU -> station hidden (not PLAYING); menu shows an ENDLESS button
//   B: ENDLESS start -> PLAYING, wave 1 -> station hidden (live gate wave < bandFirstWave 20)
//   C: cfg.station pin (bandFirstWave 20 / radius 40 / y -8.5 / spin 0.02 / renderLumaGain 0.85)
//   D: gate truth-table via update(): bandActive false -> hidden; true -> visible;
//      spin advances with motionOff=false, frozen with motionOff=true
//   E: group.position = (radius, y, 0): radius in [38,46] + y < 0
//   F: per-part material color == partColors[p] * renderLumaGain (all 6 parts, r/g/b within 0.01)
//   G: hidden = +0 draw calls (forced visible vs hidden, frustum-culling disabled on the 6 parts)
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
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }) && vr.stationRenders && vr.stationRenders.state().ready; };
await p.goto(BASE + "/?fx=webgl&nocache=smoke754", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
const aMenu = await p.evaluate(() => {
  const b = [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "ENDLESS");
  return { found: !!b, visible: b ? b.offsetParent !== null : false, stVis: window.__vr.stationRenders.state().visible, stState: window.__vr.world.game.state };
});
check("A: MENU -> station hidden + ENDLESS button shown", aMenu.found && aMenu.visible && aMenu.stVis === false && aMenu.stState === "MENU", JSON.stringify(aMenu));
await p.evaluate(() => { [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "ENDLESS").click(); });
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
await p.evaluate(() => { const w = window.__vr.world; w.ship.vel.x = 0; w.ship.vel.y = 0; w.ship.invuln = 999; });
await p.waitForTimeout(250);
const bPlay = await p.evaluate(() => { const w = window.__vr.world; return { state: w.game.state, mode: w.mode, wave: w.wave, stVis: w.game.state === "PLAYING" && window.__vr.stationRenders.state().visible }; });
check("B: PLAYING endless wave<20 -> station hidden (live wave gate)", bPlay.state === "PLAYING" && bPlay.mode === "endless" && bPlay.wave < 20 && bPlay.stVis === false, JSON.stringify(bPlay));
const cCfg = await p.evaluate(() => { const s = window.__vr.world.cfg.station; return { bandFirstWave: s.bandFirstWave, radius: s.radius, y: s.y, spin: s.spin, renderLumaGain: s.renderLumaGain }; });
check("C: cfg.station pin (20 / 40 / -8.5 / 0.02 / 0.85)", cCfg.bandFirstWave === 20 && cCfg.radius === 40 && cCfg.y === -8.5 && cCfg.spin === 0.02 && cCfg.renderLumaGain === 0.85, JSON.stringify(cCfg));
const dGate = await p.evaluate(() => {
  const SR = window.__vr.stationRenders;
  SR.update(0, false, false); const vFalse = SR.state().visible;
  SR.update(0, true, false);  const vTrue = SR.state().visible;
  const s0 = SR.state().spin; SR.update(0.016, true, false); const s1 = SR.state().spin;
  SR.update(0.016, true, true);  const s2 = SR.state().spin;
  SR.update(0, false, false);
  return { vFalse, vTrue, advanced: s1 > s0, frozenUnderMotionOff: s2 === s1, s0, s1, s2 };
});
check("D: gate truth-table (bandActive drives visible) + spin advances unless motionOff",
  dGate.vFalse === false && dGate.vTrue === true && dGate.advanced === true && dGate.frozenUnderMotionOff === true, JSON.stringify(dGate));
const ePos = await p.evaluate(() => { const g = window.__vr.stationRenders.group.position; return { x: g.x, y: g.y, z: g.z }; });
check("E: group at (radius, y, 0), radius in [38,46] + y < 0", ePos.x >= 38 && ePos.x <= 46 && ePos.y < 0 && Math.abs(ePos.z) < 1e-9, JSON.stringify(ePos));
const fCols = await p.evaluate(() => {
  const T = window.__vr.THREE; const C = window.__vr.world.cfg.station;
  const SR = window.__vr.stationRenders;
  const P = ["Hull", "Panel", "Struct", "Port", "Solar", "Window"];
  const out = {};
  for (const part of P) {
    const exp = new T.Color(C.partColors[part]).multiplyScalar(C.renderLumaGain);
    const act = SR.mats[part].color;
    out[part] = { ok: Math.abs(exp.r - act.r) < 0.01 && Math.abs(exp.g - act.g) < 0.01 && Math.abs(exp.b - act.b) < 0.01, dR: +(exp.r - act.r).toFixed(4), dG: +(exp.g - act.g).toFixed(4), dB: +(exp.b - act.b).toFixed(4) };
  }
  return out;
});
const fOk = Object.entries(fCols).every(([k, v]) => v.ok);
check("F: per-part material color == partColors * gain (6 parts)", fOk, JSON.stringify(fCols));
const gDraw = await p.evaluate(() => {
  const vr = window.__vr; const SR = vr.stationRenders; const G = SR.group;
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
check("G: hidden = +0 draw calls (delta == 6 station parts, off-state contributes 0)", gDraw.delta === gDraw.nMeshes && gDraw.nMeshes === 6, JSON.stringify(gDraw));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("H: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("H: 0 NaN in console", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
const n = 10; const passed = n - fail;
console.log(fail === 0 ? "SMOKE754 PASS " + passed + "/" + n : "SMOKE754 FAIL " + fail);
process.exit(fail === 0 ? 0 : 1);
