// SMOKE820: V5 boss readability camera dolly bossRimScale swap
// Verifies: game boots, runs PLAYING, no console errors, no NaN.
// The bossRimScale swap gate (main.js L1652) is render-only and only fires when boss.alive;
// this test just verifies the game still boots and runs (wave 1 has no boss, swap gate stays dormant).
import { chromium } from 'playwright-core';

const PORT = 5173;
const url = `http://localhost:${PORT}/`;

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

const errors = [];
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
page.on('pageerror', err => errors.push(err.message));

await page.goto(url, { waitUntil: 'networkidle' });

// Wait for boot + assets loaded
await page.waitForFunction(() => {
  const vr = window.__vr;
  if (!vr || !vr.assetLoader) return false;
  try { return vr.assetLoader.names.every((n) => { const e = vr.assetLoader.get(n); return e && e.ready; }); } catch (e) { return false; }
}, { timeout: 90000 });

// Click ENDLESS to start gameplay
await page.click('text=ENDLESS');
await page.waitForFunction(() => window.__vr.world.state === 'PLAYING', { timeout: 5000 });

// Let the game run for a few seconds
await page.waitForTimeout(2000);

// Check ship position is finite (no NaN)
const shipPos = await page.evaluate(() => {
  const ship = window.__vr.world.ship;
  return { x: ship.pos.x, y: ship.pos.y, z: ship.pos.z };
});

if (!Number.isFinite(shipPos.x) || !Number.isFinite(shipPos.y) || !Number.isFinite(shipPos.z)) {
  throw new Error(`Ship position NaN: ${JSON.stringify(shipPos)}`);
}

// Verify no console errors
if (errors.length > 0) {
  throw new Error(`Console errors: ${errors.join('; ')}`);
}

await browser.close();

console.log('SMOKE820 PASS');
console.log(`  ship pos: ${shipPos.x.toFixed(2)}, ${shipPos.y.toFixed(2)}, ${shipPos.z.toFixed(2)}`);
console.log(`  console errors: ${errors.length}`);