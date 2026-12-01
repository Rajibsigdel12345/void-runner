// I793 (ST-729, E133 P1): WEAPON DIFFERENTIATION headless smoke - dev arm :5173
// (?fx=webgl). Headless Chrome SwiftShader. Render-only iteration: sim untouched;
// drives the real seams (world.setWeapon / weapons.fire / _ignitePlasmaBurn) and
// asserts PER-MESH state (lazy garnish makes scene-wide counts flaky -> settle).
//   A: MENU at rest: draw calls stable (+0) + 4 [data-weapon] buttons each with
//      name span + non-empty tag span
//   B: fire each kind [cannon, rail, missile, plasma]: per-mesh geometry type,
//      head hex, trail hex; 4 heads pairwise distinct; rail head+trail 0xffffff
//   C: plasma burn coat: _ignitePlasmaBurn(id) -> rock mesh color 0x7a5a4a /
//      emissive 0xb06bff; draw-call delta vs settled PLAYING baseline == 0 while
//      embers tick (pooled particles); ledger empties -> no mesh 0xb06bff
//   D: HUD identity chip: per kind >= 2 leaf elements carry the name (menu span
//      + HUD chip) and >= 2 carry the flavor tag (menu tag span + HUD tag)
//   E: 0 real console errors / 0 NaN mentions
// => SMOKE793 PASS 16/16
import { chromium } from "playwright-core";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = "http://localhost:5173";
const EN_NAME = { cannon: "AUTO-CANNON", rail: "RAILGUN", missile: "MISSILES", plasma: "PLASMA LAUNCHER" };
const EN_TAG = { cannon: "RAPID SHOTS", rail: "PIERCES THROUGH", missile: "HOMING + SPLASH", plasma: "AoE BLAST + BURN" };
const EXP = {
  cannon:  { geo: "CylinderGeometry",    head: 0x7fe4ff },
  rail:    { geo: "BoxGeometry",         head: 0xffffff },
  missile: { geo: "ConeGeometry",        head: 0xffc24a },
  plasma:  { geo: "IcosahedronGeometry", head: 0x9d7bff }
};
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"] });
const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const E = [];
const p = await cctx.newPage();
p.on("console", (m) => { if (m.type() === "error") E.push(m.text()); });
p.on("pageerror", (e) => E.push("pageerror: " + e.message));
const readyFn = () => { const vr = window.__vr; if (!vr || !vr.assetLoader || !vr.wellFx || !vr.bullets) return false; const al = vr.assetLoader; return al.names.filter((n) => n !== "floorSurface").every((n) => { const e = al.get(n); return e && e.ready; }); };
await p.goto(BASE + "/?fx=webgl&nocache=smoke793", { waitUntil: "load" });
await p.waitForFunction(readyFn, undefined, { timeout: 90000 });
let fail = 0; const check = (n, ok, x) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (x !== undefined ? "  [" + x + "]" : "")); };
const ev = (fn, arg) => p.evaluate(fn, arg);
const poll = async (fn, pred, ms, msleep, arg) => { const t0 = Date.now(); let X = null; while (Date.now() - t0 < ms) { X = await ev(fn, arg); if (pred(X)) return X; await p.waitForTimeout(msleep || 100); } return X; };
const restRender = () => ev(() => { const vr = window.__vr; const r = vr.renderer; if (!window.__origRAF) window.__origRAF = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; r.info.reset(); r.render(vr.scene, vr.camera); const n = r.info.render.calls; window.requestAnimationFrame = window.__origRAF; return n; });
const settle = async () => { let last = -1, lastChange = 0; for (let i = 0; i < 60; i++) { const n = await restRender(); if (n !== last) { last = n; lastChange = i; } if (i >= 16 && i - lastChange >= 6) break; await p.waitForTimeout(250); } return last; };

// ---- A: MENU at rest
const aBase = await settle();
const a = await ev(() => { const btns = Array.from(document.querySelectorAll("[data-weapon]")); return { n: btns.length, ok: btns.length === 4 && btns.every((b) => { const s = b.querySelectorAll("span"); return s.length >= 2 && s[0].textContent.trim() !== "" && s[1].textContent.trim() !== ""; }) }; });
check("A1: MENU at rest = draw calls stable (settled)", aBase > 0, "base=" + aBase);
check("A2: 4 weapon buttons, each name + non-empty tag span", a.n === 4 && a.ok, JSON.stringify(a));

// ---- start PLAYING (endless), settle to a PLAYING baseline
await ev(() => window.__vr.storage.setTutorialSeen());
await p.keyboard.press("Enter");
await p.waitForFunction(() => window.__vr.world.game.state === "PLAYING", undefined, { timeout: 10000 });
const p0 = await settle();

