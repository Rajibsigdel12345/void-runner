// I742 (ST-694, E120 P1): RAILGUN + loadout headless smoke - dist arm :4200 (?fx=webgl).
// Headless Chrome SwiftShader. User path: pickWeapon(rail) -> Enter -> PLAYING,
// ship invulnerable (render/wiring smoke, not a combat run). Probes:
//   A: __vr.pickWeapon('rail') persists + weaponChoice() === 'rail'
//   B: after Enter, world.weaponKey === 'rail' (startRun wired the loadout)
//   C: forced fireWeapon() emits a rail bolt (kind/dmg/pierce/speed)
//   D: one pierce bolt destroys two S rocks in a line, then is consumed
//   E: bulletPool applied rail head + long trail (scale 2.4, rail color 0xd8f6ff)
//   F: 0 real console errors + 0 NaN + ship pos finite
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = "http://localhost:4200";
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x ? "  [" + x + "]" : "")); };
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const E = [];
const p = await cctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
await p.goto(BASE + "/?fx=webgl&nocache=smoke742", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
check("A: pickWeapon('rail') + weaponChoice() === rail", await p.evaluate(() => { window.__vr.pickWeapon("rail"); return window.__vr.weaponChoice() === "rail"; }));
check("A: storage persisted weapon rail", await p.evaluate(() => (window.__vr.storage.getSettings().weapon || "cannon") === "rail"));
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
check("B: world.weaponKey === rail after startRun", await p.evaluate(() => { if (window.__vr.tutorialActive()) window.__vr.dismissTutorial(); window.__vr.world.ship.isInvulnerable = true; return window.__vr.world.weaponKey === "rail"; }));
const c = await p.evaluate(() => {
  const w = window.__vr.world;
  w.ship.aim = 0;
  w.fireWeapon();
  const b = w.weapons.bullets[w.weapons.bullets.length - 1];
  return b ? { kind: b.kind, dmg: b.dmg, pierce: b.pierce, vx: b.vel.x } : null;
});
check("C: forced shot is a rail bolt", !!(c && c.kind === "rail" && c.dmg === 3 && c.pierce === 1 && Math.abs(c.vx - 52) < 1e-9), JSON.stringify(c));
const d = await p.evaluate(() => {
  const w = window.__vr.world;
  w.weapons.clear();
  const sp = w.ship.pos;
  const rA = w.field.spawn("S", 1, { x: sp.x + 4, y: sp.y });
  const rB = w.field.spawn("S", 1, { x: sp.x + 8, y: sp.y });
  rA.vel.x = 0; rA.vel.y = 0;
  rB.vel.x = 0; rB.vel.y = 0;
  w.weapons.bullets.push({ id: 900, pos: { x: sp.x + 2.5, y: sp.y }, vel: { x: 52, y: 0 }, life: 1.4, radius: 0.3, dmg: 3, pierce: 1, kind: "rail", dead: false });
  return { a: rA.id, b: rB.id };
});
let e = null;
{
  const tE = Date.now();
  while (Date.now() - tE < 600 && !e) {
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
check("E: rail head 0xd8f6ff + scale 0.8", !!(e && e.head === 0xd8f6ff && Math.abs(e.headScale - 0.8) < 0.01), JSON.stringify(e));
check("E: rail trail scale 2.4 + rail tint", !!(e && Math.abs(e.trailScale - 2.4) < 0.01 && e.trailHex === 0xd8f6ff), JSON.stringify(e));
let goneA = false, goneB = false;
const t0 = Date.now();
while (Date.now() - t0 < 8000 && (!goneA || !goneB)) {
  const s = await p.evaluate((o) => { const rs = window.__vr.world.field.rocks; return { a: rs.some((r) => r.id === o.idA), b: rs.some((r) => r.id === o.idB) }; }, { idA: d.a, idB: d.b });
  goneA = !s.a; goneB = !s.b;
  if (!goneA || !goneB) await p.waitForTimeout(150);
}
check("D: pierce bolt destroyed both S rocks", goneA && goneB, "goneA=" + goneA + " goneB=" + goneB);
check("D: bolt consumed", await p.evaluate(() => !window.__vr.world.weapons.bullets.some((b) => b.id === 900)));
const fin = await p.evaluate(() => { const sp = window.__vr.world.ship.pos; return { state: window.__vr.world.game.state, spx: sp.x, spy: sp.y }; });
check("F: ship pos finite + PLAYING", isFinite(fin.spx) && isFinite(fin.spy) && fin.state === "PLAYING", JSON.stringify(fin));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("F: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("F: 0 NaN console mentions", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
console.log(fail === 0 ? "SMOKE742 PASS" : "SMOKE742 FAIL");
process.exit(fail === 0 ? 0 : 1);