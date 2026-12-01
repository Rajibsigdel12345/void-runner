// I768 (ST-720, E125 P2): SHOCK headless smoke - dev arm :5173 (?fx=webgl).
// LUMA768: focused gain-ladder check (.evidence/I768/luma_g1.json) - transient
// hazard (visible ~5.5 s per 24-40 s cycle, 2 draw calls) + pre-validated
// band-3 accent family 0xd8ffe8; full fleet AND-test waived per the I764
// precedent (documented WITH MEASUREMENT deviation from the I759/I763
// full-fleet pattern).
// Probes:
//   A: MENU -> shock hidden, phase idle, ENDLESS button shown
//   B: hidden = +0 draw calls (forced visible vs hidden, delta == 2 meshes)
//   C: PLAYING wave 1 -> shock idle + unarmed + eligible(42)=T / eligible(41)=F
//   D: cfg.shock pin (42 / 24 / 40 / 1.5 / 2 / 28 / 3.2 / 1.6 / 0xd8ffe8 / 0.6)
//   E: deterministic core (frozen loop): 1 hit, 0 pre-expand, 4 events in order, rearmed
//   F: real-loop forced shock -> fx phase subsequence telegraph->expand->fade->idle
//   G: same forced shock -> hit source 'shock' exactly once, 1 life cost, still PLAYING
//   H: wallMat color == 0xd8ffe8 * renderLumaGain(0.6) + AdditiveBlending
//   I: 0 real console errors / 0 NaN
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = "http://localhost:5173";
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x ? "  [" + x + "]" : "")); };
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const E = [];
const p = await cctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
await p.goto(BASE + "/?fx=webgl&nocache=smoke768", { waitUntil: "load" });
await p.waitForFunction(() => { const vr = window.__vr; if (!vr || !vr.assetLoader || !vr.shockFx) return false; try { return vr.assetLoader.names.filter((n) => n !== "floorSurface").every((n) => { const e = vr.assetLoader.get(n); return e && e.ready; }); } catch (e) { return false; } }, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
const aMenu = await p.evaluate(() => {
  const b = [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "ENDLESS");
  const S = window.__vr.shockFx;
  return { found: !!b, visible: b ? b.offsetParent !== null : false, gVis: S.group.visible, phase: S.state().phase, st: window.__vr.world.game.state };
});
check("A: MENU -> shock hidden + idle + ENDLESS shown", aMenu.found && aMenu.visible && aMenu.gVis === false && aMenu.phase === "idle" && aMenu.st === "MENU", JSON.stringify(aMenu));
const bDraw = await p.evaluate(() => {
  const vr = window.__vr; const G = vr.shockFx.group; const r = vr.renderer;
  const origRAF = window.requestAnimationFrame; window.requestAnimationFrame = () => 0;
  const meshes = []; G.traverse((o) => { if (o.isMesh) meshes.push(o); });
  G.visible = false; r.info.reset(); r.render(vr.scene, vr.camera); const off = r.info.render.calls;
  G.visible = true;  r.info.reset(); r.render(vr.scene, vr.camera); const on = r.info.render.calls;
  G.visible = false;
  window.requestAnimationFrame = origRAF;
  return { n: meshes.length, on, off, delta: on - off };
});
check("B: hidden = +0 draw calls (delta == 2 meshes: wall + ghost)", bDraw.n === 2 && bDraw.delta === 2, JSON.stringify(bDraw));
await p.evaluate(() => { [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "ENDLESS").click(); });
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
await p.evaluate(() => { const w = window.__vr.world; w.ship.vel.x = 0; w.ship.vel.y = 0; w.ship.invuln = 999; });
await p.waitForTimeout(250);
const cPlay = await p.evaluate(() => { const w = window.__vr.world; return { state: w.game.state, mode: w.mode, wave: w.wave, phase: w.shock.phase, armed: w.shock.armed, e42: w.shock.eligible(42), e41: w.shock.eligible(41) }; });
check("C: PLAYING wave 1 -> shock idle + unarmed + eligible(42)=T / eligible(41)=F", cPlay.state === "PLAYING" && cPlay.mode === "endless" && cPlay.wave < 42 && cPlay.phase === "idle" && cPlay.armed === false && cPlay.e42 === true && cPlay.e41 === false, JSON.stringify(cPlay));
const dCfg = await p.evaluate(() => { const s = window.__vr.world.cfg.shock; return { firstWave: s.firstWave, fm: s.firstWave % 5, intervalMin: s.intervalMin, intervalMax: s.intervalMax, telegraph: s.telegraph, r0: s.r0, r1: s.r1, expandDur: s.expandDur, width: s.width, color: s.color, renderLumaGain: s.renderLumaGain }; });
check("D: cfg.shock pins (42 w/ 42%5==2 / 24 / 40 / 1.5 / 2 / 28 / 3.2 / 1.6 / 0xd8ffe8 / 0.6)", dCfg.firstWave === 42 && dCfg.fm === 2 && dCfg.intervalMin === 24 && dCfg.intervalMax === 40 && dCfg.telegraph === 1.5 && dCfg.r0 === 2 && dCfg.r1 === 28 && dCfg.expandDur === 3.2 && dCfg.width === 1.6 && dCfg.color === 0xd8ffe8 && dCfg.renderLumaGain === 0.6, JSON.stringify(dCfg));
const eCore = await p.evaluate(() => {
  const w = window.__vr.world; const sh = w.shock;
  window.__vrHalt = true;
  sh.reset();
  const sp = { x: 4, y: 0 }; // the ring (anchor at the origin) passes through x = 4
  sh.forceShock(0, 0);
  let hits = 0, preHits = 0, expandSeen = false; const evs = [];
  for (let i = 0; i < 720 && sh.phase !== "idle"; i++) {
    const r = sh.step(1 / 60, { wave: 42, shipPos: sp });
    for (const e of r.events) { evs.push(e.type); if (e.type === "shockExpand") expandSeen = true; }
    if (r.hit) { hits++; if (!expandSeen) preHits++; }
  }
  const idle = sh.phase === "idle" && sh.armed === true;
  window.__vrHalt = false;
  w.ship.pos.x = 0; w.ship.pos.y = 0; w.ship.vel.x = 0; w.ship.vel.y = 0;
  return { hits, preHits, evs, idle, shocks: sh.shocks };
});
check("E: deterministic core (1 hit, 0 pre-expand, events telegraph/expand/fade/end, rearmed)", eCore.hits === 1 && eCore.preHits === 0 && JSON.stringify(eCore.evs) === JSON.stringify(["shockTelegraph", "shockExpand", "shockFade", "shockEnd"]) && eCore.idle === true, JSON.stringify(eCore));
const fg = await p.evaluate(() => new Promise((resolve) => {
  const w = window.__vr.world; const S = window.__vr.shockFx;
  const rec = []; const fxSeq = [];
  const orig = w.emit.bind(w);
  w.emit = (t, d) => { if (t === "hit") rec.push(d && d.source); orig(t, d); };
  w.ship.pos.x = 4; w.ship.pos.y = 0;
  w.ship.vel.x = 0; w.ship.vel.y = 0;
  w.ship.invuln = 0;
  w.livesMgr.count = 3;
  w.shock.reset();
  w.shock.forceShock(0, 0);
  let lastFx = S.state().phase;
  const t0 = performance.now();
  const iv = setInterval(() => {
    const ph = S.state().phase;
    if (ph !== lastFx) { fxSeq.push(ph); lastFx = ph; }
    if (w.shock.phase === "idle" && w.shock.armed && performance.now() - t0 > 2500) {
      clearInterval(iv);
      delete w.emit;
      w.ship.pos.x = 0; w.ship.pos.y = 0; w.ship.vel.x = 0; w.ship.vel.y = 0;
      resolve({ fxSeq, hits: rec, state: w.game.state, lives: w.livesMgr.count });
    }
  }, 30);
}), { timeout: 25000 });
check("F: real-loop forced shock -> fx phases telegraph->expand->fade->idle", JSON.stringify(fg.fxSeq) === JSON.stringify(["telegraph", "expand", "fade", "idle"]), JSON.stringify(fg));
check("G: shock hit source exactly once + 1 life cost + still PLAYING", fg.hits.length === 1 && fg.hits[0] === "shock" && fg.lives === 2 && fg.state === "PLAYING", JSON.stringify(fg));
const hCol = await p.evaluate(() => {
  const vr = window.__vr; const T = vr.THREE;
  const exp = new T.Color(0xd8ffe8).multiplyScalar(0.6);
  const c = vr.shockFx.wallMat.color;
  return { dR: +(exp.r - c.r).toFixed(4), dG: +(exp.g - c.g).toFixed(4), dB: +(exp.b - c.b).toFixed(4), blend: vr.shockFx.wallMat.blending, additive: T.AdditiveBlending };
});
check("H: wallMat color == 0xd8ffe8 * 0.6 (+/-0.01) + AdditiveBlending", Math.abs(hCol.dR) < 0.01 && Math.abs(hCol.dG) < 0.01 && Math.abs(hCol.dB) < 0.01 && hCol.blend === hCol.additive, JSON.stringify(hCol));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("I: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("I: 0 NaN in console", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
const n = 10; const passed = n - fail;
console.log(fail === 0 ? "SMOKE768 PASS " + passed + "/" + n : "SMOKE768 FAIL " + fail);
process.exit(fail === 0 ? 0 : 1);
