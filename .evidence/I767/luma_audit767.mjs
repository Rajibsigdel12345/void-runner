// I767 (ST-719, E125 P1): in-game rendered-luma + hue audit for the Crystal Waygate (band 0).
// Method = I758 (planet) / I763 (turbine) harness: full in-game target set (21 targets) x
// sky/floor under the band-0 "Nebula Drift" theme, then the waygate at 5 candidate gains
// (the renderer multiplies partColors by renderLumaGain; emissive is gain-independent).
// E57 rule-1 AND test: collision iff dluma <= 10 AND dhue <= 40.
// The 41-GLB disk fleet note: the luma target set is the IN-GAME set (campaign bosses
// archon/brood/wraith have no endless render handle; garnish/powerups are never luma
// targets in the I754/I758/I763 frozen methodology).
// Usage: node .evidence/I767/luma_audit767.mjs <tag>   -> writes luma_<tag>.json
import { chromium } from "playwright-core";
import { writeFileSync, mkdirSync } from "node:fs";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const OUT = "E:/Game/.evidence/I767/";
mkdirSync(OUT, { recursive: true });
const BASE = "http://localhost:5173";
const tag = process.argv[2] || "run";
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const p = await ctx.newPage();
const consoleErrs = [];
p.on("console", (m) => { if (m.type() === "error") consoleErrs.push(m.text()); });
p.on("pageerror", (e) => consoleErrs.push(String(e)));
await p.goto(BASE + "/?nocache=i767" + tag, { waitUntil: "load" });
await p.waitForFunction(() => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; return ["rockL","rockM","rockS","ship","drone","stinger","flyer","hunter","gunship","sentry","wasp","warden","phantom","hauler","bulwark","boss","sweeper","beacon","wreck","station","planet","turbine","waygate"].every((k) => { const e = vr.assetLoader.get(k); return e && e.ready; }) && vr.stationRenders && vr.stationRenders.state().ready && vr.planetRenders && vr.planetRenders.state().ready && vr.turbineRenders && vr.turbineRenders.state().ready && vr.waygateRenders && vr.waygateRenders.state().ready; }, undefined, { timeout: 120000 });
for (let i = 0; i < 6; i++) { const cur = await p.evaluate(() => window.__vr.liveSettings().fx); if (cur === "high") break; await p.keyboard.press("f"); await p.waitForTimeout(120); }
const res = await p.evaluate(async () => {
  const vr = window.__vr;
  const T = await import("/vendor/three.module.js");
  const W = 1280, H = 720;
  // band-3 "The Updraft" identity theme (I762 CONFIG.bands[3].palette); restored at the end.
  vr.applyTheme({ sky: 0x070a14, stars: 0xcfe0ff, floor: 0x2a2438, grid: 0x1a1830, accent: 0x8a7dff, opacity: 0 }); // band-0 "Nebula Drift" identity theme (CONFIG.arenaBands band 0); restored at the end.
  for (const arr of [vr.rockRenders && vr.rockRenders.pool, vr.bullets && vr.bullets.pool, vr.enemyBulletRenders && vr.enemyBulletRenders.pool, vr.powerupRenders && vr.powerupRenders.pool]) if (Array.isArray(arr)) arr.forEach((m) => { if (m && m.visible !== undefined) m.visible = false; });
  if (vr.shockwaves && Array.isArray(vr.shockwaves.rings)) vr.shockwaves.rings.forEach((r) => { if (r && r.mesh) r.mesh.visible = false; });
  for (const k2 of ["shipGroup","reticle","shieldRing","vortexFx","engineTrail"]) { const o = vr[k2]; const m = o && (o.group || o.ring || o); if (m && m.visible !== undefined) m.visible = false; }
  if (vr.particles) vr.particles.sync(0);
  const POOLS = [vr.mineRenders, vr.droneRenders, vr.stingerRenders, vr.flyerRenders, vr.hunterRenders, vr.gunshipRenders, vr.sentryRenders, vr.waspRenders, vr.podRenders, vr.phantomRenders, vr.haulerRenders, vr.bulwarkRenders, vr.sweeperRenders, vr.beaconRenders, vr.batterRenders, vr.aegisRenders, vr.pulseRenders, vr.wreckRenders, vr.stationRenders, vr.planetRenders, vr.turbineRenders, vr.waygateRenders];
  for (const rr of POOLS) if (rr && rr.pool) rr.pool.forEach((m) => { m.visible = false; });
  if (vr.wardenMesh) vr.wardenMesh.mesh.visible = false;
  if (vr.bossMesh) vr.bossMesh.mesh.visible = false;
  vr.world.pulses.spawn();
  const q715 = vr.world.pulses.pulses[0];
  q715.state = "telegraph"; q715.t = 1.2; q715.age = 5;
  vr.pulseRenders.sync(vr.world.pulses, 0, false);
  window.requestAnimationFrame = () => 0;
  const scene = vr.arenaFloor.parent;
  const cam = vr.camera; const r = vr.renderer;
  r.setPixelRatio(1); r.setSize(W, H); vr.bloom.resize(W, H);
  const cv = r.domElement;
  const readPixels = () => {
    const tmp = document.createElement("canvas"); tmp.width = cv.width; tmp.height = cv.height;
    const tc = tmp.getContext("2d", { willReadFrequently: true }); tc.drawImage(cv, 0, 0);
    return tc.getImageData(0, 0, cv.width, cv.height).data;
  };
  const render2 = () => { vr.bloom.render(); r.info.reset(); vr.bloom.render(); };
  const mvp = new T.Matrix4(); const ndc = new T.Vector3();
  const toPix = (v) => { ndc.copy(v).applyMatrix4(mvp); if (ndc.z > 1 || ndc.z < -1) return null; return [(ndc.x + 1) / 2 * W, (1 - ndc.y) / 2 * H]; };
  const backdrops = { sky: { pos: [0, 2.0, 2] }, floor: { pos: [0, 7.5, -2] } };
  const frame = (y, bdName) => {
    const bd = backdrops[bdName];
    const center = new T.Vector3(0, y, -10);
    cam.position.set(bd.pos[0], bd.pos[1], bd.pos[2]);
    cam.up.set(0, 1, 0); cam.lookAt(center.x, center.y + (bdName === "floor" ? -0.3 : 0.2), center.z);
    cam.fov = 60; cam.near = 0.05; cam.far = 400; cam.aspect = W / H;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    mvp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    render2();
    return readPixels();
  };
  const statsMasked = (bg, fg, cx, cy, half) => {
    const vals = [], rs = [], gs = [], bs = [];
    let area = 0;
    for (let yy = -half; yy <= half; yy++) for (let xx = -half; xx <= half; xx++) {
      const X = Math.round(cx + xx), Y = Math.round(cy + yy);
      if (X < 0 || Y < 0 || X >= cv.width || Y >= cv.height) continue;
      const i = (Y * cv.width + X) * 4;
      const dR = Math.abs(fg[i] - bg[i]), dG = Math.abs(fg[i+1] - bg[i+1]), dB = Math.abs(fg[i+2] - bg[i+2]);
      const dL = 0.2126 * dR + 0.7152 * dG + 0.0722 * dB;
      if (dL < 6 && (dR + dG + dB) < 30) continue;
      area++;
      vals.push(0.2126 * fg[i] + 0.7152 * fg[i+1] + 0.0722 * fg[i+2]);
      rs.push(fg[i]); gs.push(fg[i+1]); bs.push(fg[i+2]);
    }
    if (!vals.length) return { n: 0 };
    vals.sort((a, b) => a - b);
    const q = (f) => vals[Math.min(vals.length - 1, Math.floor(f * vals.length))];
    const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
    const R = mean(rs), G = mean(gs), B = mean(bs);
    const mx = Math.max(R, G, B), mn = Math.min(R, G, B), d = mx - mn;
    let hue = null;
    if (d > 1.0) {
      if (mx === R) hue = 60 * (((G - B) / d) % 6);
      else if (mx === G) hue = 60 * ((B - R) / d + 2);
      else hue = 60 * ((R - G) / d + 4);
      if (hue < 0) hue += 360;
    }
    return { n: vals.length, areaFrac: +(area / ((half * 2 + 1) ** 2)).toFixed(3), p50: +q(0.5).toFixed(2), p90: +q(0.9).toFixed(2), rgb: { r: +R.toFixed(1), g: +G.toFixed(1), b: +B.toFixed(1) }, hue: hue === null ? null : +hue.toFixed(1) };
  };
  const auditShot = (setVisible, y, worldR, bdName) => {
    setVisible(false); const bg = frame(y, bdName);
    setVisible(true);
    const center = new T.Vector3(0, y, -10);
    const cpx = toPix(center);
    const sideP = toPix(new T.Vector3(center.x + worldR, center.y, center.z));
    const Rpx = Math.hypot(sideP[0] - cpx[0], sideP[1] - cpx[1]);
    const fg = frame(y, bdName);
    const half = Math.max(30, Math.round(Rpx * 1.6));
    let fullDiff = 0;
    for (let yy = 0; yy < cv.height; yy += 2) for (let xx = 0; xx < cv.width; xx += 2) {
      const i = (yy * cv.width + xx) * 4;
      if (Math.abs(fg[i]-bg[i]) > 6 || Math.abs(fg[i+1]-bg[i+1]) > 6 || Math.abs(fg[i+2]-bg[i+2]) > 6) fullDiff++;
    }
    return Object.assign(statsMasked(bg, fg, cpx[0], cpx[1], half), { fullDiff, cpx: [+cpx[0].toFixed(1), +cpx[1].toFixed(1)], Rpx: +Rpx.toFixed(1), half });
  };
  const hideAllTargets = () => {
    for (const rr of POOLS) if (rr && rr.pool) rr.pool.forEach((m) => { m.visible = false; });
    if (vr.wardenMesh) vr.wardenMesh.mesh.visible = false;
    if (vr.bossMesh) vr.bossMesh.mesh.visible = false;
    if (vr.shipGroup) vr.shipGroup.visible = false;
  };
  const out = { fleet: {} };
  const TARGETS = [
    { name: "drone",   pool: "droneRenders",   y: 0.6, worldR: 1.5 },
    { name: "stinger", pool: "stingerRenders", y: 0.6, worldR: 2.0 },
    { name: "flyer",   pool: "flyerRenders",   y: 0.8, worldR: 1.75 },
    { name: "hunter",  pool: "hunterRenders",  y: 0.6, worldR: 1.9 },
    { name: "warden",  mesh: "wardenMesh",     y: 0.8, worldR: 3.2 },
    { name: "sentry",  pool: "sentryRenders",  y: 0.6, worldR: 2.1 },
    { name: "wasp",    pool: "waspRenders",    y: 0.6, worldR: 1.7 },
    { name: "phantom", pool: "phantomRenders", y: 0.6, worldR: 0.8 },
    { name: "hauler",  pool: "haulerRenders",  y: 0.6, worldR: 1.1 },
    { name: "bulwark", pool: "bulwarkRenders", y: 0.6, worldR: 1.2 },
    { name: "gunship", pool: "gunshipRenders", y: 0.9, worldR: 2.9 },
    { name: "boss",    mesh: "bossMesh",       y: 1.0, worldR: 5.0 },
    { name: "ship",    grp: "shipGroup",       y: 0.8, worldR: 2.6 },
    { name: "sweeper", pool: "sweeperRenders", y: 0.5, worldR: 2.0 },
    { name: "beacon",  pool: "beaconRenders",  y: 0.0, worldR: 2.8 },
    { name: "batter",  pool: "batterRenders",  y: 0.5, worldR: 1.4 },
    { name: "aegis",   pool: "aegisRenders",   y: 0.5, worldR: 1.1 },
    { name: "pulse",   pool: "pulseRenders",   y: 0.5, worldR: 1.0 },
    { name: "wreck",   pool: "wreckRenders",   y: 0.4, worldR: 3.5 },
    { name: "station", pool: "stationRenders", y: 2.0, worldR: 4.0 },
    { name: "planet",  pool: "planetRenders",  y: 3.0, worldR: 9.3 },
  ];
  for (const t of TARGETS) {
    const obj = t.pool ? (vr[t.pool].pool ? vr[t.pool].pool[0] : vr[t.pool].group) : (t.mesh ? vr[t.mesh].mesh : (t.grp ? vr[t.grp] : null));
    if (!obj) { out.fleet[t.name] = { error: "no object" }; continue; }
    obj.position.set(0, t.y, -10);
    obj.rotation.set(0, 0, 0);
    if (t.name === "phantom") obj.traverse((o) => { if (o.isMesh && o.material) o.material.opacity = 1; });
    if (t.name === "station" || t.name === "planet") obj.traverse((o) => { o.visible = true; });
    for (const bdName of ["sky", "floor"]) {
      hideAllTargets();
      out.fleet[t.name] = out.fleet[t.name] || {};
      out.fleet[t.name][bdName] = auditShot((v) => { obj.visible = v; }, t.y, t.worldR, bdName);
    }
  }
  // ---- I767 WAYGATE sweep: partColors * gain (waygateMesh.js renderer; emissive is
  // gain-independent: 0x0a0f14 int 0.22 on all three parts). The GLB bakes root scale 3
  // -> world height ~10 u (ring top 1.65 + beam top 9.0 + crystal top 9.8); center ~5 u.
  const PC = { Frame: 0x3a3450, Crystal: 0x8a7dff, Beam: 0xc9c2ff };
  const WR = vr.waygateRenders; const WG = WR.group;
  const MODEL_CY = 5.0, WORLD_R = 8;
  out.waygate = { modelCY: MODEL_CY, worldR: WORLD_R, gains: {} };
  for (const g of [0.5, 0.6, 0.7, 0.8, 0.9]) {
    for (const p of Object.keys(PC)) WR.mats[p].color.setHex(PC[p]).multiplyScalar(g);
    const entry = {};
    for (const bdName of ['sky', 'floor']) {
      const y = bdName === 'floor' ? 7.5 : 0.0;
      WG.position.set(0, y - MODEL_CY, -10);
      entry[bdName] = auditShot((v) => { WG.visible = v; }, y, WORLD_R, bdName);
    }
    out.waygate.gains[g] = entry;
  }
  WG.visible = false; WG.position.set(100, 6, 0);
  // restore scenery to home + identity theme
  const PSR = vr.planetRenders.group; PSR.position.set(120, 2, 0); PSR.scale.setScalar(1); PSR.visible = false;
  const SSR = vr.stationRenders.group; SSR.position.set(40, -8.5, 0); // ST-706 config home (radius 40, y -8.5, z 0) SSR.scale.setScalar(1); SSR.visible = false;
  const WGR = vr.waygateRenders.group; WGR.position.set(100, 6, 0); WGR.scale.setScalar(1); WGR.visible = false;
  hideAllTargets();
  vr.applyTheme(null);
  return out;
});
writeFileSync(OUT + "luma_" + tag + ".json", JSON.stringify(res, null, 1));
console.log("consoleErrors:", consoleErrs.length, consoleErrs.slice(0, 5));
await browser.close();
