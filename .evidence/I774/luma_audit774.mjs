// I774 (ST-723, E127 P1): rendered-luma gain-ladder audit for the ION BANK
// drifting gas disc (MeshBasicMaterial 0xa98aff * renderLumaGain, AdditiveBlending,
// opacities outer 0.34 / core 0.5, two horizontal planes at y 0.15/0.35).
// FOCUSED check (I764 waiver precedent, documented WITH MEASUREMENT deviation from
// the full fleet AND-test): the ion bank is a transient additive hazard (one at a
// time, visible ~10-20 s per 20-34 s cycle, 2 draw calls) and 0xa98aff is the
// band-0 violet accent register - the risk is visibility vs the arena floor and
// blowout/clip at high gain. Setup: forced spawn pose (r = 8) at the anchor (0,0);
// all pools/ship/fx hidden; bg (disc hidden) vs fg (disc on) at the disc center.
// Criteria: clearly visible (dlumaVsBg >= 40) AND not blown out (p90 < 245,
// clipFrac < 0.05).
// Usage: node .evidence/I774/luma_audit774.mjs <tag>   -> writes luma_<tag>.json
import { chromium } from "playwright-core";
import { writeFileSync, mkdirSync } from "node:fs";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const OUT = "E:/Game/.evidence/I774/";
mkdirSync(OUT, { recursive: true });
const tag = process.argv[2] || "g1";
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const p = await ctx.newPage();
const consoleErrs = [];
p.on("console", (m) => { if (m.type() === "error") consoleErrs.push(m.text()); });
p.on("pageerror", (e) => consoleErrs.push(String(e)));
await p.goto("http://localhost:5173/?fx=webgl&nocache=luma774" + tag, { waitUntil: "load" });
await p.waitForFunction(() => { const vr = window.__vr; if (!vr || !vr.assetLoader || !vr.ionBankFx) return false; try { return vr.assetLoader.names.filter((n) => n !== "floorSurface").every((n) => { const e = vr.assetLoader.get(n); return e && e.ready; }); } catch (e) { return false; } }, { timeout: 90000 });
for (let i = 0; i < 6; i++) { const cur = await p.evaluate(() => window.__vr.liveSettings().fx); if (cur === "high") break; await p.keyboard.press("f"); await p.waitForTimeout(120); }
const res = await p.evaluate(async () => {
  const vr = window.__vr;
  const W = 1280, H = 720;
  const POOLS = [vr.mineRenders, vr.droneRenders, vr.stingerRenders, vr.flyerRenders, vr.hunterRenders, vr.gunshipRenders, vr.sentryRenders, vr.waspRenders, vr.podRenders, vr.phantomRenders, vr.haulerRenders, vr.bulwarkRenders, vr.sweeperRenders, vr.beaconRenders, vr.batterRenders, vr.aegisRenders, vr.pulseRenders, vr.wreckRenders, vr.stationRenders, vr.planetRenders, vr.turbineRenders, vr.waygateRenders];
  for (const arr of [vr.rockRenders && vr.rockRenders.pool, vr.bullets && vr.bullets.pool, vr.allyBullets && vr.allyBullets.pool, vr.enemyBulletRenders && vr.enemyBulletRenders.pool, vr.powerupRenders && vr.powerupRenders.pool]) if (Array.isArray(arr)) arr.forEach((m) => { if (m && m.visible !== undefined) m.visible = false; });
  for (const k2 of ["shipGroup", "reticle", "shieldRing", "vortexFx", "engineTrail", "riftFx", "stormFx", "gateFx", "sweepFx", "shockFx", "skybox", "stars"]) { const o = vr[k2]; const m = o && (o.group || o.ring || o); if (m && m.visible !== undefined) m.visible = false; }
  if (vr.particles) vr.particles.sync(0);
  for (const rr of POOLS) if (rr && rr.pool) rr.pool.forEach((m) => { m.visible = false; });
  if (vr.wardenMesh) vr.wardenMesh.mesh.visible = false;
  if (vr.bossMesh) vr.bossMesh.mesh.visible = false;
  const S = vr.ionBankFx;
  S.onSpawn({ pos: { x: 0, y: 0 }, r: 8, dir: { x: 1, y: 0 }, speed: 0 }); // forced pose at the anchor (0,0)
  S.update(0);                                          // rAF frozen + MENU: force the live opacities
  S.outer.mat.opacity = 0.34;
  S.core.mat.opacity = 0.5;
  S.group.visible = true;
  window.requestAnimationFrame = () => 0;
  const cam = vr.camera; const r = vr.renderer;
  r.setPixelRatio(1); r.setSize(W, H); vr.bloom.resize(W, H);
  cam.position.set(15, 4, 0); cam.up.set(0, 1, 0); cam.lookAt(0, 0.2, 0); // LOW-ANGLE: the disc lies horizontal at y 0.15/0.35
  cam.fov = 50; cam.near = 0.05; cam.far = 400; cam.aspect = W / H;
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  const cv = r.domElement;
  const readPixels = () => {
    const tmp = document.createElement("canvas"); tmp.width = cv.width; tmp.height = cv.height;
    const tc = tmp.getContext("2d", { willReadFrequently: true }); tc.drawImage(cv, 0, 0);
    return tc.getImageData(0, 0, cv.width, cv.height).data;
  };
  const render2 = () => { vr.bloom.render(); r.info.reset(); vr.bloom.render(); };
  function readPixelsAfter(fn) { fn(); return readPixels(); }
  const center = { x: W / 2, y: H / 2 }; // lookAt point == the disc center
  const statsMasked = (bgd, fg, cx, cy, half) => {
    const vals = [], rs = [], gs = [], bs = []; let area = 0, nBox = 0;
    let maxChan = 0, clip = 0;
    for (let yy = -half; yy <= half; yy++) for (let xx = -half; xx <= half; xx++) {
      const X = Math.round(cx + xx), Y = Math.round(cy + yy);
      if (X < 0 || Y < 0 || X >= cv.width || Y >= cv.height) continue;
      nBox++;
      const i = (Y * cv.width + X) * 4;
      const dR = Math.abs(fg[i] - bgd[i]), dG = Math.abs(fg[i+1] - bgd[i+1]), dB = Math.abs(fg[i+2] - bgd[i+2]);
      const dL = 0.2126 * dR + 0.7152 * dG + 0.0722 * dB;
      if (dL < 6 && (dR + dG + dB) < 30) continue;
      area++;
      vals.push(0.2126 * fg[i] + 0.7152 * fg[i+1] + 0.0722 * fg[i+2]);
      rs.push(fg[i]); gs.push(fg[i+1]); bs.push(fg[i+2]);
      const mc = Math.max(fg[i], fg[i+1], fg[i+2]);
      if (mc > maxChan) maxChan = mc;
      if (fg[i] === 255 || fg[i+1] === 255 || fg[i+2] === 255) clip++;
    }
    if (!vals.length) return { n: 0 };
    vals.sort((a, b) => a - b);
    const q = (f) => vals[Math.min(vals.length - 1, Math.floor(f * vals.length))];
    const mean = (a) => a.reduce((s2, v) => s2 + v, 0) / a.length;
    const R = mean(rs), G = mean(gs), B = mean(bs);
    const mx = Math.max(R, G, B), mn = Math.min(R, G, B), d = mx - mn;
    let hue = null;
    if (d > 1.0) {
      if (mx === R) hue = 60 * (((G - B) / d) % 6);
      else if (mx === G) hue = 60 * ((B - R) / d + 2);
      else hue = 60 * ((R - G) / d + 4);
      if (hue < 0) hue += 360;
    }
    return { n: vals.length, areaFrac: +(area / nBox).toFixed(3), p50: +q(0.5).toFixed(2), p90: +q(0.9).toFixed(2), rgb: { r: +R.toFixed(1), g: +G.toFixed(1), b: +B.toFixed(1) }, hue: hue === null ? null : +hue.toFixed(1), maxChan, clipFrac: +(clip / area).toFixed(3) };
  };
  const bgData = readPixelsAfter(() => { S.group.visible = false; render2(); });
  const bgStats = (function () {
    const vals = [];
    for (let yy = -40; yy <= 40; yy++) for (let xx = -40; xx <= 40; xx++) {
      const X = Math.round(center.x + xx), Y = Math.round(center.y + yy);
      const i = (Y * cv.width + X) * 4;
      vals.push(0.2126 * bgData[i] + 0.7152 * bgData[i+1] + 0.0722 * bgData[i+2]);
    }
    vals.sort((a, b) => a - b);
    const q = (f) => vals[Math.min(vals.length - 1, Math.floor(f * vals.length))];
    return { p50: +q(0.5).toFixed(2) };
  })();
  const out = { bg: bgStats, disc: {} };
  for (const g of [0.3, 0.45, 0.6, 0.8, 1.0]) {
    S.outer.mat.color.setHex(0xa98aff).multiplyScalar(g);
    S.core.mat.color.setHex(0xa98aff).multiplyScalar(g);
    const fg = readPixelsAfter(() => { S.group.visible = true; render2(); });
    const st = statsMasked(bgData, fg, center.x, center.y, 40);
    st.dlumaVsBg = st.n ? +(st.p50 - bgStats.p50).toFixed(2) : null;
    out.disc["g" + String(g).replace(".", "_")] = st;
  }
  S.group.visible = false;
  return out;
});
const verdict = {};
for (const [k, st] of Object.entries(res.disc)) {
  verdict[k] = {
    visible: st.dlumaVsBg !== null && st.dlumaVsBg >= 40,
    notBlown: st.p90 !== undefined && st.p90 < 245 && (st.clipFrac === 0 || st.clipFrac < 0.05),
    ok: st.dlumaVsBg !== null && st.dlumaVsBg >= 40 && st.p90 < 245 && (st.clipFrac === 0 || st.clipFrac < 0.05),
  };
}
writeFileSync(OUT + "luma_" + tag + ".json", JSON.stringify({ disc: res.disc, bg: res.bg, criteria: "visible iff dlumaVsBg >= 40; not-blown iff p90 < 245 and clipFrac < 0.05", i764Note: "focused single-backdrop gain ladder; full fleet AND-test waived (transient additive hazard, band-0 violet accent family)", consoleErrs }, null, 1));
console.log("console errors:", consoleErrs.length ? consoleErrs.join(" | ") : "0");
console.log("bg p50:", res.bg.p50);
for (const [k, v] of Object.entries(res.disc)) console.log(k, JSON.stringify(v), "->", JSON.stringify(verdict[k]));
await browser.close();
