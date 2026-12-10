// I491 (ST-458, G64.0 close gate) re-tag of the I483 PWA probe (11 checks) against the I491 dist build on 5199.
import { chromium } from 'playwright-core';

const CHROME = 'C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe';
const PORT = 5199;
const BASE = 'http://127.0.0.1:' + PORT;

const results = [];
function ok(name, cond, detail) {
  results.push({ name, pass: !!cond });
  console.log((cond ? 'PASS' : 'FAIL') + ' - ' + name + (detail ? ' :: ' + detail : ''));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, tries, ms) {
  for (let i = 0; i < tries; i++) { const v = await fn(); if (v) return v; await sleep(ms); }
  return await fn();
}

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--force-color-profile=srgb'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const page = await context.newPage();
const consoleErrors = [], pageErrors = [];
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
page.on('pageerror', (e) => pageErrors.push(String(e)));

// 1) initial load - main.js registers the SW (prod-gated)
await page.goto(BASE + '/', { waitUntil: 'load' });

// 2) wait for the SW to install + activate at root scope (reliable async API)
const regInfo = await until(async () => {
  const r = await page.evaluate(async () => {
    const regs = await navigator.serviceWorker.getRegistrations();
    const x = regs[0];
    if (!x) return null;
    return { scope: x.scope, active: !!x.active, installing: x.installing && x.installing.state };
  }).catch(() => null);
  return (r && r.active) ? r : null;
}, 60, 250);
ok('sw: registration active', !!(regInfo && regInfo.active), JSON.stringify(regInfo));
ok('sw: scope is root', !!(regInfo && regInfo.scope === BASE + '/'), 'scope=' + (regInfo && regInfo.scope));

// 3) online reload: the reloaded client is created inside the (claimed) SW scope and is
//    definitively controlled, and this fully warms the runtime cache (modules + GLBs).
await page.reload({ waitUntil: 'load' });
const onlineCtrl = await until(() => page.evaluate(() => !!navigator.serviceWorker.controller).catch(() => false), 24, 250);
ok('sw: controller set on reloaded client (claimed)', onlineCtrl, 'controller=' + onlineCtrl);
const onlineVr = await until(() => page.evaluate(() => !!window.__vr).catch(() => false), 24, 250);
ok('online: page boots (__vr defined)', onlineVr);
await sleep(3000); // settle: let runtime GLB fetches land in the cache before going offline

// 4) manifest audit (GET /public/manifest.webmanifest through the SW)
try {
  const m = await page.evaluate(async () => {
    const r = await fetch('/public/manifest.webmanifest');
    return { status: r.status, ct: r.headers.get('content-type') || '', json: await r.json() };
  });
  ok('manifest: GET 200 + manifest+json', m.status === 200 && /manifest\+json/.test(m.ct), 'status=' + m.status + ' ct=' + m.ct);
  ok('manifest: display standalone', m.json.display === 'standalone', 'display=' + m.json.display);
  ok('manifest: has 512 png icon (any+maskable)', Array.isArray(m.json.icons) && m.json.icons.some(i => /512/.test(i.sizes || '') && /png/.test(i.type || '') && /any/.test(i.purpose || '') && /maskable/.test(i.purpose || '')), JSON.stringify((m.json.icons || [])));
  ok('manifest: start_url + scope', m.json.start_url === '../' && m.json.scope === '../', 'start_url=' + m.json.start_url + ' scope=' + m.json.scope); // I808 re-pin: '.' -> '../' reproducing the e351a92 manifest fix (I678-era re-pin); the I711 harness that carried it was untracked scratch pruned this session, so the I491 original + this one-token re-pin reconstruct it - marker expects PASS with start_url=../
} catch (e) { ok('manifest: fetch/parse', false, String(e)); }

// 5) offline navigation from cache
let booted = false, nanCheck = 'n/a';
try {
  await context.setOffline(true);
  await page.reload({ waitUntil: 'load' });
  booted = await until(() => page.evaluate(() => !!window.__vr).catch(() => false), 24, 250);
  ok('offline: page boots from cache (__vr defined)', booted, 'booted=' + booted);
  nanCheck = await page.evaluate(() => {
    try {
      const w = window.__vr; if (!w) return 'no __vr';
      const bad = [];
      if (w.world && w.world.position) ['x','y','z'].forEach(k => { if (!isFinite(w.world.position[k])) bad.push('world.' + k); });
      if (w.camera && w.camera.position) ['x','y','z'].forEach(k => { if (!isFinite(w.camera.position[k])) bad.push('camera.' + k); });
      return bad.length ? 'NaN:' + bad.join(',') : 'no NaN';
    } catch (e) { return 'err:' + e; }
  }).catch(() => 'err');
  ok('offline: no NaN in exposed world/camera', /no NaN/.test(nanCheck), nanCheck);
} catch (e) { ok('offline: reload from cache', false, String(e)); }

ok('console clean (0 console errors, 0 page errors)', consoleErrors.length === 0 && pageErrors.length === 0, 'consoleErr=' + consoleErrors.length + ' pageErr=' + pageErrors.length);
consoleErrors.slice(0, 6).forEach((t) => console.log('  consoleErr: ' + t));
pageErrors.slice(0, 6).forEach((t) => console.log('  pageErr: ' + t));

await browser.close();
const failed = results.filter((r) => !r.pass);
console.log('SUMMARY ' + (results.length - failed.length) + '/' + results.length + ' passed');
process.exit(failed.length ? 1 : 0);