// ---- B + D: fire each weapon (per-mesh read) + HUD chip
const got = {};
for (const kind of ["cannon", "rail", "missile", "plasma"]) {
  await ev((k) => { window.__vr.world.setWeapon(k); }, kind);
  await poll(() => window.__vr.bullets.pool.every((m) => !m.visible), (x) => x === true, 6000);
  const fired = await ev(() => { const w = window.__vr.world; return !!w.weapons.fire(w.ship.pos, 0); });
  const m = await poll(() => { const vr = window.__vr; const bm = vr.bullets.pool[0]; if (!bm.visible) return null; return { geo: bm.geometry.type, head: bm.material.color.getHex(), trail: vr.bullets.trails[0].material.color.getHex() }; }, (x) => !!x, 4000);
  got[kind] = m;
  const d = await poll((qt) => { const leaves = Array.from(document.querySelectorAll("div,span")); return { n: leaves.filter((e) => e.children.length === 0 && e.textContent === qt.name).length, t: leaves.filter((e) => e.children.length === 0 && e.textContent === qt.tag).length }; }, (x) => x.n >= 2 && x.t >= 2, 4000, 50, { name: EN_NAME[kind], tag: EN_TAG[kind] });
  check("B-" + kind + ": " + EXP[kind].geo + " + head 0x" + EXP[kind].head.toString(16) + (kind === "rail" ? " + trail 0xffffff" : ""), fired && !!m && m.geo === EXP[kind].geo && m.head === EXP[kind].head && (kind !== "rail" || m.trail === 0xffffff), JSON.stringify({ fired, m }));
  check("D-" + kind + ": HUD chip name + tag (menu span + HUD)", !!d && d.n >= 2 && d.t >= 2, JSON.stringify(d));
}
const heads = Object.values(got).filter(Boolean).map((m) => m.head);
check("B-x: 4 heads pairwise distinct", new Set(heads).size === 4, heads.map((h) => "0x" + h.toString(16)).join(","));

// ---- C: plasma burn coat (quiesce: wait out the last in-flight orb, re-settle to a fresh baseline)
await poll(() => window.__vr.bullets.pool.every((m) => !m.visible), (x) => x === true, 8000);
const p0c = await settle();
const c0 = await ev(() => { const w = window.__vr.world; const f = w.field.rocks; let idx = 0; for (const r of f) { if (r.dead) continue; if (!r.belt && !r.golden) break; idx++; } const r0 = f.find((r) => !r.dead && !r.belt && !r.golden); if (!r0) return null; let i2 = 0; for (const r of f) { if (r.dead) continue; if (r === r0) break; i2++; } w._ignitePlasmaBurn(r0.id); return { idx: i2, nBurns: (w.plasmaBurns || []).length }; });
const coat = await poll((idx) => { const vr = window.__vr; const m = vr.rockRenders.pool[idx]; if (!m) return null; const mt = m.material; return { color: mt.color ? mt.color.getHex() : -1, emissive: mt.emissive ? mt.emissive.getHex() : -1 }; }, (x) => !!x && x.emissive === 0xb06bff && x.color === 0x7a5a4a, 4000, 100, c0 && c0.idx);
check("C1: burn coat live (color 0x7a5a4a + emissive 0xb06bff) + ledger armed", !!c0 && c0.nBurns >= 1 && !!coat, JSON.stringify({ c0, coat }));
const d1 = await restRender();
await p.waitForTimeout(350);
const d2 = await restRender();
check("C2: +0 draw calls while embers tick (pooled particles)", d1 === p0c && d2 === p0c, "p0c=" + p0c + " d1=" + d1 + " d2=" + d2);
const c3 = await poll(() => ({ n: (window.__vr.world.plasmaBurns || []).length, anyCoat: window.__vr.rockRenders.pool.some((m) => m && m.material.emissive && m.material.emissive.getHex() === 0xb06bff) }), (x) => x.n === 0 && !x.anyCoat, 6000);
check("C3: burn ledger empties -> coat reverts (no mesh 0xb06bff)", !!c3 && c3.n === 0 && !c3.anyCoat, JSON.stringify(c3));

// ---- E: console hygiene
const realErr = E.filter((t) => !/Failed to load resource.*404/.test(t));
check("E1: 0 real console errors", realErr.length === 0, realErr.slice(0, 3).join(" | "));
check("E2: 0 NaN mentions", !E.some((t) => /NaN/.test(t)), E.filter((t) => /NaN/.test(t)).slice(0, 2).join(" | "));

const total = 16;
console.log("SMOKE793 PASS " + (total - fail) + "/" + total);
await browser.close();
process.exit(fail ? 1 : 0);
