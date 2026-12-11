// BUG813: user-reported white strips/lines on the GitHub Pages build.
// Serve the PRODUCTION dist (same bytes Pages ships) and screenshot menu +
// gameplay + every forced hazard so the artifact can be identified visually.
// Usage: node .evidence/BUG813/shots.mjs
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = "http://localhost:4173";
const OUT = ".evidence/BUG813/";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const p = await cctx.newPage();
p.on("pageerror", (e) => console.log("pageerror:", e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
const ev = (fn, arg) => p.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (name) => { await p.screenshot({ path: OUT + name + ".png" }); console.log("shot", name); };

await p.goto(BASE + "/?fx=webgl&nocache=bug813", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 240000 });
await shot("00-menu");
await ev(() => window.__vr.storage.setTutorialSeen());
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
await sleep(1500);
await shot("01-play-w1");

// jump to a high wave so all bands/hazards are eligible, then screenshot
await ev(() => { const w = window.__vr.world; w.wave = 50; if (w.waveDirector && w.waveDirector.setWave) w.waveDirector.setWave(50); });
await sleep(2500);
await shot("02-play-w50");

// force each hazard fx and catch it live
const forces = [
  ["storm", (vr) => { vr.stormFx.onStart({ x: 10, y: 8 }, false); vr.stormFx.update(0.1); }],
  ["gravwell", (vr) => { vr.gravWellFx.onStart({ x: -10, y: 8 }); vr.gravWellFx.update(0.2); }],
  ["shock", (vr) => { vr.world.shock && vr.world.shock.forceShock && vr.world.shock.forceShock(14, 10); }],
  ["chasm", (vr) => { vr.world.chasm && vr.world.chasm.forceChasm && vr.world.chasm.forceChasm(-12, -10); }],
  ["gate", (vr) => { vr.gateFx && vr.gateFx.forceAt && vr.gateFx.forceAt(0.7); }],
  ["sweep", (vr) => { vr.sweepFx && vr.sweepFx.forceSweep && vr.sweepFx.forceSweep(1.2, 1); }],
  ["rift", (vr) => { vr.world.rift && vr.world.rift.forceRift && vr.world.rift.forceRift(8, -12); }],
];
for (const [name, fn] of forces) {
  const ok = await ev((src) => { try { const vr = window.__vr; (0, eval("(" + src + ")"))(vr); return true; } catch (e) { return "ERR " + e.message; } }, fn.toString());
  console.log("force", name, ok === true ? "ok" : ok);
  await sleep(600);
  await shot("10-" + name);
}
await sleep(4000);
await shot("20-after-all");
await browser.close();
console.log("DONE");