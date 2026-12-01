// I774 (ST-723, E127 P1): ION BANK headless smoke - dev arm :5173 (?fx=webgl).
// Headless Chrome SwiftShader. User path: setTutorialSeen -> Enter -> PLAYING
// (endless), ship vulnerable for the ONE bank hit; then the probe drives the
// field through the same seams game.js uses (a wave-11 spawn is out of
// headless reach in a short smoke, so the field is driven directly via the
// forceBank test hook - the same geometry spawn() uses, 0 rng draws):
//   A: endless mode + AT REST: ionBankFx.group hidden, opacities 0 (+0 draw calls)
//   B: forceBank(0, 0, 2.4, 7) seam: phase live, |entry| = 30 (chord entry on
//      the r-30 circle), banks 0 -> 1; then re-park entry at ship.x - 10 on the
//      same chord (I715-style parking)
//   C: ionBankSpawn event -> fx live: group.visible true, outer opacity >= 0.3
//      after the 0.4 s fade-in
//   D: draw-call delta +2: rAF frozen, manual info.reset() + bloom.render()
//      with the disc group visible vs hidden (I768 methodology)
//   E: ship inside the disc -> ONE hit: lives -1, slowFactor 0.6, slowUntil > 0,
//      knock AWAY from the bank center (ship.x rises)
//   F: player bullet fired while the ship is inside the disc (>= 1.0 u rim
//      margin, aimed AT the bank center so it dives inward) -> absorbed on the
//      next resolve pass (resolveBulletIonBank runs before resolveBulletRocks);
//      b.absorbed === true, silent, no score
//   G: exit (speed fast-forward -> |pos| > 34) -> phase idle, banks 1,
//      ionBankEnd -> fx fade-out (group hidden), slow seam released (slowUntil 0)
//   H: ship finite + PLAYING
//   I: 0 real console errors
//   J: 0 NaN console mentions
// FIX PASS (post-dbg774b root cause): (1) F fires with sh.aim = 0 - ship.aim is
//   a scalar NUMBER (radians); the first pass set a bare {x:1,y:0} object, which
//   poisoned Math.cos() in fireWeapon (bullet vel -> NaN) and, in headless where
//   heldViewAz is null, the chase-thrust basis in main.js (thrust -> NaN ->
//   ship.pos/vel -> NaN, reading as null in JSON probes). Core is correct; the
//   probe was the only writer. (2) After D (which ends with the group hidden)
//   the group is restored visible: the sim is still live, so the onEnd
//   fade-out path runs for G.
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
await p.goto(BASE + "/?fx=webgl&nocache=smoke774", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x !== undefined ? "  [" + x + "]" : "")); };
const ev = (fn, arg) => p.evaluate(fn, arg);

// ---- A: endless + at rest
const a = await ev(() => { const vr = window.__vr; const fx = vr.ionBankFx; return { mode: vr.world.mode, visible: fx.group.visible, oOp: fx.outer.mat.opacity, cOp: fx.core.mat.opacity }; });
check("A: endless mode + AT REST (group hidden, opacities 0)", a.mode === "endless" && a.visible === false && a.oOp === 0 && a.cOp === 0, JSON.stringify(a));

// ---- B: forceBank seam (0 rng draws) + re-park 10 u out on the chord
const b = await ev(() => { const vr = window.__vr; const w = vr.world; const f = w.ionBank; const before = f.banks; f.forceBank(0, 0, 2.4, 7); const entryR = Math.hypot(f.entry.x, f.entry.y); f.entry = { x: w.ship.pos.x - 10, y: w.ship.pos.y }; f.pos = { x: f.entry.x, y: f.entry.y }; f.age = 0; f.crossAge = 10 / 2.4; return { phase: f.phase, entryR: +entryR.toFixed(2), banksDelta: f.banks - before, shipX: +w.ship.pos.x.toFixed(2), lives: w.lives }; });
check("B: forceBank seam (phase live, |entry| = 30, banks +1)", b.phase === "live" && b.entryR === 30 && b.banksDelta === 1, JSON.stringify(b));
const shipX0 = b.shipX; const lives0 = b.lives;
const tForce = Date.now();

// ---- C: spawn event -> fx live after fade-in
let cOk = false; let cX = null;
{ const t0 = Date.now(); while (Date.now() - t0 < 6000) { cX = await ev(() => { const fx = window.__vr.ionBankFx; return { visible: fx.group.visible, oOp: +fx.outer.mat.opacity.toFixed(2) }; }); if (cX.visible && cX.oOp >= 0.3) { cOk = true; break; } await p.waitForTimeout(100); } }
check("C: ionBankSpawn -> fx live (group visible, outer opacity >= 0.3)", cOk, JSON.stringify(cX));

