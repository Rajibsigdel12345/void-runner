// I746 (ST-698, E120 P5): BOSS RUSH headless smoke - dist arm :4206 (?fx=webgl).
// User path: menu -> BOSS RUSH button -> PLAYING -> boss on wave 1 -> rotation + HUD -> game over.
// Probes:
//   A: menu shows a BOSS RUSH button (aria-label)
//   B: click it -> PLAYING, world.mode === 'bossrush'
//   C: boss spawns on wave 1 (kind monolith) via the collapsed cadence
//   D: boss 1 death -> wave 2 boss = splicer (rotation), bossKills 1
//   E: #hud-bosses visible showing BOSS 1
//   F: game over shows the BOSS RUSH title + "1 bosses defeated" line
//   G: ship pos finite + 0 real console errors + 0 NaN
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = "http://localhost:4206";
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x ? "  [" + x + "]" : "")); };
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const E = [];
const p = await cctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
await p.goto(BASE + "/?fx=webgl&nocache=smoke746", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
const a = await p.evaluate(() => {
  const btns = [...document.querySelectorAll("button")];
  const b = btns.find((x) => (x.getAttribute("aria-label") || "") === "BOSS RUSH");
  return { found: !!b, visible: b ? b.offsetParent !== null : false };
});
check("A: menu shows a BOSS RUSH button", a.found && a.visible, JSON.stringify(a));
await p.evaluate(() => { [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "BOSS RUSH").click(); });
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
const b = await p.evaluate(() => { const w = window.__vr.world; w.ship.isInvulnerable = true; return { mode: w.mode }; });
check("B: mode bossrush after start", b.mode === "bossrush", JSON.stringify(b));
await p.waitForFunction(() => window.__vr.world.boss !== null, undefined, { timeout: 20000 });
const c = await p.evaluate(() => { const w = window.__vr.world; return { wave: w.wave, kind: w.boss.kind, bossKills: w.bossKills }; });
check("C: boss on wave 1 (monolith first)", c.wave === 1 && c.kind === "monolith" && c.bossKills === 0, JSON.stringify(c));
await p.evaluate(() => { const w = window.__vr.world; w.bossDeath(); });
await p.waitForFunction(() => {
  const w = window.__vr.world;
  for (const r of w.field.rocks) { if (!r._smokeShot) { r._smokeShot = true; w.weapons._spawn({ x: r.pos.x, y: r.pos.y }, 0); } } // clear the field so wave 2 can start
  return w.boss !== null && w.bossKills >= 1;
}, undefined, { timeout: 30000 });
const d = await p.evaluate(() => { const w = window.__vr.world; return { kind: w.boss.kind, kills: w.bossKills, wave: w.wave }; });
check("D: rotation 2nd boss = splicer + bossKills 1", d.kind === "splicer" && d.kills === 1, JSON.stringify(d));
await p.waitForTimeout(400); // let an hud render frame apply the counter
const e = await p.evaluate(() => { const t = document.getElementById("hud-bosses"); return t ? { disp: t.style.display !== "none", text: t.textContent } : null; });
check("E: hud-bosses visible showing BOSS 1", !!(e && e.disp && e.text === "BOSS 1"), JSON.stringify(e));
await p.evaluate(() => { const w = window.__vr.world; w.ship.isInvulnerable = false; for (let i = 0; i < 6 && w.game.state === "PLAYING"; i++) { w.shipDamage(); if (w.lives <= 0) { w._onLivesZero(); break; } } });
await p.waitForFunction(() => window.__vr.world.game.state === "GAME_OVER", undefined, { timeout: 15000 });
await p.waitForTimeout(500);
const f = await p.evaluate(() => { const t = document.body.innerText; return { title: t.includes("BOSS RUSH"), line: t.includes("1 bosses defeated") }; });
check("F: game-over BOSS RUSH title + 1 bosses defeated line", f.title && f.line, JSON.stringify(f));
await p.waitForTimeout(1000);
const g = await p.evaluate(() => { const sp = window.__vr.world.ship.pos; return { spx: sp.x, spy: sp.y, state: window.__vr.world.game.state }; });
check("G: ship finite + game over stable", isFinite(g.spx) && isFinite(g.spy) && g.state === "GAME_OVER", JSON.stringify(g));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("G: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("G: 0 NaN console mentions", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
console.log(fail === 0 ? "SMOKE746 PASS" : "SMOKE746 FAIL");
process.exit(fail === 0 ? 0 : 1);