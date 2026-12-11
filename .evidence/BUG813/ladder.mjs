// BUG813 round 4: live opacity/color ladder on the tick material - find where the core stops reading white.
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await p.goto("http://localhost:4173/?fx=webgl&nocache=b813r4", { waitUntil: "load" });
await p.waitForFunction(() => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); }, undefined, { timeout: 240000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
await p.waitForTimeout(1500);

// sampler page for pixel reads
const sp = await browser.newPage();
await sp.goto("about:blank");
const sample = async (buf, pts) => {
  const dataUrl = "data:image/png;base64," + buf.toString("base64");
  return sp.evaluate(async ({ dataUrl, pts }) => {
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    const cv = document.createElement("canvas");
    cv.width = img.width; cv.height = img.height;
    const g = cv.getContext("2d");
    g.drawImage(img, 0, 0);
    return pts.map(([x, y]) => { const d = g.getImageData(x, y, 1, 1).data; return `(${d[0]},${d[1]},${d[2]})`; }).join(" ");
  }, { dataUrl, pts });
};

const PTS = [[640, 181], [390, 196], [886, 196], [660, 181], [620, 181]]; // tick cores + band beside
const setTick = (fn) => p.evaluate((f) => {
  const scene = window.__vr.arenaFloor.parent;
  const ring = scene.getObjectByName("ArenaRing");
  const c = ring.children[1]; // ticks mesh (band is children[0]); color-hex selector breaks after color rungs
  eval(f)(c);
}, fn.toString());

for (const [label, fn] of [
  ["op0.35 (current)", (c) => { c.material.opacity = 0.35; }],
  ["op0.20", (c) => { c.material.opacity = 0.20; }],
  ["op0.10", (c) => { c.material.opacity = 0.10; }],
  ["op0.35 col8fa8e8", (c) => { c.material.opacity = 0.35; c.material.color.setHex(0x8fa8e8); }],
  ["op0.20 col8fa8e8", (c) => { c.material.opacity = 0.20; c.material.color.setHex(0x8fa8e8); }],
]) {
  await setTick(fn);
  await p.waitForTimeout(250);
  const buf = await p.screenshot();
  console.log(label, "tick+band:", await sample(buf, PTS));
}
await browser.close();