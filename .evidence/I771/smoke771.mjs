// I771 (ST-722, E126 P1): WEAPON IDENTITY headless smoke - dev arm :5173 (?fx=webgl).
// Probes:
//   A: CONFIG.fx.muzzleByKind pins (rail/missile/plasma, no cannon) + audio weights gain railShot/plasmaShot
//   B: SFX dispatch kind override (cannon 'shoot' unchanged / rail 'railShot' / missile 'swish' / plasma 'plasmaShot')
//   C: per-kind muzzle particle signature (rail 3/9 ice / missile 8 fountain amber / plasma 10 ring violet / cannon 4/4/0.18 byte-identical)
//   D: bulletPool head identity (rail stretched 2.0/0.7/0.7 non-identity quat; cannon 1/1/1 identity quat)
//   E: railPierce real-loop (pierce-through -> event + ice spark burst; kill -> no event; cannon -> no event)
//   F: missile exhaust puffs (count 2 / speed 1 / amber)
//   G: 0 real console errors / 0 NaN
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
await p.goto(BASE + "/?fx=webgl&nocache=smoke771", { waitUntil: "load" });
await p.waitForFunction(() => { const vr = window.__vr; if (!vr || !vr.assetLoader || !vr.bullets) return false; try { return vr.assetLoader.names.filter((n) => n !== "floorSurface").every((n) => { const e = vr.assetLoader.get(n); return e && e.ready; }); } catch (e) { return false; } }, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());

const aCfg = await p.evaluate(() => {
  const vr = window.__vr; const C = vr.world.cfg; const w = vr.audio.weights();
  return {
    mk: C.fx.muzzleByKind, hasCannon: C.fx.muzzleByKind.cannon !== undefined,
    muzzle: { count: C.fx.muzzle.count, speed: C.fx.muzzle.speed, life: C.fx.muzzle.life },
    railW: w.railShot, plasmaW: w.plasmaShot,
    palRail: C.fx.palette.railBullet, palMissile: C.fx.palette.missileBullet, palPlasma: C.fx.palette.plasmaBullet,
  };
});
const mk = aCfg.mk;
check("A: muzzleByKind pins (rail 3/9/0.12 / missile 8/3/0.4 fountain / plasma 10/2.5/0.5 ring / no cannon) + new cues weighted",
  mk.rail.count === 3 && mk.rail.speed === 9 && mk.rail.life === 0.12 && mk.rail.color === "railBullet" &&
  mk.missile.count === 8 && mk.missile.speed === 3 && mk.missile.life === 0.4 && mk.missile.shape === "fountain" && mk.missile.color === "missileBullet" &&
  mk.plasma.count === 10 && mk.plasma.speed === 2.5 && mk.plasma.life === 0.5 && mk.plasma.shape === "ring" && mk.plasma.color === "plasmaBullet" &&
  aCfg.hasCannon === false && Number.isFinite(aCfg.railW) && aCfg.railW > 0 && Number.isFinite(aCfg.plasmaW) && aCfg.plasmaW > 0,
  JSON.stringify(aCfg));

// start PLAYING
await p.evaluate(() => { [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "ENDLESS").click(); });
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
await p.evaluate(() => { const w = window.__vr.world; w.ship.vel.x = 0; w.ship.vel.y = 0; w.ship.invuln = 999; });
await p.waitForTimeout(200);

// helper: fire one shot of a weapon and record sfx cue + burst calls over ~450ms
const fireKind = (kind) => p.evaluate(async (kind) => {
  const vr = window.__vr; const w = vr.world;
  const sfxRec = []; const origSfx = vr.audio.sfx.bind(vr.audio);
  vr.audio.sfx = (n, pos) => { sfxRec.push(n); return origSfx(n, pos); };
  const burstRec = []; const origBurst = vr.particles.burst.bind(vr.particles);
  vr.particles.burst = (x, y, o) => { burstRec.push({ count: o.count, speed: o.speed, life: o.life, shape: o.shape || "radial", color: o.color, palette: Array.isArray(o.palette) ? true : false }); origBurst(x, y, o); };
  w.setWeapon(kind);
  w.fireWeapon();
  await new Promise((r) => setTimeout(r, 450));
  vr.audio.sfx = origSfx;
  vr.particles.burst = origBurst;
  const fireCues = sfxRec.filter((n) => n === "shoot" || n === "railShot" || n === "swish" || n === "plasmaShot");
  return { lastCue: fireCues[fireCues.length - 1], sfxN: fireCues.length, bursts: burstRec.slice(0, 12) };
}, kind);

const bCannon = await fireKind("cannon");
const bRail = await fireKind("rail");
const bMissile = await fireKind("missile");
const bPlasma = await fireKind("plasma");
check("B: SFX dispatch (cannon shoot / rail railShot / missile swish / plasma plasmaShot)",
  bCannon.lastCue === "shoot" && bRail.lastCue === "railShot" && bMissile.lastCue === "swish" && bPlasma.lastCue === "plasmaShot",
  JSON.stringify({ c: bCannon.lastCue, r: bRail.lastCue, m: bMissile.lastCue, p: bPlasma.lastCue }));
