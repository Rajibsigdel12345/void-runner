// I214: asset perf + memory audit (ST-214, cgs-perf-profile). Pure node -
// pins the per-asset and total geometry/memory budgets measured in the I214
// audit so a future asset pass can't silently blow the memory profile:
// total GLB size, total parsed geometry bytes, per-asset caps, triangle
// count, materials per file, and the no-unused-UV2 rule (TEXCOORD_1 must
// stay absent - it would double texture-fetch pressure for nothing).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ASSET_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets');
const CT = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const NS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

function parseGlb(buf) {
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
  const accBytes = (acc) => acc.count * NS[acc.type] * CT[acc.componentType];
  let geoBytes = 0, tris = 0, verts = 0, uv2 = 0;
  const attrs = new Set();
  const mats = new Set();
  for (const mesh of json.meshes || []) {
    for (const prim of mesh.primitives) {
      const idx = prim.indices !== undefined ? json.accessors[prim.indices] : null;
      tris += Math.floor((idx ? idx.count : 0) / 3);
      for (const [name, ai] of Object.entries(prim.attributes)) {
        const acc = json.accessors[ai];
        attrs.add(name);
        if (name === 'TEXCOORD_1') uv2 += acc.count;
        if (name === 'POSITION') verts += acc.count;
        geoBytes += accBytes(acc);
      }
      if (idx) geoBytes += accBytes(idx);
      mats.add(prim.material);
    }
  }
  return { geoBytes, tris, verts, uv2, attrs, mats: mats.size };
}

const glbs = fs.readdirSync(ASSET_DIR).filter((f) => f.endsWith('.glb')).sort();
const parsed = glbs.map((f) => ({ file: f, size: fs.statSync(path.join(ASSET_DIR, f)).size, ...parseGlb(fs.readFileSync(path.join(ASSET_DIR, f))) }));
const totalSize = parsed.reduce((a, p) => a + p.size, 0);
const totalGeo = parsed.reduce((a, p) => a + p.geoBytes, 0);
const totalTris = parsed.reduce((a, p) => a + p.tris, 0);

