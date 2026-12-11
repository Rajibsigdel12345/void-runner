// SMOKE817 (ST-741, I817): V1 starfield taming probe - sky-band star metrics.
// Boot :5173 (MENU state, orbit cam), force a fresh frame, read back pixels via
// the luma768 pattern (2D-canvas drawImage + getImageData, same task), sample the
// top-35% sky band (stars dominate; ship/title are DOM or below the band).
// Metrics: bright-frac (luma >= 180 = near-star cores + flare anchors vs dark sky),
// hot-frac (>= 100, catches far shell), p50/p99/max luma. Run A = baseline (pre-edit
// tree), run B = tuned; the delta IS the measurement. Pass = console clean + no NaN
// + stars present (brightFrac > 0 in both runs - the field must not go empty).
// Usage: node .evidence/I817/smoke817.mjs <tag>
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const CHROME = 'C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe';
const OUT = 'E:/Game/.evidence/I817/';
mkdirSync(OUT, { recursive: true });
const tag = process.argv[2] || 'a';

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--force-color-profile=srgb'],
});
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
const errs = [];
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
page.on('pageerror', (e) => errs.push(String(e)));

await page.goto('http://localhost:5173/?nocache=smoke817' + tag, { waitUntil: 'load' });
await page.waitForFunction(() => !!(window.__vr && window.__vr.renderer), { timeout: 30000 });
await page.waitForTimeout(2500); // boot + asset load + a few menu-orbit frames

const res = await page.evaluate(() => {
  const vr = window.__vr;
  const cv = vr.renderer.domElement;
  vr.render(); // fresh frame into the drawing buffer, same task as the read
  const tmp = document.createElement('canvas');
  tmp.width = cv.width; tmp.height = cv.height;
  const tc = tmp.getContext('2d', { willReadFrequently: true });
  tc.drawImage(cv, 0, 0);
  const W = cv.width, H = cv.height;
  const d = tc.getImageData(0, 0, W, Math.floor(H * 0.35)).data; // top-35% sky band
  const n = W * Math.floor(H * 0.35);
  const lumas = new Float64Array(n);
  let nan = 0, hot = 0, bright = 0;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    if (!Number.isFinite(r + g + b)) { nan++; lumas[p] = 0; continue; }
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    lumas[p] = l;
    if (l >= 100) hot++;
    if (l >= 180) bright++;
  }
  const sorted = Array.from(lumas).sort((a, b) => a - b);
  const q = (f) => +sorted[Math.min(n - 1, Math.floor(f * n))].toFixed(2);
  return {
    nan, brightFrac: +(bright / n).toFixed(5), hotFrac: +(hot / n).toFixed(5),
    p50: q(0.5), p99: q(0.99), max: +sorted[n - 1].toFixed(1),
  };
});

await page.screenshot({ path: OUT + 'sky817_' + tag + '.png' });
writeFileSync(OUT + 'sky817_' + tag + '.json', JSON.stringify({ tag, ...res, consoleErrs: errs.length, errs: errs.slice(0, 3) }, null, 1));

const ok = errs.length === 0 && res.nan === 0 && res.brightFrac > 0;
console.log(JSON.stringify({ tag, ...res, consoleErrs: errs.length, errs: errs.slice(0, 3) }));
console.log(ok ? 'SMOKE817 PASS' : 'SMOKE817 FAIL');
await browser.close();
process.exit(ok ? 0 : 1);