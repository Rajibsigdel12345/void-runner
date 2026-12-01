const fs = require("fs"); const crypto = require("crypto");
const { MeshoptEncoder } = require("E:/Game/node_modules/meshoptimizer/meshopt_encoder.js");
const MeshoptDecoder = require("E:/Game/node_modules/meshoptimizer/meshopt_decoder.cjs");
const IN = "E:/Game/.evidence/I758/planet_repacked.glb";
const OUT = "E:/Game/assets/planet.glb";
const CEILING = 100000;
function parseGLB(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error("bad magic");
  const ver = buf.readUInt32LE(4); const jsonLen = buf.readUInt32LE(12), jsonOff = 20;
  let off = jsonOff + jsonLen, bin = null;
  while (off < buf.length) { const clen = buf.readUInt32LE(off), ctyp = buf.readUInt32LE(off + 4);
    if (ctyp === 0x004e4942) bin = buf.subarray(off + 8, off + 8 + clen); off += 8 + clen; }
  return { ver, json: JSON.parse(buf.subarray(jsonOff, jsonOff + jsonLen).toString("utf8")), bin };
}
function pad4(n) { return (n + 3) & ~3; }
function buildGLB(jsonStr, binBytes) {
  const jsonP = Buffer.from(jsonStr, "utf8"); const jp = Buffer.alloc(pad4(jsonP.length), 0x20); jsonP.copy(jp);
  const bp = Buffer.alloc(pad4(binBytes.length)); binBytes.copy(bp, 0);
  const out = Buffer.alloc(28 + jp.length + bp.length);
  out.writeUInt32LE(0x46546c67, 0); out.writeUInt32LE(2, 4); out.writeUInt32LE(out.length, 8);
  out.writeUInt32LE(jp.length, 12); out.writeUInt32LE(0x4e4f534a, 16); jp.copy(out, 20);
  out.writeUInt32LE(bp.length, 20 + jp.length); out.writeUInt32LE(0x004e4942, 20 + jp.length + 4); bp.copy(out, 20 + jp.length + 8);
  return out;
}
function encodeOne(OUTP) {
  const buf = fs.readFileSync(IN);
  const { ver, json, bin } = parseGLB(buf);
  if (ver !== 2) throw new Error("glb version " + ver);
  if ((json.buffers || []).length !== 1) throw new Error("multi-buffer GLB");
  const acc = json.accessors || []; const views = json.bufferViews || [];
  const plan = views.map((v, vi) => {
    const as = acc.map((a, ai) => ({ a, ai })).filter((x) => x.a.bufferView === vi);
    if (as.length === 0) throw new Error("view " + vi + " unused");
    const idxAi = as.filter((x) => json.meshes.some((m) => m.primitives.some((p) => p.indices === x.ai))).map((x) => x.ai);
    const attrAi = as.filter((x) => !json.meshes.some((m) => m.primitives.some((p) => p.indices === x.ai))).map((x) => x.ai);
    if (idxAi.length > 0) { if (idxAi.length !== 1) throw new Error("view " + vi + " multiple index accessors");
      const a = acc[idxAi[0]]; if (attrAi.length > 0) throw new Error("view " + vi + " interleaved index+attr");
      return { vi, mode: "INDICES", count: a.count, size: a.componentType === 5123 ? 2 : 4 }; }
    if (as.some((x) => x.a.sparse)) throw new Error("view " + vi + " sparse accessors");
    const size = v.byteStride !== undefined ? v.byteStride : (() => { const a = acc[attrAi[0]]; return a.byteStride !== undefined ? a.byteStride : (a.componentType === 5126 ? 4 : a.componentType === 5123 ? 2 : a.componentType === 5125 ? 4 : 1) * ({ SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type]); })();
    const count = Math.max(...as.map((x) => x.a.count));
    return { vi, mode: "ATTRIBUTES", count, size, stride: v.byteStride };
  });
  const payloads = [];
  for (const p of plan) {
    const v = views[p.vi];
    if (v.byteLength !== p.count * p.size) throw new Error("view " + p.vi + " byteLength mismatch");
    const src = new Uint8Array(bin.subarray(v.byteOffset, v.byteOffset + v.byteLength));
    const e1 = MeshoptEncoder.encodeGltfBuffer(src, p.count, p.size, p.mode);
    const e2 = MeshoptEncoder.encodeGltfBuffer(src, p.count, p.size, p.mode);
    if (Buffer.from(e1).compare(Buffer.from(e2)) !== 0) throw new Error("view " + p.vi + " DETERMINISM FAIL");
    const dec = new Uint8Array(p.count * p.size);
    MeshoptDecoder.decodeGltfBuffer(dec, p.count, p.size, new Uint8Array(e1), p.mode);
    if (Buffer.from(dec).compare(Buffer.from(src)) !== 0) throw new Error("view " + p.vi + " LOSSLESSNESS FAIL");
    payloads.push({ p, buf: Buffer.from(e1) });
  }
  const newBin = Buffer.concat(payloads.map((pl) => pl.buf));
  if (!json.extensionsUsed) json.extensionsUsed = [];
  if (!json.extensionsUsed.includes("EXT_meshopt_compression")) json.extensionsUsed.push("EXT_meshopt_compression");
  if (!json.extensionsRequired) json.extensionsRequired = [];
  if (!json.extensionsRequired.includes("EXT_meshopt_compression")) json.extensionsRequired.push("EXT_meshopt_compression");
  let bo = 0;
  for (const pl of payloads) { const p = pl.p; const v = views[p.vi];
    const ext = { buffer: 0, byteOffset: bo, byteLength: pl.buf.length, count: p.count };
    ext.byteStride = p.mode === "ATTRIBUTES" ? (p.stride !== undefined ? p.stride : p.size) : p.size;
    ext.mode = p.mode; v.extensions = v.extensions || {}; v.extensions.EXT_meshopt_compression = ext; bo += pl.buf.length; }
  const out = buildGLB(JSON.stringify(json), newBin);
  fs.writeFileSync(OUTP, out);
  const sha16 = crypto.createHash("sha256").update(out).digest("hex").slice(0, 16).toUpperCase();
  console.log("ENCODED " + OUTP + " " + out.length + " B sha16=" + sha16 + " (raw " + buf.length + " B)");
  if (out.length > CEILING) { console.log("CEILING_FAIL " + out.length + " > " + CEILING); process.exit(1); }
  console.log("CEILING_OK " + out.length + " <= " + CEILING);
}
(async () => { await MeshoptEncoder.ready; await MeshoptDecoder.ready;
  encodeOne(OUT); fs.copyFileSync(OUT, "E:/Game/.evidence/I758/planet_enc.glb");
  console.log("ALL_ENCODED");
})().catch((e) => { console.error("ABORT: " + e.message); process.exit(1); });
