// I769 (G125.0 close, E125 CLOSED): close-gate runner cloned from the I765 runner (occurrence-asserted swaps only: header, PRE-RUN comment, OUTDIR/PFDIR/harness/PRERUN-line, CLOSEGATE label). E125 = ST-719 Crystal Waygate band-0 (w10-19) render-only horizon anchor [I767, 1 new GLB, two-sided gate hidden w<10 / w>=20 / MENU] + ST-720 SHOCK w42+ expanding-ring DAMAGE [I768, code-only]. Pin safety: causal483 pilot dies at wave 2 (13,350) pre-w42; causal495 arms pre-w42; playframe483 A = MENU (waygate + shock hidden -> +0 draws); playframe491 B = wave 1 < 10; pwa491 static; waygate w10-19 render-only (no sim) + shock w42+ gated. EXPECTED: 5 EXACT + fleet628 DOCUMENTED RE-PIN [pre-registered I766: 40 -> 41 GLB, 220,301 -> 222,237 t, meshes 95 -> 98 measured on disk via .evidence/I769/fleet769.cjs (waygate 3 prims)].
// PRE-RUN: 5 EXACT markers cloned verbatim from the I765 close run outputs (causal483 368 B / causal495 2,673 B uv=3 / playframe483 6,523 B / playframe491 6,442 B / pwa491 919 B); fleet628 marker = the I769 pre-run measured output [41/41 GLB 222,237 t 98 meshes]; E125 adds 1 GLB (waygate, I767, 3 prims) + wave-gated code (waygate w10-19 render-only I767, shock w42+ I768) -> EXPECTED: causal483 EXACT + causal495 EXACT + playframe483 EXACT + playframe491 EXACT + pwa491 EXACT + fleet628 DOCUMENTED RE-PIN WITH MEASUREMENT [41/41 GLB, 222,237 t, meshes 98].
const { spawn } = require("child_process");
const fs = require("fs");
const http = require("http");
const OUTDIR = ".evidence/I769/";
const PFDIR = ".evidence/I769/markers/";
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
    { name: "fleet628", port: 4200, root: "dist", harness: ".evidence/I769/glbsmoke769.mjs", marker: "GLBSMOKE623 PASS" },
  ];
  for (const s of steps) { const pf = PFDIR + s.name + ".out"; if (!fs.existsSync(pf)) { console.log("PRERUN FAIL " + s.name + ": " + pf + " missing"); process.exit(2); } if (!fs.readFileSync(pf, "utf8").includes(s.marker)) { console.log("PRERUN FAIL " + s.name + ": marker missing in " + pf); process.exit(2); } }
  for (const p of [4200, 5173, 5199]) { if (await poll(p)) { console.log("PRERUN FAIL port " + p + " busy"); process.exit(2); } }
  console.log("PRERUN 6/6 markers re-verified against .evidence/I769/markers/ (5 EXACT cloned verbatim from the I765 close run outputs: causal483 368 B / causal495 2,673 B uv=3 / playframe483 6,523 B / playframe491 6,442 B / pwa491 919 B; fleet628 marker = the I769 pre-run measured output [41/41 GLB 222,237 t 98 meshes]); E125 = waygate w10-19 render-only 1 new GLB [I767] + shock w42+ code-only DAMAGE [I768] -> EXPECTED: 5 EXACT + fleet628 DOCUMENTED RE-PIN [41/41 GLB 222,237 t meshes 98]; ports 4200/5173/5199 free");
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
  console.log(allOk ? "CLOSEGATE769 HARNESS PASS (6/6)" : "CLOSEGATE769 HARNESS FAIL");
  process.exit(allOk ? 0 : 1);
})().catch((e) => { console.error("RUNNER CRASH", e); process.exit(3); });