// ---- D: draw-call delta +2 (I768 methodology: frozen loop, manual render)
const d = await ev(() => { const vr = window.__vr; const r = vr.renderer; const fx = vr.ionBankFx; if (!window.__origRAF) window.__origRAF = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; const measure = (vis) => { fx.group.visible = vis; r.info.reset(); vr.bloom.render(); return r.info.render.calls; }; const L = measure(true); const H = measure(false); window.requestAnimationFrame = window.__origRAF; fx.group.visible = true; return { live: L, hidden: H, delta: L - H }; });
check("D: draw-call delta +2 live / 0 at rest", d.delta === 2, JSON.stringify(d));

// ---- E: ONE hit (lives -1, slow 0.6, knock away +x)
let eX = null; let eOk = false;
{ const t0 = Date.now(); while (Date.now() - t0 < 12000) { eX = await ev(() => { const w = window.__vr.world; const sh = w.ship; return { lives: w.lives, slowFactor: sh.slowFactor, slowUntil: +sh.slowUntil.toFixed(2), shipX: +sh.pos.x.toFixed(2) }; }); if (eX.lives === lives0 - 1 && eX.slowFactor === 0.6 && eX.slowUntil > 0 && eX.shipX > shipX0 + 0.3) { eOk = true; break; } await p.waitForTimeout(100); } }
check("E: ONE hit (lives -1, slowFactor 0.6, slowUntil > 0, knock away +x)", eOk, JSON.stringify(eX));
await ev(() => { const w = window.__vr.world; w.ship.invuln = 60; }); // protect for the rest of the smoke

// ---- F: bullet fired while inside the disc -> absorbed (sh.aim = 0: scalar rad, nose +x)
let fX = null; let fOk = false;
{ const t0 = Date.now(); while (Date.now() - t0 < 20000) { const elapsed = Date.now() - tForce; if (elapsed >= 3000) { fX = await ev(() => { const vr = window.__vr; const w = vr.world; const f = w.ionBank; const sh = w.ship; if (f.phase !== "live") return { wait: "not live", phase: f.phase }; const rim = f.r - Math.hypot(sh.pos.x - f.pos.x, sh.pos.y - f.pos.y); if (rim < 1.0) return { wait: "ship near rim", rim: +rim.toFixed(2), ship: [ +sh.pos.x.toFixed(2), +sh.pos.y.toFixed(2) ] }; sh.aim = Math.atan2(f.pos.y - sh.pos.y, f.pos.x - sh.pos.x); w.fireWeapon(); const bs = w.weapons.bullets; if (!bs.length) return { wait: "fire cooldown" }; const ref = bs[bs.length - 1]; window.__smoke774Bullet = ref; return { fired: true, pos: [ +ref.pos.x.toFixed(2), +ref.pos.y.toFixed(2) ] }; }); if (fX && fX.fired) { const t1 = Date.now(); while (Date.now() - t1 < 3000) { const ab = await ev(() => { const b = window.__smoke774Bullet; return b ? { dead: b.dead, absorbed: b.absorbed } : null; }); if (ab && ab.absorbed === true) { fOk = true; fX = { fired: true, absorbed: true }; break; } await p.waitForTimeout(50); } break; } await p.waitForTimeout(200); } }
}
check("F: player bullet in the disc -> absorbed (silent)", fOk, JSON.stringify(fX));

// ---- G: exit -> idle + fx fade-out + slow released
await ev(() => { const f = window.__vr.world.ionBank; if (f.phase === "live") f.speed = 80; }); // fast-forward |pos| > 34
let gX = null; let gOk = false;
{ const t0 = Date.now(); while (Date.now() - t0 < 8000) { gX = await ev(() => { const vr = window.__vr; const w = vr.world; const fx = vr.ionBankFx; return { phase: w.ionBank.phase, banks: w.ionBank.banks, fxVisible: fx.group.visible, oOp: +fx.outer.mat.opacity.toFixed(2), slowUntil: +w.ship.slowUntil.toFixed(2) }; }); if (gX.phase === "idle" && gX.banks === 1 && gX.fxVisible === false && gX.oOp === 0 && gX.slowUntil === 0) { gOk = true; break; } await p.waitForTimeout(100); } }
check("G: exit -> phase idle, banks 1, fx faded out, slow released", gOk, JSON.stringify(gX));

// ---- H: final sanity
const h = await ev(() => { const vr = window.__vr; const sp = vr.world.ship.pos; return { state: vr.world.game.state, spx: sp.x, spy: sp.y }; });
check("H: ship pos finite + PLAYING", isFinite(h.spx) && isFinite(h.spy) && h.state === "PLAYING", JSON.stringify(h));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("I: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("J: 0 NaN console mentions", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
console.log(fail === 0 ? "SMOKE774 PASS" : "SMOKE774 FAIL");
process.exit(fail === 0 ? 0 : 1);