// FINAL fleet budgets (I561/ST-527 E76 D5 - the fleet is frozen until the next art epic
// re-registers growth WITH MEASUREMENT; caps held at the I561 measured values, headroom for the next epic):
const BUDGET = {
totalFilesKB: 4601,  // [I721 (ST-673 E116 C2) RE-PIN WITH MEASUREMENT 4640 -> 4601: -enemy_aegis 39,900 B (fleet 4,750,648 -> 4,710,748 B, C2 procedural); measured 4600.34 KiB; [I720 (ST-672 E116 C1) RE-PIN WITH MEASUREMENT 4675 -> 4640: -enemy_pulse 36,324 B (fleet 4,786,972 -> 4,750,648 B, C1 procedural); measured 4,639.30 KiB; [I716 (ST-668 E115) RE-PIN WITH MEASUREMENT 4612 -> 4675: +boss_wraith 65,124 B (fleet 4,721,848 -> 4,786,972 B); measured 4,674.78 KiB; [I715 (ST-667 E115) RE-PIN WITH MEASUREMENT 4576 -> 4612: +enemy_pulse 36,324 B (fleet 4,685,524 -> 4,721,848 B); measured 4,611.18 KiB; [I714 (ST-666 E115) RE-PIN WITH MEASUREMENT 4537 -> 4576: +enemy_aegis 39,900 B (fleet 4,645,624 -> 4,685,524 B); measured 4,575.71 KiB; [I713 (ST-665 E115) RE-PIN WITH MEASUREMENT 4496 -> 4537: +enemy_batter 42,164 B (fleet 4,603,460 -> 4,645,624 B); measured 4,536.74 KiB; [I695 (ST-650 E111+ side patch 7 legacy-4 v3 swap) RE-PIN WITH MEASUREMENT 4405 -> 4496: +92,824 B legacy-4 v3 encoded (168,488 -> 261,312 B: drone 61,272 / stinger 57,100 / flyer 60,676 / warden 82,264); measured 4,495.57 KiB (4,603,460 B); [I636 (ST-595 E93 D2 gunship v3 swap) RE-PIN WITH MEASUREMENT 4340 -> 4405: +66,524 B gunship (105,444 -> 171,968 B encoded); measured 4,404.91 KiB; [I635 (ST-594 E93 D1 phantom v7 swap) RE-PIN WITH MEASUREMENT 4282 -> 4340: +59,996 B phantom (239,140 -> 299,136 B encoded); measured 4,339.95 KiB (4,444,112 B); [I634 (ST-593 E93 ship v10 swap) RE-PIN WITH MEASUREMENT 4085 -> 4282: +ship v10 1,441,348 -> 1,642,960 B (encoded); measured 4,281.36 KiB (4,384,116 B); [I623 (ST-583 E90 D3 garnish v2 swap) RE-PIN WITH MEASUREMENT 3989 -> 4085: +98,068 B garnish (50,668 -> 148,736 B encoded); measured 4,084.48 KiB (4,182,504 B); [I622 (ST-582 E90 D2 Archon v2 swap) RE-PIN WITH MEASUREMENT 3811 -> 3989: +182,884 B archon (58,916 -> 241,800 B encoded); measured 3,988.71 KiB (4,084,436 B); [I621 (ST-581 E90 D1 rock v13 swap) RE-PIN WITH MEASUREMENT 3476 -> 3811: +342,608 B rocks (345,408 -> 688,016 B encoded); measured 3,810.11 KiB (3,901,552 B); [I618 (ST-579 E89 D5 beacon v3 swap) RE-PIN WITH MEASUREMENT 3394 -> 3476: +84,072 B beacon (88,204 -> 172,276 B encoded); measured 3,475.53 KiB (3,558,944 B); [I617 (ST-579 E89 D4 sweeper v4 swap) RE-PIN WITH MEASUREMENT 3333 -> 3394: +61,976 B sweeper (54,220 -> 116,196 B encoded); measured 3,393.43 KiB (3,474,872 B); [I616 (ST-579 E89 D3 bulwark v3 swap) RE-PIN WITH MEASUREMENT 3237 -> 3333: +98,992 B bulwark (84,860 -> 183,852 B encoded); measured 3,332.91 KiB (3,412,896 B); [I615 (ST-579 E89 D2 hauler v4 swap) RE-PIN WITH MEASUREMENT 3107 -> 3237: +132,916 B hauler (139,040 -> 271,956 B encoded); measured 3,236.23 KiB (3,313,904 B); [I614 (ST-579 E89 D1 phantom v6 swap) RE-PIN WITH MEASUREMENT 3033 -> 3107: +75,256 B phantom (163,884 -> 239,140 B encoded); measured 3,106.43 KiB (3,180,988 B); [I613 (ST-578 E89 boss v3 swap) RE-PIN WITH MEASUREMENT 2972 -> 3033: +62,988 B boss (17,008 -> 79,996 B encoded); measured 3,032.94 KiB (3,105,732 B); [I612 (ST-577 E89 ship v9 swap) RE-PIN WITH MEASUREMENT 2668 -> 2972: +ship v9 1,130,488 -> 1,441,348 B (encoded); measured 2,971.43 KiB (3,042,744 B); [I609 (ST-574 E88) RE-PIN WITH MEASUREMENT 4328 -> 2668: meshopt fleet 4,431,160 -> 2,731,884 B; measured 2,667.86 KiB; [I593 (ST-560 E84 legacy-4 v2 swap) RE-PIN WITH MEASUREMENT 4563 -> 4328: -241,108 B legacy-4 v2 (482,704 -> 241,596 B); measured 4,327.30 KiB (4,431,160 B); cap = the AGENTS contract 4,328 KiB (4,431,160 B) so the measured IS the cap; prior I587: 4,562.76 KiB (4,672,268 B)]
  totalGeoKB: 7644,    // [I721 (ST-673 E116 C2) RE-PIN WITH MEASUREMENT 7694 -> 7644: -50,760 B aegis logical geometry (7,877,886 -> 7,827,126 B); measured 7643.68 KiB by the test own parse (ceiling = ceil(measured)); [I720 (ST-672 E116 C1) RE-PIN WITH MEASUREMENT 7734 -> 7694: -41,544 B pulse logical geometry (7,919,430 -> 7,877,886 B); measured 7,693.25 KiB by the test own parse (ceiling = ceil(measured)); [I716 (ST-668 E115) RE-PIN WITH MEASUREMENT 7655 -> 7734: +81,576 B wraith logical geometry (7,837,854 -> 7,919,430 B); measured 7,733.82 KiB by the test own parse (ceiling = ceil(measured)); [I715 (ST-667 E115) RE-PIN WITH MEASUREMENT 7614 -> 7655: +51,544 B pulse logical geometry (7,796,310 -> 7,837,854 B); measured 7,654.15 KiB by the test own parse (ceiling = ceil(measured)); [I714 (ST-666 E115) RE-PIN WITH MEASUREMENT 7565 -> 7614: +enemy_aegis logical geometry (7,745,550 -> 7,796,310 B); measured 7,613.58 KiB by the test own parse (ceiling = ceil(measured)); [I713 (ST-665 E115) RE-PIN WITH MEASUREMENT 7512 -> 7565: +enemy_batter logical geometry (7,691,526 -> 7,745,550 B); measured 7,564.01 KiB by the test own parse (ceiling = ceil(measured)); [I695 (ST-650 E111+ side patch 7 legacy-4 v3 swap) RE-PIN WITH MEASUREMENT 7373 -> 7512: legacy-4 v3 logical geometry growth; measured 7,511.26 KiB (7,691,526 B) by the test's own parse (ceiling = ceil(measured)); [I636 (ST-595 E93 D2 gunship v3 swap) RE-PIN WITH MEASUREMENT 7230 -> 7373: +66,512 B gunship logical geometry (100,640 -> 167,152 B); measured 7,372.154 KiB by the test's own parse (ceiling = ceil(measured)); [I635 (ST-594 E93 D1 phantom v7 swap) RE-PIN WITH MEASUREMENT 7110 -> 7230: +122,772 B phantom logical geometry (7,280,070 -> 7,402,842 B); measured 7,229.34 KiB; [I634 (ST-593 E93 ship v10 swap) RE-PIN WITH MEASUREMENT 6872 -> 7110: +243,696 B ship v10 logical geometry (7,036,374 -> 7,280,070 B); measured 7,109.44 KiB; [I623 (ST-583 E90 D3 garnish v2 swap) RE-PIN WITH MEASUREMENT 6679 -> 6872: +197,148 B garnish logical geometry; measured 6,871.46 KiB (7,036,374 B); [I622 (ST-582 E90 D2 Archon v2 swap) RE-PIN WITH MEASUREMENT 6253 -> 6679: +436,320 B archon logical geometry; measured 6,678.93 KiB (6,839,226 B); [I621 (ST-581 E90 D1 rock v13 swap) RE-PIN WITH MEASUREMENT 5797 -> 6253: +467,592 B rocks logical geometry (5,935,314 -> 6,402,906 B); measured 6,252.84 KiB; [I618 (ST-579 E89 D5 beacon v3 swap) RE-PIN WITH MEASUREMENT 5628 -> 5797: +173,160 B beacon logical geometry (205,020 -> 378,180 B); measured 5,796.21 KiB (5,935,314 B); [I617 (ST-579 E89 D4 sweeper v4 swap) RE-PIN WITH MEASUREMENT 5481 -> 5628: +149,868 B sweeper logical geometry (126,732 -> 276,600 B); measured 5,627.10 KiB (5,762,154 B); [I616 (ST-579 E89 D3 bulwark v3 swap) RE-PIN WITH MEASUREMENT 5242 -> 5481: +245,268 B bulwark logical geometry (187,620 -> 432,888 B); measured 5,480.75 KiB (5,612,286 B); [I615 (ST-579 E89 D2 hauler v4 swap) RE-PIN WITH MEASUREMENT 4939 -> 5242: +310,368 B hauler logical geometry (287,124 -> 597,492 B); measured 5,241.23 KiB (5,367,018 B); [I614 (ST-579 E89 D1 phantom v6 swap) RE-PIN WITH MEASUREMENT 4791 -> 4939: +150,768 B phantom logical geometry (339,384 -> 490,152 B); measured 4,938.13 KiB (5,056,650 B); [I613 (ST-578 E89 boss v3 swap) RE-PIN WITH MEASUREMENT 4649 -> 4791: +147,896 B boss logical geometry (4,759,986 -> 4,905,882 B); measured 4,790.90 KiB; [I612 (ST-577 E89 ship v9 swap) RE-PIN WITH MEASUREMENT 4261 -> 4649: +497,710 B v9 logical geometry (4,262,276 -> 4,759,986 B); measured 4,648.42 KiB; [I593 (ST-560 E84 legacy-4 v2 swap) RE-PIN WITH MEASUREMENT 4500 -> 4261: -241,044 B v2 geometry (4,603,320 -> 4,362,276 B); measured 4,260.04 KiB; headroom 0.96 KB; prior I587: 4,495.43 KB (4,603,320 B)]
  perFileKB: 1605,      // [I634 (ST-593 E93 ship v10 swap) RE-PIN WITH MEASUREMENT 1408 -> 1605: max = ship.glb 1,604.45 KB (1,642,960 B encoded); [I612 (ST-577 E89 ship v9 swap) RE-PIN WITH MEASUREMENT 1105 -> 1408: max = ship.glb 1,407.57 KB (1,441,348 B encoded); [I609 (ST-574 E88) RE-PIN WITH MEASUREMENT 1400 -> 1105: max = ship.glb 1,103.99 KB (1,130,488 B compressed); I587: ship v8 raw 1,370.02 KB]; [I587 (ST-554 E83 ship v8 swap) RE-PIN WITH MEASUREMENT 760 -> 1400: max = ship.glb 1,370.02 KB (1,402,896 B); headroom 29.98 KB; max non-ship stays wasp 302.77 KB (310,036 B); prior I541: 760 (ship v7 722.67 KB)]
  totalTris: 212125,    // [I721 (ST-673 E116 C2) RE-PIN WITH MEASUREMENT 214,171 -> 212,125: -2,046 t aegis (Body 1630 + Shield 416 post-GLB); measured 212,125 t (the measured IS the cap); [I720 (ST-672 E116 C1) RE-PIN WITH MEASUREMENT 215,899 -> 214,171: -1,728 t pulse (Core 1408 + Ring 320 post-GLB); measured 214,171 t (the measured IS the cap); [I716 (ST-668 E115) RE-PIN WITH MEASUREMENT 212,605 -> 215,899: +3,294 t wraith (Hull 2198 + Crown 688 + Core 408 post-GLB); measured 215,899 t (the measured IS the cap); [I715 (ST-667 E115) RE-PIN WITH MEASUREMENT 210,877 -> 212,605: +1,728 t pulse (Core 1408 + Ring 320 post-GLB); measured 212,605 t (the measured IS the cap); [I714 (ST-666 E115) RE-PIN WITH MEASUREMENT 208,831 -> 210,877: +2,046 t aegis (Body 1630 + Shield 416 post-GLB); measured 210,877 t (the measured IS the cap); [I713 (ST-665 E115) RE-PIN WITH MEASUREMENT 206,655 -> 208,831: +2,176 t batter (Hull 1796 + Barrel 380 post-GLB); measured 208,831 t (the measured IS the cap); [I695 (ST-650 E111+ side patch 7 legacy-4 v3 swap) RE-PIN WITH MEASUREMENT 201,245 -> 206,655: +5,410 t legacy-4 v3 (9,030 -> 14,440 t post-GLB: drone 3,224 / stinger 3,644 / flyer 3,594 / warden 3,978); measured 206,655 t (the measured IS the cap); [I636 (ST-595 E93 D2 gunship v3 swap) RE-PIN WITH MEASUREMENT 199,239 -> 201,245: +2,006 t gunship (2,906 -> 4,912 t post-GLB); measured 201,245 t (the measured IS the cap); [I635 (ST-594 E93 D1 phantom v7 swap) RE-PIN WITH MEASUREMENT 197,665 -> 199,239: +1,574 t phantom (6,656 -> 8,230 t post-GLB); measured 199,239 t (the measured IS the cap); [I634 (ST-593 E93 ship v10 swap) RE-PIN WITH MEASUREMENT 189,495 -> 197,665: +11,574 t ship v10 (82,151 -> 90,321 t post-GLB; build-space 93,730 t, GLTF export dedupe -3,409); measured 197,665 t (the measured IS the cap); [I623 (ST-583 E90 D3 garnish v2 swap) RE-PIN WITH MEASUREMENT 186,253 -> 189,495: +3,242 t garnish (measured 189,495 t); [I622 (ST-582 E90 D2 Archon v2 swap) RE-PIN WITH MEASUREMENT 178,621 -> 186,253: +7,638 t archon (3,108 -> 10,740 t); measured 186,253 t (the measured IS the cap); [I621 (ST-581 E90 D1 rock v13 swap) RE-PIN WITH MEASUREMENT 159,141 -> 178,621: +19,480 t rocks (18,120 -> 37,600 t); measured 178,621 t (the measured IS the cap); [I618 (ST-579 E89 D5 beacon v3 swap) RE-PIN WITH MEASUREMENT 157,455 -> 159,141: +1,675 t beacon (3,144 -> 4,830 t); measured 159,141 t (the measured IS the cap); [I617 (ST-579 E89 D4 sweeper v4 swap) RE-PIN WITH MEASUREMENT 155,397 -> 157,455: +2,058 t sweeper (1,946 -> 4,004 t); measured 157,455 t (the measured IS the cap); [I616 (ST-579 E89 D3 bulwark v3 swap) RE-PIN WITH MEASUREMENT 151,149 -> 155,397: +4,248 t bulwark (3,160 -> 7,408 t); measured 155,397 t (the measured IS the cap); [I615 (ST-579 E89 D2 hauler v4 swap) RE-PIN WITH MEASUREMENT 147,151 -> 151,149: +3,998 t hauler (3,724 -> 7,722 t); measured 151,149 t (the measured IS the cap); [I614 (ST-579 E89 D1 phantom v6 swap) RE-PIN WITH MEASUREMENT 145,039 -> 147,151: +2,112 t phantom (4,544 -> 6,656 t); measured 147,151 t (the measured IS the cap); [I613 (ST-578 E89 boss v3 swap) RE-PIN WITH MEASUREMENT 143,085 -> 145,039: +1,954 t boss (398 -> 2,352 t); measured 145,039 t (the measured IS the cap); [I612 (ST-577 E89 ship v9 swap) RE-PIN WITH MEASUREMENT 123,188 -> 143,085: +19,897 t ship v9 (62,254 -> 82,151 t); measured 143,085 t (the measured IS the cap); [I593 (ST-560 E84 legacy-4 v2 swap) RE-PIN WITH MEASUREMENT 120,732 -> 123,188: +2,456 t legacy-4 v2 (6,574 -> 9,030 t); measured 123,188 t; cap = the AGENTS contract 123,188 t (the measured IS the cap); prior I587: 120,732 t]
  perFileMats: 5,      // [I561 (ST-527 E76 D5) RE-PIN WITH MEASUREMENT 4 -> 5: max = enemy_hauler.glb 5 part bakes (hull/sponsonL/sponsonR/hatch/stack); prior max = enemy_sentry.glb 4 part bakes; ship stays 3]
};

