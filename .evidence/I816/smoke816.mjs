// I816/ST-740: G2+G3+V9 HUD collision trio smoke.
// G2: boss rush suppresses the WAVE label so #hud-bosses clears the bossHealth nameplate (top:54px).
// V9: PAUSED hides #wave-banner / #tutorial-hint / #kill-feed via the body.vr-paused CSS gate.
// Usage: node .evidence/I816/smoke816.mjs   (dev server :5173)
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = "http://localhost:5173";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (name, cond, detail) => { if (cond) { pass++; console.log("PASS", name, detail ?? ""); } else { fail++; console.log("FAIL", name, detail ?? ""); } };

const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errs = [];
page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errs.push("console: " + m.text()); });
await page.goto(BASE + "/?nocache=smoke816", { waitUntil: "load" });
await page.waitForFunction(readyFn, undefined, { timeout: 240000 });

// start BOSS RUSH from the menu
const clicked = await page.evaluate(() => {
  const b = [...document.querySelectorAll("button")].find((x) => x.offsetParent && x.textContent.toUpperCase().includes("BOSS RUSH"));
  if (b) { b.click(); return true; }
  return false;
});
ok("menu boss-rush button found", clicked);
await sleep(2500); // wave-1 banner + boss spawn

// G2: WAVE label suppressed, BOSS chip clears the nameplate (div pinned top:54px)
const g2 = await page.evaluate(() => {
  const bb = document.querySelector("#hud-bosses");
  if (!bb) return null;
  const waveLabel = bb.parentElement.children[0];
  const plate = [...document.querySelectorAll("div")].find((d) => d.style.top === "54px");
  const bbR = bb.getBoundingClientRect();
  const plR = plate ? plate.getBoundingClientRect() : null;
  return {
    bbDisplay: getComputedStyle(bb).display,
    waveDisplay: getComputedStyle(waveLabel).display,
    bbBottom: Math.round(bbR.bottom),
    plateTop: plR ? Math.round(plR.top) : null,
  };
});
ok("G2 boss chip visible in boss rush", g2 && g2.bbDisplay === "block", JSON.stringify(g2));
ok("G2 WAVE label suppressed in boss rush", g2 && g2.waveDisplay === "none", g2 && "wave display=" + g2.waveDisplay);
ok("G2 chip clears the nameplate", g2 && g2.plateTop != null && g2.bbBottom <= g2.plateTop, g2 && `chip bottom ${g2.bbBottom} <= plate top ${g2.plateTop}`);

// V9: pause hides the bleed-through layers, resume restores.
// main.js:895 - the first-run tutorial owns the keys while visible (6s window):
// the first press only dismisses it, so dismiss explicitly before pausing.
await page.keyboard.press("p");
await sleep(300);
await page.keyboard.press("p");
await sleep(500);
const paused = await page.evaluate(() => ({
  bodyCls: document.body.classList.contains("vr-paused"),
  banner: getComputedStyle(document.querySelector("#wave-banner")).opacity,
  hint: getComputedStyle(document.querySelector("#tutorial-hint")).opacity,
  feed: getComputedStyle(document.querySelector("#kill-feed")).opacity,
}));
ok("V9 body.vr-paused set while paused", paused.bodyCls === true);
ok("V9 banner hidden while paused", paused.banner === "0", "opacity=" + paused.banner);
ok("V9 hint hidden while paused", paused.hint === "0", "opacity=" + paused.hint);
ok("V9 kill-feed hidden while paused", paused.feed === "0", "opacity=" + paused.feed);
await page.keyboard.press("p");
await sleep(500);
const resumed = await page.evaluate(() => ({
  bodyCls: document.body.classList.contains("vr-paused"),
  feed: getComputedStyle(document.querySelector("#kill-feed")).opacity,
}));
ok("V9 class cleared on resume", resumed.bodyCls === false);
ok("V9 kill-feed restored on resume", resumed.feed !== "0", "opacity=" + resumed.feed);

// G3: touch contexts lift the hint above the corner-button band (bottom:max(9%,100px) -> 100px)
const tctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const tpage = await tctx.newPage();
await tpage.goto(BASE + "/?nocache=smoke816t", { waitUntil: "load" });
await tpage.waitForFunction(readyFn, undefined, { timeout: 240000 });
await tpage.evaluate(() => {
  const b = [...document.querySelectorAll("button")].find((x) => x.offsetParent && x.textContent.toUpperCase().includes("ENDLESS"));
  if (b) b.click();
});
await sleep(1500); // hint shows at wave-1 start
const g3 = await tpage.evaluate(() => {
  const h = document.querySelector("#tutorial-hint");
  return h ? getComputedStyle(h).bottom : null;
});
ok("G3 touch hint lifted above button band", g3 === "100px", "computed bottom=" + g3);
await tctx.close();

ok("console clean", errs.length === 0, errs.slice(0, 3).join(" | "));
console.log(`SMOKE816 ${pass}/${pass + fail}`);
await browser.close();
process.exit(fail ? 1 : 0);