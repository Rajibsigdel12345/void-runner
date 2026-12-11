// I819 (ST-743, improvement-pass V2+V3): cool identity floor disc tint - visual A/B.
// Captures a wave-1 frame from the dev server (:5173) to compare against the
// RESEARCH814 tour baseline (.evidence/RESEARCH814/tour/03-wave1.png, warm brown).
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';

const CHROME = 'C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe';
const BASE = 'http://localhost:5173';
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--force-color-profile=srgb'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ctx = await browser.newContext({ viewport: { width: 1120, height: 630 } });
const p = await ctx.newPage();
const errs = [];
p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
p.on('pageerror', (e) => errs.push(String(e)));

await p.goto(BASE + '/?nocache=shot819', { waitUntil: 'load' });
await p.waitForFunction(() => {
  const vr = window.__vr;
  if (!vr || !vr.assetLoader) return false;
  try { return vr.assetLoader.names.every((n) => { const e = vr.assetLoader.get(n); return e && e.ready; }); } catch (e) { return false; }
}, { timeout: 90000 });
await p.evaluate(() => window.__vr.storage.setTutorialSeen());
const clicked = await p.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find((x) => /ENDLESS/i.test(x.textContent || ''));
  if (b) { b.click(); return (b.textContent || '').trim(); }
  return null;
});
await p.waitForFunction(() => window.__vr.world.game.state === 'PLAYING', undefined, { timeout: 10000 });
await sleep(1800);
// sample the floor disc material color + a rendered floor pixel band for an objective cool/warm read
const probe = await p.evaluate(() => {
  const vr = window.__vr;
  const fl = vr.scene.getObjectByName('arenaFloorDisc');
  const c = fl && fl.material.color;
  return { discColor: c ? [c.r, c.g, c.b] : null, discHex: c ? c.getHexString() : null };
});
await p.screenshot({ path: new URL('./shot819_wave1.png', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1') });
writeFileSync(new URL('./shot819.json', import.meta.url), JSON.stringify({ clicked, probe, errs }, null, 1));
console.log('clicked:', clicked);
console.log('discColor:', JSON.stringify(probe.discColor), 'hex:', probe.discHex);
console.log('console errors:', errs.length);
await browser.close();