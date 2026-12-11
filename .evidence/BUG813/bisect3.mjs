// BUG813 round 3: squares survive tickMat opacity - hide the TICK mesh alone vs the BAND alone.
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await p.goto("http://localhost:4173/?fx=webgl&nocache=b813r3", { waitUntil: "load" });
await p.waitForFunction(() => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); }, undefined, { timeout: 240000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
await p.waitForTimeout(1500);

const info = await p.evaluate(() => {
  const scene = window.__vr.arenaFloor.parent;
  const ring = scene.getObjectByName("ArenaRing");
  const kids = ring.children.map((c, i) => ({
    i, name: c.name || c.type, type: c.type,
    matColor: c.material && c.material.color ? c.material.color.getHexString() : null,
    opacity: c.material ? c.material.opacity : null,
    hasVertexColors: !!(c.geometry && c.geometry.attributes.color),
    colorAttrMax: (() => {
      const a = c.geometry && c.geometry.attributes.color;
      if (!a) return null;
      let mx = 0;
      for (let k = 0; k < a.array.length; k++) mx = Math.max(mx, a.array[k]);
      return +mx.toFixed(3);
    })(),
  }));
  return kids;
});
console.log("RING CHILDREN:", JSON.stringify(info, null, 1));

// hide tick mesh only (the child whose material color is dfe9ff / opacity .35)
await p.evaluate(() => {
  const scene = window.__vr.arenaFloor.parent;
  const ring = scene.getObjectByName("ArenaRing");
  for (const c of ring.children) {
    if (c.material && c.material.color && c.material.color.getHexString() === "dfe9ff") c.visible = false;
  }
});
await p.waitForTimeout(300);
await p.screenshot({ path: ".evidence/BUG813/r3-noticks.png" });

// restore ticks, hide band only
await p.evaluate(() => {
  const scene = window.__vr.arenaFloor.parent;
  const ring = scene.getObjectByName("ArenaRing");
  for (const c of ring.children) {
    if (c.material && c.material.color && c.material.color.getHexString() === "dfe9ff") c.visible = true;
    else c.visible = false;
  }
});
await p.waitForTimeout(300);
await p.screenshot({ path: ".evidence/BUG813/r3-noband.png" });
console.log("DONE");
await browser.close();