// BUG813 round 2: the white rim squares ignore tickMat opacity - identify what actually draws them.
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await p.goto("http://localhost:4173/?fx=webgl&nocache=b813r2", { waitUntil: "load" });
await p.waitForFunction(() => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); }, undefined, { timeout: 240000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
await p.waitForTimeout(1500);

// Enumerate visible objects whose world position sits near the arena rim.
const census = await p.evaluate(() => {
  const vr = window.__vr;
  const scene = vr.arenaFloor.parent;
  const R = 26; // arena radius (config) - rim band
  const out = [];
  const v = { x: 0, y: 0, z: 0 };
  scene.traverse((o) => {
    if (!o.visible || o === scene) return;
    // world position
    o.updateWorldMatrix(true, false);
    const e = o.matrixWorld.elements;
    const wx = e[12], wy = e[13], wz = e[14];
    const rad = Math.hypot(wx, wz);
    const isLine = o.isLine || o.isLineSegments || o.isPoints;
    if (rad > R * 0.8 && rad < R * 1.05 && wy > -0.5 && wy < 1.0) {
      const m = o.material;
      out.push({
        name: o.name || o.type, type: o.type, line: !!isLine,
        pos: [wx.toFixed(1), wy.toFixed(2), wz.toFixed(1)], rad: rad.toFixed(1),
        color: m && m.color ? m.color.getHexString() : null,
        opacity: m ? m.opacity : null, vis: o.visible,
        children: o.children.length,
      });
    }
  });
  return out;
});
console.log("RIM CENSUS:", JSON.stringify(census, null, 1));

// Hide the ArenaRing group entirely -> shot
await p.evaluate(() => {
  const scene = window.__vr.arenaFloor.parent;
  const ring = scene.getObjectByName("ArenaRing");
  if (ring) ring.visible = false;
});
await p.waitForTimeout(300);
await p.screenshot({ path: ".evidence/BUG813/r2-noring.png" });

// Also hide grid + ring for a clean floor view
await p.evaluate(() => {
  const scene = window.__vr.arenaFloor.parent;
  const g = scene.getObjectByName("arenaFloorGrid");
  if (g) g.visible = false;
});
await p.waitForTimeout(300);
await p.screenshot({ path: ".evidence/BUG813/r2-noring-nogrid.png" });
console.log("DONE");
await browser.close();