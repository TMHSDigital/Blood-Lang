// Serves _site/ at http://127.0.0.1:8080 (or PORT) for a look before you push.
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { root } from "./lib.mjs";

const site = join(root, "_site");
const types = { ".html": "text/html; charset=utf-8", ".mjs": "text/javascript", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".wasm": "application/wasm", ".xml": "application/xml" };
const server = createServer((req, res) => {
  let file = normalize(join(site, decodeURIComponent(new URL(req.url, "http://x").pathname)));
  if (file !== site && !file.startsWith(site + sep)) return res.writeHead(403).end();
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  const found = existsSync(file);
  if (!found) file = join(site, "404.html");
  res.writeHead(found ? 200 : 404, { "content-type": types[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(res);
});
server.listen(Number(process.env.PORT ?? 8080), "127.0.0.1", () => console.log(`http://127.0.0.1:${server.address().port}`));
