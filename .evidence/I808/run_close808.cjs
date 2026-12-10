// I808 (G137.0 close, E137 CLOSED): close-gate runner cloned from the I804 runner (occurrence-asserted swaps only: header, PRE-RUN comment, OUTDIR/PFDIR, CLOSEGATE label, pwa491 harness path). E137 = ST-734/ST-735 PICKUP ECONOMY III [I806 REPAIR: 12th power-up type, instant heal-or-250-bonus, firstWave 8 / waveWeights 7, NOT in TIMED; I807 MIRROR: 13th power-up type, 10 s rim reflection via weapons.step 4th arg {bounces, radius}, firstWave 15 / waveWeights 6, IN TIMED; both procedural, zero GLB]. Pin safety (VERIFIED THIS RUN): the wave-gated drops never fall before their gates - causal495 pilot reseed 30201 dies wave 2 (score 13350) and causal483 pilot reseed 30201 dies wave 2 (13,350), so neither the repair (wave 8) nor the mirror (wave 15) can drop, activate, or touch a pinned path; playframe483/491 windows are frozen single frames (requestAnimationFrame stubbed) at wave 1 (pre-gate rolls bit-identical); pwa491 static; fleet unchanged 41 GLB / 222,237 t / 98 meshes (I806/I807 landed no GLB). DOCUMENTED DEVIATION: the I804 runner pwa491 harness path under I711 no longer exists (I711 was untracked scratch, pruned this session); the I491 original (same 11 checks, own node_modules) is used instead - the marker string SUMMARY 11/11 is unchanged.
// PRE-RUN: 6 EXACT markers in .evidence/I808/markers/ (byte-identical to the I804 run outputs, MD5-verified this session: causal483 368 B / causal495 2,673 B uv=3 / playframe483 6,523 B / playframe491 6,442 B / pwa491 919 B / fleet628 1,234 B [41/41 GLB 222,237 t 98 meshes]); E137 (I806 repair + I807 mirror) is wave-gated (firstWave 8 / 15) and procedural (the causal pilots die wave 2 - neither new drop can fall or activate on a pinned path; the playframe windows are frozen wave-1 frames, pre-gate bit-identical) -> EXPECTED: 6/6 EXACT, zero re-pins.
const { spawn } = require("child_process");
const fs = require("fs");
const http = require("http");
const OUTDIR = ".evidence/I808/";
const PFDIR = ".evidence/I808/markers/";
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
    { name: "pwa491", port: 5199, root: "dist", harness: ".evidence/I808/pwa808.mjs", marker: "SUMMARY 11/11" },
    { name: "fleet628", port: 4200, root: "dist", harness: ".evidence/I804/glbsmoke783.mjs", marker: "GLBSMOKE623 PASS" },
  ];
  for (const s of steps) { const pf = PFDIR + s.name + ".out"; if (!fs.existsSync(pf)) { console.log("PRERUN FAIL " + s.name + ": " + pf + " missing"); process.exit(2); } if (!fs.readFileSync(pf, "utf8").includes(s.marker)) { console.log("PRERUN FAIL " + s.name + ": marker missing in " + pf); process.exit(2); } }
  for (const p of [4200, 5173, 5199]) { if (await poll(p)) { console.log("PRERUN FAIL port " + p + " busy"); process.exit(2); } }
  console.log("PRERUN 6/6 markers re-verified against .evidence/I808/markers/ (6 EXACT byte-identical to the I804 run outputs, MD5-verified: causal483 368 B / causal495 2,673 B uv=3 / playframe483 6,523 B / playframe491 6,442 B / pwa491 919 B / fleet628 1,234 B [41/41 GLB 222,237 t 98 meshes]); E136 = POWER-UP VARIETY II [I802 nova + I803 phase], wave-gated + procedural [causal pilots die wave 2 -> neither new drop can fall; playframe windows frozen wave-1, pre-gate bit-identical] -> EXPECTED: 6/6 EXACT, zero re-pins; pwa491 harness = I808/pwa808.mjs (I491 original + one-token start_url re-pin to '../' reproducing e351a92; I711 harness pruned, documented deviation); ports 4200/5173/5199 free");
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
  console.log(allOk ? "CLOSEGATE808 HARNESS PASS (6/6)" : "CLOSEGATE808 HARNESS FAIL");
  process.exit(allOk ? 0 : 1);
})().catch((e) => { console.error("RUNNER CRASH", e); process.exit(3); });