test('exactly 36 GLB assets (34 models + arena ring) (I451 -> I721)', () => {
  assert.equal(glbs.length, 36); // I220: +warden, I235: +stinger, I240: +flyer, I344: +comet, I410: +debris chunk+sliver, I420: +B-variant rocks L/M/S (21 -> 24), I451: +enemy hunter+gunship (24 -> 26), I482 (ST-449): +enemy sentry+wasp (26 -> 28), I516 (ST-482): +enemy phantom+bulwark (28 -> 30), I517 (ST-483): +enemy hauler (30 -> 31), I552 (ST-518 E75 D3): +enemy sweeper+beacon (31 -> 33), I553 (ST-519 E75 D4): +boss archon (33 -> 34), I713 (ST-665 E115): +enemy batter (34 -> 35), I714 (ST-666 E115): +enemy aegis (35 -> 36), I715 (ST-667 E115): +enemy pulse (36 -> 37), I716 (ST-668 E115): +boss wraith (37 -> 38), I720 (ST-672 E116 C1): -enemy pulse (38 -> 37, procedural), I721 (ST-673 E116 C2): -enemy aegis (37 -> 36, procedural)
});

test('total GLB file size within budget', () => {
  assert.ok(totalSize <= BUDGET.totalFilesKB * 1024, totalSize / 1024 + ' KB > ' + BUDGET.totalFilesKB + ' KB');
});

