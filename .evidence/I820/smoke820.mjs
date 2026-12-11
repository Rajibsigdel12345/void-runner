// SMOKE820: V5 boss readability camera dolly bossRimScale swap
// Verifies: game boots, runs PLAYING, no console errors, no NaN.
// The bossRimScale swap gate (main.js L1652) is render-only and only fires when boss.alive;
// this test just verifies the game still boots and runs (wave 1 has no boss, swap gate stays dormant).
import { chromium } from 'playwright-core';

const CHROME = 'C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe';
const BASE = 'http://localhost:5173';
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--force-color-profile=srgb'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ctx = await browser.newContext({ viewport: { width: 1120, height: 630 } });
const page = await ctx.newPage();

const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto(BASE + '/?nocache=smoke820', { waitUntil: 'load' });
await page.waitForFunction(() => {
  const vr = window.__vr;
  if (!vr || !vr.assetLoader) return false;
  try { return vr.assetLoader.names.every((n) => { const e = vr.assetLoader.get(n); return e && e.ready; }); } catch (e) { return false; }
}, { timeout: 90000 });

await page.evaluate(() => window.__vr.storage.setTutorialSeen());
const clicked = await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find((x) => /ENDLESS/i.test(x.textContent || ''));
  if (b) { b.click(); return (b.textContent || '').trim(); }
  return null;
});
if (!clicked) throw new Error('ENDLESS button not found');

await page.waitForFunction(() => window.__vr.world.game.state === 'PLAYING', undefined, { timeout: 10000 });
await sleep(1800);

// Check ship position is finite (no NaN) - world.ship.pos is a Vec3 with .x/.y
const shipPos = await page.evaluate(() => {
  const sp = window.__vr.world.ship.pos;
  return { x: sp.x, y: sp.y };
});

if (!Number.isFinite(shipPos.x) || !Number.isFinite(shipPos.y)) {
  throw new Error(`Ship position NaN: ${JSON.stringify(shipPos)}`);
}

// Verify no console errors
if (errors.length > 0) {
  throw new Error(`Console errors: ${errors.join('; ')}`);
}

await browser.close();

console.log('SMOKE820 PASS');
console.log(`  ship pos: ${shipPos.x.toFixed(2)}, ${shipPos.y.toFixed(2)}`);
console.log(`  console errors: ${errors.length}`);