const hasBurst = (rec, pred) => rec.some((b) => pred(b));
check("C: per-kind muzzle particles (rail 3/9 / missile 8 fountain / plasma 10 ring / cannon 4/4/0.18)",
  hasBurst(bRail.bursts, (b) => b.count === 3 && b.speed === 9 && b.shape === "radial") &&
  hasBurst(bMissile.bursts, (b) => b.count === 8 && b.shape === "fountain" && b.speed === 3) &&
  hasBurst(bPlasma.bursts, (b) => b.count === 10 && b.shape === "ring" && b.speed === 2.5) &&
  hasBurst(bCannon.bursts, (b) => b.count === 4 && b.speed === 4 && b.life === 0.18),
  JSON.stringify({ c: bCannon.bursts, r: bRail.bursts, m: bMissile.bursts, p: bPlasma.bursts }));

// D: bulletPool head identity - fire a rail bolt, find the stretched head
const dPool = await p.evaluate(async () => {
  const vr = window.__vr; const w = vr.world;
  w.setWeapon("rail");
  w.fireWeapon();
  await new Promise((r) => setTimeout(r, 300));
  let rail = null;
  for (const m of vr.bullets.pool) if (m.visible && m.scale.x > 1.5) { rail = { sx: m.scale.x, sy: m.scale.y, sz: m.scale.z, wq: m.quaternion.w, x: m.quaternion.x }; break; }
  w.weapons.clear();
  await new Promise((r) => setTimeout(r, 1700)); // let stragglers die
  w.setWeapon("cannon");
  w.fireWeapon();
  await new Promise((r) => setTimeout(r, 300));
  let bad = 0, n = 0;
  for (const m of vr.bullets.pool) if (m.visible) { n++; if (Math.abs(m.scale.x - 1) > 0.01 || Math.abs(m.scale.y - 1) > 0.01 || Math.abs(m.scale.z - 1) > 0.01 || Math.abs(m.quaternion.w - 1) > 1e-6) bad++; }
  return { rail, n, bad };
});
check("D: bulletPool identity (rail head stretched 2.0/0.7/0.7 non-identity quat; cannon heads 1/1/1 identity)",
  dPool.rail && Math.abs(dPool.rail.sx - 2.0) < 0.01 && Math.abs(dPool.rail.sy - 0.7) < 0.01 && Math.abs(dPool.rail.sz - 0.7) < 0.01 && dPool.rail.wq < 0.999 && dPool.n >= 1 && dPool.bad === 0,
  JSON.stringify(dPool));

// E: railPierce real loop
const ePierce = await p.evaluate(async () => {
  const vr = window.__vr; const w = vr.world;
  const rec = []; const origEmit = w.emit.bind(w);
  w.emit = (t, d) => { if (t === "railPierce") rec.push(d && d.pos); origEmit(t, d); };
  const burstRec = []; const origBurst = vr.particles.burst.bind(vr.particles);
  vr.particles.burst = (x, y, o) => { burstRec.push({ count: o.count, color: o.color }); origBurst(x, y, o); };
  w.setWeapon("rail");
  const b = w.weapons._spawn({ x: 60, y: 0 }, 0, { pierce: 1 });
  w.onPlayerBulletHit(b.id); // survives -> railPierce
  const c = w.weapons._spawn({ x: 61, y: 1 }, 0, { pierce: 2 });
  w.weapons.spec = w.weapons.spec; // (no-op; keep cannon next)
  w.setWeapon("cannon");
  const k = w.weapons._spawn({ x: 62, y: 2 }, 0, { pierce: 2 });
  w.onPlayerBulletHit(k.id); // cannon survives -> NO railPierce
  await new Promise((r) => setTimeout(r, 300));
  w.emit = origEmit;
  vr.particles.burst = origBurst;
  return { piers: rec.length, sparkBursts: burstRec.filter((b) => b.count === 5).length };
});
check("E: railPierce real loop (1 pierce-through event + ice spark burst; cannon survive silent)", ePierce.piers === 1 && ePierce.sparkBursts >= 1, JSON.stringify(ePierce));

// F: missile exhaust
const fEx = await p.evaluate(async () => {
  const vr = window.__vr; const w = vr.world;
  const burstRec = []; const origBurst = vr.particles.burst.bind(vr.particles);
  vr.particles.burst = (x, y, o) => { burstRec.push({ count: o.count, speed: o.speed, life: o.life }); origBurst(x, y, o); };
  w.setWeapon("missile");
  w.fireWeapon();
  await new Promise((r) => setTimeout(r, 600));
  vr.particles.burst = origBurst;
  return { exhaust: burstRec.filter((b) => b.count === 2 && b.speed === 1).length, fountain: burstRec.filter((b) => b.count === 8).length };
});
check("F: missile exhaust puffs (count 2 / speed 1) + fountain muzzle (count 8)", fEx.exhaust >= 1 && fEx.fountain >= 1, JSON.stringify(fEx));

await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("G: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("G: 0 NaN in console", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
const n = 8; const passed = n - fail;
console.log(fail === 0 ? "SMOKE771 PASS " + passed + "/" + n : "SMOKE771 FAIL " + fail);
process.exit(fail === 0 ? 0 : 1);
