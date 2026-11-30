// I743 (ST-695, E120 P2): HOMING MISSILES headless smoke - dist arm :4201 (?fx=webgl).
// Headless Chrome SwiftShader. User path: pickWeapon(missile) -> Enter -> PLAYING,
// ship invulnerable (render/wiring smoke, not a combat run). Probes:
//   A: __vr.pickWeapon('missile') persists + weaponChoice() === 'missile'
//   B: after Enter, world.weaponKey === 'missile' (startRun wired the loadout)
//   C: forced fireWeapon() emits a missile (kind/dmg/pierce/speed)
//   E: bulletPool applied the missile head + mid trail (scale 1.25/1.8, 0xffc24a)
//   D: a pushed missile bolt homes OFF-AXIS and destroys an S rock, then is consumed
//   F: 0 real console errors + 0 NaN + ship pos finite
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = "http://localhost:4201";
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x ? "  [" + x + "]" : "")); };
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const E = [];
const p = await cctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
await p.goto(BASE + "/?fx=webgl&nocache=smoke743", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
check("A: pickWeapon('missile') + weaponChoice() === missile", await p.evaluate(() => { window.__vr.pickWeapon("missile"); return window.__vr.weaponChoice() === "missile"; }));
check("A: storage persisted weapon missile", await p.evaluate(() => (window.__vr.storage.getSettings().weapon || "cannon") === "missile"));
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
check("B: world.weaponKey === missile after startRun", await p.evaluate(() => { if (window.__vr.tutorialActive()) window.__vr.dismissTutorial(); window.__vr.world.ship.isInvulnerable = true; return window.__vr.world.weaponKey === "missile"; }));
const c = await p.evaluate(() => {
  const w = window.__vr.world;
  w.ship.aim = 0;
  w.fireWeapon();
  const b = w.weapons.bullets[w.weapons.bullets.length - 1];
  return b ? { kind: b.kind, dmg: b.dmg, pierce: b.pierce, vx: b.vel.x } : null;
});
check("C: forced shot is a missile (dmg 2, pierce 0, speed 22)", !!(c && c.kind === "missile" && c.dmg === 2 && c.pierce === 0 && Math.abs(c.vx - 22) < 1e-9), JSON.stringify(c));
let e = null;
{
  const tE = Date.now();
  while (Date.now() - tE < 1200 && !e) { // the missile from C is in flight (life 3.0 s) - poll fast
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
check("E: missile head 0xffc24a + scale 1.25", !!(e && e.head === 0xffc24a && Math.abs(e.headScale - 1.25) < 0.01), JSON.stringify(e));
check("E: missile trail scale 1.8 + ember tint", !!(e && Math.abs(e.trailScale - 1.8) < 0.01 && e.trailHex === 0xffc24a), JSON.stringify(e));
const d = await p.evaluate(() => {
  const w = window.__vr.world;
  w.weapons.clear();
  const sp = w.ship.pos;
  const r = w.field.spawn("S", 1, { x: sp.x + 10, y: sp.y + 4 });
  r.vel.x = 0; r.vel.y = 0;
  for (const x of w.field.rocks) if (x.id !== r.id) x.dead = true; // isolate: nearest rock must be the target
  w.weapons.bullets.push({ id: 900, pos: { x: sp.x + 2.5, y: sp.y }, vel: { x: 22, y: 0 }, life: 3.0, radius: 0.22, dmg: 2, pierce: 0, kind: "missile", dead: false });
  return { id: r.id };
});
let gone = false, consumed = false;
const t0 = Date.now();
while (Date.now() - t0 < 8000 && !gone) {
  const s = await p.evaluate((id) => { const w = window.__vr.world; return { gone: !w.field.rocks.some((r) => r.id === id && !r.dead), consumed: !w.weapons.bullets.some((b) => b.id === 900) }; }, d.id);
  gone = s.gone; consumed = s.consumed;
  if (!gone) await p.waitForTimeout(150);
}
check("D: homing missile destroyed the off-axis S rock", gone);
check("D: missile bolt consumed on impact", consumed);
const fin = await p.evaluate(() => { const sp = window.__vr.world.ship.pos; return { state: window.__vr.world.game.state, spx: sp.x, spy: sp.y }; });
check("F: ship pos finite + PLAYING", isFinite(fin.spx) && isFinite(fin.spy) && fin.state === "PLAYING", JSON.stringify(fin));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("F: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("F: 0 NaN console mentions", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
console.log(fail === 0 ? "SMOKE743 PASS" : "SMOKE743 FAIL");
process.exit(fail === 0 ? 0 : 1);