test('total parsed geometry within budget', () => {
  assert.ok(totalGeo <= BUDGET.totalGeoKB * 1024, totalGeo / 1024 + ' KB > ' + BUDGET.totalGeoKB + ' KB');
});

test('per-asset file size within budget', () => {
  for (const p of parsed) assert.ok(p.size <= BUDGET.perFileKB * 1024, p.file + ' ' + p.size / 1024 + ' KB exceeds ' + BUDGET.perFileKB + ' KB');
});

test('total triangle count across all assets within budget', () => {
  assert.ok(totalTris <= BUDGET.totalTris, totalTris + ' > ' + BUDGET.totalTris);
});

test('no GLB carries a second UV channel (TEXCOORD_1)', () => {
  for (const p of parsed) assert.equal(p.uv2, 0, p.file + ' has TEXCOORD_1');
});

test('materials per GLB within budget', () => {
  for (const p of parsed) assert.ok(p.mats <= BUDGET.perFileMats, p.file + ' ' + p.mats + ' materials');
});

test('every GLB has POSITION + NORMAL (render layer assumes both)', () => {
  for (const p of parsed) {
    assert.ok(p.attrs.has('POSITION'), p.file + ' missing POSITION');
    assert.ok(p.attrs.has('NORMAL'), p.file + ' missing NORMAL');
  }
});

