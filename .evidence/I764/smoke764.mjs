// I764 (ST-716, E124 P3): SWEEP headless smoke - dist arm :4209 (?fx=webgl).
// LUMA764: focused gain-ladder check (.evidence/I764/luma_g1.json) - transient hazard
// (visible ~5.5 s per 20-34 s cycle) + band-3 accent 0x5cffc8 already validated readable
// in band 3 (I762); full 19-target fleet AND-test overkill for a 1-2-draw-call hazard
// (documented WITH MEASUREMENT deviation from the I759/I763 full-fleet pattern).
// Probes:
//   A: MENU -> sweep hidden, phase idle, ENDLESS button shown
//   B: hidden = +0 draw calls (forced visible vs hidden, delta == 2 meshes)
//   C: PLAYING wave 1 -> sweep idle + unarmed + eligible(41)=T / eligible(40)=F
//   D: cfg.sweep pin (41 / 20 / 34 / 1.6 / 1.1 / 0.5 / 14 / PI / 1.0 / 1 / 0x5cffc8 / 1.0)
//   E: deterministic core (frozen loop): 1 hit, none pre-sweep, 4 events in order, rearmed
//   F: real-loop forced sweep -> fx phase subsequence telegraph->sweep->fade->idle
//   G: same forced sweep -> hit source 'sweep' exactly once, 1 life cost, still PLAYING
//   H: bladeMat color == 0x5cffc8 * renderLumaGain(1.0) + AdditiveBlending
//   I: 0 real console errors / 0 NaN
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
await p.goto(BASE + "/?fx=webgl&nocache=smoke764", { waitUntil: "load" });
await p.waitForFunction(() => { const vr = window.__vr; if (!vr || !vr.assetLoader || !vr.sweepFx) return false; try { return vr.assetLoader.names.filter((n) => n !== "floorSurface").every((n) => { const e = vr.assetLoader.get(n); return e && e.ready; }); } catch (e) { return false; } }, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
const aMenu = await p.evaluate(() => {
  const b = [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "ENDLESS");
  const S = window.__vr.sweepFx;
  return { found: !!b, visible: b ? b.offsetParent !== null : false, gVis: S.group.visible, phase: S.state().phase, st: window.__vr.world.game.state };
});
check("A: MENU -> sweep hidden + idle + ENDLESS shown", aMenu.found && aMenu.visible && aMenu.gVis === false && aMenu.phase === "idle" && aMenu.st === "MENU", JSON.stringify(aMenu));
const bDraw = await p.evaluate(() => {
  const vr = window.__vr; const G = vr.sweepFx.group; const r = vr.renderer;
  const origRAF = window.requestAnimationFrame; window.requestAnimationFrame = () => 0;
  const meshes = []; G.traverse((o) => { if (o.isMesh) meshes.push(o); });
  G.visible = false; r.info.reset(); r.render(vr.scene, vr.camera); const off = r.info.render.calls;
  G.visible = true;  r.info.reset(); r.render(vr.scene, vr.camera); const on = r.info.render.calls;
  G.visible = false;
  window.requestAnimationFrame = origRAF;
  return { n: meshes.length, on, off, delta: on - off };
});
check("B: hidden = +0 draw calls (delta == 2 meshes: blade + bracket)", bDraw.n === 2 && bDraw.delta === 2, JSON.stringify(bDraw));
await p.evaluate(() => { [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "ENDLESS").click(); });
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
await p.evaluate(() => { const w = window.__vr.world; w.ship.vel.x = 0; w.ship.vel.y = 0; w.ship.invuln = 999; });
await p.waitForTimeout(250);
const cPlay = await p.evaluate(() => { const w = window.__vr.world; return { state: w.game.state, mode: w.mode, wave: w.wave, phase: w.sweep.phase, armed: w.sweep.armed, e41: w.sweep.eligible(41), e40: w.sweep.eligible(40) }; });
check("C: PLAYING wave 1 -> sweep idle + unarmed + eligible(41)=T / eligible(40)=F", cPlay.state === "PLAYING" && cPlay.mode === "endless" && cPlay.wave < 41 && cPlay.phase === "idle" && cPlay.armed === false && cPlay.e41 === true && cPlay.e40 === false, JSON.stringify(cPlay));
const dCfg = await p.evaluate(() => { const s = window.__vr.world.cfg.sweep; return { firstWave: s.firstWave, fm: s.firstWave % 5, intervalMin: s.intervalMin, intervalMax: s.intervalMax, telegraph: s.telegraph, spinRate: s.spinRate, bladeHalf: s.bladeHalf, radius: s.radius, arc: s.arc, fade: s.fade, maxConcurrent: s.maxConcurrent, color: s.color, renderLumaGain: s.renderLumaGain }; });
check("D: cfg.sweep pins (41 w/ 41%5==1 / 20 / 34 / 1.6 / 1.1 / 0.5 / 14 / PI / 1.0 / 1 / 0x5cffc8 / 1.0)", dCfg.firstWave === 41 && dCfg.fm === 1 && dCfg.intervalMin === 20 && dCfg.intervalMax === 34 && dCfg.telegraph === 1.6 && dCfg.spinRate === 1.1 && dCfg.bladeHalf === 0.5 && dCfg.radius === 14 && Math.abs(dCfg.arc - Math.PI) < 1e-3 && dCfg.fade === 1.0 && dCfg.maxConcurrent === 1 && dCfg.color === 0x5cffc8 && dCfg.renderLumaGain === 1.0, JSON.stringify(dCfg));
const eCore = await p.evaluate(() => {
  const w = window.__vr.world; const sw = w.sweep;
  window.__vrHalt = true;
  sw.reset();
  const sp = { x: Math.cos(0.5) * 6, y: Math.sin(0.5) * 6 };
  sw.forceSweep(0.5, 1);
  let hits = 0, preHits = 0, sweepSeen = false; const evs = [];
  for (let i = 0; i < 720 && sw.phase !== "idle"; i++) {
    const r = sw.step(1 / 60, { wave: 41, shipPos: sp });
    for (const e of r.events) { evs.push(e.type); if (e.type === "sweepStart") sweepSeen = true; }
    if (r.hit) { hits++; if (!sweepSeen) preHits++; }
  }
  const idle = sw.phase === "idle" && sw.armed === true;
  window.__vrHalt = false;
  w.ship.pos.x = 0; w.ship.pos.y = 0; w.ship.vel.x = 0; w.ship.vel.y = 0;
  return { hits, preHits, evs, idle, sweeps: sw.sweeps };
});
check("E: deterministic core (1 hit, 0 pre-sweep, events telegraph/start/fade/end, rearmed)", eCore.hits === 1 && eCore.preHits === 0 && JSON.stringify(eCore.evs) === JSON.stringify(["sweepTelegraph", "sweepStart", "sweepFade", "sweepEnd"]) && eCore.idle === true, JSON.stringify(eCore));
const fg = await p.evaluate(() => new Promise((resolve) => {
  const w = window.__vr.world; const S = window.__vr.sweepFx;
  const rec = []; const fxSeq = [];
  const orig = w.emit.bind(w);
  w.emit = (t, d) => { if (t === "hit") rec.push(d && d.source); orig(t, d); };
  // force the sweep INSIDE the promise so the first polled fx phase is the true
  // idle -> telegraph transition (the world tick cannot interleave with this
  // synchronous evaluate):
  w.ship.pos.x = Math.cos(0.5) * 6; w.ship.pos.y = Math.sin(0.5) * 6;
  w.ship.vel.x = 0; w.ship.vel.y = 0;
  w.ship.invuln = 0;
  w.livesMgr.count = 3;
  w.sweep.reset();
  w.sweep.forceSweep(0.5, 1);
  let lastFx = S.state().phase;
  const t0 = performance.now();
  const iv = setInterval(() => {
    const ph = S.state().phase;
    if (ph !== lastFx) { fxSeq.push(ph); lastFx = ph; }
    if (w.sweep.phase === "idle" && w.sweep.armed && performance.now() - t0 > 2500) {
      clearInterval(iv);
      delete w.emit;
      w.ship.pos.x = 0; w.ship.pos.y = 0; w.ship.vel.x = 0; w.ship.vel.y = 0;
      resolve({ fxSeq, hits: rec, state: w.game.state, lives: w.livesMgr.count });
    }
  }, 30);
}), { timeout: 25000 });
check("F: real-loop forced sweep -> fx phases telegraph->sweep->fade->idle", JSON.stringify(fg.fxSeq) === JSON.stringify(["telegraph", "sweep", "fade", "idle"]), JSON.stringify(fg));
check("G: sweep hit source exactly once + 1 life cost + still PLAYING", fg.hits.length === 1 && fg.hits[0] === "sweep" && fg.lives === 2 && fg.state === "PLAYING", JSON.stringify(fg));
const hCol = await p.evaluate(() => {
  const vr = window.__vr; const T = vr.THREE;
  const exp = new T.Color(0x5cffc8).multiplyScalar(1.0);
  const c = vr.sweepFx.bladeMat.color;
  return { dR: +(exp.r - c.r).toFixed(4), dG: +(exp.g - c.g).toFixed(4), dB: +(exp.b - c.b).toFixed(4), blend: vr.sweepFx.bladeMat.blending, additive: T.AdditiveBlending };
});
check("H: bladeMat color == 0x5cffc8 * 1.0 (+/-0.01) + AdditiveBlending", Math.abs(hCol.dR) < 0.01 && Math.abs(hCol.dG) < 0.01 && Math.abs(hCol.dB) < 0.01 && hCol.blend === hCol.additive, JSON.stringify(hCol));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("I: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("I: 0 NaN in console", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
const n = 10; const passed = n - fail;
console.log(fail === 0 ? "SMOKE764 PASS " + passed + "/" + n : "SMOKE764 FAIL " + fail);
process.exit(fail === 0 ? 0 : 1);
