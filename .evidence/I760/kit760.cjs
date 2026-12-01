const fs = require("fs");
const R = (p) => fs.readFileSync(p, "utf8");
const W = (p, s) => fs.writeFileSync(p, s, "utf8");
function swaps(s, from, to, want, file) {
  const n = s.split(from).length - 1;
  if (n !== want) { console.log("SWAP ASSERT FAIL " + file + " " + JSON.stringify(from.slice(0, 60)) + " n=" + n + " want=" + want); process.exit(1); }
  return s.split(from).join(to);
}
function lineSwap(s, prefix, newline, file) {
  const ls = s.split(/\r?\n/);
  const i = ls.findIndex((l) => l.startsWith(prefix));
  if (i === -1) { console.log("LINE ASSERT FAIL " + file + " " + JSON.stringify(prefix.slice(0, 60))); process.exit(1); }
  ls[i] = newline;
  return ls.join("\n");
}

// ============ run_close760.cjs ============
{
  const f = ".evidence/I760/run_close760.cjs";
  let s = R(f);
  s = lineSwap(s, "// I755 (G122.0 close, E122 CLOSED): close-gate runner",
    "// I760 (G123.0 close, E123 CLOSED): close-gate runner cloned from the I755 runner (occurrence-asserted swaps only: header, PRE-RUN comment, OUTDIR/PFDIR/harness/PRERUN-line, CLOSEGATE label). E123 = ST-709 band-2 'The Hollow' w28+ (I757, code-only) + ST-710 Distant Planet w28+ (I758, render-only zero-sim, 1 new GLB) + ST-711 Debris Gate w28+ (I759, code-only DAMAGE). Pin safety: causal483 pilot dies at wave 2 (13,350) pre-w28; causal495 arms pre-w28; playframe483 A = MENU (planet + gate hidden -> +0 draws); playframe491 B = wave 1 < 28; pwa491 static; band-2/planet/gate code all w28-gated. EXPECTED: 5 EXACT + fleet628 DOCUMENTED RE-PIN [pre-registered ST-710: 38 -> 39 GLB, 218,193 -> 219,265 t, meshes 84 -> 92 measured on disk via .evidence/I760/fleet760.cjs (planet 8 prims)].", f);
  s = lineSwap(s, "// PRE-RUN: the 6 markers",
    "// PRE-RUN: 5 EXACT markers cloned verbatim from the I751 close run outputs (causal483 368 B / causal495 2,673 B uv=3 / playframe483 6,523 B / playframe491 6,442 B / pwa491 919 B); fleet628 marker cloned from the I755 measured output (1,289 B: 38/38 GLB 218,193 t 84 meshes); E123 adds 1 GLB (planet, I758, 8 prims) + wave-gated code (band-2 w28+ I757, gate w28+ I759) -> EXPECTED: causal483 EXACT + causal495 EXACT + playframe483 EXACT + playframe491 EXACT + pwa491 EXACT + fleet628 DOCUMENTED RE-PIN WITH MEASUREMENT [39/39 GLB, 219,265 t, 4,930,960 B fleet total, meshes 92].", f);
  s = swaps(s, 'const OUTDIR = ".evidence/I755/";', 'const OUTDIR = ".evidence/I760/";', 1, f);
  s = swaps(s, 'const PFDIR = ".evidence/I755/markers/";', 'const PFDIR = ".evidence/I760/markers/";', 1, f);
  s = swaps(s, 'harness: ".evidence/I755/glbsmoke755.mjs"', 'harness: ".evidence/I760/glbsmoke760.mjs"', 1, f);
  s = lineSwap(s, '  console.log("PRERUN 6/6 markers re-verified against .evidence/I755/markers/',
    '  console.log("PRERUN 6/6 markers re-verified against .evidence/I760/markers/ (5 EXACT cloned verbatim from the I751 close run outputs: causal483 368 B / causal495 2,673 B uv=3 / playframe483 6,523 B / playframe491 6,442 B / pwa491 919 B; fleet628 marker = the I755 measured output 1,289 B [38/38 GLB 218,193 t 84 meshes]); E123 = band-2 w28+ code-only [I757] + planet w28+ render-only 1 new GLB [I758] + gate w28+ code-only [I759] -> EXPECTED: 5 EXACT + fleet628 DOCUMENTED RE-PIN [39/39 GLB 219,265 t meshes 92]; ports 4200/5173/5199 free");', f);
  s = swaps(s, "CLOSEGATE755 HARNESS PASS (6/6)", "CLOSEGATE760 HARNESS PASS (6/6)", 1, f);
  s = swaps(s, "CLOSEGATE755 HARNESS FAIL", "CLOSEGATE760 HARNESS FAIL", 1, f);
  W(f, s);
  console.log("run_close760.cjs edited OK");
}

