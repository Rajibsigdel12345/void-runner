// BUG813 bisect: identify the full-width white line + vertical line + rim blobs.
// Strategy: enumerate scene objects, then hide candidates one at a time.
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
await p.goto(BASE + "/?fx=webgl&nocache=bug813b", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 240000 });
await ev(() => window.__vr.storage.setTutorialSeen());
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
await sleep(1500);

// enumerate top-level scene children: type, name, visible, child count
const list = await ev(() => {
  const sc = window.__vr.arenaFloor.parent;
  return sc.children.map((o, i) => ({ i, type: o.type, name: o.name || "", vis: o.visible, kids: o.children.length }));
});
console.log(JSON.stringify(list));

// zoom crop of the horizontal line region (y 420..480) and vertical line (x 600..680, y 0..400)
await p.screenshot({ path: OUT + "z-line-h.png", clip: { x: 0, y: 420, width: 1280, height: 70 } });
await p.screenshot({ path: OUT + "z-line-v.png", clip: { x: 560, y: 0, width: 160, height: 420 } });
await p.screenshot({ path: OUT + "z-rim.png", clip: { x: 0, y: 150, width: 1280, height: 160 } });

// hide the floor grid by name -> does the horizontal line die?
await ev(() => { window.__vr.arenaFloor.visible = false; });
await sleep(300);
await p.screenshot({ path: OUT + "z-nogrid.png" });
await ev(() => { window.__vr.arenaFloor.visible = true; });

// hide reticle line (find Line objects with 2 points)
await ev(() => {
  window.__vr.arenaFloor.parent.traverse((o) => { if (o.isLine && o.geometry.attributes.position.count === 2) o.visible = false; });
});
await sleep(300);
await p.screenshot({ path: OUT + "z-noreticle.png" });
await browser.close();
console.log("DONE");