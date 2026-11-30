// I746 (ST-695, E120 P2): minimal static server for the dist/ arm on :4206 (smoke only).
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "dist");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".glb": "model/gltf-binary",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
  ".css": "text/css; charset=utf-8",
};
http
  .createServer(async (req, res) => {
    try {
      let u = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
      if (u === "/") u = "/index.html";
      const fp = path.normalize(path.join(ROOT, u));
      if (fp !== ROOT && !fp.startsWith(ROOT + path.sep)) { res.writeHead(403); res.end(); return; }
      const st = await stat(fp).catch(() => null);
      const target = st && st.isDirectory() ? path.join(fp, "index.html") : fp;
      const data = await readFile(target);
      res.writeHead(200, { "content-type": MIME[path.extname(target).toLowerCase()] || "application/octet-stream", "cache-control": "no-store" });
      res.end(data);
    } catch (e) {
      res.writeHead(404); res.end("not found");
    }
  })
  .listen(4206, () => console.log("serve4206 ready on http://localhost:4206 (root " + ROOT + ")"));