// ============ glbsmoke760.mjs ============
{
  const f = ".evidence/I760/glbsmoke760.mjs";
  let s = R(f);
  s = lineSwap(s, "// I755 (G122.0 close, E122 CLOSED): clone of the I751 glbsmoke",
    "// I760 (G123.0 close, E123 CLOSED): clone of the I755 glbsmoke with occurrence-asserted swaps (header, OUT dir, nocache tag, json name, 4 fleet checks). E123 (I757/I758/I759): I757 band-2 'The Hollow' = CODE-ONLY; I758 +planet.glb (8 flat prims across Body/Ring/Moon nodes) -> fleet628 DOCUMENTED RE-PIN WITH MEASUREMENT: 38 -> 39 GLB, 218,193 -> 219,265 t (+1,072), meshes 84 -> 92 = +8 planet [measured on disk via .evidence/I760/fleet760.cjs: 92 prims over 39 files, 4,930,960 B fleet total]; re-verified on disk via node .evidence/I608/glbtris608.cjs = 219,265 t over 39 files. I759 Debris Gate = CODE-ONLY (no GLB).", f);
  s = swaps(s, 'const OUT = "E:/Game/.evidence/I755/";', 'const OUT = "E:/Game/.evidence/I760/";', 1, f);
  s = swaps(s, "?nocache=i755glbsmoke", "?nocache=i760glbsmoke", 1, f);
  s = lineSwap(s, 'check("38 GLB asset names present',
    'check("39 GLB asset names present (I760 (G123.0 close, E123 CLOSED) DOCUMENTED RE-PIN WITH MEASUREMENT: 38 -> 39, I758 +planet [vinish.dev CC BY 4.0, 8 flat prims across Body/Ring/Moon]; prior re-pin I755: 37 -> 38 +station [I754])", R.glbCount === 39, "n=" + R.glbCount);', f);
  s = lineSwap(s, 'check("38/38 loaded',
    'check("39/39 loaded via the vendored decoder (I760 (G123.0 close, E123 CLOSED) DOCUMENTED RE-PIN WITH MEASUREMENT: 38 -> 39)", R.readyN === 39, "ready=" + R.readyN);', f);
  s = lineSwap(s, 'check("total triangles 218,193 EXACT',
    'check("total triangles 219,265 EXACT (I760 (G123.0 close, E123 CLOSED) DOCUMENTED RE-PIN WITH MEASUREMENT: I755 218,193 -> 219,265 = +1,072 (I758 +planet: Body 320 + Ring 672 + Moon 80, per-node pins exact in tests/assetGlbs.test.js); re-verified on disk pre-run via node .evidence/I608/glbtris608.cjs = 219,265 t over 39 files)", R.totalTris === 219265, "tris=" + R.totalTris);', f);
  s = lineSwap(s, 'check("unique-geometry meshes 84',
    'check("unique-geometry meshes 92 (I760 (G123.0 close, E123 CLOSED) DOCUMENTED RE-PIN WITH MEASUREMENT: I755 84 -> 92 = +8 planet [8 flat prims, one unique geometry each]; measured on disk via .evidence/I760/fleet760.cjs = 92 prims over 39 files; the harness reports the unique-geometry count)", R.meshes === 92, "meshes=" + R.meshes);', f);
  s = swaps(s, "glbsmoke755.json", "glbsmoke760.json", 1, f);
  W(f, s);
  console.log("glbsmoke760.mjs edited OK");
}

// ============ sweep760.mjs ============
{
  const f = ".evidence/I760/sweep760.mjs";
  let s = R(f);
  s = lineSwap(s, "// I755 (G122.0 close, E122 CLOSED): 30-seed sweep band 75500",
    "// I760 (G123.0 close, E123 CLOSED): 30-seed sweep band 76000 (seeds 76000+i) = MEASUREMENT ONLY (no gates, no re-pins, no R-flags - the tuning program ENDED at E110; 10-lever set FROZEN; references: sweep755 band 75500: 30/30 died / median w10 / B56 7/30 PASS / SPLICER 6/30 / reach13 3/30 / H primary 8/30 (0.267) / deepest 75520 w15 250,314 pts). CLONE of the I755 sweep with occurrence-asserted label swaps only (band 75500 -> 76000, tag sweep755 -> sweep760, outputs sweep760.json / results760.txt, report line I760/POST-E123). POST-E123 tree: wreck w16+ [I737] / rift w20+ [I738] / band-1 haze w20+ render-only [I739] / station w20+ render-only zero-sim [I754] / storm w24+ DAMAGE [I753] / band-2 The Hollow w28+ [I757] / planet w28+ render-only [I758] / gate w28+ DAMAGE [I759] = second new damage hazard, above the median-death w10 funnel - only deep runs see strikes. The E103 (a)-(e) acceptance line is kept VERBATIM as FROZEN-metric comparability ONLY, not an acceptance.", f);
  s = swaps(s, "(_, i) => 75500 + i", "(_, i) => 76000 + i", 1, f);
  s = swaps(s, 'tag: "sweep755"', 'tag: "sweep760"', 1, f);
  s = swaps(s, '"./sweep755.json"', '"./sweep760.json"', 1, f);
  s = lineSwap(s, 'lines.push("I755 (G122.0 close, E122 CLOSED) (30 seeds 75500+i',
    'lines.push("I760 (G123.0 close, E123 CLOSED) (30 seeds 76000+i, full director, kiter, cap " + CAP + " ticks) - POST-E123 SHIPPED-tree MEASUREMENT ONLY (no gates - the tuning program ENDED at E110; 10-lever set FROZEN; reference sweep755 band 75500: 30/30 died / median w10 / B56 7/30 / SPLICER 6/30 / reach13 3/30 / H 8/30 / deepest 75520 w15 250,314 pts; POST-E123 tree: wreck w16+ [I737] / rift w20+ [I738] / band-1 haze w20+ render-only [I739] / station w20+ render-only zero-sim [I754] / storm w24+ DAMAGE [I753] / band-2 The Hollow w28+ [I757] / planet w28+ render-only [I758] / gate w28+ DAMAGE [I759] = second new damage hazard, above the w10 funnel - only deep runs see strikes); the (a)-(e) line below = FROZEN E103 metrics kept for comparability ONLY, NOT an acceptance; wave 5-6 transition diagnostics appended (REPORTED ONLY)");', f);
  s = swaps(s, '"./results755.txt"', '"./results760.txt"', 1, f);
  W(f, s);
  console.log("sweep760.mjs edited OK");
}
console.log("ALL KIT EDITS OK");
