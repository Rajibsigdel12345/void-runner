// I744 (ST-696, E120 P3): PLASMA LAUNCHER headless smoke - dist arm :4202 (?fx=webgl).
// Headless Chrome SwiftShader. User path: pickWeapon(plasma) -> Enter -> PLAYING,
// ship invulnerable (render/wiring smoke, not a combat run). Probes:
//   A: __vr.pickWeapon('plasma') persists + weaponChoice() === 'plasma'
//   B: after Enter, world.weaponKey === 'plasma' (startRun wired the loadout)
//   C: forced fireWeapon() emits a plasma orb (kind/dmg/blastRadius/speed)
//   E: bulletPool applied the plasma head + trail (0x9d7bff, scale 1.9 / trail 1.5)
//   D: a life-expired plasma orb detonates: in-radius rock killed, out-radius rock
//      untouched, 'plasmaBlast' event with radius 3 rides the drain
//   F: 0 real console errors + 0 NaN + ship pos finite
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = "http://localhost:4202";
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x ? "  [" + x + "]" : "")); };
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const E = [];
const p = await cctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
await p.goto(BASE + "/?fx=webgl&nocache=smoke744", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
check("A: pickWeapon('plasma') + weaponChoice() === plasma", await p.evaluate(() => { window.__vr.pickWeapon("plasma"); return window.__vr.weaponChoice() === "plasma"; }));
check("A: storage persisted weapon plasma", await p.evaluate(() => (window.__vr.storage.getSettings().weapon || "cannon") === "plasma"));
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
check("B: world.weaponKey === plasma after startRun", await p.evaluate(() => { if (window.__vr.tutorialActive()) window.__vr.dismissTutorial(); window.__vr.world.ship.isInvulnerable = true; return window.__vr.world.weaponKey === "plasma"; }));
const c = await p.evaluate(() => {
  const w = window.__vr.world;
  w.ship.aim = 0;
  w.fireWeapon();
  const b = w.weapons.bullets[w.weapons.bullets.length - 1];
  return b ? { kind: b.kind, dmg: b.dmg, blastRadius: b.blastRadius, vx: b.vel.x } : null;
});
check("C: forced shot is a plasma orb (dmg 1, blastRadius 3, speed 25)", !!(c && c.kind === "plasma" && c.dmg === 1 && c.blastRadius === 3 && Math.abs(c.vx - 25) < 1e-9), JSON.stringify(c));
let e = null;
{
  const tE = Date.now();
  while (Date.now() - tE < 1200 && !e) { // the orb from C is in flight (life 1.5 s) - poll fast
    e = await p.evaluate(() => {
      const bp = window.__vr.bullets;
      const m = bp.pool[0]; const t = bp.trails[0];
      return m && m.visible
        ? { head: m.material.color.getHex(), headScale: +m.scale.x.toFixed(2), trailScale: +t.scale.x.toFixed(2), trailHex: t.material.color.getHex() }
        : null;
    });
    if (!e) await p.waitForTimeout(40);
  }
}
check("E: plasma head 0x9d7bff + scale 1.9", !!(e && e.head === 0x9d7bff && Math.abs(e.headScale - 1.9) < 0.01), JSON.stringify(e));
check("E: plasma trail scale 1.5 + violet tint", !!(e && Math.abs(e.trailScale - 1.5) < 0.01 && e.trailHex === 0x9d7bff), JSON.stringify(e));
const d = await p.evaluate(() => {
  const w = window.__vr.world;
  window.__vrPB = [];
  const orig = w.drainEvents.bind(w);
  w.drainEvents = function () { const evs = orig(); for (const ev of evs) if (ev.type === "plasmaBlast") window.__vrPB.push(ev.data); return evs; };
  w.weapons.clear();
  const sp = w.ship.pos;
  for (const x of w.field.rocks) x.dead = true; // isolate: only the two probe rocks
  w.field.compact();
  const rIn = w.field.spawn("S", 1, { x: sp.x + 10, y: sp.y + 2 }); // dist 2.83 < 3 + 0.7
  rIn.vel.x = 0; rIn.vel.y = 0;
  const rOut = w.field.spawn("S", 1, { x: sp.x + 18, y: sp.y });    // dist 10 > 3 + 0.7
  rOut.vel.x = 0; rOut.vel.y = 0;
  // stationary short-life orb: no direct hit (no overlap), detonates on life expiry
  w.weapons.bullets.push({ id: 900, pos: { x: sp.x + 8, y: sp.y }, vel: { x: 0, y: 0 }, life: 0.5, radius: 0.34, dmg: 1, pierce: 0, kind: "plasma", blastRadius: 3, dead: false });
  return { in: rIn.id, out: rOut.id };
});
let inGone = false, outAlive = false, pb = null;
const t0 = Date.now();
while (Date.now() - t0 < 8000 && !inGone) {
  const s = await p.evaluate((ids) => { const w = window.__vr.world; const pb0 = (window.__vrPB || [])[0] || null; return { inGone: !w.field.rocks.some((r) => r.id === ids.in && !r.dead), outAlive: !!w.field.rocks.some((r) => r.id === ids.out && !r.dead), pb: pb0 }; }, { in: d.in, out: d.out });
  inGone = s.inGone; outAlive = s.outAlive; pb = s.pb;
  if (!inGone) await p.waitForTimeout(150);
}
check("D: blast killed the in-radius S rock", inGone);
check("D: out-radius rock untouched", outAlive);
check("D: 'plasmaBlast' event rode the drain with radius 3", !!(pb && Math.abs(pb.radius - 3) < 1e-9), JSON.stringify(pb));
const fin = await p.evaluate(() => { const sp = window.__vr.world.ship.pos; return { state: window.__vr.world.game.state, spx: sp.x, spy: sp.y }; });
check("F: ship pos finite + PLAYING", isFinite(fin.spx) && isFinite(fin.spy) && fin.state === "PLAYING", JSON.stringify(fin));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("F: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("F: 0 NaN console mentions", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
console.log(fail === 0 ? "SMOKE744 PASS" : "SMOKE744 FAIL");
process.exit(fail === 0 ? 0 : 1);
