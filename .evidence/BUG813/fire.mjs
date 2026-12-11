// BUG813: capture in-flight bullets/trails per weapon - the user was firing when
// they saw "white strips like lines"; idle stills never show bullet VFX.
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = "http://localhost:4173";
const OUT = ".evidence/BUG813/";
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const p = await cctx.newPage();
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
const ev = (fn, arg) => p.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await p.goto(BASE + "/?fx=webgl&nocache=bug813f", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 240000 });
await ev(() => window.__vr.storage.setTutorialSeen());
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
await sleep(800);
for (const w of ["cannon", "rail", "missile", "plasma"]) {
  await ev((kind) => { window.__vr.pickWeapon(kind); }, w);
  await p.keyboard.down("Space");
  await sleep(700);
  await p.screenshot({ path: OUT + "fire-" + w + ".png" });
  await p.keyboard.up("Space");
  await sleep(400);
  console.log("shot", w);
}
await browser.close();
console.log("DONE");