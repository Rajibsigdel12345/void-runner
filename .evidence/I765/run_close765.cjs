// I765 (G124.0 close, E124 CLOSED): close-gate runner cloned from the I760 runner (occurrence-asserted swaps only: header, PRE-RUN comment, OUTDIR/PFDIR/harness/PRERUN-line, CLOSEGATE label). E124 = ST-714 band-3 'The Updraft' w40+ (I762, code-only) + ST-715 wind turbine w40+ (I763, render-only zero-sim, 1 new GLB) + ST-716 Sweep w41+ (I764, code-only DAMAGE). Pin safety: causal483 pilot dies at wave 2 (13,350) pre-w40; causal495 arms pre-w40; playframe483 A = MENU (turbine + sweep hidden -> +0 draws); playframe491 B = wave 1 < 40; pwa491 static; band-3/turbine/sweep code all w40+/w41+ gated. EXPECTED: 5 EXACT + fleet628 DOCUMENTED RE-PIN [pre-registered I763: 39 -> 40 GLB, 219,265 -> 220,301 t, meshes 92 -> 95 measured on disk via .evidence/I765/fleet765.cjs (turbine 3 prims)].
// PRE-RUN: 5 EXACT markers cloned verbatim from the I760 close run outputs (causal483 368 B / causal495 2,673 B uv=3 / playframe483 6,523 B / playframe491 6,442 B / pwa491 919 B); fleet628 marker = the I765 pre-run measured output [40/40 GLB 220,301 t 95 meshes]; E124 adds 1 GLB (turbine, I763, 3 prims) + wave-gated code (band-3 w40+ I762, turbine w40+ I763, sweep w41+ I764) -> EXPECTED: causal483 EXACT + causal495 EXACT + playframe483 EXACT + playframe491 EXACT + pwa491 EXACT + fleet628 DOCUMENTED RE-PIN WITH MEASUREMENT [40/40 GLB, 220,301 t, meshes 95].
const { spawn } = require("child_process");
const fs = require("fs");
const http = require("http");
const OUTDIR = ".evidence/I765/";
const PFDIR = ".evidence/I765/markers/";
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
    { name: "fleet628", port: 4200, root: "dist", harness: ".evidence/I765/glbsmoke765.mjs", marker: "GLBSMOKE623 PASS" },
  ];
  for (const s of steps) { const pf = PFDIR + s.name + ".out"; if (!fs.existsSync(pf)) { console.log("PRERUN FAIL " + s.name + ": " + pf + " missing"); process.exit(2); } if (!fs.readFileSync(pf, "utf8").includes(s.marker)) { console.log("PRERUN FAIL " + s.name + ": marker missing in " + pf); process.exit(2); } }
  for (const p of [4200, 5173, 5199]) { if (await poll(p)) { console.log("PRERUN FAIL port " + p + " busy"); process.exit(2); } }
  console.log("PRERUN 6/6 markers re-verified against .evidence/I765/markers/ (5 EXACT cloned verbatim from the I760 close run outputs: causal483 368 B / causal495 2,673 B uv=3 / playframe483 6,523 B / playframe491 6,442 B / pwa491 919 B; fleet628 marker = the I765 pre-run measured output [40/40 GLB 220,301 t 95 meshes]); E124 = band-3 w40+ code-only [I762] + turbine w40+ render-only 1 new GLB [I763] + sweep w41+ code-only DAMAGE [I764] -> EXPECTED: 5 EXACT + fleet628 DOCUMENTED RE-PIN [40/40 GLB 220,301 t meshes 95]; ports 4200/5173/5199 free");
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
  console.log(allOk ? "CLOSEGATE765 HARNESS PASS (6/6)" : "CLOSEGATE765 HARNESS FAIL");
  process.exit(allOk ? 0 : 1);
})().catch((e) => { console.error("RUNNER CRASH", e); process.exit(3); });