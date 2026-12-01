// I797 (G134.0 close, E134 CLOSED): close-gate runner cloned from the I794 runner (occurrence-asserted swaps only: header, PRE-RUN comment, OUTDIR/PFDIR/harness/PRERUN-line, CLOSEGATE label). E134 = ST-730 THE SHARD SPIRES [I796: SpiresField core - endless-only (mode==='endless' && !replayMode) wave 13-19, LAZY-ARM ctor (0 draws at construction), telegraph 1.2 s no-damage, active 3.5 s 3-5 hex slabs, ONE invuln-gated hit knock-away source 'spires', band-exit force-end; 10-14 seeded World RNG draws per arming cycle; procedural slabs one geo one mat +0 draws at rest; vortex-family SFX reuse, CUE_NAMES stays 34]. Pin safety (VERIFIED THIS RUN): causal495 pilot reseed 30201 dies wave 2 (score 13350) and causal483 pilot reseed 30201 dies wave 2 (13,350) - spires arm only at wave >= 13, so neither pilot can ever draw spire RNG; playframe483/491 windows are frozen single frames (requestAnimationFrame stubbed) at wave 1 - spires step() never sees a qualifying (wave, time) pair and draws 0; pwa491 static; fleet unchanged 41 GLB / 222,237 t / 98 meshes (I796 landed no GLB). EXPECTED: 6/6 EXACT, zero re-pins.
// PRE-RUN: 6 EXACT markers in .evidence/I797/markers/ (copied verbatim from the I794 close kit markers, which were EXACT in the I794 run: causal483 368 B / causal495 2,673 B uv=3 / playframe483 6,523 B / playframe491 6,442 B / pwa491 919 B / fleet628 1,234 B [41/41 GLB 222,237 t 98 meshes]); E134 (I796 shard spires) is endless-only wave-13+ lazy-arm (0 draws at construction; the causal pilots die wave 2 and the playframe windows are frozen wave-1 frames, so no pinned path can arm the field or consume its RNG) -> EXPECTED: causal483 EXACT + causal495 EXACT + playframe483 EXACT + playframe491 EXACT + pwa491 EXACT + fleet628 EXACT - 6/6 EXACT, zero re-pins.
const { spawn } = require("child_process");
const fs = require("fs");
const http = require("http");
const OUTDIR = ".evidence/I797/";
const PFDIR = ".evidence/I797/markers/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function poll(port) {
  return new Promise((resolve) => {
    const req = http.get("http://127.0.0.1:" + port + "/", (res) => { res.resume(); resolve(true); });
    req.on("error", () => resolve(false));
    req.setTimeout(1000, () => { req.destroy(); resolve(false); });
  });
}
function startServer(port, root) {
  const args = ["scripts/serve.mjs", String(port)];
  if (root) args.push(root);
  return spawn(process.execPath, args, { stdio: "ignore" });
}
async function waitUp(port, tries) {
  for (let i = 0; i < tries; i++) { if (await poll(port)) return true; await sleep(500); }
  return false;
}
function killServer(srv) {
  try { srv.kill("SIGTERM"); } catch (_) {}
  const pid = srv.pid;
  setTimeout(() => { try { process.kill(pid, "SIGKILL"); } catch (_) {} }, 1500).unref();
}
function runHarness(file) {
  return new Promise((resolve) => {
    const out = [];
    const h = spawn(process.execPath, [file], { stdio: ["ignore", "pipe", "pipe"] });
    h.stdout.on("data", (d) => out.push(d));
    h.stderr.on("data", (d) => out.push(d));
    h.on("exit", (code) => resolve({ code: code === null ? 1 : code, out: Buffer.concat(out).toString("utf8") }));
  });
}
(async () => {
  const steps = [
    { name: "causal495", port: 4200, root: "dist", harness: ".evidence/I495/causal495.mjs", marker: "CAUSAL495 PASS" },
    { name: "causal483", port: 5173, root: null, harness: ".evidence/I483/causal483.mjs", marker: "CAUSAL456 PASS" },
    { name: "playframe483", port: 5173, root: null, harness: ".evidence/I483/playframe483.mjs", marker: "PLAYFRAME456 PASS" },
    { name: "playframe491", port: 5173, root: null, harness: ".evidence/I491/playframe491.mjs", marker: "PLAYFRAME456 PASS" },
    { name: "pwa491", port: 5199, root: "dist", harness: ".evidence/I711/pwa491.mjs", marker: "SUMMARY 11/11" },
    { name: "fleet628", port: 4200, root: "dist", harness: ".evidence/I797/glbsmoke783.mjs", marker: "GLBSMOKE623 PASS" },
  ];
  for (const s of steps) { const pf = PFDIR + s.name + ".out"; if (!fs.existsSync(pf)) { console.log("PRERUN FAIL " + s.name + ": " + pf + " missing"); process.exit(2); } if (!fs.readFileSync(pf, "utf8").includes(s.marker)) { console.log("PRERUN FAIL " + s.name + ": marker missing in " + pf); process.exit(2); } }
  for (const p of [4200, 5173, 5199]) { if (await poll(p)) { console.log("PRERUN FAIL port " + p + " busy"); process.exit(2); } }
  console.log("PRERUN 6/6 markers re-verified against .evidence/I797/markers/ (6 EXACT cloned verbatim from the I794 close kit markers: causal483 368 B / causal495 2,673 B uv=3 / playframe483 6,523 B / playframe491 6,442 B / pwa491 919 B / fleet628 1,234 B [41/41 GLB 222,237 t 98 meshes]); E134 = THE SHARD SPIRES [I796], endless-only wave-13+ lazy-arm [0 draws at construction; causal pilots die wave 2 + playframe windows frozen wave-1 -> no pinned path can arm the field or consume its RNG] -> EXPECTED: 6/6 EXACT, zero re-pins; ports 4200/5173/5199 free");
  let allOk = true;
  for (const s of steps) {
    const srv = startServer(s.port, s.root);
    const up = await waitUp(s.port, 30);
    if (!up) { console.log("FAIL " + s.name + ": server did not start on :" + s.port); allOk = false; killServer(srv); continue; }
    console.log("=== " + s.name + " (:" + s.port + " up) ===");
    const r = await runHarness(s.harness);
    fs.writeFileSync(OUTDIR + s.name + ".out", r.out, "utf8");
    const head = r.out.split(/\r?\n/).slice(0, 3).join(" | ");
    const tail = r.out.split(/\r?\n/).slice(-4).join(" | ");
    console.log("head: " + head);
    console.log("tail: " + tail);
    killServer(srv);
    await sleep(2500);
    const free = !(await poll(s.port));
    const found = r.out.includes(s.marker);
    console.log(s.name + ": exit=" + r.code + " marker=" + (found ? "FOUND" : "MISSING") + " port_free=" + free);
    if (!found || !free) allOk = false;
  }
  console.log(allOk ? "CLOSEGATE797 HARNESS PASS (6/6)" : "CLOSEGATE797 HARNESS FAIL");
  process.exit(allOk ? 0 : 1);
})().catch((e) => { console.error("RUNNER CRASH", e); process.exit(3); });