// I745 (ST-697, E120 P4): TIME ATTACK headless smoke - dist arm :4205 (?fx=webgl).
// Headless Chrome SwiftShader. User path: menu -> TIME ATTACK button -> PLAYING.
// Probes:
//   A: menu shows a TIME ATTACK button (aria-label)
//   B: click it -> PLAYING, world.mode === 'timeattack', taRemaining === 180
//   C: HUD #hud-timer visible showing 3:00
//   D: after ~2 s real time the clock counts down + timer text changed
//   E: timeup finalizes the run: 1 frame to T=0 -> GAME_OVER + 'timeup' on the drain
//   F: endless after setMode+restart -> no countdown (taRemaining 0), timer hidden
//   G: ship pos finite + 0 real console errors + 0 NaN
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = "http://localhost:4205";
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x ? "  [" + x + "]" : "")); };
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const E = [];
const p = await cctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
await p.goto(BASE + "/?fx=webgl&nocache=smoke745", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
const a = await p.evaluate(() => {
  const btns = [...document.querySelectorAll("button")];
  const b = btns.find((x) => (x.getAttribute("aria-label") || "") === "TIME ATTACK");
  return { found: !!b, visible: b ? b.offsetParent !== null : false };
});
check("A: menu shows a TIME ATTACK button", a.found && a.visible, JSON.stringify(a));
await p.evaluate(() => { [...document.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || "") === "TIME ATTACK").click(); });
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
const b = await p.evaluate(() => { const w = window.__vr.world; w.ship.isInvulnerable = true; return { mode: w.mode, rem: w.taRemaining }; });
check("B: mode timeattack + clock armed at 180", b.mode === "timeattack" && Math.abs(b.rem - 180) < 1e-9, JSON.stringify(b));
await p.waitForTimeout(350); // let one hud render frame apply the timer state
const c = await p.evaluate(() => { const t = document.getElementById("hud-timer"); return t ? { disp: t.style.display !== "none", text: t.textContent, color: t.style.color } : null; });
check("C: hud-timer visible at 3:00", !!(c && c.disp && c.text === "3:00"), JSON.stringify(c));
await p.waitForTimeout(2200);
const d = await p.evaluate(() => { const t = document.getElementById("hud-timer"); const w = window.__vr.world; return { text: t.textContent, rem: w.taRemaining, state: w.game.state }; });
check("D: clock counts down (~2.2 s elapsed) + timer text changed", d.text !== "3:00" && /^2:5\d$/.test(d.text) && d.rem < 178.5 && d.rem > 176.5, JSON.stringify(d));
let ev = null;
await p.evaluate(() => {
  const w = window.__vr.world;
  window.__vrTU = [];
  const orig = w.drainEvents.bind(w);
  w.drainEvents = function () { const evs = orig(); for (const x of evs) if (x.type === "timeup") window.__vrTU.push(x.data); return evs; };
  w.taRemaining = 1 / 60;
});
await p.waitForFunction(() => window.__vr.world.game.state === "GAME_OVER", undefined, { timeout: 10000 });
ev = await p.evaluate(() => (window.__vrTU || [])[0] || null);
check("E: timeup event at T=0 with score payload", !!(ev && typeof ev.score === "number" && ev.duration === 180), JSON.stringify(ev));
const f = await p.evaluate(() => {
  const w = window.__vr.world;
  w.setMode("endless");
  w.restart();
  const t = document.getElementById("hud-timer");
  return { state: w.game.state, rem: w.taRemaining, disp: t.style.display, mode: w.mode };
});
await p.waitForTimeout(350); // let one hud render frame apply the timer hide
const f2 = await p.evaluate(() => document.getElementById("hud-timer").style.display);
check("F: endless after restart -> no countdown, timer hidden", f.state === "PLAYING" && f.rem === 0 && f.disp === "block" && f.mode === "endless" && f2 === "none", JSON.stringify({ ...f, f2 }));
await p.waitForTimeout(1000);
const g = await p.evaluate(() => { const sp = window.__vr.world.ship.pos; return { spx: sp.x, spy: sp.y, rem: window.__vr.world.taRemaining, state: window.__vr.world.game.state }; });
check("G: endless 1 s later still playing, clock stays 0, ship finite", g.state === "PLAYING" && g.rem === 0 && isFinite(g.spx) && isFinite(g.spy), JSON.stringify(g));
await p.close(); await browser.close();
const realErr = E.filter((m) => !/Failed to load resource.*404/.test(m));
const nanErr = E.filter((m) => /NaN/i.test(m));
check("G: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("G: 0 NaN console mentions", nanErr.length === 0, nanErr.slice(0, 3).join(" | "));
console.log(fail === 0 ? "SMOKE745 PASS" : "SMOKE745 FAIL");
process.exit(fail === 0 ? 0 : 1);