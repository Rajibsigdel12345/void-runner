const fs = require("fs");
const path = require("path");
const dir = "E:/Game/assets";
let totalBytes = 0, totalPrims = 0, n = 0;
const perFile = [];
for (const f of fs.readdirSync(dir).sort()) {
  if (!f.endsWith(".glb")) continue;
  const b = fs.readFileSync(path.join(dir, f));
  totalBytes += b.length; n++;
  const magic = b.readUInt32LE(0);
  if (magic !== 0x46546C67) { console.log("BAD MAGIC " + f); continue; }
  let off = 12;
  let json = null;
  while (off < b.length) {
    const len = b.readUInt32LE(off), typ = b.readUInt32LE(off + 4);
    if (typ === 0x4E4F534A) { json = JSON.parse(b.slice(off + 8, off + 8 + len).toString("utf8")); }
    off += 8 + len + ((4 - (len % 4)) % 4);
  }
  let prims = 0;
  for (const m of json.meshes || []) prims += (m.primitives || []).length;
  totalPrims += prims;
  perFile.push(f + " " + b.length + "B " + prims + "p");
}
console.log("GLB count: " + n);
console.log("totalBytes: " + totalBytes);
console.log("totalPrims: " + totalPrims);
console.log(perFile.join("\n"));