test('COLOR_0 only on the mottled rocks + boss + ship + enemy bodies + pickup emblems + warden hull/armor + arena ring + debris shards (in-code materials read it; others must not carry it)', () => { // I282: + enemy value bakes; I288/ST-272: + pickup emblem value bakes; I289/ST-273: + warden hull/armor value bakes; I299/ST-281: + arena ring value bake
  const withColor = parsed.filter((p) => p.attrs.has('COLOR_0')).map((p) => p.file).sort();
  assert.deepEqual(withColor, ['arena_ring.glb', 'asteroid_L.glb', 'asteroid_L_B.glb', 'asteroid_M.glb', 'asteroid_M_B.glb', 'asteroid_S.glb', 'asteroid_S_B.glb', 'asteroid_comet.glb', 'boss.glb', 'boss_archon.glb', 'boss_wraith.glb', 'debris_chunk.glb', 'debris_sliver.glb', 'drone.glb', 'enemy_batter.glb', 'enemy_beacon.glb', 'enemy_bulwark.glb', 'enemy_gunship.glb', 'enemy_hauler.glb', 'enemy_hunter.glb', 'enemy_phantom.glb', 'enemy_sentry.glb', 'enemy_sweeper.glb', 'enemy_wasp.glb', 'flyer.glb', 'powerup_bomb.glb', 'powerup_magnet.glb', 'powerup_overdrive.glb', 'powerup_rapid.glb', 'powerup_shield.glb', 'powerup_slowmo.glb', 'powerup_spread.glb', 'ship.glb', 'stinger.glb', 'warden.glb']); // I299/ST-281: + arena ring value bake (16 -> 17); I289/ST-273 warden (stinger core + flyer dome stay emissive-driven); I410: + debris chunk/sliver (18 -> 20); I420: + B-variant rocks L/M/S (20 -> 23); I451/ST-421: + enemy hunter/gunship hull bakes (23 -> 25); I482/ST-449: + enemy sentry (hull bake + barrel identity) + wasp hull bake (25 -> 27); I516/ST-482: + enemy phantom (4-node value bakes) + bulwark (3-node value bakes) (27 -> 29); I517/ST-483: + enemy hauler (5-node value bakes) (29 -> 30); I552/ST-518 (E75 D3): + enemy sweeper (3-node value bakes) + beacon (3-node value bakes) (30 -> 32); I553/ST-519 (E75 D4): + boss archon (3-node value bakes) (32 -> 33); I713/ST-665 (E115): + enemy batter (2-node value bake) (33 -> 34); I714/ST-666 (E115): + enemy aegis (2-node value bake) (34 -> 35); I715/ST-667 (E115): + enemy pulse (2-node value bake) (35 -> 36); I716/ST-668 (E115): + boss wraith (3-node value bake) (36 -> 37); I720/ST-672 (E116 C1): - enemy pulse (2-node value bake) (37 -> 36); I721/ST-673 (E116 C2): - enemy aegis (2-node value bake) (36 -> 35)
});
