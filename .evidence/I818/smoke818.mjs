import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';

// I818 (ST-742, R1) smoke: hit-stop on kill. The ST-081 hitStop seam is pre-existing (frame loop consumes
// it only during PLAYING); R1 adds ONE trigger in the existing kill branch (fxCount>0 gate, Nijman ~20 ms).
// The trigger lives in the event drain inside tick(), so it fires on ANY tick path incl. the DEMO PILOT
// replay (juiceTally records; the freeze value itself is discarded in REPLAY). This probe drives the
// deterministic DEMO PILOT replay (causal483 pattern) and asserts the kill.hitStop tally rises on kills
// (trigger fires) + console clean + ship position finite (no NaN). Config value kill:0.02 verified on disk.
const CHROME = 'C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe';
const OUT = 'E:/Game/.evidence/I818/';

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--force-color-profile=srgb'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });

const p = await ctx.newPage();
const C = { errors: [], warnings: [] };
p.on('console', (m) => { const t = m.type(); if (t === 'error') C.errors.push(m.text()); else if (t === 'warning') C.warnings.push(m.text()); });
p.on('pageerror', (e) => C.errors.push('pageerror: ' + e.message));
await p.goto('http://localhost:5173/?nocache=i818hs1', { waitUntil: 'load' });
await p.waitForFunction(() => !!(window.__vr && window.__vr.world), { timeout: 30000 });
await p.evaluate(() => { localStorage.clear(); });
await p.waitForTimeout(300);
const clickedReplays = await p.evaluate(() => { const b = Array.from(document.querySelectorAll('button.vr-pause-btn')).find((x) => x.textContent.trim() === 'REPLAYS'); if (b) { b.click(); return true; } return false; });
await p.waitForTimeout(180);
const clickedDemo = await p.evaluate(() => { const b = Array.from(document.querySelectorAll('#screen-replays button.vr-pause-btn')).find((x) => x.textContent.indexOf('DEMO PILOT') >= 0); if (b) { b.click(); return true; } return false; });
await p.waitForTimeout(180);
await p.keyboard.press('3');
await p.waitForTimeout(120);

// Poll until the first kill records a hitStop (trigger fires) or the run ends / timeout.
let hitStopCount = 0;
let state = 'MENU';
let polls = 0;
while (hitStopCount === 0 && polls < 100 && state !== 'GAME_OVER') {
  await p.waitForTimeout(300);
  const r = await p.evaluate(() => ({ hs: (window.__vr.juiceTally().kill || {}).hitStop || 0, state: window.__vr.world.game.state }));
  hitStopCount = r.hs;
  state = r.state;
  polls++;
}

const S = await p.evaluate(() => {
  const vr = window.__vr;
  const pos = vr.shipGroup.position;
  return {
    state: vr.world.game.state,
    killRow: vr.juiceTally().kill || null,
    ship: { x: pos.x, y: pos.y, z: pos.z }
  };
});

await p.close();
await browser.close();

const fin = (n) => typeof n === 'number' && Number.isFinite(n);
const checks = [
  ['clickedReplays', clickedReplays === true],
  ['clickedDemo', clickedDemo === true],
  ['kill.hitStop > 0 (trigger fires on kill)', hitStopCount > 0],
  ['console 0 err', C.errors.length === 0],
  ['ship x finite', fin(S.ship.x)],
  ['ship y finite', fin(S.ship.y)],
  ['ship z finite', fin(S.ship.z)]
];
let fail = 0;
for (const c of checks) { if (!c[1]) fail++; console.log((c[1] ? 'ok   ' : 'FAIL ') + c[0]); }
writeFileSync(OUT + 'smoke818.json', JSON.stringify({ hitStopCount, polls, S, console: C }, null, 1));
console.log('killRow=' + JSON.stringify(S.killRow) + ' hitStopCount=' + hitStopCount + ' polls=' + polls + ' state=' + S.state + ' console err/warn=' + C.errors.length + '/' + C.warnings.length);
console.log(fail === 0 ? 'SMOKE818 PASS' : 'SMOKE818 FAIL (' + fail + ')');
process.exit(fail === 0 ? 0 : 1);